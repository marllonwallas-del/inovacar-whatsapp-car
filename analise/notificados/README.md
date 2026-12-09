# Sobreposição em imóveis notificados: São Raimundo Nonato-PI

Pergunta: entre os imóveis do CAR com a condição "Analisado, aguardando atendimento a notificação", a parcela com sobreposição a outro imóvel é diferente da parcela entre os demais?

Data da medição: 09/12/2026. Dados públicos do SICAR, sem nome nem CPF. Este diretório guarda só resultados agregados; o recorte geográfico (GeoJSON de 2.166.555 bytes) fica fora do repositório.

## Município e recorte

- **São Raimundo Nonato-PI**, código IBGE 2210607.
- Por que este: o Piauí tem 152.780 imóveis notificados (coleta diária de contagens do WFS do Sicar, 09/12/2026). Petrolina-PE, município da primeira análise (`../sobreposicao`), tem 0 notificados (recorte de 08/12/2026, 10.942 imóveis). A coleta ainda não tem contagem por município, então não houve ranking municipal: escolhemos um município do PI e conferimos antes, com 2 consultas de contagem (`resultType=hits`), que ele tem notificados em número suficiente para comparar (3.112 imóveis, 1.503 notificados). O município não representa o PI nem o Brasil.
- Recorte: WFS público `https://geoserver.car.gov.br/geoserver/sicar/wfs`, camada `sicar:sicar_imoveis_pi`, filtro `cod_municipio_ibge=2210607`, baixado com `scripts/ingest_wfs.py` do repositório da API (inovacar-api-car) em 1 página, com pausa de 3 s configurada entre páginas e o User-Agent trocado, só nesta execução, para um que identifica o projeto de pesquisa (o script, sem alteração, usa o próprio User-Agent). Extraído em 2026-12-09T10:43:59Z; 3.112 feições; arquivo `car_pi_2210607.geojson.gz` com 429.207 bytes e sha256 `82a6d58c…2340370` (completo em `resultado-sao-raimundo-nonato.json`, campo `recorte`).
- Imóveis analisados: 3.085 (tipo IRU, sem os cancelados; mesmo filtro de `../sobreposicao/sobreposicao.py`).

## Método

1. Sobreposição: a regra de `../sobreposicao/sobreposicao.py`. Projeção de área igual centrada no recorte; um imóvel "tem sobreposição" se divide com outro imóvel pelo menos 0,1 ha **e** pelo menos 1% da área do menor dos dois. `notificados.py` repete a regra para saber *quais* imóveis têm sobreposição e confere que o total bate com o script original.
2. Grupos pelo campo `condicao`: notificados = "Analisado, aguardando atendimento a notificação"; demais = todas as outras condições.
3. Comparação: diferença entre as duas porcentagens, com intervalo de confiança de 95% (Wald) e teste z de duas proporções (bicaudal). Intervalo de 95% de cada porcentagem pelo método de Wilson.
4. Comparação extra: notificados × imóveis analisados *sem* notificação (condições que começam com "Analisado", exceto a notificação). Isso afasta a explicação "os demais nem foram analisados ainda".
5. Sensibilidade: a mesma comparação com limiares mais rígidos (0,5 ha e 5%; 1 ha e 10%).

## Resultado (limiar padrão: 0,1 ha e 1%)

| | Imóveis | Com sobreposição | % | IC 95% |
|---|---:|---:|---:|---|
| Notificados | 1.503 | 1.301 | **86,56%** | 84,74 a 88,19 |
| Demais | 1.582 | 617 | **39,00%** | 36,63 a 41,43 |
| Analisados sem notificação | 641 | 270 | 42,12% | 38,36 a 45,98 |

- Notificados − demais: **+47,56 pontos percentuais** (IC 95%: 44,60 a 50,52); z = 27,2; p < 0,001.
- Notificados − analisados sem notificação: +44,44 p.p. (IC 95%: 40,25 a 48,63); z = 21,3; p < 0,001.
- Todo o município: 1.918 de 3.085 imóveis com sobreposição (62,17%); 2.141 pares; 48.749,4 ha sobrepostos (soma dos pares); 46 pares quase duplicados (≥ 95% de área em comum nos dois sentidos).

Sensibilidade (notificados × demais):

| Limiar | % notificados | % demais | Diferença (IC 95%) |
|---|---:|---:|---|
| 0,1 ha e 1% | 86,56 | 39,00 | 47,56 (44,60 a 50,52) |
| 0,5 ha e 5% | 78,31 | 27,69 | 50,62 (47,59 a 53,66) |
| 1 ha e 10% | 71,79 | 22,50 | 49,29 (46,22 a 52,35) |

Por condição, ver `por_condicao` no JSON.

## Tempo e memória (09/12/2026, máquina de 8 vCPU e 16 GB de RAM)

| Etapa | Tempo | Pico de memória (RSS) |
|---|---:|---:|
| Ingestão do WFS (1 página, 3.112 feições, rede incluída) | 2,25 s | 40,9 MB |
| `sobreposicao.py` (limiar padrão) | 0,68 s | 66,7 MB |
| `notificados.py` (comparações + 3 limiares) | 1,20 s | 69,2 MB |

Medido com `time.perf_counter()` e `resource.getrusage(...).ru_maxrss` no próprio processo, numa execução. `notificados.py` grava a sua medição no campo `execucao` do JSON.

## Limites (leia antes de usar o número)

- **Sobreposição é indício, não prova de erro.** Pode ser divisa mal desenhada, posse compartilhada, herança não partilhada ou erro de desenho.
- **Associação, não causa.** A base pública não diz o motivo da notificação. Não dá para afirmar que os imóveis foram notificados *por causa* da sobreposição.
- O teste supõe imóveis independentes, e não são: cada par conta dois imóveis e vizinhos se parecem. O intervalo real é mais largo que o calculado. A diferença é grande (mais de 40 p.p. em todos os limiares), mas o p-valor não deve ser lido ao pé da letra.
- Um município só. Não representa o Piauí nem o Brasil.
- Geometria de hoje: um imóvel pode ter sido redesenhado depois da notificação.
- Só sobreposição entre imóveis rurais (IRU). Não entram assentamentos, terras indígenas nem unidades de conservação.
- Os limiares (0,1 ha e 1%) são escolha nossa. Não achamos ainda a tolerância oficial do Sicar.

## Como reproduzir

```bash
# 1) baixar o recorte (repositório inovacar-api-car); fica fora deste repositório
python scripts/ingest_wfs.py --uf pi --ibge 2210607 --out ../dados/ingest-pi-2210607 --pause 3
gunzip -c ../dados/ingest-pi-2210607/car_pi_2210607.geojson.gz > ../dados/sao_raimundo_nonato_car.geojson

# 2) análise (neste diretório; precisa de shapely e pyproj)
python notificados.py ../dados/sao_raimundo_nonato_car.geojson \
  --municipio "São Raimundo Nonato-PI (IBGE 2210607)" \
  --manifesto ../dados/ingest-pi-2210607/manifest.json \
  --saida resultado-sao-raimundo-nonato.json

# 3) testes
python -m pytest -q
```

Os caminhos `../dados` são exemplos; use a pasta onde guardou o recorte. A base muda todo dia: uma nova extração pode dar números um pouco diferentes; compare o sha256.
