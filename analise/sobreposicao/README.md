# Sobreposição entre imóveis do CAR (Petrolina-PE)
`sobreposicao.py` mede a sobreposição entre pares de imóveis rurais ativos (tipo IRU, status diferente de cancelado) do recorte público do SICAR, em projeção de área igual (LAEA centrada no recorte). Testes: `pytest` (6 testes: área projetada x geodésica, sobreposição de 50% conhecida, duplicado, borda e fiapo, filtros).
Resultado do recorte de Petrolina (10.841 imóveis): ver `resultado-petrolina.json` e `sensibilidade.txt` (colunas: imóveis com sobreposição, %, pares, ha sobrepostos).
Atenção: sobreposição geométrica na base pública é INDÍCIO, não prova de erro: pode haver sobreposição legítima (posse, divisa, sobreposição declarada) e erro de desenho.
