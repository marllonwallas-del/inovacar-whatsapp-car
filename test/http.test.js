import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { novoAssistente, COD_AT } from './helpers.js';
import { criarServidor } from '../src/server.js';
import { extrairMensagens, montarEnvioTexto, verificarHub, TEXTO_NAO_SUPORTADO } from '../src/channels/whatsapp.js';
import { M } from '../src/messages.js';

const TOKEN = 'token-de-teste';
const SEGREDO = 'segredo-de-teste';
let servidor, base, assistente;
// Chamadas ao próprio servidor local (127.0.0.1). O fetch global está bloqueado em helpers.js.
import http from 'node:http';

function pedir(metodo, caminho, corpo, cabecalhos = {}) {
  return new Promise((resolve, reject) => {
    const dados = corpo == null ? null : typeof corpo === 'string' ? corpo : JSON.stringify(corpo);
    const req = http.request(base + caminho, { method: metodo, headers: { 'content-type': 'application/json', ...cabecalhos } }, (res) => {
      let t = '';
      res.on('data', (c) => (t += c));
      res.on('end', () => {
        let j = null;
        try { j = JSON.parse(t); } catch { /* texto */ }
        resolve({ status: res.statusCode, texto: t, json: j, headers: res.headers });
      });
    });
    req.on('error', reject);
    if (dados) req.write(dados);
    req.end();
  });
}

function payloadWa(texto, from = '5587999990001', tipo = 'text') {
  const msg = { from, id: 'wamid.X', timestamp: '1', type: tipo };
  if (tipo === 'text') msg.text = { body: texto };
  if (tipo === 'audio') msg.audio = { id: 'media1', mime_type: 'audio/ogg' };
  return {
    object: 'whatsapp_business_account',
    entry: [{ id: 'WABA', changes: [{ field: 'messages', value: {
      messaging_product: 'whatsapp',
      metadata: { display_phone_number: '15550000000', phone_number_id: 'PNID' },
      contacts: [{ profile: { name: 'Fulano de Tal' }, wa_id: from }],
      messages: [msg],
    } }] }],
  };
}

before(async () => {
  assistente = novoAssistente();
  servidor = criarServidor({ assistente, env: { WA_VERIFY_TOKEN: TOKEN } });
  await new Promise((r) => servidor.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${servidor.address().port}`;
});
after(() => servidor.close());

test('GET / serve o simulador acessível', async () => {
  const r = await pedir('GET', '/');
  assert.equal(r.status, 200);
  assert.match(r.texto, /<html lang="pt-BR">/);
  assert.match(r.texto, /aria-live="polite"/);
  assert.match(r.texto, /<label for="mensagem">/);
  assert.match(r.headers['content-security-policy'], /default-src 'self'/);
  assert.equal((await pedir('GET', '/style.css')).status, 200);
  assert.equal((await pedir('GET', '/app.js')).status, 200);
});

test('simulador: barra de acessibilidade do eMAG, lista da conversa válida e erro ligado ao campo', async () => {
  const { texto } = await pedir('GET', '/');
  // eMAG 1.5: o primeiro link da página leva ao conteúdo; accesskeys sem repetição.
  assert.match(texto.match(/<a [^>]*>/)[0], /href="#conteudo"/);
  const teclas = [...texto.matchAll(/accesskey="(\d)"/g)].map((m) => m[1]);
  assert.deepEqual(teclas, ['1', '2', '3', '4']);
  // role="log" fica num div em volta da lista, para os <li> continuarem itens de lista (WCAG 1.3.1).
  assert.match(texto, /<div class="conversa-caixa" role="log"[^>]*>\s*<ol id="conversa"/);
  assert.doesNotMatch(texto, /<ol[^>]*role=/);
  // Mensagem de erro anunciada e ligada ao campo (WCAG 3.3.1).
  assert.match(texto, /<p id="erro" class="erro" role="alert">/);
  assert.match(texto, /aria-describedby="dica erro"/);
  assert.match(texto, /id="alto-contraste" aria-pressed="false"/);
  const css = (await pedir('GET', '/style.css')).texto;
  assert.match(css, /overflow-wrap: anywhere/); // reflow em 320 px com o código do CAR
  const a11y = await pedir('GET', '/acessibilidade.html');
  assert.equal(a11y.status, 200);
  assert.match(a11y.texto, /<html lang="pt-BR">/);
});

test('POST /api/chat mantém a sessão pelo sessionId', async () => {
  const r1 = await pedir('POST', '/api/chat', { text: 'oi' });
  assert.equal(r1.status, 200);
  assert.match(r1.json.sessionId, /^[a-f0-9-]{36}$/);
  assert.equal(r1.json.replies[0], M.boasVindas);
  const r2 = await pedir('POST', '/api/chat', { sessionId: r1.json.sessionId, text: '1' });
  assert.deepEqual(r2.json.replies, [M.pedirCodigo]);
});

test('POST /webhook/generic {from,text} -> {replies}', async () => {
  const r = await pedir('POST', '/webhook/generic', { from: 'u1', text: COD_AT });
  assert.equal(r.status, 200);
  assert.ok(Array.isArray(r.json.replies));
  assert.match(r.json.replies.join('\n'), /Situação: Ativo/);
  assert.equal((await pedir('POST', '/webhook/generic', { text: 'oi' })).status, 400);
  assert.equal((await pedir('POST', '/webhook/generic', '{quebrado')).status, 400);
});

test('POST /webhook/whatsapp devolve mensagens no formato de envio da Cloud API, sem enviar', async () => {
  const r = await pedir('POST', '/webhook/whatsapp', payloadWa('oi'));
  assert.equal(r.status, 200);
  assert.equal(r.json.enviado, false);
  assert.equal(r.json.messages.length, 3);
  for (const m of r.json.messages) {
    assert.equal(m.messaging_product, 'whatsapp');
    assert.equal(m.recipient_type, 'individual');
    assert.equal(m.to, '5587999990001');
    assert.equal(m.type, 'text');
    assert.equal(typeof m.text.body, 'string');
    assert.equal(m.text.preview_url, false);
  }
  const r2 = await pedir('POST', '/webhook/whatsapp', payloadWa('3'));
  assert.match(r2.json.messages[0].text.body, /Pronaf/);
});

test('WhatsApp: áudio recebe aviso de que só texto é aceito; status é ignorado', async () => {
  const r = await pedir('POST', '/webhook/whatsapp', payloadWa(null, '5587999990002', 'audio'));
  assert.deepEqual(r.json.messages, [montarEnvioTexto('5587999990002', TEXTO_NAO_SUPORTADO)]);
  const status = { entry: [{ changes: [{ value: { statuses: [{ id: 'x', status: 'read' }] } }] }] };
  assert.deepEqual((await pedir('POST', '/webhook/whatsapp', status)).json.messages, []);
});

test('WhatsApp: extrai resposta de botão interativo e ignora nome do perfil', () => {
  const p = payloadWa('x');
  p.entry[0].changes[0].value.messages[0] = { from: '1', type: 'interactive', interactive: { type: 'button_reply', button_reply: { id: '2', title: 'Notificação' } } };
  const [m] = extrairMensagens(p);
  assert.equal(m.texto, '2');
  assert.ok(!JSON.stringify(m).includes('Fulano'));
});

test('GET /webhook/whatsapp: verificação hub.challenge', async () => {
  const ok = await pedir('GET', `/webhook/whatsapp?hub.mode=subscribe&hub.verify_token=${TOKEN}&hub.challenge=12345`);
  assert.equal(ok.status, 200);
  assert.equal(ok.texto, '12345');
  assert.equal((await pedir('GET', '/webhook/whatsapp?hub.mode=subscribe&hub.verify_token=errado&hub.challenge=1')).status, 403);
  assert.equal((await pedir('GET', `/webhook/whatsapp?hub.mode=unsubscribe&hub.verify_token=${TOKEN}&hub.challenge=1`)).status, 403);
  // sem token configurado, sempre recusa
  assert.equal(verificarHub(new URLSearchParams('hub.mode=subscribe&hub.verify_token=&hub.challenge=1'), undefined).ok, false);
});

test('assinatura X-Hub-Signature-256 é exigida quando WA_APP_SECRET existe', async () => {
  const s = criarServidor({ assistente: novoAssistente(), env: { WA_APP_SECRET: SEGREDO } });
  await new Promise((r) => s.listen(0, '127.0.0.1', r));
  const antiga = base;
  base = `http://127.0.0.1:${s.address().port}`;
  try {
    const corpo = JSON.stringify(payloadWa('oi'));
    assert.equal((await pedir('POST', '/webhook/whatsapp', corpo)).status, 401);
    const sig = 'sha256=' + createHmac('sha256', SEGREDO).update(corpo).digest('hex');
    assert.equal((await pedir('POST', '/webhook/whatsapp', corpo, { 'x-hub-signature-256': sig })).status, 200);
  } finally {
    base = antiga;
    s.close();
  }
});

test('rota desconhecida e corpo grande demais', async () => {
  assert.equal((await pedir('GET', '/nada')).status, 404);
  const grande = JSON.stringify({ from: 'x', text: 'a'.repeat(70 * 1024) });
  const r = await pedir('POST', '/webhook/generic', grande).catch(() => ({ status: 413 }));
  assert.equal(r.status, 413);
});

test('o telefone do WhatsApp não aparece no log', () => {
  const log = JSON.stringify(assistente.logger.entradas);
  assert.ok(!log.includes('5587999990001'));
  assert.ok(!log.includes('Fulano'));
});
