import { describe, expect, it } from 'vitest'
import { alertsForStation } from './alerts'
import { stations } from './server/stations'

const station = (descriptiveName: string) => {
	const found = stations.find((s) => s.station_descriptive_name === descriptiveName)
	if (!found) throw new Error(`No station called ${descriptiveName}`)
	return found
}

const alert = (fields: Partial<StationAlert>): StationAlert => ({
	id: '1',
	headline: '',
	description: '',
	impact: 'Special Note',
	url: null,
	stationIds: [],
	routes: [],
	closure: false,
	...fields
})

describe('alertsForStation', () => {
	it('matches alerts tagged with a station only by map_id', () => {
		const tagged = alert({ headline: 'Elevator at Kedzie', stationIds: ['41070'], routes: ['G'] })
		expect(alertsForStation([tagged], station('Kedzie (Green Line)'))).toEqual([tagged])
		expect(alertsForStation([tagged], station('Kedzie (Pink Line)'))).toEqual([])
	})

	it('matches line-only alerts that name the station', () => {
		const closure = alert({
			headline: 'State/Lake Elevated Station Temporary Closure',
			routes: ['P', 'Pink', 'G', 'Brn', 'Org'],
			closure: true
		})
		const stateLake = station('State/Lake (Brown, Green, Orange, Pink & Purple lines)')
		expect(alertsForStation([closure], stateLake)).toEqual([closure])
		// "Lake" must not match "State/Lake".
		expect(alertsForStation([closure], { ...stateLake, station_name: 'Lake' })).toEqual([])
	})

	it('ignores line-only alerts for other lines', () => {
		const pink = alert({ headline: 'Western station closed', routes: ['Pink'], closure: true })
		expect(alertsForStation([pink], station('Western (Brown Line)'))).toEqual([])
		expect(alertsForStation([pink], station('Western (Pink Line)'))).toEqual([pink])
	})

	it('treats the Purple Express as the Purple Line', () => {
		const purple = alert({ headline: 'Wilson station closed', routes: ['P'] })
		const wilson = { ...station('Wilson (Red & Purple lines)'), lines: new Set<LineKey>(['Pexp']) }
		expect(alertsForStation([purple], wilson)).toEqual([purple])
	})
})

// Western and Harlem each name two different Blue Line stations, one per branch.
describe.each(['Western', 'Harlem'])('two Blue Line stations called %s', (name) => {
	const ohare = station(`${name} (Blue Line - O'Hare Branch)`)
	const forestPark = station(`${name} (Blue Line - Forest Park Branch)`)
	const closure = (headline: string, description = '') =>
		alert({ headline, description, routes: ['Blue'], closure: true })

	it.each([
		[`${name} (Forest Park Branch) Station Closed`, ''],
		[`${name} (Forest Park) Station Closed`, ''],
		[`${name} Station Closed`, `The ${name} station on the Forest Park branch is closed.`],
		[`${name} (Forest Park Branch) Station Closed`, "O'Hare-bound trains will not stop."]
	])('closes only the Forest Park one: %s %s', (headline, description) => {
		const a = closure(headline, description)
		expect(alertsForStation([a], forestPark)).toEqual([a])
		expect(alertsForStation([a], ohare)).toEqual([])
	})

	it("closes only the O'Hare one, with a curly apostrophe", () => {
		const a = closure(`${name} (O’Hare Branch) Station Closed`)
		expect(alertsForStation([a], ohare)).toEqual([a])
		expect(alertsForStation([a], forestPark)).toEqual([])
	})

	it('shows the alert at both, but claims neither is closed, when the branch is not given', () => {
		const a = closure(`${name} Station Closed`, "O'Hare-bound trains will not stop.")
		expect(alertsForStation([a], ohare)).toEqual([{ ...a, closure: false }])
		expect(alertsForStation([a], forestPark)).toEqual([{ ...a, closure: false }])
	})

	it('trusts a station tag even when the branch is not given', () => {
		const a = { ...closure(`${name} Station Closed`), stationIds: [ohare.map_id] }
		expect(alertsForStation([a], ohare)).toEqual([a])
		expect(alertsForStation([a], forestPark)).toEqual([])
	})
})
