<script lang="ts">
	import { LINES } from '$lib/constants'

	const {
		data,
		onSelect,
		closedIds = new Set()
	}: { data: StationStop[]; onSelect: (item: string) => void; closedIds?: Set<string> } = $props()

	let query = $state('')
	let suggestions = $state<StationStop[]>([])
	let activeIndex = $state(-1)
	let showSuggestions = $state(false)
	let debounceTimeout: ReturnType<typeof setTimeout>
	let containerRef: HTMLDivElement | undefined = $state()
	let containerWidth = $state(0)
	let inputRef: HTMLInputElement | undefined = $state()

	// The dropdown is absolutely positioned in .search-wrapper and lined up under the
	// search box. Re-read whenever the box resizes so it follows layout changes.
	const dropdownLeft = $derived(containerWidth && containerRef ? containerRef.offsetLeft : 0)

	const handleInput = (e: Event) => {
		const value = (e.target as HTMLInputElement).value
		query = value
		clearTimeout(debounceTimeout)

		debounceTimeout = setTimeout(() => {
			if (value.trim().length === 0) {
				suggestions = []
				showSuggestions = false
				activeIndex = -1
				return
			}
			suggestions = data.filter((item) =>
				item.station_descriptive_name.toLowerCase().includes(value.toLowerCase())
			)
			showSuggestions = suggestions.length > 0
			activeIndex = -1
		}, 200)
	}

	const handleKeydown = (e: KeyboardEvent) => {
		if (!showSuggestions && e.key === 'ArrowDown' && suggestions.length > 0) {
			showSuggestions = true
			activeIndex = 0
			e.preventDefault()
			return
		}

		const actions: Record<string, () => void> = {
			ArrowDown: () => {
				if (showSuggestions && suggestions.length > 0) {
					activeIndex = (activeIndex + 1) % suggestions.length
					e.preventDefault()
				}
			},
			ArrowUp: () => {
				if (showSuggestions && suggestions.length > 0) {
					activeIndex = (activeIndex - 1 + suggestions.length) % suggestions.length
					e.preventDefault()
				}
			},
			Home: () => {
				if (showSuggestions && suggestions.length > 0) {
					activeIndex = 0
					e.preventDefault()
				}
			},
			End: () => {
				if (showSuggestions && suggestions.length > 0) {
					activeIndex = suggestions.length - 1
					e.preventDefault()
				}
			},
			Enter: () => {
				if (showSuggestions && activeIndex >= 0 && suggestions[activeIndex]) {
					e.preventDefault()
					selectSuggestion(suggestions[activeIndex])
				}
			},
			Escape: () => {
				if (showSuggestions) {
					showSuggestions = false
					activeIndex = -1
					e.preventDefault()
				}
			}
		}

		if (actions[e.key]) {
			actions[e.key]()
		}
	}

	const selectSuggestion = (item: StationStop) => {
		query = item.station_descriptive_name
		showSuggestions = false
		suggestions = []
		activeIndex = -1
		// Move focus back to input (helps screen reader context)
		inputRef?.focus()
		onSelect(item.map_id)
	}

	const clearQuery = () => {
		query = ''
		suggestions = []
		showSuggestions = false
		activeIndex = -1
		inputRef?.focus()
	}

	const getNearestStation = (lat: number, lon: number) => {
		let nearest = null
		let nearestDist = Infinity

		for (const st of data) {
			if (!st.latitude || !st.longitude) continue
			const dLat = ((st.latitude - lat) * Math.PI) / 180
			const dLon = ((st.longitude - lon) * Math.PI) / 180
			const a =
				Math.sin(dLat / 2) ** 2 +
				Math.cos((lat * Math.PI) / 180) *
					Math.cos((st.latitude * Math.PI) / 180) *
					Math.sin(dLon / 2) ** 2
			const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
			const dist = 6371 * c // km

			if (dist < nearestDist) {
				nearestDist = dist
				nearest = st
			}
		}
		return nearest
	}

	const locateUser = () => {
		if (!navigator.geolocation) {
			alert('Geolocation not supported.')
			return
		}

		navigator.geolocation.getCurrentPosition(
			(pos) => {
				const { latitude, longitude } = pos.coords
				const nearest = getNearestStation(latitude, longitude)
				if (nearest) {
					selectSuggestion(nearest)
				}
			},
			() => alert('Unable to retrieve your location.')
		)
	}
</script>

<div class="search-wrapper flex items-center gap-3">
	<div
		class="search-container relative"
		bind:this={containerRef}
		bind:clientWidth={containerWidth}
		role="search"
	>
		<label for="search-input" id="search-label" class="sr-only">Search for CTA station</label>

		<svg
			class="search-icon pointer-events-none absolute left-4"
			xmlns="http://www.w3.org/2000/svg"
			fill="none"
			viewBox="0 0 24 24"
			stroke="currentColor"
			stroke-width="2"
			aria-hidden="true"
		>
			<path
				stroke-linecap="round"
				stroke-linejoin="round"
				d="M21 21l-4.35-4.35m0 0A7.5 7.5 0 1110.5 3a7.5 7.5 0 016.15 13.65z"
			/>
		</svg>

		<input
			id="search-input"
			type="text"
			bind:value={query}
			oninput={handleInput}
			onkeydown={handleKeydown}
			onblur={() => {
				// Options are picked on mousedown, which fires before blur, so closing here is safe.
				showSuggestions = false
				activeIndex = -1
			}}
			onfocus={() => {
				if (suggestions.length > 0) showSuggestions = true
			}}
			placeholder="Search for a station..."
			class="glass-input pr-12 pl-12"
			autocomplete="off"
			aria-autocomplete="list"
			aria-controls="suggestions-list"
			aria-expanded={showSuggestions}
			aria-labelledby="search-label"
			aria-haspopup="listbox"
			aria-activedescendant={activeIndex >= 0 && suggestions[activeIndex]
				? `suggestion-${suggestions[activeIndex].map_id}`
				: undefined}
			role="combobox"
			bind:this={inputRef}
		/>

		{#if query.length > 0}
			<button
				type="button"
				class="clear-button absolute right-4"
				onclick={clearQuery}
				aria-label="Clear search"
			>
				<svg
					xmlns="http://www.w3.org/2000/svg"
					class="h-5 w-5"
					fill="none"
					viewBox="0 0 24 24"
					stroke="currentColor"
					stroke-width="2"
				>
					<path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
				</svg>
			</button>
		{/if}
	</div>
	<div class="btn-container">
		<button
			class="location-btn"
			onclick={locateUser}
			type="button"
			aria-label="Use my location to find the nearest station"
			title="Use my location"
		>
			<svg
				xmlns="http://www.w3.org/2000/svg"
				fill="none"
				viewBox="0 0 24 24"
				stroke-width="1.5"
				stroke="currentColor"
				class="size-6"
			>
				<path
					stroke-linecap="round"
					stroke-linejoin="round"
					d="M15 10.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z"
				/>
				<path
					stroke-linecap="round"
					stroke-linejoin="round"
					d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1 1 15 0Z"
				/>
			</svg>
		</button>
	</div>

	{#if showSuggestions}
		<ul
			id="suggestions-list"
			class="suggestions-list"
			role="listbox"
			aria-labelledby="search-label"
			style="left: {dropdownLeft}px; width: {containerWidth}px"
		>
			{#each suggestions as suggestion, i (suggestion.map_id)}
				<li
					id={'suggestion-' + suggestion.map_id}
					class="suggestion-item {i === activeIndex ? 'active' : ''}"
					onmousedown={() => selectSuggestion(suggestion)}
					onmouseover={() => (activeIndex = i)}
					onfocus={() => (activeIndex = i)}
					role="option"
					aria-selected={i === activeIndex}
				>
					<div class="flex w-full items-center justify-between">
						<div class="flex flex-col">
							<span class="station-name">
								{suggestion.station_name}
								{#if closedIds.has(suggestion.map_id)}
									<span class="closed-badge">Closed</span>
								{/if}
							</span>
							<span class="station-branches">{suggestion.branches}</span>
						</div>

						<div class="line-colors flex gap-1" aria-hidden="true">
							{#each suggestion.lines as line (line)}
								<div
									class="h-3 w-3 rounded-full"
									style="background-color: {LINES[line as LineKey].hex};"
									title={LINES[line as LineKey].name}
								></div>
							{/each}
						</div>
					</div>
				</li>
			{/each}
		</ul>
	{/if}

	<!-- SR-only live region for announcement of suggestions -->
	<div class="sr-only" role="status" aria-live="polite">
		{#if showSuggestions}
			{suggestions.length} {suggestions.length === 1 ? 'result' : 'results'} available
		{:else if query.length > 0}
			No results
		{/if}
	</div>
</div>

<style>
	.closed-badge {
		margin-left: 0.375rem;
		padding: 0.0625rem 0.4375rem;
		border-radius: 9999px;
		background: rgb(255 59 48 / 0.16);
		color: #ff3b30;
		font-size: 0.7rem;
		font-weight: 600;
		vertical-align: middle;
	}
	.sr-only {
		position: absolute;
		width: 1px;
		height: 1px;
		padding: 0;
		margin: -1px;
		overflow: hidden;
		clip: rect(0, 0, 0, 0);
		white-space: nowrap;
		border: 0;
	}

	.search-wrapper {
		position: relative;
		width: 100%;
		justify-content: center;
	}

	/* The search field sits inside a glass panel, so it is a capsule fill, not more glass. */
	.search-container {
		width: 100%;
		position: relative;
		border-radius: 9999px;
		background: var(--control-fill);
		box-shadow: inset 0 1px 0 var(--glass-highlight);
		transition:
			background-color 0.2s ease,
			box-shadow 0.2s ease;
		z-index: 1;

		&:hover {
			background: var(--control-fill-hover);
		}
		&:focus-within {
			background: var(--control-fill-hover);
			box-shadow:
				inset 0 1px 0 var(--glass-highlight),
				0 0 0 3px color-mix(in srgb, var(--accent) 45%, transparent);
		}
	}

	.glass-input {
		width: 100%;
		height: 3rem;
		border: none;
		border-radius: 9999px;
		background: transparent;
		color: var(--input-text);
		font-size: 1.0625rem;
		outline: none;
	}

	.glass-input::placeholder {
		color: var(--placeholder);
	}

	.search-icon {
		width: 1.25rem;
		height: 1.25rem;
		color: var(--placeholder);
		top: 50%;
		transform: translateY(-50%);
		transition: color 0.2s ease;
	}

	.search-container:focus-within .search-icon {
		color: var(--accent);
	}

	.clear-button {
		background: transparent;
		border: none;
		cursor: pointer;
		color: var(--placeholder);
		padding: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		transition: color 0.2s ease;
		top: 50%;
		transform: translateY(-50%);
	}

	.clear-button:hover {
		color: var(--text);
	}

	/* The results float above the panel, so they are their own glass layer. */
	.suggestions-list {
		position: absolute;
		z-index: 50;
		top: calc(100% + 8px);
		left: 0;
		width: 100%;
		max-height: 20rem;
		overflow-y: auto;
		padding: 0.375rem;
		border-radius: 24px;
		background: var(--glass-thick);
		backdrop-filter: var(--glass-blur);
		-webkit-backdrop-filter: var(--glass-blur);
		box-shadow:
			inset 0 1px 0 var(--glass-highlight),
			0 0 0 1px var(--separator),
			0 24px 60px -16px var(--glass-shadow);
		transform-origin: top center;
		animation: popIn 0.28s cubic-bezier(0.34, 1.4, 0.64, 1) forwards;
		scrollbar-width: thin;
		scrollbar-color: var(--separator) transparent;
	}

	/* Concentric with the list: 24px radius minus 6px padding. */
	.suggestion-item {
		padding: 0.625rem 1rem;
		cursor: pointer;
		border-radius: 18px;
		transition: background-color 0.15s ease;
		color: var(--text);

		&:hover,
		&.active {
			background-color: var(--control-fill-hover);
		}
	}

	.station-name {
		font-weight: 600;
	}

	.station-branches {
		font-size: 0.8rem;
		color: var(--secondary-text);
	}

	@keyframes popIn {
		from {
			opacity: 0;
			transform: scale(0.96) translateY(-4px);
		}
		to {
			opacity: 1;
			transform: none;
		}
	}

	.line-colors {
		display: flex;
		gap: 0.25rem;
	}

	.btn-container {
		display: inline-flex;
		padding: 0.25rem;
		border-radius: 9999px;
		background: var(--control-fill);
		box-shadow: inset 0 1px 0 var(--glass-highlight);
	}

	.location-btn {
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

		&:active {
			transform: scale(1.08);
		}

		svg {
			width: 22px;
			height: 22px;
		}
	}

	@media (prefers-reduced-transparency: reduce) {
		.suggestions-list {
			background: var(--glass-solid);
			backdrop-filter: none;
			-webkit-backdrop-filter: none;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.suggestions-list {
			animation: none;
		}
		.location-btn:active {
			transform: none;
		}
	}
</style>
