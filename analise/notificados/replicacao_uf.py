#!/usr/bin/env python3
"""Repete, município a município de uma UF, a comparação notificados x demais de notificados.py.

Lê arquivos .geojson (descompactados) de um diretório, um município por vez, e grava um resumo.
Não acessa a rede.
Uso: python replicacao_uf.py <dir_geojson> --saida resultado-replicacao.json
"""
import argparse, glob, json, math, os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'sobreposicao'))
from . try:
    from . import notificados as N  # noqa: E402
except ImportError:
    import notificados as N  # noqa: E402
import sobreposicao as S  # noqa: E402

def main():
    ap = argparse.ArgumentParser(); ap.add_argument('dir'); ap.add_argument('--saida')
    a = ap.parse_args()
    t0 = time.time()
    linhas = []
    tot = {'not_n': 0, 'not_com': 0, 'dem_n': 0, 'dem_com': 0}
    for path in sorted(glob.glob(os.path.join(a.dir, '*.geojson'))):
        feats = S.carregar(path)
        if len(feats) < 2:
            continue
        gs = N.projetar_todos(feats)
        com = N.indices_com_sobreposicao(gs)
        cmp_ = N.comparar(feats, com)
        n, d = cmp_['notificados'], cmp_['demais']
        if n['n'] == 0:
            continue
        ibge = os.path.basename(path).split('_')[2].split('.')[0]
        linhas.append({'ibge': ibge, 'notificados_n': n['n'], 'notificados_com_sobreposicao': n['com_sobreposicao'],
                       'demais_n': d['n'], 'demais_com_sobreposicao': d['com_sobreposicao'],
                       'pct_notificados': round(100 * n['com_sobreposicao'] / n['n'], 2),
                       'pct_demais': round(100 * d['com_sobreposicao'] / d['n'], 2) if d['n'] else None})
    linhas.sort(key=lambda x: -x['notificados_n'])
    for l in linhas:
        tot['not_n'] += l['notificados_n']; tot['not_com'] += l['notificados_com_sobreposicao']
        tot['dem_n'] += l['demais_n']; tot['dem_com'] += l['demais_com_sobreposicao']
    direcao = {'notificados_maior': 0, 'demais_maior': 0, 'igual': 0}
    for l in linhas:
        if l['demais_n'] == 0: continue
        direcao['notificados_maior' if l['pct_notificados'] > l['pct_demais'] else ('demais_maior' if l['pct_notificados'] < l['pct_demais'] else 'igual')] += 1
    r = {
        'descricao': 'Notificados = condicao "Analisado, aguardando atendimento a notificação"; demais = outras condições. Mesma regra de sobreposição (0,1 ha e 1% do menor). Sobreposição calculada dentro de cada município.',
        'municipios_com_notificados': len(linhas),
        'total': {**tot,
                  'pct_notificados': round(100 * tot['not_com'] / tot['not_n'], 2) if tot['not_n'] else None,
                  'pct_demais': round(100 * tot['dem_com'] / tot['dem_n'], 2) if tot['dem_n'] else None},
        'direcao_por_municipio': direcao,
        'municipios': linhas,
        'tempo_s': round(time.time() - t0, 1),
    }
    txt = json.dumps(r, ensure_ascii=False, indent=1)
    if a.saida: open(a.saida, 'w', encoding='utf-8').write(txt + '\n')
    print(json.dumps({k: v for k, v in r.items() if k != 'municipios'}, ensure_ascii=False, indent=1))
    for l in linhas[:12]: print(l)
main()
