// LAFIM — service worker (PWA: instalação + offline)
// Estratégia: navegação tenta a rede primeiro e cai para o cache;
// arquivos do próprio site usam o cache e atualizam em segundo plano.

const CACHE = "lafim-v22";
const BASE = "/site-lafim";

const PRECACHE = [
  `${BASE}/`,
  `${BASE}/index.html`,
  `${BASE}/temas.html`,
  `${BASE}/cronograma.html`,
  `${BASE}/em-breve.html`,
  `${BASE}/admin.html`,
  `${BASE}/atlas.html`,
  `${BASE}/quiz/`,
  `${BASE}/quiz/index.html`,
  `${BASE}/quiz/imagens/logo-redonda.png`,
  `${BASE}/atlas/index.html`,
  `${BASE}/atlas/app.js`,
  `${BASE}/atlas/data/anatomia.js`,
  `${BASE}/atlas/data/anatomia.pt.js`,
  `${BASE}/js/admin.js?v=3`,
  `${BASE}/js/firebase-config.js`,
  `${BASE}/js/events-seed.js`,
  `${BASE}/offline.html`,
  `${BASE}/temas/lesao-do-lca.html`,
  `${BASE}/temas/lombalgia-caminhar.html`,
  `${BASE}/temas/tendinopatia-carga.html`,
  `${BASE}/temas/dor-cronica-neurociencia.html`,
  `${BASE}/temas/avc-neuroplasticidade.html`,
  `${BASE}/temas/manguito-rotador.html`,
  `${BASE}/temas/osteoartrite-joelho.html`,
  `${BASE}/temas/mobilizacao-precoce-uti.html`,
  `${BASE}/temas/dpoc-reabilitacao-pulmonar.html`,
  `${BASE}/temas/dtm-dor-mandibula.html`,
  `${BASE}/temas/paralisia-cerebral-bobath.html`,
  `${BASE}/temas/concussao-esporte.html`,
  `${BASE}/temas/sarcopenia-quedas.html`,
  `${BASE}/css/style.css?v=44`,
  `${BASE}/js/main.js?v=17`,
  `${BASE}/manifest.json`,
  `${BASE}/imagens/logo-redonda.png`,
  `${BASE}/imagens/banner.webp`,
  `${BASE}/imagens/icones/icon-192.png`,
  `${BASE}/imagens/icones/icon-512.png`,
  `${BASE}/imagens/icones/icon-512-maskable.png`,
  `${BASE}/imagens/icones/apple-touch-icon.png`,
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  const sameOrigin = url.origin === self.location.origin;

  // Navegação entre páginas: rede primeiro, cache depois, offline por último
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copy));
          return response;
        })
        .catch(() =>
          caches
            .match(request)
            .then((cached) => cached || caches.match(`${BASE}/offline.html`))
        )
    );
    return;
  }

  // Arquivos do próprio site (CSS, JS, imagens): cache primeiro,
  // atualizando em segundo plano quando há rede
  if (sameOrigin) {
    event.respondWith(
      caches.match(request).then((cached) => {
        const network = fetch(request)
          .then((response) => {
            if (response && response.ok) {
              const copy = response.clone();
              caches.open(CACHE).then((cache) => cache.put(request, copy));
            }
            return response;
          })
          .catch(() => cached);
        return cached || network;
      })
    );
  }
});
