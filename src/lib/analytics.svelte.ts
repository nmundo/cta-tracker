import { inject, pageview } from '@vercel/analytics'
import { dev } from '$app/env'
import { page } from '$app/state'

/**
 * Starts Vercel Web Analytics. Call from the root layout.
 *
 * This does what `@vercel/analytics/sveltekit` does. That entry point imports `$app/stores`,
 * which SvelteKit 3 removed; switch back once a stable release supports SvelteKit 3.
 */
export const startAnalytics = () => {
	$effect(() => {
		inject(
			{
				mode: dev ? 'development' : 'production',
				framework: 'sveltekit',
				disableAutoTrack: true,
				// Vercel sets these at build time.
				basePath: import.meta.env.VITE_VERCEL_OBSERVABILITY_BASEPATH
			},
			import.meta.env.VITE_VERCEL_OBSERVABILITY_CLIENT_CONFIG
		)
	})

	$effect(() => {
		if (page.route.id) pageview({ route: page.route.id, path: page.url.pathname })
	})
}
