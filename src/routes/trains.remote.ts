import { prerender, query } from '$app/server'
import { error } from '@sveltejs/kit'
import { TRAIN_API_KEY } from '$app/env/private'
import { parseAlerts, type CtaAlertsResponse } from '#lib/server/ctaAlerts.ts'
import { fetchCta } from '#lib/server/ctaFetch.ts'
import { stations } from '#lib/server/stations.ts'

export const getTrainTimes = query('unchecked', async (mapId: string) => {
	// CTA map_ids are 5-digit numeric station ids; reject anything else before
	// interpolating into the upstream URL.
	if (typeof mapId !== 'string' || !/^\d{5}$/.test(mapId)) {
		error(400, 'Invalid station id')
	}

	const data = await fetchCta<TrainTrackerResponse>(
		'arrivals',
		`https://lapi.transitchicago.com/api/1.0/ttarrivals.aspx?key=${TRAIN_API_KEY}&mapid=${mapId}&outputType=JSON`
	)
	return data.ctatt
})

// Built into the prerendered page, so it only changes with a deploy.
export const getStations = prerender(async (): Promise<StationStop[]> => stations)

const RAIL_ROUTES = 'Red,Blue,Brn,G,Org,P,Pink,Y'

// Active rail alerts. The alerts API needs no key.
export const getAlerts = query(async (): Promise<StationAlert[]> => {
	const data = await fetchCta<CtaAlertsResponse>(
		'alerts',
		`https://www.transitchicago.com/api/1.0/alerts.aspx?outputType=JSON&activeonly=true&routeid=${RAIL_ROUTES}`
	)
	return parseAlerts(data)
})
