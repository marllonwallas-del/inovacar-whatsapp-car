// Fonte padrão: dataset local (só propriedades públicas, sem geometria).
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';

export const ARQUIVO_PADRAO = fileURLToPath(new URL('../../data/petrolina_car.min.json.gz', import.meta.url));

/** Carrega o dataset (.json ou .json.gz) e devolve uma fonte com lookup(codigo). */
export function criarFonteLocal(arquivo = ARQUIVO_PADRAO) {
  const raw = readFileSync(arquivo);
  const json = JSON.parse((arquivo.endsWith('.gz') ? gunzipSync(raw) : raw).toString('utf8'));
  const { meta, imoveis } = json;
  const idx = Object.fromEntries(meta.campos.map((c, i) => [c, i]));
  return {
    nome: 'local',
    meta,
    total: Object.keys(imoveis).length,
    async lookup(codigo) {
      const r = Object.hasOwn(imoveis, codigo) ? imoveis[codigo] : null;
      if (!r) return null;
      return {
        codigo,
        status: r[idx.status_imovel],
        condicao: r[idx.condicao],
        area: r[idx.area],
        modulosFiscais: r[idx.m_fiscal],
        tipo: r[idx.tipo_imovel],
        municipio: r[idx.municipio],
        uf: r[idx.uf],
        criadoEm: r[idx.dat_criacao],
        centroide: r[idx.lon] != null ? { lon: r[idx.lon], lat: r[idx.lat] } : null,
        fonte: { nome: 'base pública do SICAR', data: meta.data_base, modo: 'local' },
      };
    },
  };
}
