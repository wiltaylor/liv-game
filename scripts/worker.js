/* global self, caches, Request, URL, fetch */
const prefix = 'play-garden:' + self.registration.scope + ':'
const version = prefix + '__VERSION__'
const files = /* files */ []
const root = self.registration.scope

async function previousCaches() {
  const keys = await caches.keys()
  return keys.filter(key => key.startsWith(prefix) && key !== version)
}

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(version)
    await cache.addAll(files.map(path => new Request(new URL(path, root), { cache: 'reload' })))

    // An open window may still be loading a previous index.html during the
    // handover. Preserve its referenced bundles, without accumulating older
    // generations of scripts, images or sounds.
    for (const key of await previousCaches()) {
      const old = await caches.open(key)
      const index = await (await old.match(new URL('index.html', root)))?.text()
      for (const request of await old.keys()) {
        if (!request.url.startsWith(root + 'assets/') || await cache.match(request)) continue
        if (index && !index.includes(request.url.slice(root.length))) continue
        const bundle = await old.match(request)
        if (bundle) await cache.put(request, bundle)
      }
    }
    // Only fully cached releases take over. Existing games keep running
    // until a parent taps Update on the menu or reopens the app.
    await self.skipWaiting()
  })())
})

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    await Promise.all((await previousCaches()).map(key => caches.delete(key)))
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
