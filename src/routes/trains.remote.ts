import { prerender, query } from '$app/server'
import { error } from '@sveltejs/kit'
import { TRAIN_API_KEY } from '$app/env/private'
import { cached } from '#lib/server/cached.ts'
import { parseAlerts, type CtaAlertsResponse } from '#lib/server/ctaAlerts.ts'
import { fetchCta } from '#lib/server/ctaFetch.ts'
import { stations } from '#lib/server/stations.ts'

// Everyone shares these, so more users don't mean more CTA requests.
const ARRIVALS_TTL_MS = 30_000
const ALERTS_TTL_MS = 15 * 60_000

const loadArrivals = cached(ARRIVALS_TTL_MS, async (mapId) => {
	const data = await fetchCta<TrainTrackerResponse>(
		'arrivals',
		`https://lapi.transitchicago.com/api/1.0/ttarrivals.aspx?key=${TRAIN_API_KEY}&mapid=${mapId}&outputType=JSON`
	)
	return data.ctatt
})

export const getTrainTimes = query('unchecked', async (mapId: string) => {
	// CTA map_ids are 5-digit numeric station ids; reject anything else before
	// interpolating into the upstream URL.
	if (typeof mapId !== 'string' || !/^\d{5}$/.test(mapId)) {
		error(400, 'Invalid station id')
	}

	return loadArrivals(mapId)
})

// Built into the prerendered page, so it only changes with a deploy.
export const getStations = prerender(async (): Promise<StationStop[]> => stations)

const RAIL_ROUTES = 'Red,Blue,Brn,G,Org,P,Pink,Y'

// Active rail alerts. The alerts API needs no key.
const loadAlerts = cached(ALERTS_TTL_MS, async (routes) => {
	const data = await fetchCta<CtaAlertsResponse>(
		'alerts',
		`https://www.transitchicago.com/api/1.0/alerts.aspx?outputType=JSON&activeonly=true&routeid=${routes}`
	)
	return parseAlerts(data)
})

export const getAlerts = query((): Promise<StationAlert[]> => loadAlerts(RAIL_ROUTES))
