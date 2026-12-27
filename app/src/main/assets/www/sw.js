// Service Worker: hält alle Dateien der App offline bereit.
// Bei jeder Änderung an den Dateien die Versionsnummer erhöhen.
const CACHE = 'wurzelwerk-v29';

const FILES = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/app.css',
  './js/app.js',
  './js/store.js',
  './js/ui.js',
  './js/calc.js',
  './js/config.js',
  './js/qr.js',
  './js/share.js',
  './js/data/ratgeber.js',
  './js/data/survival.js',
  './js/reminders.js',
  './js/scanner.js',
  './js/update.js',
  './js/weather.js',
  './js/native.js',
  './js/data/kueche.js',
  './js/views/kueche.js',
  './js/views/blackout.js',
  './js/views/wetter.js',
  './js/views/willkommen.js',
  './js/views/warnungen.js',
  './js/nina.js',
  './js/utm.js',
  './js/nativesync.js',
  './js/sanitize.js',
  './js/views/datenschutz.js',
  './js/pegel.js',
  './js/views/pegel.js',
  './js/views/radio.js',
  './js/views/vorsorge.js',
  './js/views/lage.js',
  './js/views/draussen.js',
  './js/views/feedback.js',
  './js/i18n.js',
  './js/krypto.js',
  './js/web.js',
  './js/nav.js',
  './js/ean.js',
  './js/rescue.js',
  './js/views/kompass.js',
  './icons/apple-touch-icon.png',
  './i18n/en.json',
  './js/data/radio.js',
  './js/data/datenschutz.js',
  './js/data/kreise.js',
  './js/data/templates.js',
  './js/views/start.js',
  './js/views/vorrat.js',
  './js/views/rucksack.js',
  './js/views/reisen.js',
  './js/views/familie.js',
  './js/views/kinder.js',
  './js/views/einstellungen.js',
  './js/views/wissen.js',
  './js/views/sos.js',
  './js/views/import.js',
  './img/start.svg',
  './img/vorrat.svg',
  './img/rucksack.svg',
  './img/reisen.svg',
  './img/wissen.svg',
  './img/vorsorge.svg',
  './img/draussen.svg',
  './img/familie.svg',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
];

self.addEventListener('install', event => {
  // Beim Installieren alles frisch vom Server holen, nicht aus dem Browser-Cache
  event.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Zuerst aus dem Netz (damit Updates sofort ankommen), ohne Netz aus dem Cache.
// Antwortet das Netz nicht innerhalb von 3 Sekunden, wird ebenfalls der Cache genutzt.
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin || new URL(req.url).pathname.includes('/api/')) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const fromNet = fetch(req, { cache: 'no-cache' }).then(res => {
      if (res && res.ok) cache.put(req, res.clone());
      return res;
    });
    const timeout = new Promise(resolve => setTimeout(resolve, 3000));
    try {
      const res = await Promise.race([fromNet, timeout]);
      if (res) return res;
    } catch { /* offline */ }
    const cached = await cache.match(req, { ignoreSearch: true });
    if (cached) return cached;
    try { return await fromNet; } catch {
      return (await cache.match('./index.html')) || Response.error();
    }
  })());
});

self.addEventListener('message', event => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
});

// ---------- Erinnerungen im Hintergrund (Chrome/Android, installierte App) ----------
function kv(key, val) {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open('wurzelwerk', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('kv');
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const tx = open.result.transaction('kv', val === undefined ? 'readonly' : 'readwrite');
      const store = tx.objectStore('kv');
      const req = val === undefined ? store.get(key) : store.put(val, key);
      req.onsuccess = () => resolve(val === undefined ? req.result : undefined);
      req.onerror = () => reject(req.error);
    };
  });
}

async function remind() {
  if (!(await kv('enabled'))) return;
  const sched = (await kv('schedule')) || [];
  const sent = (await kv('sent')) || {};
  const t = new Date().toISOString().slice(0, 10);
  const fresh = sched.filter(e => e.date <= t && !sent[e.key]);
  if (!fresh.length) return;
  if (fresh.length > 3) {
    await self.registration.showNotification('Wurzelwerk', { body: `${fresh.length} Dinge stehen an: ${fresh.slice(0, 3).map(e => e.title).join(', ')} …`, icon: 'icons/icon-192.png', tag: 'ww-sammel', data: { url: './#/start' } });
  } else {
    for (const e of fresh) await self.registration.showNotification(e.title, { body: e.body, icon: 'icons/icon-192.png', tag: e.key, data: { url: './#/start' } });
  }
  fresh.forEach(e => { sent[e.key] = t; });
  await kv('sent', sent);
}

self.addEventListener('periodicsync', event => {
  if (event.tag === 'ww-reminders') event.waitUntil(remind());
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || './';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
      for (const c of list) { if ('focus' in c) { c.navigate(url); return c.focus(); } }
      return self.clients.openWindow(url);
    })
  );
});
