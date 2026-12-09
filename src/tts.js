// Áudio (TODO). As mensagens já são escritas para leitura em voz alta.
// Aqui fica só a preparação do texto. A síntese de voz deve usar um motor local e aberto
// (por exemplo, um TTS rodando no próprio servidor), sem API paga. Ainda não implementado.

/** Ajusta o texto para um motor de voz: tira marcações, expande siglas e abreviações. */
export function textoParaFala(texto) {
  return String(texto)
    .replace(/\[VERIFICAR[^\]]*\]/g, '')       // marcas de revisão não são lidas
    .replace(/^- /gm, '')                     // marcadores de lista
    .replace(/\bMF\b/g, 'módulos fiscais')
    .replace(/\bha\b/g, 'hectares')
    .replace(/\bMIR\b/g, 'M I R')
    .replace(/\bCAR\b/g, 'cá')
    .replace(/[ \t]+/g, ' ')
    .trim();
}

/** TODO: gerar áudio (ogg/opus) a partir do texto. Retorna null até existir um motor local. */
export async function sintetizar(_texto) {
  return null;
}
