const CACHE_NAME = "knowledge-hero-v2.0.0";
const ASSETS = [
  "./",
  "./index.html",
  "./styles.css",
  "./audio.js",
  "./data.js",
  "./data/questions/staticBundle.js",
  "./data/questions/english.json",
  "./data/questions/chinese.json",
  "./data/questions/math_word.json",
  "./mathGenerator.js",
  "./bossGenerator.js",
  "./questions.js",
  "./engine.js",
  "./app.js",
  "./manifest.json",
  "./icons/app-icon.svg",
  "./icons/apple-touch-icon.png",
  "./icons/icon-512.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  event.respondWith(
    caches.match(event.request).then((cached) => {
      const fetchPromise = fetch(event.request)
        .then((networkRes) => {
          if (networkRes && networkRes.status === 200 && event.request.url.startsWith(self.location.origin)) {
            const clone = networkRes.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
          }
          return networkRes;
        })
        .catch(() => cached);
      return cached || fetchPromise;
    })
  );
});
