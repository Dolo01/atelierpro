/* Neka Atelier — réception des notifications push (chargé par le service worker principal). */
/* Chiffre sur l'icône de l'appli (comme WhatsApp) : +1 à chaque notification reçue, même appli
   fermée. L'appli le recale sur le vrai nombre de non-lues à chaque ouverture (voir Shell.tsx).
   iPhone (appli sur l'écran d'accueil) et ordinateur : chiffre ; Android : le système met un point. */
const BADGE_CACHE = 'ap-badge';
async function readBadge() {
  try { const r = await (await caches.open(BADGE_CACHE)).match('/__badge'); return r ? parseInt(await r.text(), 10) || 0 : 0; } catch (e) { return 0; }
}
async function saveBadge(n) {
  try { await (await caches.open(BADGE_CACHE)).put('/__badge', new Response(String(n))); } catch (e) { /* ignoré */ }
}
// Chiffre sur l'icône : seulement à la réception d'une notification (appli fermée).
// Quand l'appli est ouverte, c'est elle qui l'affiche : appeler l'API ici à chaque message bloquait la page.
async function writeBadge(n) {
  await saveBadge(n);
  try {
    if (n > 0 && self.navigator.setAppBadge) await self.navigator.setAppBadge(n);
    else if (self.navigator.clearAppBadge) await self.navigator.clearAppBadge();
  } catch (e) { /* non pris en charge */ }
}

self.addEventListener('push', (event) => {
  let d = {};
  try { d = event.data ? event.data.json() : {}; } catch (e) { d = { body: event.data ? event.data.text() : '' }; }
  event.waitUntil((async () => {
    const n = typeof d.badge === 'number' ? d.badge : (await readBadge()) + 1;
    await writeBadge(n);
    // l'ancien nom envoyé par le serveur est remplacé par le nouveau
    await self.registration.showNotification(d.title && d.title !== 'AtelierPro' ? d.title : 'Neka Atelier', {
      body: d.body || 'Vous avez une nouvelle notification',
      icon: '/pwa-192.png',
      badge: '/badge-96.png',
      tag: d.tag || undefined,
      data: { url: d.url || '/' }
    });
  })());
});

/* L'appli envoie le vrai nombre de non-lues */
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'ap-badge') event.waitUntil(saveBadge(Math.max(0, event.data.count | 0)));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || '/';
  event.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const w of wins) {
      if ('focus' in w) {
        try { await w.navigate(url); } catch (e) { /* page d'une autre origine */ }
        return w.focus();
      }
    }
    return self.clients.openWindow(url);
  })());
});
