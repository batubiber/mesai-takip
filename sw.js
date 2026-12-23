// Bir dosya değiştiğinde sürümü artır. Kapsam, diğer GitHub Pages projelerini ayırır.
const scope = self.registration.scope;
const prefix = "mesai-takip:" + scope + ":";
const version = prefix + "v1";
const assets = [
  "./",
  "./manifest.webmanifest",
  "./favicon.ico",
  "./icon-192.png",
  "./icon-512.png",
  "./icon-maskable-512.png",
  "./apple-touch-icon.png"
].map(path => new URL(path, scope).href);

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(version);
    await cache.addAll(assets.map(url => new Request(url, {cache: "reload"})));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names
      .filter(name => name.startsWith(prefix) && name !== version)
      .map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET" || !request.url.startsWith(scope)) return;

  // Ana sayfa, index.html ve paylaşım bağlantıları aynı çevrimdışı kopyayı kullanır.
  const url = new URL(request.url);
  url.search = "";
  url.hash = "";
  const key = url.href === scope + "index.html" ? scope : url.href;
  if (!assets.includes(key)) return;

  event.respondWith((async () => {
    const cache = await caches.open(version);
    const saved = await cache.match(key);
    if (saved) return saved;

    // Tarayıcı depolama alanını boşalttıysa eksik dosyayı tekrar sakla.
    const response = await fetch(key);
    if (response.ok) {
      await cache.put(key, response.clone()).catch(() => {});
    }
    return response;
  })());
});
