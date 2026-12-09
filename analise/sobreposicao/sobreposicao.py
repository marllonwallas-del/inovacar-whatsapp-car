#!/usr/bin/env python3
"""Sobreposição entre imóveis do CAR (dados públicos do SICAR, sem nome nem CPF).

Mede a sobreposição entre pares de imóveis em PROJEÇÃO DE ÁREA IGUAL (Lambert Azimutal de Áreas Iguais
centrada no recorte), nunca em graus. Os limiares são parâmetros e a área é validada contra a área geodésica.

Uso: python sobreposicao.py recorte.geojson [--saida resultado.json] [--min-ha 0.1] [--min-frac 0.01] [--dup 0.95]
"""
import argparse, json, math, sys
from shapely.geometry import shape
from shapely.ops import transform  # noqa
from shapely.strtree import STRtree
from shapely.validation import make_valid
from pyproj import CRS, Geod, Transformer

HA = 10_000.0

def crs_area_igual(lon0, lat0):
    return CRS.from_proj4(f'+proj=laea +lat_0={lat0:.6f} +lon_0={lon0:.6f} +x_0=0 +y_0=0 +datum=WGS84 +units=m +no_defs')

def projetar(geom, tr):
    g = transform(tr.transform, geom)
    if not g.is_valid: g = make_valid(g)
    return g

def carregar(path, tipos=('IRU',), excluir_status=('CA',)):
    d = json.load(open(path))
    feats = []
    for f in d['features']:
        p = f['properties']
        if tipos and p.get('tipo_imovel') not in tipos: continue
        if p.get('status_imovel') in excluir_status: continue
        if not f.get('geometry'): continue
        feats.append((p['cod_imovel'], p, shape(f['geometry'])))
    return feats

def validar_area(feats, tr, tol=0.002):
    """Compara área projetada x área geodésica (WGS84). Devolve o maior erro relativo e o nº de imóveis checados."""
    geod = Geod(ellps='WGS84'); pior = 0.0; n = 0
    for _, _, g in feats[:2000]:
        ag = abs(geod.geometry_area_perimeter(g)[0])
        if ag < 1: continue
        ap = projetar(g, tr).area
        pior = max(pior, abs(ap - ag) / ag); n += 1
    return pior, n

def analisar(feats, min_ha=0.1, min_frac=0.01, dup=0.95):
    lons = [g.centroid.x for _, _, g in feats]; lats = [g.centroid.y for _, _, g in feats]
    lon0 = sum(lons) / len(lons); lat0 = sum(lats) / len(lats)
    tr = Transformer.from_crs('EPSG:4326', crs_area_igual(lon0, lat0), always_xy=True)
    erro_area, n_chk = validar_area(feats, tr)
    gs = [projetar(g, tr) for _, _, g in feats]
    areas = [g.area for g in gs]
    arvore = STRtree(gs)
    pares = []; invalidos = sum(1 for _, _, g in feats if not g.is_valid)
    for i, g in enumerate(gs):
        for j in arvore.query(g, predicate='intersects'):
            if j <= i: continue
            inter = g.intersection(gs[j]).area
            menor = min(areas[i], areas[j]); maior = max(areas[i], areas[j])
            if menor <= 0 or inter / HA < min_ha or inter / menor < min_frac: continue
            pares.append((i, j, inter, inter / menor, inter / maior))
    com_sobr = set(); [com_sobr.update((i, j)) for i, j, *_ in pares]
    duplicados = [p for p in pares if p[3] >= dup and p[4] >= dup]
    modulo_ate4 = sum(1 for k in com_sobr if (feats[k][1].get('m_fiscal') or 99) <= 4)
    return {
        'imoveis_analisados': len(feats), 'geometrias_invalidas_reparadas': invalidos,
        'projecao': 'LAEA centrada em lon0=%.4f lat0=%.4f (area igual)' % (lon0, lat0),
        'erro_relativo_max_area_vs_geodesica': erro_area, 'imoveis_checados_na_validacao': n_chk,
        'parametros': {'min_ha': min_ha, 'min_frac_do_menor': min_frac, 'duplicado_frac_mutua': dup},
        'pares_com_sobreposicao': len(pares), 'imoveis_com_sobreposicao': len(com_sobr),
        'pct_imoveis_com_sobreposicao': round(100 * len(com_sobr) / len(feats), 2),
        'imoveis_ate_4_modulos_com_sobreposicao': modulo_ate4,
        'area_total_sobreposta_ha': round(sum(p[2] for p in pares) / HA, 1),
        'pares_quase_duplicados': len(duplicados),
    }

def main():
    ap = argparse.ArgumentParser(); ap.add_argument('geojson'); ap.add_argument('--saida')
    ap.add_argument('--min-ha', type=float, default=0.1); ap.add_argument('--min-frac', type=float, default=0.01); ap.add_argument('--dup', type=float, default=0.95)
    a = ap.parse_args()
    r = analisar(carregar(a.geojson), a.min_ha, a.min_frac, a.dup)
    txt = json.dumps(r, ensure_ascii=False, indent=2)
    if a.saida: open(a.saida, 'w').write(txt + '\n')
    print(txt)

if __name__ == '__main__': main()
