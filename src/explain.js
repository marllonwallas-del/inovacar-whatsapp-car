// Explica, em linguagem simples, a situação pública de um imóvel no CAR.
import { comUnidade, dataBR, normalizar } from './text.js';

export const LIMITE_PEQUENO_MF = 4;

export const SITUACAO = {
  AT: { nome: 'Ativo', frase: 'Seu cadastro está ativo. Isso quer dizer que ele está valendo.' },
  PE: { nome: 'Pendente', frase: 'Seu cadastro está pendente. Isso quer dizer que existe algo para corrigir ou explicar.' },
  SU: { nome: 'Suspenso', frase: 'Seu cadastro está suspenso. Ele fica parado até a pendência ser resolvida.' },
  CA: { nome: 'Cancelado', frase: 'Seu cadastro está cancelado. Ele não vale mais.' },
};

const CONDICOES = [
  [/aguardando analise/, 'O órgão ambiental do estado ainda não analisou o cadastro. Isso é comum e não é um problema.'],
  [/analisado.*sem pendencia|em conformidade/, 'O cadastro já foi analisado e não tem pendência.'],
  [/aguardando.*(retificacao|atendimento)|notifica/, 'O cadastro foi analisado e espera uma resposta ou uma correção sua.'],
  [/cancelado por decisao administrativa/, 'O órgão ambiental cancelou o cadastro.'],
  [/cancelado por solicitacao/, 'O cadastro foi cancelado a pedido do dono ou de quem tem a posse.'],
  [/cancelado/, 'O cadastro foi cancelado.'],
];

/** Frase simples sobre a condição; se não conhecer, repete a condição oficial. */
export function explicarCondicao(condicao) {
  const n = normalizar(condicao);
  for (const [re, frase] of CONDICOES) if (re.test(n)) return frase;
  return condicao ? `A condição registrada é: ${condicao}.` : 'A base não informa a condição.';
}

export function ehPequeno(mf) {
  return typeof mf === 'number' && mf <= LIMITE_PEQUENO_MF;
}

/** Linha de fonte, sempre presente nas respostas com dados. */
export function linhaFonte(fonte) {
  const quando = fonte?.data ? dataBR(fonte.data) : 'não informada';
  return `Fonte: base pública do SICAR, data ${quando}.`;
}

/**
 * Devolve mensagens curtas (um assunto por mensagem) sobre o imóvel.
 * @param {object} imovel resultado de fonte.lookup()
 */
export function explicarImovel(imovel) {
  const s = SITUACAO[imovel.status];
  const msgs = [];
  msgs.push([
    `Achei o imóvel em ${imovel.municipio ?? 'local não informado'}, ${imovel.uf ?? ''}.`.replace(' ,', ',').replace(/, \.$/, '.'),
    s ? `Situação: ${s.nome}. ${s.frase}` : `Situação: ${imovel.status ?? 'não informada'}.`,
    explicarCondicao(imovel.condicao),
  ].join('\n'));

  const partes = [`O tamanho declarado é de ${comUnidade(imovel.area, 'hectare', 'hectares')}.`];
  if (typeof imovel.modulosFiscais === 'number') {
    partes.push(`Isso dá ${comUnidade(imovel.modulosFiscais, 'módulo fiscal', 'módulos fiscais')}.`);
    partes.push(ehPequeno(imovel.modulosFiscais)
      ? 'Então é um pequeno imóvel: tem até quatro módulos fiscais. O Código Florestal tem algumas regras diferentes para esse caso.'
      : 'Então não é pequeno imóvel: passa de quatro módulos fiscais.');
  }
  msgs.push(partes.join('\n'));

  msgs.push(`${linhaFonte(imovel.fonte)}\nEssa consulta não substitui o recibo nem o demonstrativo oficial do CAR.`);
  return msgs;
}
