// فُقاعة — العمل بدون إنترنت + استقبال الصور المشاركة
const CACHE = 'fuqaa-v11';
const SHELL = ['./', './index.html', './config.js', './manifest.webmanifest', './icon-192.png', './icon-512.png', './privacy.html', './terms.html', './about.html', './guide-key.html'];
const CDN = ['cdnjs.cloudflare.com', 'fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== 'fuqaa-share').map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  // صور جاية من زر "مشاركة" في الجوال
  if (req.method === 'POST' && url.origin === location.origin && url.pathname.endsWith('/share-target')) {
    e.respondWith((async () => {
      const fd = await req.formData(), files = fd.getAll('images').filter(f => f && f.size);
      const c = await caches.open('fuqaa-share');
      for (const k of await c.keys()) await c.delete(k);
      let i = 0;
      for (const f of files) await c.put(new Request(`./shared/${String(i++).padStart(3, '0')}`), new Response(f, { headers: { 'content-type': f.type || 'image/jpeg' } }));
      return Response.redirect(`./?share=${files.length}`, 303);
    })());
    return;
  }
  if (req.method !== 'GET') return;
  if (url.origin === location.origin) {
    e.respondWith(fetch(req).then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put(req, copy)); return r; })
      .catch(() => caches.match(req).then(r => r || caches.match('./index.html'))));
    return;
  }
  if (CDN.includes(url.hostname)) {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => {
      const copy = r.clone(); caches.open(CACHE).then(c => c.put(req, copy)); return r;
    })));
  }
});
