<script lang="ts">
	import { flip } from 'svelte/animate'
	import StationLogo from './StationLogo.svelte'
	import type { Favorites } from '#lib/favorites.svelte.ts'

	const { favorites, onSelect }: { favorites: Favorites; onSelect: (staId: string) => void } =
		$props()

	// Fade whichever edge has more favorites scrolled out of view.
	let scrollLeft = $state(0)
	let viewWidth = $state(0)
	let contentWidth = $state(0)
	const fadeLeft = $derived(scrollLeft > 0)
	const fadeRight = $derived(scrollLeft < contentWidth - viewWidth - 1)
</script>

<div class="card favorites-card">
	{#if !favorites.loaded}
		<!-- Saved favorites load after mount; render nothing until then to avoid flashing the empty state. -->
	{:else if favorites.list.length === 0}
		<p class="empty-state">Tap the bookmark on a station to keep it here.</p>
	{:else}
		<!-- Fade the edges with a mask rather than an overlay, so the glass behind shows through. -->
		<div
			class={[
				'favorites-scroll overflow-x-auto',
				{ 'fade-left': fadeLeft, 'fade-right': fadeRight }
			]}
			bind:clientWidth={viewWidth}
			onscroll={(e) => (scrollLeft = e.currentTarget.scrollLeft)}
		>
			<div
				class="favorites-container flex w-max min-w-full flex-nowrap space-x-3 p-2"
				bind:clientWidth={contentWidth}
			>
				{#each favorites.list as { staId, staNm, lines } (staId)}
					<div animate:flip={{ duration: 300 }}>
						<StationLogo {staNm} {lines} changeStation={() => onSelect(staId)} />
					</div>
				{/each}
			</div>
		</div>
	{/if}
</div>

<style>
	.favorites-card {
		height: 152px;
	}
	.favorites-scroll {
		--fade-l: 0px;
		--fade-r: 0px;
		mask-image: linear-gradient(
			to right,
			transparent 0,
			#000 var(--fade-l),
			#000 calc(100% - var(--fade-r)),
			transparent 100%
		);
		scrollbar-width: none;
		&.fade-left {
			--fade-l: 3rem;
		}
		&.fade-right {
			--fade-r: 3rem;
		}
	}
</style>
