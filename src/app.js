// Monta o assistente com a fonte configurada (local por padrão; ao vivo só com CAR_LIVE=1).
import { criarAssistente } from './bot.js';
import { criarFonteLocal } from './sources/local.js';
import { criarFonteAoVivo, comFallback } from './sources/live.js';
import { criarLogger } from './logger.js';
import { carregarVizinhos } from './vizinhos.js';

export function montarAssistente({ env = process.env, logSaida = null, ...resto } = {}) {
  const logger = criarLogger({ saida: logSaida });
  const local = criarFonteLocal(env.CAR_DATA_FILE || undefined);
  const fonte = env.CAR_LIVE === '1'
    ? comFallback(criarFonteAoVivo(), local, () => logger.evento('fonte_ao_vivo_falhou'))
    : local;
  const vizinhos = env.VIZINHOS_FILE ? carregarVizinhos(env.VIZINHOS_FILE) : carregarVizinhos();
  return criarAssistente({ fonte, logger, vizinhos, urlBase: env.URL_PUBLICA || '', ...resto });
}
