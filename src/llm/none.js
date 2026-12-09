// Adaptador de "LLM" padrão: desligado. Sempre devolve null.
// O núcleo funciona 100% sem modelo. Veja docs/llm-local.md para plugar um modelo local.
export default {
  nome: 'none',
  /**
   * @param {{ texto: string, estado: string, opcoes: string[] }} _entrada texto JÁ mascarado (sem CPF/CNPJ/telefone)
   * @returns {Promise<null | { intencao: string }>} null = "não sei"; o núcleo segue com as regras.
   */
  async interpretar(_entrada) {
    return null;
  },
};
