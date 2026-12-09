"""Testes da comparação notificados x demais."""
import json
from pyproj import Geod
from shapely.geometry import box, mapping
import notificados as N

G = Geod(ellps='WGS84')


def quadrado(lon, lat, lado_m):
    lon2, _, _ = G.fwd(lon, lat, 90, lado_m); _, lat2, _ = G.fwd(lon, lat, 0, lado_m)
    return box(lon, lat, lon2, lat2)


def feat(cod, geom, cond):
    return (cod, {'cod_imovel': cod, 'm_fiscal': 1, 'tipo_imovel': 'IRU', 'status_imovel': 'AT', 'condicao': cond}, geom)


def cenario():
    a = quadrado(-42.70, -9.00, 1000)
    lon_b, _, _ = G.fwd(-42.70, -9.00, 90, 500)
    b = quadrado(lon_b, -9.00, 1000)           # sobrepõe 50% de a
    c = quadrado(-42.50, -9.00, 1000)          # isolado
    d = quadrado(-42.30, -9.00, 1000)          # isolado
    return [feat('a', a, N.NOTIF), feat('b', b, 'Aguardando análise'),
            feat('c', c, N.NOTIF), feat('d', d, 'Aguardando análise')]


def test_duas_proporcoes_valores_conhecidos():
    r = N.duas_proporcoes(60, 100, 40, 100)
    assert r['diferenca_pp'] == 20.0
    assert r['ic95_diferenca_pp'] == [6.42, 33.58]   # 20 +- 1,96 * sqrt(2 * 0,24/100)
    assert r['z'] == 2.828                            # 0,2 / sqrt(0,25 * 0,02)
    assert abs(r['p_valor_bicaudal'] - 0.00468) < 1e-5
    assert r['razao_pct'] == 1.5


def test_proporcoes_iguais_dao_z_zero():
    r = N.duas_proporcoes(30, 100, 30, 100)
    assert r['z'] == 0 and r['p_valor_bicaudal'] == 1.0 and r['diferenca_pp'] == 0


def test_wilson_cobre_extremos():
    lo, hi = N.wilson(0, 10)
    assert lo == 0 and 25 < hi < 35
    assert N.wilson(0, 0) == (None, None)


def test_mesma_regra_de_sobreposicao_py():
    feats = cenario()
    com = N.indices_com_sobreposicao(N.projetar_todos(feats))
    assert com == {0, 1}
    assert len(com) == N.S.analisar(feats)['imoveis_com_sobreposicao']


def test_comparar_e_por_condicao():
    feats = cenario()
    r = N.comparar(feats, {0, 1})
    assert r['notificados'] == {'n': 2, 'com_sobreposicao': 1, 'ic95_pct_wilson': N.wilson(1, 2)}
    assert r['demais']['n'] == 2 and r['demais']['com_sobreposicao'] == 1
    assert r['teste']['diferenca_pp'] == 0
    pc = {x['condicao']: x for x in N.por_condicao(feats, {0, 1})}
    assert pc[N.NOTIF]['pct'] == 50.0


def test_main_grava_json(tmp_path):
    fc = {'type': 'FeatureCollection', 'features': [
        {'type': 'Feature', 'geometry': mapping(g), 'properties': p} for _, p, g in cenario()]}
    src = tmp_path / 'r.geojson'; src.write_text(json.dumps(fc))
    out = tmp_path / 'o.json'
    man = tmp_path / 'manifest.json'
    man.write_text(json.dumps({'datasets': [{'arquivo': 'x.geojson.gz', 'contagem': 4, 'sha256': 'abc', 'segredo': 'nao copia'}]}))
    N.main([str(src), '--saida', str(out), '--municipio', 'Teste', '--manifesto', str(man)])
    r = json.loads(out.read_text())
    assert r['recorte'][0]['sha256'] == 'abc' and 'segredo' not in r['recorte'][0]
    assert r['sobreposicao_geral']['imoveis_com_sobreposicao'] == 2
    assert r['notificados_x_demais']['notificados']['com_sobreposicao'] == 1
    assert len(r['sensibilidade_limiares']) == 3


def test_comparar_so_analisados_sem_notificacao():
    feats = cenario() + [feat('e', quadrado(-42.10, -9.00, 1000), 'Analisado, em conformidade com a Lei nº 12.651/2012')]
    r = N.comparar(feats, {0, 1}, N.analisado_sem_notificacao)
    assert r['notificados']['n'] == 2 and r['demais'] == {'n': 1, 'com_sobreposicao': 0, 'ic95_pct_wilson': N.wilson(0, 1)}
    assert not N.analisado_sem_notificacao(N.NOTIF) and not N.analisado_sem_notificacao('Aguardando análise')
