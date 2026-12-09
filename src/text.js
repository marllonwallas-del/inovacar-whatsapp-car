// Utilidades de texto: normalização e números legíveis em voz alta.

const UNIDADES = ['zero', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez',
  'onze', 'doze', 'treze', 'catorze', 'quinze', 'dezesseis', 'dezessete', 'dezoito', 'dezenove', 'vinte'];

/** Minúsculas, sem acentos e com espaços simples. Útil para comparar palavras-chave. */
export function normalizar(s) {
  return String(s ?? '')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase().replace(/\s+/g, ' ').trim();
}

/** Inteiros curtos (0 a 20) por extenso; os demais ficam em algarismos. */
export function porExtenso(n) {
  return Number.isInteger(n) && n >= 0 && n <= 20 ? UNIDADES[n] : formatarNumero(n);
}

/** Número no padrão brasileiro: vírgula decimal, ponto de milhar. */
export function formatarNumero(n, casas = 1) {
  if (n == null || Number.isNaN(Number(n))) return '?';
  return Number(n).toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: casas });
}

/** "1 hectare", "2,5 hectares", "quatro hectares". */
export function comUnidade(n, singular, plural) {
  const v = Math.round(Number(n) * 10) / 10;
  const txt = Number.isInteger(v) ? porExtenso(v) : formatarNumero(v);
  return `${txt} ${v > 0 && v < 2 ? singular : plural}`;
}

/** AAAA-MM-DD -> DD/MM/AAAA */
export function dataBR(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso ?? ''));
  return m ? `${m[3]}/${m[2]}/${m[1]}` : String(iso ?? '');
}
