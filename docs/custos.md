# Custos de operação: canal oficial × canal próprio

Data: 09/12/2026. Todos os preços abaixo foram lidos nas páginas oficiais dos fornecedores em 09/12/2026
(data de acesso). Os números de uso (mensagens por conversa, vazão, memória) foram medidos neste
repositório na mesma data; o comando está ao lado de cada um. O que é premissa está escrito como premissa.

## 1. O que custa dinheiro

| Item | Custo | Fonte |
|---|---|---|
| Licenças de software | R$ 0 (código Apache-2.0, Node.js sem dependências npm; análises em Python com Shapely e pyproj, licenças abertas) | `package.json`, `analise/requirements.txt` |
| Dados | R$ 0 (base pública do SICAR) | `NOTICE` |
| Mensagens no WhatsApp | por mensagem entregue (tabela abaixo) | Meta |
| Servidor | VPS pequena, preço mensal (tabela abaixo) | provedores |
| Revisão do conteúdo (catálogo de pendências) | horas de técnico por ano [A DEFINIR com o técnico revisor] | — |

## 2. Preço do WhatsApp Business Platform no Brasil

Página oficial: https://developers.facebook.com/docs/whatsapp/pricing (acesso em 09/12/2026), com as
tabelas "Taxas de lista em BRL" e "Taxas da lista em USD" ligadas na própria página.

- Cobrança **por mensagem entregue** desde 1º/07/2025 (antes era por conversa).
- Tabela em vigor desde **1º/10/2026**; a tabela de 1º/01/2027 traz o mesmo valor para o Brasil.
- Linha "Brazil", por mensagem:

| Categoria | BRL | USD |
|---|---:|---:|
| Marketing | 0,3217 | 0,0625 |
| Utilidade (ex.: aviso de prazo) | 0,035 | 0,0068 |
| Autenticação | 0,035 | 0,0068 |
| Serviço (resposta a quem escreveu) | 0,035 | 0,0068 |

- **Faixa gratuita:** cada número tem **1.000 mensagens de serviço entregues por mês** sem custo; a
  cobrança começa na 1.001ª (regra em vigor desde 1º/10/2026; a faixa não acumula de um mês para o outro).
- Desde 1º/10/2026, modelos de utilidade enviados dentro da janela de atendimento **passaram a ser cobrados**
  (antes eram gratuitos).
- Há desconto por volume para utilidade a partir de 250.000 mensagens/mês e para autenticação a partir de
  500.000/mês. As contas abaixo usam o preço de lista (sem desconto).
- Custo do número de telefone e da verificação da empresa na Meta: [VERIFICAR].

Este projeto usa só **serviço** (responder quem escreveu) e, no aviso de momento crítico, **utilidade**.
Não usa marketing.

## 3. Preço de servidor (VPS pequena)

| Provedor | Plano | Preço mensal | Fonte (acesso em 09/12/2026) |
|---|---|---:|---|
| Magalu Cloud (região br-se1, Brasil) | máquina virtual 2 vCPU, 2 GB de memória, 20 GB de disco | R$ 69,99 | https://magalu.cloud/precos/ (calculadora; valor lido na API pública de preços que a página usa: https://api.magalu.cloud/sku/v0/skus?region=br-se1). A página diz "preços em reais, sem variação cambial"; não diz se há imposto incluso [VERIFICAR] |
| Magalu Cloud | 2 vCPU, 4 GB, 20 GB | R$ 92,99 | mesma fonte |
| Hetzner Cloud (Helsinque) | CPX12: 2 vCPU, 2 GB, 40 GB | € 9,99 (sem IVA) | https://www.hetzner.com/cloud/regular-performance/ |
| Hetzner Cloud (Alemanha) | CPX12 | € 11,99 (sem IVA) | mesma fonte |

Para um serviço público brasileiro, a opção com data center no Brasil é a mais simples (dados e lei no
mesmo país). O preço em euro fica só como comparação.

**A máquina de 2 GB dá conta?** Medido neste repositório em 09/12/2026 (máquina de desenvolvimento com
8 núcleos, não na VPS): 3.000 pedidos a `POST /api/chat`, 20 ao mesmo tempo, terminaram em 0,69 s
(cerca de 4.369 pedidos/s; p50 3,5 ms, p95 10,3 ms, p99 14,5 ms); o processo ficou com 109 MB de memória
depois de abrir 3.000 sessões. Uma VPS de 2 vCPU deve ser mais lenta que essa máquina; o teste de carga na
própria VPS é [A FAZER].

## 4. Quantas mensagens uma conversa gasta

Medido com o próprio assistente (`montarAssistente()` de `src/app.js`, canal `whatsapp`), em 09/12/2026:

| Conversa | Mensagens do produtor | Mensagens enviadas pelo assistente |
|---|---:|---:|
| Só consultar a situação do CAR (`oi`, `1`, código) | 3 | 9 |
| Consultar e pedir a lista de vizinhos (`oi`, `1`, código, `vizinhos`) | 4 | 13 |
| Roteiro completo do vídeo (`docs/demo-roteiro.md`: consulta, notificação, benefícios, CPF digitado, falar com pessoa) | 8 | 23 |

Código usado: o mesmo do roteiro do vídeo (`PE-2611101-0007F5B68CA341BF9B437615BAC1DC9C`), que tem dois
vizinhos com trecho em comum; por isso a consulta inclui a mensagem de aviso de vizinhos.

No WhatsApp, cada mensagem enviada pelo assistente é uma mensagem de **serviço**. Juntar as respostas em
menos balões baixa o custo na mesma proporção (o roteiro completo tem 8 mensagens do produtor; com um
balão por resposta seriam 8 mensagens cobradas, não 23). Isso é ajuste de texto, ainda não feito [A FAZER].

## 5. Custo por produtor atendido

Fórmula (canal próprio, um número de WhatsApp):

```
custo do mês = max(0, mensagens de serviço − 1.000) × R$ 0,035
             + avisos (modelo de utilidade) × R$ 0,035
             + servidor
custo por produtor = custo do mês ÷ produtores atendidos no mês
```

Exemplos com o roteiro completo (23 mensagens por produtor), 1 aviso de utilidade por produtor e a VPS
de R$ 69,99:

| Produtores no mês | Mensagens de serviço | Cobradas (− 1.000) | Serviço | Avisos | Servidor | Total | **Por produtor** |
|---:|---:|---:|---:|---:|---:|---:|---:|
| 100 | 2.300 | 1.300 | R$ 45,50 | R$ 3,50 | R$ 69,99 | R$ 118,99 | **R$ 1,19** |
| 1.000 | 23.000 | 22.000 | R$ 770,00 | R$ 35,00 | R$ 69,99 | R$ 874,99 | **R$ 0,88** |
| 10.000 | 230.000 | 229.000 | R$ 8.015,00 | R$ 350,00 | R$ 69,99 | R$ 8.434,99 | **R$ 0,84** |

Com 1.000 produtores e sem aviso de utilidade:
- só consulta (9 mensagens): 9.000 − 1.000 = 8.000 × R$ 0,035 = R$ 280,00 + R$ 69,99 = R$ 349,99, ou
  **R$ 0,35 por produtor**;
- consulta e lista de vizinhos (13 mensagens): 12.000 × R$ 0,035 = R$ 420,00 + R$ 69,99 = R$ 489,99, ou
  **R$ 0,49 por produtor**.

Premissas destas contas: um único número; preço de lista em BRL; todos os produtores usam o roteiro
inteiro (caso pesado); um servidor basta para 10.000 produtores por mês (não testado na VPS); sem custo do
número de telefone; sem horas de pessoas (técnico que atende o "falar com uma pessoa" e revisão do
catálogo), que são o maior custo real e ainda não foram medidas [A FAZER].

## 6. Dois cenários

| | Dentro do canal oficial (MIR / Portal do CAR) | Canal próprio (WhatsApp do projeto) |
|---|---|---|
| O que roda | Os componentes de dados entram nos canais que o governo já tem: catálogo de pendências (JSON aberto), tabela de pares de vizinhos com trecho em comum e regra do aviso | O assistente inteiro, com número de WhatsApp próprio |
| Custo de canal | **R$ 0** para o projeto: o canal já existe e é do governo (o app Meu Imóvel Rural, o Portal do CAR e a Caixa Postal gov.br) | Mensagens: R$ 0,035 cada, depois das 1.000 grátis do mês (seção 2) |
| Servidor | Nenhum, se o catálogo e a tabela de pares forem publicados como arquivos estáticos dentro da infraestrutura do governo; senão, uma VPS de R$ 69,99/mês | VPS de R$ 69,99/mês |
| Custo por produtor | ~R$ 0 de canal; o custo vira horas da equipe do governo para integrar [A DEFINIR com MGI/SFB] | R$ 0,84 a R$ 1,19 no roteiro completo (seção 5) |
| Risco | depende da agenda do MGI/SFB | canal fora dos oficiais: pode ser confundido com golpe; precisa dizer sempre que nada é respondido aqui |

O desenho preferido é o primeiro: o projeto entrega componentes (dados, catálogo e regra) para os canais
oficiais, e o WhatsApp próprio fica como canal de teste e de piloto.

## 7. Conversão de moeda (só referência)

PTAX do dólar de 08/12/2026 (Banco Central, API Olinda,
https://olinda.bcb.gov.br/olinda/servico/PTAX/versao/v1/odata/, consulta em 09/12/2026): venda
R$ 5,7726. Pela tabela em dólar, US$ 0,0068 × 5,7726 = R$ 0,0393 por mensagem de serviço; a tabela em
real da Meta cobra R$ 0,035. As contas acima usam a tabela em real.
