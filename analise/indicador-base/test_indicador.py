"""Testes do indicador-base (proxy de resposta às notificações)."""
import csv
import json
import os

import indicador as I

AQUI = os.path.dirname(os.path.abspath(__file__))
CAB = ['data', 'nivel', 'uf', 'cod_ibge', 'dimensao', 'valor', 'n']


def escrever(caminho, linhas):
    with open(caminho, 'w', newline='', encoding='utf-8') as f:
        w = csv.writer(f)
        w.writerow(CAB)
        w.writerows(linhas)


def test_conta_por_uf_e_brasil(tmp_path):
    p = tmp_path / 'c.csv'
    escrever(p, [
        ['2026-01-01', 'UF', 'AA', '', 'total', '', '100'],
        ['2026-01-01', 'UF', 'AA', '', 'condicao', I.RESPONDIDO, '10'],
        ['2026-01-01', 'UF', 'AA', '', 'condicao', I.NOTIFICADO, '30'],
        ['2026-01-01', 'UF', 'AA', '', 'condicao', 'Aguardando análise', '60'],
        ['2026-01-01', 'UF', 'BB', '', 'total', '', '50'],
        ['2026-01-01', 'UF', 'BB', '', 'condicao', I.RESPONDIDO, '0'],
        ['2026-01-01', 'UF', 'BB', '', 'condicao', I.NOTIFICADO, '0'],
        ['2026-01-01', 'MUN', 'AA', '1234567', 'total', '', '999'],  # nível municipal é ignorado
    ])
    r = I.resultado(I.ler([p]), '2026-01-01')
    assert r['ufs']['AA']['proxy_resposta_pct'] == 25.0          # 10 / (10 + 30)
    assert r['ufs']['BB']['proxy_resposta_pct'] is None          # ninguém nas duas condições
    assert r['brasil'] == {'respondidos_R': 10, 'aguardando_resposta_N': 30, 'proxy_resposta_pct': 25.0,
                           'total_imoveis': 150, 'ufs_na_coleta': 2}


def test_varios_arquivos_e_escolha_da_data(tmp_path):
    a, b = tmp_path / 'a.csv', tmp_path / 'b.csv'
    escrever(a, [['2026-01-01', 'UF', 'AA', '', 'condicao', I.RESPONDIDO, '1'],
                 ['2026-01-01', 'UF', 'AA', '', 'condicao', I.NOTIFICADO, '3']])
    escrever(b, [['2026-01-02', 'UF', 'AA', '', 'condicao', I.RESPONDIDO, '2'],
                 ['2026-01-02', 'UF', 'AA', '', 'condicao', I.NOTIFICADO, '2']])
    d = I.ler([a, b])
    assert sorted(d) == ['2026-01-01', '2026-01-02']
    assert I.resultado(d, '2026-01-02')['brasil']['proxy_resposta_pct'] == 50.0
    saida = tmp_path / 'r.json'
    I.main([str(a), str(b), '--saida', str(saida)])          # sem --data usa a mais recente
    assert json.loads(saida.read_text())['data_da_coleta'] == '2026-01-02'


def test_resultado_publicado_bate_com_o_csv():
    """O JSON publicado tem de ser o que o script gera a partir do CSV copiado para esta pasta."""
    csv_publico = os.path.join(AQUI, 'contagens-2026-12-09-uf.csv')
    publicado = json.load(open(os.path.join(AQUI, 'resultado-2026-12-09.json'), encoding='utf-8'))
    assert publicado == I.resultado(I.ler([csv_publico]), '2026-12-09')
    assert publicado['brasil']['ufs_na_coleta'] == 27
