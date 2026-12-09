import test from 'node:test';
import assert from 'node:assert/strict';
import { novoAssistente, COD_AT } from './helpers.js';

const tudo = (r) => r.respostas.join('\n');

test('código do CAR enviado em "Entender minha notificação" consulta o imóvel', async () => {
  const a = novoAssistente();
  await a.falar('oi');
  await a.falar('2');
  const r = await a.falar(COD_AT);
  const t = tudo(r);
  assert.match(t, /Achei o imóvel/);
  assert.doesNotMatch(t, /Não consegui reconhecer o assunto/);
});

test('código com palavras de apoio ("meu código é ...") também consulta', async () => {
  const a = novoAssistente();
  await a.falar('oi');
  await a.falar('2');
  const t = tudo(await a.falar(`meu código é ${COD_AT}`));
  assert.match(t, /Achei o imóvel/);
});

test('notificação longa que cita o código continua sendo tratada como notificação', async () => {
  const a = novoAssistente();
  await a.falar('oi');
  await a.falar('2');
  const notif = `NOTIFICAÇÃO (texto fictício). Imóvel ${COD_AT}. Foi identificada sobreposição com outro imóvel rural. Apresente documentação de posse ou retifique o perímetro.`;
  const t = tudo(await a.falar(notif));
  assert.doesNotMatch(t, /Não consegui reconhecer o assunto/);
  assert.match(t, /sobreposi|posse|per[íi]metro/i);
});

test('código enviado depois de já ter recebido explicação de pendências também consulta', async () => {
  const a = novoAssistente();
  await a.falar('oi');
  await a.falar('2');
  await a.falar('Exemplo fictício: sobreposição com área de reserva legal e área de preservação permanente.');
  const t = tudo(await a.falar(COD_AT));
  assert.match(t, /Achei o imóvel/);
});
