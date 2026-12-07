# PitchGuess

CSS5120 football deduction game built with React 19, Vite 8, and Tailwind CSS 4. Guess a Big Five footballer in eight attempts using nationality, league, club, position, age, and shirt number.

```sh
npm run dev
npm test
npm run lint
npm run build
```

Daily Challenge uses a shared UTC date and seeded answer. Unlimited Mode can filter mystery players by league. Guesses can come from any of the Big Five. Use Arrow keys and Enter to select a search result, then Enter again to submit. An optional hint unlocks after three guesses. Statistics and Daily progress are browser-local. After the final guess you can copy a spoiler-free emoji grid.

The bundled roster contains 2,548 records from the 2026/27 snapshot dated December 3, 2026. Ages are fixed at August 1, 2026. The React release uses the 150 curated players for its answer pool. The prior roster audit records 230 excluded rows and independently cross-checks representative records. See [provenance and licensing](docs/roster/README.md) and [validation details](docs/roster/validation.json).

The course proposal and presentation define the rules and visual direction. See [development log](docs/development-log.md) for this implementation's verification and [earlier React record](docs/earlier-react-development-log.md) for previous work.

## Photos and deduction summary

The roster supports an optional `photoUrl` with a public asset path or an HTTPS URL. The local library contains 158 credited portraits, covering 135 of the 150 curated answers. This includes the original 18 portraits. See the [per-player coverage audit](docs/portrait-audit.tsv) and [additional photo sources](public/portrait-sources.json). Other players and image load failures use the bundled silhouette. See [photo credits](public/photo-credits.md) for image sources and licenses.

The deduction summary uses the curated answer pool, scoped to the selected league in Unlimited Mode. After the first guess, it shows one count using the six clue tiles and the numeric arrows. Autocomplete uses silhouettes for every player who could still be the answer. Portraits are available in suggestions once public feedback rules out a player, in guess rows, and on the completed result card.
