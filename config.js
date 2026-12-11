/*
 * Endereços da plataforma usados por TODAS as landings (site/**). Ao publicar, troque só aqui (veja plataforma/DEPLOY.md).
 *   plataforma: o app (cadastro, área do aluno, loja). Ex.: https://app.pixelim.com.br
 *   api:        a API (lista de espera, kit grátis, ofertas). Em produção é o mesmo domínio do app.
 *   fornecedor: quem vende o curso (Decreto 7.962/2013: nome, CPF ou CNPJ, endereço físico e e-mail no site).
 *               Use os MESMOS dados de FORNECEDOR_* do .env da plataforma. Ficam públicos no rodapé das landings.
 *               documento já formatado: 000.000.000-00 (CPF, pessoa física) ou 00.000.000/0001-00 (CNPJ).
 *               Vazio = o rodapé não mostra nada.
 */
// No seu PC (localhost ou arquivo) usa a plataforma local; publicado, usa PRODUCAO.
// PRODUCAO vazio = MODO PRÉ-LANÇAMENTO: sem plataforma no ar, os botões levam à lista de espera,
// o kit grátis baixa direto daqui e nada é enviado para servidor nenhum. Quando app.pixelim.com.br
// estiver no ar, preencha os dois endereços abaixo e publique de novo.
// formulario: URL /exec do Apps Script da planilha (ferramentas/lista-espera-planilha.gs). Vazio = sem formulário,
// o kit baixa direto. Preenchido = a lista de espera grava nome, e-mail e idade na planilha e então libera o kit.
var PRODUCAO = { plataforma: '', api: '', formulario: 'https://script.google.com/macros/s/AKfycbxTxOZK34y-UGK-cfontwBHTFpUz8_iTERUMR5p2CQCjPQ5dI5mXW8F8-3W4dyXTKBk8w/exec' };
var LOCAL = location.protocol === 'file:' || /^(localhost|127\.|192\.168\.)/.test(location.hostname);
window.PIXELIM = Object.assign({
  plataforma: LOCAL ? 'http://localhost:5241' : PRODUCAO.plataforma,
  formulario: PRODUCAO.formulario,
  api: LOCAL ? 'http://localhost:5240' : PRODUCAO.api,
  fornecedor: { nome: '', documento: '', endereco: '', email: '' },
}, window.PIXELIM || {});

/* Rodapé de identificação: preenche os <p data-fornecedor> das landings. Não precisa mexer aqui. */
(function () {
  function mostrar() {
    var f = window.PIXELIM.fornecedor || {};
    var t = function (v) { return String(v || '').trim(); };
    var nome = t(f.nome), doc = t(f.documento), end = t(f.endereco), email = t(f.email);
    if (!nome || !doc) return; // sem nome e documento, nada aparece
    var dig = doc.replace(/\D/g, '').length;
    var rotulo = dig === 14 ? 'CNPJ' : dig === 11 ? 'CPF' : 'CPF/CNPJ';
    var els = document.querySelectorAll('[data-fornecedor]');
    for (var i = 0; i < els.length; i++) {
      var p = els[i];
      p.textContent = ['Pixelim', nome, rotulo + ' ' + doc, end].filter(Boolean).join(' · ');
      if (email) {
        var a = document.createElement('a');
        a.href = 'mailto:' + email; a.textContent = email; a.style.color = 'inherit';
        p.appendChild(document.createTextNode(' · ')); p.appendChild(a);
      }
      p.hidden = false;
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mostrar); else mostrar();
})();


/* Modo pré-lançamento (plataforma vazia): a lista de espera vai para a planilha (se houver) e libera o kit. */
(function () {
  if (window.PIXELIM.plataforma) return;
  window.PIXELIM.preLancamento = true;
  var FORM = String(window.PIXELIM.formulario || '').trim();
  var eu = document.currentScript && document.currentScript.src;
  var KIT = eu ? new URL('kit-desplugado-gratis.pdf', eu).href : '/kit-desplugado-gratis.pdf';
  var INSTA = 'https://www.instagram.com/somospixelim/';

  function partes() {
    return {
      form: document.getElementById('formBloco'), f: document.getElementById('formEspera'),
      ok: document.getElementById('ok') || document.getElementById('okEnvio'), kit: document.getElementById('kitLink'),
    };
  }
  function mostrarKit(naLista) {
    var x = partes();
    x.form.style.display = 'none';
    x.ok.style.display = 'block';
    var h = x.ok.querySelector('h3'); if (h) h.textContent = naLista ? 'Pronto, você está na lista!' : 'O kit grátis é seu!';
    window.dispatchEvent(new Event('pixelim-festa'));
  }
  function ajustar() {
    var x = partes();
    if (!x.form || !x.ok || !x.kit) return;
    x.kit.href = KIT; x.kit.setAttribute('download', 'Pixelim-Kit-Desplugado-Gratis.pdf');
    // o texto da seção promete e-mail e plataforma, que ainda não existem
    var sec = document.getElementById('espera');
    if (sec) sec.querySelectorAll('p').forEach(function (el) {
      if (x.ok.contains(el) || x.form.contains(el)) return;
      var t = el.textContent;
      var n = t.replace(/,? direto no (seu e-mail|e-mail do responsável)/, '')
               .replace(/ E, na plataforma, a aula 1 de cada módulo também é grátis\./, FORM ? ' Deixe seu contato e baixe na hora.' : ' Baixe agora, sem cadastro.');
      if (n !== t) el.textContent = n;
    });
    x.ok.querySelectorAll('[data-se-aberto]').forEach(function (p) { p.remove(); });
    var p = document.createElement('p');
    p.style.cssText = 'margin:16px 0 0;font-size:16px;opacity:.85';
    p.innerHTML = (FORM ? 'Avisamos por e-mail quando as matrículas abrirem. ' : 'As matrículas abrem em breve. ') +
      'Siga o <a href="' + INSTA + '" target="_blank" rel="noopener" style="font-weight:800;color:inherit">@somospixelim</a>' + (FORM ? ' para não perder nada.' : ' para saber primeiro.');
    x.ok.appendChild(p);

    if (!FORM || !x.f) { mostrarKit(false); return; }
    x.f.querySelectorAll('button').forEach(function (b) { if (/Receber/.test(b.textContent)) b.textContent = 'Entrar na lista e baixar o kit'; });
    // armadilha para robôs: campo invisível que gente de verdade não preenche
    var isca = document.createElement('input');
    isca.name = 'site'; isca.tabIndex = -1; isca.autocomplete = 'off'; isca.setAttribute('aria-hidden', 'true');
    isca.style.cssText = 'position:absolute;left:-9999px;width:1px;height:1px;opacity:0';
    x.f.appendChild(isca);
    // captura antes do envio da própria página (que iria para a API da plataforma)
    // no document, na fase de captura: roda antes de qualquer ouvinte do próprio formulário, em todo navegador
    document.addEventListener('submit', function (e) {
      if (e.target !== x.f) return;
      e.preventDefault(); e.stopImmediatePropagation();
      var btn = x.f.querySelector('button[type=submit],button'), txt = btn && btn.textContent;
      if (btn) { btn.disabled = true; btn.textContent = 'Enviando…'; }
      var d = Object.fromEntries(new FormData(x.f));
      d.origem = (document.body && document.body.getAttribute('data-origem')) || location.pathname;
      try { Object.assign(d, JSON.parse(sessionStorage.getItem('px-utm') || '{}')); } catch (er) { /* sem storage */ }
      // text/plain: o Apps Script aceita sem pré-checagem de CORS
      fetch(FORM, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(d) })
        .then(function (r) { return r.json(); })
        .then(function (r) {
          if (r && r.ok === false && r.erro === 'email') throw new Error('email');
          mostrarKit(true);
        })
        .catch(function (er) {
          if (er && er.message === 'email') {
            if (btn) { btn.disabled = false; btn.textContent = txt; }
            alert('Confira o e-mail digitado.');
            return;
          }
          mostrarKit(true); // a planilha não respondeu: não segura o kit de quem já preencheu
        });
    }, true);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ajustar); else ajustar();
})();
