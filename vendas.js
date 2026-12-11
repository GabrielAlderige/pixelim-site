/*
 * Vendas nas landings: links do funil, preços e "vendas abertas" vindos da plataforma.
 * Depende de config.js (window.PIXELIM). Funciona sem a API: o HTML já vem com os preços de reserva e o estado
 * "vendas abertas"; quando GET /api/publico/ofertas responde, os números e o estado são atualizados.
 *
 * Marcações:
 *   <body data-trilha="maker" data-origem="landing-maker">   trilha e origem padrão da página
 *   <a data-funil>                                           → {plataforma}/cadastro?trilha=&origem=&utm_*
 *   <a data-funil="inventor" data-origem="portal-trilhas">    trilha/origem específicas
 *   <span data-oferta="precoTrilha">R$ 397</span>            precoTrilha precoModulo somaModulos economia modulos aulas
 *        [data-oferta-trilha="dev"]                          aulasComVideo aulasSemVideo aulasGratis projetos garantiaDias
 *                                                            mesesAcesso maxParcelas
 *   [data-video-pct]                                         recebe --pct (0–100) com a fração de aulas com vídeo
 *   <div data-video-px data-total="40" data-on="1">          um <i> por aula (class="on" = tem vídeo)
 *   [data-se-economia]                                       some se a trilha não sair mais barata que os módulos
 *   <a data-plat="/reembolso">                               link para uma página da plataforma
 *   [data-se-aberto] / [data-se-fechado]                     o CSS da página esconde um ou outro conforme
 *                                                            <html data-vendas="fechadas">; no portal, cada
 *                                                            [data-vendas-trilha="id"] recebe data-vendas="fechadas"
 */
(function () {
  var C = window.PIXELIM || {};
  var PRE = !C.plataforma; // modo pré-lançamento (config.js): sem plataforma no ar
  var PLAT = String(C.plataforma || '').replace(/\/$/, '');
  var API = String(C.api || '').replace(/\/$/, '');
  var LANDING = { explorador: '3d', inventor: 'inventor', maker: 'maker', dev: 'dev' };
  var UTM = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'];
  var corpo = document.body || document.documentElement;
  var PAGINA = { trilha: corpo.getAttribute('data-trilha') || 'explorador', origem: corpo.getAttribute('data-origem') || 'site' };

  // utm_* da URL de chegada; ficam na sessão para valer também depois de navegar entre as landings
  function utms() {
    var q = new URLSearchParams(location.search), s = {}, novo = false;
    try { s = JSON.parse(sessionStorage.getItem('px-utm') || '{}') || {}; } catch (e) { s = {}; }
    UTM.forEach(function (k) { var v = q.get(k); if (v) { if (!novo) { s = {}; novo = true; } s[k] = v.slice(0, 80); } });
    if (novo) try { sessionStorage.setItem('px-utm', JSON.stringify(s)); } catch (e) { /* sem storage */ }
    return s;
  }
  function funil(trilha, origem) {
    var p = new URLSearchParams({ trilha: trilha || PAGINA.trilha, origem: origem || PAGINA.origem });
    var u = utms(); Object.keys(u).forEach(function (k) { p.set(k, u[k]); });
    if (PRE) { // sem plataforma: leva ao kit grátis da própria página (ou da landing da trilha)
      var t = trilha || PAGINA.trilha;
      if (document.getElementById('espera') && (!trilha || trilha === PAGINA.trilha)) return '#espera';
      return '../' + (LANDING[t] || '3d') + '/index.html#espera';
    }
    return PLAT + '/cadastro?' + p.toString();
  }
  function ligar(raiz) {
    (raiz || document).querySelectorAll('[data-funil]').forEach(function (a) {
      a.href = funil(a.getAttribute('data-funil'), a.getAttribute('data-origem'));
      if (PRE && a.children.length === 0) a.textContent = a.textContent // sem plataforma, o que existe é o kit
        .replace('Começar pela aula 1 grátis', 'Começar pelo kit grátis').replace('aula 1 grátis', 'kit grátis')
        .replace('Abra a aula 1 grátis na plataforma', 'Baixe o kit grátis');
    });
    // links para páginas da plataforma (ex.: data-plat="/reembolso")
    (raiz || document).querySelectorAll('[data-plat]').forEach(function (a) {
      if (PRE) { a.hidden = true; var pai = a.parentElement; if (pai && pai.tagName === 'LI') pai.hidden = true; return; }
      a.href = PLAT + a.getAttribute('data-plat');
    });
  }

  function reais(c) {
    var v = c / 100, inteiro = Math.round(v) === v;
    return v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: inteiro ? 0 : 2, maximumFractionDigits: 2 });
  }
  function valores(o, t) {
    return {
      precoTrilha: reais(t.precoTrilhaCentavos), precoModulo: reais(t.precoModuloCentavos), somaModulos: reais(t.somaModulosCentavos),
      economia: reais(t.economiaCentavos), modulos: t.modulos, aulas: t.aulas, aulasComVideo: t.aulasComVideo,
      aulasSemVideo: Math.max(0, t.aulas - t.aulasComVideo), aulasGratis: t.aulasGratis, projetos: t.projetos,
      garantiaDias: o.garantiaDias, mesesAcesso: o.mesesAcesso, maxParcelas: o.maxParcelas,
    };
  }
  function aplicar(o) {
    var porId = {};
    (o.trilhas || []).forEach(function (t) { porId[t.id] = t; });
    document.querySelectorAll('[data-oferta]').forEach(function (el) {
      var t = porId[el.getAttribute('data-oferta-trilha') || PAGINA.trilha]; if (!t) return;
      var v = valores(o, t)[el.getAttribute('data-oferta')];
      if (v !== undefined && v !== null) el.textContent = String(v);
    });
    document.querySelectorAll('[data-video-pct]').forEach(function (el) {
      var t = porId[el.getAttribute('data-oferta-trilha') || PAGINA.trilha]; if (!t || !t.aulas) return;
      el.style.setProperty('--pct', String(Math.round((t.aulasComVideo / t.aulas) * 100)));
    });
    // economia zero (preço da trilha >= soma dos módulos): some o selo de economia
    document.querySelectorAll('[data-se-economia]').forEach(function (el) {
      var t = porId[el.getAttribute('data-oferta-trilha') || PAGINA.trilha]; if (t) el.hidden = !(t.economiaCentavos > 0);
    });
    var pag = porId[PAGINA.trilha];
    if (pag) document.documentElement.setAttribute('data-vendas', pag.vendasAbertas ? 'abertas' : 'fechadas');
    document.querySelectorAll('[data-vendas-trilha]').forEach(function (el) {
      var t = porId[el.getAttribute('data-vendas-trilha')]; if (t) el.setAttribute('data-vendas', t.vendasAbertas ? 'abertas' : 'fechadas');
    });
    window.dispatchEvent(new CustomEvent('pixelim-ofertas', { detail: o }));
  }

  var pronto = (function () {
    var ctl = 'AbortController' in window ? new AbortController() : null;
    var t = setTimeout(function () { if (ctl) ctl.abort(); }, 5000);
    if (PRE) { clearTimeout(t); return Promise.resolve(null); }
    return fetch(API + '/api/publico/ofertas', { headers: { Accept: 'application/json' }, signal: ctl ? ctl.signal : undefined, credentials: 'omit' })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (o) { aplicar(o); return o; })
      .catch(function () { return null; }) // API fora do ar: fica o HTML (vendas abertas com os preços de reserva)
      .finally(function () { clearTimeout(t); });
  })();

  // gradezinha de aulas com vídeo: [data-video-px data-total="40" data-on="1"] → um quadradinho por aula
  function pintarVideo(porId) {
    document.querySelectorAll('[data-video-px]').forEach(function (el) {
      var t = porId && porId[el.getAttribute('data-oferta-trilha') || PAGINA.trilha];
      var total = t ? t.aulas : +el.getAttribute('data-total') || 0, on = t ? t.aulasComVideo : +el.getAttribute('data-on') || 0;
      var h = ''; for (var i = 0; i < total; i++) h += i < on ? '<i class="on"></i>' : '<i></i>';
      el.innerHTML = h; el.setAttribute('aria-label', on + ' de ' + total + ' aulas com vídeo');
    });
  }
  pintarVideo(null);
  window.addEventListener('pixelim-ofertas', function (e) {
    var porId = {}; (e.detail.trilhas || []).forEach(function (t) { porId[t.id] = t; }); pintarVideo(porId);
  });

  // o script fica no fim do <body>: liga os links já (antes dos scripts de rolagem suave capturarem os href="#...")
  ligar();
  document.addEventListener('DOMContentLoaded', function () { ligar(); });

  window.PIXELIM = Object.assign(window.PIXELIM || {}, { funil: funil, ligarFunil: ligar, ofertas: pronto, reais: reais, pagina: PAGINA });
})();
