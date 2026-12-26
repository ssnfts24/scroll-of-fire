"use strict";

// The Sphere labeling pass (Aaron, Nov 30, 2026, 11:31 PST, over
// his screenshot of the live Sphere page on his Galaxy A16 after
// PR #433 landed — the stage itself stood whole, and the labels
// were the sore point: "Something needs to be done with this
// labeling").
//
// His shot showed Moon name pills crowding the top arc nine at
// once, colliding, half-hidden behind the open day card, Moon 8
// clipped to "loon 8" at the card's edge; the equinox/passage
// text truncated behind the pills; the day-number plates smeared
// into an overlapping stack along the lower arc, running under
// the "See the whole Sphere" button; year-view labels fighting
// behind an open inside-the-day card.
//
// The settled scheme is the floor (Aaron's standing design, both
// surfaces): at whole-year view the Moons carry NUMBER markers
// 1–13; at most TWO name pills ever stand — the selected Moon's
// and today's Moon's. Inside a Moon or a day, only that view's
// own labels stand. And the collision law for every Sphere
// label: a label never overlaps another label, the day card, or
// a control; when space is short it steps down — full pill →
// number marker → small dot → hidden — and a label behind the
// open day card hides; it never peeks from the card's edges.
//
// This suite fences that shape in the source. It is the
// signature file of the labeling pass's R1.7 guard declaration
// in tests/homepage-sphere.test.js. The behavioural proof (the
// overlap census, zero overlaps and zero clipped labels at
// 360×800, 390×844, 412×915 across year, Moon, day and
// day-card-open states, before and after) stands in
// your_files/sphere-labeling-fix-2026-11-30.md.

const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const root = path.resolve(__dirname, "..");
const read = relative => fs.readFileSync(path.join(root, relative), "utf8");

const MANAGER = "docs/assets/js/sphere/living-time-sphere-label-manager.js";

test("the day card and the Hearth buttons are ground the label pass knows", () => {
  const code = read(MANAGER);
  assert.ok(code.includes('querySelector?.(".dw-chip")'), "the pass reads the day-world chip");
  assert.ok(code.includes("let cardRect = null;"), "the chip's rect is kept as cardRect");
  assert.ok(code.includes('["hearth-centre-leave", "hearth-centre-enter"]'), "both Hearth buttons are looked up");
  assert.ok(code.includes("if (cardRect) blockedRects.push(cardRect);"), "the card's ground blocks placement like any control");
  assert.ok(code.includes("chipEl,\n        todayMoon,\n        dayEntered,"), "the live ground — the chip element, today's Moon, the entered flag — rides into the track loop's context");
  assert.ok(code.includes('cardRect ? "card" : "nocard"'), "a card opening or closing re-runs the pass");
});

test("Moon forms: pills only for the selected and today's Moon, markers for the rest", () => {
  const code = read(MANAGER);
  assert.ok(code.includes("function _applyMoonForm(el, moon, form, shownMoon)"), "one writer owns a Moon label's form");
  assert.ok(
    code.includes('form: (moon === selectedMoon || moon === todayMoon) ? "pill" : "marker",'),
    "a Moon enters placement as a pill only when selected or today's; every other Moon enters as a number marker"
  );
  assert.ok(
    code.includes('if (dayEntered && moon !== selectedMoon && moon !== todayMoon) continue;'),
    "with a day entered, only that view's own Moon labels stand"
  );
  assert.ok(code.includes("function _moonPillText(moon, shownMoon)"), "the pill text is composed in one place");
  assert.ok(code.includes('`Moon ${moon} · ${name}`'), "the shown Moon's pill carries its name, as the armillary composes it");
});

test("placement walks the step-down ladder and never force-places a crowd", () => {
  const code = read(MANAGER);
  assert.ok(code.includes('? ["pill", "marker", "dot"]'), "a pill steps down pill → marker → dot");
  assert.ok(code.includes(': ["marker", "dot"];'), "a marker steps down marker → dot");
  assert.ok(
    code.includes("if (!rectBox && !selected) {\n          _hideLabel(el);\n          continue;\n        }"),
    "what cannot stand at any form hides for the pass"
  );
  assert.equal(
    code.includes('runtimeProfile === "observatory"'),
    false,
    "the observatory force-place that stacked every Moon name, overlaps and all, is retired"
  );
});

test("the fit governance arbitrates every pass in fit mode", () => {
  const code = read(MANAGER);
  assert.ok(
    code.includes('const fitGoverns = keeperLabelMode !== "always";'),
    "the collision law is not a preference a stage width can switch off"
  );
});

test("the card law: nothing stands on the day card's ground, at rest or in motion", () => {
  const code = read(MANAGER);
  assert.ok(code.includes("const cardPadded = {"), "after every shift, a Moon label still on the card's ground is checked");
  assert.ok(code.includes("if (placement.selected) selectedTarget = null;"), "a hidden selected pill takes its connector down with it");
  assert.ok(code.includes("let liveCard = ctx.cardRect || null;"), "the track loop carries the card law between passes");
  assert.ok(code.includes("entry.trackHidden = true;"), "a label ridden under the card hides until its anchor leaves the card's ground");
  assert.ok(
    code.includes("if (cardRect && rectsOverlap(chosen.box, cardRect)) {"),
    "a floating card whose last-resort ground is the day card's hides instead of truncating under it"
  );
  assert.ok(code.includes("const liveEntered ="), "the track loop reads the ground live, not only as the last pass left it");
  assert.ok(code.includes("ctx._liveCardRect"), "a card that opens between passes gets its ground measured in the loop");
  assert.ok(code.includes("Labeling law widening (Aaron, Nov 30, 2026)"), "the in-motion pair-hide answers at every stage width, so a pair the shifts cannot separate never stands overlapped");
});

test("day plates: covered or clipped plates hide; context Moons thin to week anchors in a day", () => {
  const code = read(MANAGER);
  assert.ok(code.includes("const railSuppressed = !!railRectProbe && ("), "a rail plate's ground is probed before it stands");
  assert.ok(code.includes("|| blockedRects.some(blocked => rectsOverlap(railRectProbe, blocked))"), "a plate never stands on blocked ground — the Hearth buttons, the Play bar, the protected chrome");
  assert.ok(code.includes("railRectProbe.x + railRectProbe.w > offsetX + stageRect.width + 1"), "a plate never stands cut by the stage's edge");
  assert.ok(code.includes("|| dayEntered;"), "with a day entered the context discipline holds at every band, so the ring thins to week anchors around the entered Moon");
});

test("the armillary respects the manager's forms", () => {
  const code = read("docs/assets/js/sphere-armillary.js");
  assert.ok(code.includes('el.getAttribute("data-label-form")'), "the name writer reads the recorded form");
  assert.ok(code.includes('form === "marker"'), "a marker carries the bare number");
  assert.ok(code.includes('form === "dot"'), "a dot carries nothing");
});

test("the stepped forms are dressed in the unprotected sheet", () => {
  const css = read("docs/assets/css/sphere-armillary.css");
  assert.ok(css.includes(".sphere-moon-label.is-marker"), "the number marker has its dress");
  assert.ok(css.includes(".sphere-moon-label.is-dot"), "the dot has its dress");
  assert.ok(css.includes("width: 9px;"), "the dot is a small disc");
  assert.ok(css.includes('.sphere-moon-label[data-label-form="pill"]'), "the pill form has its own rule");
  assert.ok(css.includes("max-width: 12.5rem;"), "a name pill gets room for its whole name — it is placed honestly or stepped down, never clipped mid-word");
});

test("the protected stylesheet is byte-unchanged by this pass", () => {
  const bytes = fs.readFileSync(path.join(root, "docs/assets/css/living-time-sphere.css"));
  const hash = crypto.createHash("sha256").update(bytes).digest("hex");
  assert.equal(
    hash,
    "7629c4fa8b25dbd31a618d9673bb4ace820f11f580d7405cf0dd13954802c327",
    "living-time-sphere.css as it stands since the Label Discipline build's named declaration (Dec 3, 2026: the semantic labels' face made solid rgb(5, 12, 20), was rgba(5, 12, 20, .88) — a standing card is opaque, the ghosting Aaron named; the Day-Plus build's live-today card rules stand in the sheet beside it; it follows the Equation build's declaration (the ≤620px Moon-pill ellipsis cap removed, so a pill takes its name's true width and this suite's own fit law measures the truth; nothing else in the sheet changed); any future change must update this hash under its own named declaration; the days-visibility build's named declaration (Dec 6, 2026) appends the wave and enter-fade rules at the sheet's end, no standing rule edited; the Site Successor's named declaration (Dec 25, 2026) adds the clarity §v touch law — the container and its three faces under touch-action: none after the 3D canvas's own rule, the 2D canvas face named for the first time; no standing rule edited"
  );
});

test("the page carries the labeling cache stamps", () => {
  const page = read("docs/living-time-sphere.html");
  const stamps = page.match(/lb=20261130-labeling/g) || [];
  assert.equal(stamps.length, 3, "the label manager, the armillary script and the armillary sheet all carry the labeling stamp");
});
