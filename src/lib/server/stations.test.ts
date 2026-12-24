import { describe, expect, it } from 'vitest'
import { groupStations, stations } from './stations'

const stop = (fields: Partial<StationApiResponse>): StationApiResponse => ({
	stop_id: '1',
	map_id: '40380',
	station_name: 'Clark/Lake',
	station_descriptive_name: 'Clark/Lake (Blue & Brown lines)',
	ada: true,
	red: false,
	blue: false,
	g: false,
	brn: false,
	p: false,
	pexp: false,
	y: false,
	pnk: false,
	o: false,
	location: { latitude: '41.885737', longitude: '-87.630886' },
	...fields
})

describe('groupStations', () => {
	it('merges stops that share a map_id and collects all their lines', () => {
		const result = groupStations([
			stop({ blue: true }),
			stop({ stop_id: '2', brn: true, o: true }),
			stop({ stop_id: '3', brn: true })
		])
		expect(result).toEqual([
			{
				map_id: '40380',
				station_name: 'Clark/Lake',
				station_descriptive_name: 'Clark/Lake (Blue & Brown lines)',
				branches: 'Blue & Brown lines',
				latitude: 41.885737,
				longitude: -87.630886,
				ada: true,
				lines: new Set(['Blue', 'Brn', 'Org'])
			}
		])
	})

	it('has no branches when the descriptive name has no parentheses', () => {
		expect(groupStations([stop({ station_descriptive_name: 'Clark/Lake' })])[0].branches).toBeNull()
	})
})

describe('saved station list', () => {
	it('gives every station an id, a location in the Chicago area and at least one line', () => {
		expect(stations.length).toBeGreaterThan(140)
		for (const s of stations) {
			expect(s.map_id).toMatch(/^\d{5}$/)
			expect(s.latitude).toBeGreaterThan(41.6)
			expect(s.latitude).toBeLessThan(42.2)
			expect(s.longitude).toBeGreaterThan(-88)
			expect(s.longitude).toBeLessThan(-87.5)
			expect(s.lines.size).toBeGreaterThan(0)
		}
	})
})
