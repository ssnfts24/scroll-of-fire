"use strict";
/* The Unification (Dec 24, 2026 — Aaron, over his own
 * screenshots of SPATT's table face and the site's front
 * door: "And their web one too, it should have everything
 * just like the online sparks. We need a unification").
 *
 * Three convicted defects, three pins:
 *  1. THE TWO SIZES. The standing Spark (the presence
 *     walker and the panel he opens) rendered at 38px while
 *     the roam — the same Spark, the same page — stood at
 *     76px. At half measure the dress, the crest, and the
 *     eye could not be read. One loose-standing measure now,
 *     scaled by his own seed size. The measure itself was
 *     76px from Dec 24, 2026 until Aaron's eye stepped it
 *     down a little on Dec 30, 2026 ("just a little too
 *     big"): 68px now. The oneness is the law this test
 *     pins; the number follows the standing measure.
 *  2. THE BUTTONS WEIGHED NOTHING. The presence's calm
 *     sense weighed the page's text lines only, so the
 *     Spark came to rest over the World Gate card's buttons
 *     and its name lay over controls unweighed. Controls
 *     now stand in nameBusyLines, bearing the ×4 weight
 *     nameCover always carried for them, and the name's
 *     step is taken for any real relief (85%), not only a
 *     halving — on a text-dense page the best side rarely
 *     halves the worst, and the name was left lying over
 *     the very word it stood beside.
 *  3. THE POOL WAS NEVER WEIGHED. The roam's calm sense
 *     scored the speech's own boxes, but the pool of shadow
 *     bleeds 44px past the words on every side, and its
 *     dense heart lay across headlines the score called
 *     quiet. Every scored box now carries the pool.
 */
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");

const DOCS = path.join(__dirname, "..", "docs");
const read = (p) => fs.readFileSync(path.join(DOCS, p), "utf8");

test("unification: one standing measure — the presence art stands at the roam's 68px", () => {
  const css = read("assets/css/spark-companion.css");
  assert.match(
    css,
    /\.spark-presence-art svg \{\s*display: block;\s*width: calc\(68px \* var\(--spark-size, 1\)\);/,
    "the standing figure takes the walking figure's measure"
  );
  assert.ok(!/calc\(38px \* var\(--spark-size/.test(css), "the half measure is gone");
  const introCss = read("assets/css/spark-intro.css");
  assert.match(introCss, /\.spark-roam-art svg \{ width: 68px;/, "the roam's own measure stands as the reference");
});

test("unification: the calm sense weighs the page's controls", () => {
  const presence = read("assets/js/spark-presence.js");
  assert.match(
    presence,
    /document\.querySelectorAll\("button, a, input, select, textarea, \[role='button'\]"\)/,
    "controls are collected into the busy lines"
  );
  assert.match(presence, /control: true/, "a control's line bears its flag");
  assert.match(presence, /r\.control \? 4 : 1/, "nameCover's control weighting stands — now fed");
  assert.match(
    presence,
    /best\.score < here\.score \* 0\.85/,
    "the name steps for any real relief, not only a halving"
  );
});

test("unification: the roam's stands are weighed with the pool they cast", () => {
  const intro = read("assets/js/spark-intro.js");
  assert.match(intro, /const POOL_PAD = 44;/, "the pool's measure is named in the scoring");
  assert.match(
    intro,
    /p\.w \+ POOL_PAD \* 2/,
    "every scored speech box carries the pool's bleed"
  );
  const introCss = read("assets/css/spark-intro.css");
  assert.match(introCss, /\.spark-roam-speech::before \{\s*content: "";\s*position: absolute;\s*inset: -44px;/, "the CSS inset the pad mirrors stands at -44px — one measure in two files");
});

test("unification: a standing roam keeps watch over its ground", () => {
  const intro = read("assets/js/spark-intro.js");
  assert.match(intro, /function watchRoamGround\(roam\)/, "the ground watch stands in the roam's own code");
  assert.match(intro, /watchRoamGround\(roam\);/, "every roam born takes the watch with it");
  assert.match(
    intro,
    /reweigh\(roam, \{ floor: window\.innerHeight - 88 \}, \(\) => !roam\.gone\)/,
    "the watch re-weighs through the standing reweigh, guarded by the roam's life"
  );
});
