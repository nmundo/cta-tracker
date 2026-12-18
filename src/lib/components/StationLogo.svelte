<script lang="ts">
	import { fly } from 'svelte/transition'
	import { LINES } from '../constants'

	const {
		staNm,
		lines,
		changeStation
	}: { staNm: string; lines: LineKey[]; changeStation: () => void } = $props()

	// get the letter of station name, if the station name starts with a number, return that full number
	const getStationLetter = () => {
		const match = staNm.match(/^\d+/)
		return match ? match[0] : staNm.charAt(0)
	}
</script>

<div class="container" in:fly={{ x: 50, duration: 200 }} out:fly={{ y: 70, duration: 200 }}>
	<button type="button" onclick={changeStation}>
		<div class="info">
			<div class="letter">
				{getStationLetter()}
			</div>
		</div>
		<div class="colors">
			{#each lines as line (line)}
				<div class="color-bar" style="background-color: {LINES[line].hex};"></div>
			{/each}
		</div>
	</button>
	<div class="label">{staNm}</div>
</div>

<style>
	.container {
		display: inline-block;
		text-align: center;
		width: 100px;
	}

	button {
		width: 100px;
		height: 75px;
		flex-shrink: 0;
		border-radius: 18px;
		display: flex;
		position: relative;
		overflow: hidden;
		cursor: pointer;
		box-shadow:
			0 1px 2px var(--glass-shadow),
			0 8px 20px -8px var(--glass-shadow);
		transition:
			transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1),
			box-shadow 0.3s ease;
	}
	/* Light catching the top edge of the sign. */
	button::after {
		content: '';
		position: absolute;
		inset: 0;
		border-radius: inherit;
		box-shadow: inset 0 1px 0 rgb(255 255 255 / 0.35);
		pointer-events: none;
	}

	button:hover {
		transform: scale(1.05);
		box-shadow:
			0 1px 2px var(--glass-shadow),
			0 14px 28px -10px var(--glass-shadow);
	}

	@media (prefers-reduced-motion: reduce) {
		button:hover {
			transform: none;
		}
	}

	.info {
		background-color: var(--station-info-bg);
		width: 60%;
		display: flex;
		flex-direction: column;
		justify-content: center;
		align-items: center;
		padding: 20px;
		color: var(--station-letter-color);
	}
	.letter {
		font-size: 40px;
		font-weight: bold;
		margin: 0;
		line-height: 1;
	}

	.color-bar {
		flex: 1;
		border: 1px solid var(--color-bar-border);
		border-left: 2px solid var(--color-bar-border);
		border-right: 0;
	}

	.colors {
		width: 40%;
		display: flex;
		flex-direction: column;
	}

	.color-bar:first-of-type {
		border-top: 0;
	}

	.color-bar:last-of-type {
		border-bottom: 0;
	}

	.label {
		margin-top: 8px;
		font-size: 13px;
		font-weight: 600;
		color: var(--text);
	}
</style>
