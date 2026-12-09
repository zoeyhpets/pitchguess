# PitchGuess development record

## December 7, 2026

- Inspected the original Vite scaffold and verified the production build before implementation.
- Read the CSS5120 proposal and presentation. Reused the earlier React deduction engine and the independently prepared 2026/27 roster export with its provenance. Integrated the UI into the existing project and retained its React, Vite, and Tailwind dependencies and Vite configuration.
- The earlier static prototype and its Daily series are separate from this installation. This React release starts its own series and uses the verified attribute hints available in the local snapshot.
- The first direct test run passed nine tests and lint. The initial production build succeeded but reported a 945 kB JavaScript chunk. Moved the unchanged roster JSON into a separately served local build asset and added loading and error states.
- The rerun passed nine tests and lint. The production build emitted a 237 kB JavaScript bundle and a separate 708 kB roster asset with no warnings.
- The Chrome smoke harness initially tried to serialize a DOM node. Returned a boolean for element checks and continued testing. The mobile test then found a 689 px page at a 390 px viewport. Anchored the visually hidden clue text inside the scrollable grid. The rebuild and Chrome rerun verified a 390 px page with a separately scrollable clue table.
- Chrome production smoke passed local roster loading, accent-insensitive submission, six clues, Daily restoration after reload, Bundesliga filtering, the free hint, the eight-miss outcome, clipboard fallback, LocalStorage statistics and mobile overflow. Chrome reported no uncaught page exceptions during the passing run.
- Spot-checked the upstream release page and official DFB and PSG 2026/27 squad pages. The imported source audit and earlier cross-checks are preserved in the roster provenance. Every record was checked for required gameplay fields and the curated pool for balanced league counts by the local tests.

### Player portraits and deduction progress

- Mapped 18 curated players to locally bundled Wikimedia Commons JPEGs from the earlier PitchGuess package using roster IDs. Retained the file-by-file credits, checked representative Commons source pages and documented the attribution and ShareAlike terms. All other players retain the silhouette.
- Added a reusable portrait component for suggestions, guessed-player rows and the final card. Autocomplete conceals all still-compatible players using the same public evidence as the count. Once a guess resolves the round, the result card can load the answer's portrait.
- The first implementation included attribute summaries and passed 13 tests, lint, build and a Chrome smoke test. The follow-up requirements reduced the panel to one count after the first guess. The count uses the curated pool scoped to the mode, compares every revealed tile and arrow, and excludes incorrect guessed identities.
- Final verification passed all 14 tests, lint and a warning-free production build. The tests checked that each of the 150 curated answers survives its own generated feedback. Headless Chrome checked a blank count before guessing, narrowing after a guess, a missing-photo silhouette, a simulated image load error, and a deterministic Harry Kane round. The answer photo was absent from resource timings during active play and loaded in the final card. The same browser run also covered Daily restoration, league filtering, a hint, an eight-guess loss, statistics, share fallback and mobile scrolling.

## Playtesting-Driven UX Refinement

December 7, 2026 · CSS5120 Stage 3

### Baseline and observations

The working project was already on React 19, Vite 8 and Tailwind CSS 4. Inspection confirmed 2,548 players for 2026/27, 150 curated answers and 18 previously licensed local portraits. The existing search, six-attribute comparison utility, eight-guess round state, saved history, portraits and candidate filtering were the baseline for this work. Both Git status and HEAD checks returned “not a git repository.” A source checkpoint was saved as `work/stage3/baseline.tar.gz` in the Codex task workspace before any project edits, excluding installed dependencies, build products and unrelated machine history files.

The baseline browser run captured a mobile guess grid and desktop loss reveal. The grid placed each arrow alongside the match mark, before the value. The result panel conveyed the correct information but grouped player details into one line. The count was already accurate. The refinements below were based on the supplied playtesting brief and inspection of that working baseline.

### AI-assisted changes

- Added a compact, labelled Deduction Progress strip above the grid. It shows the exact count only after a valid guess and during an unsolved round. A count of one is displayed as a count, with the correct player still revealed only when the round ends. The curated pool, public comparison filter, fixed age date, and answer selection were kept.
- Refined the seven-column grid with a colour-and-symbol legend, sticky player column, compact portraits, wrapped player names, and distinct arrows placed after numeric values. The existing comparison function and feedback colours stayed in use.
- Redesigned win and loss reveals around a player portrait and shirt-number badge, with labelled matchday facts, distinct outcome treatment and a reduced-motion-aware transition. The Bayern styling now activates on wins only. Portraits have descriptive alternative text on the result card, while thumbnails beside player names are decorative.
- Reused the existing 18 authenticated, credited Commons photos and silhouette fallback. No new sources or photos were added in this stage. The 132 remaining curated answers use the silhouette.

### Verification and presentation material

Added a synthetic regression for all six clue fields, exact and near results, both numerical directions, league scope, invalid and duplicate submissions, and winning and losing outcomes. The full suite passed all 15 tests, including the existing search, persistence and roster tests. ESLint and the production build passed. No new application defect blocked Stage 3 verification.

Headless Chrome retested the production build. It verified that a compatible player’s portrait stayed unloaded during active play, while eligible thumbnails and the final portrait loaded. It also checked the missing-image and failed-image fallbacks, a long player name, an eight-guess loss, a Bayern win, Daily refresh, practice filtering, hints, stats, share fallback, and an unclipped 390 px mobile page with a horizontally scrollable board and sticky player column. No uncaught page exceptions were observed.

The task outputs contain before-and-after mobile grids and desktop loss reveals, plus the refined active grid and Munich win card. For the presentation, pair the two baseline screenshots with their matching final screenshots, then use the active grid and win card to illustrate the new treatments.

Suggested commit message: `Refine PitchGuess deduction grid and matchday reveal`.

### UI and gameplay consistency audit

- Confirmed that the old scoreboard used the next attempt during play and switched to guesses submitted after the round. Four rows with “GUESS 05/08” and four left were therefore arithmetically consistent but ambiguously labelled. The scoreboard now reports “Guesses used 04/08” and “4 attempts left” from the same saved guess history. Finished rounds retain the guesses-used total and show “Round complete.”
- Found layered legacy and current table declarations in the active stylesheet. Consolidated the active grid rules under the guess-grid selector, used one matchday font stack for headings, and shared the scoreboard’s navy panel and crimson accent with Deduction Progress. Added a narrow-screen scroll cue and a consistent thumbnail background for the placeholder. The existing dev server and clean production build rendered the same seven table headers and computed styles during verification. The screenshot discrepancies did not reproduce, so their historical cause remains unverified.
- Audited 18 of 150 curated answers (12%) and 18 of 2,548 guessable players (0.71%) with local, credited photographs. The remaining 132 curated and 2,530 guessable players have no approved photo in the project. Verified all 18 references decoded in Chrome on both servers. There were zero failed requests or browser console errors during the audit. The deliberate image-error test used a synthetic error event and verified graceful fallback.
- Recomputed the Bundesliga practice count independently from the visible historical tiles and arrows after each active guess in the browser run. The true target remained compatible, and the on-screen total agreed with the replay. The test also checked a blank submission, Daily refresh, each valid submission, win and loss, stats, sharing, and the table and controls at 320 px, 390 px, and 1,260 px. No storage schema, answer selection, or comparison rule changes were needed.
- All 15 automated tests, ESLint, and the production build passed.

### Compact My Statistics dashboard

- Replaced the two simultaneous statistics panels with one compact scoreboard. It defaults to Daily Challenge and uses a native radio group to switch to Unlimited Mode. Games Played, Win Rate, and Current Streak are the primary metrics.
- Detailed Statistics now contains Games Won, Best Streak when there has been a win, and an eight-row horizontal win distribution when there are wins to chart. A zero-game mode shows 0% and an empty-state message. The existing statistics calculations, storage key, and saved schema were retained. No migration was needed.
- Chrome verified zero-game rendering, keyboard mode switching and details expansion, separate seeded records, all eight distribution rows, and a 320 px viewport. The saved LocalStorage value was byte-for-byte identical after switching modes and opening details. The initial keyboard smoke check needed the Enter character payload to activate the native disclosure. The updated harness passed the statistics and gameplay regression flows.
- ESLint caught an import left behind by removal of the old statistics layout. Removed the unused import, then reran checks. All 15 automated tests, ESLint and the production build passed.

### Post-game Player Spotlight

- Confirmed that the existing compact My Statistics already met the requested layout. Verified the two mode-specific calculations after refresh. Kept both sets of records and the LocalStorage format intact.
- Added a collapsed Discover This Player disclosure below the result in both modes. It only mounts after a win or loss and resolves its data using the revealed answer ID. On expansion, it uses the roster attributes, approved local image or silhouette, and the available sourced editorial profile.
- Verified 150 Learn More links and wrote nine original bios with milestones and playing styles. Wikimedia verified 149 IDs against roster birth dates and English Wikipedia page IDs. The first Python network attempt hit a local certificate-chain error. Repeating the verification with curl succeeded. Manually checked Serge Gnabry through his official club profile after detecting a conflicting birth year in the game snapshot. Kept the game roster unchanged. See `docs/spotlight-sources.md` for source and rights details.
- All 18 automated tests passed, including Spotlight gating, exact-ID selection, fallback metadata and coverage. Lint and the production build passed. Chrome verified no Spotlight during play, correctly matched profiles after completed Daily and Unlimited wins and losses, the basic profile and silhouette at 320 px, and separate statistics after refresh. The Chrome regression run reported no console errors or failed requests.

### Active Guess Screen broadcast treatment

- Replaced the active header with a matchday scoreboard showing the mode, Daily puzzle number or selected practice league, guesses used, attempts left and exactly eight attempt segments. Added low-contrast pitch lines confined to the scoreboard.
- Grouped player search, the submit action, keyboard-compatible autocomplete and the existing hint control in one panel. Moved Deduction Progress into the scoreboard and added a view-only toggle. It starts visible after the first guess and can be hidden for the current page session. Candidate filtering still runs for portrait concealment. The deduction grid and comparison rules were retained.
- Added brief motion for the newest attempt segment and clue cells, and kept the result reveal motion. All three respect reduced motion. Shortened the visible hide control after reviewing the 320 px screenshot while retaining its full accessible label.
- All 18 automated tests passed. ESLint and the production build passed. Headless Chrome verified valid and rejected submissions, all eight segment states, Daily refresh, league-filtered practice, keyboard selection of Pavlović from unaccented input, hints, the deduction toggle, reduced motion, 320 px and desktop layouts, win and loss cards, Spotlight, sharing, and separate saved statistics. No browser console errors or failed requests were reported.

### Stadium atmosphere and result link
Reused the local stadium image with a navy treatment in the upper matchday area. Added three decorative programme accents beside the mode controls and hid them at narrow widths. Kept the comparison grid on its existing solid surface. Removed the Spotlight disclosure from the game and placed the existing ID-matched Learn More destination among the result actions.

All 18 tests, lint and the production build passed. A process-local missing-link fixture returned no URL for the optional action. Desktop and mobile Chrome checked active-play link concealment, the correct Bayern profile on a completed win and loss, Daily reload, league practice, hints, statistics, sharing and scrolling. The browser recorded zero failed requests and console errors.

### Dual-mode home entry

Moved mode selection beneath the stadium hero into two editorial cards with equally prominent start buttons. Daily explains the shared puzzle and streaks. Unlimited Practice groups its league selector with the replay and live-demo description. Both use the existing game entry handlers.

Chrome verified side-by-side cards at 1260 px and stacked cards at 320 px without page overflow. Both start actions worked, including Bundesliga practice, and the gameplay regression run passed. All 18 automated tests, ESLint and the production build passed.

### Matchday navigation and completed-round hierarchy

Added All Modes and two persistent mode controls with an accessible current-mode indication. A practice round with submitted guesses resumes when revisiting the same league in the current page session. Starting practice with a different league prompts before replacing that round. Daily persistence and the storage schema are unchanged.

The Daily completion state now labels the finished challenge, retains guesses used, and offers Play Unlimited. The result card precedes Match Analysis / Guess History. The stadium pitch outlines use lower opacity.

All 18 tests, lint, and the production build passed. Chrome checked navigation in both directions, All Modes, a completed Daily lockout, practice resumption, cancelling a league replacement, hints, wins and losses, sharing, saved stats and responsive layouts. The first browser run had a quoting error in its test assertion; the corrected run passed with zero console errors or failed requests.

### Stage 3 — Share Results legend

Daily and Unlimited share text now follows the emoji grid with a numbered attribute key and a feedback-color key. The formatter reads each clue by its Guess Log column key. Exact-output tests cover a Daily win and an Unlimited loss, including shuffled clue keys, line breaks, mode identifiers, and spoiler-free content. All 19 tests passed. ESLint and the Vite production build passed.

### Final product polish and functional QA

Revised the practice invitation, set the requested home league-strip order, and muted the gameplay München footer mark. The existing masthead already brands both screens. Different now uses the same dark gray and light text in the key and cells. Guess history shows guidance before the first valid attempt. Hint progress uses the active round’s valid guesses and existing threshold. A native rules dialog beside the legend explains the six actual comparisons, arrows, attempt limit, and hint behavior.

The local autocomplete fix addresses blur dismissing options before click and direct submission previously requiring a selected ID even for an exact normalized name or alias. Unit coverage now checks real Rüdiger, Pavlović and Mbappé variants, including both Pavlović players, plus independent league and club results. All 22 unit tests, lint and the production build passed.

Local Chrome checked desktop mouse and emulated touch at 320px and 390px, forced blur during a tap, scrolling, and exactly one guess after submission. The full-game smoke suite initially inherited a prior test’s saved Daily guess; it passed with a fresh browser profile. Checks included Daily restore, hint progress, rules dismissal and focus return, practice wins and losses, empty history, result and row animation styles, clipboard success and fallback, and result profile hrefs. All 18 portraits decoded with zero failed resource requests or console errors. A sampled stored Wikipedia URL (Bruno Fernandes) returned HTTP 200. Physical phones and their software keyboards were not tested.

### Local portrait expansion

Checked the 132 uncovered answer IDs and 60 additional guess-only IDs against Wikidata. The selection required the roster birth date and an association-football occupation on the entity, player evidence on the Commons file, a named author, and an accepted license and license URL. Checked categories for additional named photos when the first pass was insufficient. Resized and JPEG-reencoded selected images proportionally and reviewed contact sheets. Some sources are match-action photos. The per-player audit distinguishes rejected or unresolved records from players outside the secondary batch.

Added 117 curated and 22 guess-only portraits. Curated coverage rose from 18/150 to 135/150; full-roster coverage rose from 18/2,548 to 157/2,548. Portrait JPEGs total 5,895,433 bytes. Original photo files, original credits, and all non-photo roster fields were compared with the committed versions. All 22 tests, lint, and production build passed. Chrome decoded all 157 files at 1280px, 390px and 320px under /pitchguess/. Aaron Hickey appeared in autocomplete and the guess row; Ademola Lookman remained concealed as a candidate and appeared on the completed result card. Missing-player fallback and mouse/touch-emulated selection checks passed.

### Portrait visibility follow-up

Read the roster referenced by the public JavaScript bundle and found 18 photo mappings. In a fresh public Unlimited round, David Raum's result used the bundled silhouette, while submitted Jude Bellingham and Harry Kane rows loaded their mapped JPEGs. The reported silhouettes for those two guess rows could not be reproduced. The 157-photo expansion had only been integrated locally.

Added Adam Wharton (Q113488911) from a separately named Commons crop by Chensiyuan under CC BY-SA 4.0. The earlier batch omitted him because its P18 filename/description check was inconclusive. Local coverage is now 158/2,548, including 135/150 answers. Updated the roster mapping, credits, source manifest, coverage audit and README.

Chrome checked actual rendered image sources and dimensions at the local Pages path. At desktop width, Raum was concealed in autocomplete and revealed on a win. Bellingham, Kane and Wharton had JPEGs in guess history. At 390px, Schlotterbeck had a portrait after eight misses, Cole Palmer used the fallback on a completed round, and Daily guess history loaded Kane. An initial test selected a different practice answer because the previous answer is excluded on replay; the check was rerun with independent rounds. All 22 tests, lint and the production build passed.

### Recognizable-player portrait refresh (local)

Filled the twelve requested missing portraits. Updated Guirassy (September 2025), De Jong (2025) and Çalhanoğlu (2023). The March 2025 federation photograph of Çalhanoğlu shows his back; the selected Inter crop shows his face. Kept the existing Foden portrait after comparing the licensed January 2025 Paris match gallery, including the lineup crop and samples across the match. Its wide shots gave less facial detail. The Arda Güler source describes a 2025 appearance but has a June 2026 date field; the manifest records that discrepancy. The roster now has 170 credited portraits, including 142 of 150 answers.

Reviewed identity against roster IDs and birth dates, Commons source descriptions and individual images. Source records include author, terms, date evidence and crop notes. The Kenan Yıldız crop credits the Hungarian Football Federation and derivative creator and links the federation's source and attribution permission. Guirassy uses a federation photograph marked public domain by its publisher. Selection was limited to the requested names.

## December 9, 2026 — Playtest usability pass

- In the first-time desktop playtest, Daily #003 was solved in two guesses (Kylian Mbappé, then Gabriel). The age arrow pointed the right way, but the player opened the rules to confirm the yellow range and how to read a gray number with an arrow. Searching `Gabriel Magal` failed, while `Gabriel` found the Arsenal defender.
- The Premier League practice round contained one Saka guess. Switching to Daily and back preserved it, but refreshing returned to the home screen and reset the practice selection. The La Liga hint and Ademola Lookman loss belonged to a separate All Big Five round started after that refresh. Cross-league suggestions in Premier League practice are an intentional product choice. The filter applies to the curated mystery pool.
- At 390 CSS pixels, the early history columns were visible and the age and number needed a horizontal scroll. With several guesses, the newest row was far from the input. The new compact Latest Guess card uses the same six comparisons as the history and renders at widths up to 44rem. The history keeps its sticky player column and shows directional guidance when it overflows.
- Added Gabriel's verified Magalhães alias to the existing Arsenal ID, ranked selectable suggestions ahead of disabled guesses, and distinguished unavailable matches, duplicates and missing selections. The game still uses the same roster and curated answer IDs.
- Practice now stores its league, answer ID, ordered guesses and revealed hint with the existing save. Attempts, completion, comparisons and deduction are derived. The home screen offers Resume, the mode switch keeps the current game, and Play Again creates a new round. The league explanation appears before the first guess.
- Numeric interpretations use the comparison engine's two-unit close threshold and season-age values. The application uses the roster's shirt-number domain of 1–99. Existing UTC daily selection and saved statistics remain compatible.
- Verification passed 25 Node tests. Headless Chrome on the local production preview passed selection at 1280, 663, 320 and 390 CSS pixels. At both narrow widths, the regression compared all six rendered values and statuses at guesses 1, 3 and 7, checked a long club name and sticky horizontal history, and compared the exact Premier League answer ID, guesses and hint through mode switching and refresh. It also exercised invalid and duplicate submissions, a loss and a win, replay, real local clipboard copy, and the fallback with a simulated clipboard denial. Touch input was browser-emulated. Real iOS Safari, Android Chrome, and device keyboards were outside this run.
