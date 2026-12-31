// App-Dateien: erst Netz, sonst Kopie. So kommt jede neue Version sofort an und die App läuft auch offline.
// Antwortet das Netz 3 Sekunden lang nicht, kommt die Kopie.
const C = 'symptide-1', GEDULD = 3000;
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(['/', '/app.css', '/sprache.js', '/englisch.js', '/zyklus.js', '/erinnern.js', '/wann.js', '/rueckblick.js', '/termin.js', '/daten.js', '/nacht.js', '/muster.js', '/suche.js', '/sterne.js', '/wissen.js', '/schwanger.js', '/tipps.js', '/krank.js', '/gesagt.js', '/tagebuch.js', '/bristol.js', '/fahrt.js', '/wellen.js', '/start.js', '/mond.js', '/himmel.js', '/bedingungen.js', '/store.js', '/melden.js', '/anmelden.js', '/schloss.js', '/app.js', '/inter.woff2', '/manifest.webmanifest', '/icon-192.png'])).then(() => skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(clients.claim()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/')) return;
  const kopie = async () => await caches.match(e.request, { ignoreSearch: true }) || (e.request.mode === 'navigate' ? await caches.match('/') : null);
  const netz = fetch(e.request).then(async r => {
    if (r.ok) { const k = r.clone(); await caches.open(C).then(c => c.put(e.request, k)).catch(() => {}); }
    return r;
  });
  e.waitUntil(netz.catch(() => {}));
  const warte = new Promise(f => setTimeout(f, GEDULD)).then(kopie);
  e.respondWith(Promise.race([netz.catch(async () => await kopie() || Response.error()), warte.then(k => k || netz)]).catch(() => Response.error()));
});
// Mitteilung zu einer Erinnerung. Safari verlangt, dass jede sichtbar wird, darum kommt auch ohne lesbaren Inhalt eine
self.addEventListener('push', e => {
  let d = {}; try { d = e.data.json(); } catch (_) {}
  // Der Knopf „Erledigt“ kommt nur, wenn der Server sagt, zu welcher Erinnerung und Uhrzeit die Mitteilung gehört
  const ziel = [d.ja, d.id, d.um, d.tag].every(x => typeof x === 'string' && x) ? { id: d.id, um: d.um, tag: d.tag } : null;
  e.waitUntil(registration.showNotification(d.titel || 'Symptide', { body: d.text || '', tag: d.art || 'erinnerung', renotify: true, icon: '/icon-192.png', ...(ziel && { data: ziel, actions: [{ action: 'erledigt', title: d.ja.slice(0, 30) }] }) }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  // „Erledigt“ (wo das Gerät Knöpfe zeigt, etwa Android): Die App hakt ab, sobald sie offen und entsperrt ist. Der Wunsch
  // geht nur als Nachricht an die App, nie über die Adresse: Die könnte jede fremde Seite verlinken
  const z = e.action === 'erledigt' && e.notification.data, was = z ? { art: 'erledigt', id: z.id, um: z.um, tag: z.tag } : 'erinnerung';
  e.waitUntil(clients.matchAll({ type: 'window' }).then(async l => { if (l.length) { l[0].postMessage(was); return l[0].focus(); } const neu = await clients.openWindow('/#erinnerung'); if (z) neu?.postMessage(was); }));
});
