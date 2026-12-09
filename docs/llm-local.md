# Como plugar um modelo de linguagem local (opcional)

O Retifica Junto funciona **sem LLM**. O núcleo é uma máquina de estados com regras fixas.
O LLM é só um "plano B" para entender texto livre que as regras não reconheceram.

## Contrato do adaptador

Um adaptador é um módulo em `src/llm/<nome>.js` com um objeto padrão:

```js
export default {
  nome: 'meu-modelo',
  // entrada.texto já vem MASCARADO (sem CPF, CNPJ ou telefone) e normalizado.
  // entrada.opcoes é a lista de intenções permitidas.
  async interpretar({ texto, estado, opcoes }) {
    return { intencao: 'notificacao' }; // ou null quando não souber
  },
};
```

Regras de segurança já aplicadas pelo núcleo:
- só é chamado no estado MENU, quando nenhuma regra entendeu a mensagem;
- qualquer intenção fora de `INTENCOES_LLM` (`src/llm/index.js`) é ignorada;
- erros do adaptador são engolidos e viram "não entendi";
- o LLM **não escreve** respostas para o produtor. Os textos jurídicos vêm só de `content/*.json`, que ainda precisam de revisão jurídica e técnica (o catálogo está marcado `"revisar": true`).

## Passo a passo

1. Rode um modelo aberto na própria máquina ou no servidor do órgão (por exemplo, um servidor
   compatível com a API de chat do llama.cpp ou do Ollama, ouvindo em `127.0.0.1`).
2. Crie `src/llm/local.js` que faz `fetch('http://127.0.0.1:PORTA/...')` com um prompt curto:
   "Classifique a mensagem em uma destas opções: consultar, notificacao, beneficios, pessoa, menu, sair.
   Responda só a palavra." Use `AbortSignal.timeout(3000)`.
3. Registre o adaptador em `ADAPTADORES` em `src/llm/index.js`.
4. Rode com `LLM_ADAPTER=local npm start`.
5. Escreva um teste com um adaptador falso (veja `test/bot.test.js`, teste "LLM plugado").

Não use API paga nem envie texto do produtor para fora do ambiente do órgão sem base legal (LGPD).
