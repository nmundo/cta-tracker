<script lang="ts">
	import type { Snippet } from 'svelte'

	const { children, spin }: { children: Snippet; spin: boolean } = $props()

	// Starts as soon as `spin` turns on. When it turns off, keep going until the current
	// turn completes, so the icon always comes to rest upright instead of snapping back.
	let spinning = $state(false)

	$effect(() => {
		if (spin) spinning = true
	})
</script>

<div
	class={{ spinning }}
	onanimationiteration={() => {
		if (!spin) spinning = false
	}}
>
	{@render children()}
</div>

<style>
	div {
		display: inline-flex;
	}

	.spinning {
		animation: spin 1s linear infinite;
	}

	@keyframes spin {
		to {
			transform: rotate(360deg);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.spinning {
			animation-duration: 3s;
		}
	}
</style>
