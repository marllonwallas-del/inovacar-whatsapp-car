// Auditoria automática de acessibilidade do simulador web (public/).
// Usa axe-core e Playwright (Chromium). Não são dependências do projeto: aponte a pasta node_modules
// onde estão instalados com a variável FERRAMENTAS_NODE_MODULES.
//
//   npm start &                      # servidor em http://127.0.0.1:3000
//   FERRAMENTAS_NODE_MODULES=/caminho/node_modules node scripts/auditoria-acessibilidade.mjs [URL] [saida.json]
//
// Roda o axe-core (regras WCAG 2.0/2.1/2.2 A e AA + boas práticas) em três estados da página e faz
// verificações que o axe não cobre: reflow em 320 px, ordem do Tab, foco visível e tamanho dos alvos.
// A política de segurança (CSP) do servidor bloqueia script injetado; por isso o contexto de teste usa bypassCSP.
import { createRequire } from 'node:module';
import { writeFileSync, readFileSync } from 'node:fs';
import path from 'node:path';

const base = process.env.FERRAMENTAS_NODE_MODULES;
if (!base) {
  console.error('Defina FERRAMENTAS_NODE_MODULES com a pasta node_modules que tem playwright e axe-core.');
  process.exit(2);
}
const require = createRequire(path.join(base, 'x.js'));
const { chromium } = require('playwright');
const axePath = require.resolve('axe-core/axe.min.js');
const axeVersao = JSON.parse(readFileSync(path.join(path.dirname(axePath), 'package.json'), 'utf8')).version;

const URL_ALVO = process.argv[2] || 'http://127.0.0.1:3000/';
const SAIDA = process.argv[3];
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];
const CODIGO_DEMO = 'PE-2611101-0007F5B68CA341BF9B437615BAC1DC9C'; // código público do recorte, sem nome nem CPF

async function axe(page) {
  await page.addScriptTag({ path: axePath });
  const r = await page.evaluate((tags) => window.axe.run(document, { runOnly: { type: 'tag', values: tags } }), TAGS);
  return {
    violacoes: r.violations.map((v) => ({ id: v.id, impacto: v.impact, tags: v.tags.filter((t) => t.startsWith('wcag')), nos: v.nodes.length, alvos: v.nodes.slice(0, 5).map((n) => n.target.join(' ')) })),
    aprovadas: r.passes.length,
    incompletas: r.incomplete.map((v) => ({ id: v.id, nos: v.nodes.length })),
  };
}

async function esperarRespostas(page, minimo) {
  await page.waitForFunction((n) => document.querySelectorAll('#conversa li.bot').length >= n, minimo, { timeout: 10000 });
}

async function enviar(page, texto) {
  const antes = await page.locator('#conversa li.bot').count();
  await page.fill('#mensagem', texto);
  await page.keyboard.press('Enter');
  await esperarRespostas(page, antes + 1);
}

// Ordem do Tab a partir do carregamento da página, como faz quem usa teclado.
async function ordemDoTab(page, passos = 18) {
  await page.reload();
  await esperarRespostas(page, 1);
  const ordem = [];
  for (let i = 0; i < passos; i++) {
    await page.keyboard.press('Tab');
    const info = await page.evaluate(() => {
      const el = document.activeElement;
      if (!el || el === document.body) return null;
      const cs = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      const nome = (el.getAttribute('aria-label') || el.textContent || el.id || el.tagName).trim().replace(/\s+/g, ' ').slice(0, 50);
      return {
        el: el.tagName.toLowerCase() + (el.id ? '#' + el.id : ''), nome,
        contorno: cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) >= 2 ? `${cs.outlineWidth} ${cs.outlineStyle}` : null,
        visivel: r.width > 0 && r.height > 0 && r.bottom > 0 && r.right > 0,
        largura: Math.round(r.width), altura: Math.round(r.height),
      };
    });
    if (!info) break;
    ordem.push(info);
  }
  return ordem;
}

async function alvos(page) {
  return page.evaluate(() => [...document.querySelectorAll('a, button, textarea, input, select, [tabindex]')]
    .filter((el) => el.offsetParent !== null)
    .map((el) => { const r = el.getBoundingClientRect(); return { el: el.tagName.toLowerCase() + (el.id ? '#' + el.id : ''), texto: (el.textContent || '').trim().slice(0, 40), largura: Math.round(r.width), altura: Math.round(r.height) }; })
    .filter((a) => a.largura < 24 || a.altura < 24));
}

const browser = await chromium.launch();
const resultado = { url: URL_ALVO, data: new Date().toISOString(), axe_core: axeVersao, chromium: browser.version(), tags: TAGS, estados: {} };
try {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, locale: 'pt-BR', bypassCSP: true });
  const page = await ctx.newPage();
  await page.goto(URL_ALVO);
  await esperarRespostas(page, 1);
  resultado.estados.inicial = await axe(page);
  resultado.ordem_tab = await ordemDoTab(page);

  // Erro de entrada (WCAG 3.3.1): enviar o campo vazio tem de mostrar mensagem ligada ao campo.
  await page.fill('#mensagem', '');
  await page.focus('#mensagem');
  await page.keyboard.press('Enter');
  resultado.erro_campo_vazio = await page.evaluate(() => {
    const c = document.getElementById('mensagem');
    const ids = (c.getAttribute('aria-describedby') || '').split(' ');
    const msg = ids.map((i) => document.getElementById(i)).find((e) => e && e.getAttribute('role') === 'alert');
    return { aria_invalid: c.getAttribute('aria-invalid'), mensagem: msg ? msg.textContent : null };
  });

  await enviar(page, '1');
  await enviar(page, CODIGO_DEMO);
  resultado.estados.apos_consulta = await axe(page);

  await enviar(page, '4');
  await page.waitForSelector('#area-tecnico:not([hidden])', { timeout: 5000 }).catch(() => {});
  resultado.estados.com_resumo_tecnico = await axe(page);
  resultado.alvos_menores_que_24px = await alvos(page);

  // Alto contraste (eMAG, cap. 4), se a página tiver o botão.
  if (await page.locator('#alto-contraste').count()) {
    await page.click('#alto-contraste');
    resultado.estados.alto_contraste = await axe(page);
    await page.click('#alto-contraste');
  }

  // Espaçamento de texto (WCAG 1.4.12): aplica os valores do critério e procura texto cortado.
  await page.addStyleTag({ content: '* { line-height: 1.5 !important; letter-spacing: .12em !important; word-spacing: .16em !important; } p, li { margin-bottom: 2em !important; }' });
  resultado.espacamento_texto = await page.evaluate(() => ({
    cortados: [...document.querySelectorAll('button, a, label, p, li')].filter((e) => e.offsetParent !== null && (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1) && getComputedStyle(e).overflow !== 'visible').length,
    rolagem_horizontal: document.documentElement.scrollWidth > window.innerWidth,
  }));

  // Reflow (WCAG 1.4.10): 320 px de largura sem rolagem horizontal.
  const estreito = await browser.newContext({ viewport: { width: 320, height: 640 }, locale: 'pt-BR', bypassCSP: true });
  const p2 = await estreito.newPage();
  await p2.goto(URL_ALVO);
  await esperarRespostas(p2, 1);
  await enviar(p2, '1');
  await enviar(p2, CODIGO_DEMO);
  resultado.reflow_320 = await p2.evaluate(() => ({ largura_documento: document.documentElement.scrollWidth, largura_janela: window.innerWidth, rolagem_horizontal: document.documentElement.scrollWidth > window.innerWidth }));
  resultado.estados.estreito_320 = await axe(p2);

  // Texto ampliado a 200% (WCAG 1.4.4) em 640 px.
  await p2.setViewportSize({ width: 640, height: 640 });
  await p2.evaluate(() => { document.documentElement.style.fontSize = '225%'; });
  resultado.zoom_texto_200 = await p2.evaluate(() => ({ rolagem_horizontal: document.documentElement.scrollWidth > window.innerWidth }));
} finally {
  await browser.close();
}

const total = Object.values(resultado.estados).reduce((s, e) => s + e.violacoes.length, 0);
resultado.resumo = { violacoes_axe_somadas_nos_estados: total, sem_contorno_de_foco: resultado.ordem_tab.filter((o) => !o.contorno).length, alvos_pequenos: resultado.alvos_menores_que_24px.length, reflow_320_ok: !resultado.reflow_320.rolagem_horizontal };
const txt = JSON.stringify(resultado, null, 2);
if (SAIDA) writeFileSync(SAIDA, txt + '\n');
console.log(txt);
