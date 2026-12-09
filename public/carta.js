// Carta de vizinhança: lê ?codigo=, busca GET /api/vizinhos e monta a página para imprimir.
(() => {
  const campo = document.getElementById('codigo');
  const erro = document.getElementById('erro-codigo');
  const carta = document.getElementById('carta');
  const tabela = document.getElementById('carta-tabela');
  const linhas = document.getElementById('carta-linhas');
  const num = (n, casas) => n.toLocaleString('pt-BR', { maximumFractionDigits: casas });

  function falhar(msg) {
    erro.textContent = msg;
    campo.setAttribute('aria-invalid', 'true');
    campo.focus();
  }

  function celula(tr, texto) {
    const td = document.createElement('td');
    td.textContent = texto;
    tr.append(td);
  }

  async function montar(codigo) {
    let dados;
    try {
      const r = await fetch('/api/vizinhos?codigo=' + encodeURIComponent(codigo));
      dados = await r.json();
      if (!r.ok) return falhar('Esse código não parece certo. Ele tem três partes separadas por traço: a sigla do estado, sete números e um grupo de 32 letras e números.');
    } catch {
      return falhar('Não consegui falar com o servidor. Tente de novo.');
    }
    erro.textContent = '';
    campo.removeAttribute('aria-invalid');
    document.getElementById('carta-codigo').textContent = dados.codigo;
    const n = dados.vizinhos.length;
    document.getElementById('carta-resumo').textContent = n
      ? `Na base pública, o desenho deste imóvel tem trecho em comum com ${n} ${n === 1 ? 'imóvel vizinho' : 'imóveis vizinhos'}.`
      : 'Na base pública deste teste, o desenho deste imóvel não tem trecho em comum com outro imóvel acima do limite usado.';
    linhas.replaceChildren();
    for (const v of dados.vizinhos) {
      const tr = document.createElement('tr');
      celula(tr, v.codigo);
      celula(tr, num(v.areaComumHa, 2));
      celula(tr, `${num(v.fracDoMenor * 100, 1)}%`);
      celula(tr, v.classe === 'quase_duplicado' ? 'Desenhos quase iguais: pode ser o mesmo imóvel cadastrado duas vezes.' : '');
      linhas.append(tr);
    }
    tabela.hidden = n === 0;
    const p = dados.fonte?.parametros;
    document.getElementById('carta-fonte').textContent =
      `Fonte: ${dados.fonte?.base ?? 'base pública do SICAR'}. Conta feita em projeção de área igual. ` +
      (p ? `Só entram trechos com pelo menos ${num(p.min_ha, 2)} hectare e ${num(p.min_frac_do_menor * 100, 1)}% do imóvel menor. ` : '') +
      `Não há tolerância federal publicada para sobreposição entre imóveis; o órgão do seu estado pode usar outro limite. ` +
      `Carta montada em ${new Date().toLocaleDateString('pt-BR')}.`;
    carta.hidden = false;
    document.getElementById('titulo-carta').setAttribute('tabindex', '-1');
    document.getElementById('titulo-carta').focus();
  }

  document.getElementById('imprimir').addEventListener('click', () => window.print());
  const codigo = new URLSearchParams(location.search).get('codigo');
  if (codigo) {
    campo.value = codigo;
    montar(codigo.trim());
  }
})();
