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
