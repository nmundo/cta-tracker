import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cached } from './cached.ts'

describe('cached', () => {
	beforeEach(() => void vi.useFakeTimers())
	afterEach(() => void vi.useRealTimers())

	it('loads again only once the time is up', async () => {
		let n = 0
		const get = cached(1000, async () => ++n)

		expect(await get('a')).toBe(1)
		vi.advanceTimersByTime(999)
		expect(await get('a')).toBe(1)
		vi.advanceTimersByTime(1)
		expect(await get('a')).toBe(2)
	})

	it('keeps each key separate', async () => {
		const get = cached(1000, async (key) => key.toUpperCase())

		expect(await get('a')).toBe('A')
		expect(await get('b')).toBe('B')
	})

	it('shares a load that is still running', async () => {
		const load = vi.fn(async () => 'value')
		const get = cached(1000, load)

		expect(await Promise.all([get('a'), get('a')])).toEqual(['value', 'value'])
		expect(load).toHaveBeenCalledTimes(1)
	})

	it('does not keep a failure', async () => {
		const load = vi.fn().mockRejectedValueOnce(new Error('down')).mockResolvedValueOnce('up')
		const get = cached(1000, load)

		await expect(get('a')).rejects.toThrow('down')
		expect(await get('a')).toBe('up')
	})
})
