# Relatório de acessibilidade do simulador web (public/)

Data: 09/12/2026. Escopo: as páginas servidas pelo `npm start` (`/`, `/acessibilidade.html` e a carta de
vizinhança `/carta.html`), rodando em
`http://127.0.0.1:3000`. Referências: WCAG 2.2 nível AA (https://www.w3.org/TR/WCAG22/) e eMAG 3.1
(https://emag.governoeletronico.gov.br/, versão 3.1 de abril de 2014; página aberta em 09/12/2026).

Este relatório é uma autoavaliação com ferramentas automáticas e conferência manual feita pelo
proponente. **Não é laudo de terceiro** e ainda não houve teste com leitor de tela em celular nem com
pessoas com deficiência (veja "O que falta").

## Ferramentas e versões

| Ferramenta | Versão | Como rodou |
|---|---|---|
| axe-core | 4.14.1 | `scripts/auditoria-acessibilidade.mjs` (Playwright 1.49.1, Chromium 131.0.6778.33, sem interface gráfica), regras `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa` e `best-practice` |
| Lighthouse | 13.7.0 | categoria "accessibility", mesmo Chromium |
| Verificações por script | — | no mesmo script: ordem do Tab desde o carregamento, contorno de foco, alvos menores que 24 px, rolagem horizontal em 320 px, texto a 200%, espaçamento de texto (WCAG 1.4.12), erro ao enviar campo vazio |
| Contraste | — | razão de contraste calculada pela fórmula da WCAG para cada par de cores do `style.css` |

Como repetir:

```bash
npm start &
FERRAMENTAS_NODE_MODULES=/caminho/para/node_modules node scripts/auditoria-acessibilidade.mjs http://127.0.0.1:3000/ saida.json
```

(`FERRAMENTAS_NODE_MODULES` é a pasta `node_modules` onde estão `playwright` e `axe-core`; eles não são
dependência do projeto.) A auditoria passa por cinco estados da página: início, depois de consultar um
código do CAR, com o resumo do técnico aberto, com alto contraste ligado e em tela de 320 px.

## Resultado: antes e depois

| Medida | Antes (09/12/2026, 10:45 UTC) | Depois (09/12/2026, 10:56 UTC) |
|---|---|---|
| axe-core, violações | 2 regras em todos os estados: `listitem` (grave, WCAG 1.3.1; 4 a 13 itens, conforme o tamanho da conversa) e `aria-allowed-role` (leve) | 0 em todos os estados |
| axe-core, regras aprovadas (estado inicial) | 40 | 42 |
| Lighthouse, nota de acessibilidade (`/`) | 96 (falha: `listitem`) | 100 |
| Lighthouse, `/acessibilidade.html` | (página não existia) | 100 |
| Carta de vizinhança (`/carta.html?codigo=...`): axe-core em 1280 px e 320 px; Lighthouse | (página não existia) | 0 violações nas duas larguras (43 regras aprovadas); sem rolagem horizontal em 320 px; Lighthouse 100 |
| Primeiro Tab ao abrir a página | ia direto para o campo de mensagem e pulava o link "pular" | vai para "Ir para a conversa" (primeiro link da barra) |
| Rolagem horizontal em 320 px | sim (página com 406 px de largura) | não (320 px) |
| Enviar com o campo vazio | nada acontecia, sem aviso | mensagem "Escreva uma mensagem antes de enviar." anunciada e ligada ao campo (`aria-invalid`) |
| Alvos de toque menores que 24 px | 0 | 0 |
| Elementos focáveis sem contorno de foco visível | 0 | 0 |

Arquivos de saída do axe: `docs/acessibilidade/axe-antes-2026-12-09.json` (versão anterior do script, só com
os estados início, consulta, resumo e 320 px) e `docs/acessibilidade/axe-depois-2026-12-09.json`.

## O que foi corrigido

1. **Lista da conversa (WCAG 1.3.1).** O `role="log"` estava no próprio `<ol>`, o que apagava a lista para o
   leitor de tela. Agora o `role="log"` fica num `<div>` em volta e a lista continua lista.
2. **Ordem do Tab e link "pular" (WCAG 2.4.1 e 2.4.3; eMAG 1.5).** A página usava `scrollIntoView` para
   mostrar cada resposta. No Chromium isso muda o ponto de partida do Tab, e o primeiro Tab caía no campo de
   mensagem. A rolagem agora é feita com `window.scrollBy`, que não mexe no foco.
3. **Rolagem horizontal em 320 px (WCAG 1.4.10).** O código do CAR (43 caracteres sem espaço) não quebrava
   linha. Agora `overflow-wrap: anywhere` nas mensagens e no resumo.
4. **Erro de entrada (WCAG 3.3.1; eMAG 6.6).** Campo vazio mostra mensagem em texto, anunciada
   (`role="alert"`) e ligada ao campo (`aria-describedby`). Se a pessoa envia enquanto espera resposta, o
   texto não é mais apagado: ele fica no campo e aparece um aviso.
5. **Estado de envio (WCAG 4.1.3).** "Enviando..." numa região `role="status"`.
6. **Barra de acessibilidade (eMAG 1.5 e cap. 4).** No topo: atalhos com `accesskey` 1 (conversa),
   2 (menu), 3 (campo de mensagem, que faz o papel de busca: é onde se digita o código do CAR),
   4 (rodapé), botão "Alto contraste" (`aria-pressed`) e link para a página "Acessibilidade". O primeiro link
   da página leva ao conteúdo, como pede a recomendação 1.5.
7. **Alto contraste (eMAG cap. 4).** Preto, branco e amarelo; foco em ciano. A escolha fica no navegador
   (`localStorage`), nada vai ao servidor.
8. **Página "Acessibilidade" (eMAG cap. 4.5)** com as teclas de atalho, os recursos e os testes feitos.
9. Instrução de teclado no próprio campo ("Enter envia; Shift + Enter muda de linha") e aviso no rodapé de
   que a notificação só se atende nas plataformas oficiais.
10. Teste automático novo em `test/http.test.js` ("simulador: barra de acessibilidade do eMAG...") para não
    voltar atrás nesses pontos.
11. Carta de vizinhança: tabela com `<caption>` e `<th scope="col">`, erro do código anunciado e ligado ao
    campo, foco levado ao título da carta quando ela aparece, versão de impressão sem barra nem botões e
    código do CAR que quebra linha no título (corrigido depois de achar rolagem em 320 px).

## Lista manual WCAG 2.2 AA (critérios que se aplicam a esta página)

"Conferido" = conferido pelo script e pela leitura do código, no Chromium sem interface gráfica. Nada aqui
substitui o teste com leitor de tela.

| Critério | Situação | Como foi conferido |
|---|---|---|
| 1.1.1 Conteúdo não textual | Não se aplica (não há imagem) | código |
| 1.3.1 Informações e relações | Conferido (corrigido) | axe `listitem`; cabeçalhos h1 > h2; rótulo `<label for>` |
| 1.3.2 Sequência com significado / 2.4.3 Ordem do foco | Conferido | ordem do Tab: barra (6 itens), campo, Enviar, 5 atalhos do menu, resumo do técnico |
| 1.3.5 Identificar o propósito da entrada | Não se aplica (campo livre, não pede dado pessoal) | código |
| 1.4.1 Uso de cor | Conferido | quem fala é dito em texto ("Você:", "Assistente:"); erro em texto e com borda mais grossa |
| 1.4.3 Contraste (mínimo) | Conferido | texto 17,22:1; texto nas bolhas 15,54:1 e 14,79:1; texto suave 8,86:1; verde da marca 9,11:1; erro 8,02:1; alto contraste 19,56:1 a 21:1 |
| 1.4.4 Redimensionar texto | Conferido | tamanho da fonte da página dobrado (de 112,5% para 225%) em 640 px: sem rolagem horizontal |
| 1.4.10 Reflow | Conferido (corrigido) | 320 px: largura do documento 320 px |
| 1.4.11 Contraste não textual | Conferido | contorno de foco 5,02:1; bordas 6,69:1; foco no alto contraste 16,75:1 |
| 1.4.12 Espaçamento de texto | Conferido | valores do critério aplicados: 0 elementos cortados, sem rolagem horizontal |
| 1.4.13 Conteúdo em foco ou passar o mouse | Não se aplica (não há dica flutuante) | código |
| 2.1.1 Teclado / 2.1.2 Sem armadilha | Conferido | todas as funções por Tab e Enter; o Tab sai do campo de texto |
| 2.1.4 Atalhos de uma tecla | Conferido | os atalhos usam `accesskey` (exigem tecla modificadora) |
| 2.4.1 Ignorar blocos | Conferido (corrigido) | barra com links para conversa, menu, campo e rodapé |
| 2.4.2 Título da página | Conferido | títulos descritivos nas duas páginas |
| 2.4.6 Cabeçalhos e rótulos / 2.4.4 Finalidade do link | Conferido | texto dos links diz o destino |
| 2.4.7 Foco visível | Conferido | contorno de 3 px em todos os 13 elementos focáveis |
| 2.4.11 Foco não encoberto (mínimo) | Conferido | não há cabeçalho fixo nem camada por cima do conteúdo |
| 2.5.3 Rótulo no nome | Conferido | o nome acessível dos botões é o texto visível |
| 2.5.7 Movimentos de arrastar | Não se aplica | — |
| 2.5.8 Tamanho do alvo (mínimo, 24 px) | Conferido | 0 alvos abaixo de 24 px; botões e links da barra com 44 px ou mais de altura |
| 3.1.1 Idioma da página | Conferido | `lang="pt-BR"` |
| 3.2.1 / 3.2.2 Em foco / em entrada | Conferido | nada muda de contexto sozinho; o envio é sempre ação da pessoa |
| 3.2.6 Ajuda consistente | Conferido | "Falar com uma pessoa" fica sempre no mesmo lugar do menu |
| 3.3.1 Identificação do erro / 3.3.3 Sugestão | Conferido (corrigido) | mensagem em texto que diz o que fazer |
| 3.3.2 Rótulos ou instruções | Conferido | rótulo e instrução visíveis, ligados ao campo |
| 3.3.7 Entrada redundante / 3.3.8 Autenticação acessível | Não se aplica (não há cadastro nem login) | — |
| 4.1.2 Nome, função, valor | Conferido | axe; botão de alto contraste com `aria-pressed` |
| 4.1.3 Mensagens de status | Conferido (corrigido) | conversa em `role="log"`; "Enviando..." em `role="status"`; erro em `role="alert"` |
| 1.2.x Mídia, 2.2.x Tempo, 2.3.1 Flashes | Não se aplica | não há áudio, vídeo, limite de tempo na página nem animação |

Observação sobre tempo: a sessão do assistente acaba depois de 30 minutos **sem uso** (privacidade). A página
não perde o que está na tela; a próxima mensagem abre uma sessão nova. Não há contagem regressiva.

## eMAG 3.1 (recomendações que se aplicam)

| Recomendação | Situação |
|---|---|
| 1.1 Padrões Web; 1.2 Código semântico; 1.3 Níveis de cabeçalho | Atendidas (HTML semântico; h1 > h2) |
| 1.4 Ordem lógica de leitura e tabulação | Atendida |
| 1.5 Âncoras para blocos de conteúdo | Atendida depois da correção (barra; primeiro link vai ao conteúdo) |
| 1.6 Sem tabela para diagramação; 1.9 Não abrir novas janelas | Atendidas |
| 2.1 Todas as funções por teclado | Atendida |
| 2.3 Sem atualização automática periódica | Atendida (a conversa só muda quando a pessoa envia) |
| 3.1 Idioma principal; 3.3 Título descritivo | Atendidas |
| 3.5 Links claros | Atendida |
| 3.11 Leitura e compreensão | Em parte: textos curtos e diretos, mas sem medida de leiturabilidade nem teste com usuário [A FAZER] |
| 3.12 Explicar siglas | Em parte: CAR, MIR e APP são explicadas nas respostas; falta revisão completa do conteúdo [A FAZER] |
| 4.1 Contraste mínimo; 4.2 Não só cor; 4.3 Redimensionamento; 4.4 Foco evidente | Atendidas |
| 6.2 Etiquetas nos campos; 6.3 Ordem de navegação; 6.4 Sem mudança automática de contexto; 6.5 Instruções; 6.6 Erros de entrada | Atendidas (6.6 depois da correção) |
| 6.8 Sem CAPTCHA | Atendida (não há CAPTCHA) |
| Cap. 4: atalhos 1, 2 e 3, alto contraste, barra e página de acessibilidade | Atendidos depois da correção. Não há caixa de busca: o atalho 3 leva ao campo de mensagem. Mapa do sítio não se aplica (duas páginas) |

## O que falta [A FAZER]

- **Leitor de tela em celular real** (TalkBack no Android e VoiceOver no iPhone) e no computador (NVDA):
  ouvir a conversa sendo anunciada, o erro do campo e o botão de alto contraste.
- **ASES** (avaliador do eMAG, https://asesweb.governoeletronico.gov.br/): a página abre e aceita avaliação por
  URL, por arquivo HTML ou por código colado. Ainda não foi rodado; como a página depende de JavaScript, a
  avaliação por arquivo vê só o HTML inicial.
- Teste com pessoas com deficiência visual, motora e intelectual e com baixa familiaridade digital (o
  piloto da Fase 2).
- Resposta em áudio (`src/tts.js` só prepara o texto) e página que abre sem sinal.
- Medida de linguagem simples dos textos de `content/*.json` e revisão por técnico.
- O canal WhatsApp herda a acessibilidade do aplicativo do próprio WhatsApp; o que dá para controlar é o
  texto (curto, sem emoji, sem tabela, pronto para voz).
