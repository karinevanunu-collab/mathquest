/* Offline support: always try the network first, fall back to the cache when offline */
const CACHE = 'mathquest-v47';
const FILES = ['./', './index.html', './css/style.css', './js/core.js', './js/curriculum.js', './js/learn.js', './js/engine.js', './js/game.js', './js/scratch.js', './js/ui.js',
  './icon.svg', './icon-180.png', './icon-192.png', './icon-512.png', './manifest.webmanifest'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
// 🔔 notifications sent from the Firebase console (only to players who turned them on)
self.addEventListener('push', (e) => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (err) { d = { notification: { body: e.data ? e.data.text() : '' } }; }
  const n = d.notification || {};
  e.waitUntil(self.registration.showNotification(n.title || 'מתמטיקוויסט', {
    body: n.body || '', icon: './icon-192.png', badge: './icon-192.png', image: n.image, dir: 'rtl', lang: 'he',
    data: { link: (d.fcmOptions && d.fcmOptions.link) || './' },
  }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.link) || './', self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
    const open = list.find((c) => c.url.startsWith(self.registration.scope));
    return open ? open.focus() : self.clients.openWindow(url);
  }));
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
