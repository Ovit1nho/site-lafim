// LAFIM — interações do site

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
    const tick = () => {
      let diff = target - Date.now();
      if (diff < 0) diff = 0;
      const days = Math.floor(diff / 86400000);
      const hours = Math.floor(diff / 3600000) % 24;
      const mins = Math.floor(diff / 60000) % 60;
      const secs = Math.floor(diff / 1000) % 60;
      document.getElementById("cd-days").textContent = days;
      document.getElementById("cd-hours").textContent = pad(hours);
      document.getElementById("cd-mins").textContent = pad(mins);
      document.getElementById("cd-secs").textContent = pad(secs);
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

    function renderQ() {
      var item = QUIZ_QS[qi];
      stepEl.textContent = "Pergunta " + (qi + 1) + " de " + QUIZ_QS.length;
      qEl.textContent = item.q;
      optsEl.innerHTML = "";
      item.opts.forEach(function (opt) {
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

  // ----- Flashcards de anatomia -----
  var flashGrid = document.getElementById("flash-grid");
  if (flashGrid) {
    var FLASH = [
      { q: "Qual músculo é o principal flexor do cotovelo?", a: "Bíceps braquial — flexiona o cotovelo e supina o antebraço. Inervação: nervo musculocutâneo (C5–C6)." },
      { q: "Qual nervo passa pelo túnel do carpo?", a: "Nervo mediano. A compressão dele causa a síndrome do túnel do carpo." },
      { q: "Qual é o maior osso do corpo humano?", a: "Fêmur — o osso da coxa." },
      { q: "Quais músculos formam o manguito rotador?", a: "Supraespinal, infraespinal, redondo menor e subescapular (lembrete: SIRS)." },
      { q: "Onde fica o ligamento cruzado anterior (LCA)?", a: "No joelho, ligando o fêmur à tíbia. Ele impede o deslocamento anterior da tíbia." },
      { q: "Qual é o principal músculo da inspiração?", a: "Diafragma — ao contrair, ele desce e aumenta o volume da caixa torácica." }
    ];
    var scoreEl = document.getElementById("flash-score");
    var flashScore = { c: 0, e: 0 };
    try {
      var saved = JSON.parse(localStorage.getItem("lafim-flash") || "null");
      if (saved && typeof saved.c === "number" && typeof saved.e === "number") flashScore = saved;
    } catch (err) {}

    function saveScore() {
      try { localStorage.setItem("lafim-flash", JSON.stringify(flashScore)); } catch (err) {}
    }
    function showScore() {
      scoreEl.textContent = "Acertos: " + flashScore.c + " · Erros: " + flashScore.e;
    }

    function renderFlash(cards) {
      flashGrid.innerHTML = "";
      cards.forEach(function (card) {
        var wrap = document.createElement("div");
        wrap.className = "flash-card";
        var inner = document.createElement("div");
        inner.className = "flash-inner";
        var front = document.createElement("div");
        front.className = "flash-face flash-front";
        front.innerHTML = '<span class="flash-tag">Pergunta</span>';
        var fq = document.createElement("p");
        fq.textContent = card.q;
        front.appendChild(fq);
        var back = document.createElement("div");
        back.className = "flash-face flash-back";
        back.innerHTML = '<span class="flash-tag">Resposta</span>';
        var ba = document.createElement("p");
        ba.textContent = card.a;
        back.appendChild(ba);
        var mark = document.createElement("div");
        mark.className = "flash-mark";
        var okBtn = document.createElement("button");
        okBtn.type = "button";
        okBtn.textContent = "✓ Acertei";
        var noBtn = document.createElement("button");
        noBtn.type = "button";
        noBtn.textContent = "✗ Errei";
        var verdict = document.createElement("p");
        verdict.className = "flash-verdict";
        okBtn.addEventListener("click", function (ev) {
          ev.stopPropagation();
          if (wrap.dataset.marked) return;
          wrap.dataset.marked = "ok";
          okBtn.disabled = true;
          noBtn.disabled = true;
          verdict.textContent = "✓ Você acertou!";
          verdict.classList.add("ok");
          flashScore.c++;
          saveScore();
          showScore();
        });
        noBtn.addEventListener("click", function (ev) {
          ev.stopPropagation();
          if (wrap.dataset.marked) return;
          wrap.dataset.marked = "no";
          okBtn.disabled = true;
          noBtn.disabled = true;
          verdict.textContent = "✗ Revise este depois.";
          verdict.classList.add("no");
          flashScore.e++;
          saveScore();
          showScore();
        });
        mark.appendChild(okBtn);
        mark.appendChild(noBtn);
        back.appendChild(mark);
        back.appendChild(verdict);
        inner.appendChild(front);
        inner.appendChild(back);
        wrap.appendChild(inner);
        wrap.addEventListener("click", function () { wrap.classList.toggle("flipped"); });
        flashGrid.appendChild(wrap);
      });
    }

    var currentCards = FLASH.slice();
    renderFlash(currentCards);
    showScore();
    document.getElementById("flash-shuffle").addEventListener("click", function () {
      for (var i = currentCards.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1));
        var tmp = currentCards[i];
        currentCards[i] = currentCards[j];
        currentCards[j] = tmp;
      }
      renderFlash(currentCards);
    });
    document.getElementById("flash-reset").addEventListener("click", function () {
      flashScore = { c: 0, e: 0 };
      saveScore();
      showScore();
      renderFlash(currentCards);
    });
  }

  // ----- Verdadeiro ou mito? -----
  var mitoList = document.getElementById("mito-list");
  if (mitoList) {
    var MITO = [
      { s: "Alongar antes do treino previne lesões.", v: false, e: "O alongamento estático antes do exercício não reduz o risco de lesão e pode até diminuir a força na hora. O ideal é aquecer com movimento (aquecimento dinâmico)." },
      { s: "O joelho estala porque o osso está gasto.", v: false, e: "O estalo pode ser só gás do líquido sinovial se movimentando. Sem dor, inchaço ou travamento, geralmente não é sinal de lesão." },
      { s: "Dor nas costas é sempre problema de coluna.", v: false, e: "A maioria das lombalgias é inespecífica — ligada a músculos, postura e hábitos — e não a uma lesão estrutural da coluna." },
      { s: "Depois de uma lesão, voltar a se movimentar com orientação ajuda a recuperar mais rápido.", v: true, e: "O repouso prolongado atrasa a recuperação. A mobilização precoce e orientada acelera o retorno." },
      { s: "Fisioterapia só serve para quem se machucou.", v: false, e: "A fisio também previne lesões, melhora a performance e trata condições crônicas, respiratórias e neurológicas." }
    ];
    var mitoScore = document.getElementById("mito-score");
    var answered = 0;
    var correct = 0;
    MITO.forEach(function (item) {
      var box = document.createElement("div");
      box.className = "mito-item";
      var q = document.createElement("p");
      q.className = "mito-q";
      q.textContent = item.s;
      var btns = document.createElement("div");
      btns.className = "mito-btns";
      var trueBtn = document.createElement("button");
      trueBtn.type = "button";
      trueBtn.className = "mito-btn";
      trueBtn.textContent = "Verdadeiro";
      var falseBtn = document.createElement("button");
      falseBtn.type = "button";
      falseBtn.className = "mito-btn";
      falseBtn.textContent = "Mito";
      btns.appendChild(trueBtn);
      btns.appendChild(falseBtn);
      box.appendChild(q);
      box.appendChild(btns);
      var answer = function (choice) {
        if (box.dataset.done) return;
        box.dataset.done = "1";
        trueBtn.disabled = true;
        falseBtn.disabled = true;
        var hit = choice === item.v;
        if (hit) correct++;
        answered++;
        box.classList.add(hit ? "answered-correct" : "answered-wrong");
        var expl = document.createElement("p");
        expl.className = "mito-expl";
        var strong = document.createElement("strong");
        strong.textContent = item.v ? "Verdade. " : "Mito. ";
        expl.appendChild(strong);
        expl.appendChild(document.createTextNode(item.e));
        box.appendChild(expl);
        if (answered === MITO.length) {
          mitoScore.hidden = false;
          mitoScore.textContent = "Você acertou " + correct + " de " + MITO.length + "!";
        }
      };
      trueBtn.addEventListener("click", function () { answer(true); });
      falseBtn.addEventListener("click", function () { answer(false); });
      mitoList.appendChild(box);
    });
  }
})();

// ---------- Ferramentas: calculadoras e Pomodoro ----------
(function () {
  function toNum(value) {
    var n = parseFloat(String(value).replace(",", "."));
    return isNaN(n) ? null : n;
  }

  // ----- IMC -----
  var imcBtn = document.getElementById("imc-btn");
  if (imcBtn) {
    imcBtn.addEventListener("click", function () {
      var peso = toNum(document.getElementById("imc-peso").value);
      var altura = toNum(document.getElementById("imc-altura").value);
      var out = document.getElementById("imc-result");
      if (!peso || peso <= 0 || !altura || altura < 0.5 || altura > 2.5) {
        out.hidden = false;
        out.textContent = "Confira os valores: peso em kg e altura em metros (ex.: 1,75).";
        return;
      }
      var imc = peso / (altura * altura);
      var cls = imc < 18.5 ? "abaixo do peso" : imc < 25 ? "peso normal" : imc < 30 ? "sobrepeso" : "obesidade";
      out.hidden = false;
      out.textContent = "Seu IMC é " + imc.toFixed(1).replace(".", ",") + " — faixa de " + cls + ".";
    });
  }

  // ----- Frequência cardíaca alvo (Karvonen) -----
  var fcBtn = document.getElementById("fc-btn");
  if (fcBtn) {
    fcBtn.addEventListener("click", function () {
      var idade = toNum(document.getElementById("fc-idade").value);
      var repouso = toNum(document.getElementById("fc-repouso").value);
      var out = document.getElementById("fc-result");
      if (!idade || idade < 10 || idade > 100 || !repouso || repouso < 30 || repouso > 120) {
        out.hidden = false;
        out.textContent = "Confira os valores: idade em anos e FC de repouso em bpm.";
        return;
      }
      var fcMax = 208 - 0.7 * idade;
      var low = Math.round((fcMax - repouso) * 0.5 + repouso);
      var high = Math.round((fcMax - repouso) * 0.85 + repouso);
      out.hidden = false;
      out.textContent = "FC máxima estimada: " + Math.round(fcMax) + " bpm. Zona alvo (50–85%): " + low + " a " + high + " bpm.";
    });
  }

  // ----- Horas complementares -----
  var horasBtn = document.getElementById("horas-btn");
  if (horasBtn) {
    horasBtn.addEventListener("click", function () {
      var feitas = toNum(document.getElementById("horas-feitas").value);
      var meta = toNum(document.getElementById("horas-meta").value);
      var out = document.getElementById("horas-result");
      var bar = document.getElementById("horas-bar");
      var fill = document.getElementById("horas-fill");
      if (feitas === null || feitas < 0 || !meta || meta <= 0) {
        out.hidden = false;
        bar.hidden = true;
        out.textContent = "Confira os valores: horas que você já tem e a sua meta em horas.";
        return;
      }
      var pct = Math.min(100, Math.round((feitas / meta) * 100));
      var falta = Math.max(0, meta - feitas);
      out.hidden = false;
      bar.hidden = false;
      fill.style.width = pct + "%";
      out.textContent = feitas >= meta
        ? "Meta batida! Você tem " + feitas + " horas (" + pct + "% da meta)."
        : "Faltam " + falta + " horas — você já tem " + pct + "% da meta.";
    });
  }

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

    function fmt(s) {
      var m = Math.floor(s / 60);
      var r = s % 60;
      return (m < 10 ? "0" : "") + m + ":" + (r < 10 ? "0" : "") + r;
    }
    function render() {
      timeEl.textContent = fmt(remaining);
      modeEl.textContent = mode === "focus" ? "Foco" : "Pausa";
      switchBtn.textContent = mode === "focus" ? "Ir para a pausa (5 min)" : "Voltar ao foco (25 min)";
      cyclesEl.textContent = "Ciclos de foco concluídos: " + cycles;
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
      }
      render();
    }
    startBtn.addEventListener("click", function () {
      if (timer) {
        clearInterval(timer);
        timer = null;
        startBtn.textContent = "Iniciar";
      } else {
        timer = setInterval(tick, 1000);
        startBtn.textContent = "Pausar";
      }
    });
    resetBtn.addEventListener("click", function () {
      if (timer) {
        clearInterval(timer);
        timer = null;
        startBtn.textContent = "Iniciar";
      }
      setMode("focus");
    });
    switchBtn.addEventListener("click", function () {
      setMode(mode === "focus" ? "break" : "focus");
    });
    render();
  }
})();
