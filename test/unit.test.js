import { test } from 'node:test';
import assert from 'node:assert/strict';
import './helpers.js';
import { FIXTURE, COD_AT, COD_PE, COD_CA, COD_GRANDE, COD_SU } from './helpers.js';
import { validarCodigo, extrairCodigo, normalizarCodigo } from '../src/carCode.js';
import { criarFonteLocal } from '../src/sources/local.js';
import { montarUrlWfs, comFallback } from '../src/sources/live.js';
import { explicarImovel, explicarCondicao, ehPequeno, linhaFonte } from '../src/explain.js';
import { criarClassificador, carregarPendencias, explicarPendencia } from '../src/classifier.js';
import { mascararPII, cpfValido, pseudonimo } from '../src/privacy.js';
import { criarLogger } from '../src/logger.js';
import { porExtenso, comUnidade } from '../src/text.js';
import { textoParaFala } from '../src/tts.js';
import { centroide } from '../scripts/build-data.js';
import obterNone from '../src/llm/none.js';

test('validação do código do CAR', async (t) => {
  await t.test('aceita código válido', () => {
    assert.deepEqual(validarCodigo(COD_AT), { ok: true, codigo: COD_AT, uf: 'PE', ibge: '2611101' });
  });
  await t.test('normaliza minúsculas e espaços', () => {
    assert.equal(validarCodigo(' pe-2611101-0007f5b68ca341bf9b437615bac1dc9c ').codigo, COD_AT);
    assert.equal(normalizarCodigo('PE 2611101 0007F5B68CA341BF9B437615BAC1DC9C'), COD_AT);
  });
  await t.test('recusa formatos errados', () => {
    assert.equal(validarCodigo('').motivo, 'vazio');
    assert.equal(validarCodigo('PE-2611101-123').motivo, 'formato');
    assert.equal(validarCodigo('PE-2611101-0007F5B68CA341BF9B437615BAC1DC9Z').motivo, 'formato');
    assert.equal(validarCodigo('XX-2611101-0007F5B68CA341BF9B437615BAC1DC9C').motivo, 'uf');
    assert.equal(validarCodigo('SP-2611101-0007F5B68CA341BF9B437615BAC1DC9C').motivo, 'ibge_uf');
  });
  await t.test('acha o código no meio do texto', () => {
    assert.equal(extrairCodigo(`meu car é ${COD_PE.toLowerCase()}, obrigado`), COD_PE);
    assert.equal(extrairCodigo('não tenho o código'), null);
  });
});

test('lookup na base local', async () => {
  const f = criarFonteLocal(FIXTURE);
  assert.equal(f.total, 5);
  const r = await f.lookup(COD_AT);
  assert.equal(r.status, 'AT');
  assert.equal(r.municipio, 'Petrolina');
  assert.equal(typeof r.area, 'number');
  assert.equal(r.fonte.data, '2026-12-08');
  assert.ok(r.centroide.lon < -40 && r.centroide.lat < -8);
  assert.equal(await f.lookup('PE-2611101-FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF'), null);
  assert.equal(await f.lookup('__proto__'), null);
});

test('base real gerada existe e tem o recorte de Petrolina', async () => {
  const f = criarFonteLocal();
  assert.ok(f.total > 10000);
  assert.equal((await f.lookup(COD_AT)).status, 'AT');
});

test('fonte ao vivo: só monta URL e cai para local em erro, sem rede', async () => {
  const url = new URL(montarUrlWfs(COD_AT));
  assert.equal(url.hostname, 'geoserver.car.gov.br');
  assert.equal(url.searchParams.get('typeNames'), 'sicar:sicar_imoveis_pe');
  assert.equal(url.searchParams.get('CQL_FILTER'), `cod_imovel='${COD_AT}'`);
  assert.throws(() => montarUrlWfs("PE-1' OR 1=1"));
  const local = criarFonteLocal(FIXTURE);
  let falhou = false;
  const f = comFallback({ lookup: async () => { throw new Error('offline'); } }, local, () => { falhou = true; });
  assert.equal((await f.lookup(COD_AT)).fonte.modo, 'local');
  assert.ok(falhou);
});

test('explicação da situação', async (t) => {
  const f = criarFonteLocal(FIXTURE);
  await t.test('ativo e pequeno imóvel, com fonte e data', async () => {
    const msgs = explicarImovel(await f.lookup(COD_AT));
    assert.equal(msgs.length, 3);
    assert.match(msgs[0], /Situação: Ativo/);
    assert.match(msgs[0], /ainda não analisou/);
    assert.match(msgs[1], /hectares/);
    assert.match(msgs[1], /módulo fiscal/);
    assert.match(msgs[1], /é um pequeno imóvel/);
    assert.match(msgs[2], /Fonte: base pública do SICAR, data 08\/12\/2026/);
  });
  await t.test('pendente, suspenso e cancelado', async () => {
    assert.match(explicarImovel(await f.lookup(COD_PE))[0], /Pendente/);
    assert.match(explicarImovel(await f.lookup(COD_SU))[0], /Suspenso/);
    const ca = explicarImovel(await f.lookup(COD_CA))[0];
    assert.match(ca, /Cancelado/);
    assert.match(ca, /cancelou o cadastro/);
  });
  await t.test('acima de 4 módulos fiscais', async () => {
    assert.match(explicarImovel(await f.lookup(COD_GRANDE))[1], /não é pequeno imóvel/);
    assert.equal(ehPequeno(4), true);
    assert.equal(ehPequeno(4.01), false);
  });
  await t.test('condição desconhecida é repetida e fonte sem data', () => {
    assert.match(explicarCondicao('Algo novo'), /Algo novo/);
    assert.match(linhaFonte(null), /não informada/);
  });
  await t.test('texto sem emoji e sem tabela', async () => {
    const tudo = explicarImovel(await f.lookup(COD_AT)).join('\n');
    assert.doesNotMatch(tudo, /\p{Extended_Pictographic}/u);
    assert.doesNotMatch(tudo, /\|/);
  });
});

test('classificador de pendências', async (t) => {
  const conteudo = carregarPendencias();
  const classificar = criarClassificador(conteudo);
  const ids = (txt) => classificar(txt).map((x) => x.id);

  await t.test('cada tipo é reconhecido', () => {
    assert.deepEqual(ids('Há sobreposição com outro imóvel'), ['sobreposicao_imovel']);
    assert.deepEqual(ids('Sobreposição com Unidade de Conservação'), ['sobreposicao_uc']);
    assert.deepEqual(ids('Sobreposicao com terra indigena'), ['sobreposicao_ti']);
    assert.deepEqual(ids('Falta declarar a Área de Preservação Permanente na margem do rio'), ['app']);
    assert.deepEqual(ids('A RESERVA LEGAL está abaixo do mínimo'), ['reserva_legal']);
    assert.deepEqual(ids('Apresente escritura ou comprovante de posse'), ['documentacao']);
    assert.deepEqual(ids('Área rural consolidada declarada incorretamente'), ['area_consolidada']);
    assert.deepEqual(ids('O perímetro declarado está errado'), ['limite_perimetro']);
    assert.deepEqual(ids('Remanescente de vegetação nativa divergente'), ['vegetacao_nativa']);
  });
  await t.test('sobreposição genérica vira sobreposição com outro imóvel', () => {
    assert.deepEqual(ids('Foi detectada sobreposição.'), ['sobreposicao_imovel']);
  });
  await t.test('vários tipos, com o mais grave primeiro', () => {
    const r = ids('Apresente documento. Há sobreposição com terra indígena e falta Reserva Legal.');
    assert.deepEqual(r, ['sobreposicao_ti', 'reserva_legal', 'documentacao']);
  });
  await t.test('"app Meu Imóvel Rural" não é APP', () => {
    assert.deepEqual(ids('Acesse o app Meu Imóvel Rural'), []);
    assert.deepEqual(ids('Ausência de APP'), ['app']);
  });
  await t.test('texto sem pendência', () => {
    assert.deepEqual(ids('bom dia, tudo bem?'), []);
    assert.deepEqual(ids(''), []);
  });
  await t.test('conteúdo tem significado, passos, ajuda e marcação de revisão', () => {
    for (const tipo of conteudo.tipos) {
      assert.equal(tipo.revisar, true, tipo.id);
      assert.ok(tipo.significa.length >= 2 && tipo.significa.length <= 3, tipo.id);
      assert.ok(tipo.o_que_fazer.length >= 3, tipo.id);
      assert.ok(tipo.referencias.some((r) => r.includes('[VERIFICAR')), tipo.id);
      // não inventa artigo de lei
      assert.doesNotMatch(JSON.stringify(tipo), /\bart(igo|\.)\s*\d/i, tipo.id);
    }
    const msg = explicarPendencia(conteudo, 'reserva_legal', 'PE');
    assert.match(msg, /O que significa/);
    assert.match(msg, /Passo 1/);
    assert.match(msg, /IPA/);
    assert.doesNotMatch(explicarPendencia(conteudo, 'reserva_legal', 'MG'), /IPA/);
  });
});

test('mascaramento de CPF, CNPJ e telefone', async (t) => {
  await t.test('CPF formatado e sem pontos', () => {
    assert.equal(mascararPII('cpf 123.456.789-09').texto, 'cpf [CPF removido]');
    const r = mascararPII('meu cpf: 52998224725');
    assert.equal(r.texto, 'meu cpf: [CPF removido]');
    assert.deepEqual(r.encontrados, ['cpf']);
    assert.ok(cpfValido('52998224725'));
    assert.ok(!cpfValido('11111111111'));
  });
  await t.test('CNPJ', () => {
    assert.equal(mascararPII('cnpj 12.345.678/0001-95').texto, 'cnpj [CNPJ removido]');
    assert.deepEqual(mascararPII('12345678000195').encontrados, ['cnpj']);
  });
  await t.test('telefones', () => {
    for (const tel of ['(87) 99999-1234', '87 99999-1234', '+55 87 99999-1234', '5587999991234', '3861-1234', '87999991234']) {
      const r = mascararPII(`liga ${tel} ok`);
      assert.equal(r.texto, 'liga [telefone removido] ok', tel);
      assert.deepEqual(r.encontrados, ['telefone'], tel);
    }
  });
  await t.test('não mexe no código do CAR, em área nem em datas curtas', () => {
    const codigo = 'PE-2611101-12345678901234567890123456789012';
    assert.equal(mascararPII(`código ${codigo}`).texto, `código ${codigo}`);
    assert.equal(mascararPII('área de 22,5 hectares em 2008').encontrados.length, 0);
    assert.equal(mascararPII('protocolo 123').encontrados.length, 0);
  });
  await t.test('pseudônimo não revela o telefone e é estável', () => {
    const p = pseudonimo('whatsapp', '5587999991234');
    assert.equal(p, pseudonimo('whatsapp', '5587999991234'));
    assert.notEqual(p, pseudonimo('web', '5587999991234'));
    assert.doesNotMatch(p, /99999/);
  });
});

test('logger guarda só campos da lista branca, sem texto livre', () => {
  const l = criarLogger();
  const e = l.evento('teste', { sessao: 'abc123', texto: 'meu nome é José', estado: 'MENU', motivo: 'frase com espaço' });
  assert.equal(e.texto, undefined);
  assert.equal(e.motivo, undefined);
  assert.equal(e.estado, 'MENU');
});

test('acessibilidade de texto e TTS', () => {
  assert.equal(porExtenso(4), 'quatro');
  assert.equal(porExtenso(30), '30');
  assert.equal(comUnidade(1.2, 'hectare', 'hectares'), '1,2 hectare');
  assert.equal(comUnidade(4, 'módulo fiscal', 'módulos fiscais'), 'quatro módulos fiscais');
  assert.equal(textoParaFala('Área 3 ha [VERIFICAR x]. 2 MF'), 'Área 3 hectares . 2 módulos fiscais');
});

test('centróide aproximado do build-data', () => {
  const [lon, lat] = centroide({ type: 'Polygon', coordinates: [[[0, 0], [2, 0], [2, 2], [0, 2], [0, 0]]] });
  assert.deepEqual([lon, lat], [1, 1]);
  assert.deepEqual(centroide(null), [null, null]);
});

test('adaptador LLM padrão é desligado', async () => {
  assert.equal(await obterNone.interpretar({ texto: 'oi', estado: 'MENU', opcoes: [] }), null);
});
