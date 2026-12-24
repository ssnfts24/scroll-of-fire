"use strict";

/*
 * THE GUIDING — the site's side (House App Standard §9;
 * the One Massive Update — the website strike, Dec 24, 2026).
 *
 * §9's lines for a landing: each landing is checked before
 * it is spoken, and the landing is spoken by the side that
 * RECEIVES it, never by the side that sends. These tests
 * pin the site's shape of that law:
 *   - the note a led journey leaves carries the place only
 *     (page, path, at) — no line of text crosses;
 *   - the receiving side checks the landing against its
 *     own standing — this page, freshness, the place held
 *     in the receiver's own knowledge — and composes the
 *     arrival line there, from the place's own record;
 *   - an unchecked landing is silence: wrong page, stale,
 *     unknown place, a note still carrying a sender's line
 *     (the old shape) — none of them is spoken;
 *   - the Doors of the Spark's panel lead like the Ask's
 *     journeys do: a tap leaves the note, and the far
 *     side's Spark speaks the landing.
 */

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const repoRoot = path.resolve(__dirname, "..");
const read = (rel) => fs.readFileSync(path.join(repoRoot, rel), "utf8");

function loadModule(rel) {
  const context = vm.createContext({ console, module: { exports: {} }, exports: {} });
  context.globalThis = context;
  vm.runInContext(read(rel), context, { filename: path.basename(rel) });
  return context.module.exports;
}

const Guiding = loadModule("docs/assets/js/spark-guiding.js");
const PLACES = [
  { path: "moons.html", name: "The 13 Moons", about: "the year of thirteen moons, day by day." },
  { path: "shop.html", name: "The Shop", about: "calendars, decks, and things made by hand." },
  { path: "systems/frequencies.html", name: "The Frequencies", about: "the tones of the Moons and the days." }
];
const NOW = 1_700_000_000_000;

test("the note carries the place only — never a line", () => {
  const note = Guiding.noteFor({ href: "moons.html", at: NOW });
  assert.deepEqual(JSON.parse(JSON.stringify(note)), { page: "moons.html", path: "moons.html", at: NOW });
  assert.ok(!("line" in note), "a sender cannot put words in the far side's mouth");
  const foldered = Guiding.noteFor({ href: "systems/frequencies.html#top", at: NOW });
  assert.equal(foldered.page, "frequencies.html");
  assert.equal(foldered.path, "systems/frequencies.html");
  assert.equal(Guiding.noteFor({ href: "scroll/", at: NOW }), null, "a folder door is not a place note");
  assert.equal(Guiding.noteFor({ href: "https://cash.app/$CodexOfReality", at: NOW }), null);
  assert.equal(Guiding.noteFor({ href: "", at: NOW }), null);
});

test("the landing is spoken by the receiver, from the place's own record", () => {
  const note = Guiding.noteFor({ href: "shop.html", at: NOW });
  const line = Guiding.landingLineFor({ note, herePage: "shop.html", places: PLACES, now: NOW + 5000 });
  assert.equal(line, "This is The Shop. calendars, decks, and things made by hand.");
});

test("an unchecked landing is never spoken", () => {
  const note = Guiding.noteFor({ href: "shop.html", at: NOW });
  const at = (over) => Guiding.landingLineFor({ note, herePage: "shop.html", places: PLACES, now: NOW + 5000, ...over });
  assert.equal(at({ herePage: "moons.html" }), null, "a note for another page speaks nothing here");
  assert.equal(at({ now: NOW + Guiding.FRESH_MS + 1 }), null, "a stale note rests");
  assert.equal(at({ places: [] }), null, "a place the receiver's knowledge does not hold is not described");
  assert.equal(at({ note: { page: "shop.html", path: "nope.html", at: NOW } }), null, "an unknown path is not spoken");
  assert.equal(at({ note: null }), null);
  /* The old shape — a note carrying the sender's line — is
   * not honoured even when its line is well-formed: the
   * path it names is what is checked, and its text is
   * never read. */
  const legacy = { page: "shop.html", path: "shop.html", line: "Sender's words.", at: NOW };
  assert.equal(
    Guiding.landingLineFor({ note: legacy, herePage: "shop.html", places: PLACES, now: NOW + 1000 }),
    "This is The Shop. calendars, decks, and things made by hand.",
    "the receiver composes from the place, never from the note's text");
});

test("wiring: the Ask leaves place-only notes, struck by the core or its mirror", () => {
  const intro = read("docs/assets/js/spark-intro.js");
  assert.match(intro, /G\.noteFor\(\{ href, at: Date\.now\(\) \}\)/, "the note is struck by the guiding core when it stands");
  assert.match(intro, /spark-guiding\.js\?v=20261224-1/, "and the core rides beside the wayfinding");
  for (const call of ["leaveArrival(a.href);", "leaveArrival(road.href);", "leaveArrival(stop.path);",
    "leaveArrival(tour.origin);", "leaveArrival(back.from);"]) {
    assert.ok(intro.includes(call), `${call} — one argument: the place, nothing else`);
  }
  assert.ok(!/leaveArrival\([^)]*,/.test(intro.replace(/leaveArrival\(href\)/, "")),
    "no call site hands a line to the note any more");
  assert.ok(!intro.includes("function arriveLineFor"), "the sender's composer is removed, not bypassed");
});

test("wiring: the presence receives — checks, composes, spends — before it renders", () => {
  const presence = read("docs/assets/js/spark-presence.js");
  assert.match(presence, /await receiveArrival\(\);/, "the landing is received before the presence renders");
  assert.match(presence, /SparkGuiding\.landingLineFor\(\{\s*note,\s*herePage: pageKey\(\),\s*places: window\.SparkKnowledge\.places,/,
    "checked against this page and the knowledge this side holds");
  assert.match(presence, /spendArrivalNote\(\);/, "the note is spent whatever the check finds");
  assert.ok(!/note\.line/.test(presence), "the receiver never reads a sender's line");
  assert.match(presence, /leaveArrivalNote\(url\.pathname\.replace/, "a Door taken leaves the note for the far side");
  assert.match(presence, /url\.origin === window\.location\.origin/, "doors off the site leave nothing");
});

test("the mirrored note shape agrees with the core, field for field", () => {
  /* Both layers carry a fallback shape for when the core
   * has not loaded; the house convention pins the mirror
   * to the core so the two can never drift. */
  for (const rel of ["docs/assets/js/spark-intro.js", "docs/assets/js/spark-presence.js"]) {
    const src = read(rel);
    assert.match(src, /\{ page: (clean|path)\.split\("\/"\)\.pop\(\), path(: clean)?, at: Date\.now\(\) \}/, rel);
  }
  const core = Guiding.noteFor({ href: "a/b.html", at: 42 });
  assert.deepEqual(JSON.parse(JSON.stringify(core)), { page: "b.html", path: "a/b.html", at: 42 });
});
