<footer class="secondary-text">
	<span>
		Made by <a href="https://nathanmundo.com" target="_blank" rel="noopener">Nathan Mundo</a>
	</span>
	{#if __APP_VERSION__}
		<span aria-hidden="true">·</span>
		<span>v{__APP_VERSION__}</span>
	{/if}
</footer>

<style>
	footer {
		display: flex;
		justify-content: center;
		gap: 0.5rem;
		/* Sits at the bottom of the screen when the page is short. */
		margin-top: auto;
		padding: 1rem;
		font-size: 0.75rem;
	}
	a {
		text-decoration: underline;
		text-underline-offset: 2px;
		&:hover {
			color: var(--text);
		}
	}
</style>
