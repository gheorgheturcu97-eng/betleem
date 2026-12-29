// Reverb online: 🔔 shows the notification "Ai fost programat" and opens the program when tapped.
// The page always comes fresh from the internet; only when there is no internet the last copy of the page opens
// (so the icon on the phone behaves like an app). 📴 Etapa 7: the page's own code (core/*.js, the icons, the Supabase library)
// is kept the same way, always fresh from the internet first, so the app also opens in a hall with no signal. No data is cached here.
const PAGE = 'reverb-page-v1';
self.addEventListener('install', () => self.skipWaiting());
const FILES = 'reverb-files-v1';
const codeFile = u => u.origin === self.location.origin ? /\.(js|mjs|css|svg|png|webmanifest|woff2)$/.test(u.pathname) && !u.pathname.includes('/telecomanda/')
  : u.hostname === 'cdn.jsdelivr.net' && u.pathname.includes('@supabase/');
self.addEventListener('fetch', e => {
  if (e.request.method === 'GET' && e.request.mode !== 'navigate') {
    const u = new URL(e.request.url); if (!codeFile(u)) return;
    e.respondWith(fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); caches.open(FILES).then(x => x.put(e.request, c)); } return r; })
      .catch(() => caches.match(e.request).then(r => r || Response.error())));
    return;
  }
  if (e.request.mode !== 'navigate') return;
  const home = new URL(e.request.url).pathname === new URL('./', self.registration.scope).pathname;   // only the app's own page is kept (not /telecomanda/)
  e.respondWith(fetch(e.request).then(r => { if (r.ok && home) { const c = r.clone(); caches.open(PAGE).then(x => x.put('./', c)); } return r; })
    .catch(() => home ? caches.match('./').then(r => r || Response.error()) : Response.error()));
});
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('push', e => {
  let d = {}; try { d = e.data.json(); } catch { d = { title: 'Reverb', body: e.data?.text() || '' }; }
  e.waitUntil(self.registration.showNotification(d.title || 'Reverb', { body: d.body || '', tag: d.tag, icon: 'icon-512.png', badge: 'icon-512.png', data: { url: d.url || './' } }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL(e.notification.data?.url || './', self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    const c = cs.find(x => x.url.startsWith(self.registration.scope)); if (c) { c.navigate(url); return c.focus(); }
    return self.clients.openWindow(url);
  }));
});
