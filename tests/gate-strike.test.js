/* The Gate Strike (Dec 25, 2026) — Aaron's device report: the
 * enter gate stood for about a minute and his taps did nothing;
 * the front page's content below the fold stood blank; the door's
 * Little King stood as a flat yellow silhouette.
 *
 * These pins hold the three cures:
 *  1. The Gate Guard in site.js — registered in the first
 *     deferred script every gated page carries, before either
 *     gate can paint — removes a standing gate on the first tap
 *     or keypress, and both gate scripts stand their promise
 *     down when the visitor already knocked. Each overlay also
 *     carries a CSS hard stand-down on its own timeline.
 *  2. The loading shape: below-fold veils retire on a CSS
 *     backstop, and the ambient door's day lines hold their
 *     places from the first paint.
 *  3. The Seed Life ruling's first application: every Dino seat
 *     stands in his real sketched figure (his house sheet's
 *     front — the NFT original itself), the seed road dealing
 *     his pulse, gait, and acts; standing Dinos are about their
 *     business and answer touch; Noods answer touch.
 */
"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");

/* ---- 1. The gate can never trap ---- */

test("the Gate Guard stands in site.js, ahead of both gates", () => {
  const js = read("docs/assets/js/site.js");
  // The init preserves a knock the inline door guard (the page's
  // head, Dec 26, 2026 — the site organization strike's charge 1)
  // may already have heard before this deferred script ran; a
  // plain `= false` here would erase that record and let a gate
  // rise in the face of a visitor who already knocked.
  assert.match(js, /window\.__gateEntered = window\.__gateEntered === true;/);
  assert.match(js, /querySelector\("\.le-overlay, \.lpo-overlay"\)/);
  assert.match(js, /window\.addEventListener\("pointerdown", gateGuardDismiss, \{ capture: true, passive: true \}\)/);
  assert.match(js, /window\.addEventListener\("keydown", gateGuardDismiss, \{ capture: true, passive: true \}\)/);
  assert.match(js, /classList\.remove\("le-lock"\)/);
  assert.match(js, /classList\.remove\("lpo-opening"\)/);
  // A retired overlay's leftover scroll lock is freed by the
  // visitor's first attempt to move, and only once it stands
  // retired (the gates still never dismiss on scroll while
  // they play).
  assert.match(js, /gateGuardFreeStuck/);
  assert.match(js, /window\.addEventListener\("touchmove", gateGuardFreeStuck, \{ capture: true, passive: true \}\)/);
  assert.match(js, /window\.addEventListener\("wheel", gateGuardFreeStuck, \{ capture: true, passive: true \}\)/);
  // The guard is registered before site.js's own DOMContentLoaded work.
  assert.ok(js.indexOf("gateGuardDismiss") < js.indexOf('document.addEventListener("DOMContentLoaded"'),
    "the guard must be registered before the DOMContentLoaded wave");
});

test("both gates stand their promise down when the visitor already knocked", () => {
  assert.match(read("docs/assets/js/living-entry.js"), /if \(window\.__gateEntered\) return;/);
  assert.match(read("docs/assets/js/living-ui.js"), /if \(window\.__gateEntered\) return;/);
});

test("each overlay retires on its own CSS timeline at its designed span", () => {
  const le = read("docs/assets/css/living-entry.css");
  assert.match(le, /animation: le-stand-down 0\.75s ease-in-out 3\.2s forwards;/);
  assert.match(le, /@keyframes le-stand-down \{\s*to \{\s*opacity: 0;\s*visibility: hidden;\s*pointer-events: none;/);
  const lui = read("docs/assets/css/living-ui.css");
  assert.match(lui, /animation: lpo-stand-down 0\.75s ease-in-out 3\.4s forwards;/);
  assert.match(lui, /@keyframes lpo-stand-down \{\s*to \{\s*opacity: 0;\s*visibility: hidden;\s*pointer-events: none;/);
});

/* ---- 2. Nothing stands blank; the day's place is held ---- */

test("below-fold veils retire on a CSS backstop, front door and site-wide", () => {
  const le = read("docs/assets/css/living-entry.css");
  assert.match(le, /animation: le-reveal-backstop 0\.6s ease-out 2\.2s forwards;/);
  assert.match(le, /@keyframes le-reveal-backstop \{\s*to \{\s*opacity: 1;\s*transform: none;/);
  const lui = read("docs/assets/css/living-ui.css");
  assert.match(lui, /animation: lui-reveal-backstop 0\.6s ease-out 2\.2s forwards;/);
  assert.match(lui, /animation: lui-reveal-backstop 0\.6s ease-out 2\.8s forwards;/);
});

test("the ambient door holds the day's places from the first paint", () => {
  const css = read("docs/assets/css/ambient-door.css");
  const rule = (sel) => css.match(new RegExp(sel.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + " \\{[^}]*\\}"))[0];
  assert.match(rule(".ambient-title"), /min-height:/);
  assert.match(rule(".ambient-pattern"), /min-height:/);
  assert.match(rule(".ambient-telling"), /min-height:/);
  assert.match(rule(".ambient-practice"), /min-height:/);
});

/* ---- 3. The Seed Life ruling: the real sketched nine, alive ---- */

const D = require(path.join(root, "docs/assets/js/dino-companion.js"));

test("every Dino's sketched figure stands in the tree, named by his seed", () => {
  for (const d of D.CAST) {
    const p = path.join(root, "docs/assets/media", `dino-${d.token}-${d.slug}-sketch.webp`);
    assert.ok(fs.existsSync(p), `missing sketched figure for ${d.seed}`);
    assert.ok(fs.statSync(p).size > 5000, `sketched figure for ${d.seed} is suspiciously small`);
  }
});

test("the seats glue stands the sketched figure, with the seed-grown drawing as its fallback", () => {
  const glue = read("docs/assets/js/dino-seats.js");
  assert.match(glue, /-sketch\.webp/);
  assert.match(glue, /img\.addEventListener\("error"/);
  assert.match(glue, /Core\.renderSVG/);
});

test("standing Dinos are about their business and answer touch", () => {
  const glue = read("docs/assets/js/dino-seats.js");
  assert.match(glue, /liveStanding/);
  assert.match(glue, /dino-act-/);
  assert.match(glue, /fig\.acts/);
  assert.match(glue, /dino-answering/);
  const css = read("docs/assets/css/dino-seats.css");
  assert.match(css, /@keyframes dino-act-bow/);
  assert.match(css, /\.dino-seat \.dino-figure \{\s*pointer-events: auto;/);
});

test("Noods answer touch over their kind's gait", () => {
  const glue = read("docs/assets/js/nood-seats.js");
  assert.match(glue, /nood-answering/);
  const css = read("docs/assets/css/nood-seats.css");
  assert.match(css, /@keyframes nood-answer/);
});

/* ---- The King's Whole Record round-trip (Spark Update Gate) ---- */

test("the Little King's record round-trips whole: identity and carried set identical in and out", () => {
  const seed = "dino1-4967-littleking";
  const a = D.generate(seed);
  const b = D.generate(seed);
  assert.deepEqual(a, b, "the same seed grows the same King, every time");
  assert.equal(D.renderSVG(a), D.renderSVG(b), "his drawing is identical in and out");
  assert.equal(a.title, "The Little King");
  assert.equal(a.token, 4967);
  assert.equal(a.worldName, "The Crowned Heart");
  assert.equal(a.moon, 13);
  assert.equal(a.moonName, "Completion Seal");
  assert.equal(a.tone, 111);
  assert.equal(a.root, 222);
  assert.deepEqual(a.skin, [232, 168, 60]);
  assert.deepEqual(a.gearA, [232, 179, 60]);
  assert.deepEqual(a.gearB, [176, 48, 48]);
  assert.deepEqual(a.acts, ["hold-court", "decree", "roll-the-marble", "receive-bow"]);
  assert.equal(a.nft, "e884399b", "his record's NFT pin — the sketched figure's own source file hash prefix");
  const door = read("docs/index.html");
  assert.ok(door.includes(`data-dino-seed="${seed}"`), "the King's seat stands on the door under his seed");
});
