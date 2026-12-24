import { describe, expect, it } from 'vitest'
import { parseAlerts, type CtaAlert } from './ctaAlerts'

const alert = (fields: Partial<CtaAlert> = {}): CtaAlert => ({
	AlertId: '1',
	Headline: 'State/Lake Elevated Station Temporary Closure',
	ShortDescription: 'Use Clark/Lake.',
	Impact: 'Special Note',
	AlertURL: { '#cdata-section': 'https://www.transitchicago.com/alert' },
	ImpactedService: {
		Service: [
			{ ServiceType: 'R', ServiceId: 'G' },
			{ ServiceType: 'T', ServiceId: '40260' }
		]
	},
	...fields
})

const parseOne = (fields?: Partial<CtaAlert>) =>
	parseAlerts({ CTAAlerts: { Alert: alert(fields) } })[0]

describe('parseAlerts', () => {
	it('splits the impacted services into stations and routes', () => {
		expect(parseOne()).toEqual({
			id: '1',
			headline: 'State/Lake Elevated Station Temporary Closure',
			description: 'Use Clark/Lake.',
			impact: 'Special Note',
			url: 'https://www.transitchicago.com/alert',
			stationIds: ['40260'],
			routes: ['G'],
			closure: true
		})
	})

	it('accepts a list of alerts, a single alert, or none', () => {
		expect(parseAlerts({ CTAAlerts: { Alert: [alert(), alert({ AlertId: '2' })] } })).toHaveLength(
			2
		)
		expect(parseAlerts({ CTAAlerts: { Alert: alert() } })).toHaveLength(1)
		expect(parseAlerts({ CTAAlerts: {} })).toEqual([])
		expect(parseAlerts({})).toEqual([])
	})

	it('accepts a single service, or none', () => {
		const service = { ServiceType: 'R', ServiceId: 'Blue' }
		expect(parseOne({ ImpactedService: { Service: service } }).routes).toEqual(['Blue'])
		expect(parseOne({ ImpactedService: undefined }).routes).toEqual([])
	})

	it.each([
		['Western Station Closed', 'Special Note', true],
		['Station Closing Early at Damen', 'Planned Work', true],
		['Clark/Lake Station Entrance Closed', 'Special Note', false],
		['Elevator Closed at Kedzie Station', 'Special Note', false],
		['Kedzie Station Closed', 'Elevator Status', false],
		['Street Closure near Damen', 'Special Note', false],
		['Blue Line Delays', 'Minor Delays', false]
	])('%s (%s): closure is %s', (Headline, Impact, closure) => {
		expect(parseOne({ Headline, Impact }).closure).toBe(closure)
	})
})
