import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { lerPares, criarVizinhos, carregarVizinhos, mensagensVizinhos, avisoVizinhos } from '../src/vizinhos.js';
import { criarServidor } from '../src/server.js';
import { M } from '../src/messages.js';
import { novoAssistente, COD_AT, COD_PE } from './helpers.js';

const CSV = [
  'cod_a,cod_b,area_comum_ha,frac_do_menor,frac_do_maior,classe',
  `${COD_AT},PE-2611101-1D0D47540B264F2183AE47FFF23F1354,89.7207,1.0,0.0493,trecho_em_comum`,
  `${COD_AT},PE-2611101-918B01F0C64142E2B18C53BC37D9941E,3.1679,0.0477,0.0353,trecho_em_comum`,
  'PE-2611101-918B01F0C64142E2B18C53BC37D9941E,PE-2611101-FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF,12.5,0.97,0.96,quase_duplicado',
].join('\n');

test('lerPares: os dois lados do par e maior trecho primeiro', () => {
  const v = criarVizinhos(lerPares(CSV));
  assert.equal(v.total, 4);
  assert.deepEqual(v.de(COD_AT).map((x) => x.areaComumHa), [89.7207, 3.1679]);
  const outro = v.de('PE-2611101-918B01F0C64142E2B18C53BC37D9941E');
  assert.equal(outro.length, 2);
  assert.equal(outro[0].classe, 'quase_duplicado');
  assert.deepEqual(v.de('PE-2611101-00000000000000000000000000000000'), []);
  assert.throws(() => lerPares('a,b\n1,2'), /cabeçalho/);
});

test('mensagens de vizinhos: lista, três caminhos, aviso de canal oficial e link da carta', () => {
  const v = criarVizinhos(lerPares(CSV));
  const msgs = mensagensVizinhos(COD_AT, v.de(COD_AT), { urlBase: 'https://exemplo.invalid' });
  assert.equal(msgs.length, 3);
  assert.match(msgs[0], /1\. Código PE-2611101-1D0D47540B264F2183AE47FFF23F1354: 89,7 hectares em comum, 100% do imóvel menor\./);
  assert.match(msgs[1], /Três caminhos/);
  assert.match(msgs[1], /Portal do CAR \(gov\.br\/car\)/);
  assert.match(msgs[1], /Nada é enviado ao governo por aqui/);
  assert.equal(msgs[2], `Carta de vizinhança para imprimir: https://exemplo.invalid/carta.html?codigo=${COD_AT}`);
  assert.match(avisoVizinhos(2), /dois imóveis vizinhos/);
  assert.match(avisoVizinhos(1), /um imóvel vizinho\./);
  assert.match(mensagensVizinhos(COD_AT, [])[0], /não tem trecho em comum/);
  // Nenhuma mensagem pede ou mostra dado pessoal.
  for (const m of msgs) assert.doesNotMatch(m, /CPF|nome do/i);
});

test('assistente: consulta avisa dos vizinhos e "vizinhos" lista; sem tabela, nada muda', async () => {
  const a = novoAssistente({ vizinhos: criarVizinhos(lerPares(CSV)) });
  await a.falar('oi');
  assert.deepEqual((await a.falar('vizinhos')).respostas, [M.vizinhosSemCodigo]);
  await a.falar('1');
  const r = await a.falar(COD_AT);
  assert.ok(r.respostas.includes(avisoVizinhos(2)));
  assert.equal(r.respostas.at(-1), M.menu);
  const l = await a.falar('vizinhos');
  assert.match(l.respostas[0], /Vizinhos com trecho em comum/);
  assert.equal(l.respostas.at(-1), M.proximo);
  const h = (await a.falar('4')).handoff;
  assert.equal(h.imovel.vizinhos_com_trecho_em_comum, 2);
  assert.ok(h.assuntos.includes('vizinhos'));
  assert.match(h.texto, /Vizinhos com trecho em comum na base pública: 2\./);

  // Imóvel sem vizinhos na tabela: nenhuma mensagem a mais.
  const b = novoAssistente({ vizinhos: criarVizinhos(lerPares(CSV)) });
  await b.falar('oi'); await b.falar('1');
  assert.ok(!(await b.falar(COD_PE)).respostas.some((m) => /trecho em comum/.test(m)));
  // Sem tabela (padrão dos outros testes): comportamento antigo.
  const c = novoAssistente();
  await c.falar('oi'); await c.falar('1');
  assert.ok(!(await c.falar(COD_AT)).respostas.some((m) => /trecho em comum/.test(m)));
});

test('tabela publicada de Petrolina carrega e bate com o resultado da análise', () => {
  const v = carregarVizinhos();
  assert.equal(v.meta.parametros.min_ha, 0.1);
  assert.equal(v.meta.parametros.min_frac_do_menor, 0.01);
  // Números de analise/sobreposicao/resultado-petrolina.json.
  assert.deepEqual(v.resumo(), { imoveis: 4356, pares: 3583, quaseDuplicados: 127 });
  assert.ok(v.de(COD_AT).length >= 1);
});

function pedir(base, caminho) {
  return new Promise((resolve, reject) => {
    http.get(base + caminho, (res) => {
      let t = '';
      res.on('data', (c) => (t += c));
      res.on('end', () => resolve({ status: res.statusCode, texto: t, json: (() => { try { return JSON.parse(t); } catch { return null; } })() }));
    }).on('error', reject);
  });
}

test('HTTP: GET /api/vizinhos e a carta de vizinhança', async () => {
  const servidor = criarServidor({ assistente: novoAssistente(), env: {} });
  await new Promise((r) => servidor.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${servidor.address().port}`;
  try {
    const r = await pedir(base, `/api/vizinhos?codigo=${COD_AT}`);
    assert.equal(r.status, 200);
    assert.equal(r.json.codigo, COD_AT);
    assert.ok(r.json.vizinhos.length >= 1);
    assert.match(r.json.aviso, /plataformas oficiais/);
    assert.equal((await pedir(base, '/api/vizinhos?codigo=abc')).status, 400);
    const carta = await pedir(base, '/carta.html');
    assert.equal(carta.status, 200);
    assert.match(carta.texto, /<html lang="pt-BR">/);
    assert.match(carta.texto, /<th scope="col">/);
    assert.match(carta.texto, /Três caminhos/);
    assert.equal((await pedir(base, '/carta.js')).status, 200);
  } finally {
    servidor.close();
  }
});
