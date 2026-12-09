# Retifica Junto

[![testes](https://github.com/marllonwallas-del/inovacar-whatsapp-car/actions/workflows/testes.yml/badge.svg)](https://github.com/marllonwallas-del/inovacar-whatsapp-car/actions/workflows/testes.yml)

Protótipo para o Desafio 1 do InovaCAR: ajudar o pequeno produtor a resolver a **sobreposição do desenho do
imóvel com o do vizinho**, que é uma das causas de pendência no Cadastro Ambiental Rural (CAR). A ideia é
tratar a sobreposição como assunto dos dois vizinhos, com dado público e antes de virar problema.

Tem três partes de dados e um canal:

1. **Conciliação de sobreposição entre vizinhos** (`analise/sobreposicao`): mede, na base pública do SICAR,
   quais imóveis têm trecho em comum e quanto. Gera a tabela de pares que o resto usa.
2. **Catálogo aberto de pendências** (`content/pendencias.json`): o que cada tipo de pendência quer dizer, o
   que fazer e quem ajuda de graça, em linguagem simples. Editável por quem não programa.
3. **Aviso no momento certo**: hoje, o aviso aparece quando o produtor consulta o código do imóvel e ele
   tem vizinho com trecho em comum. O aviso em momentos críticos (por exemplo, antes de pedir crédito rural)
   ainda não existe [A FAZER].
4. **O assistente é um canal** para isso chegar ao produtor: simulador web acessível e o formato da API do
   WhatsApp. O mesmo conteúdo pode ser usado pelos canais oficiais.

**Nada é respondido nem guardado aqui.** O assistente não abre, não responde e não envia notificação.
A notificação do CAR só se atende nas plataformas oficiais: Portal do CAR (gov.br/car), Caixa Postal gov.br e,
nos casos de Unidade de Conservação e Terra Indígena, formulários da Central gov.br do MGI. O atendimento
oficial é gratuito. Fonte: notícia do MGI de 08/12/2026, aberta em 09/12/2026:
https://www.gov.br/gestao/pt-br/assuntos/noticias/2026/dezembro/mgi-realiza-notificacoes-de-titulares-de-cadastro-ambiental-rural-em-cumprimento-a-decisao-do-stf
O texto que o produtor escreve não vai para disco; a conversa fica só na memória e some depois de
30 minutos sem uso.

## O que funciona hoje (medido em 09/12/2026)

| O quê | Número | Como conferir |
|---|---|---|
| Imóveis analisados em Petrolina (PE), base pública do SICAR de 08/12/2026 | 10.841 imóveis rurais ativos | `analise/sobreposicao/resultado-petrolina.json` |
| Imóveis com trecho em comum com outro (limiar: 0,1 ha **e** 1% do menor imóvel) | 4.356 (**40,18%**), em 3.583 pares, 21.835,3 ha | idem |
| Desses, imóveis de até 4 módulos fiscais | 4.272 | idem |
| Pares quase duplicados (trecho em comum acima de 95% dos dois imóveis) | **127** | idem |
| Sensibilidade ao limiar | 0,5 ha e 5%: 23,64%; 1 ha e 10%: 19,27%; 0,1 ha sem mínimo de %: 45,43%; forma da norma de MT (0,25 ha ou 0,5%): 52,68% | `analise/sobreposicao/sensibilidade.txt` |
| Tempo da conta para o município | cerca de 1,8 s | `time python sobreposicao.py ...` |
| Erro da área projetada contra a área geodésica | no máximo 0,0026% (2.000 imóveis conferidos) | `resultado-petrolina.json` |
| Linha de base da resposta às notificações, Brasil | 9,34% (134.859 que responderam ÷ 1.443.311 notificados nas duas condições) | `analise/indicador-base/` |
| Catálogo de pendências | 9 tipos, todos ainda marcados para revisão técnica (`"revisar": true`) | `content/pendencias.json` |
| Testes do assistente (Node) | 68 passam | `npm test` |
| Testes das análises (Python) | 17 passam (7 de sobreposição, 3 do indicador, 7 de notificados) | `python -m pytest analise/sobreposicao analise/indicador-base` |
| Acessibilidade do simulador | axe-core 4.14.1: 0 violações WCAG 2.2 A/AA em 5 estados da página; Lighthouse 100 | `docs/acessibilidade.md` |

Sobreposição geométrica na base pública é **sinal, não prova**: pode ser erro de desenho, divisa desenhada de
jeito diferente ou situação de posse. Não há tolerância federal publicada para sobreposição entre imóveis
(`docs/tolerancia-sobreposicao.md`); por isso o limiar é parâmetro e a sensibilidade é publicada.

### O assistente, passo a passo

1. **Ver a situação do CAR** pelo código do imóvel: situação, condição, área, módulos fiscais e se é pequeno
   imóvel. Sempre com "Fonte: base pública do SICAR, data ...". Se o imóvel tem vizinho com trecho em comum,
   o assistente avisa.
2. **Vizinhos** (`vizinhos`): lista os vizinhos com trecho em comum (código público do CAR, hectares e
   percentual), os três caminhos (conversar com o vizinho, pedir ajuda gratuita, corrigir no Portal do CAR) e
   o link da **carta de vizinhança** para imprimir (`/carta.html?codigo=...`).
3. **Entender a notificação**: o produtor cola o texto; o assistente reconhece o assunto pelo catálogo e
   explica um assunto por mensagem, com o passo no Portal do CAR ou na Caixa Postal gov.br.
4. **Por que manter o CAR em dia**: crédito rural (Pronaf), PRA e segurança da terra, com fonte oficial
   (`content/beneficios.json`).
5. **Falar com uma pessoa**: gera um resumo para o técnico, sem dado pessoal.

## Como rodar

Precisa só do Node 24. Não tem dependência npm. As análises usam Python 3 com Shapely e pyproj
(`analise/requirements.txt`).

```bash
npm start        # servidor em http://127.0.0.1:3000 (simulador web em GET /)
npm test         # testes (node:test), sem acesso à rede
npm run chat     # conversa no terminal
npm run build-data   # regera data/petrolina_car.min.json.gz a partir de ../dados/petrolina_car.geojson.gz

pip install -r analise/requirements.txt
python -m pytest -q analise/sobreposicao analise/indicador-base
```

Os testes rodam a cada envio ao GitHub (`.github/workflows/testes.yml`).

Variáveis de ambiente (todas opcionais):

| Variável | Para que serve |
|---|---|
| `PORT`, `HOST` | Porta e endereço (padrão 3000, 127.0.0.1) |
| `CAR_LIVE=1` | Consulta ao vivo no WFS público do SICAR, com volta para a base local se falhar |
| `CAR_DATA_FILE` | Outro arquivo de base local (.json ou .json.gz) |
| `VIZINHOS_FILE` | Outra tabela de pares (CSV gerado por `analise/sobreposicao/sobreposicao.py --pares`) |
| `URL_PUBLICA` | Endereço público usado no link da carta de vizinhança (padrão: caminho relativo) |
| `WA_VERIFY_TOKEN` | Token da verificação `hub.challenge` do webhook do WhatsApp |
| `WA_APP_SECRET` | Se definido, exige a assinatura `X-Hub-Signature-256` no POST do webhook |
| `LLM_ADAPTER` | Adaptador opcional de interpretação de texto livre (padrão `none`, desligado). Veja `docs/llm-local.md` |

## Endpoints

- `GET /` simulador web; `GET /acessibilidade.html` recursos de acessibilidade; `GET /carta.html?codigo=...`
  carta de vizinhança para imprimir.
- `GET /api/vizinhos?codigo=...` → `{ codigo, vizinhos: [{ codigo, areaComumHa, fracDoMenor, fracDoMaior, classe }], fonte, aviso }`.
- `POST /api/chat` `{ sessionId?, text }` → `{ sessionId, replies, handoff }`.
- `POST /webhook/generic` `{ from, text }` → `{ replies: [...] }`.
- `GET /webhook/whatsapp` verificação `hub.mode/hub.verify_token/hub.challenge`.
- `POST /webhook/whatsapp` recebe o payload da WhatsApp Cloud API (`entry[].changes[].value.messages[]`) e
  devolve `{ enviado: false, messages: [...] }` já no formato de envio da Cloud API. **Nada é enviado.**

## Arquitetura

```
analise/sobreposicao/sobreposicao.py  (Python, roda fora do servidor)
   -> pares-petrolina.csv: pares de imóveis com trecho em comum (só códigos públicos)

canal (web, WhatsApp, generic, CLI)
   -> mascara CPF/CNPJ/telefone (src/privacy.js)  <- antes de tudo
   -> núcleo determinístico (src/bot.js): máquina de estados por sessão
        sessões só em memória, TTL de 30 min (src/sessions.js)
   -> consulta: src/carCode.js (valida UF-IBGE7-32hex) + src/sources/local.js | live.js
   -> vizinhos: src/vizinhos.js lê a tabela de pares; carta em public/carta.html
   -> explicação: src/explain.js (situação) e src/classifier.js + content/pendencias.json
   -> log só de eventos, com lista branca de campos (src/logger.js)
```

- Texto pronto para voz: sem emoji, sem tabela, números curtos por extenso. A resposta em áudio ainda não
  existe (`src/tts.js` só prepara o texto).
- A ordem dos tipos em `pendencias.json` é a prioridade: casos mais graves aparecem primeiro.

## Privacidade (LGPD)

- O assistente nunca pede CPF, nome ou documento. O aviso de privacidade vai na primeira mensagem.
- CPF, CNPJ e telefone digitados são mascarados **antes** de qualquer processamento ou log, e o produtor é avisado.
- O identificador da sessão é um hash com sal aleatório do remetente; o telefone do WhatsApp não é guardado.
- Logs guardam só o tipo de evento (nunca o texto). O nome do perfil do WhatsApp é ignorado.
- A tabela de pares e a carta usam só o código do CAR, que é identificador público do imóvel, sem nome nem CPF.
- Nada vai para disco. Sessões somem após 30 minutos sem uso.

## Limites

- **Piloto num município sem notificados.** Petrolina tem 0 imóveis em "Analisado, aguardando atendimento a
  notificação" e Pernambuco tem 404 (coleta de 09/12/2026). Os notificados estão sobretudo em PA, CE, MG,
  PI, SP e AL (`analise/indicador-base/README.md`). A sobreposição foi medida em um município com notificados, São Raimundo Nonato-PI: 86,6% dos 1.503 imóveis notificados têm sobreposição com outro imóvel, contra 39,0% dos demais (`analise/notificados/`). Repetido nos 29 municípios de PE com notificados, a associação não se repete: 48,9% dos 403 notificados têm sobreposição, contra 58,8% dos demais (`analise/notificados/replicacao/`).
- **A base pública não traz o conteúdo das notificações.** Para explicar a notificação, o assistente depende
  do texto que o produtor cola; o classificador é por palavras-chave e pode errar.
- **A carta não tem mapa do trecho** ainda: a base local do assistente guarda só um centróide, não a geometria.
- A integração com o app Meu Imóvel Rural e com o Sicar depende do MGI/SFB (APIs restritas a órgãos
  públicos). Hoje o assistente orienta e aponta o caminho oficial.
- O WhatsApp está só no formato: não há número oficial, envio real nem modelos aprovados. Custos em
  `docs/custos.md`.
- O conteúdo do catálogo ainda não foi revisado por técnico (9 de 9 itens com `"revisar": true`).
- Sem áudio, sem modo sem sinal e sem teste com usuários reais. A acessibilidade foi conferida com
  ferramentas e lista manual, mas ainda não com leitor de tela em celular real nem com pessoas com
  deficiência (`docs/acessibilidade.md`).
- Uma instância só, sessões em memória.

## Próximos passos

1. Rodar a conciliação num município com notificados (CE, PI ou AL) e medir quantos notificados têm
   sobreposição.
2. Mapa do trecho em comum na carta de vizinhança e versão em áudio.
3. Aviso de momento crítico com contrato de evento aberto (por exemplo, antes de pedir crédito rural).
4. Catálogo revisado por técnico, com esquema e versão; conteúdo por estado (órgão e extensão rural).
5. Componentes no formato que os canais oficiais possam usar: catálogo JSON, tabela de pares e contrato do aviso.
6. Teste com produtores e técnicos, com leitor de tela em celular.

## Licença

Código sob Apache-2.0 (`LICENSE`). Dados derivados do SICAR (SFB/MGI); veja `NOTICE`.
Demonstração: `docs/demo-roteiro.md`. Custos: `docs/custos.md`. Acessibilidade: `docs/acessibilidade.md`.
