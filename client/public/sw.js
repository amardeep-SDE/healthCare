const CACHE_NAME = "dr-rashi-clinic-shell-v2";
const APP_SHELL_URLS = [
  "/",
  "/manifest.webmanifest?v=2",
  "/favicon.png?v=2",
  "/pwa-192x192.png?v=2",
  "/pwa-512x512.png?v=2",
  "/apple-touch-icon.png?v=2",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL_URLS))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((oldKey) => caches.delete(oldKey))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // Never intercept cross-origin requests (Render API, Razorpay, Unsplash, fonts)
  if (url.origin !== self.location.origin) return;

  // Never cache dynamic API or Socket.io routes
  if (url.pathname.startsWith("/api") || url.pathname.startsWith("/socket.io")) {
    return;
  }

  // SPA navigation requests: Network-first so latest deploys load immediately, offline fallback to cached shell
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(() => caches.match("/"))
    );
    return;
  }

  // Static Vite build assets (/assets/*, icons, manifest): Cache-first with background refresh
  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request).then((response) => {
        if (response && response.status === 200 && response.type === "basic") {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
        }
        return response;
      });
    })
  );
});
