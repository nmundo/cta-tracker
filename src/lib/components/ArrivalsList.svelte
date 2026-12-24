<script lang="ts">
	import { flip } from 'svelte/animate'
	import { backOut, cubicOut } from 'svelte/easing'
	import { fade, fly } from 'svelte/transition'
	import { LINES } from '#lib/constants.ts'

	const { arrivals, now }: { arrivals: Arrival[]; now: number } = $props()

	const minutesUntil = (arrivalTime: string) =>
		Math.round((new Date(arrivalTime).getTime() - now) / 1000 / 60)
</script>

<ul class="list" in:fly|global={{ y: -25, duration: 450, delay: 100, easing: backOut }}>
	<!-- Key by the train (run + line + platform), not its arrival time: the CTA revises
	     arrT on most refreshes, and a changed key would rebuild and re-animate every row. -->
	{#each arrivals as { destNm, arrT, rt, rn, stpId }, i (rn + rt + stpId)}
		{const minutes = $derived(minutesUntil(arrT))}
		{const timeLabel = $derived(minutes <= 0 ? 'Now' : `${minutes} min`)}
		<li
			class="list-row"
			in:fly={{ y: 20, duration: 200, delay: i * 50 }}
			out:fade
			animate:flip={{ duration: 300 }}
		>
			<div>
				<div class="line-color" style="background-color: {LINES[rt].hex};"></div>
			</div>
			<div class="flex flex-grow items-center justify-between">
				<div>
					<div class="font-semibold">{destNm}</div>
				</div>
				<div class="arrival-time text-right text-lg font-semibold">
					<!-- Only the time animates when it changes: the old value slides out as the new one slides in. -->
					{#key timeLabel}
						<span
							in:fly={{ y: -12, duration: 250, easing: cubicOut }}
							out:fly={{ y: 12, duration: 200, easing: cubicOut }}
						>
							{timeLabel}
						</span>
					{/key}
				</div>
			</div>
		</li>
	{/each}
</ul>

<style>
	/* Arrivals are content, so they sit on a near-solid inset list, not on bare glass. */
	.list {
		list-style: none;
		margin: 0;
		padding: 0;
		border-radius: 20px;
		background-color: var(--content-bg);
		overflow: hidden;
	}
	.list-row {
		position: relative;
		display: flex;
		gap: 0.875rem;
		align-items: center;
		padding: 0.625rem 1.25rem 0.625rem 0.75rem;
		font-variant-numeric: tabular-nums;
		/* Separator inset past the line tile, as in an iOS list. */
		&:not(:last-child)::after {
			content: '';
			position: absolute;
			left: 4.25rem;
			right: 0;
			bottom: 0;
			height: 1px;
			background: var(--separator);
		}
	}
	.line-color {
		width: 2.5rem;
		height: 2.5rem;
		border-radius: 12px;
		/* Top highlight, plus a faint edge so dark lines (Brown) still read on a dark list. */
		box-shadow:
			inset 0 1px 0 rgb(255 255 255 / 0.35),
			inset 0 0 0 1px rgb(255 255 255 / 0.1);
	}
	.arrival-time {
		/* Stack the outgoing and incoming time in one cell so they cross over in place. */
		display: grid;
		justify-items: end;
		overflow: hidden;
		span {
			grid-area: 1 / 1;
		}
	}
</style>
