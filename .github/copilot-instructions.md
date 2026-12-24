# CTA Tracker: instructions for AI coding agents

A SvelteKit 3 + Svelte 5 PWA showing live Chicago 'L' arrivals, station alerts and saved favorites. It is a side project for learning Svelte, so prefer simple solutions.

## Commands

```bash
pnpm dev              # dev server on localhost:5173
pnpm lint             # Prettier + ESLint
pnpm check            # svelte-check
pnpm test             # Vitest
pnpm build            # production build (Node 22.17+, 24 or 26; the Vercel adapter rejects Node 25)
pnpm update:stations  # refresh the saved station list, then review the diff
```

CI runs lint, check, test and build on every pull request. Use pnpm only; don't add another lockfile.

## Structure

- `src/routes/trains.remote.ts`: remote functions, the only code that calls the CTA. They run on the server.
  - `getStations()`: the saved station list. Uses `prerender()`, so it is built into the page
  - `getTrainTimes(mapId)`: live arrivals from Train Tracker, cached for 30 seconds
  - `getAlerts()`: active rail alerts, cached for 15 minutes
- `src/routes/+page.svelte`: the page, prerendered (see `+page.ts`). Connects the state below to the components and runs the refresh timers.
- `src/lib/arrivals.svelte.ts`: `Arrivals`, the selected station and its live arrivals, including races and failed refreshes.
- `src/lib/favorites.svelte.ts`: `Favorites`, the saved stations.
- `src/lib/components/`: `FavoritesPanel`, `StationAlerts`, `ArrivalsList`, `SearchBar` and smaller pieces.
- `src/lib/server/`: server-only logic. `ctaFetch.ts` makes every CTA request, `cached.ts` limits how often, `ctaAlerts.ts` parses alerts and `stations.ts` groups stops into stations.
- `src/lib/alerts.ts`: decides which alerts apply to a station.
- `src/lib/geo.ts`: finds the nearest station.
- `src/lib/constants.ts`: `LINES`, the name and color of each line.
- `src/env.ts`: declares the environment variables. Import them from `$app/env/private`.
- `src/lib/analytics.svelte.ts`: starts Vercel Web Analytics.
- `src/ambient.d.ts`: global types (`StationStop`, `StationAlert`, `TrainData`, `LineKey`).
- `src/service-worker/index.ts`: serves the page and assets from the cache first, so a deploy shows up one visit later. Live data always goes to the network.

## Conventions

- Import from `src/lib` with `#lib/`, including the file extension: `#lib/alerts.ts`. SvelteKit 3 has no `$lib`.
- SvelteKit is configured in `vite.config.ts`. There is no `svelte.config.js`.
- Use runes (`$state`, `$derived`, `$effect`, `$props`), not stores.
- `map_id` identifies a station. `stop_id` identifies one platform direction. The CTA's arrivals call `map_id` `staId`.
- Line keys match the CTA's codes ("Brn", not "Brown"). Get colors from `LINES[key].hex`.
- Styling is Tailwind 4 plus component `<style>` blocks. `src/app.css` has the Liquid Glass tokens and explains the layers; use its variables so dark mode works.
- Create state classes inside a component, never at module level, where the server would share them between users.
- Put logic worth testing in a `.ts` or `.svelte.ts` module with a `.test.ts` file beside it.

## Gotchas

- Remote functions and async components are experimental Svelte features, enabled in `vite.config.ts`.
- Remote queries are cached per argument. Call `.refresh()` to ask the server again; it may answer from its own short cache.
- In production the app lives at `/cta-tracker/` on Vercel. `vercel.json` redirects `/` there.
- Stay on TypeScript 6 until `typescript-eslint` supports 7.
- `TRAIN_API_KEY` goes in `.env` (see `.env.example`) and must stay on the server.
- Favorites are in `localStorage['favorites']` as `StationInfo[]`. They load after mount so hydration matches.
- Western and Harlem are each the name of two Blue Line stations, so never identify a station by name and line alone.
- Times are parsed in the browser's timezone. This is deliberate, because the app is only used in Chicago.
