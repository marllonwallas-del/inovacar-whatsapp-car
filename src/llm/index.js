// Escolhe o adaptador de LLM pela env LLM_ADAPTER (padrão: none).
// Só nomes da lista abaixo são aceitos, para não carregar arquivo arbitrário.
import none from './none.js';

const ADAPTADORES = { none };

export function obterLLM(nome = process.env.LLM_ADAPTER || 'none') {
  const a = ADAPTADORES[nome];
  if (!a) throw new Error(`Adaptador de LLM desconhecido: ${nome}. Opções: ${Object.keys(ADAPTADORES).join(', ')}`);
  return a;
}

/** Intenções que o LLM pode devolver. Qualquer outra coisa é ignorada. */
export const INTENCOES_LLM = ['consultar', 'notificacao', 'beneficios', 'pessoa', 'menu', 'sair'];
