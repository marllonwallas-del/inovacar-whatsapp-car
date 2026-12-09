#!/usr/bin/env node
// Gera data/petrolina_car.min.json.gz a partir do recorte GeoJSON do SICAR.
// Guarda só as propriedades públicas (sem geometria) e um centróide aproximado.
// Uso: node scripts/build-data.js [entrada.geojson.gz] [saida.min.json.gz] [--data=AAAA-MM-DD]
import { readFileSync, writeFileSync, statSync } from 'node:fs';
import { gunzipSync, gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const opt = Object.fromEntries(args.filter((a) => a.startsWith('--')).map((a) => a.slice(2).split('=')));
const pos = args.filter((a) => !a.startsWith('--'));
const input = pos[0] ?? path.resolve(here, '../../dados/petrolina_car.geojson.gz');
const output = pos[1] ?? path.resolve(here, '../data/petrolina_car.min.json.gz');

export const CAMPOS = ['status_imovel', 'condicao', 'area', 'm_fiscal', 'tipo_imovel', 'municipio', 'uf', 'dat_criacao', 'lon', 'lat'];

// Centróide de área (fórmula do laço) do maior anel externo; aproximado, em graus.
export function centroide(geometry) {
  if (!geometry) return [null, null];
  const polys = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.type === 'MultiPolygon' ? geometry.coordinates : [];
  let A = 0, cx = 0, cy = 0, n = 0, sx = 0, sy = 0;
  for (const poly of polys) {
    const ring = poly[0] ?? [];
    for (let i = 0; i < ring.length - 1; i++) {
      const [x0, y0] = ring[i];
      const [x1, y1] = ring[i + 1];
      const f = x0 * y1 - x1 * y0;
      A += f; cx += (x0 + x1) * f; cy += (y0 + y1) * f;
      sx += x0; sy += y0; n++;
    }
  }
  const r = (v) => Math.round(v * 1e5) / 1e5;
  if (Math.abs(A) > 1e-12) return [r(cx / (3 * A)), r(cy / (3 * A))];
  return n ? [r(sx / n), r(sy / n)] : [null, null];
}

function main() {
  const raw = readFileSync(input);
  const json = JSON.parse((input.endsWith('.gz') ? gunzipSync(raw) : raw).toString('utf8'));
  const dataBase = opt.data ?? statSync(input).mtime.toISOString().slice(0, 10);
  const imoveis = {};
  for (const f of json.features) {
    const p = f.properties;
    const [lon, lat] = centroide(f.geometry);
    imoveis[p.cod_imovel] = [p.status_imovel, p.condicao, p.area, p.m_fiscal, p.tipo_imovel, p.municipio, p.uf, p.dat_criacao?.slice(0, 10) ?? null, lon, lat];
  }
  const out = {
    meta: {
      fonte: 'Base pública do SICAR (GeoServer WFS, camada sicar:sicar_imoveis_pe), SFB/MGI',
      recorte: 'Petrolina (PE), cod_municipio_ibge 2611101',
      data_base: dataBase,
      gerado_em: new Date().toISOString(),
      total: Object.keys(imoveis).length,
      campos: CAMPOS,
      observacao: 'Sem geometria e sem dados pessoais. Centróide aproximado (graus, EPSG:4326).',
    },
    imoveis,
  };
  writeFileSync(output, gzipSync(JSON.stringify(out), { level: 9 }));
  console.log(`ok: ${out.meta.total} imóveis -> ${output} (${statSync(output).size} bytes, data_base ${dataBase})`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
