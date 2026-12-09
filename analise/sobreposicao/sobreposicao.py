#!/usr/bin/env python3
"""Sobreposição entre imóveis do CAR (dados públicos do SICAR, sem nome nem CPF).

Mede a sobreposição entre pares de imóveis em PROJEÇÃO DE ÁREA IGUAL (Lambert Azimutal de Áreas Iguais
centrada no recorte), nunca em graus. Os limiares são parâmetros e a área é validada contra a área geodésica.

Uso: python sobreposicao.py recorte.geojson [--saida resultado.json] [--pares pares.csv]
                             [--min-ha 0.1] [--min-frac 0.01] [--regra e|ou] [--dup 0.95]

--regra e  (padrão): conta o par se a área em comum for >= min_ha E >= min_frac do menor imóvel.
--regra ou: conta o par se passar de QUALQUER um dos dois limiares (forma da IN SEMA-MT nº 4/2023, art. 47,
            § 1º: só deixa de ser sobreposição quando não passa de 0,5% do menor imóvel e de 0,25 ha).
--pares grava a tabela de pares (só códigos públicos do CAR, sem nome nem CPF) para o módulo de vizinhos.
"""
import argparse, csv, json, math, sys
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

def passa(inter_ha, frac, min_ha, min_frac, regra):
    if regra == 'ou':
        return inter_ha > min_ha or frac > min_frac
    return inter_ha >= min_ha and frac >= min_frac

def analisar(feats, min_ha=0.1, min_frac=0.01, dup=0.95, regra='e', pares_saida=None):
    """Mede a sobreposição. Se pares_saida for uma lista, recebe um dicionário por par contado."""
    if regra not in ('e', 'ou'): raise ValueError('regra deve ser "e" ou "ou"')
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
            if menor <= 0 or inter <= 0 or not passa(inter / HA, inter / menor, min_ha, min_frac, regra): continue
            pares.append((i, j, inter, inter / menor, inter / maior))
    com_sobr = set(); [com_sobr.update((i, j)) for i, j, *_ in pares]
    duplicados = [p for p in pares if p[3] >= dup and p[4] >= dup]
    modulo_ate4 = sum(1 for k in com_sobr if (feats[k][1].get('m_fiscal') or 99) <= 4)
    if pares_saida is not None:
        for i, j, inter, fm, fM in pares:
            a, b = sorted((feats[i][0], feats[j][0]))
            pares_saida.append({
                'cod_a': a, 'cod_b': b, 'area_comum_ha': round(inter / HA, 4),
                'frac_do_menor': round(fm, 4), 'frac_do_maior': round(fM, 4),
                'classe': 'quase_duplicado' if fm >= dup and fM >= dup else 'trecho_em_comum',
            })
        pares_saida.sort(key=lambda p: (p['cod_a'], p['cod_b']))
    return {
        'imoveis_analisados': len(feats), 'geometrias_invalidas_reparadas': invalidos,
        'projecao': 'LAEA centrada em lon0=%.4f lat0=%.4f (area igual)' % (lon0, lat0),
        'erro_relativo_max_area_vs_geodesica': erro_area, 'imoveis_checados_na_validacao': n_chk,
        'parametros': {'min_ha': min_ha, 'min_frac_do_menor': min_frac, 'regra': regra, 'duplicado_frac_mutua': dup},
        'pares_com_sobreposicao': len(pares), 'imoveis_com_sobreposicao': len(com_sobr),
        'pct_imoveis_com_sobreposicao': round(100 * len(com_sobr) / len(feats), 2),
        'imoveis_ate_4_modulos_com_sobreposicao': modulo_ate4,
        'area_total_sobreposta_ha': round(sum(p[2] for p in pares) / HA, 1),
        'pares_quase_duplicados': len(duplicados),
    }

CAMPOS_PARES = ['cod_a', 'cod_b', 'area_comum_ha', 'frac_do_menor', 'frac_do_maior', 'classe']

def gravar_pares(caminho, pares):
    with open(caminho, 'w', newline='', encoding='utf-8') as f:
        w = csv.DictWriter(f, fieldnames=CAMPOS_PARES); w.writeheader(); w.writerows(pares)

def main(argv=None):
    ap = argparse.ArgumentParser(); ap.add_argument('geojson'); ap.add_argument('--saida'); ap.add_argument('--pares')
    ap.add_argument('--min-ha', type=float, default=0.1); ap.add_argument('--min-frac', type=float, default=0.01); ap.add_argument('--dup', type=float, default=0.95)
    ap.add_argument('--regra', choices=('e', 'ou'), default='e')
    a = ap.parse_args(argv)
    pares = [] if a.pares else None
    r = analisar(carregar(a.geojson), a.min_ha, a.min_frac, a.dup, a.regra, pares)
    txt = json.dumps(r, ensure_ascii=False, indent=2)
    if a.saida: open(a.saida, 'w').write(txt + '\n')
    if a.pares: gravar_pares(a.pares, pares)
    print(txt)

if __name__ == '__main__': main()
