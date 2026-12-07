# Player Spotlight sources and coverage

Sources retrieved December 7, 2026. The local profile manifest, `src/data/spotlightProfiles.json`, stores the verified player IDs, external URLs, publishers and retrieval dates. Biography entries also store the sources used for the biography, milestones and playing style. Club, league, nationality, role and shirt number shown in the UI come from the existing 2026/27 game roster. They describe that snapshot.

## Coverage and verification

- Nine of 150 curated answers have original, 50–80 word bios, milestones and style summaries based on dated club, league, federation or competition sources.
- All 150 have verified Learn More destinations. Nine link to primary sources and 141 link to English Wikipedia. Basic profiles use the roster name and attributes, without an inferred biography.
- The Wikidata `wbgetentities` API returned an English Wikipedia sitelink and a matching date of birth for 149 IDs. The Wikipedia `query` API independently confirmed the destination page and its `wikibase_item`. This verifies identity and link existence, not every claim in the linked article.
- The roster entry for Serge Gnabry (`Q59490`) has 1990-07-14. [FC Bayern](https://fcbayern.com/en/teams/first-team/serge-gnabry) and [the linked Wikipedia article](https://en.wikipedia.org/wiki/Serge_Gnabry) report 1995-07-14. The name, club and shirt number agree with the official club profile. The Spotlight cites the official profile and omits age and date of birth. The game roster was left intact to preserve clue behavior and saved rounds.

## Rights and attribution

Biography and style copy is original editorial prose. The app links to club, UEFA, FIFA, federation, league and union sources for facts and does not republish their photographs or extended text. Source publishers retain their rights. Wikipedia is an external reference only, and Wikidata identity metadata used to check links is available under [CC0](https://creativecommons.org/publicdomain/zero/1.0/). Existing roster provenance is documented in [roster/README.md](roster/README.md). Spotlight reuses the same 18 bundled player photographs and silhouettes. See [player photo credits](../public/photo-credits.md) for per-image creator credits, CC BY/CC BY-SA license links and terms.
