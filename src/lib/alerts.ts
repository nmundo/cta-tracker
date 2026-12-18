const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/**
 * The alerts that apply to a station.
 *
 * Alerts tagged with stations match by map_id. Alerts tagged only with lines (the CTA posts some
 * station closures that way) match when they share a line with the station and name it in the
 * headline. The name must stand alone, so "Lake" doesn't match "State/Lake".
 */
export const alertsForStation = (alerts: StationAlert[], station: StationStop): StationAlert[] => {
	// Alerts use P for both Purple Line services.
	const routes = new Set<string>([...station.lines].map((line) => (line === 'Pexp' ? 'P' : line)))
	const name = new RegExp(`(^|[^\\w/])${escapeRegExp(station.station_name)}($|[^\\w/])`, 'i')

	return alerts.filter((alert) => {
		if (alert.stationIds.length) return alert.stationIds.includes(station.map_id)
		return alert.routes.some((route) => routes.has(route)) && name.test(alert.headline)
	})
}
