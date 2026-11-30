const CACHE_NAME = "dona-folha-v1";


const SHELL = [
  "./",
  "./index.html",
  "./cadastro.html",
  "./detalhes.html",
  "./calendario.html",
  "./dicas.html",
  "./config.html",
  "./offline.html",
  "./style.css",
  "./db.js",
  "./app.js",
  "./manifest.webmanifest"
];


self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(SHELL))
      .then(() => self.skipWaiting())
  );
});


self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(nomes => {
      return Promise.all(
        nomes.filter(n => n !== CACHE_NAME).map(n => caches.delete(n))
      );
    }).then(() => self.clients.claim())
  );
});


self.addEventListener("fetch", event => {
  const req = event.request;
  if (req.method !== "GET") return;

  event.respondWith(
    caches.match(req).then(respostaCache => {
      if (respostaCache) return respostaCache;
      return fetch(req).then(respostaRede => {
        const copia = respostaRede.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(req, copia));
        return respostaRede;
      });
    }).catch(() => {
      if (req.mode === "navigate") {
        return caches.match("./offline.html");
      }
    })
  );
});