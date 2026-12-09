#!/usr/bin/env python3
"""Indicador-base de resposta às notificações do CAR, por UF e Brasil.

Lê os CSVs da coleta diária de contagens públicas do SICAR (colunas: data, nivel, uf, cod_ibge, dimensao,
valor, n) e calcula, para cada data, por UF e para o Brasil:

    proxy de resposta = R / (R + N)
    R = imóveis em "Aguardando análise, após revisão ou atendimento da notificação"
    N = imóveis em "Analisado, aguardando atendimento a notificação"

É uma razão de ESTOQUE num dia (quantos já responderam entre os que foram notificados e ainda estão nessas
duas condições), não uma taxa de FLUXO (quantos responderam num período). Veja README.md.

Só usa biblioteca padrão. Uso:
    python indicador.py contagens-2026-12-09-uf.csv [outros.csv ...] [--saida resultado.json] [--data 2026-12-09]
"""
import argparse
import csv
import json
import sys

RESPONDIDO = 'Aguardando análise, após revisão ou atendimento da notificação'
NOTIFICADO = 'Analisado, aguardando atendimento a notificação'


def ler(caminhos):
    """Devolve {data: {uf: {'R': n, 'N': n, 'total': n}}} só com linhas de nível UF."""
    dados = {}
    for caminho in caminhos:
        with open(caminho, newline='', encoding='utf-8') as f:
            for linha in csv.DictReader(f):
                if linha['nivel'] != 'UF':
                    continue
                uf = dados.setdefault(linha['data'], {}).setdefault(linha['uf'], {'R': 0, 'N': 0, 'total': 0})
                n = int(linha['n'])
                if linha['dimensao'] == 'total':
                    uf['total'] = n
                elif linha['dimensao'] == 'condicao' and linha['valor'] == RESPONDIDO:
                    uf['R'] = n
                elif linha['dimensao'] == 'condicao' and linha['valor'] == NOTIFICADO:
                    uf['N'] = n
    return dados


def razao(r, n):
    """R / (R + N) em %, com 2 casas; None quando não há ninguém nas duas condições."""
    return None if r + n == 0 else round(100 * r / (r + n), 2)


def calcular(por_uf):
    """Recebe {uf: {'R','N','total'}} de uma data e devolve o resultado por UF e Brasil."""
    ufs = {}
    for uf in sorted(por_uf):
        v = por_uf[uf]
        ufs[uf] = {
            'respondidos_R': v['R'],
            'aguardando_resposta_N': v['N'],
            'proxy_resposta_pct': razao(v['R'], v['N']),
            'total_imoveis': v['total'],
        }
    r = sum(v['R'] for v in por_uf.values())
    n = sum(v['N'] for v in por_uf.values())
    return {
        'brasil': {
            'respondidos_R': r,
            'aguardando_resposta_N': n,
            'proxy_resposta_pct': razao(r, n),
            'total_imoveis': sum(v['total'] for v in por_uf.values()),
            'ufs_na_coleta': len(por_uf),
        },
        'ufs': ufs,
    }


def resultado(dados, data):
    return {
        'data_da_coleta': data,
        'fonte': 'Contagens públicas do SICAR (GeoServer WFS, resultType=hits), coleta diária por UF',
        'definicao': {
            'R': RESPONDIDO,
            'N': NOTIFICADO,
            'proxy_resposta_pct': '100 * R / (R + N)',
            'natureza': 'estoque num dia, não fluxo; ver README.md',
        },
        **calcular(dados[data]),
    }


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument('csv', nargs='+')
    ap.add_argument('--saida')
    ap.add_argument('--data', help='data da coleta (padrão: a mais recente nos arquivos)')
    a = ap.parse_args(argv)
    dados = ler(a.csv)
    if not dados:
        sys.exit('nenhuma linha de nível UF nos arquivos')
    data = a.data or max(dados)
    txt = json.dumps(resultado(dados, data), ensure_ascii=False, indent=2)
    if a.saida:
        with open(a.saida, 'w', encoding='utf-8') as f:
            f.write(txt + '\n')
    print(txt)


if __name__ == '__main__':
    main()
