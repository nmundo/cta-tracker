/// <reference types="@sveltejs/kit" />
/// <reference no-default-lib="true"/>
/// <reference lib="esnext" />
/// <reference lib="webworker" />

import { base, build, files, version } from '$service-worker'

const sw = self as unknown as ServiceWorkerGlobalScope

const CACHE = `cache-${version}`
const FONT_CACHE = 'fonts'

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
			for (const key of await caches.keys()) {
				if (key !== CACHE && key !== FONT_CACHE) await caches.delete(key)
			}
			await sw.clients.claim()
		})()
	)
})

sw.addEventListener('fetch', (event) => {
	const { request } = event
	if (request.method !== 'GET') return

	const url = new URL(request.url)

	// Google Fonts: cache-first, they never change for a given URL.
	if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
		event.respondWith(cacheFirst(FONT_CACHE, request))
		return
	}

	if (url.origin !== sw.location.origin) return

	// Static assets: always from the versioned cache.
	if (ASSETS.has(url.pathname)) {
		event.respondWith(cacheFirst(CACHE, request))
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

async function cacheFirst(cacheName: string, request: Request) {
	const cache = await caches.open(cacheName)
	const cached = await cache.match(request)
	if (cached) return cached
	const response = await fetch(request)
	if (response.ok || response.type === 'opaque') await cache.put(request, response.clone())
	return response
}
