/* Offline-Start: Mit Netz kommt immer die neueste Fassung vom Server, ohne Netz (oder nach 3 Sekunden) die Kopie vom Gerät.
   Neue Dateien der App in DATEIEN eintragen, test/pwa.test.js prüft das. */
'use strict';
const SPEICHER = 'wkp-v1';
const DATEIEN = ['./', 'index.html', 'style.css', 'vereine.js', 'planung.js', 'data.js', 'infos.js', 'kalender.js', 'pwa.js', 'app.js',
  'manifest.webmanifest', 'icons/wkp.svg', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];
const ADRESSEN = new Set(DATEIEN.map(d => new URL(d, self.registration.scope).href));

self.addEventListener('install', ev => {
  self.skipWaiting();
  ev.waitUntil(caches.open(SPEICHER).then(c => c.addAll(DATEIEN.map(d => new Request(d, { cache: 'reload' })))));
});
self.addEventListener('activate', ev => {
  // Andere Seiten unter derselben Adresse (github.io) haben eigene Speicher, deshalb nur alte wkp-Speicher löschen
  ev.waitUntil(caches.keys()
    .then(l => Promise.all(l.filter(k => k.startsWith('wkp-') && k !== SPEICHER).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', ev => {
  const url = new URL(ev.request.url); url.search = ''; url.hash = '';
  if (ev.request.method !== 'GET' || !ADRESSEN.has(url.href)) return;
  const netz = fetch(url.href, { cache: 'no-cache' }).then(async r => {
    if (r.ok) await (await caches.open(SPEICHER)).put(url.href, r.clone());
    return r;
  });
  ev.waitUntil(netz.catch(() => {}));
  ev.respondWith((async () => {
    const warten = new Promise(ok => setTimeout(ok, 3000));
    const r = await Promise.race([netz.catch(() => null), warten]);
    if (r?.ok) return r;
    return await (await caches.open(SPEICHER)).match(url.href) || netz;
  })());
});
