<script lang="ts">
	import { fly } from 'svelte/transition'
	import { cubicOut } from 'svelte/easing'

	const {
		closure,
		alerts,
		noTracking
	}: {
		// The alert that says the whole station is closed, if there is one.
		closure: StationAlert | null
		// The station's other alerts.
		alerts: StationAlert[]
		// Train Tracker doesn't know the station.
		noTracking: boolean
	} = $props()
</script>

{#snippet alertLink(url: string | null)}
	{#if url}
		<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- external CTA page -->
		<a class="alert-link" href={url} target="_blank" rel="noopener">More from the CTA ↗</a>
	{/if}
{/snippet}
{#if closure || noTracking}
	<div class="glass-alert closed" role="status" in:fly={{ y: -8, duration: 300, easing: cubicOut }}>
		<span class="alert-icon" aria-hidden="true">!</span>
		<div class="alert-content">
			{#if closure}
				<div class="alert-eyebrow">Station closed</div>
				<div class="alert-headline">{closure.headline}</div>
				<p class="alert-body">{closure.description}</p>
				{@render alertLink(closure.url)}
			{:else}
				<!-- 103 "Invalid mapid": Train Tracker no longer knows the station, but no closure alert says why. -->
				<div class="alert-eyebrow">No train tracking</div>
				<p class="alert-body">
					CTA Train Tracker has no arrivals for this station. It may be closed.
				</p>
			{/if}
		</div>
	</div>
{/if}
{#if alerts.length}
	<ul class="alert-list">
		{#each alerts as alert (alert.id)}
			<li in:fly={{ y: -8, duration: 300, easing: cubicOut }}>
				<details class="glass-alert">
					<summary>
						<span class="alert-icon" aria-hidden="true">!</span>
						<span class="alert-headline">{alert.headline}</span>
						<span class="alert-chevron" aria-hidden="true"></span>
					</summary>
					<div class="alert-details">
						<p class="alert-body">{alert.description}</p>
						{@render alertLink(alert.url)}
					</div>
				</details>
			</li>
		{/each}
	</ul>
{/if}

<style>
	/* Alert cards sit inside the glass panel, so they are tinted content surfaces, not a second
	   layer of glass: a tint over the content fill, a light rim brightest at the top, a soft shadow. */
	.glass-alert {
		--tint: 255 159 10; /* systemOrange */
		position: relative;
		margin-bottom: 0.75rem;
		border-radius: 20px;
		color: var(--text);
		background:
			linear-gradient(
				160deg,
				rgb(var(--tint) / 0.2) 0%,
				rgb(var(--tint) / 0.07) 55%,
				rgb(var(--tint) / 0.12) 100%
			),
			var(--content-bg);
		box-shadow:
			inset 0 1px 0 var(--glass-highlight),
			inset 0 -1px 1px rgb(var(--tint) / 0.12),
			0 10px 30px -12px rgb(var(--tint) / 0.35),
			0 2px 8px var(--glass-shadow);
		overflow: hidden;
		&.closed {
			--tint: 255 69 58; /* systemRed */
			display: flex;
			gap: 0.75rem;
			padding: 1rem 1.125rem;
		}
		/* Rim: a 1px gradient border, bright at the top left and fading toward the bottom. */
		&::before {
			content: '';
			position: absolute;
			inset: 0;
			padding: 1px;
			border-radius: inherit;
			background: linear-gradient(
				160deg,
				var(--glass-rim) 0%,
				transparent 40%,
				transparent 70%,
				rgb(var(--tint) / 0.45) 100%
			);
			mask:
				linear-gradient(#000 0 0) content-box exclude,
				linear-gradient(#000 0 0);
			pointer-events: none;
		}
	}
	.alert-list {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
		margin-bottom: 1rem;
		.glass-alert {
			margin-bottom: 0;
		}
	}
	.alert-icon {
		flex: none;
		display: grid;
		place-items: center;
		width: 1.5rem;
		height: 1.5rem;
		border-radius: 50%;
		background: rgb(var(--tint));
		color: #fff;
		font-size: 0.85rem;
		font-weight: 700;
		box-shadow:
			inset 0 1px 0 rgb(255 255 255 / 0.45),
			0 2px 6px rgb(var(--tint) / 0.45);
	}
	.alert-content {
		min-width: 0;
	}
	.alert-eyebrow {
		color: rgb(var(--tint));
		font-size: 0.75rem;
		font-weight: 700;
		letter-spacing: 0.04em;
		text-transform: uppercase;
	}
	.alert-headline {
		font-weight: 500;
		line-height: 1.3;
	}
	.alert-body {
		margin-top: 0.25rem;
		font-size: 0.875rem;
		line-height: 1.4;
		opacity: 0.8;
	}
	.alert-link {
		display: inline-block;
		margin-top: 0.5rem;
		padding: 0.25rem 0.75rem;
		border-radius: 9999px;
		background: var(--control-fill);
		box-shadow: inset 0 1px 0 var(--glass-highlight);
		font-size: 0.8rem;
		font-weight: 500;
		transition: background-color 0.2s ease;
		&:hover {
			background: rgb(var(--tint) / 0.2);
		}
	}
	summary {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		padding: 0.75rem 1.125rem;
		cursor: pointer;
		list-style: none;
		&::-webkit-details-marker {
			display: none;
		}
		.alert-headline {
			flex: 1;
			font-size: 0.925rem;
		}
	}
	.alert-chevron {
		flex: none;
		width: 0.5rem;
		height: 0.5rem;
		border-right: 2px solid currentColor;
		border-bottom: 2px solid currentColor;
		opacity: 0.5;
		transform: rotate(-45deg);
		transition: transform 0.25s ease;
	}
	details[open] .alert-chevron {
		transform: rotate(45deg);
	}
	.alert-details {
		padding: 0 1.125rem 0.875rem 3.375rem;
		.alert-body {
			margin-top: 0;
		}
	}
</style>
