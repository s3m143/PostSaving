/* Service worker: app ki files phone me rakhta hai taaki bina internet ke khule.
   Ab ye pehle internet se NAYI file lata hai (purani cache me atakti nahi), internet na ho tabhi cache se kholta hai.
   Nayi file jodo to neeche FILES me likho. Badlav ke baad CACHE ka number bhi badha do. */
const CACHE = 'pos-v8';
const FILES = ['./', './index.html', './style.css', './schema.js', './db.js', './core.js', './calc.js', './lock.js', './ui-screens.js', './ui-lock.js', './ui-forms.js', './manifest.json', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE)
      .then(c => Promise.all(FILES.map(f => fetch(new Request(f, { cache: 'reload' })).then(r => { if (!r.ok) throw new Error(f); return c.put(f, r); }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  e.respondWith(
    fetch(r, { cache: 'no-cache' }).then(res => {
      if (res && res.ok) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(r, cp)); }
      return res;
    }).catch(() => caches.match(r, { ignoreSearch: true }).then(h => h || caches.match('./index.html')))
  );
});
