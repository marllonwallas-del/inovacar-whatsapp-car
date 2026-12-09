// Simulador web: conversa com POST /api/chat. Funciona só com teclado.
(() => {
  const conversa = document.getElementById('conversa');
  const form = document.getElementById('formulario');
  const campo = document.getElementById('mensagem');
  const areaTecnico = document.getElementById('area-tecnico');
  const resumo = document.getElementById('resumo-tecnico');
  let sessionId = null;
  let ocupado = false;

  function adicionar(texto, quem) {
    const li = document.createElement('li');
    li.className = quem;
    const rotulo = document.createElement('span');
    rotulo.className = 'quem';
    rotulo.textContent = quem === 'bot' ? 'Assistente:' : 'Você:';
    li.append(rotulo, document.createTextNode(texto));
    conversa.append(li);
    li.scrollIntoView({ block: 'nearest' });
  }

  async function mandar(texto) {
    if (ocupado || !texto.trim()) return;
    ocupado = true;
    adicionar(texto, 'voce');
    try {
      const r = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ sessionId, text: texto }),
      });
      const dados = await r.json();
      if (!r.ok) throw new Error(dados.erro || 'erro');
      sessionId = dados.sessionId;
      for (const m of dados.replies) adicionar(m, 'bot');
      if (dados.handoff) {
        resumo.textContent = dados.handoff.texto;
        areaTecnico.hidden = false;
      }
    } catch {
      adicionar('Não consegui falar com o servidor. Tente de novo.', 'bot');
    } finally {
      ocupado = false;
    }
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const t = campo.value;
    campo.value = '';
    mandar(t);
    campo.focus();
  });
  // Enter envia; Shift+Enter quebra a linha.
  campo.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      form.requestSubmit();
    }
  });
  document.querySelectorAll('[data-texto]').forEach((b) =>
    b.addEventListener('click', () => mandar(b.dataset.texto)),
  );
  mandar('oi');
})();
