import { fileURLToPath } from 'node:url';
import { criarAssistente } from '../src/bot.js';
import { criarFonteLocal } from '../src/sources/local.js';
import { criarSessoes } from '../src/sessions.js';
import { criarLogger } from '../src/logger.js';

export const FIXTURE = fileURLToPath(new URL('./fixtures/mini_car.json', import.meta.url));
export const COD_AT = 'PE-2611101-0007F5B68CA341BF9B437615BAC1DC9C';
export const COD_PE = 'PE-2611101-37913CA7D7514C8CABD9A032E9F42ED1';
export const COD_CA = 'PE-2611101-0AF67989C0254DC8B49A263773CBCA40';
export const COD_GRANDE = 'PE-2611101-03F43B55FBE64453A6F2F740902D02CB';
export const COD_SU = 'PE-2611101-AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA';

/** Assistente com fixture local, relógio controlável e fetch proibido. */
export function novoAssistente(extra = {}) {
  const relogio = { t: Date.parse('2026-12-08T12:00:00Z') };
  const agora = () => relogio.t;
  const sessoes = criarSessoes({ agora });
  const logger = criarLogger();
  const fonte = criarFonteLocal(FIXTURE);
  const a = criarAssistente({ fonte, sessoes, logger, agora: () => new Date(relogio.t), ...extra });
  const falar = (texto, remetente = '5587999990000', canal = 'generic') => a.responder({ canal, remetente, texto });
  return { ...a, relogio, falar, fonte };
}

// Garante que nenhum teste acesse a rede.
globalThis.fetch = async () => {
  throw new Error('rede proibida nos testes');
};
