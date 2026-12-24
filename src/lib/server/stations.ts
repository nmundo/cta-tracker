import stops from './station-stops.json'

const LINE_FLAGS: { flag: LineFlag; line: LineKey }[] = [
	{ flag: 'red', line: 'Red' },
	{ flag: 'blue', line: 'Blue' },
	{ flag: 'g', line: 'G' },
	{ flag: 'brn', line: 'Brn' },
	{ flag: 'p', line: 'P' },
	{ flag: 'pexp', line: 'Pexp' },
	{ flag: 'y', line: 'Y' },
	{ flag: 'pnk', line: 'Pink' },
	{ flag: 'o', line: 'Org' }
]

const getLines = (stop: StationApiResponse) =>
	LINE_FLAGS.filter(({ flag }) => stop[flag]).map(({ line }) => line)

// "Clark/Lake (Blue, Brown, Green, Orange, Purple & Pink lines)" -> the part in parentheses.
const getBranches = (stop: StationApiResponse) =>
	stop.station_descriptive_name.match(/\(([^)]+)\)/)?.[1] ?? null

/**
 * Turns the city's list of stops (one per platform direction) into one entry per station.
 * Stops of the same station share a map_id; its lines are every line serving any of them.
 */
export const groupStations = (stops: StationApiResponse[]): StationStop[] => {
	const stations = new Map<string, StationStop>()

	for (const stop of stops) {
		const existing = stations.get(stop.map_id)
		if (existing) {
			for (const line of getLines(stop)) existing.lines.add(line)
			continue
		}
		stations.set(stop.map_id, {
			map_id: stop.map_id,
			station_name: stop.station_name,
			station_descriptive_name: stop.station_descriptive_name,
			branches: getBranches(stop),
			latitude: Number(stop.location.latitude),
			longitude: Number(stop.location.longitude),
			ada: stop.ada,
			lines: new Set(getLines(stop))
		})
	}

	return [...stations.values()]
}

/** Every 'L' station, from a saved copy of the city's list (see scripts/update-stations.js). */
export const stations = groupStations(stops)
