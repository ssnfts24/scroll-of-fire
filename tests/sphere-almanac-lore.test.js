"use strict";

/*
 * The Almanac Lore layer's proofs (Dec 5, 2026; stage two
 * of the Sphere Layers paper, the lore half). The pure core
 * is pinned without a browser, in the weather test's shape.
 *
 * What is proven here:
 *   - the calendar fixtures, through the ONE calendar
 *     authority's shape (PatternCalendar.fromCivilDate at
 *     local noon, boundaryMode "midnight") — the same shape
 *     the layer's patternStandingFor uses for ring seats;
 *   - the lore tables as written: thirteen planting
 *     windows, the frost dates, the Moon lore, the four
 *     outlooks, the season's working asks;
 *   - the label law: every lore line carries its label in
 *     its own words, and the farm's own record, when it
 *     stands beside the lore, is named as the record;
 *   - the garlic window at its edges;
 *   - a frost line answered AS LORE beside the farm's own
 *     seen date when one stands;
 *   - the proposal state words: an offer once per window
 *     per year, and a declined proposal never re-offered;
 *   - the wiring: the companion loader and the Spark's
 *     consult seat, after the weather ask;
 *   - the never-list: no Whole Record road, no planner
 *     file touched, the record half read and never written.
 */

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const root = path.resolve(__dirname, "..");
const read = (relative) => fs.readFileSync(path.join(root, relative), "utf8");

/* The layer runs in a vm realm; its returned objects carry
 * that realm's prototype, so deepStrictEqual against a
 * literal here would fail on the prototype alone. Comparing
 * through JSON keeps the proof about the values. */
const plain = (value) => JSON.parse(JSON.stringify(value));

function loadCore() {
  const context = { Intl, Date, URL, console, addEventListener: () => {} };
  context.globalThis = context;
  context.window = context;
  vm.runInNewContext(read("docs/assets/js/sphere-almanac-lore-core.js"), context);
  return context.SphereAlmanacLoreCore;
}

function loadCalendar() {
  const context = { Date, Intl, URL, URLSearchParams, console };
  context.globalThis = context;
  context.window = context;
  [
    "docs/assets/js/calendar/pattern-calendar-version.js",
    "docs/assets/js/calendar/pattern-calendar-data.js",
    "docs/assets/js/calendar/pattern-calendar-format.js",
    "docs/assets/js/calendar/pattern-calendar-boundary.js",
    "docs/assets/js/calendar/pattern-calendar.js",
  ].forEach((script) => vm.runInNewContext(read(script), context));
  return context.PatternCalendar;
}

/* The layer's own conversion shape: local noon through the
 * one authority, boundaryMode "midnight". */
function standingFor(PC, iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return PC.fromCivilDate({ date: new Date(Date.UTC(y, m - 1, d, 12)), timeZone: "UTC", boundaryMode: "midnight" });
}

/* ── the calendar fixtures, through the one authority ──── */

test("fixtures: the one calendar authority reads the house fixtures at local midnight", () => {
  const PC = loadCalendar();
  const jul = standingFor(PC, "2026-07-17");
  assert.deepEqual([jul.moon, jul.day, jul.dayOfPatternYear], [4, 8, 92],
    "Jul 17 2026 = Moon 4 Day 8, Pattern Day 92");
  const sep = standingFor(PC, "2026-09-15");
  assert.deepEqual([sep.moon, sep.day, sep.dayOfPatternYear], [6, 12, 152],
    "Sep 15 2026 = Moon 6 Day 12, Pattern Day 152");
  const dec = standingFor(PC, "2026-12-25");
  assert.deepEqual([dec.moon, dec.day, dec.dayOfPatternYear], [10, 1, 253],
    "Dec 25 2026 = Moon 10 Day 1, Pattern Day 253");
});

/* ── the tables as written ─────────────────────────────── */

test("tables: thirteen planting windows stand, each line labelled lore", () => {
  const core = loadCore();
  assert.equal(core.WINDOWS.length, 13, "the thirteen windows of the tables draft");
  for (const w of core.WINDOWS) {
    const line = core.windowLine(w);
    assert.ok(line.startsWith(core.LABEL), `${w.id}: the window line carries its label`);
    assert.ok(line.includes(w.name), `${w.id}: the window is named`);
    for (const r of w.ranges) {
      assert.ok(r.start[0] >= 1 && r.start[0] <= 12 && r.end[0] >= 1 && r.end[0] <= 12);
    }
  }
  const garlic = core.windowById("garlic");
  assert.ok(core.windowLine(garlic).includes("October 15 to November 15"));
  assert.ok(core.windowLine(garlic).includes("roots down before winter"),
    "the draft's own words stand in the line");
});

test("tables: the frost dates stand as written, labelled lore", () => {
  const core = loadCore();
  assert.ok(core.lastSpringFrostLine().startsWith(core.LABEL));
  assert.ok(core.lastSpringFrostLine().includes("April 24"));
  assert.ok(core.firstAutumnFrostLine().startsWith(core.LABEL));
  assert.ok(core.firstAutumnFrostLine().includes("October 12"));
  assert.ok(core.firstAutumnFrostLine().includes("28 degrees"));
  assert.ok(core.frostFreeLine().includes("170 days"));
  assert.ok(core.frostHonestyLine().includes("weeks either side"),
    "the honesty range stands with the dates: a middle of years, not a promise");
});

test("tables: four outlooks, one sentence a season, each labelled lore", () => {
  const core = loadCore();
  for (const season of ["winter", "spring", "summer", "autumn"]) {
    const line = core.outlookLine(season);
    assert.ok(line && line.startsWith(core.LABEL), `${season}: the outlook carries its label`);
  }
  assert.ok(core.outlookLine("winter").includes("snow standing low on the ridges"));
  assert.ok(core.outlookLine("summer").includes("dry summer from July on"));
  assert.equal(core.seasonForDate("2026-12-25"), "winter");
  assert.equal(core.seasonForDate("2026-07-17"), "summer");
  assert.equal(core.seasonForDate("2026-10-20"), "autumn");
});

test("tables: the season's working asks stand with their fence note", () => {
  const core = loadCore();
  const summer = core.seasonAsksLines("summer");
  assert.ok(summer.some((l) => l.includes("Hay weather")), "hay weather stands in summer");
  assert.ok(summer.some((l) => l.includes("well wants watching")), "the well stands in summer");
  assert.ok(summer.every((l) => l.startsWith(core.LABEL) || l === core.SEASON_ASKS_NOTE),
    "every ask is labelled lore, the fence note apart");
  assert.equal(summer[summer.length - 1], core.SEASON_ASKS_NOTE,
    "the hatching and breeding seasons keep their own farm record — the note stands last");
  const winter = core.seasonAsksLines("winter");
  assert.ok(winter.some((l) => l.includes("Mud season")), "mud season stands in winter");
  assert.ok(winter.some((l) => l.includes("Deep bedding")), "deep bedding stands in winter");
});

/* ── window lookup, at the garlic window's edges ───────── */

test("windows: the garlic window holds its edges and no more", () => {
  const core = loadCore();
  const ids = (iso) => core.windowsForDate(iso).map((w) => w.id);
  assert.ok(!ids("2026-10-14").includes("garlic"), "October 14: the window has not opened");
  assert.ok(ids("2026-10-15").includes("garlic"), "October 15: the window opens");
  assert.ok(ids("2026-11-15").includes("garlic"), "November 15: the window's last day");
  assert.ok(!ids("2026-11-16").includes("garlic"), "November 16: the window has closed");
  const dates = core.windowDatesForYear(core.windowById("garlic"), 2026);
  assert.equal(dates.length, 32, "Oct 15 to Nov 15 is thirty-two days");
  assert.equal(dates[0], "2026-10-15");
  assert.equal(dates[dates.length - 1], "2026-11-15");
  const peas = core.windowDatesForYear(core.windowById("peas"), 2026);
  assert.ok(peas.includes("2026-02-20") && peas.includes("2026-08-20"),
    "the peas carry both their ranges, spring and fall");
});

test("windows: the named planting days are the first day, every seventh, and the last", () => {
  const core = loadCore();
  const days = core.plantingDaysFor(core.windowById("garlic"), "2026-10-20");
  assert.deepEqual(plain(days),
    ["2026-10-15", "2026-10-22", "2026-10-29", "2026-11-05", "2026-11-12", "2026-11-15"],
    "the offer names exactly the days it proposes — no day is proposed that is not named");
});

/* ── Moon lore, labelled tradition ─────────────────────── */

test("moon lore: every line is labelled tradition, by the standing handed in", () => {
  const core = loadCore();
  const waxing = core.moonLoreLines({ waxing: true, ageDays: 3 });
  assert.ok(waxing.length >= 2);
  assert.ok(waxing.every((l) => l.startsWith(core.LABEL)), "every Moon lore line carries its label");
  assert.ok(waxing[0].includes("waxing Moon") && waxing[0].includes("above the ground"));
  assert.ok(waxing.some((l) => l.includes("tradition")), "the standing line names it tradition");
  const turning = core.moonLoreLines({ waxing: true, ageDays: 0.2 });
  assert.ok(turning[0].includes("resting day"), "the day the Moon turns is a resting day");
  const lastQuarter = core.moonLoreLines({ waxing: false, ageDays: 23.5 });
  assert.ok(lastQuarter.some((l) => l.includes("weed and prune")), "near the last quarter, the weeding line stands");
  assert.ok(lastQuarter.some((l) => l.includes("root below it")), "the waning line stands with it");
  assert.deepEqual(plain(core.moonLoreLines(null)), [], "no standing handed in, no lore spoken");
  assert.deepEqual(plain(core.moonLoreLines({ waxing: true })), [],
    "a standing without its age is not read — the phase is never guessed here");
});

/* ── frost: lore beside the farm's own record ──────────── */

test("frost: the lore line stands beside the farm's own seen date, each named for what it is", () => {
  const core = loadCore();
  const lines = core.frostAnswerLines("first", { civilDate: "2025-10-09" });
  assert.ok(lines[0].startsWith(core.LABEL) && lines[0].includes("October 12"),
    "the lore date stands first, labelled lore");
  assert.ok(lines[1].includes("farm's own almanac") && lines[1].includes("October 9, 2025"),
    "the farm's seen date stands beside it, with its full date and year");
  assert.ok(lines[1].includes("not lore"), "the record is named as not lore — the two never blur");
  const bare = core.frostAnswerLines("first", null);
  assert.ok(bare[0].startsWith(core.LABEL));
  assert.ok(bare.some((l) => l.includes("holds no first frost seen yet")),
    "with no farm date standing, the answer says so instead of dressing the lore as the record");
  const spring = core.frostAnswerLines("last", { civilDate: "2025-10-09" });
  assert.ok(spring[0].includes("April 24"), "the last spring frost answers in spring's own line");
});

/* ── the day card's lines ──────────────────────────────── */

test("card: the day's almanac lines keep window, frost, Moon, and the farm's entries apart", () => {
  const core = loadCore();
  const lines = core.dayCardLines({
    civilDate: "2026-10-20",
    moonStanding: { waxing: false, ageDays: 10 },
    farmSeenFirstFrost: { civilDate: "2025-10-09" },
    otherYearEntries: [{ words: "first frost on the lower field", civilDate: "2025-10-20" }],
  });
  assert.ok(lines[0].startsWith(core.LABEL) && lines[0].includes("Garlic"),
    "the window the day stands in stands first — Oct 20 is in the garlic window");
  assert.ok(lines.some((l) => l.includes("last spring frost comes about April 24")));
  assert.ok(lines.some((l) => l.includes("first autumn frost comes about October 12")));
  assert.ok(lines.some((l) => l.includes("farm's own almanac") && l.includes("October 9, 2025")),
    "the farm's seen frost stands in the card, named as the record");
  assert.ok(lines.some((l) => l.startsWith(core.LABEL) && l.includes("waning Moon")),
    "the Moon lore line stands, labelled");
  const farmLine = lines[lines.length - 1];
  assert.ok(farmLine.startsWith("From the farm's own almanac, on this day in 2025"),
    "the farm's own entry for this day in another year stands last, in the record's words");
  assert.ok(farmLine.includes("first frost on the lower field"), "the keeper's words stand verbatim");
  const quiet = core.dayCardLines({ civilDate: "2026-01-20", moonStanding: null });
  assert.ok(quiet[0].includes("no planting window stands open"),
    "a day in no window says so, labelled, instead of standing silent");
});

/* ── the proposal state words ──────────────────────────── */

test("proposals: an offer stands once per window per year; declined is never re-offered", () => {
  const core = loadCore();
  const empty = { version: 1, windows: {} };
  assert.equal(core.proposalState(empty, "garlic", 2026), "unoffered");
  assert.equal(core.shouldOffer(empty, "garlic", 2026), true);
  const offered = core.withProposalState(empty, "garlic", 2026, "offered");
  assert.equal(core.shouldOffer(offered, "garlic", 2026), false, "offered is not offered twice");
  const declined = core.withProposalState(offered, "garlic", 2026, "declined");
  assert.equal(core.proposalState(declined, "garlic", 2026), "declined");
  assert.equal(core.shouldOffer(declined, "garlic", 2026), false, "declined is never re-offered");
  assert.equal(core.shouldOffer(declined, "garlic", 2027), true, "a new year is a new offer");
  assert.equal(core.shouldOffer(declined, "peas", 2026), true, "another window is another offer");
  const kept = core.withProposalState(empty, "garlic", 2026, "kept");
  assert.equal(core.shouldOffer(kept, "garlic", 2026), false, "kept is not offered again");
  assert.equal(core.proposalState(empty, "garlic", 2026), "unoffered",
    "the state words are pure: the hold handed in is never changed");
  /* The answer itself: with a declined hold, the window
   * answer carries no offer line. */
  const answer = core.answerAsking(
    { kind: "window", windowId: "garlic" },
    { civilDate: "2026-10-20", hold: declined }
  );
  assert.equal(answer.lines.length, 1, "no offer rides a declined window's answer");
  assert.equal(answer.offerWindowId, null);
  const fresh = core.answerAsking(
    { kind: "window", windowId: "garlic" },
    { civilDate: "2026-10-20", hold: empty }
  );
  assert.equal(fresh.lines.length, 2, "an unoffered window's answer carries the offer");
  assert.ok(fresh.lines[1].includes("The Almanac proposes, and you decide"));
  assert.ok(fresh.lines[1].includes("October 15, 2026"), "the offer names its days in full");
  assert.equal(fresh.offerWindowId, "garlic");
  assert.equal(core.setTagFor("garlic", 2026), "almanac-lore-garlic-2026",
    "one shared set tag names the whole proposal set");
});

/* ── the askings ───────────────────────────────────────── */

test("askings: the lore claims its own questions and leaves the farm's record alone", () => {
  const core = loadCore();
  assert.deepEqual(plain(core.parseLoreAsking("when do we plant the garlic here")),
    { kind: "window", windowId: "garlic" });
  assert.deepEqual(plain(core.parseLoreAsking("when is first frost")),
    { kind: "frost", which: "first" });
  assert.deepEqual(plain(core.parseLoreAsking("when is the last frost")),
    { kind: "frost", which: "last" });
  assert.equal(core.parseLoreAsking("when did we last see frost"), null,
    "what the farm SAW is the record half's to answer, never the lore's");
  assert.equal(core.parseLoreAsking("when was the first frost we saw"), null);
  assert.deepEqual(plain(core.parseLoreAsking("what does the season ask")),
    { kind: "season-asks" });
  assert.deepEqual(plain(core.parseLoreAsking("what is the outlook for winter")),
    { kind: "outlook", season: "winter" });
  assert.deepEqual(plain(core.parseLoreAsking("take off the garlic days")),
    { kind: "remove-proposal", windowId: "garlic" });
  assert.deepEqual(plain(core.parseLoreAsking("put the garlic days on")),
    { kind: "put-proposal", windowId: "garlic" });
  assert.deepEqual(plain(core.parseLoreAsking("yes")), { kind: "proposal-answer", answer: "yes" });
  assert.deepEqual(plain(core.parseLoreAsking("no thanks")), { kind: "proposal-answer", answer: "no" });
  assert.equal(core.parseLoreAsking("what happened here"), null);
  assert.equal(core.parseLoreAsking("will it rain this week"), null,
    "the weather's questions stay the weather's");
});

test("askings: the answers stand through the core, labelled", () => {
  const core = loadCore();
  const ctx = {
    civilDate: "2026-10-20",
    moonStanding: { waxing: true, ageDays: 5 },
    farmSeenFirstFrost: { civilDate: "2025-10-09" },
    hold: { version: 1, windows: {} },
  };
  const frost = core.answerAsking({ kind: "frost", which: "first" }, ctx);
  assert.ok(frost.lines[0].startsWith(core.LABEL));
  assert.ok(frost.lines.some((l) => l.includes("October 9, 2025")));
  const season = core.answerAsking({ kind: "season-asks" }, ctx);
  assert.ok(season.lines.some((l) => l.includes("Wood under cover by October 1")),
    "an October day is asked for wood under cover");
  const moon = core.answerAsking({ kind: "moon" }, ctx);
  assert.ok(moon.lines.every((l) => l.startsWith(core.LABEL)));
  const outlook = core.answerAsking({ kind: "outlook", season: null }, ctx);
  assert.ok(outlook.lines[0].includes("Autumn:"), "no season named: the day's own season answers");
});

/* ── the legend ────────────────────────────────────────── */

test("legend: the standing line names the bands, the tint, and the label law", () => {
  const core = loadCore();
  const standing = core.legendStanding();
  assert.ok(standing.includes("planting windows"), "the bands are named");
  assert.ok(standing.includes("outlook"), "the tint is named");
  assert.ok(standing.includes("never a forecast"), "lore is never a forecast, in the legend's own words");
  assert.ok(standing.includes("never the farm's own record"));
  const full = core.legendFull();
  assert.ok(full.includes("Garlic (October 15 to November 15)"), "the whole story names every window");
  assert.ok(full.includes("outrank"), "the record outranks the lore, and the legend says so");
});

/* ── the wiring and the never-list ─────────────────────── */

test("wiring: the companion layer loads the lore layer, and the Spark consults it after the weather", () => {
  const companion = read("docs/assets/js/sphere-companion-layer.js");
  assert.ok(companion.includes("assets/js/sphere-almanac-lore-core.js?v=20261205-1"), "the core rides the companion road");
  assert.ok(companion.includes("assets/js/sphere-almanac-lore.js?v=20261205-1"), "the layer rides with it");
  assert.ok(companion.includes("assets/css/sphere-almanac-lore.css?v=20261205-1"), "the stylesheet rides with it");
  assert.ok(companion.includes("data-sphere-almanac-lore"), "under its own loader mark");
  const spark = read("docs/assets/js/sphere-spark.js");
  const weatherSeat = spark.indexOf("weatherSeat.ask");
  const loreSeat = spark.indexOf("SphereAlmanacLore");
  assert.ok(loreSeat !== -1 && spark.includes("loreSeat.ask"), "the Spark's ask consults the lore layer");
  assert.ok(weatherSeat !== -1 && loreSeat > weatherSeat,
    "the lore ask is consulted after the weather ask, before the talking door");
  assert.ok(spark.indexOf("talking door") > loreSeat || spark.includes("loreSeat.ask(clean)"));
});

test("never: the lore layer touches no Whole Record, no planner file, and writes the record half never", () => {
  const layerSource = read("docs/assets/js/sphere-almanac-lore.js");
  const coreSource = read("docs/assets/js/sphere-almanac-lore-core.js");
  assert.ok(!layerSource.includes("SphereWholeRecord"), "no Whole Record road in the layer");
  assert.ok(!coreSource.includes("SphereWholeRecord"), "no Whole Record road in the core");
  assert.ok(!layerSource.includes("CodexLifeAtlas"), "no Life Atlas road in the layer — the planner's public face only");
  assert.ok(layerSource.includes("CodexLivingPlanner"), "the one planner, called by its public face");
  assert.ok(layerSource.includes("sphere-almanac-lore-proposals-v1"), "the one hold is the named hold");
  assert.ok(layerSource.includes("SphereAlmanac") && layerSource.includes("model()"),
    "the farm's own entries are read from the record half's model");
  assert.ok(!layerSource.includes("SphereAlmanac.act"), "and never written through its acts");
  assert.ok(!coreSource.includes("fromCivilDate({"),
    "the core converts no date — the authority's shape lives in the layer alone");
  assert.ok(layerSource.includes("patternStandingFor") && layerSource.includes('boundaryMode: "midnight"'),
    "the layer's seats come through the one authority at local midnight");
  const css = read("docs/assets/css/sphere-almanac-lore.css");
  assert.ok(css.includes(".sphere-almanac-lore-band"), "the band has its own dress");
  assert.ok(!css.includes("wx-"), "and never wears the weather's marks' dress");
});
