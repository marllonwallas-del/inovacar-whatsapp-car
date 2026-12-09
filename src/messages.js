// Textos fixos do assistente. Frases curtas, um assunto por mensagem, sem emoji,
// sem tabela, prontos para leitura em voz alta.
import { porExtenso } from './text.js';

export const M = {
  boasVindas:
    'Olá! Eu sou o Assistente CAR. Eu ajudo a entender o seu Cadastro Ambiental Rural, o CAR.\n' +
    'Sou um protótipo de teste. Não substituo o app oficial Meu Imóvel Rural, o MIR.',
  privacidade:
    'Aviso de privacidade.\n' +
    'Eu não peço CPF, nome nem documento. Não precisa mandar.\n' +
    'Se você mandar um número de CPF, CNPJ ou telefone, eu apago antes de ler.\n' +
    'Eu não guardo o que você escreve. Guardo só o tipo de pedido.\n' +
    'A conversa some depois de trinta minutos sem uso.',
  menu:
    'O que você quer fazer? Responda com o número.\n' +
    '1. Ver a situação do meu CAR\n' +
    '2. Entender minha notificação\n' +
    '3. Por que manter o CAR em dia\n' +
    '4. Falar com uma pessoa',
  piiAviso:
    'Você mandou um número de CPF, CNPJ ou telefone. Eu apaguei esse número. Não precisa mandar esses dados aqui.',
  pedirCodigo:
    'Mande o código do seu CAR.\n' +
    'Ele está no recibo do CAR. Começa com a sigla do estado e o número da cidade.\n' +
    'Exemplo: PE-2611101- e depois um grupo de 32 letras e números.',
  codigoInvalido: {
    vazio: 'Não recebi o código. Mande o código do CAR, por favor.',
    formato:
      'Esse código não parece certo. Ele tem três partes separadas por traço: ' +
      'a sigla do estado, sete números e um grupo de 32 letras e números.',
    uf: 'A sigla do estado no começo do código não existe. Confira as duas primeiras letras.',
    ibge_uf: 'O número da cidade não combina com a sigla do estado. Confira o código.',
  },
  codigoMuitasTentativas:
    'Tudo bem, isso acontece. Se quiser, digite 4 para falar com uma pessoa. Ou digite menu para voltar.',
  naoAchei:
    'Não achei esse código na base deste teste. Ela só tem imóveis de Petrolina, em Pernambuco.\n' +
    'Confira o código. Ou digite 4 para falar com uma pessoa.',
  erroBase: 'Não consegui consultar a base agora. Tente de novo daqui a pouco.',
  pedirNotificacao:
    'Copie e cole aqui o texto da notificação que você recebeu. Também pode encaminhar a mensagem.\n' +
    'Não precisa mandar seus dados pessoais. Só o texto da pendência.',
  notificacaoAchou: (n) =>
    n === 1 ? 'Entendi. A notificação fala de um assunto.' : `Entendi. A notificação fala de ${porExtenso(n)} assuntos. Vou explicar um por vez.`,
  notificacaoMais: 'Tem mais assunto nessa notificação. Digite mais para ver o próximo.',
  notificacaoNaoAchou:
    'Não consegui reconhecer o assunto dessa notificação.\n' +
    'Tente mandar o texto completo. Ou digite 4 para falar com uma pessoa.',
  notificacaoFim:
    'Lembre: o prazo para responder está escrito na notificação. Não deixe passar.\n' +
    'Este texto é uma orientação geral. A decisão final é do órgão ambiental do estado.',
  semMais: 'Não tem mais assunto para mostrar. Digite menu para voltar.',
  naoEntendi: 'Desculpe, não entendi.',
  audio:
    'A resposta em áudio ainda não está pronta. Ela está nos planos.\n' +
    'Por enquanto, as mensagens são escritas para funcionar bem lidas em voz alta.',
  handoffFeito: (protocolo) =>
    'Pronto. Pedi ajuda para uma pessoa da equipe.\n' +
    `O número do seu pedido é ${protocolo}.\n` +
    'A pessoa vai receber um resumo do assunto, sem seus dados pessoais.',
  handoffAguardando:
    'Seu pedido já foi enviado. Uma pessoa vai responder por aqui.\nSe quiser voltar ao menu, digite menu.',
  tchau: 'Até logo! Quando precisar, é só mandar oi.',
  proximo: 'Quer outra coisa? Digite menu.',
  vizinhosSemCodigo: 'Para ver os vizinhos, primeiro mande o código do seu CAR. Digite 1.',
};
