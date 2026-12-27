/* erro.life Service Worker —— 静态资源预缓存 / 二次访问几乎零请求 */
const VERSION = 'erro-v1';
const SHELL = 'shell-' + VERSION;
const RUNTIME = 'rt-' + VERSION;

/* 首屏必需资源，安装时预缓存（单个失败不影响整体） */
const PRECACHE = [
  '/',
  '/css/style.css',
  '/css/custom.css',
  '/js/app.js',
  '/js/custom.js',
  '/libs/jquery/jquery.min.js',
  '/libs/fontawesome/css/fa-subset.css',
  '/libs/fontawesome/webfonts/fa-solid-900-subset.woff2',
  '/libs/fontawesome/webfonts/fa-brands-400-subset.woff2',
  '/images/logo.png',
  '/images/icons/favicon-32x32.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(SHELL);
    await Promise.all(PRECACHE.map((u) =>
      c.add(new Request(u, { cache: 'reload' })).catch(() => {})
    ));
    self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== SHELL && k !== RUNTIME).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

const STATIC_RE = /\.(?:css|js|mjs|woff2?|ttf|eot|png|jpe?g|webp|avif|gif|svg|ico)$/i;

async function networkFirst(req) {
  const cache = await caches.open(SHELL);
  try {
    const res = await Promise.race([
      fetch(req),
      new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 4000))
    ]);
    if (res && res.ok) cache.put(req, res.clone());
    return res;
  } catch (err) {
    const hit = (await cache.match(req)) || (await cache.match('/'));
    if (hit) return hit;
    throw err;
  }
}

async function staleWhileRevalidate(req) {
  const cache = await caches.open(RUNTIME);
  const hit = await cache.match(req);
  const net = fetch(req).then((res) => {
    if (res && res.ok) cache.put(req, res.clone());
    return res;
  }).catch(() => null);
  return hit || (await net) || fetch(req);
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;          // 第三方（leancloud 等）不接管
  if (url.pathname === '/sw.js') return;

  if (req.mode === 'navigate') {
    e.respondWith(networkFirst(req));
    return;
  }
  if (STATIC_RE.test(url.pathname)) {
    e.respondWith(staleWhileRevalidate(req));
  }
});
