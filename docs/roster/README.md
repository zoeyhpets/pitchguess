# 2026/27 roster provenance

This is the provenance report from the December 4 static build, retained as a historical record. The React application stores the roster at `src/data/players.json`, starts a new Daily series, and uses the same 150 curated candidates for both modes. It uses original stadium and silhouette artwork from the earlier builds. The static-only modes listed below belong to that earlier build. The React app now reuses the credited local player photos.

# 2026/27 roster sources and validation

The roster is a normalized adaptation of [OpenFootballBase Data 1.38.1](https://github.com/florentfougeres/OpenFootballBase-Data/releases/tag/data-1.38.1). The upstream manifest generated the release on **3 December 2026, 10:35 UTC**. PitchGuess inspected and validated the release on **4 December 2026**. The release archive SHA-256 is `7f7a2236892d38b1c91720f6f037241b27d04646d6cdc4eb0c92b8c2716f3abc`. The fixed age reference is **1 August 2026**.

The release archive supplies season-specific Parquet files for squad lists and club membership, plus tables for exact-day Wikidata dates of birth, career appearances and Wikipedia source revisions. The roster export uses the pinned manifest checksums in [validation.json](validation.json). [OpenFootball players](https://github.com/openfootball/players) was reviewed as a CC0 alternative. Its country-by-country records were insufficient for the required season club and shirt assignments, so it was not used.

## Counts

| League | Guessable | Daily stars | Unlimited stars | Clubs |
| --- | ---: | ---: | ---: | ---: |
| Premier League | 564 | 12 | 30 | 20 |
| La Liga | 501 | 12 | 30 | 20 |
| Bundesliga | 487 | 12 | 30 | 18 |
| Serie A | 548 | 12 | 30 | 20 |
| Ligue 1 | 448 | 12 | 30 | 18 |
| **Total** | **2,548** | **60** | **150** | **96** |

Of 2,778 input rows in the five competition codes, 230 were excluded. The validator checks known league and club membership, stable Wikidata IDs, exact birth dates, position and shirt formats, nationality mapping, source revision, departures and conflicting active clubs. Version 1.1 restored 15 players using [club and league checks](club-checks.tsv) to resolve overlapping squad records before running the remaining validation checks. The validator still rejects duplicate player IDs and unresolved duplicate shirt assignments within a club. Exclusion reasons may overlap. Ambiguous primary names are retained and disambiguated by club and league in search. Potentially ambiguous aliases are suppressed.

From 5 December 2026 UTC, Daily uses the [60-player Star players pool](featured-pool.json). Earlier Daily puzzles use the original 200-player pool and remain on the previous schedule. The new rotation uses each league once per five days and visits each star once per 60-day cycle. The pool was hand-curated for familiarity, using prominent internationals and established club players. The selection is editorial.

Unlimited defaults to [150 active players](unlimited-star-pool.json), an editorial selection of 30 per league. Its optional Extended roster combines all 150 stars with the earlier 300-player Unlimited pool, deduplicated. Across all leagues, each league has equal odds of selection. Photo rounds use the subset of answers with a local photo. Every mode accepts guesses from all 2,548 players. Existing local records and previously started Unlimited rounds can continue.

## Attribute decisions

- **Nationality** uses the squad source's reported sporting nationality. England, Scotland, Wales and Northern Ireland are separate matches within Europe. The game groups Türkiye, Georgia, Armenia and Israel in Asia, Russia in Europe, and Australia in Oceania. This is a geographic convention for feedback, independent of confederation membership. Unmapped nationalities were excluded.
- **Position** compares the recorded code. The roster supplies broad GK, DF, MF or FW where a specific role has not been corroborated. Version 1.1 has 49 independently sourced detailed outfield positions. The source and position for each checked player are listed in [position-checks.tsv](position-checks.tsv). Two identical codes match, and different codes in the same broad group are close.
- **Roster status and numbers** come from season squad lists. Some academy players are included. The upstream list is a snapshot and future transfers or number changes require a new release. Independent checks covered representative records in all five leagues. The full export was validated against the pinned source, with independent spot checks rather than individual club confirmation of every row.

| Cross-check | Season facts confirmed |
| --- | --- |
| [Premier League player profile](https://www.premierleague.com/en/players/494595/florian-wirtz/stats) | Florian Wirtz, Liverpool, Germany, #7, born 3 May 2003 |
| [La Liga player profile](https://www.laliga.com/en-GB/player/lamine-yamal) and [club squad](https://www.laliga.com/clubes/fc-barcelona/plantilla) | Lamine Yamal, Barcelona, #10, born 13 July 2007 |
| [DFB season squad](https://datencenter.dfb.de/en/competitions/bundesliga/seasons/2026-2027/teams/bayern-munich) | Bayern's Harry Kane #9, Jamal Musiala #10 and Michael Olise #17, with birth dates |
| [Serie A match sheet](https://images.legaseriea.it/image/private/fl_attachment/prd/xobshxzg0gulwmhxjg0s.pdf#page=1) and [league player profile](https://www.legaseriea.it/players/lautaro-javier-martinez) | Lautaro Martínez, Inter, #10, born 22 August 1997 |
| [PSG 2026/27 squad](https://www.psg.fr/en/mens-football/squad/season/2026-2027) and [club player profile](https://www.psg.fr/en/players/achraf-hakimi) | Achraf Hakimi, PSG, Morocco, #2, born 4 November 1998 |

## License and attribution

Credit to the OpenFootballBase contributors, the Wikipedia contributors listed by revision in [sources.tsv](sources.tsv), and Wikidata contributors. The adapted roster in `js/players.js` is shared under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) for Wikipedia-derived data. Wikidata facts are released under [CC0](https://creativecommons.org/publicdomain/zero/1.0/). The upstream [repository license](https://github.com/florentfougeres/OpenFootballBase-Data/blob/main/LICENSE) covers its project code. PitchGuess transformed the roster through filtering, deduplication, country and club normalization, aliases, selective role enrichment and answer curation. The [photo credits](photo-credits.md) give the original Wikimedia Commons file, author and Creative Commons license for each locally bundled player photo. These photo licenses are independent of the roster license.

## Rebuild the data

Download and extract the pinned release archive from GitHub. To regenerate the files, run `python3 data/prepare.py /absolute/path/to/extracted-release` from the game folder with Python 3.9+ and DuckDB installed. The script checks the input hashes and writes the static roster, attribution and validation report. Players opening the game need only a browser.
