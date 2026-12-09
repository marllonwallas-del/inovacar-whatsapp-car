// Vizinhos com trecho em comum, a partir da tabela de pares pré-calculada por analise/sobreposicao/sobreposicao.py.
// A tabela só tem códigos públicos do CAR e números da geometria. Sem nome, sem CPF.
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { porExtenso, comUnidade } from './text.js';

export const ARQUIVO_PARES = fileURLToPath(new URL('../analise/sobreposicao/pares-petrolina.csv', import.meta.url));
export const ARQUIVO_RESULTADO = fileURLToPath(new URL('../analise/sobreposicao/resultado-petrolina.json', import.meta.url));
const CABECALHO = 'cod_a,cod_b,area_comum_ha,frac_do_menor,frac_do_maior,classe';

/** Lê o CSV de pares e devolve um Map código -> lista de vizinhos (maior trecho primeiro). */
export function lerPares(texto) {
  const linhas = texto.trim().split(/\r?\n/);
  if (linhas[0] !== CABECALHO) throw new Error('tabela de pares com cabeçalho inesperado');
  const mapa = new Map();
  const add = (cod, item) => {
    if (!mapa.has(cod)) mapa.set(cod, []);
    mapa.get(cod).push(item);
  };
  for (const l of linhas.slice(1)) {
    const [a, b, ha, fMenor, fMaior, classe] = l.split(',');
    const base = { areaComumHa: Number(ha), fracDoMenor: Number(fMenor), fracDoMaior: Number(fMaior), classe };
    add(a, { codigo: b, ...base });
    add(b, { codigo: a, ...base });
  }
  for (const lista of mapa.values()) lista.sort((x, y) => y.areaComumHa - x.areaComumHa || x.codigo.localeCompare(y.codigo));
  return mapa;
}

/** @param {Map<string, object[]>} mapa  @param {object} meta  parâmetros e data da análise */
export function criarVizinhos(mapa = new Map(), meta = {}) {
  return {
    meta,
    total: mapa.size,
    de(codigo) {
      return mapa.get(codigo) ?? [];
    },
    /** Contagens para conferir a tabela com o resultado da análise. */
    resumo() {
      let pontas = 0;
      let dup = 0;
      for (const lista of mapa.values()) {
        pontas += lista.length;
        dup += lista.filter((x) => x.classe === 'quase_duplicado').length;
      }
      return { imoveis: mapa.size, pares: pontas / 2, quaseDuplicados: dup / 2 };
    },
  };
}

/** Carrega a tabela padrão. Se o arquivo não existir, devolve uma tabela vazia (o assistente segue sem vizinhos). */
export function carregarVizinhos(arquivo = ARQUIVO_PARES, resultado = ARQUIVO_RESULTADO) {
  if (!existsSync(arquivo)) return criarVizinhos();
  const meta = { arquivo: path.basename(arquivo), base: arquivo === ARQUIVO_PARES ? 'base pública do SICAR, recorte de Petrolina (PE), 08/12/2026' : 'base pública do SICAR' };
  if (existsSync(resultado)) {
    const r = JSON.parse(readFileSync(resultado, 'utf8'));
    meta.parametros = r.parametros;
    meta.projecao = r.projecao;
  }
  return criarVizinhos(lerPares(readFileSync(arquivo, 'utf8')), meta);
}

const pct = (f) => `${Math.round(f * 100)}%`;

export function avisoVizinhos(n) {
  const quantos = n === 1 ? 'um imóvel vizinho' : `${porExtenso(n)} imóveis vizinhos`;
  return (
    `Atenção: na base pública, o desenho deste imóvel tem trecho em comum com ${quantos}.\n` +
    'Isso é só um sinal. Não quer dizer que há erro nem que alguém perdeu terra.\n' +
    'Digite vizinhos para ver a lista e o que fazer.'
  );
}

/** Mensagens do pedido "vizinhos": lista (até max) e os três caminhos. */
export function mensagensVizinhos(codigo, lista, { max = 5, urlBase = '' } = {}) {
  if (!lista.length) {
    return ['Na base pública deste teste, o desenho deste imóvel não tem trecho em comum com outro imóvel acima do limite usado (0,1 hectare e 1% do menor imóvel).'];
  }
  const linhas = lista.slice(0, max).map((v, i) => {
    const tipo = v.classe === 'quase_duplicado' ? ' Os dois desenhos são quase iguais: pode ser o mesmo imóvel cadastrado duas vezes.' : '';
    return `${i + 1}. Código ${v.codigo}: ${comUnidade(v.areaComumHa, 'hectare', 'hectares')} em comum, ${pct(v.fracDoMenor)} do imóvel menor.${tipo}`;
  });
  const resto = lista.length > max ? `\nE mais ${porExtenso(lista.length - max)}. A lista completa está na carta.` : '';
  return [
    `Vizinhos com trecho em comum, pela base pública:\n${linhas.join('\n')}${resto}`,
    'Três caminhos:\n' +
      '1. Conversar com o vizinho. Mostrem a carta um ao outro e vejam juntos onde fica a divisa.\n' +
      '2. Pedir ajuda de graça para conferir o desenho: sindicato rural ou extensão rural.\n' +
      '3. Se o desenho estiver errado, corrigir no Portal do CAR (gov.br/car), com a conta gov.br. Se estiver certo, guardar a carta para explicar quando o órgão perguntar.\n' +
      'Nada é enviado ao governo por aqui. A correção do CAR só se faz nas plataformas oficiais.',
    `Carta de vizinhança para imprimir: ${urlBase}/carta.html?codigo=${codigo}`,
  ];
}
