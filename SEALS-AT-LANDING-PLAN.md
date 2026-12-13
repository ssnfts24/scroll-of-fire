# Seals at landing — the pipeline rule (foundation F6; one-push landing, Dec 9, 2026)

Plain words first. The **seals** are the generated files under `site-audit/r2/`
(the master inventory, the resource registry, the approved-public manifest, and
their sibling reports), together with the other `site:seal` outputs (the site
catalog's master inventory, the search index, the release-state extract). They
are a signed-off snapshot of the whole repository: every tracked file, its
hash, its group, and whether it may be published. They prove that the tree
they were generated from is the tree they describe.

## The old ways, and why they changed

Every branch used to regenerate the seals and commit them. Two branches
working at the same time each rewrote the same two big seal files from
different bases, so when they landed, the seals collided — PR #173 and PR #184
both paid a refresh merge, a full regeneration, and an extra deploy for a
conflict in files no human ever edits. The seals are a property of the
**landed tree**, not of any branch. Committing them per branch manufactured
conflicts and bought nothing. Foundation F6 (Dec 2026) therefore moved
regeneration to landing time: branches carried main's seals untouched, and the
landing ran merge → seal commit → validate → push.

That road pushed **twice** per landing — the merge, then the seal. On
Netlify's credit plans every production push is a deploy (15 credits), and
Dec 7–9, 2026 ran ~30 landings ≈ ~900 credits on deploys alone
(`netlify-cost-strategy-2026-12-09.md`). The seal had to fold into the landing
push itself.

## The one-push way (standing road since Dec 9, 2026)

**Branches validate; the landing driver seals the branch's final shape;
one push lands the sealed tree.**

- During development a feature branch carries main's seal files **untouched**,
  exactly as under F6. It never runs the inventory generator to commit output.
- `npm run validate` is the branch gate. Its seal step
  (`npm run r2:inventory:check:branch`) checks **consistency**, not freshness:
  - the committed seals must be a valid seal (their frozen-source integrity
    proof must match);
  - they must stand in one of the two lawful states (below);
  - the content guards stay strict on every branch: the frozen-source hash
    proof is recomputed, and any unclassified file fails generation;
  - for carried seals, staleness is **reported, not failed**: the check prints
    how many inventoried files this branch changed, added, or removed, and
    names the seal outputs the landing will regenerate.
- The registry tests follow the same split. Files a branch did not touch are
  hash-checked against the committed seals exactly as before. Protected files
  (the frozen archive, the ledger, the public Scroll copy) are hash-checked
  always — no branch may move them behind a pending re-seal. Files the branch
  did change are checked for internal consistency (the approved-public
  manifest must agree with the sealed registry) until landing proves them
  against disk. On a pre-sealed branch nothing changed after the seal commit,
  so **every** entry is disk-checked at full strength — a pre-seal is proven
  by the ordinary tests, not trusted.

### The two lawful seal states on a branch

1. **Carried** — main's landing seal, untouched since the seal commit. The
   normal state during development.
2. **Pre-sealed** — the landing driver regenerated the seals on this branch's
   final shape and committed them as the branch's last step before merging.
   Lawful only while **fresh**: the seals byte-match the branch's tree. A
   branch-carried seal that has gone stale (content committed after it) fails
   the branch check, with the repair named — re-run the landing preparation,
   or revert the seal files to main's.

No third state exists. A hand-edited seal file, or a regeneration committed
outside the driver, is out of order in both states.

## Landing, step by step (the driver, in the landing clone)

```sh
node scripts/land-one-push.mjs --branch <name> [--branch <name> ...] \
    [--pr <number>] [--from <owner/branch>] [--push]
```

Run it in the landing clone (`~/workspace/sof-landing-run`), nowhere else.
Given one or more PR branches (a batch lands in one push), the driver:

1. Fetches `main` and the branches into its own ref namespace.
2. **Checks the seal environment.** The document extract records PDFs as
   `parser-unavailable` when pypdf is absent, and with full statistics when
   it is present; the standing seals carry one flavor (today: the system
   python3's — `parser-unavailable`). If this environment would produce the
   other flavor, the driver stops: sealing there would rewrite every PDF
   record. Adopting the other flavor is its own named landing, never a
   side effect of this one.
3. Prepares the **final shape**: the first branch's tip with current `main`
   merged in, then any further branches of the batch merged in order.
4. Runs `npm run site:seal` on that shape — release state → site catalog →
   search index → document extract → R2 inventory, the canonical order.
   If generation changes anything outside the generated-output set
   (`site-audit/`, `docs/assets/search/`, `docs/data/`, `docs/sitemap.xml`,
   the release-state extract), the driver stops: the branch was not
   catalog-clean, and the fix belongs on the branch, not in a seal.
5. Commits the regenerated outputs as the **pre-seal** on the landing line.
6. Runs `npm run validate:landing` — the strict gate — **on the branch's
   final shape, before anything merges**. This is where the seal's
   guarantees now live: the strict check byte-matches the seals against
   exactly the tree that will be pushed, and the full test suite and audit
   run against that same tree.
7. Merges the prepared line into `main` and **verifies the merge commit's
   tree hash equals the validated tree hash**. The identity is by
   construction — `main` is an ancestor of the prepared line, so merging
   the line into `main` yields the line's own tree — and the driver checks
   it anyway; a mismatch restores `main` and stops, nothing pushed.
8. Pushes **once**, then re-reads the remote `main` and verifies its tree
   is still the validated tree.

Byte-identity with the two-push road is proven, not assumed: on Dec 9, 2026
the generators were re-run on the merged trees of PR #550 and PR #551 and
the rebuilt tree hashes matched the landed seal trees exactly
(`9e93132b…` and `d13472de…` — the whole tree, not a sample;
`~/workspace/your_files/one-push-landing-2026-12-09.md`).

### Landing windows

Landings run in **two windows a day**, batched — several ready PRs go through
one driver run and one push. The exception is a fix Aaron is blocked on:
that lands when it is ready, window or not. Work accumulates in PRs exactly
as before; only the merges bunch.

### When the driver stops

The two-push road (merge → `npm run site:seal` on main → seal commit →
`npm run validate:landing` → push) remains lawful whenever the driver stops
— a conflicted merge-in, a catalog-unclean branch, a validation failure, a
tree mismatch. Never force either road past a failed check.

## What did not change

- The strict check itself (`npm run r2:inventory:check`) is untouched and is
  still the landing gate — it now runs pre-merge, on the branch's final
  shape, against the exact tree the single push will land.
- No content-guard test was removed. The frozen-source proof, the
  never-approved-public groups, the classification coverage, and the
  extraction-evidence tests all run at full strength on every branch — and
  at full strength against **every** file on a pre-sealed branch.
- The site catalog and search index still regenerate on branches when pages
  change: they live in the published tree, other tests read them as ground
  truth, and they have not produced the collision pattern the seals did.
  At landing they regenerate once more, on the final shape, and ride the
  pre-seal with the R2 set.
- **Main must never sit with seals that do not match its tree.** Under the
  one-push road this is structural: the only trees pushed to main are trees
  whose seals were just byte-proven by `validate:landing`.
