import { query } from '$app/server'
import { error } from '@sveltejs/kit'
import { TRAIN_API_KEY } from '$env/static/private'
import { parseAlerts, type CtaAlertsResponse } from '$lib/server/ctaAlerts'
import { stations } from '$lib/server/stations'

const CTA_TIMEOUT_MS = 5000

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

export const getStations = query(async (): Promise<StationStop[]> => stations)

const RAIL_ROUTES = 'Red,Blue,Brn,G,Org,P,Pink,Y'

// Active rail alerts. The alerts API needs no key.
export const getAlerts = query(async (): Promise<StationAlert[]> => {
	let response: Response
	try {
		response = await fetch(
			`https://www.transitchicago.com/api/1.0/alerts.aspx?outputType=JSON&activeonly=true&routeid=${RAIL_ROUTES}`,
			{ signal: AbortSignal.timeout(CTA_TIMEOUT_MS) }
		)
	} catch (e) {
		if (e instanceof DOMException && e.name === 'TimeoutError') {
			error(504, 'CTA alerts API timed out')
		}
		error(502, 'CTA alerts API request failed')
	}

	if (!response.ok) {
		error(502, 'CTA alerts API request failed')
	}

	const data: CtaAlertsResponse = await response.json()
	return parseAlerts(data)
})
