// LGPD: mascaramento de CPF, CNPJ e telefone ANTES de qualquer log ou processamento.
// O código do CAR é protegido para não ser confundido com um número de documento.
import { createHash, randomBytes } from 'node:crypto';
import { CODIGO_CAR_RE_GLOBAL } from './carCode.js';

const B = '(?<![0-9A-Za-z])'; // início sem dígito/letra colada
const E = '(?![0-9A-Za-z])';   // fim sem dígito/letra colada

const CNPJ_RE = new RegExp(`${B}\\d{2}\\.?\\d{3}\\.?\\d{3}\\s?/?\\s?\\d{4}\\s?-?\\s?\\d{2}${E}`, 'g');
const CPF_RE = new RegExp(`${B}\\d{3}[.\\s]?\\d{3}[.\\s]?\\d{3}\\s?-?\\s?\\d{2}${E}`, 'g');
// Telefone BR: +55 opcional, DDD opcional (com ou sem parênteses), 8 ou 9 dígitos.
const FONE_RE = new RegExp(`${B}(?:\\+?55[\\s.-]?)?(?:\\(?\\d{2}\\)?[\\s.-]?)?9?\\d{4}[\\s.-]?\\d{4}${E}`, 'g');

export function cpfValido(digits) {
  const d = String(digits).replace(/\D/g, '');
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
  const calc = (len) => {
    let s = 0;
    for (let i = 0; i < len; i++) s += Number(d[i]) * (len + 1 - i);
    const r = (s * 10) % 11;
    return r === 10 ? 0 : r;
  };
  return calc(9) === Number(d[9]) && calc(10) === Number(d[10]);
}

/**
 * Mascara CPF, CNPJ e telefone. Retorna { texto, encontrados: ['cpf'|'cnpj'|'telefone'] }.
 * Um número de 11 dígitos é tratado como CPF se o dígito verificador bater; senão, telefone.
 */
export function mascararPII(entrada) {
  let texto = String(entrada ?? '');
  const encontrados = new Set();
  // 1) protege códigos do CAR
  const guardados = [];
  texto = texto.replace(CODIGO_CAR_RE_GLOBAL, (m) => {
    guardados.push(m);
    return `\u0000${guardados.length - 1}\u0000`;
  });
  // 2) mascara
  texto = texto.replace(CNPJ_RE, () => { encontrados.add('cnpj'); return '[CNPJ removido]'; });
  texto = texto.replace(CPF_RE, (m) => {
    const d = m.replace(/\D/g, '');
    const formatoCpf = /\d{3}\.\d{3}\.\d{3}-\d{2}/.test(m);
    if (formatoCpf || cpfValido(d)) { encontrados.add('cpf'); return '[CPF removido]'; }
    encontrados.add('telefone');
    return '[telefone removido]';
  });
  texto = texto.replace(FONE_RE, (m) => {
    if (m.replace(/\D/g, '').length < 8) return m;
    encontrados.add('telefone');
    return '[telefone removido]';
  });
  // 3) devolve os códigos do CAR
  texto = texto.replace(/\u0000(\d+)\u0000/g, (_, i) => guardados[Number(i)]);
  return { texto, encontrados: [...encontrados] };
}

// Sal aleatório por processo: o identificador de sessão não pode ser revertido para o telefone.
const SAL = randomBytes(16);

/** Pseudônimo estável (por processo) para um remetente. Nunca guarde o identificador original. */
export function pseudonimo(canal, remetente) {
  return createHash('sha256').update(SAL).update(`${canal}:${remetente}`).digest('hex').slice(0, 16);
}
