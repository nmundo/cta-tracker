import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

const REPO_URL = 'https://github.com/nmundo/cta-tracker.git'

/** @param {string[]} args */
const git = (...args) =>
	execFileSync('git', args, {
		encoding: 'utf8',
		stdio: ['ignore', 'pipe', 'ignore'],
		timeout: 30_000
	}).trim()

/**
 * Major and minor come from package.json; the last number is the commit count, so it goes up by
 * itself. Returns null when the count can't be trusted: better no version than a wrong one.
 * @returns {string | null}
 */
export function appVersion() {
	try {
		// Vercel and GitHub Actions clone only the latest commits. Get the rest before counting.
		if (git('rev-parse', '--is-shallow-repository') === 'true') {
			git('fetch', '--unshallow', '--no-tags', REPO_URL, git('rev-parse', 'HEAD'))
		}
		const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
		const [major, minor] = pkg.version.split('.')
		return `${major}.${minor}.${git('rev-list', '--count', 'HEAD')}`
	} catch {
		console.warn('Could not count commits; the footer will not show a version.')
		return null
	}
}
