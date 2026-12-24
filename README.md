# CTA Tracker

Basic side project to get familiar with Svelte. Simple app for checking upcoming trains at a station using the CTA API.

### Development

Uses [pnpm](https://pnpm.io). Copy `.env.example` to `.env` and add a CTA Train Tracker API key, then:

```sh
pnpm install
pnpm dev
pnpm lint
pnpm check
pnpm test
```

The station list is a saved copy of the city's data. Refresh it with `pnpm update:stations`.

### To Do List

#### Fixes

- [x] Fix search bar dark mode
- [x] Fix search bar results not showing up when typing
- [x] Clean up api response
- [x] Have station colors come from stations API not arrivals API
- [x] Fix favorites icons for numbered stations

#### Short Range

- [x] Show upcoming times for trains
- [x] Favorites
  - [x] Add favorites
  - [x] delete favorites
- [x] Split up station names into name and branch
- [x] Add a way to delete favorites
- [x] Geolocation
- [ ] a11y
  - [ ] keyboard navigation
  - [x] search results
- [x] Remote functions
- [x] Search for stations/autocomplete
- [x] Add UI for managing favorites
- [ ] Add animations
  - [x] Refresh button
  - [ ] Favorites button
  - [x] Adding/deleting favorites
  - [ ] loading
    - [ ] favorites
    - [ ] arrivals
- [ ] Add a loading state when fetching data

#### Long Range

- [ ] Bus stops
- [ ] Reorder favorites
- [x] Service alerts
