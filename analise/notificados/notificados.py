#!/usr/bin/env python3
"""Sobreposição entre imóveis do CAR: notificados x demais (dados públicos do SICAR, sem nome nem CPF).

Usa a mesma regra de `../sobreposicao/sobreposicao.py` (projeção de área igual, limiares min_ha e
min_frac) e separa os imóveis pelo campo `condicao`:
  notificados = "Analisado, aguardando atendimento a notificação"; demais = todas as outras condições.
Compara "% com sobreposição" dos dois grupos com teste de duas proporções (z, bicaudal) e
intervalo de confiança de 95% da diferença (Wald, sem agrupar).

Uso: python notificados.py recorte.geojson [--saida resultado.json] [--municipio NOME] [--manifesto manifest.json]
"""
import argparse, json, math, os, resource, sys, time
from collections import Counter

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'sobreposicao'))
import sobreposicao as S  # noqa: E402
from shapely.strtree import STRtree  # noqa: E402

NOTIF = 'Analisado, aguardando atendimento a notificação'
LIMIARES = ((0.1, 0.01), (0.5, 0.05), (1.0, 0.10))  # os mesmos de ../sobreposicao/sensibilidade.txt
Z95 = 1.959963984540054


def projetar_todos(feats):
    lon0 = sum(g.centroid.x for _, _, g in feats) / len(feats)
    lat0 = sum(g.centroid.y for _, _, g in feats) / len(feats)
    tr = S.Transformer.from_crs('EPSG:4326', S.crs_area_igual(lon0, lat0), always_xy=True)
    return [S.projetar(g, tr) for _, _, g in feats]


def indices_com_sobreposicao(gs, min_ha=0.1, min_frac=0.01):
    """Índices dos imóveis que têm ao menos um par acima dos limiares (mesma regra de S.analisar)."""
    areas = [g.area for g in gs]
    arvore = STRtree(gs)
    com = set()
    for i, g in enumerate(gs):
        for j in arvore.query(g, predicate='intersects'):
            if j <= i:
                continue
            inter = g.intersection(gs[j]).area
            menor = min(areas[i], areas[j])
            if menor <= 0 or inter / S.HA < min_ha or inter / menor < min_frac:
                continue
            com.update((i, int(j)))
    return com


def wilson(x, n):
    if n == 0:
        return (None, None)
    p = x / n; d = 1 + Z95 ** 2 / n
    c = (p + Z95 ** 2 / (2 * n)) / d
    m = Z95 * math.sqrt(p * (1 - p) / n + Z95 ** 2 / (4 * n * n)) / d
    return (round(100 * (c - m), 2), round(100 * (c + m), 2))


def duas_proporcoes(x1, n1, x2, n2):
    """Diferença p1 - p2 (pontos percentuais), IC 95% (Wald) e teste z bicaudal com proporção agrupada."""
    p1, p2 = x1 / n1, x2 / n2
    dif = p1 - p2
    ep = math.sqrt(p1 * (1 - p1) / n1 + p2 * (1 - p2) / n2)
    pc = (x1 + x2) / (n1 + n2)
    ep0 = math.sqrt(pc * (1 - pc) * (1 / n1 + 1 / n2))
    z = dif / ep0 if ep0 > 0 else 0.0
    return {
        'pct_grupo1': round(100 * p1, 2), 'pct_grupo2': round(100 * p2, 2),
        'diferenca_pp': round(100 * dif, 2),
        'ic95_diferenca_pp': [round(100 * (dif - Z95 * ep), 2), round(100 * (dif + Z95 * ep), 2)],
        'z': round(z, 3), 'p_valor_bicaudal': float('%.3g' % math.erfc(abs(z) / math.sqrt(2))),
        'razao_pct': round(p1 / p2, 3) if p2 > 0 else None,
    }


def analisado_sem_notificacao(cond):
    return bool(cond) and cond.startswith('Analisado') and cond != NOTIF


def comparar(feats, com, outros=lambda cond: cond != NOTIF):
    """Grupo 1 = notificados; grupo 2 = imóveis cuja condição satisfaz `outros` (padrão: todos os demais)."""
    notif = [k for k, (_, p, _) in enumerate(feats) if p.get('condicao') == NOTIF]
    demais = [k for k, (_, p, _) in enumerate(feats) if p.get('condicao') != NOTIF and outros(p.get('condicao'))]
    x1 = sum(1 for k in notif if k in com); x2 = sum(1 for k in demais if k in com)
    r = {'notificados': {'n': len(notif), 'com_sobreposicao': x1, 'ic95_pct_wilson': wilson(x1, len(notif))},
         'demais': {'n': len(demais), 'com_sobreposicao': x2, 'ic95_pct_wilson': wilson(x2, len(demais))}}
    if notif and demais:
        r['teste'] = duas_proporcoes(x1, len(notif), x2, len(demais))
    return r


def por_condicao(feats, com):
    tot = Counter(p.get('condicao') for _, p, _ in feats)
    cs = Counter(feats[k][1].get('condicao') for k in com)
    return [{'condicao': c, 'n': n, 'com_sobreposicao': cs[c], 'pct': round(100 * cs[c] / n, 2)}
            for c, n in tot.most_common()]


def main(argv=None):
    ap = argparse.ArgumentParser(); ap.add_argument('geojson'); ap.add_argument('--saida')
    ap.add_argument('--municipio', default='')
    ap.add_argument('--manifesto', help='manifest.json da ingestão (copia fonte, data, contagem e sha256)')
    a = ap.parse_args(argv)
    t0 = time.perf_counter()
    feats = S.carregar(a.geojson)
    gs = projetar_todos(feats)
    base = S.analisar(feats)  # resultado de referência do script original (limiar padrão)
    com = indices_com_sobreposicao(gs)
    assert len(com) == base['imoveis_com_sobreposicao'], 'regra divergente de sobreposicao.py'
    sens = []
    for mh, mf in LIMIARES:
        c = com if (mh, mf) == LIMIARES[0] else indices_com_sobreposicao(gs, mh, mf)
        cmp_ = comparar(feats, c)
        sens.append({'min_ha': mh, 'min_frac_do_menor': mf, 'imoveis_com_sobreposicao': len(c),
                     'pct_notificados': cmp_['teste']['pct_grupo1'] if 'teste' in cmp_ else None,
                     'pct_demais': cmp_['teste']['pct_grupo2'] if 'teste' in cmp_ else None,
                     'diferenca_pp': cmp_['teste']['diferenca_pp'] if 'teste' in cmp_ else None,
                     'ic95_diferenca_pp': cmp_['teste']['ic95_diferenca_pp'] if 'teste' in cmp_ else None})
    fonte = None
    if a.manifesto:
        with open(a.manifesto, encoding='utf-8') as fh:
            m = json.load(fh)
        fonte = [{k: d.get(k) for k in ('arquivo', 'uf', 'municipio_ibge', 'fonte', 'extraido_em', 'contagem', 'sha256', 'bytes')}
                 for d in m.get('datasets', [])]
    r = {
        'municipio': a.municipio,
        'recorte': fonte,
        'filtro': 'tipo_imovel = IRU e status_imovel diferente de CA (igual a sobreposicao.py)',
        'grupo_notificados': 'condicao = "%s"' % NOTIF,
        'sobreposicao_geral': base,
        'notificados_x_demais': comparar(feats, com),
        'notificados_x_analisados_sem_notificacao': comparar(feats, com, analisado_sem_notificacao),
        'por_condicao': por_condicao(feats, com),
        'sensibilidade_limiares': sens,
        'execucao': {'tempo_s': round(time.perf_counter() - t0, 2),
                     'pico_memoria_rss_mb': round(resource.getrusage(resource.RUSAGE_SELF).ru_maxrss / 1024, 1)},
    }
    txt = json.dumps(r, ensure_ascii=False, indent=2)
    if a.saida:
        with open(a.saida, 'w', encoding='utf-8') as fh:
            fh.write(txt + '\n')
    print(txt)


if __name__ == '__main__':
    main()
