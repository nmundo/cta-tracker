<script lang="ts">
	import { onMount, untrack } from 'svelte'
	import { getStations, getTrainTimes } from './trains.remote'
	import { LINES } from '../lib/constants'
	import StationLogo from '$lib/components/StationLogo.svelte'
	import SearchBar from '$lib/components/SearchBar.svelte'
	import { fade, fly } from 'svelte/transition'
	import { backOut, cubicOut } from 'svelte/easing'
	import FullStationLogo from '$lib/components/FullStationLogo.svelte'
	import Toolbar from '$lib/components/Toolbar.svelte'
	import { flip } from 'svelte/animate'

	const trainStations = await getStations()

	let mapId = $state('')
	let trainData: TrainData | null = $state(null)
	let errorMsg: string | null = $state(null)
	// Start empty on both server and client so hydration matches; load saved favorites after mount.
	let favorites = $state<StationInfo[]>([])
	let favoritesLoaded = $state(false)
	// The selected station's own record. Its lines are every line serving the station,
	// not just the ones with trains arriving right now (which can be one line at night).
	// Keyed to the station whose arrivals are shown (not mapId, which changes before they load).
	let loadedMapId = $state('')
	let station = $derived(trainStations.find((s) => s.map_id === loadedMapId) ?? null)
	let stationLines = $derived<LineKey[]>(station ? Array.from(station.lines) : [])
	// CTA's arrivals staId is the station's map_id.
	let isFavorite = $derived(favorites.some((f) => f.staId === loadedMapId))
	let loading = $state(false)

	let showLeftFade = $state(false)
	let showRightFade = $state(false)
	let favScroll: HTMLElement | null = $state(null)

	// Left/right fade for favorites scroll
	const handleScroll = (e: Event) => {
		const el = e.currentTarget as HTMLElement
		const maxScroll = el.scrollWidth - el.clientWidth
		showLeftFade = el.scrollLeft > 0
		showRightFade = el.scrollLeft < maxScroll - 1
	}

	onMount(() => {
		try {
			const saved = JSON.parse(localStorage.getItem('favorites') ?? '[]')
			if (Array.isArray(saved)) favorites = saved
		} catch {
			// Corrupt value: ignore it, the next save overwrites it.
		}
		favoritesLoaded = true
	})

	$effect(() => {
		const json = JSON.stringify(favorites)
		// Don't overwrite saved favorites with the empty initial list before they're loaded.
		if (favoritesLoaded) localStorage.setItem('favorites', json)
	})

	$effect.pre(() => {
		if (favScroll) {
			const maxScroll = favScroll.scrollWidth - favScroll.clientWidth
			showLeftFade = favScroll.scrollLeft > 0
			showRightFade = favScroll.scrollLeft < maxScroll - 1
		}
	})

	const AUTO_REFRESH_MS = 60_000

	// Each call gets an id; only the most recent call may write results, so a slow
	// response for a previously selected station can't overwrite the current one.
	let latestRequest = 0

	const loadTrains = async (id: string) => {
		const request = ++latestRequest
		loading = true
		errorMsg = null
		try {
			// Remote queries are cached per argument, so refresh() to get live arrivals.
			const query = getTrainTimes(id)
			await query.refresh()
			if (request !== latestRequest) return
			trainData = query.current ?? null
			loadedMapId = id
			now = Date.now()
		} catch {
			if (request !== latestRequest) return
			trainData = null
			errorMsg = 'Could not load arrivals. Please try again.'
		} finally {
			if (request === latestRequest) loading = false
		}
	}

	// Load the selected station, then keep it fresh while the page is visible.
	$effect(() => {
		const id = mapId
		if (!id) return

		untrack(() => loadTrains(id))

		const interval = setInterval(() => {
			if (!document.hidden) loadTrains(id)
		}, AUTO_REFRESH_MS)
		const onVisible = () => {
			if (!document.hidden) loadTrains(id)
		}
		document.addEventListener('visibilitychange', onVisible)

		return () => {
			clearInterval(interval)
			document.removeEventListener('visibilitychange', onVisible)
		}
	})

	// Ticking clock so "X min" counts down between refreshes.
	let now = $state(Date.now())
	$effect(() => {
		const tick = setInterval(() => (now = Date.now()), 15_000)
		return () => clearInterval(tick)
	})

	const addFavorite = (station: StationInfo) => {
		if (!favorites.find((fav) => fav.staId === station.staId)) {
			favorites = [...favorites, station]
		}
	}

	const removeFavorite = (stationId: string) => {
		favorites = favorites.filter((fav) => fav.staId !== stationId)
	}

	const calcTimeDelta = (arrivalTime: string) => {
		const time = new Date(arrivalTime)
		const mins = Math.round((time.getTime() - now) / 1000 / 60)
		return mins
	}

	const getCardinal = (deg: number) => {
		if (deg == null || isNaN(deg)) return ''
		const labels = ['North', 'East', 'South', 'West']
		return labels[Math.round(deg / 90) % 4]
	}
</script>

<div class="container mx-auto space-y-6 p-4">
	<section>
		<h2 class="card-title">Favorites</h2>
		<div id="favorites-card" class="card bg-base-200 p-4">
			{#if !favoritesLoaded}
				<!-- Saved favorites load after mount; render nothing until then to avoid flashing the empty state. -->
			{:else if favorites.length === 0}
				<div class="text-center text-gray-500 italic" style="height: 100%; align-content: center;">
					Add some favorites!
				</div>
			{:else}
				<div class="relative">
					<div class="overflow-x-auto" bind:this={favScroll} onscroll={handleScroll}>
						<div class="favorites-container flex flex-nowrap space-x-3 p-2">
							{#each favorites as { staId, staNm, lines } (staId)}
								<div animate:flip={{ duration: 300 }}>
									<StationLogo
										{staNm}
										{lines}
										changeStation={() => {
											mapId = staId
										}}
									/>
								</div>
							{/each}
						</div>
					</div>

					{#if showLeftFade}
						<div class="left gradient" transition:fade={{ duration: 150 }}></div>
					{/if}
					{#if showRightFade}
						<div class="right gradient" transition:fade={{ duration: 150 }}></div>
					{/if}
				</div>
			{/if}
		</div>
	</section>

	<section>
		<div class="flex items-center justify-between" style="margin-right: 1.75rem;">
			<h2 class="card-title">Arrivals</h2>
			{#if trainData && !trainData.errNm}
				<time
					class="text-xs text-gray-400"
					title={new Date(trainData.tmst).toLocaleString()}
					aria-label={`Last updated ${trainData.tmst}`}
					in:fly={{ y: -10, duration: 200 }}
				>
					{`Updated ${new Date(trainData.tmst).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`}
				</time>
			{/if}
		</div>

		<div class="arrivals-container card p-4 shadow-lg">
			<div class="mb-4 flex gap-3">
				<div class="flex-grow">
					<SearchBar
						data={trainStations}
						onSelect={(id) => {
							mapId = id
						}}
					/>
				</div>
			</div>

			{#if errorMsg}
				<div class="text-error">{errorMsg}</div>
			{:else if trainData}
				{#if trainData.errNm}
					<div class="text-error">Error: {trainData.errNm}</div>
				{:else if station}
					<div class="header" transition:fly|global={{ y: -25, duration: 450, easing: backOut }}>
						<span
							in:fly={{ x: 40, duration: 350, easing: backOut }}
							out:fly={{ x: -40, duration: 200, easing: cubicOut }}
						>
							<FullStationLogo lines={stationLines} staNm={station.station_name} />
						</span>
						<Toolbar
							isFav={isFavorite}
							{loading}
							refresh={() => loadTrains(mapId)}
							toggleFav={() => {
								if (isFavorite) {
									removeFavorite(station.map_id)
								} else {
									addFavorite({
										staId: station.map_id,
										staNm: station.station_name,
										lines: stationLines
									})
								}
							}}
						/>
					</div>
					{#if !trainData.eta?.length}
						<div class="text-center text-gray-500 italic">No upcoming trains at this station.</div>
					{:else}
						<ul class="list" in:fly|global={{ y: -25, duration: 450, delay: 100, easing: backOut }}>
							<!-- Key by the train (run + line + platform), not its arrival time: the CTA revises
							     arrT on most refreshes, and a changed key would rebuild and re-animate every row. -->
							{#each trainData.eta as { destNm, arrT, rt, rn, stpId, heading }, i (rn + rt + stpId)}
								{@const timeDelta = calcTimeDelta(arrT)}
								{@const timeLabel = timeDelta <= 0 ? 'Now' : `${timeDelta} min`}
								<li
									class="list-row"
									in:fly={{ y: 20, duration: 200, delay: i * 50 }}
									out:fade
									animate:flip={{ duration: 300 }}
								>
									<div>
										<div class="line-color" style="background-color: {LINES[rt].hex};"></div>
									</div>
									<div class="flex flex-grow items-center justify-between">
										<div>
											<div class="font-bold">{destNm}</div>
											{#if heading !== null && false}
												<!-- TODO: fix heading display -->
												<div class="arrival-subtitle text-sm text-gray-500">
													{getCardinal(Number(heading))}bound
												</div>
											{/if}
										</div>
										<div class="arrival-time text-right text-xl font-light">
											<!-- Only the time animates when it changes: the old value slides out as the new one slides in. -->
											{#key timeLabel}
												<span
													in:fly={{ y: -12, duration: 250, easing: cubicOut }}
													out:fly={{ y: 12, duration: 200, easing: cubicOut }}
												>
													{timeLabel}
												</span>
											{/key}
										</div>
									</div>
								</li>
							{/each}
						</ul>
					{/if}
				{/if}
			{:else}
				<div class="text-center text-gray-500 italic">Enter a station to see arrival times.</div>
			{/if}
		</div>
	</section>
</div>

<style>
	#favorites-card {
		height: 152px;
	}
	.container {
		display: grid;
		grid-template-columns: 400px 1fr;
		gap: 30px;
		min-width: 0;
		section {
			min-width: 0;
		}
		@media (max-width: 768px) {
			grid-template-columns: minmax(0, 1fr);
			grid-template-rows: auto;
			gap: 0;
			width: 100%;
			max-width: 100%;
			/* clip, not hidden: hidden would turn on overflow-y scrolling and trap the search dropdown */
			overflow-x: clip;
		}
	}
	.gradient {
		pointer-events: none;
		position: absolute;
		top: 0;
		bottom: 0;
		width: 4rem;
	}
	.left.gradient {
		left: 0;
		right: auto;
		background: linear-gradient(
			to right,
			hsl(from var(--card-bg) h s l / 100%),
			hsl(from var(--card-bg) h s l / 0%)
		);
	}
	.right.gradient {
		right: 0;
		left: auto;
		background: linear-gradient(
			to left,
			hsl(from var(--card-bg) h s l / 100%),
			hsl(from var(--card-bg) h s l / 0%)
		);
	}
	.arrivals-container {
		min-height: 152px;
	}
	.header {
		display: flex;
		justify-content: space-between;
		margin-bottom: 20px;
	}
	.list {
		box-shadow: 0 8px 24px rgba(2, 6, 23, 0.12);
		list-style: none;
		margin: 0;
		padding: 0;
		border-radius: 24px;
		background-color: var(--list-bg);
	}
	.list-row {
		display: flex;
		gap: 1rem;
		align-items: center;
		padding: 0.75rem;
		padding-right: 1.5rem;
		border-bottom: 1px solid var(--muted-border);
	}
	.line-color {
		width: 40px;
		height: 40px;
		border-radius: 12px;
	}
	.arrival-time {
		/* Stack the outgoing and incoming time in one cell so they cross over in place. */
		display: grid;
		justify-items: end;
		overflow: hidden;
		span {
			grid-area: 1 / 1;
		}
	}
	.arrival-subtitle {
		opacity: 0.7;
		margin-top: 0.15rem;
	}
</style>
