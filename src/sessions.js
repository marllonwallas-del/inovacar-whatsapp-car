// Sessões só em memória, com TTL (padrão 30 min). Nada vai para disco.
export const TTL_PADRAO_MS = 30 * 60 * 1000;

export function criarSessoes({ ttlMs = TTL_PADRAO_MS, agora = () => Date.now(), maximo = 10_000 } = {}) {
  const mapa = new Map();

  function expirou(s) {
    return agora() - s.ultimoUso > ttlMs;
  }

  function limpar() {
    for (const [k, s] of mapa) if (expirou(s)) mapa.delete(k);
  }

  return {
    /** Devolve a sessão viva ou cria uma nova ({ nova: true }). */
    obter(id) {
      let s = mapa.get(id);
      if (s && expirou(s)) {
        mapa.delete(id);
        s = undefined;
      }
      if (!s) {
        if (mapa.size >= maximo) limpar();
        if (mapa.size >= maximo) mapa.delete(mapa.keys().next().value); // descarta a mais antiga
        s = { id, estado: 'INICIO', criadaEm: agora(), ultimoUso: agora(), dados: {}, historico: [] };
        mapa.set(id, s);
      }
      s.ultimoUso = agora();
      return s;
    },
    encerrar(id) { mapa.delete(id); },
    limpar,
    get tamanho() { return mapa.size; },
    /** Limpeza periódica que não segura o processo aberto. */
    iniciarLimpeza(intervaloMs = 60_000) {
      const t = setInterval(limpar, intervaloMs);
      t.unref?.();
      return () => clearInterval(t);
    },
  };
}
