import { error } from '@sveltejs/kit'

const CTA_TIMEOUT_MS = 5000

/**
 * Requests JSON from a CTA API. `name` identifies the API in error messages; don't put the URL
 * there, because it can contain the API key.
 *
 * Responds with 504 if the CTA takes too long and 502 for any other failure, including a reply
 * that isn't JSON.
 */
export const fetchCta = async <T>(name: string, url: string): Promise<T> => {
	try {
		// Don't let a hung CTA API hold the request (and the client's spinner) open.
		const response = await fetch(url, { signal: AbortSignal.timeout(CTA_TIMEOUT_MS) })
		if (response.ok) return await response.json()
	} catch (e) {
		// The timeout covers reading the body too, so this can come from either await.
		if (e instanceof DOMException && e.name === 'TimeoutError') {
			error(504, `CTA ${name} API timed out`)
		}
	}
	error(502, `CTA ${name} API request failed`)
}
