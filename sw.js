/* Offline support: always try the network first, fall back to the cache when offline */
const CACHE = 'mathquest-v28';
const FILES = ['./', './index.html', './css/style.css', './js/core.js', './js/curriculum.js', './js/engine.js', './js/game.js', './js/scratch.js', './js/ui.js',
  './icon.svg', './icon-180.png', './icon-192.png', './icon-512.png', './manifest.webmanifest'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  if (new URL(e.request.url).origin !== location.origin) return; // visit counter etc. go straight to the network
  // network first (so updates show right away); cache when offline or the network is slow
  e.respondWith(new Promise((resolve) => {
    let done = false;
    const fromCache = () => caches.match(e.request).then((hit) => hit || fetch(e.request));
    const timer = setTimeout(() => { if (!done) { done = true; resolve(fromCache()); } }, 3000);
    fetch(e.request, { cache: 'no-cache' }).then((res) => {
      if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); }
      if (!done) { done = true; clearTimeout(timer); resolve(res); }
    }).catch(() => { if (!done) { done = true; clearTimeout(timer); resolve(fromCache()); } });
  }));
});
