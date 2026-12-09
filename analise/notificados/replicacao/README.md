# Repetição da comparação "notificados × demais" em Pernambuco

Mesma regra de `notificados.py` (limiar 0,1 ha e 1% do menor; sobreposição calculada dentro de cada município). Fonte: WFS público do Sicar, extração de 09/12/2026, 185 arquivos por município. Não acessa a rede: `python replicacao_uf.py <diretório com os .geojson descompactados> --saida resultado.json`.

## Resultado

- Municípios de PE com ao menos um notificado: **29** (PE inteiro tem 404 notificados).
- Total: **48.88%** dos 403 notificados têm sobreposição, contra **58.8%** dos demais.
- Direção por município: notificados maior em 8; demais maior em 21.
- São Raimundo Nonato-PI (um município): 86,6% × 39,0%. **A associação não se repete em PE.**

| IBGE | Notificados | % com sobreposição | Demais | % com sobreposição |
|---|---|---|---|---|
| 2603926 | 118 | 50,0% | 895 | 80,78% |
| 2605707 | 92 | 50,0% | 1737 | 64,19% |
| 2601102 | 61 | 88,52% | 15529 | 55,1% |
| 2608057 | 21 | 42,86% | 571 | 36,95% |
| 2615805 | 18 | 0,0% | 4664 | 59,93% |
| 2614808 | 17 | 5,88% | 2066 | 59,78% |
| 2603603 | 14 | 7,14% | 139 | 35,97% |
| 2605202 | 14 | 64,29% | 761 | 80,68% |
| 2607000 | 8 | 75,0% | 2350 | 53,32% |
| 2607505 | 7 | 42,86% | 6387 | 74,82% |
| 2610905 | 5 | 40,0% | 2839 | 40,26% |
| 2600500 | 4 | 0,0% | 4525 | 50,85% |
| 2606606 | 3 | 0,0% | 3318 | 80,56% |
| 2610608 | 3 | 66,67% | 1351 | 37,6% |
| 2600906 | 2 | 100,0% | 1413 | 84,78% |
| 2609006 | 2 | 50,0% | 442 | 33,26% |
| 2609402 | 2 | 50,0% | 301 | 34,88% |
| 2604809 | 1 | 0,0% | 751 | 92,28% |
| 2605152 | 1 | 100,0% | 5910 | 50,98% |
| 2606507 | 1 | 0,0% | 2498 | 57,89% |
| 2607307 | 1 | 0,0% | 4831 | 52,25% |
| 2607653 | 1 | 0,0% | 1587 | 83,05% |
| 2608750 | 1 | 0,0% | 1775 | 60,96% |
| 2609105 | 1 | 0,0% | 1482 | 86,77% |
| 2611002 | 1 | 0,0% | 1712 | 88,96% |
| 2611200 | 1 | 0,0% | 1696 | 19,34% |
| 2612208 | 1 | 0,0% | 2394 | 47,95% |
| 2613206 | 1 | 0,0% | 3767 | 52,96% |
| 2614303 | 1 | 0,0% | 1639 | 54,0% |

Limites: associação, não causa; a base não diz o motivo da notificação; PE tem poucos notificados (404) e vários municípios têm de 1 a 3; sobreposição entre imóveis de municípios vizinhos não é contada.
