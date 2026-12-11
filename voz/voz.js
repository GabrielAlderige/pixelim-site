/* Voz do Pixelim: toca o MP3 gravado da frase (gerado por ferramentas/gerar_vozes.py).
   Se a frase não foi gravada (ex.: tem o nome da criança), usa a voz mais natural do navegador.
   Uso: PixelimVoz.falar('texto') · PixelimVoz.parar() */
(function () {
  var base = (document.currentScript && document.currentScript.src || location.href).replace(/[^/]*$/, '');
  var manifesto = null, audio = null, vozNavegador = null;
  var pronto = fetch(base + 'manifesto.json', { cache: 'no-cache' })
    .then(function (r) { return r.ok ? r.json() : {}; })
    .then(function (m) { manifesto = m; })
    .catch(function () { manifesto = {}; });

  function chave(t) { return String(t || '').replace(/\s+/g, ' ').trim(); }

  // prefere vozes neurais/naturais em pt-BR (Edge: "Online (Natural)"; Chrome: "Google")
  function escolherVoz() {
    if (!('speechSynthesis' in window)) return null;
    var vs = speechSynthesis.getVoices().filter(function (v) { return /^pt(-|_)?BR/i.test(v.lang) || /portugu/i.test(v.name); });
    if (!vs.length) vs = speechSynthesis.getVoices().filter(function (v) { return /^pt/i.test(v.lang); });
    var nota = function (v) {
      var n = v.name;
      return (/natural|neural|online/i.test(n) ? 10 : 0) + (/thalita|francisca/i.test(n) ? 5 : 0) + (/google/i.test(n) ? 4 : 0) + (/BR/i.test(v.lang) ? 2 : 0);
    };
    vs.sort(function (a, b) { return nota(b) - nota(a); });
    return vs[0] || null;
  }
  if ('speechSynthesis' in window) {
    vozNavegador = escolherVoz();
    speechSynthesis.onvoiceschanged = function () { vozNavegador = escolherVoz(); };
  }

  // cada fala ganha um número; só a mais recente pode tocar (evita duas vozes ao mesmo tempo
  // quando duas falas são pedidas antes de o manifesto carregar ou em sequência rápida)
  var vez = 0, ultimaFala = '', ultimaHora = 0;
  function parar() {
    vez++; ultimaFala = ''; // depois de parar, a mesma frase pode tocar de novo
    if (audio) { audio.pause(); audio.removeAttribute('src'); audio = null; }
    if ('speechSynthesis' in window) speechSynthesis.cancel();
  }

  function falarNavegador(texto) {
    if (!('speechSynthesis' in window)) return;
    var u = new SpeechSynthesisUtterance(texto.replace(/[\u{1F000}-\u{1FAFF}☀-➿️]/gu, ''));
    u.lang = 'pt-BR'; u.rate = 1.02; u.pitch = 1.1;
    if (vozNavegador) u.voice = vozNavegador;
    speechSynthesis.speak(u);
  }

  function falar(texto) {
    var k = chave(texto);
    if (!k) return;
    var agora = Date.now();
    if (k === ultimaFala && agora - ultimaHora < 1500) return; // mesma frase pedida duas vezes seguidas
    parar();
    ultimaFala = k; ultimaHora = agora;
    if (canal) canal.postMessage('parar'); // cala a voz de outras janelas (ex.: jogo no iframe da aula)
    var minha = vez;
    var tocar = function () {
      if (minha !== vez) return; // outra fala começou depois desta
      var arq = manifesto && manifesto[k];
      if (!arq) return falarNavegador(k);
      var a = new Audio(base + arq);
      audio = a;
      a.play().catch(function () { if (minha === vez) falarNavegador(k); });
    };
    if (manifesto) tocar(); else pronto.then(tocar);
  }
  // uma voz por vez entre a página da aula e os jogos/simulador embutidos (mesma origem)
  var canal = null;
  try { canal = new BroadcastChannel('pixelim-voz'); canal.onmessage = function (e) { if (e.data === 'parar') parar(); }; } catch (e) { canal = null; }
  // ao sair da página (ou trocar de aula num app de página única), nada continua falando
  window.addEventListener('pagehide', parar);

  window.PixelimVoz = { falar: falar, parar: parar, pronto: pronto };
})();
