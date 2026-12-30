/* global self, caches, Request, URL, fetch */
const prefix = 'play-garden:' + self.registration.scope + ':'
const version = prefix + '__VERSION__'
const files = /* files */ []
const root = self.registration.scope

self.addEventListener('install', event => {
  event.waitUntil(caches.open(version).then(cache =>
    cache.addAll(files.map(path => new Request(new URL(path, root), { cache: 'reload' })))
  ))
})

// Let the previous session finish before switching versions.
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys()
    await Promise.all(keys.filter(key => key.startsWith(prefix) && key !== version)
      .map(key => caches.delete(key)))
    await self.clients.claim()
  })())
})

self.addEventListener('fetch', event => {
  const request = event.request
  if (request.method !== 'GET' || !request.url.startsWith(root)) return
  const key = request.mode === 'navigate' ? new URL('index.html', root).href : request.url
  event.respondWith(caches.open(version).then(async cache =>
    (await cache.match(key)) ?? fetch(request)
  ))
})
