// Simulador web: conversa com POST /api/chat. Funciona só com teclado.
(() => {
  const conversa = document.getElementById('conversa');
  const form = document.getElementById('formulario');
  const campo = document.getElementById('mensagem');
  const erro = document.getElementById('erro');
  const estado = document.getElementById('estado');
  const areaTecnico = document.getElementById('area-tecnico');
  const resumo = document.getElementById('resumo-tecnico');
  const contraste = document.getElementById('alto-contraste');
  let sessionId = null;
  let ocupado = false;

  // Alto contraste (eMAG, cap. 4): botão com aria-pressed; a escolha fica guardada só neste navegador.
  function aplicarContraste(ligado) {
    document.documentElement.classList.toggle('alto-contraste', ligado);
    contraste.setAttribute('aria-pressed', String(ligado));
  }
  try { aplicarContraste(localStorage.getItem('alto-contraste') === '1'); } catch { /* sem armazenamento */ }
  contraste.addEventListener('click', () => {
    const ligado = contraste.getAttribute('aria-pressed') !== 'true';
    aplicarContraste(ligado);
    try { localStorage.setItem('alto-contraste', ligado ? '1' : '0'); } catch { /* sem armazenamento */ }
  });

  // Rola a janela até a mensagem nova sem usar scrollIntoView: no Chromium, scrollIntoView muda o ponto
  // de partida do Tab e fazia o primeiro Tab pular a barra de acessibilidade.
  function mostrar(li) {
    const r = li.getBoundingClientRect();
    if (r.bottom > window.innerHeight) window.scrollBy(0, r.bottom - window.innerHeight + 16);
  }

  function adicionar(texto, quem) {
    const li = document.createElement('li');
    li.className = quem;
    const rotulo = document.createElement('span');
    rotulo.className = 'quem';
    rotulo.textContent = quem === 'bot' ? 'Assistente:' : 'Você:';
    li.append(rotulo, document.createTextNode(texto));
    conversa.append(li);
    return li;
  }

  function avisarErro(msg) {
    erro.textContent = msg;
    campo.setAttribute('aria-invalid', msg ? 'true' : 'false');
  }

  async function mandar(texto) {
    if (ocupado || !texto.trim()) return false;
    ocupado = true;
    estado.textContent = 'Enviando...';
    mostrar(adicionar(texto, 'voce'));
    try {
      const r = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ sessionId, text: texto }),
      });
      const dados = await r.json();
      if (!r.ok) throw new Error(dados.erro || 'erro');
      sessionId = dados.sessionId;
      let primeira = null;
      for (const m of dados.replies) {
        const li = adicionar(m, 'bot');
        primeira ??= li;
      }
      if (primeira) mostrar(primeira);
      if (dados.handoff) {
        resumo.textContent = dados.handoff.texto;
        areaTecnico.hidden = false;
      }
    } catch {
      mostrar(adicionar('Não consegui falar com o servidor. Tente de novo.', 'bot'));
    } finally {
      ocupado = false;
      estado.textContent = '';
    }
    return true;
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const t = campo.value;
    // Erro de entrada identificado em texto e ligado ao campo (WCAG 3.3.1; eMAG 6.6).
    if (!t.trim()) {
      avisarErro('Escreva uma mensagem antes de enviar.');
      campo.focus();
      return;
    }
    if (ocupado) {
      avisarErro('Espere a resposta da mensagem anterior. O seu texto continua no campo.');
      return;
    }
    avisarErro('');
    campo.value = '';
    mandar(t);
    campo.focus();
  });
  campo.addEventListener('input', () => { if (erro.textContent && campo.value.trim()) avisarErro(''); });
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
