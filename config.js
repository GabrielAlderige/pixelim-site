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
var PRODUCAO = { plataforma: '', api: '' };
var LOCAL = location.protocol === 'file:' || /^(localhost|127\.|192\.168\.)/.test(location.hostname);
window.PIXELIM = Object.assign({
  plataforma: LOCAL ? 'http://localhost:5241' : PRODUCAO.plataforma,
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


/* Modo pré-lançamento (plataforma vazia): a lista de espera vira "baixe o kit + siga no Instagram". */
(function () {
  if (window.PIXELIM.plataforma) return;
  window.PIXELIM.preLancamento = true;
  var eu = document.currentScript && document.currentScript.src;
  var KIT = eu ? new URL('kit-desplugado-gratis.pdf', eu).href : '/kit-desplugado-gratis.pdf';
  var INSTA = 'https://www.instagram.com/somospixelim/';
  function ajustar() {
    var form = document.getElementById('formBloco');
    var ok = document.getElementById('ok') || document.getElementById('okEnvio');
    var kit = document.getElementById('kitLink');
    if (!form || !ok || !kit) return;
    form.style.display = 'none';
    ok.style.display = 'block';
    kit.href = KIT; kit.setAttribute('download', 'Pixelim-Kit-Desplugado-Gratis.pdf');
    var h = ok.querySelector('h3'); if (h) h.textContent = 'O kit grátis é seu!';
    // o texto da seção promete e-mail e plataforma, que ainda não existem
    var sec = document.getElementById('espera');
    if (sec) sec.querySelectorAll('p').forEach(function (el) {
      if (ok.contains(el) || form.contains(el)) return;
      var t = el.textContent;
      var n = t.replace(/,? direto no (seu e-mail|e-mail do responsável)/, '')
               .replace(/ E, na plataforma, a aula 1 de cada módulo também é grátis\./, ' Baixe agora, sem cadastro.');
      if (n !== t) el.textContent = n;
    });
    ok.querySelectorAll('[data-se-aberto]').forEach(function (p) { p.remove(); });
    var p = document.createElement('p');
    p.style.cssText = 'margin:16px 0 0;font-size:16px;opacity:.85';
    p.innerHTML = 'As matrículas abrem em breve. Siga o <a href="' + INSTA + '" target="_blank" rel="noopener" style="font-weight:800;color:inherit">@somospixelim</a> para saber primeiro.';
    ok.appendChild(p);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ajustar); else ajustar();
})();
