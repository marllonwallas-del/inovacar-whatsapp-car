# Assistente CAR (protótipo)

Assistente em linguagem simples que ajuda o pequeno produtor rural a **entender e responder as
notificações de retificação do CAR** (Cadastro Ambiental Rural), por WhatsApp e por uma página web acessível.
Feito para o Desafio 1 do InovaCAR. Ele **não substitui** o app oficial Meu Imóvel Rural (MIR) nem o Sicar:
ele explica e leva o produtor até eles.

O que ele faz:
1. **Ver a situação do CAR** pelo código do imóvel: situação (ativo, pendente, suspenso, cancelado), condição,
   área em hectares, módulos fiscais e se é pequeno imóvel (até quatro módulos fiscais). Sempre com
   "Fonte: base pública do SICAR, data ...".
2. **Entender a notificação**: o produtor cola ou encaminha o texto; o assistente reconhece o assunto
   (sobreposição com outro imóvel, Unidade de Conservação ou Terra Indígena; APP; Reserva Legal; vegetação nativa;
   área consolidada; limite do imóvel; documento de posse) e explica, um assunto por mensagem:
   o que significa, o que fazer no MIR ou no Sicar e quem ajuda de graça (sindicato, extensão rural; em PE, o IPA).
3. **Por que manter o CAR em dia**: crédito rural (Pronaf), PRA e segurança da terra.
4. **Falar com uma pessoa**: gera um resumo para o técnico, sem dado pessoal.

## Como rodar

Precisa só do Node 24. Não tem dependência npm.

```bash
npm start        # servidor em http://127.0.0.1:3000 (simulador web em GET /)
npm test         # testes (node:test), sem acesso à rede
npm run chat     # conversa no terminal
npm run build-data   # regera data/petrolina_car.min.json.gz a partir de ../dados/petrolina_car.geojson.gz
```

Variáveis de ambiente (todas opcionais):

| Variável | Para que serve |
|---|---|
| `PORT`, `HOST` | Porta e endereço (padrão 3000, 127.0.0.1) |
| `CAR_LIVE=1` | Consulta ao vivo no WFS público do SICAR, com volta para a base local se falhar |
| `CAR_DATA_FILE` | Outro arquivo de base local (.json ou .json.gz) |
| `WA_VERIFY_TOKEN` | Token da verificação `hub.challenge` do webhook do WhatsApp |
| `WA_APP_SECRET` | Se definido, exige a assinatura `X-Hub-Signature-256` no POST do webhook |
| `LLM_ADAPTER` | Adaptador de LLM (padrão `none`, desligado). Veja `docs/llm-local.md` |

## Endpoints

- `GET /` simulador web (HTML semântico, foco visível, `aria-live`, funciona só com teclado).
- `POST /api/chat` `{ sessionId?, text }` → `{ sessionId, replies, handoff }`.
- `POST /webhook/generic` `{ from, text }` → `{ replies: [...] }`.
- `GET /webhook/whatsapp` verificação `hub.mode/hub.verify_token/hub.challenge`.
- `POST /webhook/whatsapp` recebe o payload da WhatsApp Cloud API (`entry[].changes[].value.messages[]`) e
  devolve `{ enviado: false, messages: [...] }` já no formato de envio da Cloud API. **Nada é enviado.**
  O envio real depende de número oficial e fica para a Fase 2.

## Arquitetura

```
canal (web, WhatsApp, generic, CLI)
   -> mascara CPF/CNPJ/telefone (src/privacy.js)  <- antes de tudo
   -> núcleo determinístico (src/bot.js): máquina de estados por sessão
        INICIO -> MENU -> AGUARDA_CODIGO | AGUARDA_NOTIFICACAO(_MAIS) | COM_PESSOA -> MENU
        sessões só em memória, TTL de 30 min (src/sessions.js)
   -> consulta: src/carCode.js (valida UF-IBGE7-32hex) + src/sources/local.js | live.js
   -> explicação: src/explain.js (situação) e src/classifier.js + content/pendencias.json
   -> LLM opcional (src/llm/none.js devolve null)
   -> log só de eventos, com lista branca de campos (src/logger.js)
```

- `content/pendencias.json` e `content/beneficios.json` são editáveis por quem não programa.
  Tudo está com `"revisar": true` e marcas `[VERIFICAR]`. Não citamos artigos de lei, só
  "Lei 12.651/2012 (Código Florestal)" de forma geral.
- A ordem dos tipos em `pendencias.json` é a prioridade: casos mais graves aparecem primeiro.
- Texto pronto para voz: sem emoji, sem tabela, números curtos por extenso. A resposta em **áudio é TODO**
  (`src/tts.js` só prepara o texto; falta um motor de voz local).

## Privacidade (LGPD)

- O assistente nunca pede CPF, nome ou documento. O aviso de privacidade vai na primeira mensagem.
- CPF, CNPJ e telefone digitados são mascarados **antes** de qualquer processamento ou log, e o produtor é avisado.
- O identificador da sessão é um hash com sal aleatório do remetente; o telefone do WhatsApp não é guardado.
- Logs guardam só o tipo de evento (nunca o texto). O nome do perfil do WhatsApp é ignorado.
- O resumo para o técnico leva assuntos, situação pública do imóvel e tipos de pendência. Leva o código do CAR,
  que é um identificador público do imóvel, sem nome nem CPF.
- Nada vai para disco. Sessões somem após 30 minutos sem uso.

## Limites honestos

- **A base pública não traz o conteúdo das notificações.** O assistente depende do texto que o próprio produtor
  cola ou encaminha. O classificador é por palavras-chave: pode errar com textos diferentes dos esperados.
- A base local é um **recorte de Petrolina (PE)**, de 08/12/2026. Fora dele, só com `CAR_LIVE=1` (WFS público,
  sem garantia de disponibilidade).
- **A integração com o MIR e com o Sicar depende do MGI/SFB** (APIs restritas a órgãos públicos). Hoje o assistente
  orienta e aponta o caminho; ele não abre a notificação oficial nem envia a retificação.
- Os passos no MIR são genéricos. O conteúdo jurídico precisa de revisão (SFB/MGI e órgão estadual).
- O WhatsApp está só no formato: não há número oficial, envio real nem templates aprovados.
- Sem áudio (entrada ou saída), sem modo offline e sem avaliação com usuários reais ainda.
- A acessibilidade do simulador foi feita seguindo WCAG 2.2 AA, mas ainda não passou por auditoria
  com leitor de tela e pessoas com deficiência.

## Roteiro para a Fase 2

1. Parceria com o MGI/SFB: usar as APIs do Sicar (imóvel, demonstrativo, tema) via Conecta gov.br e ler o
   **texto oficial da notificação**, em vez de depender do que o produtor cola.
2. Link direto para a tela certa do MIR (deep link) e para a retificação, sem criar app paralelo.
3. Número oficial no WhatsApp Business (Cloud API), templates aprovados e avisos em momentos críticos
   (busca por Pronaf, seguro rural), com consentimento.
4. Áudio: entrada (reconhecimento de fala) e saída (voz) com motores locais e abertos.
5. Revisão jurídica do conteúdo, versões por estado (órgão ambiental e extensão rural de cada UF) e testes
   com produtores e técnicos do IPA e sindicatos em Petrolina.
6. Camadas temáticas (APP, RL, vegetação) para explicar a pendência com o mapa do próprio imóvel.
7. Escala: sessões em armazenamento compartilhado com TTL (ex.: Redis), fila para o envio, métricas sem dado pessoal.
8. LLM local opcional, só para entender texto livre (veja `docs/llm-local.md`), sem gerar orientação jurídica.

## Licença

Código sob Apache-2.0 (`LICENSE`). Dados derivados do SICAR (SFB/MGI); veja `NOTICE`.
Demonstração: `docs/demo-roteiro.md`.
