// Only packaged files may enter the cache. Workspace reads and writes always go directly to disk.
const prefix = 'shanyu-shell:' + self.registration.scope + ':'
const cacheName = prefix + 'd22eec904537'
const files = ["index.html","manifest.webmanifest","assets/peak.svg","assets/index-BuQ3wFkK.css","assets/index-BnAAZk9f.js"]
const links = new Set(files.map((path) => new URL(path, self.registration.scope).href))
const indexURL = new URL('./index.html', self.registration.scope).href
self.addEventListener('install', (event) =>
  event.waitUntil(
    caches
      .open(cacheName)
      .then(async (cache) => {
        await cache.addAll([...links])
        // The local server's bridge is unavailable when serving a cached navigation.
        const index = await cache.match(indexURL)
        if (index.headers.has('X-Workbench-Local')) {
          const html = (await index.text()).replace('<meta name="shanyu-local-bridge" content="1">', '')
          await cache.put(indexURL, new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } }))
        }
      })
      .then(() => self.skipWaiting()),
  ),
)
self.addEventListener('activate', (event) =>
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys()) {
        if (name.startsWith(prefix) && name !== cacheName) await caches.delete(name)
      }
      await self.clients.claim()
    })(),
  ),
)
self.addEventListener('fetch', (event) => {
  const r = event.request
  const url = new URL(r.url)
  if (r.method !== 'GET' || url.pathname.includes('/__ws__/')) return
  url.search = ''
  url.hash = ''
  const key = r.mode === 'navigate' && url.href === self.registration.scope ? indexURL : url.href
  if (!links.has(key)) return
  event.respondWith(fetch(r).catch(() => caches.match(key, { cacheName })))
})
