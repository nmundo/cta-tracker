import { version } from '$app/env'
import { assets, immutable } from '$app/manifest'
import { resolve } from '$app/paths'
import { self as sw } from '$app/service-worker'

const CACHE = `cache-${version}`

const APP_SHELL = resolve('/')

// Built JS/CSS plus everything in /static. The manifest's paths are relative to the base path.
const ASSETS = new Set<string>([...immutable, ...assets].map(({ path }) => APP_SHELL + path))

sw.addEventListener('install', (event) => {
	event.waitUntil(
		(async () => {
			const cache = await caches.open(CACHE)
			await cache.addAll([APP_SHELL, ...ASSETS])
			await sw.skipWaiting()
		})()
	)
})

sw.addEventListener('activate', (event) => {
	event.waitUntil(
		(async () => {
			// Drops old versions, and the Google Fonts cache from before the app used the system font.
			for (const key of await caches.keys()) {
				if (key !== CACHE) await caches.delete(key)
			}
			await sw.clients.claim()
		})()
	)
})

sw.addEventListener('fetch', (event) => {
	const { request } = event
	if (request.method !== 'GET') return

	const url = new URL(request.url)

	if (url.origin !== sw.location.origin) return

	// Static assets: always from the versioned cache.
	if (ASSETS.has(url.pathname)) {
		event.respondWith(cacheFirst(request))
		return
	}

	// The page: from the cache too, so it opens without waiting for the network. It holds no live
	// data. After a deploy, the new worker caches the new page and the next visit shows it.
	if (request.mode === 'navigate' && url.pathname === APP_SHELL) {
		event.respondWith(cacheFirst(APP_SHELL))
		return
	}

	// Everything else (remote functions with live arrivals, analytics) goes straight to the network.
})

async function cacheFirst(request: Request | string) {
	const cache = await caches.open(CACHE)
	const cached = await cache.match(request)
	if (cached) return cached
	const response = await fetch(request)
	if (response.ok) await cache.put(request, response.clone())
	return response
}
