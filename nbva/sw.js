// NBVA service worker: lets the site install as an app and open even with a weak connection.
// It keeps copies of the site's own files only. Marks, fees, names and sign-in always come live from the internet and are never stored here.
const V = 'nbva-v1';
const SHELL = ['./', 'index.html', 'app.js', 'config.js', 'logo.jpg', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
const CDN = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js';   // pinned version, so a stored copy never goes stale

self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => Promise.all(SHELL.map(u => c.add(new Request(u, { cache: 'reload' })).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  if (r.url === CDN) {   // the sign-in and database library: stored after the first visit
    e.respondWith(caches.match(r).then(hit => hit || fetch(r).then(x => { const cp = x.clone(); caches.open(V).then(c => c.put(r, cp)); return x; })));
    return;
  }
  if (new URL(r.url).origin !== location.origin) return;   // Supabase, student photos and everything else go straight to the network
  // the site's own files: newest from the network when online, the stored copy when offline
  e.respondWith(fetch(r).then(x => { if (x.ok) { const cp = x.clone(); caches.open(V).then(c => c.put(r, cp)); } return x; })
    .catch(() => caches.match(r).then(hit => hit || (r.mode === 'navigate' ? caches.match('index.html') : Response.error()))));
});
