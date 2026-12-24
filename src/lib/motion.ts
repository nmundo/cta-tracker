import { flip as svelteFlip, type FlipParams } from 'svelte/animate'
import { prefersReducedMotion } from 'svelte/motion'
import { fly as svelteFly, type FlyParams } from 'svelte/transition'

// Svelte's transitions and animations with the reduced motion setting applied. CSS media queries
// don't reach them, so import fly and flip from here rather than from Svelte.

/** Slides and fades. With reduced motion on, only fades. */
export const fly = (node: Element, params: FlyParams = {}) =>
	svelteFly(node, prefersReducedMotion.current ? { ...params, x: 0, y: 0 } : params)

/** Slides list items to their new places. With reduced motion on, they move at once. */
export const flip = (
	node: Element,
	positions: { from: DOMRect; to: DOMRect },
	params: FlipParams = {}
) =>
	svelteFlip(
		node,
		positions,
		prefersReducedMotion.current ? { ...params, delay: 0, duration: 0 } : params
	)
