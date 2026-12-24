<script lang="ts">
	import Spinner from './Spinner.svelte'

	const {
		isFav,
		loading,
		toggleFav,
		refresh
	}: {
		isFav: boolean
		loading: boolean
		toggleFav: () => void
		refresh: () => void
	} = $props()
</script>

<div id="container">
	<button type="button" class="refresh-btn" title="Refresh" onclick={refresh}>
		<Spinner spin={loading}>
			<svg
				xmlns="http://www.w3.org/2000/svg"
				fill="none"
				viewBox="0 0 24 24"
				stroke-width="1.5"
				stroke="currentColor"
			>
				<!-- refresh icon -->
				<path
					stroke-linecap="round"
					stroke-linejoin="round"
					d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182m0-4.991v4.99"
				/>
			</svg>
		</Spinner>
	</button>

	<button
		type="button"
		class="favorite-btn"
		title={isFav ? 'Remove from favorites' : 'Add to favorites'}
		onclick={toggleFav}
	>
		{#if isFav}
			<!-- Crossed out bookmark -->
			<svg
				xmlns="http://www.w3.org/2000/svg"
				fill="none"
				viewBox="0 0 24 24"
				stroke-width="1.5"
				stroke="currentColor"
			>
				<path
					stroke-linecap="round"
					stroke-linejoin="round"
					d="m3 3 1.664 1.664M21 21l-1.5-1.5m-5.485-1.242L12 17.25 4.5 21V8.742m.164-4.078a2.15 2.15 0 0 1 1.743-1.342 48.507 48.507 0 0 1 11.186 0c1.1.128 1.907 1.077 1.907 2.185V19.5M4.664 4.664 19.5 19.5"
				/>
			</svg>
		{:else}
			<!-- bookmark outline -->
			<svg
				xmlns="http://www.w3.org/2000/svg"
				fill="none"
				viewBox="0 0 24 24"
				stroke-width="1.5"
				stroke="currentColor"
			>
				<path
					stroke-linecap="round"
					stroke-linejoin="round"
					d="M17.593 3.322c1.1.128 1.907 1.077 1.907 2.185V21L12 17.25 4.5 21V5.507c0-1.108.806-2.057 1.907-2.185a48.507 48.507 0 0 1 11.186 0Z"
				/>
			</svg>
		{/if}
	</button>
</div>

<style>
	/* Controls inside a glass panel use a fill, not another layer of glass. */
	#container {
		display: inline-flex;
		gap: 0.25rem;
		padding: 0.25rem;
		align-items: center;
		border-radius: 9999px;
		background: var(--control-fill);
		box-shadow: inset 0 1px 0 var(--glass-highlight);
	}

	button {
		display: inline-grid;
		place-items: center;
		width: 2.5rem;
		height: 2.5rem;
		border-radius: 9999px;
		color: var(--text);
		cursor: pointer;
		transition:
			background-color 0.2s ease,
			transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1);

		&:hover {
			background-color: var(--control-fill-hover);
		}

		/* Glass controls swell slightly under the finger. */
		&:active {
			transform: scale(1.08);
			background-color: var(--control-fill-hover);
		}

		svg {
			width: 22px;
			height: 22px;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		button:active {
			transform: none;
		}
	}
</style>
