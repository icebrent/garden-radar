import { createHash } from 'node:crypto'
import { readdir, readFile, writeFile } from 'node:fs/promises'
import { join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const outputDirUrl = new URL('../dist/', import.meta.url)
const outputDir = fileURLToPath(outputDirUrl)

async function collect(directory) {
  const entries = await readdir(directory, { withFileTypes: true })
  const files = []
  for (const entry of entries) {
    const path = join(directory, entry.name)
    if (entry.isDirectory()) files.push(...await collect(path))
    else if (entry.name !== 'sw.js' && !entry.name.endsWith('.map')) files.push(path)
  }
  return files
}

const files = await collect(outputDir)
const revision = createHash('sha256')
for (const file of files.sort()) revision.update(relative(outputDir, file)).update(await readFile(file))
const version = revision.digest('hex').slice(0, 12)
const urls = files.map(file => `/${relative(outputDir, file).split(sep).join('/')}`)

const serviceWorker = `const VERSION = ${JSON.stringify(version)}
const CACHE_PREFIX = 'garden-radar-static-'
const CACHE_NAME = CACHE_PREFIX + VERSION
const APP_SHELL = ${JSON.stringify(urls)}

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(APP_SHELL)))
})

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME).map(key => caches.delete(key)))).then(() => self.clients.claim()))
})

self.addEventListener('message', event => {
  if (event.data?.type === 'SKIP_WAITING') self.skipWaiting()
})

self.addEventListener('fetch', event => {
  const request = event.request
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return
  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).catch(() => caches.match('/index.html')))
    return
  }
  event.respondWith(caches.match(request).then(cached => cached || fetch(request)))
})
`

await writeFile(new URL('sw.js', outputDirUrl), serviceWorker)
console.log(`PWA service worker generated: garden-radar-static-${version} (${urls.length} precached files)`)
