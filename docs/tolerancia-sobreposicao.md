# Tolerância oficial de sobreposição entre imóveis no CAR

Pergunta: existe regra pública que diga a partir de quanto a sobreposição entre dois imóveis rurais (IRU × IRU)
vira pendência no CAR? Pesquisa feita em 09/12/2026 (data de acesso de todas as fontes abaixo).

## Resposta curta

- **Regra federal com número: não encontrei.** A norma federal manda deixar pendente o cadastro com
  sobreposição, mas não define percentual nem área mínima.
- **Regra estadual com número: Mato Grosso.** A IN SEMA-MT nº 4/2023 diz que não é sobreposição o trecho que
  não passa de 0,5% do menor imóvel e de 0,25 ha.
- O Pará fala em "limites de tolerância definidos em regulamento", sem dar o número. O FAQ da SEMA-RS diz que
  os filtros mostram sobreposições "acima do grau de tolerância definido", também sem número.
- Portanto o limiar deste projeto (0,1 ha **e** 1% do menor imóvel) é um parâmetro de análise, não a regra do
  Sicar. Por isso a análise publica a sensibilidade a vários limiares, incluindo a forma da norma de MT.

## Fontes federais

| Norma | O que diz | URL | Abriu? |
|---|---|---|---|
| IN MMA nº 2, de 06/05/2014 | Art. 43: o SICAR "poderá dispor de mecanismo de análise automática", que verifica "no mínimo" a "VI - sobreposição de perímetro de um imóvel rural com o perímetro de outro imóvel rural". Art. 46: "Constatada a sobreposição, ficarão pendentes os cadastros dos imóveis sobrepostos no CAR, até que os responsáveis procedam à retificação, à complementação ou à comprovação das informações declaradas". Art. 51, II, "e": situação pendente "quando constatada sobreposição de perímetro de um imóvel com o perímetro de outro imóvel rural". **Sem percentual nem área.** | https://www.car.gov.br/leis/IN_CAR.pdf | Sim (texto conferido no PDF) |
| Decreto nº 7.830/2012 | Art. 7º: havendo "pendências ou inconsistências", o órgão notifica o requerente "de uma única vez". Não trata de tolerância. | https://www.planalto.gov.br/ccivil_03/_ato2011-2014/2012/decreto/d7830.htm | Sim |
| Decreto nº 8.235/2014 | Nada sobre sobreposição ou tolerância. | https://www.planalto.gov.br/ccivil_03/_ato2011-2014/2014/decreto/d8235.htm | Sim |
| Nota Técnica "Bases de Referência Análise CAR" (SFB) | Poderia descrever os parâmetros da análise. | https://www.gov.br/florestal/pt-br/centrais-de-conteudo/publicacoes/documentos/NotaTcnicaBasesdeRefernciaAnliseCAR.pdf | **Não** (HTTP 401) [VERIFICAR] |
| FAQ antigo do SFB sobre o CAR | — | http://www.florestal.gov.br/perguntas-frequentes/61-car/167-perguntas-frequentes-car | **Não** (redireciona para a página inicial do gov.br/florestal) [VERIFICAR] |
| Lei nº 12.651/2012 e IN MMA nº 3/2014 | Não foram abertas nesta pesquisa [VERIFICAR]. | https://www.planalto.gov.br/ccivil_03/_ato2011-2014/2012/lei/l12651.htm | — |

Também não achei manual público do módulo de análise do Sicar (análise dinamizada) com valores de tolerância.

## Fontes estaduais

| UF | Norma | O que diz | URL |
|---|---|---|---|
| MT | IN SEMA-MT nº 04, de 21/06/2023 (Diário Oficial de MT) | Art. 47, § 1º: "Não será considerada sobreposição a que se refere os incisos I e II quando a justaposição não ultrapassar 0,5% (meio por cento) da extensão do menor imóvel rural sobreposto, e desde que esse percentual não ultrapasse 0,25 hectares." (inciso I: entre imóveis rurais; II: com assentamentos.) Art. 13: sobreposição entre imóveis permite "análise conjunta" dos cadastros. Texto conferido no PDF. Se a IN segue em vigor em 12/2026: [VERIFICAR]. | https://iomat.mt.gov.br/legislacao/diario_oficial/download/10878 |
| PA | IN SEMAS nº 1, de 12/01/2026 (Diário Oficial do PA, 13/01/2026) | Art. 3º, VII (cancelamento): sobreposição "acima dos limites de tolerância definidos em regulamento" com imóvel titulado ou matriculado. Art. 6º, III (suspensão): o mesmo para áreas protegidas ou CARs já validados. **Não traz o número.** | https://www.ioepa.com.br/pages/2026/01/13/2026.01.13.DOE_18.pdf e https://www.ioepa.com.br/pages/2026/01/13/2026.01.13.DOE_19.pdf |
| RS | FAQ da SEMA-RS (não é norma) | Sobreposição entre imóveis: "serão notificados todos envolvidos"; os filtros mostram sobreposições "quando acima do grau de tolerância definido", sem o valor. | https://sema.rs.gov.br/duvidas-frequentes |
| PR | Roteiro metodológico do IAT com quadro "Limites de tolerância" | Link deu erro 404 [VERIFICAR]. | iat.pr.gov.br (Anexo II, 2023) |
| BA, MG, PE, CE | — | A busca não achou norma com tolerância; os diários oficiais desses estados não foram abertos [VERIFICAR]. | — |

## O que muda na análise deste projeto

Medido em Petrolina com `analise/sobreposicao/sobreposicao.py` em 09/12/2026 (10.841 imóveis):

| Limiar | Imóveis com sobreposição | % | Pares |
|---|---:|---:|---:|
| 0,1 ha **e** 1% do menor (padrão do projeto) | 4.356 | 40,18 | 3.583 |
| 0,5 ha e 5% | 2.563 | 23,64 | 2.017 |
| 1 ha e 10% | 2.089 | 19,27 | 1.589 |
| mais de 0,25 ha **ou** mais de 0,5% do menor (forma da IN SEMA-MT 4/2023) | 5.711 | 52,68 | 5.094 |

A regra de MT conta mais pares que o padrão do projeto porque basta passar de um dos dois limites: um trecho
pequeno num imóvel pequeno já passa de 0,5%. Os pares quase duplicados são 127 tanto no padrão quanto na forma de MT.

Decisão: manter o padrão (0,1 ha e 1%) para o aviso ao produtor, porque ele ignora fiapos de desenho, e
mostrar sempre a área e o percentual do trecho, para que o técnico aplique a regra do seu estado. Quando o
MGI/SFB informar a tolerância usada na análise do Sicar, o limiar passa a ser esse. Perguntar ao SFB/MGI qual
é a tolerância da análise dinamizada: [A FAZER].
