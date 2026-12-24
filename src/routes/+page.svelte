<script lang="ts">
	import { onMount, untrack } from 'svelte'
	import { getAlerts, getStations, getTrainTimes } from './trains.remote'
	import { alertsForStation } from '$lib/alerts'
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

	// Active rail alerts. Loaded in the browser so a slow alerts API never holds up the page.
	let alerts = $state<StationAlert[]>([])
	let stationAlerts = $derived(station ? alertsForStation(alerts, station) : [])
	let closure = $derived(stationAlerts.find((a) => a.closure) ?? null)
	let otherAlerts = $derived(stationAlerts.filter((a) => a !== closure))
	let closedIds = $derived(
		new Set(
			trainStations
				.filter((s) => alertsForStation(alerts, s).some((a) => a.closure))
				.map((s) => s.map_id)
		)
	)

	const loadAlerts = async () => {
		try {
			const query = getAlerts()
			await query.refresh()
			alerts = query.current ?? alerts
		} catch {
			// Alerts are extra information: keep the last ones and carry on.
		}
	}

	const ALERTS_REFRESH_MS = 5 * 60_000
	$effect(() => {
		untrack(loadAlerts)
		const interval = setInterval(() => {
			if (!document.hidden) loadAlerts()
		}, ALERTS_REFRESH_MS)
		return () => clearInterval(interval)
	})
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
	// How long to keep showing the last arrivals when refreshes fail. Past this, most of the
	// listed trains have left, so the list would be misleading.
	const MAX_STALE_MS = 3 * 60_000
	let loadedAt = 0

	// Each call gets an id; only the most recent call may write results, so a slow
	// response for a previously selected station can't overwrite the current one.
	let latestRequest = 0

	const loadTrains = async (id: string) => {
		const request = ++latestRequest
		loading = true
		try {
			// Remote queries are cached per argument, so refresh() to get live arrivals.
			const query = getTrainTimes(id)
			await query.refresh()
			if (request !== latestRequest) return
			trainData = query.current ?? null
			loadedMapId = id
			loadedAt = now = Date.now()
			errorMsg = null
		} catch {
			if (request !== latestRequest) return
			// A failed refresh keeps the arrivals already on screen, unless they're for another
			// station or too old to trust.
			if (id !== loadedMapId || Date.now() - loadedAt > MAX_STALE_MS) trainData = null
			errorMsg = trainData ? 'Could not refresh arrivals.' : 'Could not load arrivals.'
		} finally {
			if (request === latestRequest) loading = false
		}
	}

	const selectStation = (id: string) => {
		// Picking the current station again doesn't change mapId, so reload it directly.
		if (id === mapId) loadTrains(id)
		else mapId = id
	}

	// Load the selected station, then keep it fresh while the page is visible.
	$effect(() => {
		const id = mapId
		if (!id) return

		errorMsg = null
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
		<div id="favorites-card" class="card">
			{#if !favoritesLoaded}
				<!-- Saved favorites load after mount; render nothing until then to avoid flashing the empty state. -->
			{:else if favorites.length === 0}
				<p class="empty-state">Tap the bookmark on a station to keep it here.</p>
			{:else}
				<div>
					<!-- Fade the edges with a mask rather than an overlay, so the glass behind shows through. -->
					<div
						class="favorites-scroll overflow-x-auto"
						class:fade-left={showLeftFade}
						class:fade-right={showRightFade}
						bind:this={favScroll}
						onscroll={handleScroll}
					>
						<div class="favorites-container flex flex-nowrap space-x-3 p-2">
							{#each favorites as { staId, staNm, lines } (staId)}
								<div animate:flip={{ duration: 300 }}>
									<StationLogo {staNm} {lines} changeStation={() => selectStation(staId)} />
								</div>
							{/each}
						</div>
					</div>
				</div>
			{/if}
		</div>
	</section>

	<section>
		<div class="flex items-center justify-between" style="margin-right: 1.75rem;">
			<h2 class="card-title">Arrivals</h2>
			{#if trainData && !trainData.errNm}
				<time
					class="secondary-text text-xs"
					title={new Date(trainData.tmst).toLocaleString()}
					aria-label={`Last updated ${trainData.tmst}`}
					in:fly={{ y: -10, duration: 200 }}
				>
					{`Updated ${new Date(trainData.tmst).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`}
				</time>
			{/if}
		</div>

		<div class="arrivals-container card">
			<div class="mb-4 flex gap-3">
				<div class="flex-grow">
					<SearchBar data={trainStations} {closedIds} onSelect={selectStation} />
				</div>
			</div>

			{#if errorMsg}
				<div class="load-error" role="alert">
					<span class="text-error">{errorMsg}</span>
					<button
						type="button"
						class="retry-btn"
						disabled={loading}
						onclick={() => loadTrains(mapId)}
					>
						Try again
					</button>
				</div>
			{/if}
			{#if trainData}
				{#if station}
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
					{#snippet alertLink(url: string | null)}
						{#if url}
							<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- external CTA page -->
							<a class="alert-link" href={url} target="_blank" rel="noopener">More from the CTA ↗</a
							>
						{/if}
					{/snippet}
					{#if closure || trainData.errCd === '103'}
						<div
							class="glass-alert closed"
							role="status"
							in:fly={{ y: -8, duration: 300, easing: cubicOut }}
						>
							<span class="alert-icon" aria-hidden="true">!</span>
							<div class="alert-content">
								{#if closure}
									<div class="alert-eyebrow">Station closed</div>
									<div class="alert-headline">{closure.headline}</div>
									<p class="alert-body">{closure.description}</p>
									{@render alertLink(closure.url)}
								{:else}
									<!-- 103 "Invalid mapid": Train Tracker no longer knows the station, but no closure alert says why. -->
									<div class="alert-eyebrow">No train tracking</div>
									<p class="alert-body">
										CTA Train Tracker has no arrivals for this station. It may be closed.
									</p>
								{/if}
							</div>
						</div>
					{/if}
					{#if otherAlerts.length}
						<ul class="alert-list">
							{#each otherAlerts as alert (alert.id)}
								<li in:fly={{ y: -8, duration: 300, easing: cubicOut }}>
									<details class="glass-alert">
										<summary>
											<span class="alert-icon" aria-hidden="true">!</span>
											<span class="alert-headline">{alert.headline}</span>
											<span class="alert-chevron" aria-hidden="true"></span>
										</summary>
										<div class="alert-details">
											<p class="alert-body">{alert.description}</p>
											{@render alertLink(alert.url)}
										</div>
									</details>
								</li>
							{/each}
						</ul>
					{/if}
					{#if closure || trainData.errCd === '103'}
						<!-- Closure notice above says it all. -->
					{:else if trainData.errNm}
						<div class="text-error">Error: {trainData.errNm}</div>
					{:else if !trainData.eta?.length}
						<p class="empty-state">No trains are due at this station right now.</p>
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
											<div class="font-semibold">{destNm}</div>
											{#if heading !== null && false}
												<!-- TODO: fix heading display -->
												<div class="arrival-subtitle secondary-text text-sm">
													{getCardinal(Number(heading))}bound
												</div>
											{/if}
										</div>
										<div class="arrival-time text-right text-lg font-semibold">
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
				{:else if trainData.errNm}
					<div class="text-error">Error: {trainData.errNm}</div>
				{/if}
			{:else if !errorMsg}
				<p class="empty-state">Search for a station or use your location to see arrivals.</p>
			{/if}
		</div>
	</section>
</div>

<style>
	/* Alert cards sit inside the glass panel, so they are tinted content surfaces, not a second
	   layer of glass: a tint over the content fill, a light rim brightest at the top, a soft shadow. */
	.glass-alert {
		--tint: 255 159 10; /* systemOrange */
		position: relative;
		margin-bottom: 0.75rem;
		border-radius: 20px;
		color: var(--text);
		background:
			linear-gradient(
				160deg,
				rgb(var(--tint) / 0.2) 0%,
				rgb(var(--tint) / 0.07) 55%,
				rgb(var(--tint) / 0.12) 100%
			),
			var(--content-bg);
		box-shadow:
			inset 0 1px 0 var(--glass-highlight),
			inset 0 -1px 1px rgb(var(--tint) / 0.12),
			0 10px 30px -12px rgb(var(--tint) / 0.35),
			0 2px 8px var(--glass-shadow);
		overflow: hidden;
		&.closed {
			--tint: 255 69 58; /* systemRed */
			display: flex;
			gap: 0.75rem;
			padding: 1rem 1.125rem;
		}
		/* Rim: a 1px gradient border, bright at the top left and fading toward the bottom. */
		&::before {
			content: '';
			position: absolute;
			inset: 0;
			padding: 1px;
			border-radius: inherit;
			background: linear-gradient(
				160deg,
				var(--glass-rim) 0%,
				transparent 40%,
				transparent 70%,
				rgb(var(--tint) / 0.45) 100%
			);
			mask:
				linear-gradient(#000 0 0) content-box exclude,
				linear-gradient(#000 0 0);
			pointer-events: none;
		}
	}
	.alert-list {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
		margin-bottom: 1rem;
		.glass-alert {
			margin-bottom: 0;
		}
	}
	.alert-icon {
		flex: none;
		display: grid;
		place-items: center;
		width: 1.5rem;
		height: 1.5rem;
		border-radius: 50%;
		background: rgb(var(--tint));
		color: #fff;
		font-size: 0.85rem;
		font-weight: 700;
		box-shadow:
			inset 0 1px 0 rgb(255 255 255 / 0.45),
			0 2px 6px rgb(var(--tint) / 0.45);
	}
	.alert-content {
		min-width: 0;
	}
	.alert-eyebrow {
		color: rgb(var(--tint));
		font-size: 0.75rem;
		font-weight: 700;
		letter-spacing: 0.04em;
		text-transform: uppercase;
	}
	.alert-headline {
		font-weight: 500;
		line-height: 1.3;
	}
	.alert-body {
		margin-top: 0.25rem;
		font-size: 0.875rem;
		line-height: 1.4;
		opacity: 0.8;
	}
	.alert-link {
		display: inline-block;
		margin-top: 0.5rem;
		padding: 0.25rem 0.75rem;
		border-radius: 9999px;
		background: var(--control-fill);
		box-shadow: inset 0 1px 0 var(--glass-highlight);
		font-size: 0.8rem;
		font-weight: 500;
		transition: background-color 0.2s ease;
		&:hover {
			background: rgb(var(--tint) / 0.2);
		}
	}
	summary {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		padding: 0.75rem 1.125rem;
		cursor: pointer;
		list-style: none;
		&::-webkit-details-marker {
			display: none;
		}
		.alert-headline {
			flex: 1;
			font-size: 0.925rem;
		}
	}
	.alert-chevron {
		flex: none;
		width: 0.5rem;
		height: 0.5rem;
		border-right: 2px solid currentColor;
		border-bottom: 2px solid currentColor;
		opacity: 0.5;
		transform: rotate(-45deg);
		transition: transform 0.25s ease;
	}
	details[open] .alert-chevron {
		transform: rotate(45deg);
	}
	.alert-details {
		padding: 0 1.125rem 0.875rem 3.375rem;
		.alert-body {
			margin-top: 0;
		}
	}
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
	.empty-state {
		display: grid;
		place-items: center;
		height: 100%;
		min-height: 3rem;
		padding: 0 1rem;
		text-align: center;
		color: var(--secondary-text);
	}
	.load-error {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.75rem;
		margin-bottom: 1rem;
		padding: 0 0.5rem;
	}
	.retry-btn {
		flex: none;
		padding: 0.375rem 0.875rem;
		border-radius: 9999px;
		background: var(--control-fill);
		box-shadow: inset 0 1px 0 var(--glass-highlight);
		color: var(--text);
		font-size: 0.875rem;
		font-weight: 500;
		cursor: pointer;
		transition: background-color 0.2s ease;
		&:hover {
			background: var(--control-fill-hover);
		}
		&:disabled {
			cursor: default;
			opacity: 0.5;
		}
	}
	.arrivals-container {
		min-height: 152px;
	}
	.header {
		display: flex;
		justify-content: space-between;
		margin-bottom: 20px;
	}
	/* Arrivals are content, so they sit on a near-solid inset list, not on bare glass. */
	.list {
		list-style: none;
		margin: 0;
		padding: 0;
		border-radius: 20px;
		background-color: var(--content-bg);
		overflow: hidden;
	}
	.list-row {
		position: relative;
		display: flex;
		gap: 0.875rem;
		align-items: center;
		padding: 0.625rem 1.25rem 0.625rem 0.75rem;
		font-variant-numeric: tabular-nums;
		/* Separator inset past the line tile, as in an iOS list. */
		&:not(:last-child)::after {
			content: '';
			position: absolute;
			left: 4.25rem;
			right: 0;
			bottom: 0;
			height: 1px;
			background: var(--separator);
		}
	}
	.line-color {
		width: 2.5rem;
		height: 2.5rem;
		border-radius: 12px;
		/* Top highlight, plus a faint edge so dark lines (Brown) still read on a dark list. */
		box-shadow:
			inset 0 1px 0 rgb(255 255 255 / 0.35),
			inset 0 0 0 1px rgb(255 255 255 / 0.1);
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
