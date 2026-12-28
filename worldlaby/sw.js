// sw.js — WorldLaby Service Worker
const SURUM = 'worldlaby-v5';
const CEKIRDEK = ['/', '/index.html', '/stiller.css', '/avatar.js', '/ortak.js', '/pro.html', '/logo.svg', '/manifest.json'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(SURUM).then((c) => c.addAll(CEKIRDEK)).catch(() => {}));
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== SURUM).map((k) => caches.delete(k))))
  );
  self.clients.claim();
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);
  if (u.origin !== location.origin || u.pathname.startsWith('/api/')) return;
  e.respondWith(
    fetch(e.request).then((res) => {
      if (res && res.ok) {
        const klon = res.clone();
        caches.open(SURUM).then((c) => c.put(e.request, klon)).catch(() => {});
      }
      return res;
    }).catch(() => caches.match(e.request))
  );
});
