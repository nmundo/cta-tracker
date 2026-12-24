import adapter from '@sveltejs/adapter-vercel'
import { sveltekit } from '@sveltejs/kit/vite'
import tailwindcss from '@tailwindcss/vite'
import devtoolsJson from 'vite-plugin-devtools-json'
import { defineConfig } from 'vitest/config'
import { appVersion } from './scripts/app-version.js'

const production = process.env.NODE_ENV === 'production'

export default defineConfig({
	define: { __APP_VERSION__: JSON.stringify(appVersion()) },
	plugins: [
		tailwindcss(),
		sveltekit({
			// Cleveland, the closest Vercel region to Chicago's riders.
			adapter: adapter({ regions: ['cle1'] }),
			compilerOptions: { experimental: { async: true } },
			experimental: { remoteFunctions: true },
			inspector: true,
			paths: { base: production ? '/cta-tracker' : '' },
			// In development, the worker's offline copy of the page can hide the current one.
			serviceWorker: { register: production }
		}),
		devtoolsJson()
	],
	test: { include: ['src/**/*.test.ts'] }
})
