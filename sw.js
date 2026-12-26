/* Funciona sin internet: guarda la app en el celular la primera vez que se abre. */
const VERSION = 'pruebas-v1';
const ARCHIVOS = ['./', 'index.html', 'css/app.css', 'js/datos.js', 'js/db.js', 'js/diagrama.js', 'js/pdf.js', 'js/app.js', 'manifest.webmanifest',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png',
  'vendor/jspdf.umd.min.js', 'vendor/jspdf.plugin.autotable.min.js', 'vendor/pdf-lib.min.js', 'fonts/DejaVuSans.ttf', 'fonts/DejaVuSans-Bold.ttf'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(VERSION).then((c) => c.addAll(ARCHIVOS)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Fuentes de Google: se guardan la primera vez
  if (/fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) {
    e.respondWith(caches.open(VERSION + '-fuentes').then((c) => c.match(req).then((r) => r || fetch(req).then((res) => { c.put(req, res.clone()); return res; }).catch(() => r))));
    return;
  }
  if (url.origin !== location.origin) return;
  // Responde con lo guardado (rápido y sin internet) y actualiza en segundo plano
  e.respondWith(caches.open(VERSION).then((c) => c.match(req, { ignoreSearch: true }).then((r) => {
    const red = fetch(req).then((res) => { if (res.ok) c.put(req, res.clone()); return res; }).catch(() => r || c.match('index.html'));
    if (r) { e.waitUntil(red.catch(() => {})); return r; }
    return red;
  })));
});
