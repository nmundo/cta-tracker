<script lang="ts">
	import { onMount, untrack } from 'svelte'
	import { backOut, cubicOut } from 'svelte/easing'
	import { fly } from 'svelte/transition'
	import { getAlerts, getStations, getTrainTimes } from './trains.remote'
	import { alertsForStation } from '#lib/alerts.ts'
	import { Arrivals } from '#lib/arrivals.svelte.ts'
	import { Favorites } from '#lib/favorites.svelte.ts'
	import ArrivalsList from '#lib/components/ArrivalsList.svelte'
	import FavoritesPanel from '#lib/components/FavoritesPanel.svelte'
	import FullStationLogo from '#lib/components/FullStationLogo.svelte'
	import SearchBar from '#lib/components/SearchBar.svelte'
	import StationAlerts from '#lib/components/StationAlerts.svelte'
	import Toolbar from '#lib/components/Toolbar.svelte'

	const ARRIVALS_REFRESH_MS = 60_000
	const ALERTS_REFRESH_MS = 5 * 60_000
	const CLOCK_TICK_MS = 15_000

	const trainStations = await getStations()

	const favorites = new Favorites()
	onMount(() => favorites.load())

	const arrivals = new Arrivals(async (mapId) => {
		// Remote queries are cached per argument, so refresh() to get live arrivals.
		const query = getTrainTimes(mapId)
		await query.refresh()
		return query.current ?? null
	})
	const trainData = $derived(arrivals.data)
	// CTA error 103 "Invalid mapid": Train Tracker no longer knows the station.
	const noTracking = $derived(trainData?.errCd === '103')

	// The shown station's own record. Its lines are every line serving the station, not just
	// the ones with trains arriving right now (which can be one line at night).
	const station = $derived(trainStations.find((s) => s.map_id === arrivals.loadedMapId) ?? null)
	const stationLines = $derived<LineKey[]>(station ? [...station.lines] : [])

	// Active rail alerts. Loaded in the browser so a slow alerts API never holds up the page.
	let alerts = $state.raw<StationAlert[]>([])
	const stationAlerts = $derived(station ? alertsForStation(alerts, station) : [])
	const closure = $derived(stationAlerts.find((a) => a.closure) ?? null)
	const otherAlerts = $derived(stationAlerts.filter((a) => a !== closure))
	const closedIds = $derived(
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

	$effect(() => {
		untrack(loadAlerts)
		const interval = setInterval(() => {
			if (!document.hidden) loadAlerts()
		}, ALERTS_REFRESH_MS)
		return () => clearInterval(interval)
	})

	// Keep the selected station fresh while the page is visible.
	$effect(() => {
		if (!arrivals.mapId) return
		const refreshIfVisible = () => {
			if (!document.hidden) arrivals.refresh()
		}
		const interval = setInterval(refreshIfVisible, ARRIVALS_REFRESH_MS)
		document.addEventListener('visibilitychange', refreshIfVisible)
		return () => {
			clearInterval(interval)
			document.removeEventListener('visibilitychange', refreshIfVisible)
		}
	})

	// Ticking clock so "X min" counts down between refreshes.
	$effect(() => {
		const interval = setInterval(() => arrivals.tick(), CLOCK_TICK_MS)
		return () => clearInterval(interval)
	})
</script>

<div class="container mx-auto space-y-6 p-4">
	<section>
		<h2 class="card-title">Favorites</h2>
		<FavoritesPanel {favorites} onSelect={(staId) => arrivals.select(staId)} />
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
					<SearchBar data={trainStations} {closedIds} onSelect={(id) => arrivals.select(id)} />
				</div>
			</div>

			{#if arrivals.errorMsg}
				<div class="load-error" role="alert">
					<span class="text-error">{arrivals.errorMsg}</span>
					<button
						type="button"
						class="retry-btn"
						disabled={arrivals.loading}
						onclick={() => arrivals.refresh()}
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
							isFav={favorites.has(station.map_id)}
							loading={arrivals.loading}
							refresh={() => arrivals.refresh()}
							toggleFav={() =>
								favorites.toggle({
									staId: station.map_id,
									staNm: station.station_name,
									lines: stationLines
								})}
						/>
					</div>
					<StationAlerts {closure} alerts={otherAlerts} {noTracking} />
					{#if closure || noTracking}
						<!-- The notice above says it all. -->
					{:else if trainData.errNm}
						<div class="text-error">Error: {trainData.errNm}</div>
					{:else if !trainData.eta?.length}
						<p class="empty-state">No trains are due at this station right now.</p>
					{:else}
						<ArrivalsList arrivals={trainData.eta} now={arrivals.now} />
					{/if}
				{:else if trainData.errNm}
					<div class="text-error">Error: {trainData.errNm}</div>
				{/if}
			{:else if !arrivals.errorMsg}
				<p class="empty-state">Search for a station or use your location to see arrivals.</p>
			{/if}
		</div>
	</section>
</div>

<style>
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
</style>
