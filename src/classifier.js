// Classificador de pendências por palavras-chave (determinístico, por regras fixas).
// O conteúdo fica em content/pendencias.json, editável por quem revisa.
import { readFileSync } from 'node:fs';
import { normalizar } from './text.js';

export const ARQUIVO_PENDENCIAS = new URL('../content/pendencias.json', import.meta.url);

export function carregarPendencias(arquivo = ARQUIVO_PENDENCIAS) {
  return JSON.parse(readFileSync(arquivo, 'utf8'));
}

function compilar(palavra) {
  if (palavra.startsWith('re:')) return new RegExp(palavra.slice(3), 'g');
  const esc = normalizar(palavra).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(esc, 'g');
}

/** Cria um classificador a partir do conteúdo. classificar(texto) -> [{ id, nome, pontos }] */
export function criarClassificador(conteudo = carregarPendencias()) {
  const regras = conteudo.tipos.map((t) => ({ tipo: t, res: t.palavras_chave.map(compilar) }));
  const genericos = Object.entries(conteudo.gatilhos_genericos ?? {}).map(([k, id]) => [normalizar(k), id]);
  const porId = new Map(conteudo.tipos.map((t) => [t.id, t]));

  return function classificar(texto) {
    const n = normalizar(texto);
    if (!n) return [];
    const achados = [];
    regras.forEach(({ tipo, res }, ordem) => {
      let pontos = 0;
      for (const re of res) pontos += (n.match(re) ?? []).length;
      if (pontos > 0) achados.push({ id: tipo.id, nome: tipo.nome, pontos, ordem });
    });
    // "sobreposição" sozinha, sem dizer com o quê: trata como sobreposição com outro imóvel.
    for (const [gatilho, id] of genericos) {
      const jaTemFamilia = achados.some((a) => a.id.startsWith(id.split('_')[0]));
      if (n.includes(gatilho) && !jaTemFamilia && porId.has(id)) {
        achados.push({ id, nome: porId.get(id).nome, pontos: 1, ordem: -1 });
      }
    }
    // A ordem dos tipos no arquivo é a prioridade (casos mais graves primeiro).
    const prioridade = (a) => (a.ordem === -1 ? conteudo.tipos.findIndex((t) => t.id === a.id) : a.ordem);
    return achados
      .sort((a, b) => prioridade(a) - prioridade(b))
      .map(({ id, nome, pontos }) => ({ id, nome, pontos }));
  };
}

/** Uma mensagem por pendência: o que significa, o que fazer e quem ajuda de graça. */
export function explicarPendencia(conteudo, id, uf) {
  const t = conteudo.tipos.find((x) => x.id === id);
  if (!t) return null;
  const ajuda = conteudo.ajuda_gratuita[uf] ?? conteudo.ajuda_gratuita.padrao;
  const passos = t.o_que_fazer.map((p, i) => `Passo ${i + 1}: ${p}`);
  return [
    `Assunto: ${t.nome}.`,
    '',
    `O que significa: ${t.significa.join(' ')}`,
    '',
    'O que fazer:',
    ...passos,
    '',
    'Quem pode ajudar de graça:',
    ...ajuda.map((a) => `- ${a}`),
  ].join('\n');
}
