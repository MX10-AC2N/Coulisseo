// Service worker : l'application fonctionne hors connexion après une première visite.
// Pages : réseau d'abord (dernière version), cache en secours.
// Fichiers statiques (JS, CSS, icônes, polices) : cache d'abord.
// __VERSION__ est remplacé à chaque build (vite.config.ts) : une nouvelle version
// est proposée à l'utilisateur, qui choisit de la charger (bandeau « mise à jour »).
const CACHE = 'coulisseo-__VERSION__';
const BASE = self.registration.scope;

/** Ressources précachées. addAll échoue en bloc si une seule manque : on les met une par une. */
const PRECACHE = [BASE, BASE + 'manifest.webmanifest', BASE + 'icon-192.png', BASE + 'mark.svg'];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches
      .open(CACHE)
      .then((c) => Promise.allSettled(PRECACHE.map((url) => c.add(url))))
      // Pas de skipWaiting ici : la nouvelle version attend que l'utilisateur
      // l'accepte (bouton « Recharger » du bandeau), pour ne pas couper une saisie
      // en cours. C'est le message SKIP_WAITING qui débloque l'activation.
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

/** L'utilisateur a demandé la mise à jour : on active le worker en attente. */
self.addEventListener('message', (e) => {
  if (e.data && e.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then((res) => {
          const copie = res.clone();
          caches.open(CACHE).then((c) => c.put(BASE, copie));
          return res;
        })
        .catch(() => caches.match(BASE))
    );
    return;
  }

  if (url.href.startsWith(BASE)) {
    e.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            if (res.ok || res.type === 'opaque') {
              const copie = res.clone();
              caches.open(CACHE).then((c) => c.put(req, copie));
            }
            return res;
          })
      )
    );
  }
});
