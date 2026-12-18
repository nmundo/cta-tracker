import { query } from '$app/server'
import { error } from '@sveltejs/kit'
import { TRAIN_API_KEY } from '$env/static/private'
import dummyData from '../dummyData'

const CTA_TIMEOUT_MS = 5000

const colorMap = [
	{ key: 'red', name: 'Red' },
	{ key: 'blue', name: 'Blue' },
	{ key: 'g', name: 'G' },
	{ key: 'brn', name: 'Brn' },
	{ key: 'p', name: 'P' },
	{ key: 'pexp', name: 'Pexp' },
	{ key: 'y', name: 'Y' },
	{ key: 'pnk', name: 'Pink' },
	{ key: 'o', name: 'Org' }
]

export const getTrainTimes = query('unchecked', async (mapId: string) => {
	// CTA map_ids are 5-digit numeric station ids; reject anything else before
	// interpolating into the upstream URL.
	if (typeof mapId !== 'string' || !/^\d{5}$/.test(mapId)) {
		error(400, 'Invalid station id')
	}

	let response: Response
	try {
		response = await fetch(
			`https://lapi.transitchicago.com/api/1.0/ttarrivals.aspx?key=${TRAIN_API_KEY}&mapid=${encodeURIComponent(mapId)}&outputType=JSON`,
			// Don't let a hung CTA API hold the request (and the client's spinner) open.
			{ signal: AbortSignal.timeout(CTA_TIMEOUT_MS) }
		)
	} catch (e) {
		if (e instanceof DOMException && e.name === 'TimeoutError') {
			error(504, 'CTA arrivals API timed out')
		}
		error(502, 'CTA arrivals API request failed')
	}

	if (!response.ok) {
		error(502, 'CTA arrivals API request failed')
	}

	const data: TrainTrackerResponse = await response.json()
	return data.ctatt
})

export const getStations = query(async (): Promise<StationStop[]> => {
	// const response = await fetch('https://data.cityofchicago.org/resource/8pix-ypme.json')

	const getLineArray = (station: StationApiResponse) =>
		colorMap.map((c) => (station[c.key] ? c.name : null)).filter(Boolean)

	const getBranches = (station: StationApiResponse) => {
		// Example station_descriptive_name: "Clark/Lake (Red, Blue, Brown, Green, Purple, Pink)"
		const match = station.station_descriptive_name.match(/\(([^)]+)\)/)
		return match ? match[1] : null
	}

	const stationMap = new Map()

	dummyData.forEach((station) => {
		// map_id to uniquely identify a station vs stop_id which can be duplicated for different lines
		if (!stationMap.has(station.map_id)) {
			stationMap.set(station.map_id, {
				map_id: station.map_id,
				station_name: station.station_name,
				station_descriptive_name: station.station_descriptive_name,
				branches: getBranches(station),
				latitude: Number(station.location.latitude),
				longitude: Number(station.location.longitude),
				ada: station.ada,
				lines: new Set(getLineArray(station))
			})
		} else {
			const existing = stationMap.get(station.map_id)
			existing.lines = new Set([...existing.lines, ...getLineArray(station)])
		}
	})
	return Array.from(stationMap.values())
})
