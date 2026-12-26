"use strict";

// The Site-Living Round (Aaron, Nov 30, 2026, 20:07 PST):
// "Do whatever is best for this site to always stay living.
// And that means self sustaining also. This whole project
// needs to be able to live. Like financially as well. So the
// whole site needs to be want to be used. To whatever is
// best." The round builds the owed list of the checked paper
// (your_files/site-review-checked-2026-11-30.md), which
// Aaron's direction adopted:
//
//   1. The Witness Ledger's note field is the first working
//      card; the explainer and the story episode stand below
//      the tool they explain.
//   2. Two copy fixes: the downloads archive no longer says
//      accounts are coming (they are open), and the homepage
//      privacy line is scoped to the local record it names.
//   3. The Sphere's diagnostics (Clear Sphere Cache, Verify
//      Render Surface, the technical detail list) gain one
//      closed fold named Workbench. Retry 3D / Continue with
//      SVG stay in the fallback warning's action row: that
//      warning exists only when 3D has failed, and the pair
//      are its recovery, not standing controls — on a healthy
//      load none of the four stands in the open. Declared in
//      the R1.7 guard in tests/homepage-sphere.test.js; this
//      suite is that declaration's signature file.
//   4. The desktop bar was measured at 1,363 / 1,280 / 1,024
//      and on the phone: "Library" never clips (proof in the
//      round's deliverable). No nav change.
//   5. The homepage gains one day door under Today, leading
//      the loop — see today, choose one intention, write one
//      true line, see the week's shape. Nothing removed;
//      the archive follows, as it did.
//   6. The 7-day path's summary speaks in gentle words about
//      the visitor's own week, from their local record only,
//      under the Nov 18, 2026 law: invitations and welcome
//      only, never absence or guilt framing.
//
// No geometry, rendering, camera, motion, selection, label,
// or calendar code changes; the protected stylesheet is
// byte-unchanged; no record code is touched.

const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const root = path.join(__dirname, "..");
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");

test("the protected stylesheet is byte-unchanged by this round", () => {
  const bytes = fs.readFileSync(path.join(root, "docs/assets/css/living-time-sphere.css"));
  const hash = crypto.createHash("sha256").update(bytes).digest("hex");
  assert.equal(
    hash,
    "7629c4fa8b25dbd31a618d9673bb4ace820f11f580d7405cf0dd13954802c327",
    "living-time-sphere.css as it stands since the Label Discipline build's named declaration (Dec 3, 2026: the semantic labels' face made solid rgb(5, 12, 20), was rgba(5, 12, 20, .88) — a standing card is opaque, the ghosting Aaron named; the Day-Plus build's live-today card rules stand in the sheet beside it; it follows the Equation build's declaration (the ≤620px Moon-pill ellipsis cap removed, nothing else); this round dressed nothing in it; the days-visibility build's named declaration (Dec 6, 2026) appends the wave and enter-fade rules at the sheet's end, no standing rule edited; the Site Successor's named declaration (Dec 25, 2026) adds the clarity §v touch law — the container and its three faces under touch-action: none, set after the 3D canvas's own rule so it is the sheet's last word on the stage, the 2D canvas face named by a rule for the first time; no standing rule edited"
  );
});

test("Ledger: the note field stands before the explainer — the tool is the first working card", () => {
  const html = read("docs/ledger.html");
  const note = html.indexOf('id="note"');
  const explainer = html.indexOf('id="ledger-explainer"');
  assert.ok(note > -1 && explainer > -1, "both the note field and the explainer stand");
  assert.ok(note < explainer, "the note field comes first; the explainer follows the tool");
});

test("copy: the downloads archive no longer says accounts are coming", () => {
  const frag = read("docs/assets/data/downloads-archive.html");
  assert.ok(!frag.includes("when accounts open"), "the stale line is gone");
  assert.ok(frag.includes("accounts are open at the door"), "the true words stand in its place");
});

test("copy: the Ledger's privacy line is scoped to the local record it names", () => {
  /* The Local Witness Record panel stands on the Ledger now
   * (front-page redesign, M15) — the scoped line stands there. */
  const html = read("docs/ledger.html");
  assert.ok(!html.includes("All Codex data stays in this browser"), "the blanket reading is gone");
  assert.ok(
    html.includes("This record, your witness entries, readings, and notes, stays in this browser"),
    "the scoped line stands in the Local Witness Record panel"
  );
});

test("Sphere: the diagnostics live under one closed fold named Workbench", () => {
  const html = read("docs/living-time-sphere.html");
  assert.ok(html.includes('id="sphere-workbench"'), "the Workbench fold stands");
  assert.ok(!html.includes("<summary>Technical Details</summary>"), "the old fold name is retired");
  const fold = html.slice(html.indexOf('id="sphere-workbench"'), html.indexOf('id="sphere-renderer-fallback-pill"'));
  assert.ok(fold.includes('id="sphere-clear-renderer-cache"'), "Clear Sphere Cache is in the fold");
  assert.ok(fold.includes('id="sphere-verify-render-surface"'), "Verify Render Surface is in the fold");
  assert.ok(fold.includes('id="sphere-render-surface-verify-output"'), "the verify output is in the fold");
  assert.ok(!/<details[^>]*id="sphere-workbench"[^>]*\sopen/.test(html), "the fold stands closed");
});

test("Sphere: the fallback warning keeps its recovery pair, and every control stands exactly once", () => {
  const html = read("docs/living-time-sphere.html");
  const warning = html.slice(html.indexOf('id="sphere-renderer-fallback-warning"'), html.indexOf('id="sphere-workbench"'));
  assert.ok(warning.includes('id="sphere-retry-3d"'), "Retry 3D stays at the warning's hand");
  assert.ok(warning.includes('id="sphere-switch-svg"'), "Continue with SVG stays at the warning's hand");
  for (const id of ["sphere-retry-3d", "sphere-switch-svg", "sphere-clear-renderer-cache", "sphere-verify-render-surface"]) {
    assert.equal(html.split(`id="${id}"`).length - 1, 1, `${id} stands exactly once`);
  }
});

test("homepage: the roads stand under Today — See Today first, the Ledger one line away", () => {
  /* M21 (front-page redesign): the printed four-step block
   * retired; its steps are doors now. See Today is the first
   * road under the day band; the Ledger stands in the keeper's
   * strip; the intention stands with today on the Moons page. */
  const html = read("docs/index.html");
  const today = html.indexOf('id="ambient-door"');
  const roads = html.indexOf('class="front-roads"');
  assert.ok(today > -1 && roads > today, "the roads stand under the Today panel");
  const roadsHtml = html.slice(roads, roads + 2400);
  assert.ok(roadsHtml.includes('href="./living-time-sphere.html?view=today&amp;marker=today&amp;source=home"'), "step one: see today in the Sphere");
  assert.ok(roadsHtml.includes('href="./start.html"'), "the guided road in stands among the roads");
  const keeper = html.slice(html.indexOf('class="section-shell front-keeper"'));
  assert.ok(keeper.includes('href="./ledger.html"'), "step three: write one true line in the Ledger");
  const moons = read("docs/moons.html");
  assert.ok(moons.includes("data-codex-intention-row"), "step two: the intention stands with today on the Moons page");
});

test("the week's summary speaks in gentle words — presence only, never absence", () => {
  const js = read("docs/assets/js/living-codex.js");
  assert.ok(js.includes("function sevenDayWords"), "the gentle-words composer stands");
  assert.ok(!js.includes("saved activity."), "the bare count sentence is retired");
  const fn = js.slice(js.indexOf("function sevenDayWords"), js.indexOf("function sevenDayWords") + 2600);
  assert.ok(!/you missed|you have not|haven't|didn't|streak/i.test(fn), "no absence or guilt framing in the composer's words");
  assert.ok(fn.includes("This week"), "the words speak of the visitor's own week");
});
