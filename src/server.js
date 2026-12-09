// Servidor HTTP nativo (sem dependências).
// GET  /                    simulador web acessível
// POST /api/chat            { sessionId?, text } -> { sessionId, replies, handoff }
// POST /webhook/generic     { from, text } -> { replies }
// GET  /webhook/whatsapp    verificação hub.challenge (env WA_VERIFY_TOKEN)
// POST /webhook/whatsapp    payload da Cloud API -> mensagens no formato de envio (NÃO envia)
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { montarAssistente } from './app.js';
import { processarWhatsapp, verificarHub, assinaturaValida } from './channels/whatsapp.js';
import { carregarVizinhos } from './vizinhos.js';
import { validarCodigo } from './carCode.js';

const PUBLICO = fileURLToPath(new URL('../public/', import.meta.url));
const ESTATICOS = {
  '/': 'index.html', '/app.js': 'app.js', '/style.css': 'style.css', '/acessibilidade.html': 'acessibilidade.html',
  '/carta.html': 'carta.html', '/carta.js': 'carta.js',
};
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8' };
const LIMITE_CORPO = 64 * 1024;

const SEGURANCA = {
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'no-referrer',
  'content-security-policy': "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
};

function enviar(res, status, corpo, tipo = 'application/json; charset=utf-8') {
  const dados = typeof corpo === 'string' ? corpo : JSON.stringify(corpo);
  res.writeHead(status, { 'content-type': tipo, 'cache-control': 'no-store', ...SEGURANCA });
  res.end(dados);
}

function lerCorpo(req) {
  return new Promise((resolve, reject) => {
    const partes = [];
    let tam = 0;
    req.on('data', (c) => {
      tam += c.length;
      if (tam > LIMITE_CORPO) {
        reject(Object.assign(new Error('corpo grande demais'), { status: 413 }));
        req.destroy();
        return;
      }
      partes.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(partes)));
    req.on('error', reject);
  });
}

function json(buf) {
  try {
    return JSON.parse(buf.toString('utf8') || '{}');
  } catch {
    throw Object.assign(new Error('JSON inválido'), { status: 400 });
  }
}

export function criarServidor({ assistente = montarAssistente(), env = process.env, vizinhos = assistente.vizinhos ?? carregarVizinhos() } = {}) {
  return http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http://localhost');
      const rota = `${req.method} ${url.pathname}`;

      if (req.method === 'GET' && ESTATICOS[url.pathname]) {
        const arq = ESTATICOS[url.pathname];
        return enviar(res, 200, await readFile(path.join(PUBLICO, arq), 'utf8'), TIPOS[path.extname(arq)]);
      }
      if (rota === 'GET /health') return enviar(res, 200, { ok: true });

      // Vizinhos com trecho em comum (tabela pré-calculada). Só leitura; nada é guardado.
      if (rota === 'GET /api/vizinhos') {
        const v = validarCodigo(url.searchParams.get('codigo') ?? '');
        if (!v.ok) return enviar(res, 400, { erro: 'código do CAR inválido', motivo: v.motivo });
        return enviar(res, 200, {
          codigo: v.codigo,
          vizinhos: vizinhos.de(v.codigo),
          fonte: vizinhos.meta,
          aviso: 'Trecho em comum na base pública é sinal, não prova de erro. A correção do CAR só se faz nas plataformas oficiais.',
        });
      }

      if (rota === 'GET /webhook/whatsapp') {
        const v = verificarHub(url.searchParams, env.WA_VERIFY_TOKEN);
        return v.ok ? enviar(res, 200, v.desafio, 'text/plain; charset=utf-8') : enviar(res, 403, { erro: 'verificação recusada' });
      }

      if (req.method === 'POST') {
        const bruto = await lerCorpo(req);
        if (url.pathname === '/webhook/whatsapp') {
          if (!assinaturaValida(bruto, req.headers['x-hub-signature-256'], env.WA_APP_SECRET)) {
            return enviar(res, 401, { erro: 'assinatura inválida' });
          }
          return enviar(res, 200, await processarWhatsapp(assistente, json(bruto)));
        }
        if (url.pathname === '/webhook/generic') {
          const { from, text } = json(bruto);
          if (!from || typeof text !== 'string') return enviar(res, 400, { erro: 'use { from, text }' });
          const r = await assistente.responder({ canal: 'generic', remetente: String(from), texto: text });
          return enviar(res, 200, { replies: r.respostas, handoff: r.handoff });
        }
        if (url.pathname === '/api/chat') {
          const corpo = json(bruto);
          const sessionId = typeof corpo.sessionId === 'string' && /^[a-f0-9-]{36}$/.test(corpo.sessionId) ? corpo.sessionId : randomUUID();
          const r = await assistente.responder({ canal: 'web', remetente: sessionId, texto: String(corpo.text ?? '') });
          return enviar(res, 200, { sessionId, replies: r.respostas, handoff: r.handoff });
        }
      }
      return enviar(res, 404, { erro: 'não encontrado' });
    } catch (e) {
      return enviar(res, e.status ?? 500, { erro: e.status ? e.message : 'erro interno' });
    }
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const porta = Number(process.env.PORT || 3000);
  const host = process.env.HOST || '127.0.0.1';
  const assistente = montarAssistente({ logSaida: (l) => console.log(l) });
  assistente.sessoes.iniciarLimpeza();
  criarServidor({ assistente }).listen(porta, host, () => {
    console.log(`Assistente CAR em http://${host}:${porta}  (fonte: ${process.env.CAR_LIVE === '1' ? 'ao vivo + local' : 'local'})`);
  });
}
