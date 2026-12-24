const STORAGE_KEY = 'favorites'

/** The user's saved stations, kept in localStorage. */
export class Favorites {
	list = $state.raw<StationInfo[]>([])
	/** False on the server and until load() runs, so the first render matches on both sides. */
	loaded = $state(false)

	/** Reads the saved favorites. Call after mount. */
	load() {
		try {
			const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]')
			if (Array.isArray(saved)) this.list = saved
		} catch {
			// Corrupt value: ignore it, the next save overwrites it.
		}
		this.loaded = true
	}

	has(staId: string) {
		return this.list.some((f) => f.staId === staId)
	}

	toggle(station: StationInfo) {
		this.list = this.has(station.staId)
			? this.list.filter((f) => f.staId !== station.staId)
			: [...this.list, station]
		localStorage.setItem(STORAGE_KEY, JSON.stringify(this.list))
	}
}
