type CtaAlertService = { ServiceType: string; ServiceId: string }

export type CtaAlert = {
	AlertId: string
	Headline: string
	ShortDescription: string
	Impact: string
	AlertURL?: { '#cdata-section'?: string }
	ImpactedService?: { Service?: CtaAlertService | CtaAlertService[] }
}

export type CtaAlertsResponse = { CTAAlerts?: { Alert?: CtaAlert | CtaAlert[] } }

// The API returns a single object instead of an array when there is only one item.
const toArray = <T>(value: T | T[] | null | undefined): T[] =>
	value == null ? [] : Array.isArray(value) ? value : [value]

// A whole-station closure, not an elevator, escalator or entrance closure.
const isStationClosure = (alert: CtaAlert) =>
	alert.Impact !== 'Elevator Status' &&
	/\bclos(ed|ure|ing)\b/i.test(alert.Headline) &&
	/\bstation\b/i.test(alert.Headline) &&
	!/\b(elevator|escalator|entrance)\b/i.test(alert.Headline)

export const parseAlerts = (data: CtaAlertsResponse): StationAlert[] =>
	toArray(data.CTAAlerts?.Alert).map((alert) => {
		const services = toArray(alert.ImpactedService?.Service)
		return {
			id: alert.AlertId,
			headline: alert.Headline,
			description: alert.ShortDescription,
			impact: alert.Impact,
			url: alert.AlertURL?.['#cdata-section'] ?? null,
			stationIds: services.filter((s) => s.ServiceType === 'T').map((s) => s.ServiceId),
			routes: services.filter((s) => s.ServiceType === 'R').map((s) => s.ServiceId),
			closure: isStationClosure(alert)
		}
	})
