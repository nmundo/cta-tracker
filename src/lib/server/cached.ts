/**
 * Wraps a loader so each key is loaded at most once per `ttlMs`. Callers that arrive while a load is
 * running share it. Failed loads aren't kept, so the next caller tries again.
 *
 * The cache lives in the server's memory: each server instance has its own.
 */
export const cached = <T>(ttlMs: number, load: (key: string) => Promise<T>) => {
	const entries = new Map<string, { value: Promise<T>; expires: number }>()

	return (key: string): Promise<T> => {
		const now = Date.now()
		// Drop everything out of date, so keys nobody asks for again don't pile up.
		for (const [k, { expires }] of entries) if (expires <= now) entries.delete(k)

		const existing = entries.get(key)
		if (existing) return existing.value

		const entry = { value: load(key), expires: now + ttlMs }
		entries.set(key, entry)
		entry.value.catch(() => {
			if (entries.get(key) === entry) entries.delete(key)
		})
		return entry.value
	}
}
