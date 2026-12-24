import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { Favorites } from './favorites.svelte'

const davis: StationInfo = { staId: '40050', staNm: 'Davis', lines: ['P'] }
const howard: StationInfo = { staId: '40900', staNm: 'Howard', lines: ['Red', 'P', 'Y'] }

let storage: Map<string, string>
const saved = () => JSON.parse(storage.get('favorites') ?? 'null')

beforeEach(() => {
	storage = new Map()
	vi.stubGlobal('localStorage', {
		getItem: (key: string) => storage.get(key) ?? null,
		setItem: (key: string, value: string) => storage.set(key, value)
	})
})
afterEach(() => vi.unstubAllGlobals())

it('is empty and not loaded until load() runs', () => {
	storage.set('favorites', JSON.stringify([davis]))
	const favorites = new Favorites()
	expect(favorites).toMatchObject({ list: [], loaded: false })
	favorites.load()
	expect(favorites).toMatchObject({ list: [davis], loaded: true })
})

it('adds and removes stations, saving each change', () => {
	const favorites = new Favorites()
	favorites.load()
	favorites.toggle(davis)
	favorites.toggle(howard)
	expect(favorites.has(davis.staId)).toBe(true)
	expect(saved()).toEqual([davis, howard])

	favorites.toggle(davis)
	expect(favorites.has(davis.staId)).toBe(false)
	expect(saved()).toEqual([howard])
})

it.each(['not json', '{"a":1}', 'null'])('starts empty when the saved value is %s', (value) => {
	storage.set('favorites', value)
	const favorites = new Favorites()
	favorites.load()
	expect(favorites).toMatchObject({ list: [], loaded: true })
})
