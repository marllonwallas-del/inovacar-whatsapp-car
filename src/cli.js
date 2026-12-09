// Simulador no terminal: npm run chat
import readline from 'node:readline/promises';
import { stdin, stdout } from 'node:process';
import { montarAssistente } from './app.js';

const assistente = montarAssistente();
const rl = readline.createInterface({ input: stdin, output: stdout });
console.log('Assistente CAR no terminal. Digite oi para começar. Ctrl+D para sair.\n');

rl.on('close', () => process.exit(0));
for await (const linha of rl) {
  const r = await assistente.responder({ canal: 'cli', remetente: 'terminal', texto: linha });
  for (const msg of r.respostas) console.log(`\nAssistente:\n${msg}`);
  if (r.handoff) console.log(`\n[Resumo para o técnico]\n${r.handoff.texto}`);
  stdout.write('\nVocê: ');
}
