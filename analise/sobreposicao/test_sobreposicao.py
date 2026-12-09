"""Testes automatizados da conta de sobreposição (projeção de área igual)."""
import json, math, os, tempfile
import pytest
from shapely.geometry import box, mapping
from pyproj import Geod
import sobreposicao as S

def quadrado(lon, lat, lado_m):
    """Quadrado (em graus) com ~lado_m metros no equador/latitude dada."""
    g = Geod(ellps='WGS84')
    lon2, _, _ = g.fwd(lon, lat, 90, lado_m); _, lat2, _ = g.fwd(lon, lat, 0, lado_m)
    return box(lon, lat, lon2, lat2)

def feat(cod, geom, m=2, tipo='IRU', status='AT'):
    return (cod, {'cod_imovel': cod, 'm_fiscal': m, 'tipo_imovel': tipo, 'status_imovel': status}, geom)

def test_area_projetada_bate_com_geodesica():
    g = quadrado(-40.5, -9.4, 1000)  # ~100 ha
    tr = S.Transformer.from_crs('EPSG:4326', S.crs_area_igual(-40.5, -9.4), always_xy=True)
    erro, n = S.validar_area([feat('a', g)], tr)
    assert n == 1 and erro < 0.002

def test_sobreposicao_conhecida():
    a = quadrado(-40.50, -9.40, 1000)       # 100 ha
    # b desloca 500 m a leste: sobreposição = 500x1000 m = 50 ha = 50% de cada
    from pyproj import Geod
    lon_b, _, _ = Geod(ellps='WGS84').fwd(-40.50, -9.40, 90, 500)
    b = quadrado(lon_b, -9.40, 1000)
    r = S.analisar([feat('a', a), feat('b', b)])
    assert r['pares_com_sobreposicao'] == 1 and r['imoveis_com_sobreposicao'] == 2
    assert abs(r['area_total_sobreposta_ha'] - 50.0) < 0.5
    assert r['pares_quase_duplicados'] == 0

def test_duplicado_e_disjunto():
    a = quadrado(-40.50, -9.40, 1000); b = quadrado(-40.50, -9.40, 1000)
    c = quadrado(-40.30, -9.40, 1000)
    r = S.analisar([feat('a', a), feat('b', b), feat('c', c)])
    assert r['pares_com_sobreposicao'] == 1 and r['pares_quase_duplicados'] == 1 and r['imoveis_com_sobreposicao'] == 2

def test_toque_so_na_borda_e_sliver_nao_contam():
    a = quadrado(-40.50, -9.40, 1000)
    from pyproj import Geod
    lon_b, _, _ = Geod(ellps='WGS84').fwd(-40.50, -9.40, 90, 1000)
    b = quadrado(lon_b, -9.40, 1000)  # encosta, sem sobrepor
    lon_c, _, _ = Geod(ellps='WGS84').fwd(-40.50, -9.40, 90, 999.5)
    c = quadrado(lon_c, -9.40, 1000)  # sliver de ~0,05 ha (50 m2*... < 0,1 ha)
    r = S.analisar([feat('a', a), feat('b', b)])
    assert r['pares_com_sobreposicao'] == 0
    r2 = S.analisar([feat('a', a), feat('c', c)])
    assert r2['pares_com_sobreposicao'] == 0   # 0,5 m x 1000 m = 0,05 ha < 0,1 ha

def test_grau_plano_erraria():
    """Documenta por que não se usa graus: em latitude alta o 'grau quadrado' distorce a área."""
    g = box(0, 60, 1, 61)
    tr = S.Transformer.from_crs('EPSG:4326', S.crs_area_igual(0.5, 60.5), always_xy=True)
    assert abs(S.projetar(g, tr).area - abs(S.Geod(ellps='WGS84').geometry_area_perimeter(g)[0])) / S.projetar(g, tr).area < 0.002
    assert g.area * 111_000**2 > 1.5 * S.projetar(g, tr).area   # 1 grau^2 x 111km^2 superestima muito em lat 60

def test_filtra_tipo_e_cancelados(tmp_path):
    fc = {'type': 'FeatureCollection', 'features': []}
    for cod, tipo, st in (('x1', 'IRU', 'AT'), ('x2', 'AST', 'AT'), ('x3', 'IRU', 'CA')):
        fc['features'].append({'type': 'Feature', 'geometry': mapping(quadrado(-40.5, -9.4, 500)), 'properties': {'cod_imovel': cod, 'tipo_imovel': tipo, 'status_imovel': st, 'm_fiscal': 1}})
    p = tmp_path / 'a.geojson'; p.write_text(json.dumps(fc))
    assert [c for c, _, _ in S.carregar(str(p))] == ['x1']

def test_regra_ou_e_tabela_de_pares(tmp_path):
    """Regra 'ou' (IN SEMA-MT 4/2023, art. 47, § 1º) conta trecho pequeno em imóvel pequeno; a tabela de pares sai ordenada."""
    a = quadrado(-40.50, -9.40, 100)                       # ~1 ha
    lon_b, _, _ = Geod(ellps='WGS84').fwd(-40.50, -9.40, 90, 98)
    b = quadrado(lon_b, -9.40, 100)                        # 2 m x 100 m = 0,02 ha = 2% do menor
    fs = [feat('z', a), feat('y', b)]
    assert S.analisar(fs)['pares_com_sobreposicao'] == 0                                   # 'e': 0,02 ha < 0,1 ha
    pares = []
    r = S.analisar(fs, min_ha=0.25, min_frac=0.005, regra='ou', pares_saida=pares)
    assert r['pares_com_sobreposicao'] == 1 and r['parametros']['regra'] == 'ou'
    assert pares[0]['cod_a'] == 'y' and pares[0]['cod_b'] == 'z' and pares[0]['classe'] == 'trecho_em_comum'
    assert abs(pares[0]['area_comum_ha'] - 0.02) < 0.002
    p = tmp_path / 'p.csv'; S.gravar_pares(str(p), pares)
    assert p.read_text().splitlines()[0] == ','.join(S.CAMPOS_PARES)
    with pytest.raises(ValueError): S.analisar(fs, regra='x')
