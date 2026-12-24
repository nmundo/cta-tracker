const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

// Western and Harlem each name two Blue Line stations, one on each of these branches.
const BLUE_BRANCHES = ["O'Hare", 'Forest Park']

// "Forest Park branch" or "(Forest Park", but not a direction like "Forest Park-bound".
const namesBranch = (alert: StationAlert, branch: string) => {
	const text = `${alert.headline}\n${alert.description}`.replaceAll('’', "'")
	const name = escapeRegExp(branch)
	return new RegExp(`\\b${name}\\s+branch\\b|\\(\\s*${name}\\b(?!-bound)`, 'i').test(text)
}

/**
 * The alerts that apply to a station.
 *
 * Alerts tagged with stations match by map_id. Alerts tagged only with lines (the CTA posts some
 * station closures that way) match when they share a line with the station and name it in the
 * headline. The name must stand alone, so "Lake" doesn't match "State/Lake".
 *
 * When two stations on a line share a name, the alert has to say which branch it means. If it
 * doesn't, both stations show it, but as an ordinary alert: neither is marked closed.
 */
export const alertsForStation = (alerts: StationAlert[], station: StationStop): StationAlert[] => {
	// Alerts use P for both Purple Line services.
	const routes = new Set<string>([...station.lines].map((line) => (line === 'Pexp' ? 'P' : line)))
	const name = new RegExp(`(^|[^\\w/])${escapeRegExp(station.station_name)}($|[^\\w/])`, 'i')
	const branch = BLUE_BRANCHES.find((b) => station.branches?.includes(`${b} Branch`))

	return alerts.flatMap((alert) => {
		if (alert.stationIds.length) return alert.stationIds.includes(station.map_id) ? [alert] : []
		if (!alert.routes.some((route) => routes.has(route)) || !name.test(alert.headline)) return []
		if (!branch || namesBranch(alert, branch)) return [alert]
		if (BLUE_BRANCHES.some((b) => namesBranch(alert, b))) return []
		return [{ ...alert, closure: false }]
	})
}
