import { afterEach, expect, it, vi } from 'vitest'
import { fetchCta } from './ctaFetch'

const URL_WITH_KEY = 'https://cta.test/api?key=secret'
const stubFetch = (reply: () => Promise<Response>) => vi.stubGlobal('fetch', vi.fn(reply))
const timeout = () => new DOMException('Timed out', 'TimeoutError')

afterEach(() => vi.unstubAllGlobals())

it('returns the JSON', async () => {
	stubFetch(async () => Response.json({ ok: true }))
	expect(await fetchCta('arrivals', URL_WITH_KEY)).toEqual({ ok: true })
})

it.each<[string, number, () => Promise<Response>]>([
	['the request times out', 504, () => Promise.reject(timeout())],
	[
		'reading the body times out',
		504,
		async () => Object.assign(new Response(), { json: () => Promise.reject(timeout()) })
	],
	['the network fails', 502, () => Promise.reject(new TypeError('fetch failed'))],
	['the CTA returns an error status', 502, async () => new Response('', { status: 500 })],
	["the reply isn't JSON", 502, async () => new Response('<html>Maintenance</html>')]
])('when %s, responds with %i and keeps the URL private', async (_, status, reply) => {
	stubFetch(reply)
	const failure = await fetchCta('arrivals', URL_WITH_KEY).catch((e) => e)
	expect(failure).toMatchObject({ status })
	expect(JSON.stringify(failure)).not.toContain('secret')
})
