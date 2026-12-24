// Refreshes src/lib/server/station-stops.json from the City of Chicago's list of 'L' stops.
// Run with `pnpm update:stations`, then review the diff.
import { writeFile } from 'node:fs/promises'

const SOURCE = 'https://data.cityofchicago.org/resource/8pix-ypme.json?$limit=5000'
const OUTPUT = new URL('../src/lib/server/station-stops.json', import.meta.url)
const LINE_FLAGS = ['red', 'blue', 'g', 'brn', 'p', 'pexp', 'y', 'pnk', 'o']

const response = await fetch(SOURCE, { signal: AbortSignal.timeout(20_000) })
if (!response.ok) throw new Error(`Station list request failed: ${response.status}`)
const rows = await response.json()

// The system has about 300 stops. Far fewer means a bad response, so keep the current file.
if (!Array.isArray(rows) || rows.length < 250) throw new Error('Station list looks incomplete')

const stops = rows
	.map((row) => ({
		stop_id: row.stop_id,
		map_id: row.map_id,
		station_name: row.station_name.trim(),
		station_descriptive_name: row.station_descriptive_name.replace(/\s+/g, ' ').trim(),
		ada: row.ada,
		...Object.fromEntries(LINE_FLAGS.map((flag) => [flag, row[flag] ?? false])),
		location: { latitude: row.location.latitude, longitude: row.location.longitude }
	}))
	.sort(
		(a, b) =>
			a.station_descriptive_name.localeCompare(b.station_descriptive_name, 'en') ||
			a.stop_id.localeCompare(b.stop_id)
	)

await writeFile(OUTPUT, JSON.stringify(stops, null, '\t') + '\n')
console.log(`Wrote ${stops.length} stops`)
