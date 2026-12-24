<script lang="ts">
	import { injectSpeedInsights } from '@vercel/speed-insights/sveltekit-next'
	import '../app.css'
	import favicon from '#lib/assets/favicon.svg'
	import Footer from '#lib/components/Footer.svelte'
	import { startAnalytics } from '#lib/analytics.svelte.ts'

	let { children } = $props()

	startAnalytics()
	injectSpeedInsights()
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

{@render children?.()}
<Footer />
