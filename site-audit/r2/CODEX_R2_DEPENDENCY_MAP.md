# CODEX R2 — Dependency Map

## npm scripts

| Script | Command |
| --- | --- |
| `test` | `node --test tests/*.test.js` |
| `audit` | `node scripts/audit-site.mjs` |
| `scroll:freeze` | `node scripts/scroll-source-audit.mjs freeze` |
| `scroll:audit` | `node scripts/scroll-source-audit.mjs audit --write` |
| `scroll:build` | `node scripts/build-scroll-library.mjs` |
| `scroll:search` | `node scripts/build-scroll-search.mjs` |
| `scroll:search:check` | `node scripts/build-scroll-search.mjs --check` |
| `scroll:editorial` | `node scripts/build-scroll-editorial.mjs` |
| `scroll:editorial:check` | `node scripts/build-scroll-editorial.mjs --check` |
| `spark:relations` | `node scripts/build-spark-relations.mjs` |
| `spark:relations:check` | `node scripts/build-spark-relations.mjs --check` |
| `paths:graph` | `node scripts/build-link-graph.mjs` |
| `paths:graph:check` | `node scripts/build-link-graph.mjs --check` |
| `site:catalog` | `node scripts/build-site-catalog.mjs` |
| `site:catalog:check` | `node scripts/build-site-catalog.mjs --check` |
| `pages:registry` | `node scripts/build-page-registry.mjs` |
| `pages:registry:check` | `node scripts/build-page-registry.mjs --check` |
| `search:index` | `node scripts/build-search-index.mjs` |
| `search:index:check` | `node scripts/build-search-index.mjs --check` |
| `search:packed` | `node scripts/build-search-index-packed.mjs` |
| `search:packed:check` | `node scripts/build-search-index-packed.mjs --check` |
| `data:packed` | `node scripts/build-packed-data.mjs` |
| `data:packed:check` | `node scripts/build-packed-data.mjs --check` |
| `r2:inventory` | `node scripts/build-r2-inventory.mjs` |
| `r2:inventory:check` | `node scripts/build-r2-inventory.mjs --check` |
| `r2:inventory:check:branch` | `node scripts/build-r2-inventory.mjs --check=branch` |
| `site:seal` | `npm run release:state && npm run site:catalog && npm run search:index && python3 scripts/r2-extract-documents.py && npm run r2:inventory` |
| `land:one-push` | `node scripts/land-one-push.mjs` |
| `validate` | `npm run test && npm run release:state:check && npm run site:catalog:check && npm run search:index:check && npm run search:packed:check && npm run pages:registry:check && npm run site:map:check && npm run r2:inventory:check:branch && npm run audit` |
| `validate:landing` | `npm run test && npm run site:catalog:check && npm run search:index:check && npm run search:packed:check && npm run pages:registry:check && npm run site:map:check && npm run r2:inventory:check && npm run audit` |
| `spark:mind` | `node scripts/build-shared-mind.mjs` |
| `spark:mind:check` | `node scripts/build-shared-mind.mjs --check` |
| `school:sittings` | `node scripts/build-sittings-room.mjs` |
| `school:sittings:check` | `node scripts/build-sittings-room.mjs --check` |
| `mind:ground` | `node scripts/build-mind-ground.mjs` |
| `mind:ground:check` | `node scripts/build-mind-ground.mjs --check` |
| `spark:tinymark` | `node scripts/build-tinymark-stores.mjs` |
| `spark:tinymark:check` | `node scripts/build-tinymark-stores.mjs --check` |
| `spark:knowledge` | `node scripts/build-spark-knowledge.mjs` |
| `spark:coverage` | `node scripts/check-spark-coverage.mjs` |
| `spark:shelves` | `node scripts/build-spark-shelves.mjs` |
| `spark:knowledge:check` | `node scripts/build-spark-knowledge.mjs --check` |
| `spark:shelves:check` | `node scripts/build-spark-shelves.mjs --check` |
| `release:state` | `node scripts/build-release-state.mjs` |
| `release:state:check` | `node scripts/build-release-state.mjs --check` |
| `site:map` | `node scripts/build-site-map.mjs` |
| `site:map:check` | `node scripts/build-site-map.mjs --check` |
| `road:strips` | `node scripts/build-road-strips.mjs` |
| `road:strips:check` | `node scripts/build-road-strips.mjs --check` |
| `library` | `node scripts/build-library.mjs` |
| `library:check` | `node scripts/build-library.mjs --check` |

## Workflows

- **build-sha-index.yml** (workflow_dispatch, push)
  - `|`
  - `|`
  - `|`
- **remnant-phase-1-tests.yml** (pull_request)
  - `|`
  - `node --test tests/remnant-legacy-guardrails.test.js`
  - `|`
  - `|`
  - `|`
  - `node --test tests/pwa-resilience.test.js`
  - `|`
- **remnant-phase-2-equinox-tests.yml** (push, pull_request)
  - `|`
  - `node --test tests/equinox-passage.test.js`
  - `|`
- **remnant-phase-3-alignment-sphere-tests.yml** (push, pull_request)
  - `|`
  - `node --test tests/alignment-ledger.test.js`
  - `node --test tests/living-time-sphere.test.js`
  - `|`
  - `|`
  - `node --test tests/equinox-passage.test.js`
  - `node --test tests/pwa-resilience.test.js`
  - `|`
  - `|`
- **validate-codex-data.yml** (push, pull_request, workflow_dispatch)
  - `node scripts/validate-codex-data.js`

## Scripts and the generated paths they reference

| Script | Referenced output paths (first 8) |
| --- | --- |
| `scripts/apply-living-nav.mjs` | `docs/living-time-sphere.html`, `docs/404.html`, `docs/offline.html`, `docs/caravan.html` |
| `scripts/apply-motion.mjs` | `docs/living-time-sphere.html`, `docs/404.html`, `docs/offline.html`, `docs/account.html` |
| `scripts/apply-one-nav.mjs` | `docs/living-time-sphere.html`, `docs/404.html`, `docs/aiyanas-world.html` |
| `scripts/apply-onward-door.mjs` | `docs/living-time-sphere.html`, `docs/aiyanas-world.html`, `docs/aiyana-dashboard.html`, `docs/404.html`, `docs/offline.html`, `docs/caravan.html`, `docs/sphere-example.html`, `docs/sphere-phone-prototype.html` |
| `scripts/apply-site-mobile.mjs` | `docs/living-time-sphere.html`, `docs/404.html`, `docs/offline.html`, `docs/caravan.html` |
| `scripts/apply-spark-presence.mjs` | `docs/living-time-sphere.html`, `docs/404.html`, `docs/offline.html`, `docs/caravan.html`, `docs/companions.html` |
| `scripts/apply-theory-work.mjs` | `docs/theory.html` |
| `scripts/audit-site.mjs` | — |
| `scripts/build-bright-stars.py` | — |
| `scripts/build-house-signary.mjs` | — |
| `scripts/build-kyoto-blossom.py` | `docs/assets/data/sphere-test-kyoto-blossom.json` |
| `scripts/build-library.mjs` | `docs/assets/data/library/library-manifest.json` |
| `scripts/build-link-graph.mjs` | `docs/assets/data/link-graph.json`, `site-audit/site-master-inventory.json` |
| `scripts/build-mind-ground.mjs` | — |
| `scripts/build-one-word-data.py` | `docs/assets/data/one-word-words.json`, `docs/scripture/data/lemma-index.json`, `docs/scripture/lemma.html`, `docs/scripture/data/manifest.json` |
| `scripts/build-packed-data.mjs` | — |
| `scripts/build-page-registry.mjs` | `docs/assets/data/page-registry.json`, `site-audit/site-master-inventory.json`, `docs/assets/data/link-graph.json` |
| `scripts/build-r2-inventory.mjs` | `site-audit/r2/document-extracts.json`, `docs/scroll/archive/Full_Scroll_Unsealed.txt`, `docs/development/TEMPORAL-AUTHORITY-CONTRACT.md`, `site-audit/r2/CODEX_R2_RESOURCE_REGISTRY.json` |
| `scripts/build-release-state.mjs` | `docs/data/release-state.json` |
| `scripts/build-road-strips.mjs` | `docs/data/site-map.json`, `docs/lineup.html`, `docs/data/road-stops.json` |
| `scripts/build-salmon-bonneville.py` | `docs/assets/data/sphere-test-salmon-bonneville.json` |
| `scripts/build-scroll-editorial.mjs` | `docs/scroll/data/editorial-edition.json`, `docs/scroll/evidence/claim-register.json`, `docs/scroll/evidence/register.md` |
| `scripts/build-scroll-library.mjs` | `docs/scroll/data/library.json`, `archive/Full_Scroll_Unsealed.txt`, `archive/edition.json` |
| `scripts/build-scroll-search.mjs` | — |
| `scripts/build-search-index-packed.mjs` | — |
| `scripts/build-search-index.mjs` | `docs/data/site-catalog.json`, `docs/scroll/data/library.json`, `docs/scroll/data/reader-segments.json`, `docs/scroll/search/lexicon/lexicon-index.json`, `docs/scroll/evidence/claim-register.json`, `docs/assets/data/library/library-manifest.json` |
| `scripts/build-shared-mind.mjs` | — |
| `scripts/build-site-catalog.mjs` | `site-audit/pr5a-body.md`, `docs/downloads.html`, `docs/data/site-catalog.json` |
| `scripts/build-site-map.mjs` | `docs/data/site-map.json` |
| `scripts/build-sittings-room.mjs` | `docs/assets/data/school-sittings.json` |
| `scripts/build-spark-knowledge.mjs` | `docs/data/site-map.json`, `docs/assets/data/codex-updates.json`, `docs/assets/data/moons.json` |
| `scripts/build-spark-relations.mjs` | `docs/data/site-catalog.json` |
| `scripts/build-spark-shelves.mjs` | `docs/assets/data/spark-shelves.json` |
| `scripts/build-tinymark-stores.mjs` | — |
| `scripts/build-world-lands.mjs` | `docs/data/site-catalog.json` |
| `scripts/check-spark-coverage.mjs` | `docs/assets/data/page-registry.json`, `docs/data/site-catalog.json` |
| `scripts/free_all_circuits.py` | — |
| `scripts/generate-equinox-passage-data.mjs` | `docs/data/equinox-passage/equinox-source-metadata.json`, `docs/data/equinox-passage/equinox-reference-2014-2027.json`, `docs/data/equinox-passage/equinox-passage-2014-2027.json` |
| `scripts/generate-pattern-calendar-vectors.mjs` | — |
| `scripts/hunt-dead-controls.mjs` | — |
| `scripts/import-spark-shelves.mjs` | `docs/assets/data/spark-shelves.json` |
| `scripts/land-one-push.mjs` | `site-audit/r2/document-extracts.json` |
| `scripts/r2-extract-documents.py` | `site-audit/r2/document-extracts.json` |
| `scripts/r2_02_acquire_sources.py` | — |
| `scripts/r2_02_build.py` | `docs/scripture/data/lemma-index.json`, `docs/scripture/data/context.json`, `docs/scripture/data/manifest.json`, `docs/data/site-map.json` |
| `scripts/r2_02_lib.py` | — |
| `scripts/r2_02_pages.py` | `docs/scripture/index.html`, `docs/scripture/about.html`, `docs/scripture/lemma.html` |
| `scripts/r2_02_reports.py` | — |
| `scripts/r2_02_verify.py` | `docs/scripture/data/manifest.json`, `docs/scroll/archive/Full_Scroll_Unsealed.txt`, `site-audit/r2-02/original-to-derived-comparison.json` |
| `scripts/scroll-source-audit.mjs` | — |
| `scripts/scroll_signal.py` | — |
| `scripts/spark-birth-audit.mjs` | — |
| `scripts/validate-codex-data.js` | `docs/assets/data/codex-updates.json`, `docs/assets/data/moons.json`, `docs/assets/data/field-notes.json`, `docs/assets/data/artifacts.json` |
| `scripts/witnessed-shelf.mjs` | — |

## Most widely shared runtime assets across deployed pages

| Stylesheet | Pages |
| --- | --- |
| `docs/assets/css/site-mobile.css` | 239 |
| `docs/assets/css/spark-companion.css` | 233 |
| `docs/assets/css/living-ui.css` | 195 |
| `docs/assets/css/animations.css` | 134 |
| `docs/assets/css/spark-turned-dress.css` | 128 |
| `docs/assets/css/spark-agent-seat.css` | 123 |
| `docs/scripture/assets/scripture.css` | 102 |
| `docs/assets/css/social-bridge.css` | 93 |
| `docs/assets/css/codex.css` | 91 |
| `docs/assets/css/navigation.css` | 75 |
| `docs/assets/css/living-moon-theme.css` | 60 |
| `docs/assets/css/story-layer.css` | 23 |

| Script | Pages |
| --- | --- |
| `docs/assets/js/spark-companion.js` | 236 |
| `docs/assets/js/spark-presence.js` | 232 |
| `docs/assets/js/site.js` | 210 |
| `docs/assets/js/living-ui.js` | 195 |
| `docs/assets/js/living-nav.js` | 195 |
| `docs/assets/js/motion.js` | 131 |
| `docs/assets/js/spark-turned-dress.js` | 128 |
| `docs/assets/js/spark-relations.js` | 127 |
| `docs/assets/js/spark-agent-seat.js` | 123 |
| `docs/scripture/assets/scripture.js` | 102 |
| `docs/assets/js/calendar/pattern-calendar-version.js` | 92 |
| `docs/assets/js/calendar/pattern-calendar-data.js` | 92 |

## Protected systems (do not modify)

- Frozen archive and hash manifests: `archive/`, `Full_Scroll_Unsealed`, `7_Ledger_and_Documentation/`.
- Scroll Library generated data: `docs/scroll/data/`, `docs/scroll/search/`, `docs/scroll/evidence/`.
- `docs/service-worker.js` and the Living Time Sphere calendar, temporal cursor and renderer (R1.7), documented in `docs/development/TEMPORAL-AUTHORITY-CONTRACT.md`.

## Deployment

- Netlify: `publish = "docs"`, no build step, so every generated artifact must be committed.
- GitHub Pages mirror/redirect status: **undetermined**; to be decided and documented in the deployment audit (R2-08). Pages use a `<base href>` switch for `ssnfts24.github.io/scroll-of-fire/`.

## Reproducible generation order

Stage any intentional new files before generation. Feature branches carry main's seals untouched during development: they run `npm run validate`, whose branch seal check reports staleness as pending re-seal. At landing, the one-push driver (SEALS-AT-LANDING-PLAN.md) regenerates the seals on the branch's final shape and commits them as a pre-seal, so the single merge push lands the sealed tree:

```sh
node scripts/land-one-push.mjs --branch <name> --push   # in the landing clone
# inside: site:seal on the final shape -> pre-seal commit -> validate:landing
# (strict: seals byte-match the tree) -> merge -> one push, tree-verified
```

The two `--check` commands are read-only. Catalog scanning uses an OS temporary directory, and both inventories use only index-listed paths. Run checks after the full test suite: the Scroll reader reproducibility test rebuilds tracked `docs/scroll/` outputs, which the R2 registry hashes.
