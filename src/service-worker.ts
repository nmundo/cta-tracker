/// <reference types="@sveltejs/kit" />
/// <reference no-default-lib="true"/>
/// <reference lib="esnext" />
/// <reference lib="webworker" />

import { base, build, files, version } from '$service-worker'

const sw = self as unknown as ServiceWorkerGlobalScope

const CACHE = `cache-${version}`

// Built JS/CSS plus everything in /static. These paths already include the base path.
const ASSETS = new Set([...build, ...files])
const APP_SHELL = `${base}/`

sw.addEventListener('install', (event) => {
	event.waitUntil(
		(async () => {
			const cache = await caches.open(CACHE)
			await cache.addAll([...ASSETS])
			// Best effort: the page is server-rendered, so it can't be precached if offline at install.
			await cache.add(APP_SHELL).catch(() => {})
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

	// Page loads: network first so arrivals are fresh, fall back to the cached shell offline.
	if (request.mode === 'navigate') {
		event.respondWith(
			(async () => {
				const cache = await caches.open(CACHE)
				try {
					const response = await fetch(request)
					if (response.ok && url.pathname === APP_SHELL)
						await cache.put(APP_SHELL, response.clone())
					return response
				} catch {
					return (await cache.match(APP_SHELL)) ?? Response.error()
				}
			})()
		)
	}

	// Everything else (remote functions with live arrivals, analytics) goes straight to the network.
})

async function cacheFirst(request: Request) {
	const cache = await caches.open(CACHE)
	const cached = await cache.match(request)
	if (cached) return cached
	const response = await fetch(request)
	if (response.ok) await cache.put(request, response.clone())
	return response
}
