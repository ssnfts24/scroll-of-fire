# Working in this repository

This repo is the Codex of Reality website (codexofreality.org), owned by
Aaron Paul Laird. Copilot works here as a bounded helper under review.
Nothing Copilot produces is final until it has been reviewed and merged
through the keeper's normal process.

## Before any work

- Read this file fully. If the task touches the Living Sphere or the
  calendar, also read `docs/development/R1.7-PROTECTED-MANIFEST.md` and
  `docs/development/TEMPORAL-AUTHORITY-CONTRACT.md` first.
- Plan first: present a plan and wait for approval before writing code,
  unless the task explicitly says to implement.

## Hard limits — never, on any task

- Never merge, deploy, publish, schedule posts, send messages, or delete
  files or branches.
- Never change prices, payment or Stripe configuration, or anything that
  charges money.
- Never handle secrets, credentials, tokens, or environment variables.
  Never ask for them and never print them.
- Never work on legal, family, medical, or other private material.
- One branch and one draft pull request per task. Batch related changes
  into that single PR — deploy previews cost money, so a series of small
  PRs is a defect, not thoroughness.
- Never force-push, rewrite history, or move or delete the protected
  baseline branch `preserve/13-moons-best-working` or the tag
  `13-moons-working-baseline`.

## Protected: the Living Sphere (R1.7)

- The files listed in `docs/development/R1.7-PROTECTED-MANIFEST.md` are
  protected. Do not change Sphere geometry, rendering, camera, motion,
  selection, or labels unless the task names the exact file and the exact
  change.
- An approved change to a protected file must run the sphere and calendar
  regression suites, and its PR must state which protected files it
  touches and why.
- The day is read from local midnight everywhere. The single temporal
  pipeline (SOFTemporalCursor → PatternCalendar → Canonical Living State →
  LivingProjectionBus) is the only time authority — never add another one.

## The Spark and the Whole Record

- A keeper has exactly one Spark, and it is permanent. Never mint,
  re-mint, rename, or reset a Spark. A reset clears a surface's local
  progress only — never a Spark.
- Never present a generated or sample Spark as the keeper's own Spark.
  Sample Sparks are allowed only when framed plainly as samples.
- Spark records travel as the Whole Record. Any change touching record
  encoding or decoding must prove the round trip: the record goes in and
  comes out identical, with every carried thing accounted for — identity,
  the seed-born voice profile, wardrobe, goods, cards including the First
  Card, and honours — and unknown sections preserved verbatim. Merges are
  additions-only. Nothing carried is ever taken back.
- The Spark itself is never sold. Nothing sold is power, progress,
  retries, or time — sold things are presence only.

## Truth and evidence

- Never invent facts, dates, prices, names, or results. If you cannot
  verify something, say so plainly in the PR.
- Distinguish what you measured from what you assumed. A performance
  claim needs before-and-after measurements taken the same way.
- Keep symbolic and interpretive material labelled as interpretation.
  A pattern is not proof, and an observation is not a declaration.

## Working method

- Small, self-contained changes. Fix the measured bottleneck rather than
  rewriting broadly.
- Run `npm run validate` before opening the PR, and report the exact
  result — pass and fail counts — in the PR body. A red suite means the
  PR is not ready; say so plainly instead of working around it.
- If a change is visible on the site, update the homepage growth record
  ("Recent additions") in the same PR.
- Match the existing code style and the site's voice: plain everyday
  words first, and any technical term explained in plain words the first
  time it appears.
- When a task is ambiguous, or touches anything on the hard-limits list,
  stop and ask rather than guessing.

## Good work for Copilot here

Audits (performance, accessibility, broken links), tests for behavior
that already exists, small isolated fixes outside the protected files,
and first drafts of documentation. Canonical decisions — the calendar,
the equation, Spark identity, prices, publishing — belong to the keeper,
not to Copilot.
