// Fonte opcional "ao vivo": WFS público do SICAR (GeoServer). Só é usada com CAR_LIVE=1.
// Nunca é usada nos testes (eles só testam a montagem da URL).
import { validarCodigo } from '../carCode.js';

export const WFS_BASE = 'https://geoserver.car.gov.br/geoserver/sicar/wfs';
const CAMPOS = 'cod_imovel,status_imovel,dat_criacao,area,condicao,uf,municipio,m_fiscal,tipo_imovel';

/** Monta a URL GetFeature para um código já validado (sem geometria, 1 registro). */
export function montarUrlWfs(codigo) {
  const v = validarCodigo(codigo);
  if (!v.ok) throw new Error('código inválido');
  const p = new URLSearchParams({
    service: 'WFS', version: '2.0.0', request: 'GetFeature',
    typeNames: `sicar:sicar_imoveis_${v.uf.toLowerCase()}`,
    outputFormat: 'application/json', count: '1', propertyName: CAMPOS,
    // Seguro: o código validado só tem [A-Z0-9-], então não há como injetar CQL.
    CQL_FILTER: `cod_imovel='${v.codigo}'`,
  });
  return `${WFS_BASE}?${p}`;
}

export function criarFonteAoVivo({ fetchImpl = globalThis.fetch, timeoutMs = 8000, hoje = () => new Date() } = {}) {
  return {
    nome: 'ao_vivo',
    async lookup(codigo) {
      const res = await fetchImpl(montarUrlWfs(codigo), { signal: AbortSignal.timeout(timeoutMs), headers: { accept: 'application/json' } });
      if (!res.ok) throw new Error(`WFS HTTP ${res.status}`);
      const json = await res.json();
      const p = json?.features?.[0]?.properties;
      if (!p) return null;
      return {
        codigo: p.cod_imovel, status: p.status_imovel, condicao: p.condicao, area: p.area,
        modulosFiscais: p.m_fiscal, tipo: p.tipo_imovel, municipio: p.municipio, uf: p.uf,
        criadoEm: p.dat_criacao?.slice(0, 10) ?? null, centroide: null,
        fonte: { nome: 'base pública do SICAR', data: hoje().toISOString().slice(0, 10), modo: 'ao_vivo' },
      };
    },
  };
}

/** Tenta ao vivo; se falhar ou não achar, usa a fonte local. */
export function comFallback(aoVivo, local, aoFalhar = () => {}) {
  return {
    nome: 'ao_vivo+local',
    meta: local.meta,
    async lookup(codigo) {
      try {
        const r = await aoVivo.lookup(codigo);
        if (r) return r;
      } catch (e) {
        aoFalhar(e);
      }
      return local.lookup(codigo);
    },
  };
}
