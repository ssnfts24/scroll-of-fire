const assert = require("node:assert/strict");
const path = require("node:path");
const test = require("node:test");

const Observations = require(path.join(__dirname, "..", "docs/assets/js/spark-observations.js"));

/* Stages 4–5 of the massive update: the Spark reading the
 * keeper's own local record — signs, patterns, carrying,
 * the crew — and telling its own making. The lens is a
 * fixture in the exact shapes the intro digests: signs in
 * the SignsLog shape (the PD 227 "444" entry is Aaron's
 * first, Nov 29, 2026), carried lines as the Whole Record's
 * own module names them. */

const LENS = {
  today: { moon: 9, moonName: "Return Path", day: 4, dayOfPatternYear: 228 },
  sealedDays: [227, 228],
  signs: [
    { words: "444", patternDay: 227, moon: 9, moonDay: 3, moonName: "Return Path" },
    { words: "444", patternDay: 228, moon: 9, moonDay: 4, moonName: "Return Path" },
    { words: "a hawk over the field", patternDay: 200, moon: 8, moonDay: 4, moonName: "Deep Mirror" }
  ],
  carries: { lines: ["The Wayfarer's Lantern — earned", "Tensor Band — bought"] },
  crew: { lines: [], samples: ["Kalo", "Nan", "Seor", "Siram", "Galiri", "Raan"] },
  self: { name: "Luor", kindName: "Light", stageName: "Kindled", metText: "in Deep Mirror — Moon 8, Pattern Day 217" }
};
const ask = (q, lens) => Observations.answer(q, lens || LENS);

test("signs: the keeper's signs are read back with their coordinates", () => {
  const a = ask("what signs have I seen");
  assert.equal(a.kind, "signs");
  assert.match(a.text, /“444” — Moon 9 \(Return Path\), Day 3 — Pattern Day 227/);
  assert.match(a.text, /stands 2 times/);
  assert.match(a.text, /an observation, not a verdict/);
});

test("signs: a named sign is found by its own words", () => {
  const a = ask("have I seen 444 again");
  assert.equal(a.kind, "signs");
  assert.match(a.text, /444/);
});

test("signs: an empty log is answered honestly, with where signs live", () => {
  const a = ask("what signs have I seen", { ...LENS, signs: [] });
  assert.match(a.text, /No signs stand in the record I can read/);
  assert.equal(a.href, "living-time-sphere.html");
});

test("patterns: recurrences are observations with counts and days, never verdicts", () => {
  const a = ask("are there any patterns in my record");
  assert.equal(a.kind, "patterns");
  assert.match(a.text, /“444” stands on 2 days: Pattern Day 227, Pattern Day 228/);
  assert.match(a.text, /witnessed 2 days across 1 Moon/);
  assert.match(a.text, /An observation, not a verdict/);
  assert.ok(!/means|destiny|fortune/i.test(a.text), "no verdict language");
});

test("patterns: nothing recorded is answered as nothing, plainly", () => {
  const a = ask("any patterns", { ...LENS, signs: [], sealedDays: [] });
  assert.match(a.text, /Nothing repeats yet/);
});

test("carry: what the keeper carries is named, with how each thing came", () => {
  const a = ask("what do I carry");
  assert.equal(a.kind, "carry");
  assert.match(a.text, /The Wayfarer's Lantern — earned/);
  assert.match(a.text, /presence, never power/);
  assert.match(a.text, /I sell nothing myself/);
});

test("carry: already-owned is answered before any digging or buying twice", () => {
  const a = ask("do I already own the tensor band");
  assert.match(a.text, /You already carry it: Tensor Band — bought/);
});

test("carry: no whole record on the device is answered without guessing", () => {
  const a = ask("what do I carry", { ...LENS, carries: null });
  assert.match(a.text, /I don't find that record's copy on this device, so I won't guess/);
  assert.equal(a.href, "companions.html");
});

test("crew: the sample cast is framed as samples, never as the keeper's Spark", () => {
  const a = ask("who works the hearth");
  assert.equal(a.kind, "crew");
  assert.match(a.text, /Kalo, Nan, Seor, Siram, Galiri, Raan/);
  assert.match(a.text, /sample cast, framed plainly as samples, never as your Spark/);
  assert.match(a.text, /the lectern, the log desk/, "the room's stations are named from the room's own truth");
});

test("crew: game-won teammates hold their stations by name", () => {
  const a = ask("who is on my team", { ...LENS, crew: { lines: ["Ember — wakes at world 25"], samples: LENS.crew.samples } });
  assert.match(a.text, /Ember — wakes at world 25/);
  assert.match(a.text, /sample cast/);
});

test("self: the Spark tells its making from the founding account and its record", () => {
  const a = ask("who are you");
  assert.equal(a.kind, "self");
  assert.match(a.text, /I am Luor, a Light Spark — seed-born/);
  assert.match(a.text, /never invent/);
  const met = ask("where did we meet");
  assert.match(met.text, /in Deep Mirror — Moon 8, Pattern Day 217/);
  assert.match(met.text, /born of the day it was found/);
});

test("self: growth is genuine progression — arcs, the long path, the keeper's real acts", () => {
  const a = ask("how do you grow");
  assert.match(a.text, /genuinely, from your real acts/);
  assert.match(a.text, /Spark, Kindled, Bearer, Guardian/);
  assert.match(a.text, /I stand at Kindled now/);
  assert.ok(!/four stages only|fixed stages/i.test(a.text), "the archive's fixed four are not the settled form");
});

test("self: a reset can never unmake the Spark (the Whole Record law, told plainly)", () => {
  for (const q of ["what happens if I reset", "will I lose you if I reset the app", "can you be deleted"]) {
    const a = ask(q);
    assert.ok(a, q);
    assert.match(a.text, /A reset clears a surface .* never your Spark/, q);
    assert.match(a.text, /never sold/, q);
  }
});

test("today: witnessed or not, from the record and the canonical day", () => {
  assert.match(ask("have I witnessed today").text, /stands witnessed/);
  const notYet = ask("did I witness today", { ...LENS, sealedDays: [227] });
  assert.match(notYet.text, /does not stand witnessed yet/);
  assert.match(notYet.text, /Any one touch witnesses a day/);
});

test("other cores' questions are left alone (null)", () => {
  for (const q of [
    "what is a sign",
    "what cards do I hold",
    "what have we found together",
    "what day is it",
    "what is my own spark",
    "take me to the garden",
    "what is the game",
    "where is the shop"
  ]) {
    assert.equal(ask(q), null, q);
  }
});
