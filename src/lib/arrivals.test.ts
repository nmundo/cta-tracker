import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Arrivals, MAX_STALE_MS } from './arrivals.svelte'

const data = (tmst: string): TrainData => ({ tmst, errCd: '0', errNm: null, eta: [] })

// A fetch whose requests are answered by hand, in any order.
const setup = () => {
	const requests: { id: string; resolve: (d: TrainData) => void; reject: () => void }[] = []
	const arrivals = new Arrivals(
		(id) =>
			new Promise((resolve, reject) =>
				requests.push({ id, resolve, reject: () => reject(new Error('offline')) })
			)
	)
	return { arrivals, requests }
}

const loadStation = async (id: string) => {
	const context = setup()
	const loaded = context.arrivals.select(id)
	context.requests[0].resolve(data('first'))
	await loaded
	return context
}

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

describe('Arrivals', () => {
	it('loads the selected station', async () => {
		const { arrivals, requests } = setup()
		const loaded = arrivals.select('40380')
		expect(arrivals.loading).toBe(true)
		expect(arrivals.loadedMapId).toBe('')

		requests[0].resolve(data('first'))
		await loaded
		expect(arrivals).toMatchObject({
			loadedMapId: '40380',
			data: data('first'),
			errorMsg: null,
			loading: false
		})
	})

	it('does nothing when no station is selected', async () => {
		const { arrivals, requests } = setup()
		await arrivals.refresh()
		expect(requests).toHaveLength(0)
		expect(arrivals.loading).toBe(false)
	})

	it('ignores a slow response for a previously selected station', async () => {
		const { arrivals, requests } = setup()
		const first = arrivals.select('40380')
		const second = arrivals.select('40900')
		requests[1].resolve(data('second'))
		await second
		requests[0].resolve(data('first'))
		await first
		expect(arrivals).toMatchObject({ loadedMapId: '40900', data: data('second') })
	})

	it('ignores a slow failure for a previously selected station', async () => {
		const { arrivals, requests } = setup()
		const first = arrivals.select('40380')
		const second = arrivals.select('40900')
		requests[0].reject()
		await first
		expect(arrivals).toMatchObject({ errorMsg: null, loading: true })
		requests[1].resolve(data('second'))
		await second
		expect(arrivals).toMatchObject({ errorMsg: null, loading: false })
	})

	it('keeps recent arrivals when a refresh fails, and recovers on retry', async () => {
		const { arrivals, requests } = await loadStation('40380')
		const failed = arrivals.refresh()
		requests[1].reject()
		await failed
		expect(arrivals).toMatchObject({
			data: data('first'),
			errorMsg: 'Could not refresh arrivals.',
			loading: false
		})

		const retried = arrivals.refresh()
		requests[2].resolve(data('second'))
		await retried
		expect(arrivals).toMatchObject({ data: data('second'), errorMsg: null })
	})

	it('drops arrivals that are too old when a refresh fails', async () => {
		const { arrivals, requests } = await loadStation('40380')
		vi.advanceTimersByTime(MAX_STALE_MS + 1)
		const failed = arrivals.refresh()
		requests[1].reject()
		await failed
		expect(arrivals).toMatchObject({ data: null, errorMsg: 'Could not load arrivals.' })
	})

	it("drops the previous station's arrivals when the new one fails", async () => {
		const { arrivals, requests } = await loadStation('40380')
		const failed = arrivals.select('40900')
		requests[1].reject()
		await failed
		expect(arrivals).toMatchObject({ data: null, errorMsg: 'Could not load arrivals.' })
	})

	it('reloads when the current station is picked again', async () => {
		const { arrivals, requests } = await loadStation('40380')
		arrivals.select('40380')
		expect(requests.map((r) => r.id)).toEqual(['40380', '40380'])
	})
})
