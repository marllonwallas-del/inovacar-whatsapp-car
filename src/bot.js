// Núcleo conversacional determinístico: máquina de estados por sessão.
// Estados: INICIO -> MENU -> (AGUARDA_CODIGO | AGUARDA_NOTIFICACAO | COM_PESSOA) -> MENU
import { randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { M } from './messages.js';
import { mascararPII, pseudonimo } from './privacy.js';
import { extrairCodigo, validarCodigo, CODIGO_CAR_RE_GLOBAL } from './carCode.js';
import { explicarImovel, ehPequeno } from './explain.js';
import { carregarPendencias, criarClassificador, explicarPendencia } from './classifier.js';
import { normalizar } from './text.js';
import { criarSessoes } from './sessions.js';
import { criarLogger } from './logger.js';
import { obterLLM, INTENCOES_LLM } from './llm/index.js';
import { avisoVizinhos, mensagensVizinhos } from './vizinhos.js';

export const ESTADOS = ['INICIO', 'MENU', 'AGUARDA_CODIGO', 'AGUARDA_NOTIFICACAO', 'AGUARDA_NOTIFICACAO_MAIS', 'COM_PESSOA'];
const MAX_TENTATIVAS_CODIGO = 3;
const POR_VEZ = 2; // pendências explicadas por mensagem do usuário
const TAMANHO_MAX = 4000;

const OPCOES = { 1: 'consultar', 2: 'notificacao', 3: 'beneficios', 4: 'pessoa' };
const GLOBAIS = [
  ['menu', /^(menu|0|voltar|inicio|comecar|recomecar|ajuda)$/],
  ['sair', /^(sair|tchau|encerrar|fim|obrigad[oa]|valeu)[.!]*$/],
  ['audio', /^(audio|ouvir|falar em audio|manda audio)$/],
  ['privacidade', /^(privacidade|lgpd|meus dados)$/],
  ['mais', /^(mais|proximo|continuar)$/],
  ['vizinhos', /^(vizinhos?|ver vizinhos|carta de vizinhanca)$/],
];
const INTENCOES_TEXTO = [
  ['pessoa', /\b(pessoa|atendente|humano|tecnico|alguem|atendimento)\b/],
  ['notificacao', /\b(notifica\w*|pendencia\w*|carta|retifica\w*|oficio)\b/],
  ['beneficios', /\b(por ?que|pra que|para que|credito|pronaf|banco|emprestimo|financiamento|vantage\w*|beneficio\w*)\b/],
  ['consultar', /\b(situacao|consulta\w*|status|meu car|codigo|recibo|cadastro)\b/],
];
const SAUDACAO = /^(oi+|ola|bom dia|boa tarde|boa noite|e ai|opa|ola!?)[.!]*$/;

export function carregarBeneficios(arquivo = new URL('../content/beneficios.json', import.meta.url)) {
  return JSON.parse(readFileSync(arquivo, 'utf8'));
}

/**
 * @param {object} o
 * @param {{ lookup(codigo:string): Promise<object|null>, meta?: object }} o.fonte
 */
export function criarAssistente({
  fonte,
  sessoes = criarSessoes(),
  logger = criarLogger(),
  llm = obterLLM(),
  pendencias = carregarPendencias(),
  beneficios = carregarBeneficios(),
  agora = () => new Date(),
  vizinhos = null, // tabela de pares (src/vizinhos.js); sem ela, o assistente não fala de vizinhos
  urlBase = '',
} = {}) {
  if (!fonte) throw new Error('fonte de dados obrigatória');
  const classificar = criarClassificador(pendencias);
  const handoffs = []; // fila em memória para o técnico (protótipo)

  function log(s, ev, extra = {}) {
    logger.evento(ev, { sessao: s.id, estado: s.estado, ...extra });
  }

  function marcar(s, assunto) {
    if (!s.historico.includes(assunto)) s.historico.push(assunto);
  }

  async function interpretarLivre(s, n) {
    for (const [intencao, re] of INTENCOES_TEXTO) if (re.test(n)) return intencao;
    try {
      const r = await llm.interpretar({ texto: n, estado: s.estado, opcoes: INTENCOES_LLM });
      if (r && INTENCOES_LLM.includes(r.intencao)) {
        log(s, 'llm_intencao', { intencao: r.intencao });
        return r.intencao;
      }
    } catch {
      log(s, 'llm_erro');
    }
    return null;
  }

  // ---------- ações ----------
  async function consultar(s, codigoBruto, out) {
    const v = validarCodigo(codigoBruto);
    if (!v.ok) {
      s.dados.tentativas = (s.dados.tentativas ?? 0) + 1;
      log(s, 'codigo_invalido', { motivo: v.motivo, qtd: s.dados.tentativas });
      out.push(M.codigoInvalido[v.motivo]);
      if (s.dados.tentativas >= MAX_TENTATIVAS_CODIGO) out.push(M.codigoMuitasTentativas);
      s.estado = 'AGUARDA_CODIGO';
      return;
    }
    let imovel;
    try {
      imovel = await fonte.lookup(v.codigo);
    } catch {
      log(s, 'erro_fonte');
      out.push(M.erroBase);
      s.estado = 'MENU';
      return;
    }
    s.dados.tentativas = 0;
    marcar(s, 'consulta_car');
    if (!imovel) {
      log(s, 'consulta', { achou: false });
      out.push(M.naoAchei);
      s.estado = 'AGUARDA_CODIGO';
      return;
    }
    log(s, 'consulta', { achou: true, status: imovel.status, fonte: imovel.fonte?.modo });
    s.dados.imovel = {
      codigo: imovel.codigo, uf: imovel.uf, status: imovel.status, condicao: imovel.condicao,
      modulosFiscais: imovel.modulosFiscais, pequeno: ehPequeno(imovel.modulosFiscais), data: imovel.fonte?.data,
    };
    out.push(...explicarImovel(imovel));
    const n = vizinhos ? vizinhos.de(imovel.codigo).length : 0;
    s.dados.imovel.vizinhos = n;
    if (n) out.push(avisoVizinhos(n));
    out.push(M.menu);
    s.estado = 'MENU';
  }

  function mostrarVizinhos(s, out) {
    const im = s.dados.imovel;
    if (!vizinhos || !im) {
      out.push(M.vizinhosSemCodigo);
      return;
    }
    const lista = vizinhos.de(im.codigo);
    marcar(s, 'vizinhos');
    log(s, 'vizinhos', { qtd: lista.length });
    out.push(...mensagensVizinhos(im.codigo, lista, { urlBase }), M.proximo);
  }

  function mostrarPendencias(s, out) {
    const fila = s.dados.filaPendencias ?? [];
    const agoraVai = fila.splice(0, POR_VEZ);
    const uf = s.dados.imovel?.uf ?? 'PE'; // recorte do protótipo é PE
    for (const id of agoraVai) out.push(explicarPendencia(pendencias, id, uf));
    if (fila.length) {
      out.push(M.notificacaoMais);
    } else {
      out.push(M.notificacaoFim, M.proximo);
      s.estado = 'MENU';
    }
  }

  function tratarNotificacao(s, texto, out) {
    const tipos = classificar(texto);
    log(s, 'notificacao_classificada', { tipos: tipos.map((t) => t.id), qtd: tipos.length });
    if (!tipos.length) {
      out.push(M.notificacaoNaoAchou);
      s.estado = 'AGUARDA_NOTIFICACAO';
      return;
    }
    marcar(s, 'notificacao');
    s.dados.pendencias = [...new Set([...(s.dados.pendencias ?? []), ...tipos.map((t) => t.id)])];
    s.dados.filaPendencias = tipos.map((t) => t.id);
    out.push(M.notificacaoAchou(tipos.length));
    s.estado = 'AGUARDA_NOTIFICACAO_MAIS';
    mostrarPendencias(s, out);
  }

  function gerarHandoff(s, canal) {
    const protocolo = randomBytes(3).toString('hex').toUpperCase();
    const im = s.dados.imovel;
    const resumo = {
      protocolo,
      criado_em: agora().toISOString(),
      canal,
      assuntos: [...s.historico],
      imovel: im
        ? { codigo_car: im.codigo, situacao: im.status, condicao: im.condicao, modulos_fiscais: im.modulosFiscais, pequeno_imovel: im.pequeno, data_base: im.data, vizinhos_com_trecho_em_comum: im.vizinhos ?? 0 }
        : null,
      pendencias: s.dados.pendencias ?? [],
      tentativas_codigo_invalido: s.dados.tentativas ?? 0,
      dado_pessoal_removido: Boolean(s.dados.piiRemovida),
      observacao: 'Resumo sem nome, CPF, CNPJ, telefone ou texto livre do produtor. O código do CAR é identificador público do imóvel.',
    };
    const linhas = [
      `Pedido ${protocolo}, canal ${canal}.`,
      `Assuntos: ${resumo.assuntos.length ? resumo.assuntos.join(', ') : 'nenhum ainda'}.`,
      im ? `Imóvel ${im.codigo}: situação ${im.status}, ${im.condicao}, ${im.modulosFiscais} MF, ${im.pequeno ? 'pequeno imóvel' : 'acima de 4 MF'} (base ${im.data}).` : 'Imóvel: não consultado.',
      im?.vizinhos ? `Vizinhos com trecho em comum na base pública: ${im.vizinhos}.` : null,
      `Pendências reconhecidas: ${resumo.pendencias.length ? resumo.pendencias.join(', ') : 'nenhuma'}.`,
      resumo.tentativas_codigo_invalido ? `Teve dificuldade com o código (${resumo.tentativas_codigo_invalido} tentativas).` : null,
      resumo.dado_pessoal_removido ? 'O produtor digitou um dado pessoal, que foi removido.' : null,
    ].filter(Boolean);
    resumo.texto = linhas.join('\n');
    handoffs.push(resumo);
    if (handoffs.length > 500) handoffs.shift();
    return resumo;
  }

  async function executar(s, intencao, out, canal) {
    switch (intencao) {
      case 'menu':
        s.estado = 'MENU';
        out.push(M.menu);
        return null;
      case 'consultar':
        s.estado = 'AGUARDA_CODIGO';
        marcar(s, 'consulta_car');
        out.push(M.pedirCodigo);
        return null;
      case 'notificacao':
        s.estado = 'AGUARDA_NOTIFICACAO';
        out.push(M.pedirNotificacao);
        return null;
      case 'beneficios':
        marcar(s, 'beneficios');
        out.push(...beneficios.mensagens, M.menu);
        s.estado = 'MENU';
        return null;
      case 'pessoa': {
        marcar(s, 'falar_com_pessoa');
        const h = gerarHandoff(s, canal);
        log(s, 'handoff', { qtd: h.assuntos.length });
        out.push(M.handoffFeito(h.protocolo));
        s.estado = 'COM_PESSOA';
        return h;
      }
      default:
        return null;
    }
  }

  /**
   * Processa uma mensagem. O texto é mascarado antes de qualquer outra coisa.
   * @returns {Promise<{ respostas: string[], handoff: object|null, sessao: string }>}
   */
  async function responder({ canal = 'generic', remetente, texto }) {
    const sid = pseudonimo(canal, String(remetente ?? 'anonimo'));
    const { texto: seguro, encontrados } = mascararPII(String(texto ?? '').slice(0, TAMANHO_MAX));
    const s = sessoes.obter(sid);
    const out = [];
    let handoff = null;
    log(s, 'mensagem_recebida', { canal });

    if (s.estado === 'INICIO') {
      out.push(M.boasVindas, M.privacidade);
      s.estado = 'MENU';
      log(s, 'sessao_iniciada', { canal });
    }
    if (encontrados.length) {
      s.dados.piiRemovida = true;
      out.push(M.piiAviso);
      log(s, 'pii_mascarada', { pii: encontrados });
    }

    const n = normalizar(seguro);
    const codigo = extrairCodigo(seguro);
    const numero = /^([1-4])[.)]?$/.exec(n)?.[1];
    const global = GLOBAIS.find(([, re]) => re.test(n))?.[0];
    const estadoNotificacao = s.estado === 'AGUARDA_NOTIFICACAO' || s.estado === 'AGUARDA_NOTIFICACAO_MAIS';

    if (!n || SAUDACAO.test(n)) {
      if (s.estado === 'COM_PESSOA') out.push(M.handoffAguardando);
      else { s.estado = 'MENU'; out.push(M.menu); }
    } else if (global === 'sair') {
      log(s, 'sessao_encerrada');
      out.push(M.tchau);
      sessoes.encerrar(sid);
    } else if (global === 'audio') {
      log(s, 'audio_pedido');
      out.push(M.audio);
    } else if (global === 'privacidade') {
      out.push(M.privacidade);
    } else if (global === 'menu') {
      handoff = await executar(s, 'menu', out, canal);
    } else if (global === 'vizinhos') {
      mostrarVizinhos(s, out);
    } else if (global === 'mais') {
      if (s.estado === 'AGUARDA_NOTIFICACAO_MAIS') mostrarPendencias(s, out);
      else out.push(M.semMais);
    } else if (numero) {
      log(s, 'opcao', { intencao: OPCOES[numero] });
      handoff = await executar(s, OPCOES[numero], out, canal);
    } else if (codigo && (!estadoNotificacao || apenasCodigo(seguro, codigo))) {
      await consultar(s, codigo, out);
    } else if (s.estado === 'AGUARDA_CODIGO') {
      await consultar(s, seguro, out);
    } else if (s.estado === 'AGUARDA_NOTIFICACAO' || s.estado === 'AGUARDA_NOTIFICACAO_MAIS') {
      tratarNotificacao(s, seguro, out);
    } else if (s.estado === 'COM_PESSOA') {
      out.push(M.handoffAguardando);
    } else {
      // MENU com texto livre: notificação colada direto, intenção por palavra, ou LLM (opcional).
      const tipos = n.length > 60 ? classificar(seguro) : [];
      if (tipos.length) {
        tratarNotificacao(s, seguro, out);
      } else {
        const intencao = await interpretarLivre(s, n);
        if (intencao === 'sair') {
          out.push(M.tchau);
          sessoes.encerrar(sid);
        } else if (intencao) {
          log(s, 'intencao_texto', { intencao });
          handoff = await executar(s, intencao, out, canal);
        } else {
          log(s, 'nao_entendi');
          out.push(M.naoEntendi, M.menu);
        }
      }
    }
    return { respostas: out, handoff, sessao: sid };
  }

  // Mensagem que é (quase) só o código do CAR: o produtor quer consultar, mesmo dentro de "Entender minha notificação".
  // Notificação longa que cita o código continua sendo tratada como notificação.
  function apenasCodigo(texto, codigo) {
    const semCodigo = String(texto).replace(CODIGO_CAR_RE_GLOBAL, ' ');
    const resto = normalizar(semCodigo).replace(/\b(o|meu|codigo|do|da|car|e|imovel|aqui|esse|este|numero)\b/g, ' ');
    return resto.replace(/[^a-z0-9]+/g, '').length <= 5;
  }

  return { responder, sessoes, logger, handoffs, vizinhos };
}
