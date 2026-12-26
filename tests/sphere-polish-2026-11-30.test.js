"use strict";

// The Sphere polish pass (Aaron, Nov 30, 2026, 18:24 PST):
// "Making the sphere look somehow it should to vividly and
// visually show all the details. Even holographic like
// displays. Let's do that for the moon labels. Polish up the
// sphere and everything that relates to it." Taste calls are
// Witness's under Aaron's widened delegation of Nov 29–30,
// 2026, reported as decided in the deliverable.
//
// The pass gives the Sphere one light language. Ice-cyan is
// the instrument's projected light; warm gold stays the
// colour of meaning (the selected Moon, today, witnessed
// light, the Hearth). The Moon name pills become holographic
// plates — deep glass kept near-opaque under the standing
// readability law, a spectral sheen whose seat is set per
// label from where the label stands around the Sphere
// (--holo-shift), a luminous edge and a bright top rim.
// Number markers become light-points in a holographic ring;
// dots become pure light-points. Today's Moon is marked
// (data-holo-today) from the canonical coordinate and carries
// a gold under-edge. The day faces, the layered-year shells
// and crossing threads, the Hearth's held light, the small
// day card, the play bar and the app dock are polished in the
// same language.
//
// The labeling law is untouched and must not regress: the
// label manager is byte-unchanged, the placement ladder and
// blocked ground stand, and the overlap census reads zero in
// all 12 cells on this tree (proof in
// your_files/sphere-polish-2026-11-30.md). No size changes
// anywhere: backgrounds, borders, shadows, colours, and
// material strengths only. This suite is the signature file
// of the polish pass's R1.7 guard declaration in
// tests/homepage-sphere.test.js.

const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const root = path.join(__dirname, "..");
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");

test("the protected stylesheet is byte-unchanged by this pass", () => {
  const bytes = fs.readFileSync(path.join(root, "docs/assets/css/living-time-sphere.css"));
  const hash = crypto.createHash("sha256").update(bytes).digest("hex");
  assert.equal(
    hash,
    "7629c4fa8b25dbd31a618d9673bb4ace820f11f580d7405cf0dd13954802c327",
    "living-time-sphere.css as it stands since the Label Discipline build's named declaration (Dec 3, 2026: the semantic labels' face made solid rgb(5, 12, 20), was rgba(5, 12, 20, .88) — a standing card is opaque, the ghosting Aaron named; the Day-Plus build's live-today card rules stand in the sheet beside it; it follows the Equation build's declaration (the ≤620px Moon-pill ellipsis cap removed, nothing else); the polish is dressed in the unprotected sheets; the days-visibility build's named declaration (Dec 6, 2026) appends the wave and enter-fade rules at the sheet's end, no standing rule edited; the Site Successor's named declaration (Dec 25, 2026) adds the clarity §v touch law — the container and its three faces under touch-action: none after the 3D canvas's own rule, the 2D canvas face named for the first time; no standing rule edited"
  );
});

test("the label manager carries no polish code — the labeling law stands as landed", () => {
  const before = "docs/assets/js/sphere/living-time-sphere-label-manager.js";
  const src = read(before);
  assert.ok(src.includes('form === "marker"'), "the stepped forms stand");
  assert.ok(src.includes('form === "dot"'), "the dot form stands");
  assert.ok(!src.includes("holo"), "the manager carries no polish code — the light lives outside it");
});

test("the holographic plates are dressed in the unprotected armillary sheet", () => {
  const css = read("docs/assets/css/sphere-armillary.css");
  assert.ok(css.includes("Sphere polish: the holographic light"), "the polish section stands");
  assert.ok(css.includes("--holo-shift"), "the sheen's seat is the per-label property");
  assert.ok(css.includes('.sphere-moon-label.is-marker'), "the marker becomes a light-point");
  assert.ok(css.includes('.sphere-moon-label.is-dot'), "the dot becomes a pure light-point");
  assert.ok(css.includes('.sphere-moon-label.is-selected'), "the selected Moon's plate is warm gold glass");
  assert.ok(css.includes('[data-holo-today="true"]'), "today's Moon carries its gold under-edge");
  assert.ok(css.includes('data-calendar-face="true"'), "the day faces join the same light");
  assert.ok(css.includes(".sphere-play-bar-toggle"), "the play bar joins the gold-glass language");
});

test("the holo module owns only the light", () => {
  const js = read("docs/assets/js/sphere-holo-labels.js");
  assert.ok(js.includes('setProperty("--holo-shift"'), "it sets the sheen's seat");
  assert.ok(js.includes("remnant13Moons"), "today is read from the canonical coordinate");
  assert.ok(js.includes('setAttribute("data-holo-today", "true")'), "it marks today's Moon");
  assert.ok(!js.includes("textContent"), "it never renames a label");
  assert.ok(!js.includes("style.left") && !js.includes("style.top"), "it never moves a label");
  assert.ok(!js.includes("localStorage") && !js.includes("fetch("), "it touches no record and no network");
});

test("the page carries the polish: the module's tag and the cache stamps", () => {
  const page = read("docs/living-time-sphere.html");
  assert.ok(page.includes('assets/js/sphere-holo-labels.js?v=20261130-polish'), "the holo module loads");
  const stamps = page.match(/pl=20261130-polish/g) || [];
  assert.ok(stamps.length >= 4, "the changed assets carry the polish stamp");
  const lb = page.match(/lb=20261130-labeling/g) || [];
  assert.equal(lb.length, 3, "the labeling stamps stand as the labeling suite pins them");
});

test("the shells stand one step closer and the threads' points grow", () => {
  const js = read("docs/assets/js/sphere-layered-years.js");
  assert.ok(js.includes("NEIGHBOUR_STRENGTH = 0.72"), "neighbour shells at 0.72");
  assert.ok(js.includes("0.38 * strength"), "the Moon plate arcs stand stronger");
  assert.ok(js.includes("equinox-made-better+polish-2026-11-30"), "the version names the polish");
  assert.ok(js.includes("COLOUR_EQUINOX = 0xe8b759"), "the March thread keeps its pinned colour");
});

test("the Hearth's held light is polished, not redesigned", () => {
  const js = read("docs/assets/js/sphere-hearth-centre.js");
  assert.ok(js.includes("hearth-centre-halo"), "the halo pool stands under the bed");
  assert.ok(js.includes("0.82 + 0.18 * heartBreath"), "the flame's breath floor is raised");
  assert.ok(js.includes("0.7 + 0.28 * heartBreath"), "the bed's breath floor is raised");
  const css = read("docs/assets/css/sphere-hearth-centre.css");
  assert.ok(css.includes("the Hearth doors' light"), "the doors join the gold-glass language");
});

test("the day card and the dock are polished over their standing bases", () => {
  const adapter = read("docs/assets/css/sphere-day-world-adapter.css");
  assert.ok(adapter.includes("background: rgb(12, 8, 5)"), "the day card's base stands opaque — the Label Discipline build (Dec 3, 2026) superseded the pinned phone-width translucent base (rgba(12, 8, 5, 0.62)): a standing card is opaque, the ghosting Aaron named");
  assert.ok(adapter.includes("the day card's light"), "the card's polish section stands");
  const app = read("docs/assets/css/living-time-sphere-app.css");
  assert.ok(app.includes("the dock's light"), "the dock's polish section stands");
  const companion = read("docs/assets/js/sphere-companion-layer.js");
  assert.ok(companion.includes("sphere-day-world-adapter.css?v=20261130-daycardsmall&pl=20261130-polish"), "the adapter sheet's stamp carries the polish");
});
