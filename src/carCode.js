// Validação do código do CAR: UF-IBGE7-32 caracteres hexadecimais.
// Exemplo: PE-2611101-0007F5B68CA341BF9B437615BAC1DC9C

// Código IBGE de cada UF (os 2 primeiros dígitos do código do município).
export const UF_IBGE = {
  RO: '11', AC: '12', AM: '13', RR: '14', PA: '15', AP: '16', TO: '17',
  MA: '21', PI: '22', CE: '23', RN: '24', PB: '25', PE: '26', AL: '27', SE: '28', BA: '29',
  MG: '31', ES: '32', RJ: '33', SP: '35', PR: '41', SC: '42', RS: '43',
  MS: '50', MT: '51', GO: '52', DF: '53',
};

export const CODIGO_CAR_RE = /^([A-Z]{2})-(\d{7})-([0-9A-F]{32})$/;
// Para achar o código dentro de um texto livre (tolera minúsculas, espaços ou pontos no lugar do hífen).
export const CODIGO_CAR_RE_GLOBAL = /(?<![A-Za-z0-9])[A-Za-z]{2}\s*[-–.]?\s*\d{7}\s*[-–.]?\s*[0-9A-Fa-f]{32}(?![A-Za-z0-9])/g;

/** Deixa o código no formato oficial (maiúsculas, hífens) sem validar a UF. */
export function normalizarCodigo(s) {
  const limpo = String(s ?? '').trim().toUpperCase().replace(/[\s.–]/g, '-').replace(/-+/g, '-').replace(/[^A-Z0-9-]/g, '');
  const m = /^([A-Z]{2})-?(\d{7})-?([0-9A-F]{32})$/.exec(limpo);
  return m ? `${m[1]}-${m[2]}-${m[3]}` : limpo;
}

/**
 * Valida o código. Retorna { ok: true, codigo, uf, ibge } ou { ok: false, motivo }.
 * motivos: 'vazio' | 'formato' | 'uf' | 'ibge_uf'
 */
export function validarCodigo(entrada) {
  if (!String(entrada ?? '').trim()) return { ok: false, motivo: 'vazio' };
  const codigo = normalizarCodigo(entrada);
  const m = CODIGO_CAR_RE.exec(codigo);
  if (!m) return { ok: false, motivo: 'formato' };
  const [, uf, ibge] = m;
  if (!UF_IBGE[uf]) return { ok: false, motivo: 'uf' };
  if (!ibge.startsWith(UF_IBGE[uf])) return { ok: false, motivo: 'ibge_uf' };
  return { ok: true, codigo, uf, ibge };
}

/** Procura um código do CAR dentro de um texto livre. */
export function extrairCodigo(texto) {
  const achados = String(texto ?? '').match(CODIGO_CAR_RE_GLOBAL);
  return achados ? normalizarCodigo(achados[0]) : null;
}
