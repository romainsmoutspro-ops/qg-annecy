// Le QG : service worker de l'appli installée.
// But : que l'appli s'ouvre même avec un mauvais réseau en montagne.
// - Nos fichiers (page, scripts, photo du hero, icônes) : réseau d'abord, pour qu'une mise à
//   jour poussée sur Netlify arrive tout de suite ; le cache ne sert que si le réseau ne
//   répond pas en 4 secondes ou est coupé.
// - Bibliothèques versionnées (unpkg, jsdelivr) et polices Google : cache d'abord.
// - Tout le reste (Supabase, tuiles de la carte, météo) ne passe jamais par ce cache :
//   les données partagées viennent toujours de la base.
const VERSION = 4; // à augmenter à chaque mise en ligne qui doit arriver sur tous les téléphones
const CACHE = 'le-qg-v' + VERSION;
const SHELL = ['./', 'index.html', 'qg-logic.js', 'qg-media.js', 'qg-app.js', 'qg-store.js', 'manifest.webmanifest', 'icons/icon-192.png'];
const CDN = ['https://unpkg.com/', 'https://cdn.jsdelivr.net/', 'https://fonts.googleapis.com/', 'https://fonts.gstatic.com/'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

// Mise à jour : on vide les anciens caches, on prend la main sur les pages ouvertes, puis on
// demande à chaque page sa version.
// - Pas de réponse : la page vient d'une ancienne version (avant la v3), qui ne sait pas se
//   recharger seule. On la recharge.
// - Version plus ancienne que ce service worker : on lui dit de se recharger ; elle attend un
//   moment calme (pas de formulaire ouvert) pour le faire (voir __qgSafeReload dans qg-app.js).
// - Version à jour : rien à faire.
function askVersion(client) {
  return new Promise((resolve) => {
    try {
      const ch = new MessageChannel();
      const t = setTimeout(() => resolve(0), 1500);
      ch.port1.onmessage = (ev) => { clearTimeout(t); resolve((ev.data && ev.data.version) || 0); };
      client.postMessage({ type: 'qg-version?' }, [ch.port2]);
    } catch (x) { resolve(0); }
  });
}
function reloadOldPages() {
  return self.clients.matchAll({ type: 'window' }).then((list) => Promise.all(list.map((c) => askVersion(c).then((v) => {
    if (v >= VERSION) return null;
    if (v > 0) { try { c.postMessage({ type: 'qg-reload', version: VERSION }); } catch (x) { /* rien */ } return null; }
    return 'navigate' in c ? c.navigate(c.url).catch(() => null) : null;
  }))));
}

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
      .then(() => reloadOldPages())
      .catch(() => null)
  );
});

function store(req, res) {
  if (res && (res.ok || res.type === 'opaque')) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
  return res;
}

function networkFirst(req) {
  const fromCache = () => caches.match(req, { ignoreSearch: true })
    .then((hit) => hit || (req.mode === 'navigate' ? caches.match('./') : undefined));
  return new Promise((resolve, reject) => {
    let settled = false;
    const finish = (res) => { if (!settled && res) { settled = true; resolve(res); } };
    const net = fetch(req).then((res) => store(req, res));
    // Réseau trop lent : on sert la copie en cache si elle existe, sinon on attend le réseau.
    const timer = setTimeout(() => fromCache().then(finish), 4000);
    net.then((res) => { clearTimeout(timer); finish(res); })
      .catch(() => { clearTimeout(timer); fromCache().then((hit) => { if (hit) finish(hit); else if (!settled) reject(new Error('hors ligne')); }); });
  });
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === self.location.origin) { e.respondWith(networkFirst(req)); return; }
  if (CDN.some((p) => req.url.startsWith(p))) {
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => store(req, res))));
  }
});

// Notifications : affichage à la réception, ouverture de l'appli au toucher.
self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) { d = { body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || 'Le QG', {
    body: d.body || '',
    icon: 'icons/icon-192.png',
    badge: 'icons/badge-96.png',
    tag: d.tag || undefined,
    data: { url: d.url || './' }
  }));
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || './', self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
    for (const c of list) {
      if (c.url.indexOf(self.registration.scope) !== 0 || !('focus' in c)) continue;
      // Appli déjà ouverte : on l'amène au premier plan, et sur le bon écran si la notification en indique un.
      return c.focus().then((w) => (url.indexOf('?') > -1 && w && 'navigate' in w) ? w.navigate(url) : w);
    }
    return self.clients.openWindow(url);
  }));
});
