/* Service worker: app ki files phone me rakhta hai taaki bina internet ke khule.
   Jab bhi koi app file badlo ya nayi jodo: neeche CACHE ka number badhao (v1 -> v2) aur FILES me nayi file likho. */
const CACHE = 'pos-v2';
const FILES = ['./', './index.html', './style.css', './schema.js', './db.js', './core.js', './calc.js', './ui-screens.js', './ui-forms.js', './manifest.json', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  e.respondWith(caches.match(r, { ignoreSearch: true }).then(hit => {
    const net = fetch(r).then(res => {
      if (res && res.ok) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(r, cp)); }
      return res;
    }).catch(() => hit);
    return hit || net;
  }));
});
