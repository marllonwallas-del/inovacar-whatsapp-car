# Indicador-base de resposta às notificações (por UF e Brasil)

O Desafio 1 pede aumento da taxa de resposta dos pequenos produtores às notificações do CAR. Esta pasta
mede uma **linha de base** desse indicador com dado público, para servir de meta de um piloto.

## A conta

Para cada UF e para o Brasil, numa data de coleta:

```
proxy de resposta = R / (R + N)

R = imóveis na condição "Aguardando análise, após revisão ou atendimento da notificação"
N = imóveis na condição "Analisado, aguardando atendimento a notificação"
```

R são cadastros que já responderam à notificação e voltaram para a fila de análise. N são cadastros
notificados que ainda não responderam.

## Resultado da coleta de 09/12/2026

Arquivo: `resultado-2026-12-09.json`, gerado por:

```bash
python indicador.py contagens-2026-12-09-uf.csv --saida resultado-2026-12-09.json
```

Brasil: R = 134.859, N = 1.308.452, **proxy = 9,34%** (27 UFs, 8.592.590 imóveis na base).

As seis UFs com mais notificados sem resposta (N):

| UF | R | N | proxy |
|---|---:|---:|---:|
| PA | 0 | 264.625 | 0,00% |
| CE | 21.198 | 203.532 | 9,43% |
| MG | 12.406 | 161.564 | 7,13% |
| PI | 31.081 | 152.780 | 16,90% |
| SP | 45.984 | 144.161 | 24,18% |
| AL | 1.579 | 97.237 | 1,60% |

Pernambuco: R = 337, N = 404, proxy = 45,48%. Bahia e Espírito Santo: R = N = 0 (proxy indefinido).
As demais UFs estão no JSON.

## Como ler (limites)

- **É estoque, não fluxo.** O número diz, num dia, quantos dos cadastros que estão nessas duas condições
  já responderam. Não diz quantos responderam num período nem quanto tempo levaram. Um cadastro que
  respondeu e já foi analisado de novo sai de R e não aparece mais na conta.
- Para virar fluxo é preciso comparar coletas de dias diferentes (a coleta é diária). Com uma só rodada,
  só existe o estoque.
- **R = 0 não quer dizer que ninguém respondeu.** Em PA, RO, TO, MT, AC e SC há notificados (N > 0) e R = 0;
  pode ser que a UF não use essa condição na base federal (por exemplo, por ter sistema próprio de análise).
  Isso não foi conferido com os órgãos estaduais [VERIFICAR].
- Os nomes das condições são os da base pública do SICAR em 09/12/2026. Se mudarem, a coleta registra o
  resto na linha `__outras__` e o script deixa de achar a condição (a conta dá zero); conferir antes de usar
  uma série longa.
- Dado público agregado (contagens), sem geometria, sem nome nem CPF.

## Fonte e arquivos

- `contagens-2026-12-09-uf.csv`: cópia da coleta diária de 09/12/2026 (648 linhas de dados: 27 UFs ×
  condição, status, tipo e total). Contagens obtidas no GeoServer WFS público do SICAR
  (`https://geoserver.car.gov.br/geoserver/sicar/wfs`, `resultType=hits`). Dados do Serviço Florestal
  Brasileiro (SFB) / MGI.
- `indicador.py`: a conta (só biblioteca padrão do Python). Aceita vários CSVs e a opção `--data`.
- `test_indicador.py`: 3 testes (conta com números conhecidos, vários arquivos e escolha da data, e o JSON
  publicado é igual ao que o script gera a partir do CSV). Rodar com `python -m pytest -q`.
