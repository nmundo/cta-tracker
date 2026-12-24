// How long to keep showing the last arrivals when refreshes fail. Past this, most of the
// listed trains have left, so the list would be misleading.
export const MAX_STALE_MS = 3 * 60_000

/** The selected station and its live arrivals. */
export class Arrivals {
	/** The station the user picked. */
	mapId = $state('')
	/** The station whose arrivals are in `data`. Lags behind mapId while they load. */
	loadedMapId = $state('')
	data = $state.raw<TrainData | null>(null)
	errorMsg = $state<string | null>(null)
	loading = $state(false)
	/** The current time as of the last load or tick(), for counting down to each arrival. */
	now = $state(Date.now())

	#fetchArrivals: (mapId: string) => Promise<TrainData | null>
	#loadedAt = 0
	// Each load gets an id; only the most recent one may write results, so a slow response
	// for a previously selected station can't overwrite the current one.
	#latestRequest = 0

	constructor(fetchArrivals: (mapId: string) => Promise<TrainData | null>) {
		this.#fetchArrivals = fetchArrivals
	}

	/** Picks a station and loads it. Picking the current one again reloads it. */
	select(mapId: string) {
		if (mapId !== this.mapId) {
			this.mapId = mapId
			this.errorMsg = null
		}
		return this.refresh()
	}

	async refresh() {
		const id = this.mapId
		if (!id) return
		const request = ++this.#latestRequest
		this.loading = true
		try {
			const data = await this.#fetchArrivals(id)
			if (request !== this.#latestRequest) return
			this.data = data
			this.loadedMapId = id
			this.#loadedAt = this.now = Date.now()
			this.errorMsg = null
		} catch {
			if (request !== this.#latestRequest) return
			// A failed refresh keeps the arrivals already on screen, unless they're for another
			// station or too old to trust.
			const stale = Date.now() - this.#loadedAt > MAX_STALE_MS
			if (id !== this.loadedMapId || stale) this.data = null
			this.errorMsg = this.data ? 'Could not refresh arrivals.' : 'Could not load arrivals.'
		} finally {
			if (request === this.#latestRequest) this.loading = false
		}
	}

	tick() {
		this.now = Date.now()
	}
}
