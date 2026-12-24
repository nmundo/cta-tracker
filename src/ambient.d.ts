type TrainTrackerResponse = { ctatt: TrainData }

type Arrival = {
	staId: string
	stpId: string
	staNm: string
	stpDe: string
	rn: string
	rt: 'Red' | 'Blue' | 'Brn' | 'G' | 'Org' | 'P' | 'Pink' | 'Y'
	destSt: string
	destNm: string
	trDr: string
	prdt: string
	arrT: string
	isApp: string
	isSch: string
	isDly: string
	isFlt: string
	flags: null
	lat: string
	lon: string
	heading: string
}

type TrainData = {
	tmst: string
	errCd: string
	errNm: string | null
	// Missing when the CTA reports an error.
	eta?: Arrival[]
}

type StationInfo = {
	staId: string
	staNm: string
	lines: LineKey[]
}

type LineKey = 'Red' | 'Blue' | 'Brn' | 'G' | 'Org' | 'P' | 'Pink' | 'Y' | 'Pexp'

// The line columns of the city's station list.
type LineFlag = 'red' | 'blue' | 'g' | 'brn' | 'p' | 'pexp' | 'y' | 'pnk' | 'o'

// One stop (a platform direction) from the city's station list.
type StationApiResponse = {
	stop_id: string
	map_id: string
	station_name: string
	station_descriptive_name: string
	ada: boolean
	location: { latitude: string; longitude: string }
} & Record<LineFlag, boolean>

type StationStop = {
	map_id: string
	station_name: string
	station_descriptive_name: string
	// The part of the descriptive name in parentheses, like "Blue Line - O'Hare Branch".
	branches: string | null
	latitude: number
	longitude: number
	ada: boolean
	lines: Set<LineKey>
}

type StationAlert = {
	id: string
	headline: string
	description: string
	impact: string
	url: string | null
	// Station map_ids the alert is tagged with. Some alerts (like a station closure) are tagged only with lines.
	stationIds: string[]
	// CTA route ids: Red, Blue, Brn, G, Org, P, Pink, Y
	routes: string[]
	// The whole station is closed (not just an elevator or entrance).
	closure: boolean
}
