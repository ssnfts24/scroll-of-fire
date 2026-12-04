"use strict";

/**
 * The Universal Spark, slice 1: the tap (Dec 3, 2026).
 *
 * Aaron adopted the four tap interactions (Dec 3, 2026,
 * 09:00 PST) with the shape that holds them: at most five
 * plain one-line options, each a real act, and "Ask me
 * anything" always standing beside them. These tests pin:
 *
 *  1. The option sets per tap context — today's acts, a
 *     shown day's acts, the Hearth room's acts, the crew and
 *     cast (whose tap is itself the act: their station's work
 *     stands in the card), and a visiting Spark (their days
 *     lit; the word option standing only where a Circle word
 *     road exists, a plain note where it does not).
 *  2. The witness gating: a day that already stands
 *     witnessed is never offered the witness act again, and
 *     an open Day World is never offered the open act.
 *  3. A station's work composed from the room's contents
 *     (sphere-hearth-centre's stationWorkFor): the fire's
 *     banked days, the lectern round, the years' line, the
 *     planters' Moon, the practice stone, the day desk —
 *     from the record, nothing invented.
 *  4. The visitor light plan: only true Pattern days
 *     (1..364) may be lit, each once, in order.
 *  5. The Update Gate line for this build: the tap module
 *     writes no storage of its own — its one write (witness)
 *     rides the standing witness writer — and the page
 *     loads the module after the Sphere Spark it rides.
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");

const Tap = require(path.join(root, "docs/assets/js/sphere-spark-tap.js"));
const Hearth = require(path.join(root, "docs/assets/js/sphere-hearth-centre.js"));

const ids = (built) => built.options.map((o) => o.id);

test("the tap: today's card offers today's real acts, ask standing beside them", () => {
  const built = Tap.optionsFor({ context: "today", witnessed: false, dayWorldOpen: false });
  assert.deepEqual(ids(built), ["open", "witness", "schedule"]);
  assert.ok(built.options.length <= 5, "at most five options");
  assert.equal(built.ask.label, "Ask me anything");
  assert.ok(!ids(built).includes("ask"), "the ask is never counted among the options");
  assert.equal(built.note, null);
  for (const o of built.options) {
    assert.ok(o.label.length > 0 && !o.label.includes("\n"), "each option is one plain line");
  }
});

test("the tap: a witnessed day is never offered the witness act again", () => {
  const today = Tap.optionsFor({ context: "today", witnessed: true, dayWorldOpen: false });
  assert.deepEqual(ids(today), ["open", "schedule"]);
  const day = Tap.optionsFor({ context: "day", witnessed: true, dayWorldOpen: false });
  assert.deepEqual(ids(day), ["open", "schedule", "today"]);
});

test("the tap: a shown day's card offers its acts and the road back to today", () => {
  const built = Tap.optionsFor({ context: "day", witnessed: false, dayWorldOpen: false });
  assert.deepEqual(ids(built), ["open", "witness", "schedule", "today"]);
  const labels = built.options.map((o) => o.label);
  assert.ok(labels.includes("Open this day"));
  assert.ok(labels.includes("Witness this day"));
  assert.ok(labels.includes("+ Schedule on this day"));
  assert.ok(labels.includes("Take me back to today"));
});

test("the tap: an open Day World is never offered the open act", () => {
  const built = Tap.optionsFor({ context: "day", witnessed: false, dayWorldOpen: true });
  assert.deepEqual(ids(built), ["witness", "schedule", "today"]);
  const hearth = Tap.optionsFor({ context: "hearth", dayWorldOpen: true });
  assert.deepEqual(ids(hearth), ["leave"]);
});

test("the tap: the Hearth room's card offers the shown day and the way out", () => {
  const built = Tap.optionsFor({ context: "hearth", dayWorldOpen: false });
  assert.deepEqual(ids(built), ["open", "leave"]);
  assert.equal(built.ask.label, "Ask me anything");
});

test("the tap: a crew or cast tap offers no act on another Spark — the work is the answer", () => {
  for (const context of ["crew", "cast"]) {
    const built = Tap.optionsFor({ context });
    assert.deepEqual(built.options, [], `${context}: no options`);
    assert.equal(built.ask.label, "Ask me anything", `${context}: the ask still stands`);
  }
});

test("the tap: a visitor's card lights their days; the word waits on the Circle road, said plainly", () => {
  const noRoad = Tap.optionsFor({ context: "visitor", hasWordRoad: false, lit: false, name: "Siram" });
  assert.deepEqual(ids(noRoad), ["light"]);
  assert.match(noRoad.note, /Circle weave/);
  const road = Tap.optionsFor({ context: "visitor", hasWordRoad: true, lit: false, name: "Siram" });
  assert.deepEqual(ids(road), ["light", "word"]);
  assert.equal(road.note, null);
  assert.equal(road.options[1].label, "Carry a word to Siram");
  const lit = Tap.optionsFor({ context: "visitor", hasWordRoad: false, lit: true, name: "Siram" });
  assert.equal(lit.options[0].label, "Let their days rest");
});

test("the tap: no context ever offers more than five options", () => {
  const contexts = [
    { context: "today", witnessed: false, dayWorldOpen: false },
    { context: "day", witnessed: false, dayWorldOpen: false },
    { context: "hearth", dayWorldOpen: false },
    { context: "crew" },
    { context: "cast" },
    { context: "visitor", hasWordRoad: true, lit: false, name: "Siram" },
    { context: "unknown" },
  ];
  for (const ctx of contexts) {
    const built = Tap.optionsFor(ctx);
    assert.ok(built.options.length <= 5, `${ctx.context} stays within five`);
    assert.equal(built.ask.id, "ask");
  }
});

test("the visitor light plan: only true Pattern days, each once, in order", () => {
  assert.deepEqual(Tap.lightPlanFor([231, 7, 231, 92]), [7, 92, 231]);
  assert.deepEqual(Tap.lightPlanFor([0, 365, -3, 2.5, "x", null, 364, 1]), [1, 364]);
  assert.deepEqual(Tap.lightPlanFor([]), []);
  assert.deepEqual(Tap.lightPlanFor(null), []);
  assert.deepEqual(Tap.lightPlanFor("231"), []);
});

test("a station's work, from the record: the fire counts the witnessed days", () => {
  const contents = { embers: { count: 12, gildedCount: 3 } };
  assert.match(Hearth.stationWorkFor("fire", contents, null), /12 witnessed days banked as embers/);
  assert.match(Hearth.stationWorkFor("fire", contents, null), /3 of them gilded/);
  const empty = Hearth.stationWorkFor("fire", { embers: { count: 0, gildedCount: 0 } }, null);
  assert.match(empty, /None stand banked yet/);
});

test("a station's work, from the record: the lectern round names cards and shelves", () => {
  const contents = { cards: ["first", "second"], goods: [{ id: "a", origin: "earned" }] };
  const work = Hearth.stationWorkFor("keeper-round", contents, null);
  assert.match(work, /2 cards rest on the lectern, the First Card first/);
  assert.match(work, /1 carried thing rests on the shelves/);
  assert.equal(Hearth.stationWorkFor("lectern", contents, null), work, "the cast's lectern post is the same round");
  const bare = Hearth.stationWorkFor("keeper-round", { cards: [], goods: [] }, null);
  assert.match(bare, /stands ready for the First Card/);
  assert.match(bare, /shelves stand empty/);
});

test("a station's work, from the record: years, planters, practice, day desk", () => {
  assert.match(
    Hearth.stationWorkFor("years", { roadWorlds: [3, 7] }, null),
    /same day in other years\. The road's worlds aboard: 3, 7\./
  );
  assert.match(
    Hearth.stationWorkFor("planters", { todayMoon: { n: 9, name: "Return Path", practice: "tending" } }, null),
    /Today's Moon is 9 · Return Path — its practice: tending\./
  );
  assert.match(Hearth.stationWorkFor("practice", { practiceToday: true }, null), /today stands in practice/);
  assert.match(Hearth.stationWorkFor("practice", { practiceToday: false }, null), /no practice stands on today yet/);
  assert.match(
    Hearth.stationWorkFor("day-desk", {}, { patternDay: 231, moon: 9, moonDay: 7 }),
    /Pattern Day 231/
  );
  assert.equal(Hearth.stationWorkFor("no-such-post", {}, null), "At work at their post.");
});

test("the room's crew and cast figures are pickable, and pick answers a crew tap with the work", () => {
  const src = read("docs/assets/js/sphere-hearth-centre.js");
  assert.match(src, /kind: "crew"/, "crew figures carry a crew pick");
  assert.match(src, /kind: "cast"/, "cast figures carry a cast pick");
  assert.match(src, /pickData\.kind === "crew" \|\| pickData\.kind === "cast"/, "pick answers the crew and cast kinds");
  assert.match(src, /hearth-centre-crew/, "the crew pick returns its own detail type");
  assert.match(src, /hearth-centre-cast/, "the cast pick returns its own detail type");
  assert.match(src, /sphere:spark-tap/, "the tap is announced for the tap layer");
  assert.match(src, /stationWorkFor\(pickData\.station, c, state\.shown\)/, "a crew tap's work comes from the contents");
  assert.match(src, /stationWorkFor\(pickData\.post, c, state\.shown\)/, "a cast tap's work comes from the contents");
});

test("the tap module writes no storage of its own — the witness act rides the standing writer", () => {
  const src = read("docs/assets/js/sphere-spark-tap.js");
  assert.ok(!src.includes("localStorage.setItem"), "the tap never writes storage directly");
  assert.ok(!src.includes("sessionStorage"), "the tap keeps no session store");
  assert.match(src, /CodexMemory\.recordWitness/, "the witness act rides CodexMemory.recordWitness");
  assert.match(src, /SphereRebuild/, "travel and opening ride the page's public roads");
  assert.match(src, /Ask me anything/, "the ask stands in the module");
});

test("the page loads the tap after the Sphere Spark, with its stylesheet", () => {
  const html = read("docs/living-time-sphere.html");
  const sparkAt = html.indexOf("assets/js/sphere-spark.js");
  const tapAt = html.indexOf("assets/js/sphere-spark-tap.js");
  assert.ok(sparkAt > -1 && tapAt > sparkAt, "sphere-spark-tap.js loads after sphere-spark.js");
  assert.ok(html.includes("assets/css/sphere-spark-tap.css"), "the tap stylesheet is linked");
});

test("with no page mounted, the visitor seam refuses honestly", () => {
  assert.equal(Tap.registerVisitor({ id: "x", element: null }), false);
  assert.equal(Tap.registerVisitor(null), false);
});
