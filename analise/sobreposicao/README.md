# Sobreposição entre imóveis do CAR (Petrolina-PE)
`sobreposicao.py` mede a sobreposição entre pares de imóveis rurais ativos (tipo IRU, status diferente de cancelado) do recorte público do SICAR, em projeção de área igual (LAEA centrada no recorte). Testes: `python -m pytest -q` (7 testes: área projetada x geodésica, sobreposição de 50% conhecida, duplicado, borda e fiapo, área plana em graus, filtros, regra "ou" e tabela de pares).

Resultado do recorte de Petrolina (10.841 imóveis): ver `resultado-petrolina.json` e `sensibilidade.txt` (colunas: imóveis com sobreposição, %, pares, ha sobrepostos). A conta leva cerca de 1,8 s (medido em 09/12/2026 com `time`).

```bash
python sobreposicao.py petrolina_car.geojson --saida resultado-petrolina.json --pares pares-petrolina.csv
python sobreposicao.py petrolina_car.geojson --min-ha 0.25 --min-frac 0.005 --regra ou   # forma da norma de MT
```

- `--regra e` (padrão): o par conta se o trecho em comum tiver pelo menos `min_ha` **e** pelo menos `min_frac` do menor imóvel.
- `--regra ou`: o par conta se passar de **qualquer um** dos dois. É a forma da IN SEMA-MT nº 4/2023, art. 47, § 1º (só deixa de ser sobreposição o trecho que não passa de 0,5% do menor imóvel e de 0,25 ha). Em Petrolina, com essa regra: 5.711 imóveis (52,68%), 5.094 pares. Não há tolerância federal publicada; veja `docs/tolerancia-sobreposicao.md`.

`pares-petrolina.csv` é a tabela de pares do limiar padrão (3.583 pares; 127 da classe `quase_duplicado`, em que o trecho em comum passa de 95% dos dois imóveis). Colunas: `cod_a`, `cod_b` (códigos públicos do CAR, sem nome nem CPF), `area_comum_ha`, `frac_do_menor`, `frac_do_maior`, `classe`. É a tabela que o assistente lê para listar vizinhos e montar a carta de vizinhança.

Atenção: sobreposição geométrica na base pública é INDÍCIO, não prova de erro: pode haver sobreposição legítima (posse, divisa, sobreposição declarada) e erro de desenho.
