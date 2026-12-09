import { test } from 'node:test';
import assert from 'node:assert/strict';
import { novoAssistente, COD_AT, COD_PE } from './helpers.js';
import { M } from '../src/messages.js';
import { TTL_PADRAO_MS } from '../src/sessions.js';

test('primeira interação traz boas-vindas, aviso de privacidade e menu', async () => {
  const a = novoAssistente();
  const r = await a.falar('oi');
  assert.deepEqual(r.respostas, [M.boasVindas, M.privacidade, M.menu]);
  const r2 = await a.falar('oi');
  assert.deepEqual(r2.respostas, [M.menu], 'aviso só na primeira vez');
});

test('máquina de estados: consulta pelo menu', async () => {
  const a = novoAssistente();
  await a.falar('oi');
  assert.deepEqual((await a.falar('1')).respostas, [M.pedirCodigo]);
  const r = await a.falar(COD_PE);
  assert.match(r.respostas[0], /Pendente/);
  assert.match(r.respostas[2], /Fonte: base pública do SICAR, data 08\/12\/2026/);
  assert.equal(r.respostas.at(-1), M.menu);
});

test('código inválido: explica o formato e sugere pessoa depois de 3 tentativas', async () => {
  const a = novoAssistente();
  await a.falar('oi');
  await a.falar('1');
  assert.deepEqual((await a.falar('abc')).respostas, [M.codigoInvalido.formato]);
  assert.deepEqual((await a.falar('SP-2611101-0007F5B68CA341BF9B437615BAC1DC9C')).respostas, [M.codigoInvalido.ibge_uf]);
  const r = await a.falar('não sei');
  assert.deepEqual(r.respostas, [M.codigoInvalido.formato, M.codigoMuitasTentativas]);
});

test('código não encontrado na base', async () => {
  const a = novoAssistente();
  const r = await a.falar('PE-2611101-FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF');
  assert.equal(r.respostas.at(-1), M.naoAchei);
});

test('código enviado direto no texto livre já consulta', async () => {
  const a = novoAssistente();
  const r = await a.falar(`oi, meu car é ${COD_AT}`);
  assert.match(r.respostas.join('\n'), /Situação: Ativo/);
});

test('texto livre: intenções por palavra', async () => {
  const a = novoAssistente();
  await a.falar('oi');
  assert.deepEqual((await a.falar('recebi uma notificação')).respostas, [M.pedirNotificacao]);
  await a.falar('menu');
  assert.match((await a.falar('por que manter o cadastro? preciso do pronaf')).respostas[0], /Pronaf/);
  assert.deepEqual((await a.falar('blablabla')).respostas, [M.naoEntendi, M.menu]);
});

test('notificação: explica, pagina com "mais" e volta ao menu', async () => {
  const a = novoAssistente();
  await a.falar('oi');
  await a.falar('2');
  const r = await a.falar('Foi identificada sobreposição com terra indígena, ausência de Reserva Legal e falta documento de posse.');
  assert.equal(r.respostas[0], M.notificacaoAchou(3));
  assert.match(r.respostas[1], /Terra Indígena/);
  assert.match(r.respostas[1], /O que fazer/);
  assert.match(r.respostas[1], /Meu Imóvel Rural/);
  assert.match(r.respostas[1], /de graça/);
  assert.match(r.respostas[2], /Reserva Legal/);
  assert.equal(r.respostas.at(-1), M.notificacaoMais);
  const r2 = await a.falar('mais');
  assert.match(r2.respostas[0], /Documento de posse/);
  assert.equal(r2.respostas.at(-1), M.proximo);
  assert.deepEqual((await a.falar('mais')).respostas, [M.semMais]);
});

test('notificação colada direto no menu é reconhecida', async () => {
  const a = novoAssistente();
  await a.falar('oi');
  const r = await a.falar('Prezado, informamos que há sobreposição com Unidade de Conservação no seu imóvel rural cadastrado.');
  assert.match(r.respostas.join('\n'), /Unidade de Conservação/);
});

test('notificação não reconhecida', async () => {
  const a = novoAssistente();
  await a.falar('2');
  assert.deepEqual((await a.falar('texto qualquer sem assunto')).respostas, [M.notificacaoNaoAchou]);
});

test('por que manter o CAR em dia', async () => {
  const a = novoAssistente();
  await a.falar('oi');
  const r = await a.falar('3');
  const t = r.respostas.join('\n');
  assert.match(t, /Pronaf/);
  assert.match(t, /PRA/);
  assert.match(t, /terra/);
  // [VERIFICAR] de Pronaf/PRA/propriedade resolvidos em 09/12/2026 (docs/verificacoes-fontes-oficiais.md)
  assert.doesNotMatch(t, /\[VERIFICAR/);
  assert.match(t, /não pode estar cancelada nem suspensa/);
  assert.match(t, /não é documento de propriedade/);
});

test('falar com uma pessoa gera resumo sem dados pessoais', async () => {
  const a = novoAssistente();
  await a.falar('oi');
  await a.falar(`meu nome é José da Silva, cpf 529.982.247-25, fone (87) 99999-1234. ${COD_PE}`);
  await a.falar('2');
  await a.falar('Há sobreposição com outro imóvel');
  const r = await a.falar('4');
  assert.match(r.respostas[0], /Pedi ajuda para uma pessoa/);
  const h = r.handoff;
  assert.ok(h.protocolo);
  assert.deepEqual(h.assuntos, ['consulta_car', 'notificacao', 'falar_com_pessoa']);
  assert.deepEqual(h.pendencias, ['sobreposicao_imovel']);
  assert.equal(h.imovel.codigo_car, COD_PE);
  assert.equal(h.dado_pessoal_removido, true);
  const tudo = JSON.stringify({ ...h, protocolo: null, texto: h.texto.replace(h.protocolo, '') });
  for (const proibido of ['José', 'Silva', '529', '99999', '5587999990000']) assert.ok(!tudo.includes(proibido), proibido);
  assert.equal(a.handoffs.length, 1);
  assert.deepEqual((await a.falar('alô?')).respostas, [M.handoffAguardando]);
  assert.deepEqual((await a.falar('menu')).respostas, [M.menu]);
});

test('CPF digitado: avisa e segue sem usar o número', async () => {
  const a = novoAssistente();
  await a.falar('oi');
  const r = await a.falar('meu cpf é 52998224725');
  assert.equal(r.respostas[0], M.piiAviso);
});

test('comandos globais: áudio (TODO), privacidade e sair', async () => {
  const a = novoAssistente();
  await a.falar('oi');
  assert.deepEqual((await a.falar('áudio')).respostas, [M.audio]);
  assert.deepEqual((await a.falar('privacidade')).respostas, [M.privacidade]);
  assert.deepEqual((await a.falar('sair')).respostas, [M.tchau]);
  assert.equal((await a.falar('oi')).respostas[0], M.boasVindas, 'depois de sair, recomeça');
});

test('sessão expira após 30 minutos (TTL) e fica só em memória', async () => {
  const a = novoAssistente();
  await a.falar('oi');
  await a.falar('1');
  a.relogio.t += TTL_PADRAO_MS - 1000;
  assert.match((await a.falar('abc')).respostas[0], /não parece certo/, 'ainda na mesma sessão');
  a.relogio.t += TTL_PADRAO_MS + 1;
  const r = await a.falar('abc');
  assert.equal(r.respostas[0], M.boasVindas, 'sessão nova depois do TTL');
  assert.equal(a.sessoes.tamanho, 1);
  a.relogio.t += TTL_PADRAO_MS + 1;
  a.sessoes.limpar();
  assert.equal(a.sessoes.tamanho, 0);
});

test('sessões de remetentes diferentes não se misturam', async () => {
  const a = novoAssistente();
  await a.falar('1', 'A');
  const r = await a.falar(COD_AT, 'B');
  assert.match(r.respostas.join('\n'), /Ativo/);
  assert.deepEqual((await a.falar('xyz', 'A')).respostas, [M.codigoInvalido.formato]);
});

test('LLM plugado só é consultado quando as regras não entendem e só com texto mascarado', async () => {
  const vistos = [];
  const llm = { async interpretar(e) { vistos.push(e.texto); return { intencao: 'beneficios' }; } };
  const a = novoAssistente({ llm });
  await a.falar('oi');
  const r = await a.falar('quero saber das coisas boas, meu fone 87999991234');
  assert.match(r.respostas.join('\n'), /Pronaf/);
  assert.equal(vistos.length, 1);
  assert.doesNotMatch(vistos[0], /99999/);
  const ruim = novoAssistente({ llm: { async interpretar() { return { intencao: 'apagar_tudo' }; } } });
  assert.deepEqual((await ruim.falar('xpto qualquer')).respostas.slice(-2), [M.naoEntendi, M.menu]);
});

test('nenhum dado pessoal aparece no log', async () => {
  const a = novoAssistente();
  const tel = '5587988887777';
  const msgs = [
    'oi, sou Maria Aparecida Souza',
    'meu cpf é 529.982.247-25 e o cnpj 12.345.678/0001-95',
    'me liga no (87) 98888-7777',
    '2',
    'Notificação para Maria Aparecida: sobreposição com terra indígena. CPF 52998224725.',
    '4',
  ];
  for (const m of msgs) await a.falar(m, tel, 'whatsapp');
  // o pseudônimo da sessão é hash aleatório; confere o formato e tira da busca por substrings
  for (const e of a.logger.entradas) if (e.sessao) assert.match(e.sessao, /^[0-9a-f]{16}$/);
  const log = JSON.stringify(a.logger.entradas.map(({ sessao, ...resto }) => resto));
  assert.ok(a.logger.entradas.length > 5);
  for (const proibido of ['Maria', 'Aparecida', 'Souza', '529', '982', '12.345', '0001', '98888', '7777', tel, 'terra indígena', 'Notificação']) {
    assert.ok(!log.includes(proibido), `log contém "${proibido}"`);
  }
  assert.ok(a.logger.entradas.some((e) => e.ev === 'pii_mascarada' && e.pii.includes('cpf')));
  assert.ok(a.logger.entradas.some((e) => e.ev === 'notificacao_classificada' && e.tipos.includes('sobreposicao_ti')));
});
