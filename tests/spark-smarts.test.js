"use strict";

/**
 * spark-smarts.test.js — the smarter Spark's pins (Dec 3, 2026,
 * Aaron: "The spark needs to be way smarter", and "it's supposed
 * to learn also, for deeper reasoning and understanding").
 *
 * The three exchanges Aaron pasted from live use are replayed at
 * the layer that failed: (1) the year ask, (2) the scope-widening
 * follow-up that met a bare can't-understand, (3) the explicit
 * restatement that was answered as a decline. Then the year plan
 * itself: generated whole, farm-honest, correction-honouring,
 * written and removed as one tagged act with the rest of the
 * record byte-untouched. The learned-ways loop is proven end to
 * end: correct → learned entry with evidence → the re-issued
 * plan honours it → a later plan still honours it.
 *
 * The pure core is tested directly; the panel is pinned by its
 * source discipline, the house pattern for DOM-bound modules.
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..");
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");
const Core = require(path.join(ROOT, "docs/assets/js/spark-schedule-core.js"));

// Thursday, December 3, 2026 — Moon 9 · Day 7, Pattern Day 231.
const CTX = { todayCivil: "2026-12-03", todayPatternDay: 231, todayAnchorYear: 2026 };

function yearStamps(anchor) {
  const days = [];
  const first = Core.civilDateForPatternDay(anchor, 1);
  const next = Core.civilDateForPatternDay(anchor + 1, 1);
  let cur = first;
  while (cur && next && cur < next) {
    const s = Core.stampForCivil(cur);
    if (s) days.push(s);
    cur = Core.addDays(cur, 1);
  }
  return days;
}

/* ── The three exchanges, replayed ─────────────────────────── */

test("exchange 1: the year ask parses as a year ask, not a one-day plan", () => {
  const intent = Core.parseScheduleRequest(
    "Can you create me a random schedule all around the sphere? Something that makes sense. And create the markers on the sphere etc?",
    CTX);
  assert.equal(intent && intent.kind, "generateYear");
});

test("exchange 2: 'make it for the whole year' is a scope follow-up on the standing proposal", () => {
  // The bare utterance parses to NOTHING on its own — the scope
  // grammar is contextual by design, so it can never hijack an
  // unrelated conversation…
  assert.equal(Core.parseScheduleRequest("Make it for the whole year", CTX), null);
  // …and with a proposal standing, it resolves to the widening.
  assert.deepEqual(Core.parseScopeFollowUp("Make it for the whole year"), { scope: "year" });
  assert.deepEqual(Core.parseScopeFollowUp("just this Moon"), { scope: "moon", moon: null });
  assert.deepEqual(Core.parseScopeFollowUp("for moon 5"), { scope: "moon", moon: 5 });
  assert.deepEqual(Core.parseScopeFollowUp("this week"), { scope: "week" });
  assert.deepEqual(Core.parseScopeFollowUp("do it anyway"), { scope: "again" });
  // Ordinary talk never resolves as a scope act.
  assert.equal(Core.parseScopeFollowUp("what year is it"), null);
  assert.equal(Core.parseScopeFollowUp("tell me about the moon"), null);
});

test("exchange 3: the explicit restatement parses as the year ask itself", () => {
  const intent = Core.parseScheduleRequest("Make a random schedule for every day of the year", CTX);
  assert.equal(intent && intent.kind, "generateYear");
  const keyed = Core.parseScheduleRequest("make me a garden schedule for the whole year", CTX);
  assert.equal(keyed && keyed.kind, "generateYear");
  assert.equal(keyed.keyword, "garden");
  const moon = Core.parseScheduleRequest("make me a schedule for the whole moon", CTX);
  assert.equal(moon && moon.kind, "generateMoon");
  const moon5 = Core.parseScheduleRequest("make me a schedule for moon 5", CTX);
  assert.equal(moon5 && moon5.kind, "generateMoon");
  assert.equal(moon5.moon, 5);
  const week = Core.parseScheduleRequest("make a schedule for this week", CTX);
  assert.equal(week && week.kind, "generateWeek");
});

/* ── The year plan, generated whole ────────────────────────── */

test("the year plan covers 364 counted days and writes nothing on the Day Out of Time", () => {
  const days = yearStamps(2026);
  const gen = Core.generateSpanSchedule(
    { titles: ["Feed the goats"], planCount: 12, practiceDays: 9, usualDaypart: "morning" },
    { days, rng: Core.rngFrom("year:2026"), farmDays: null, constraints: null });
  assert.equal(gen.totals.countedDays, 364);
  assert.equal(gen.totals.outsideDays, 1);
  const outside = gen.days.filter((d) => d.outside);
  assert.equal(outside.length, 1);
  assert.equal(outside[0].items.length, 0);
  assert.ok(gen.totals.daysWithItems >= 350, "nearly every counted day carries something");
  assert.ok(gen.totals.quietDays >= 40, "seventh-days are kept quiet across the year");
  // One proposal's shape: three sample days, shown whole.
  assert.equal(gen.samples.length, 3);
  for (const s of gen.samples) assert.ok(s.items.length >= 1);
  // Declared randomness: a thin record says so, in the totals.
  const thin = Core.generateSpanSchedule(
    { titles: [], planCount: 0, practiceDays: 0, usualDaypart: null },
    { days, rng: Core.rngFrom("year:2026"), farmDays: null, constraints: null });
  assert.equal(thin.totals.starter, true);
});

test("farm pieces stand only while their window stands open — nothing out of season", () => {
  const days = yearStamps(2026);
  const start = Core.civilDateForPatternDay(2026, 30);
  const end = Core.civilDateForPatternDay(2026, 44);
  const farmDays = {};
  let cur = start;
  while (cur && cur <= end) {
    farmDays[cur] = { openNow: [{ crop: "Tomatoes", cropId: "tomatoes", kind: "transplant", kindLabel: "goes out", start, end }] };
    cur = Core.addDays(cur, 1);
  }
  const gen = Core.generateSpanSchedule(
    { titles: [], planCount: 0, practiceDays: 0, usualDaypart: null },
    { days, rng: Core.rngFrom("year:2026"), farmDays, constraints: null });
  assert.ok(gen.totals.farmPlaced >= 1, "the open window is used");
  for (const d of gen.days) {
    for (const item of d.items) {
      if (item.source === "farm") {
        assert.ok(d.stamp.civilDate >= start && d.stamp.civilDate <= end,
          `farm piece on ${d.stamp.civilDate} stands inside its window`);
      }
    }
  }
});

/* ── The learning loop ─────────────────────────────────────── */

test("a correction lands at once, with its evidence, and every later plan honours it", () => {
  const days = yearStamps(2026);
  let ways = Core.emptyLearnedWays();
  const corr = Core.parseCorrection("not Fridays");
  assert.equal(corr.kind, "avoidHeavyWeekday");
  const { entry } = Core.learnCorrection(ways, corr, "2026-12-03");
  assert.equal(entry.active, true);
  assert.match(entry.evidence, /not Fridays/);
  assert.match(entry.evidence, /December 3/);
  const constraints = Core.constraintsFromWays(ways);
  assert.deepEqual(constraints.heavyFreeWeekdays, [5]);
  assert.equal(constraints.honoured.length, 1);
  // The re-issued plan honours it…
  const gen = Core.generateSpanSchedule(
    { titles: [], planCount: 0, practiceDays: 0, usualDaypart: null },
    { days, rng: Core.rngFrom("year:2026"), farmDays: null, constraints });
  for (const d of gen.days) {
    if (Core.weekdayOf(d.stamp.civilDate) === 5) {
      assert.equal(d.items.filter((i) => i.heavy).length, 0, `no heavy work on Friday ${d.stamp.civilDate}`);
    }
  }
  // …and so does a later plan, composed fresh from the store.
  const later = Core.generateSpanSchedule(
    { titles: [], planCount: 0, practiceDays: 0, usualDaypart: null },
    { days, rng: Core.rngFrom("year:2027"), farmDays: null, constraints: Core.constraintsFromWays(ways) });
  for (const d of later.days) {
    if (Core.weekdayOf(d.stamp.civilDate) === 5) {
      assert.equal(d.items.filter((i) => i.heavy).length, 0);
    }
  }
});

test("'never mornings' closes the morning slot in every plan", () => {
  let ways = Core.emptyLearnedWays();
  Core.learnCorrection(ways, Core.parseCorrection("never mornings"), "2026-12-03");
  const constraints = Core.constraintsFromWays(ways);
  assert.deepEqual(constraints.freeSlots, ["morning"]);
  const days = yearStamps(2026).slice(0, 60);
  const gen = Core.generateSpanSchedule(
    { titles: [], planCount: 3, practiceDays: 2, usualDaypart: "morning" },
    { days, rng: Core.rngFrom("span:test"), farmDays: null, constraints });
  for (const d of gen.days) {
    assert.equal(d.items.filter((i) => i.slot === "morning").length, 0);
  }
});

test("acts teach too: three moves off a weekday derive a learned way, announced with its evidence", () => {
  let ways = Core.emptyLearnedWays();
  let added = [];
  for (let i = 0; i < 3; i += 1) {
    Core.recordAct(ways, { type: "moved", title: "Split firewood", fromWeekday: 5, at: `2026-11-0${i + 1}T10:00:00Z` });
    added = Core.deriveLearned(ways).added;
  }
  assert.equal(added.length, 1);
  assert.equal(added[0].kind, "avoidHeavyWeekday");
  assert.match(added[0].evidence, /three times/);
  // A fourth act derives nothing new — no silent stacking.
  Core.recordAct(ways, { type: "moved", title: "Split firewood", fromWeekday: 5, at: "2026-11-09T10:00:00Z" });
  assert.equal(Core.deriveLearned(ways).added.length, 0);
});

test("a learned way can be struck in one act, and the strike governs from then on", () => {
  let ways = Core.emptyLearnedWays();
  Core.learnCorrection(ways, Core.parseCorrection("not Fridays"), "2026-12-03");
  assert.equal(Core.learnedLines(ways).length, 1);
  const struck = Core.strikeLearned(ways, Core.parseForgetLearned("forget the Friday one"));
  assert.ok(struck);
  assert.equal(Core.learnedLines(ways).length, 0);
  assert.deepEqual(Core.constraintsFromWays(ways).heavyFreeWeekdays, []);
  // The history is kept — the entry stands, inactive.
  assert.equal(ways.entries.length, 1);
  assert.equal(ways.entries[0].active, false);
});

/* ── Write and remove: one tagged act, the rest untouched ──── */

test("the year plan writes as tagged records and comes off whole, the rest byte-untouched", () => {
  const days = yearStamps(2026).slice(0, 40);
  const gen = Core.generateSpanSchedule(
    { titles: [], planCount: 0, practiceDays: 0, usualDaypart: null },
    { days, rng: Core.rngFrom("span:write"), farmDays: null, constraints: null });
  const tag = Core.spanPlanTag(2026, "year");
  const writes = Core.spanPlanWrites(gen, tag);
  assert.ok(writes.length > 40);
  for (const w of writes) {
    assert.ok(w.tags.includes(tag));
    assert.ok(w.notes.includes(`[${tag}]`));
  }
  // A fake planner, shaped like the real one's records.
  let n = 0;
  const store = [
    { id: "keep-1", title: "A keeper's own plan", tags: ["living-planner", "task"], summary: "mine" },
    { id: "keep-2", title: "Feed the goats", tags: ["living-planner", "task"], summary: "" },
  ];
  const before = JSON.stringify(store);
  for (const w of writes) {
    store.push({ id: `span-${(n += 1)}`, title: w.title, tags: ["living-planner", w.category, ...w.tags], summary: w.notes });
  }
  const kept = store.filter((r) => Core.recordHasSpanTag(r, tag));
  assert.equal(kept.length, writes.length);
  const remaining = store.filter((r) => !Core.recordHasSpanTag(r, tag));
  assert.equal(JSON.stringify(remaining), before, "every untagged record stands byte-identical");
  // The removal intent parses from the keeper's own words.
  const intent = Core.parseScheduleRequest("take the year plan off", CTX);
  assert.equal(intent && intent.kind, "removeSpanPlan");
  const ask = Core.parseScheduleRequest("what have you learned", CTX);
  assert.equal(ask && ask.kind, "learned");
});

/* ── Panel discipline, pinned by source ────────────────────── */

test("the panel settles a superseded proposal quietly — the decline line belongs to a real no alone", () => {
  const src = read("docs/assets/js/sphere-spark.js");
  assert.ok(src.includes("settleProposal(false, { superseded: true })"));
  assert.ok(src.includes("how.superseded"));
  assert.equal(src.split("Left unset, then").length - 1, 1,
    "the decline line is spoken in exactly one place: a genuine decline");
});

test("the panel routes follow-ups and corrections before the fresh parse", () => {
  const src = read("docs/assets/js/sphere-spark.js");
  const followUps = src.indexOf("parseScopeFollowUp(clean)");
  const freshParse = src.indexOf("const intent = parseIntent(clean)");
  assert.ok(followUps > 0 && freshParse > followUps, "context is consulted before the utterance is parsed fresh");
  assert.ok(src.includes("parseCorrection(clean)"));
  assert.ok(src.includes("parseForgetLearned(clean)"));
  assert.ok(src.includes("sof.sphere.spark.learned-ways.v1"), "the learned ways live on the keeper's own device");
  assert.ok(src.includes("descriptor: { family: \"generate\""), "generative proposals carry their family");
});

test("the panel's span plans are farm-honest and shelf-named", () => {
  const src = read("docs/assets/js/sphere-spark.js");
  assert.ok(src.includes("windowEventsForDate"), "garden pieces come from the farm layer's real windows");
  assert.ok(src.includes("sof.sphere.farm.county.v1"), "the keeper's standing county is honoured");
  assert.ok(src.includes("I will not invent a window"), "an unreadable farm record is said plainly, never faked");
  assert.ok(src.includes("Made here, from your record on this device"), "the span plan names its shelf");
  assert.ok(src.includes("Learned and honoured:"), "the summary names the learned ways it reasoned over");
  assert.ok(src.includes("Day Out of Time is left open"), "the summary states the outside day's rule");
});

test("the talking door's charter forbids the bare can't-understand", () => {
  const src = read("netlify/functions/lib/spark-agent-core.mjs");
  assert.ok(src.includes("Never answer a bare"));
  assert.ok(src.includes("nearest thing you CAN do"));
});
