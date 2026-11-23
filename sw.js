// Service Worker: JS/CSS network-first 真缓存
// - 在线时总是返回最新文件，同时写入缓存（断网时回退，不再是死代码）
// - HTML 与 /api/ 不拦截：入口页永远最新、接口必须走网络
// - CACHE_VERSION 变更后旧缓存自动清理
const CACHE_VERSION = 'v18';
const CACHE_NAME = `play-cache-${CACHE_VERSION}`;

self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  // 只拦截同源静态 JS/CSS（不拦 /api/，接口必须走网络）
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/')) return;
  if (!/\.(js|css)$/.test(url.pathname)) return;

  event.respondWith(
    fetch(event.request)
      .then((response) => {
        // 成功响应写入缓存，供断网回退（opaque/异常响应不缓存）
        if (response && response.ok && response.type === 'basic') {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        }
        return response;
      })
      .catch(() => {
        // 网络失败时回退到缓存
        return caches.match(event.request).then((hit) => hit || Response.error());
      })
  );
});
