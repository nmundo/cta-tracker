import { dev } from '$app/env'
import { page } from '$app/state'

/**
 * Starts Vercel Speed Insights. Call from the root layout.
 *
 * This does what `@vercel/speed-insights/sveltekit` does. That entry point imports `$app/stores`,
 * which SvelteKit 5 removed; switch back once a stable release supports SvelteKit 5.
 */
export const startSpeedInsights = () => {
	$effect(() => {
		if (typeof window === 'undefined') return

		// Initialize the queue if not already present
		if (!window.si) {
			window.si = function (...params: unknown[]) {
				// @ts-expect-error - siq is defined below
				window.siq = window.siq || []
				// @ts-expect-error - siq is defined above
				window.siq.push(params)
			}
		}

		// Determine the script source based on environment
		const basePath = import.meta.env.VITE_VERCEL_OBSERVABILITY_BASEPATH
		const scriptSrc = dev
			? 'https://va.vercel-scripts.com/v1/speed-insights/script.debug.js'
			: basePath
				? `${basePath}/speed-insights/script.js`
				: '/_vercel/speed-insights/script.js'

		// Load the Speed Insights script if not already loaded
		// @ts-expect-error - sil is a flag to track if script is loaded
		if (!window.sil) {
			// @ts-expect-error - sil is a flag to track if script is loaded
			window.sil = true

			const script = document.createElement('script')
			script.src = scriptSrc
			script.defer = true
			script.setAttribute('data-sdkn', '@vercel/speed-insights/sveltekit')
			script.setAttribute('data-sdkv', '2.1.1')

			// Set endpoint if basePath is available
			if (basePath) {
				script.setAttribute('data-endpoint', `${basePath}/speed-insights/vitals`)
			}

			// Add debug attribute in development mode
			if (dev) {
				script.setAttribute('data-debug', 'true')
			}

			document.head.appendChild(script)
		}
	})

	// Update route information when page changes
	$effect(() => {
		if (typeof window !== 'undefined' && page.route.id && window.si) {
			window.si('beforeSend', (event: { type: string; url: string; route?: string }) => {
				return {
					...event,
					route: page.route.id ?? undefined
				}
			})
		}
	})
}
