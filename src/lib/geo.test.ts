import { expect, it } from 'vitest'
import { getNearestStation } from './geo'
import { stations } from './server/stations'

it('finds the nearest station', () => {
	// Wrigley Field, a block from Addison on the Red Line.
	expect(getNearestStation(stations, 41.9484, -87.6553)?.station_descriptive_name).toBe(
		'Addison (Red Line)'
	)
})

it('skips stations without a location', () => {
	const [station] = stations
	const unlocated = { ...station, latitude: NaN, longitude: NaN }
	expect(getNearestStation([unlocated, station], 41.9, -87.6)).toBe(station)
	expect(getNearestStation([unlocated], 41.9, -87.6)).toBeNull()
})
