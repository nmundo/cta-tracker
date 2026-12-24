const EARTH_RADIUS_KM = 6371
const toRadians = (degrees: number) => (degrees * Math.PI) / 180

// Great-circle distance (haversine).
const distanceKm = (lat1: number, lon1: number, lat2: number, lon2: number) => {
	const a =
		Math.sin(toRadians(lat2 - lat1) / 2) ** 2 +
		Math.cos(toRadians(lat1)) *
			Math.cos(toRadians(lat2)) *
			Math.sin(toRadians(lon2 - lon1) / 2) ** 2
	return EARTH_RADIUS_KM * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

export const getNearestStation = (
	stations: StationStop[],
	lat: number,
	lon: number
): StationStop | null => {
	let nearest: StationStop | null = null
	let nearestDist = Infinity

	for (const station of stations) {
		if (!station.latitude || !station.longitude) continue
		const dist = distanceKm(lat, lon, station.latitude, station.longitude)
		if (dist < nearestDist) {
			nearestDist = dist
			nearest = station
		}
	}
	return nearest
}
