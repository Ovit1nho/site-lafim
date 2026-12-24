// LAFIM — interações do site

// PWA — registra o service worker (instalação + offline)
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/site-lafim/sw.js").catch(() => {
      // sem service worker, o site continua funcionando normal
    });
  });
}

document.addEventListener("DOMContentLoaded", () => {
  // Menu mobile — abre/fecha com o menu deslizando (a animação está no
  // CSS, na transição de .nav-links); o ícone vira × quando aberto.
  const toggle = document.querySelector(".menu-toggle");
  const nav = document.querySelector(".nav-links");
  if (toggle && nav) {
    const setMenu = (open) => {
      nav.classList.toggle("open", open);
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      toggle.setAttribute("aria-label", open ? "Fechar menu" : "Abrir menu");
      toggle.textContent = open ? "✕" : "☰";
    };
    toggle.addEventListener("click", () => {
      setMenu(!nav.classList.contains("open"));
    });
    nav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => setMenu(false));
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") setMenu(false);
    });
    document.addEventListener("click", (event) => {
      if (
        nav.classList.contains("open") &&
        !event.target.closest(".site-header")
      ) {
        setMenu(false);
      }
    });
  }

  // Marca o link da página atual no menu
  const current = window.location.pathname.split("/").pop() || "index.html";
  document.querySelectorAll(".nav-links a").forEach((link) => {
    const href = link.getAttribute("href");
    if (href === current || (current === "" && href === "index.html")) {
      link.classList.add("active");
    }
  });

  // Ano do rodapé
  document.querySelectorAll("[data-year]").forEach((el) => {
    el.textContent = new Date().getFullYear();
  });
});

  // Contagem regressiva — L'Étape Cunha (alvo igual ao do site atual)
  const cd = document.getElementById("countdown");
  if (cd) {
    const target = new Date("2027-04-04T06:00:00-03:00").getTime();
    const pad = (n) => String(n).padStart(2, "0");
    const reduceMotionCd = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // (5) Pacote 23: quando o dígito muda, ele desliza para o novo valor
    const setDigit = (id, value) => {
      const el = document.getElementById(id);
      if (el.textContent !== String(value)) {
        el.textContent = value;
        if (!reduceMotionCd && el.animate) {
          el.animate(
            [{ transform: "translateY(-8px)", opacity: 0 }, { transform: "translateY(0)", opacity: 1 }],
            { duration: 250, easing: "ease-out" }
          );
        }
      }
    };
    const tick = () => {
      let diff = target - Date.now();
      if (diff < 0) diff = 0;
      const days = Math.floor(diff / 86400000);
      const hours = Math.floor(diff / 3600000) % 24;
      const mins = Math.floor(diff / 60000) % 60;
      const secs = Math.floor(diff / 1000) % 60;
      setDigit("cd-days", days);
      setDigit("cd-hours", pad(hours));
      setDigit("cd-mins", pad(mins));
      setDigit("cd-secs", pad(secs));
    };
    tick();
    setInterval(tick, 1000);
  }

  // FAQ — abre uma pergunta por vez
  document.querySelectorAll(".faq-item").forEach((item) => {
    const btn = item.querySelector(".faq-q");
    const answer = item.querySelector(".faq-a");
    btn.addEventListener("click", () => {
      const wasOpen = item.classList.contains("open");
      document.querySelectorAll(".faq-item.open").forEach((other) => {
        other.classList.remove("open");
        other.querySelector(".faq-a").style.maxHeight = null;
      });
      if (!wasOpen) {
        item.classList.add("open");
        answer.style.maxHeight = answer.scrollHeight + "px";
      }
    });
  });

  // Galerias de fotos dos eventos — miniatura troca a foto principal
  document.querySelectorAll(".event-gallery").forEach((gal) => {
    const main = gal.querySelector(".event-main");
    gal.querySelectorAll(".event-thumbs button").forEach((btn) => {
      btn.addEventListener("click", () => {
        main.src = btn.querySelector("img").src;
        gal.querySelectorAll(".event-thumbs button").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
      });
    });
  });

  // Fade-in ao rolar + contagem animada dos números
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!reduceMotion && "IntersectionObserver" in window) {
    const fadeEls = document.querySelectorAll("main section");
    fadeEls.forEach((el) => el.classList.add("fade-in"));
    const fadeObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          fadeObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1 });
    fadeEls.forEach((el) => fadeObserver.observe(el));

    // (3) Pacote 23: entrada em cascata dos cartões — cada cartão surge
    // com um pequeno atraso a mais que o anterior da mesma grade.
    const staggerCards = document.querySelectorAll(".cards-3 .card, .events-grid .event-card, .ig-grid .ig-card");
    staggerCards.forEach((el) => el.classList.add("stagger"));
    const staggerObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const el = entry.target;
          const idx = Math.min(Array.from(el.parentElement.children).indexOf(el), 7);
          el.style.transitionDelay = idx * 90 + "ms";
          el.classList.add("visible");
          staggerObserver.unobserve(el);
          // Limpa o atraso depois da entrada, para não atrasar o hover
          setTimeout(() => { el.style.transitionDelay = ""; }, 700 + idx * 90);
        }
      });
    }, { threshold: 0.15 });
    staggerCards.forEach((el) => staggerObserver.observe(el));

    // Números do "LAFIM em números" contam de 0 até o valor real
    const counters = document.querySelectorAll(".stat-item strong[data-count]");
    const animateCount = (el) => {
      const target = parseInt(el.dataset.count, 10);
      const prefix = el.dataset.prefix || "";
      el.textContent = prefix + "0";
      const duration = 1200;
      const start = performance.now();
      const step = (now) => {
        const p = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - p, 3);
        el.textContent = prefix + Math.round(target * eased);
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };
    const countObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          animateCount(entry.target);
          countObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.4 });
    counters.forEach((el) => {
      countObserver.observe(el);
    });
  }

  // Parallax do banner — a imagem desliza mais devagar que a página,
  // como no banner do site antigo. A imagem tem 160% da altura do
  // banner e começa deslocada 25% para cima: nessa posição o brasão +
  // "LAFIM" (que ficam no meio da arte) caem exatamente no centro do
  // banner. Ao rolar, a imagem desce até alinhar no topo enquanto o
  // banner sai da tela — ela desliza a 0,75× da rolagem, sem nunca
  // mostrar fundo vazio. O CSS já deixa a imagem nessa posição de
  // descanso, então sem JS ela continua centralizada. Respeita quem
  // desliga animações no sistema (prefers-reduced-motion).
  const banner = document.querySelector(".hero-banner");
  const bannerImg = banner ? banner.querySelector("img") : null;
  if (!reduceMotion && banner && bannerImg) {
    let ticking = false;
    const updateParallax = () => {
      ticking = false;
      const h = banner.offsetHeight;
      const progress = Math.min(Math.max(window.scrollY / h, 0), 1);
      const shift = -0.25 * h + 0.25 * h * progress;
      bannerImg.style.transform = "translateY(" + shift.toFixed(1) + "px)";
    };
    const requestParallax = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(updateParallax);
      }
    };
    updateParallax();
    window.addEventListener("scroll", requestParallax, { passive: true });
    window.addEventListener("resize", requestParallax);
  }

// ---------- Seção interativa: quiz de áreas, flashcards e verdadeiro ou mito ----------
(function () {
  // ----- Quiz: qual área da fisio combina com você? -----
  var quizBox = document.getElementById("quiz-areas");
  if (quizBox) {
    var AREAS = {
      esp: {
        name: "Fisioterapia Esportiva",
        desc: "Você gosta de movimento, adrenalina e resultado medido em performance. A esportiva trabalha com prevenção, reabilitação de lesões e retorno ao esporte — do amador ao profissional."
      },
      ort: {
        name: "Fisioterapia Ortopédica",
        desc: "Você é da avaliação detalhista e do raciocínio clínico: dor, postura e movimento. A ortopédica trata lesões musculoesqueléticas com terapia manual, cinesioterapia e exercício terapêutico."
      },
      neuro: {
        name: "Fisioterapia Neurofuncional",
        desc: "Você tem paciência para evoluções celebradas a cada pequeno ganho. A neurofuncional reabilita quem teve AVC, lesão medular ou doenças neurológicas, trabalhando neuroplasticidade e controle motor."
      },
      resp: {
        name: "Fisioterapia Respiratória",
        desc: "Você gosta de decisões rápidas e de ver o efeito do seu trabalho na hora. A respiratória atua em UTI, enfermaria e ambulatório — da ventilação mecânica à reabilitação pulmonar."
      }
    };
    var QUIZ_QS = [
      { q: "Seu lugar ideal de trabalho é...", opts: [
        ["À beira do campo ou da quadra, no meio do jogo.", "esp"],
        ["No consultório, avaliando e tratando um paciente por vez.", "ort"],
        ["No centro de reabilitação, com quem está reaprendendo a se mover.", "neuro"],
        ["Na UTI ou na enfermaria, cuidando da respiração de quem precisa.", "resp"]
      ]},
      { q: "O que mais te atrai na fisioterapia?", opts: [
        ["Performance e retorno ao esporte.", "esp"],
        ["Dor, postura e movimento.", "ort"],
        ["Reaprender a andar, falar e se mover.", "neuro"],
        ["Respiração e oxigenação.", "resp"]
      ]},
      { q: "Um caso que te deixaria animado:", opts: [
        ["Reabilitar um atacante com lesão de LCA.", "esp"],
        ["Tratar uma lombalgia crônica.", "ort"],
        ["Reabilitar um paciente pós-AVC.", "neuro"],
        ["Desmamar um paciente da ventilação mecânica.", "resp"]
      ]},
      { q: "Seu ritmo ideal de trabalho:", opts: [
        ["Adrenalina, jogos e viagens.", "esp"],
        ["Rotina de consultório, um paciente por vez.", "ort"],
        ["Evolução lenta, celebrada a cada ganho.", "neuro"],
        ["Plantões e decisões rápidas.", "resp"]
      ]},
      { q: "O que você mais quer aprender?", opts: [
        ["Testes funcionais e return to play.", "esp"],
        ["Terapia manual e cinesioterapia.", "ort"],
        ["Neuroplasticidade e controle motor.", "neuro"],
        ["Ventilação mecânica e fisioterapia respiratória.", "resp"]
      ]}
    ];
    var ORDER = ["esp", "ort", "neuro", "resp"];
    var stepEl = document.getElementById("quiz-step");
    var qEl = document.getElementById("quiz-q");
    var optsEl = document.getElementById("quiz-opts");
    var resEl = document.getElementById("quiz-result");
    var qi = 0;
    var scores = { esp: 0, ort: 0, neuro: 0, resp: 0 };

    function shuffled(arr) {
      var a = arr.slice();
      for (var i = a.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1));
        var tmp = a[i];
        a[i] = a[j];
        a[j] = tmp;
      }
      return a;
    }

    function renderQ() {
      var item = QUIZ_QS[qi];
      stepEl.textContent = "Pergunta " + (qi + 1) + " de " + QUIZ_QS.length;
      qEl.textContent = item.q;
      optsEl.innerHTML = "";
      shuffled(item.opts).forEach(function (opt) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "quiz-opt";
        b.textContent = opt[0];
        b.addEventListener("click", function () {
          scores[opt[1]]++;
          qi++;
          if (qi < QUIZ_QS.length) renderQ();
          else showResult();
        });
        optsEl.appendChild(b);
      });
    }

    function showResult() {
      var best = ORDER[0];
      ORDER.forEach(function (k) { if (scores[k] > scores[best]) best = k; });
      var area = AREAS[best];
      qEl.hidden = true;
      optsEl.hidden = true;
      stepEl.textContent = "Resultado";
      resEl.hidden = false;
      resEl.innerHTML = "";
      var h = document.createElement("h4");
      h.textContent = "Sua área é: " + area.name;
      var p = document.createElement("p");
      p.textContent = area.desc;
      var row = document.createElement("div");
      row.className = "quiz-share-row";
      var shareBtn = document.createElement("button");
      shareBtn.type = "button";
      shareBtn.className = "btn btn-primary";
      shareBtn.textContent = "Compartilhar meu resultado";
      shareBtn.addEventListener("click", function () {
        var url = "https://ovit1nho.github.io/site-lafim/#teste-se";
        var text = "Fiz o quiz da LAFIM e minha área é " + area.name + "! Faz você também: " + url;
        if (navigator.share) {
          navigator.share({ title: "Qual área da fisio combina com você?", text: text, url: url }).catch(function () {});
        } else {
          window.open("https://wa.me/?text=" + encodeURIComponent(text), "_blank");
        }
      });
      var fullLink = document.createElement("a");
      fullLink.className = "btn btn-outline";
      fullLink.href = "https://ovit1nho.github.io/quiz-lafim/";
      fullLink.textContent = "Fazer o quiz completo de anatomia";
      var redo = document.createElement("button");
      redo.type = "button";
      redo.className = "btn btn-outline";
      redo.textContent = "Refazer o quiz";
      redo.addEventListener("click", function () {
        qi = 0;
        scores = { esp: 0, ort: 0, neuro: 0, resp: 0 };
        resEl.hidden = true;
        qEl.hidden = false;
        optsEl.hidden = false;
        renderQ();
      });
      row.appendChild(shareBtn);
      row.appendChild(fullLink);
      row.appendChild(redo);
      resEl.appendChild(h);
      resEl.appendChild(p);
      resEl.appendChild(row);
    }

    renderQ();
  }

})();

// ---------- Ferramentas: calculadoras e Pomodoro ----------
(function () {
  // ----- Pomodoro -----
  var timeEl = document.getElementById("pomo-time");
  if (timeEl) {
    var FOCUS = 25 * 60;
    var BREAK = 5 * 60;
    var remaining = FOCUS;
    var mode = "focus";
    var timer = null;
    var cycles = 0;
    var modeEl = document.getElementById("pomo-mode");
    var startBtn = document.getElementById("pomo-start");
    var resetBtn = document.getElementById("pomo-reset");
    var switchBtn = document.getElementById("pomo-switch");
    var cyclesEl = document.getElementById("pomo-cycles");
    var focusEl = document.getElementById("pomo-focus");
    var focusTimeEl = document.getElementById("pomo-focus-time");
    var focusModeEl = document.getElementById("pomo-focus-mode");
    var focusPauseBtn = document.getElementById("pomo-focus-pause");
    var focusResetBtn = document.getElementById("pomo-focus-reset");

    function fmt(s) {
      var m = Math.floor(s / 60);
      var r = s % 60;
      return (m < 10 ? "0" : "") + m + ":" + (r < 10 ? "0" : "") + r;
    }
    function render() {
      timeEl.textContent = fmt(remaining);
      focusTimeEl.textContent = fmt(remaining);
      var label = mode === "focus" ? "Foco" : "Pausa";
      modeEl.textContent = label;
      focusModeEl.textContent = label;
      switchBtn.textContent = mode === "focus" ? "Ir para a pausa (5 min)" : "Voltar ao foco (25 min)";
      cyclesEl.textContent = "Ciclos de foco concluídos: " + cycles;
    }
    function showFocus() {
      focusEl.hidden = false;
      document.body.style.overflow = "hidden";
    }
    function hideFocus() {
      focusEl.hidden = true;
      document.body.style.overflow = "";
    }
    function beep() {
      try {
        var ctx = new (window.AudioContext || window.webkitAudioContext)();
        [0, 350].forEach(function (delay) {
          var osc = ctx.createOscillator();
          var gain = ctx.createGain();
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.frequency.value = 880;
          gain.gain.setValueAtTime(0.15, ctx.currentTime + delay / 1000);
          osc.start(ctx.currentTime + delay / 1000);
          osc.stop(ctx.currentTime + delay / 1000 + 0.25);
        });
      } catch (err) {}
    }
    function setMode(next) {
      mode = next;
      remaining = next === "focus" ? FOCUS : BREAK;
      render();
    }
    function start() {
      if (timer) return;
      timer = setInterval(tick, 1000);
      startBtn.textContent = "Pausar";
      showFocus();
    }
    function pause() {
      if (!timer) return;
      clearInterval(timer);
      timer = null;
      startBtn.textContent = "Iniciar";
      hideFocus();
    }
    function reset() {
      pause();
      setMode("focus");
    }
    function tick() {
      remaining--;
      if (remaining <= 0) {
        if (mode === "focus") {
          cycles++;
          setMode("break");
        } else {
          setMode("focus");
        }
        beep();
        pause();
        return;
      }
      render();
    }
    startBtn.addEventListener("click", function () {
      if (timer) pause();
      else start();
    });
    resetBtn.addEventListener("click", reset);
    switchBtn.addEventListener("click", function () {
      pause();
      setMode(mode === "focus" ? "break" : "focus");
    });
    focusPauseBtn.addEventListener("click", pause);
    focusResetBtn.addEventListener("click", reset);
    render();
  }
})();

// Pacote 27 — instalação do PWA: botão flutuante + banner
// O botão e o banner aparecem mesmo sem o evento de instalação do
// navegador (que nem sempre dispara, ex.: navegador embutido de outro
// app, Firefox, ambiente automatizado); sem ele, o toque mostra o
// passo a passo manual em vez da janela nativa.
(() => {
  const isStandalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    window.navigator.standalone === true;
  if (isStandalone) return; // já instalado, nada a oferecer

  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
  const isAndroid = /android/i.test(navigator.userAgent);
  const DISMISS_KEY = "lafim-install-dismissed";
  const SHOWN_KEY = "lafim-install-banner-shown";
  const DAY = 24 * 60 * 60 * 1000;

  function storeGet(key) {
    try { return localStorage.getItem(key); } catch { return null; }
  }
  function storeSet(key, value) {
    try { localStorage.setItem(key, value); } catch { /* segue sem lembrar */ }
  }
  function sessionGet(key) {
    try { return sessionStorage.getItem(key); } catch { return null; }
  }
  function sessionSet(key, value) {
    try { sessionStorage.setItem(key, value); } catch { /* segue sem lembrar */ }
  }

  const dismissedAt = Number(storeGet(DISMISS_KEY) || 0);
  const dismissedRecently = dismissedAt && Date.now() - dismissedAt < 30 * DAY;

  let deferredPrompt = null;

  const fab = document.createElement("button");
  fab.className = "install-fab show";
  fab.setAttribute("aria-label", "Instalar o aplicativo da LAFIM");
  fab.innerHTML = '<img src="/site-lafim/imagens/icones/icon-192.png" alt="">';
  document.body.appendChild(fab);

  const banner = document.createElement("div");
  banner.className = "install-banner";
  banner.setAttribute("role", "dialog");
  banner.setAttribute("aria-label", "Instalar o aplicativo da LAFIM");
  banner.innerHTML = `
    <h2>Instalar o aplicativo da LAFIM</h2>
    <p>Acesso rápido na tela inicial e funciona até sem internet.</p>
    <div class="install-actions">
      <button type="button" class="install-install">Instalar</button>
      <button type="button" class="install-dismiss">Agora não</button>
    </div>`;
  document.body.appendChild(banner);

  const installBtn = banner.querySelector(".install-install");
  const dismissBtn = banner.querySelector(".install-dismiss");
  const bannerText = banner.querySelector("p");

  function hideBanner() { banner.classList.remove("show"); }
  function dismiss() {
    storeSet(DISMISS_KEY, String(Date.now()));
    hideBanner();
  }
  function showBannerOnce() {
    if (dismissedRecently) return;
    if (sessionGet(SHOWN_KEY)) return;
    sessionSet(SHOWN_KEY, "1");
    setTimeout(() => banner.classList.add("show"), 4000);
  }

  function manualInstructions() {
    if (isIOS) return "No iPhone, toque em Compartilhar e depois em “Adicionar à Tela de Início”.";
    if (isAndroid) return "No Chrome, toque nos três pontos e em “Instalar aplicativo”.";
    return "No Chrome, toque no ícone de instalar na barra de endereço ou no menu ⋮ e em “Instalar”.";
  }

  async function install() {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      deferredPrompt = null;
      if (choice && choice.outcome === "accepted") {
        fab.classList.remove("show");
        hideBanner();
      }
      return;
    }
    // Sem o evento do navegador: mostra o passo a passo manual
    bannerText.textContent = manualInstructions();
    installBtn.style.display = "none";
    banner.classList.add("show");
  }

  fab.addEventListener("click", install);
  installBtn.addEventListener("click", install);
  dismissBtn.addEventListener("click", dismiss);

  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferredPrompt = event;
  });

  window.addEventListener("appinstalled", () => {
    deferredPrompt = null;
    fab.classList.remove("show");
    hideBanner();
  });

  showBannerOnce();
})();

// ---------- Pacote Admin 1: eventos dinâmicos do Firestore ----------
// Lê as coleções events2026 e events2024_25 e, só quando alguma delas
// tem documentos, substitui o conteúdo daquela seção pelo conteúdo do
// banco, mantendo a mesma estrutura e as mesmas classes do HTML fixo.
// Sem configuração do Firebase, com coleção vazia, sem rede ou com
// erro, NÃO FAZ NADA: o HTML fixo continua no ar e o site nunca fica
// em branco.
(function () {
  var section2026 = document.getElementById("eventos-2026");
  var section2425 = document.getElementById("eventos-2024-25");
  if (!section2026 && !section2425) return;
  if (!window.LAFIM_FIREBASE_CONFIG) return; // Firebase não configurado: mantém o HTML fixo

  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var el = document.createElement("script");
      el.src = src;
      el.onload = resolve;
      el.onerror = function () { reject(new Error("Falha ao carregar " + src)); };
      document.head.appendChild(el);
    });
  }

  function escText(parent, text) {
    parent.textContent = text == null ? "" : String(text);
  }

  function bindGallery(gallery) {
    var main = gallery.querySelector(".event-main");
    if (!main) return;
    gallery.querySelectorAll(".event-thumbs button").forEach(function (btn) {
      btn.addEventListener("click", function () {
        main.src = btn.querySelector("img").src;
        gallery.querySelectorAll(".event-thumbs button").forEach(function (b) { b.classList.remove("active"); });
        btn.classList.add("active");
      });
    });
  }

  function renderEvent2026(doc) {
    var d = doc.data();
    var article = document.createElement("article");
    article.className = "event";

    var top = document.createElement("div");
    top.className = "event-top";
    var gallery = document.createElement("div");
    gallery.className = "event-gallery";
    var photos = Array.isArray(d.photos) && d.photos.length ? d.photos : [];
    var mainImg = document.createElement("img");
    mainImg.className = "event-main";
    mainImg.src = photos[0] || "";
    mainImg.alt = d.title || "";
    gallery.appendChild(mainImg);
    var thumbs = document.createElement("div");
    thumbs.className = "event-thumbs";
    photos.forEach(function (src, i) {
      var btn = document.createElement("button");
      btn.type = "button";
      if (i === 0) btn.className = "active";
      var img = document.createElement("img");
      img.src = src;
      img.alt = "";
      img.loading = "lazy";
      btn.appendChild(img);
      thumbs.appendChild(btn);
    });
    gallery.appendChild(thumbs);
    top.appendChild(gallery);

    var body = document.createElement("div");
    body.className = "event-body";
    var h3 = document.createElement("h3");
    escText(h3, d.title || "");
    var p = document.createElement("p");
    escText(p, d.description || "");
    body.appendChild(h3);
    body.appendChild(p);
    top.appendChild(body);
    article.appendChild(top);
    bindGallery(gallery);

    // Vídeo opcional, na mesma estrutura do HTML fixo
    if (d.videoId && /^[A-Za-z0-9_-]{6,20}$/.test(String(d.videoId))) {
      var videoDiv = document.createElement("div");
      videoDiv.className = "event-video";
      var frame = document.createElement("div");
      frame.className = "video-frame";
      var iframe = document.createElement("iframe");
      iframe.src = "https://www.youtube.com/embed/" + d.videoId;
      iframe.title = d.videoTitle || (d.title || "");
      iframe.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
      iframe.allowFullscreen = true;
      iframe.loading = "lazy";
      frame.appendChild(iframe);
      videoDiv.appendChild(frame);
      article.appendChild(videoDiv);
    }
    return article;
  }

  function renderCard2425(doc) {
    var d = doc.data();
    var card = document.createElement("div");
    card.className = "event-card";
    var h3 = document.createElement("h3");
    escText(h3, d.title || "");
    var img = document.createElement("img");
    img.src = d.photo || "";
    img.alt = d.title || "";
    img.loading = "lazy";
    card.appendChild(h3);
    card.appendChild(img);
    return card;
  }

  // Mantém título e descrição da seção; troca só os eventos abaixo deles.
  function replaceSectionContent(section, nodes) {
    var keep = [];
    Array.from(section.children).forEach(function (child) {
      if (child.classList.contains("section-title") || child.classList.contains("section-desc")) keep.push(child);
    });
    section.innerHTML = "";
    keep.forEach(function (el) { section.appendChild(el); });
    nodes.forEach(function (n) { section.appendChild(n); });
  }

  function staggerNewCards(grid) {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) {
      grid.querySelectorAll(".event-card").forEach(function (el) { el.classList.add("visible"); });
      return;
    }
    var cards = grid.querySelectorAll(".event-card");
    cards.forEach(function (el) { el.classList.add("stagger"); });
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          var el = entry.target;
          var idx = Math.min(Array.prototype.indexOf.call(el.parentElement.children, el), 7);
          el.style.transitionDelay = idx * 90 + "ms";
          el.classList.add("visible");
          observer.unobserve(el);
          setTimeout(function () { el.style.transitionDelay = ""; }, 700 + idx * 90);
        }
      });
    }, { threshold: 0.15 });
    cards.forEach(function (el) { observer.observe(el); });
  }

  loadScript("https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js")
    .then(function () { return loadScript("https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore-compat.js"); })
    .then(function () {
      if (typeof firebase === "undefined") return;
      if (!firebase.apps.length) firebase.initializeApp(window.LAFIM_FIREBASE_CONFIG);
      var db = firebase.firestore();
      var jobs = [];
      if (section2026) {
        jobs.push(db.collection("events2026").orderBy("order").get().then(function (snap) {
          if (snap.empty) return; // coleção vazia: mantém o HTML fixo
          var nodes = [];
          snap.forEach(function (doc) {
            var d = doc.data();
            if (d.visible === false) return;
            nodes.push(renderEvent2026(doc));
          });
          if (nodes.length) replaceSectionContent(section2026, nodes);
        }));
      }
      if (section2425) {
        jobs.push(db.collection("events2024_25").orderBy("order").get().then(function (snap) {
          if (snap.empty) return; // coleção vazia: mantém o HTML fixo
          var grid = section2425.querySelector(".events-grid");
          if (!grid) return;
          var cards = [];
          snap.forEach(function (doc) {
            var d = doc.data();
            if (d.visible === false) return;
            cards.push(renderCard2425(doc));
          });
          if (!cards.length) return;
          grid.innerHTML = "";
          cards.forEach(function (c) { grid.appendChild(c); });
          staggerNewCards(grid);
        }));
      }
      return Promise.all(jobs);
    })
    .catch(function () {
      // Sem rede, SDK indisponível ou erro no Firestore: o HTML fixo fica.
    });
})();

// ---------- Pacote 30 — botão flutuante "voltar ao topo" ----------
// Aparece depois de rolar ~600 px e some no topo. Fica no canto
// inferior esquerdo para não sobrepor o FAB de instalar o PWA
// (inferior direito) nem o banner de instalação. Respeita
// prefers-reduced-motion (rolagem instantânea, sem transição).
(() => {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "back-to-top-fab";
  btn.setAttribute("aria-label", "Voltar ao topo");
  btn.textContent = "↑";
  document.body.appendChild(btn);
  let ticking = false;
  const update = () => {
    ticking = false;
    btn.classList.toggle("show", window.scrollY > 600);
  };
  const onScroll = () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  };
  update();
  window.addEventListener("scroll", onScroll, { passive: true });
  btn.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
  });
})();

// ---------- Pacote 32 — cabeçalho que some ao descer e volta ao subir ----------
// Some ao descer (depois de 120px, para não piscar no topo) e volta ao
// subir; nunca some com o menu mobile aberto nem no topo da página.
(() => {
  const header = document.querySelector(".site-header");
  const nav = document.querySelector(".nav-links");
  if (!header) return;
  let lastY = window.scrollY;
  let ticking = false;
  const update = () => {
    ticking = false;
    const y = window.scrollY;
    const menuOpen = nav && nav.classList.contains("open");
    const hide = y > 120 && y > lastY && !menuOpen;
    header.classList.toggle("site-header-hidden", hide);
    lastY = y;
  };
  const onScroll = () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  };
  window.addEventListener("scroll", onScroll, { passive: true });
})();

// ---------- Pacote 30 — filtros por área na página Temas ----------
// Chips dentro da página (Inspora / Land-book): filtram os cartões
// pela área do artigo, sem tocar no menu. Só existe em temas.html.
(() => {
  const grid = document.querySelector(".topic-grid");
  const chips = document.querySelectorAll(".topic-filters .filter-chip");
  const result = document.querySelector(".topic-filter-result");
  if (!grid || !chips.length) return;
  const cards = Array.from(grid.querySelectorAll(".topic-card"));
  const total = cards.length;
  chips.forEach((chip) => {
    chip.addEventListener("click", () => {
      const filter = chip.dataset.filter;
      chips.forEach((c) => {
        const active = c === chip;
        c.classList.toggle("is-active", active);
        c.setAttribute("aria-pressed", active ? "true" : "false");
      });
      let shown = 0;
      cards.forEach((card) => {
        const match = filter === "todos" || card.dataset.area === filter;
        card.hidden = !match;
        if (match) shown++;
      });
      if (result) result.textContent = "Mostrando " + shown + " de " + total + " artigos";
    });
  });
})();

// ---------- Revisão do Pacote 31 — ferramenta "Como você está hoje?" ----------
// Prontidão do dia (sono, energia, tempo livre) → recomenda quiz, atlas
// ou leitura leve. Fórmula copiada da prévia híbrida v1:
// sonoScore = max(0, 100 − |8 − sono| × 18);
// score = round(sonoScore × 0,45 + energia × 10 × 0,4 +
//               min(tempo, 4) / 4 × 100 × 0,15), entre 5 e 99.
// Só existe na home (index.html); nas outras páginas não faz nada.
(() => {
  const root = document.querySelector("#prontidao");
  if (!root) return;
  const sono = root.querySelector("#prontidao-sono");
  const energia = root.querySelector("#prontidao-energia");
  const tempo = root.querySelector("#prontidao-tempo");
  const num = root.querySelector("#prontidao-num");
  const arco = root.querySelector("#prontidao-arco");
  const veredito = root.querySelector("#prontidao-veredito");
  const sub = root.querySelector("#prontidao-sub");
  const recomendacao = root.querySelector("#prontidao-recomendacao");
  const texto = root.querySelector("#prontidao-texto");
  const botao = root.querySelector("#prontidao-botao");
  const sonoValor = root.querySelector("#prontidao-sono-valor");
  const energiaValor = root.querySelector("#prontidao-energia-valor");
  const tempoValor = root.querySelector("#prontidao-tempo-valor");
  const CIRC = 289;
  const QUIZ_URL = "https://ovit1nho.github.io/quiz-lafim/";
  const update = () => {
    const s = parseFloat(sono.value);
    const e = parseFloat(energia.value);
    const t = parseFloat(tempo.value);
    const sonoScore = Math.max(0, 100 - Math.abs(8 - s) * 18);
    let score = Math.round(
      sonoScore * 0.45 + e * 10 * 0.4 + (Math.min(t, 4) / 4) * 100 * 0.15
    );
    score = Math.max(5, Math.min(99, score));
    num.textContent = score;
    arco.style.strokeDashoffset = (CIRC * (1 - score / 100)).toFixed(1);
    sonoValor.textContent = s + "h";
    energiaValor.textContent = e + "/10";
    tempoValor.textContent = t + "h";
    if (score >= 75) {
      veredito.textContent = "Pronto pra render.";
      sub.textContent =
        "Sono e energia em dia. Aproveite pra atacar o conteúdo mais difícil.";
      recomendacao.textContent = "Recomendado: Quiz de anatomia";
      texto.textContent =
        "100 questões com explicação em cada resposta. Comece pelo nível difícil, você aguenta.";
      botao.textContent = "Começar o quiz";
      botao.href = QUIZ_URL;
    } else if (score >= 50) {
      veredito.textContent = "Ritmo moderado.";
      sub.textContent =
        "Dá pra estudar, mas sem forçar. Conteúdo visual rende mais que decoreba hoje.";
      recomendacao.textContent = "Recomendado: Atlas 3D";
      texto.textContent =
        "Explore as 934 estruturas com calma — aprender vendo cansa menos que reler resumo.";
      botao.textContent = "Abrir o atlas";
      botao.href = "atlas.html";
    } else {
      veredito.textContent = "Hoje pede calma.";
      sub.textContent =
        "Sono curto cobra caro na memória. Leitura leve e descanso valem mais que maratona.";
      recomendacao.textContent = "Recomendado: um tema, sem pressa";
      texto.textContent =
        "Escolha um artigo curto de Temas e feche o dia cedo. Amanhã o quiz rende o dobro.";
      botao.textContent = "Ver os temas";
      botao.href = "temas.html";
    }
  };
  [sono, energia, tempo].forEach((el) => el.addEventListener("input", update));
  update();
})();
