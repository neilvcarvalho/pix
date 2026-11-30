const CACHE = "pix-v1";
const ASSETS = [
  "./",
  "styles.css",
  "app.js",
  "pix.js",
  "history.js",
  "qr.js",
  "manifest.webmanifest",
  "icons/icon.svg",
  "icons/icon-192.png",
  "icons/icon-512.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(ASSETS))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) => Promise.all(names.filter((name) => name !== CACHE).map((name) => caches.delete(name))))
      .then(() => self.clients.claim()),
  );
});

async function staleWhileRevalidate(event) {
  // The query string only prefills the form, so every variation shares one entry.
  const cacheKey = new URL(event.request.url);
  cacheKey.search = "";

  const cache = await caches.open(CACHE);
  const cached = await cache.match(cacheKey);
  const refresh = fetch(event.request).then((response) => {
    if (response.ok) cache.put(cacheKey, response.clone());
    return response;
  });

  if (!cached) return refresh;

  event.waitUntil(refresh.catch(() => {}));
  return cached;
}

self.addEventListener("fetch", (event) => {
  const isSameOrigin = new URL(event.request.url).origin === self.location.origin;
  if (event.request.method !== "GET" || !isSameOrigin) return;

  event.respondWith(staleWhileRevalidate(event));
});
