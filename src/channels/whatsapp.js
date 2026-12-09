// Adaptador WhatsApp Cloud API. Só lê o payload e MONTA o JSON de envio.
// Nada é enviado: o envio real (POST /{phone-number-id}/messages) fica para depois, com número oficial.
import { createHmac, timingSafeEqual } from 'node:crypto';

/** Extrai mensagens de texto (e respostas de botão/lista) do payload do webhook. */
export function extrairMensagens(payload) {
  const msgs = [];
  for (const entry of payload?.entry ?? []) {
    for (const change of entry?.changes ?? []) {
      const value = change?.value ?? {};
      const phoneNumberId = value?.metadata?.phone_number_id ?? null;
      for (const m of value?.messages ?? []) {
        if (!m?.from) continue;
        let texto = null;
        if (m.type === 'text') texto = m.text?.body ?? '';
        else if (m.type === 'interactive') texto = m.interactive?.button_reply?.id ?? m.interactive?.list_reply?.id ?? '';
        else if (m.type === 'button') texto = m.button?.payload ?? m.button?.text ?? '';
        msgs.push({ from: String(m.from), id: m.id ?? null, tipo: m.type ?? 'desconhecido', texto, phoneNumberId });
      }
      // value.statuses (entregue/lido) e value.contacts (nome do perfil) são ignorados de propósito.
    }
  }
  return msgs;
}

/** Monta uma mensagem de texto no formato de envio da Cloud API. */
export function montarEnvioTexto(to, body) {
  return {
    messaging_product: 'whatsapp',
    recipient_type: 'individual',
    to,
    type: 'text',
    text: { preview_url: false, body: String(body).slice(0, 4096) },
  };
}

export const TEXTO_NAO_SUPORTADO =
  'Por enquanto eu só entendo mensagens escritas. Áudio, foto e documento ainda não. Escreva, por favor.';

/** Confere o GET de verificação do webhook (hub.mode, hub.verify_token, hub.challenge). */
export function verificarHub(params, tokenEsperado) {
  const modo = params.get('hub.mode');
  const token = params.get('hub.verify_token') ?? '';
  const desafio = params.get('hub.challenge');
  if (!tokenEsperado || modo !== 'subscribe' || desafio == null) return { ok: false };
  const a = Buffer.from(token);
  const b = Buffer.from(tokenEsperado);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return { ok: false };
  return { ok: true, desafio };
}

/** Confere X-Hub-Signature-256 quando WA_APP_SECRET estiver definido. */
export function assinaturaValida(corpoBruto, cabecalho, segredo) {
  if (!segredo) return true; // protótipo sem segredo configurado
  const esperado = 'sha256=' + createHmac('sha256', segredo).update(corpoBruto).digest('hex');
  const a = Buffer.from(String(cabecalho ?? ''));
  const b = Buffer.from(esperado);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Processa o payload com o assistente e devolve { messages: [...] } no formato de envio. */
export async function processarWhatsapp(assistente, payload) {
  const messages = [];
  for (const m of extrairMensagens(payload)) {
    if (m.texto == null) {
      messages.push(montarEnvioTexto(m.from, TEXTO_NAO_SUPORTADO));
      continue;
    }
    const r = await assistente.responder({ canal: 'whatsapp', remetente: m.from, texto: m.texto });
    for (const body of r.respostas) messages.push(montarEnvioTexto(m.from, body));
  }
  return { enviado: false, observacao: 'Protótipo: mensagens montadas, não enviadas.', messages };
}
