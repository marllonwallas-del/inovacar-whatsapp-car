# Roteiro de demonstração (vídeo de até 3 minutos)

Atualizado em 09/12/2026: aviso e lista de vizinhos a partir de `analise/sobreposicao/pares-petrolina.csv`; os passos da notificação usam o Portal do CAR (gov.br/car) e a Caixa Postal gov.br, e os textos de benefícios seguem docs/verificacoes-fontes-oficiais.md do InovaCAR.

Código usado: `PE-2611101-0007F5B68CA341BF9B437615BAC1DC9C`, um imóvel real do recorte público de Petrolina (PE),
base do SICAR de 08/12/2026. O código do CAR é público e não traz nome nem CPF.
O texto da notificação abaixo é **fictício**: a base pública não traz o conteúdo das notificações.

Como reproduzir: `npm start` e abra http://127.0.0.1:3000 (ou `npm run chat`) e digite as mesmas mensagens.

## Pontos para mostrar no vídeo
1. Aviso de privacidade logo na primeira mensagem.
2. Consulta pelo código: situação, área, módulos fiscais, pequeno imóvel e a linha "Fonte: base pública do SICAR, data ...", com o aviso de vizinhos com trecho em comum.
2a. `vizinhos`: lista com hectares e percentual, três caminhos e a carta de vizinhança para imprimir (`/carta.html`).
3. Notificação colada: um assunto por mensagem, com o que significa, o passo a passo no Portal do CAR ou na Caixa Postal gov.br e quem ajuda de graça.
4. CPF digitado por engano: o número é apagado e o produtor é avisado.
5. Falar com uma pessoa: o resumo para o técnico, sem dado pessoal.
6. Simulador só com teclado (Tab, Enter) e com leitor de tela (a conversa é anunciada por aria-live).

## Conversa (saída real do protótipo)

**Produtor:** oi

> Olá! Eu sou o Retifica Junto. Eu ajudo a entender o seu Cadastro Ambiental Rural, o CAR.
> Sou um protótipo de teste. Não substituo o app oficial Meu Imóvel Rural, o MIR.

> Aviso de privacidade.
> Eu não peço CPF, nome nem documento. Não precisa mandar.
> Se você mandar um número de CPF, CNPJ ou telefone, eu apago antes de ler.
> Eu não guardo o que você escreve. Guardo só o tipo de pedido.
> A conversa some depois de trinta minutos sem uso.

> O que você quer fazer? Responda com o número.
> 1. Ver a situação do meu CAR
> 2. Entender minha notificação
> 3. Por que manter o CAR em dia
> 4. Falar com uma pessoa

**Produtor:** 1

> Mande o código do seu CAR.
> Ele está no recibo do CAR. Começa com a sigla do estado e o número da cidade.
> Exemplo: PE-2611101- e depois um grupo de 32 letras e números.

**Produtor:** PE-2611101-0007F5B68CA341BF9B437615BAC1DC9C

> Achei o imóvel em Petrolina, PE.
> Situação: Ativo. Seu cadastro está ativo. Isso quer dizer que ele está valendo.
> O órgão ambiental do estado ainda não analisou o cadastro. Isso é comum e não é um problema.

> O tamanho declarado é de 89,7 hectares.
> Isso dá 1,6 módulo fiscal.
> Então é um pequeno imóvel: tem até quatro módulos fiscais. O Código Florestal tem algumas regras diferentes para esse caso.

> Fonte: base pública do SICAR, data 08/12/2026.
> Essa consulta não substitui o recibo nem o demonstrativo oficial do CAR.

> Atenção: na base pública, o desenho deste imóvel tem trecho em comum com dois imóveis vizinhos.
> Isso é só um sinal. Não quer dizer que há erro nem que alguém perdeu terra.
> Digite vizinhos para ver a lista e o que fazer.

> O que você quer fazer? Responda com o número.
> 1. Ver a situação do meu CAR
> 2. Entender minha notificação
> 3. Por que manter o CAR em dia
> 4. Falar com uma pessoa

**Produtor:** vizinhos

> Vizinhos com trecho em comum, pela base pública:
> 1. Código PE-2611101-1D0D47540B264F2183AE47FFF23F1354: 89,7 hectares em comum, 100% do imóvel menor.
> 2. Código PE-2611101-918B01F0C64142E2B18C53BC37D9941E: 3,2 hectares em comum, 5% do imóvel menor.

> Três caminhos:
> 1. Conversar com o vizinho. Mostrem a carta um ao outro e vejam juntos onde fica a divisa.
> 2. Pedir ajuda de graça para conferir o desenho: sindicato rural ou extensão rural.
> 3. Se o desenho estiver errado, corrigir no Portal do CAR (gov.br/car), com a conta gov.br. Se estiver certo, guardar a carta para explicar quando o órgão perguntar.
> Nada é enviado ao governo por aqui. A correção do CAR só se faz nas plataformas oficiais.

> Carta de vizinhança para imprimir: /carta.html?codigo=PE-2611101-0007F5B68CA341BF9B437615BAC1DC9C

> Quer outra coisa? Digite menu.

(No vídeo: abrir o link da carta, mostrar a tabela e a versão para imprimir.)

**Produtor:** 2

> Copie e cole aqui o texto da notificação que você recebeu. Também pode encaminhar a mensagem.
> Não precisa mandar seus dados pessoais. Só o texto da pendência.

**Produtor:** Notificação: identificada sobreposição com outro imóvel e ausência de Área de Preservação Permanente na margem do rio. Prazo de 60 dias.

> Entendi. A notificação fala de dois assuntos. Vou explicar um por vez.

> Assunto: Sobreposição com outro imóvel.
> 
> O que significa: O desenho do seu imóvel no CAR ocupa a mesma área de outro imóvel. Pode ser um erro no seu desenho ou no do vizinho. Isso não quer dizer que você perdeu a terra.
> 
> O que fazer:
> Passo 1: Entre no Portal do CAR (gov.br/car) ou veja a Caixa Postal gov.br, com a sua conta gov.br.
> Passo 2: Escolha o seu imóvel e abra a notificação.
> Passo 3: Veja no mapa onde fica a parte sobreposta.
> Passo 4: Se o seu desenho estiver certo, responda e explique. Se estiver errado, corrija o limite.
> Passo 5: Envie e guarde o comprovante. Se puder, converse com o vizinho.
> 
> Quem pode ajudar de graça:
> - O IPA, Instituto Agronômico de Pernambuco, que faz a extensão rural no estado. [VERIFICAR contato do escritório local]
> - O sindicato rural ou o sindicato dos trabalhadores rurais da sua cidade.
> - A secretaria de agricultura ou de meio ambiente da sua cidade.

> Assunto: Área de Preservação Permanente, a APP.
> 
> O que significa: APP é uma área que a lei manda proteger, como a beira de rio, a nascente e o topo de morro. A notificação pode dizer que falta marcar a APP no mapa, ou que ela está marcada errada. Para o pequeno imóvel, a lei pode pedir uma faixa menor de proteção. [VERIFICAR regra aplicável]
> 
> O que fazer:
> Passo 1: Entre no Portal do CAR (gov.br/car) ou veja a Caixa Postal gov.br, com a sua conta gov.br.
> Passo 2: Abra a notificação e veja no mapa onde está a APP.
> Passo 3: Confira se os rios, as nascentes e as lagoas estão no lugar certo.
> Passo 4: Se o sistema propôs uma correção automática, você pode concordar ou contestar.
> Passo 5: Envie e guarde o comprovante.
> 
> Quem pode ajudar de graça:
> - O IPA, Instituto Agronômico de Pernambuco, que faz a extensão rural no estado. [VERIFICAR contato do escritório local]
> - O sindicato rural ou o sindicato dos trabalhadores rurais da sua cidade.
> - A secretaria de agricultura ou de meio ambiente da sua cidade.

> Lembre: o prazo para responder está escrito na notificação. Não deixe passar.
> Este texto é uma orientação geral. A decisão final é do órgão ambiental do estado.

> Quer outra coisa? Digite menu.

**Produtor:** 3

> Para liberar crédito rural, como o Pronaf, o imóvel precisa estar inscrito no CAR, e a inscrição não pode estar cancelada nem suspensa. Existem algumas exceções. A regra está no Manual de Crédito Rural, do Banco Central.

> Se o seu imóvel está inscrito no CAR, você pode pedir para entrar no PRA, o Programa de Regularização Ambiental. Em Pernambuco, a adesão é voluntária e é pedida ao órgão ambiental do estado. O pedido leva o recibo do CAR e documentos. Depois de aprovado, você assina um termo de compromisso para acertar o que falta.

> O CAR também mostra no mapa onde fica a sua terra. Isso ajuda a evitar briga de limite e dá mais tranquilidade. Mas o CAR não é documento de propriedade nem de posse: a inscrição é uma declaração do próprio produtor. A base é a Lei 12.651/2012, o Código Florestal, e o Decreto 7.830/2012.

> O que você quer fazer? Responda com o número.
> 1. Ver a situação do meu CAR
> 2. Entender minha notificação
> 3. Por que manter o CAR em dia
> 4. Falar com uma pessoa

**Produtor:** meu cpf é 123.456.789-09 (número fictício)

> Você mandou um número de CPF, CNPJ ou telefone. Eu apaguei esse número. Não precisa mandar esses dados aqui.

> Desculpe, não entendi.

> O que você quer fazer? Responda com o número.
> 1. Ver a situação do meu CAR
> 2. Entender minha notificação
> 3. Por que manter o CAR em dia
> 4. Falar com uma pessoa

**Produtor:** 4

> Pronto. Pedi ajuda para uma pessoa da equipe.
> O número do seu pedido é XXXXXX.
> A pessoa vai receber um resumo do assunto, sem seus dados pessoais.

Resumo que o técnico recebe:

```
Pedido XXXXXX, canal demo.
Assuntos: consulta_car, vizinhos, notificacao, beneficios, falar_com_pessoa.
Imóvel PE-2611101-0007F5B68CA341BF9B437615BAC1DC9C: situação AT, Aguardando análise, 1.6309 MF, pequeno imóvel (base 2026-12-08).
Vizinhos com trecho em comum na base pública: 2.
Pendências reconhecidas: sobreposicao_imovel, app.
O produtor digitou um dado pessoal, que foi removido.
```

