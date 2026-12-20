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
  // Menu mobile
  const toggle = document.querySelector(".menu-toggle");
  const nav = document.querySelector(".nav-links");
  if (toggle && nav) {
    toggle.addEventListener("click", () => {
      nav.classList.toggle("open");
      toggle.setAttribute(
        "aria-expanded",
        nav.classList.contains("open") ? "true" : "false"
      );
    });
    nav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => nav.classList.remove("open"));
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
