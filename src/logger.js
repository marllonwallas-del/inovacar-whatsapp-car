// Log de eventos: guarda só o tipo do evento e metadados fechados. Nunca o texto bruto.
// Campos permitidos (lista branca). Qualquer outro campo é descartado.
const PERMITIDOS = new Set(['ev', 'sessao', 'canal', 'estado', 'intencao', 'pii', 'motivo', 'tipos', 'achou', 'fonte', 'qtd', 'status']);
const VALOR_SEGURO = /^[A-Za-z0-9_:+.-]{0,64}$/;

function limparValor(v) {
  if (typeof v === 'number' || typeof v === 'boolean' || v == null) return v;
  if (Array.isArray(v)) return v.map(limparValor).filter((x) => x !== undefined);
  if (typeof v === 'string' && VALOR_SEGURO.test(v)) return v;
  return undefined; // texto livre não entra
}

export function criarLogger({ saida = null, maximo = 1000, agora = () => new Date() } = {}) {
  const entradas = [];
  return {
    entradas,
    evento(ev, campos = {}) {
      const e = { t: agora().toISOString(), ev: limparValor(ev) ?? 'evento' };
      for (const [k, v] of Object.entries(campos)) {
        if (!PERMITIDOS.has(k)) continue;
        const lv = limparValor(v);
        if (lv !== undefined) e[k] = lv;
      }
      entradas.push(e);
      if (entradas.length > maximo) entradas.shift();
      if (saida) saida(JSON.stringify(e));
      return e;
    },
  };
}
