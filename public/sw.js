/* ClockUp — service worker.
   Garde l'interface (pages, scripts, icônes, police) pour ouvrir l'appli sans réseau.
   Les données (Firestore) ne passent pas par ici : Firebase gère lui-même leur copie hors ligne.
   Changer VERSION à chaque modification de ce fichier. */
const VERSION = 'clockup-1';
const SHELL = ['/', '/manifest.webmanifest', '/icons/icon-192.png', '/icons/favicon-32.png'];
const POLICES = ['fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(VERSION);
      try {
        const reponse = await fetch('/', { cache: 'no-store' });
        if (reponse.ok) {
          const html = await reponse.clone().text();
          await cache.put('/', reponse);
          const fichiers = [...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map((m) => m[1]);
          await Promise.all([...new Set([...SHELL.slice(1), ...fichiers])].map((u) => cache.add(u).catch(() => {})));
        }
      } catch {
        /* hors ligne pendant l'installation : on réessaiera */
      }
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const cle of await caches.keys()) if (cle !== VERSION) await caches.delete(cle);
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('fetch', (event) => {
  const requete = event.request;
  if (requete.method !== 'GET') return;
  const url = new URL(requete.url);
  const police = POLICES.includes(url.hostname);
  const local = url.origin === self.location.origin;
  if (!police && !local) return;
  if (local && !(requete.mode === 'navigate' || url.pathname.startsWith('/assets/') || url.pathname.startsWith('/icons/') || SHELL.includes(url.pathname))) return;

  event.respondWith(
    (async () => {
      const cache = await caches.open(VERSION);
      // Pages : réseau d'abord (pour avoir la dernière version), copie sinon.
      if (requete.mode === 'navigate') {
        try {
          const reponse = await fetch(requete);
          if (reponse.ok) await cache.put('/', reponse.clone());
          return reponse;
        } catch {
          return (await cache.match('/')) || Response.error();
        }
      }
      // Scripts, icônes, police : copie d'abord (ces fichiers ne changent pas de nom sans changer de contenu).
      const copie = await cache.match(requete);
      if (copie) return copie;
      try {
        const reponse = await fetch(requete);
        if (reponse.ok || reponse.type === 'opaque') await cache.put(requete, reponse.clone());
        return reponse;
      } catch {
        return Response.error();
      }
    })(),
  );
});
