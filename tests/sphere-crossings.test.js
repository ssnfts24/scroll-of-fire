"use strict";

/*
 * Equinox Made Better (Nov 30, 2026) — the crossings are computed,
 * not copied.
 *
 * Aaron's delegation (Nov 30, 2026, 09:19 PST): "Do what's best
 * with the equinox. You can make the way better." Witness's decision
 * under it: the equinox stops living on a copied table.
 *
 * These tests pin the decision:
 *   - the four crossings (solar longitude 0°/90°/180°/270°) are
 *     computed astronomically in docs/assets/js/sphere-crossings.js,
 *     deterministically, with no network and no data files;
 *   - the 14 table records (EquinoxReferenceData, civil 2014–2027)
 *     stay in place as the VALIDATION SET: every computed March
 *     equinox is asserted against its record, and — the soundness
 *     assertion — the computed instant lands on the SAME Pattern day
 *     as the record through the canonical ledger road;
 *   - the solstices and the September equinox validate against
 *     published instants for the same 14 years (sources below), with
 *     the same Pattern-day equality;
 *   - threads exist beyond the table: crossings answer for years
 *     the table never covered;
 *   - the day room's plain-words line names a crossing day with its
 *     evidence in one honest phrase.
 *
 * Measured deviations (this suite, Nov 30, 2026): March equinox vs
 * the table — max 11.72 minutes (2025). June solstice vs published —
 * max 9.19 minutes (2016). September equinox — max 11.61 minutes
 * (2016). December solstice — max 9.90 minutes (2022). The
 * assertions below hold a 15-minute bound — a round bound above the
 * measured maxima; the measured maxima are what the PR body states.
 * Minutes-class is the bar the decision names: the table itself was
 * validated at a 3-second class against an independent table, and
 * 13 of its 14 records carry a "partial-unverified-third-party-
 * source-chain" label in the dataset's own metadata. What the
 * Sphere draws and the day room names is the Pattern DAY, and the
 * day is exact against the record for every validation year.
 *
 * Published values for the non-March crossings (UTC): 2014–2020
 * from the Wikipedia "Solstice-equinox" template (the table whose
 * March column agrees with this repo's EquinoxReferenceData to the
 * second for all 14 years); 2021–2027 from the academia-lab
 * solstice table, each value minute-checked against the English
 * Wikipedia Solstice table (academia-lab carries isolated +60 s
 * errors on some rows — e.g. 2015 June, 2017 September, 2020 March
 * — which the minute-checks excluded); the 2025 September equinox
 * is published to the minute (18:19 UTC) and is entered at that
 * resolution. The USNO seasons API — the repo provenance's own
 * source — was attempted first and failed on a network error.
 */

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const root = path.resolve(__dirname, "..");
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");

const DEVIATION_BOUND_MINUTES = 15;

/* The canonical world: the same script stack the alignment-ledger
 * tests load (the road the table records used), with the crossings
 * module on top. */
function loadWorld() {
  const context = {
    Intl,
    Date,
    URL,
    console,
    location: { href: "https://codexofreality.org/living-time-sphere.html", hostname: "codexofreality.org" }
  };
  context.globalThis = context;
  context.window = context;
  const scripts = [
    "docs/assets/js/calendar/pattern-calendar-version.js",
    "docs/assets/js/calendar/pattern-calendar-data.js",
    "docs/assets/js/calendar/pattern-calendar-format.js",
    "docs/assets/js/calendar/pattern-calendar-boundary.js",
    "docs/assets/js/calendar/pattern-calendar.js",
    "docs/assets/js/astronomy/astronomy-version.js",
    "docs/assets/js/astronomy/astronomy-sources.js",
    "docs/assets/js/astronomy/timezone-tools.js",
    "docs/assets/js/astronomy/equinox-reference-data.js",
    "docs/assets/js/astronomy/lunar-at-equinox.js",
    "docs/assets/js/astronomy/equinox-engine.js",
    "docs/assets/js/equinox/equinox-passage-format.js",
    "docs/assets/js/equinox/equinox-passage-engine.js",
    "docs/assets/js/equinox/equinox-passage-data.js",
    "docs/assets/js/alignment/alignment-version.js",
    "docs/assets/js/alignment/alignment-ledger-engine.js",
    "docs/assets/js/alignment/alignment-ledger-data.js",
    "docs/assets/js/sphere-crossings.js"
  ];
  for (const rel of scripts) vm.runInNewContext(read(rel), context);
  return context;
}

const world = loadWorld();
const X = world.LivingTimeSphereCrossings;

const PUBLISHED = {
  2014: { "june-solstice": "2014-06-21T10:51:14Z", "september-equinox": "2014-09-23T02:29:05Z", "december-solstice": "2014-12-21T23:03:01Z" },
  2015: { "june-solstice": "2015-06-21T16:37:55Z", "september-equinox": "2015-09-23T08:20:33Z", "december-solstice": "2015-12-22T04:48:57Z" },
  2016: { "june-solstice": "2016-06-20T22:34:11Z", "september-equinox": "2016-09-22T14:21:07Z", "december-solstice": "2016-12-21T10:44:10Z" },
  2017: { "june-solstice": "2017-06-21T04:24:09Z", "september-equinox": "2017-09-22T20:01:48Z", "december-solstice": "2017-12-21T16:27:57Z" },
  2018: { "june-solstice": "2018-06-21T10:07:18Z", "september-equinox": "2018-09-23T01:54:05Z", "december-solstice": "2018-12-21T22:22:44Z" },
  2019: { "june-solstice": "2019-06-21T15:54:14Z", "september-equinox": "2019-09-23T07:50:10Z", "december-solstice": "2019-12-22T04:19:25Z" },
  2020: { "june-solstice": "2020-06-20T21:43:40Z", "september-equinox": "2020-09-22T13:30:38Z", "december-solstice": "2020-12-21T10:02:19Z" },
  2021: { "june-solstice": "2021-06-21T03:32:08Z", "september-equinox": "2021-09-22T19:21:03Z", "december-solstice": "2021-12-21T15:59:16Z" },
  2022: { "june-solstice": "2022-06-21T09:13:49Z", "september-equinox": "2022-09-23T01:03:40Z", "december-solstice": "2022-12-21T21:48:10Z" },
  2023: { "june-solstice": "2023-06-21T14:57:47Z", "september-equinox": "2023-09-23T06:49:56Z", "december-solstice": "2023-12-22T03:27:19Z" },
  2024: { "june-solstice": "2024-06-20T20:50:56Z", "september-equinox": "2024-09-22T12:43:36Z", "december-solstice": "2024-12-21T09:20:30Z" },
  2025: { "june-solstice": "2025-06-21T02:42:11Z", "september-equinox": "2025-09-22T18:19:00Z", "december-solstice": "2025-12-21T15:03:01Z" },
  2026: { "june-solstice": "2026-06-21T08:24:26Z", "september-equinox": "2026-09-23T00:05:08Z", "december-solstice": "2026-12-21T20:50:09Z" },
  2027: { "june-solstice": "2027-06-21T14:10:45Z", "september-equinox": "2027-09-23T06:01:38Z", "december-solstice": "2027-12-22T02:42:04Z" }
};

const minutesBetween = (aMs, bMs) => Math.abs(aMs - bMs) / 60000;

test("crossings module exposes its identity and the four crossings", () => {
  assert.match(X.version, /^sphere-crossings\/1\.0\.0/);
  assert.equal(
    X.CROSSINGS.map((c) => `${c.id}:${c.longitude}`).join(","),
    "march-equinox:0,june-solstice:90,september-equinox:180,december-solstice:270"
  );
  for (const fn of ["solarLongitudeDegrees", "deltaTSeconds", "crossingInstantMs", "crossingForYear", "crossingsForYear", "crossingDay", "crossingLine", "evidenceWord", "tableSpan"]) {
    assert.equal(typeof X[fn], "function", `${fn} is exported`);
  }
});

test("the computation is deterministic and lands on the crossing longitude", () => {
  for (const crossing of X.CROSSINGS) {
    const first = X.crossingInstantMs(2026, crossing.id);
    const second = X.crossingInstantMs(2026, crossing.id);
    assert.equal(first, second, `${crossing.id} computes the same instant twice`);
    const jdTT = first / 86400000 + 2440587.5 + X.deltaTSeconds(2026) / 86400;
    const off = Math.abs(((X.solarLongitudeDegrees(jdTT) - crossing.longitude + 540) % 360) - 180);
    assert.ok(off < 0.02, `${crossing.id}: longitude at the computed instant is within 0.02° of ${crossing.longitude}° (off by ${off})`);
  }
  assert.equal(X.crossingInstantMs(2026, "not-a-crossing"), null);
  assert.equal(X.crossingInstantMs("not-a-year", "march-equinox"), null);
});

test("March equinox: computed vs the 14 table records — minutes, and the same Pattern day through the ledger road", () => {
  const records = world.EquinoxReferenceData.records;
  assert.equal(records.length, 14, "the validation set stands whole");
  let maxDeviation = 0;
  for (const record of records) {
    const computedMs = X.crossingInstantMs(record.year, "march-equinox");
    const tableMs = Date.parse(record.utcInstant);
    const deviation = minutesBetween(computedMs, tableMs);
    maxDeviation = Math.max(maxDeviation, deviation);
    assert.ok(
      deviation <= DEVIATION_BOUND_MINUTES,
      `${record.year}: computed March equinox is ${deviation.toFixed(2)} minutes from the table record (bound ${DEVIATION_BOUND_MINUTES})`
    );
    const ledger = world.AlignmentLedgerData.getRecord({ year: record.year });
    const recordDay = Number(ledger?.patternPosition?.dayOfPatternYear || ledger?.equinox?.patternPosition?.dayOfPatternYear);
    assert.ok(Number.isFinite(recordDay), `${record.year}: the ledger record carries its equinox Pattern day`);
    assert.equal(
      X.crossingDay(record.year, "march-equinox"),
      recordDay,
      `${record.year}: the computed equinox lands on the record's Pattern day (${recordDay})`
    );
  }
  assert.ok(maxDeviation > 1, `the measured maximum deviation is real, not a tautology (${maxDeviation.toFixed(2)} minutes)`);
});

test("solstices and the September equinox: computed vs published instants — minutes, and the same Pattern day", () => {
  for (const [yearText, kinds] of Object.entries(PUBLISHED)) {
    const year = Number(yearText);
    for (const [kind, iso] of Object.entries(kinds)) {
      const computedMs = X.crossingInstantMs(year, kind);
      const publishedMs = Date.parse(iso);
      const deviation = minutesBetween(computedMs, publishedMs);
      assert.ok(
        deviation <= DEVIATION_BOUND_MINUTES,
        `${year} ${kind}: computed is ${deviation.toFixed(2)} minutes from the published instant (bound ${DEVIATION_BOUND_MINUTES})`
      );
      const computedDay = X.patternPositionForInstant(computedMs)?.dayOfPatternYear;
      const publishedDay = X.patternPositionForInstant(publishedMs)?.dayOfPatternYear;
      assert.equal(
        computedDay,
        publishedDay,
        `${year} ${kind}: computed and published instants share one Pattern day (${publishedDay})`
      );
    }
  }
});

test("threads exist beyond the table — the 2027 edge is gone", () => {
  assert.equal(X.tableSpan().join("-"), "2014-2027", "the table's span is read from the table itself");
  for (const year of [1900, 1985, 2035, 2100]) {
    const crossings = X.crossingsForYear(year);
    assert.equal(crossings.length, 4, `${year}: all four crossings compute`);
    for (const crossing of crossings) {
      const day = Number(crossing.patternPosition?.dayOfPatternYear);
      assert.ok(Number.isInteger(day) && day >= 1 && day <= 364, `${year} ${crossing.id}: a true Pattern day (${day})`);
    }
  }
  assert.equal(X.evidenceWord(2020), "checked against the table");
  assert.equal(X.evidenceWord(2035), "computed");
  assert.equal(X.evidenceWord(1900), "computed");
});

test("the day room's line names a crossing day in plain words, with its evidence", () => {
  const ledger2026 = world.AlignmentLedgerData.getRecord({ year: 2026 });
  const marchDay = Number(ledger2026?.patternPosition?.dayOfPatternYear || ledger2026?.equinox?.patternPosition?.dayOfPatternYear);
  const march = X.crossingLine(2026, marchDay);
  assert.equal(march.id, "march-equinox");
  assert.match(march.text, /^Equinox — the sun crosses the equator; this year it falls on Moon \d+, Day \d+ — checked against the table\.$/);

  const juneDay = X.crossingDay(2026, "june-solstice");
  const june = X.crossingLine(2026, juneDay);
  assert.equal(june.id, "june-solstice");
  assert.match(june.text, /^Solstice — the year's longest day in the northern half of the world, and its longest night in the southern half; this year it falls on Moon \d+, Day \d+ — checked against the table\.$/);

  const decemberDay = X.crossingDay(2026, "december-solstice");
  const december = X.crossingLine(2026, decemberDay);
  assert.equal(december.id, "december-solstice");
  assert.match(december.text, /the year's longest night in the northern half of the world, and its longest day in the southern half/);

  const crossingDays = new Set(X.crossingsForYear(2026).map((c) => c.patternPosition.dayOfPatternYear));
  let plainDay = 100;
  while (crossingDays.has(plainDay)) plainDay += 1;
  assert.equal(X.crossingLine(2026, plainDay), null, "an ordinary day carries no crossing line");

  const futureDay = X.crossingDay(2035, "march-equinox");
  const future = X.crossingLine(2035, futureDay);
  assert.ok(future.text.endsWith("— computed."), "beyond the table the evidence word is honest: computed");
});

test("the page carries the crossings module before the layered module, and the day-room seat", () => {
  const html = read("docs/living-time-sphere.html");
  const crossingsTag = html.indexOf("assets/js/sphere-crossings.js?v=20261130-equinox1");
  const layeredTag = html.indexOf("assets/js/sphere-layered-years.js?v=20261130-equinox1");
  assert.ok(crossingsTag > -1, "the crossings module loads with its cache stamp");
  assert.ok(layeredTag > crossingsTag, "the layered module loads after the crossings module");
  assert.ok(html.includes('id="sphere-layered-crossing-line"'), "the day-room seat stands in the Selected day room");
});

test("the R1.7 guard carries the equinox-made-better declaration", () => {
  const guard = read("tests/homepage-sphere.test.js");
  assert.ok(guard.includes("equinoxBetterDeclaredProtected"), "the declared set stands in the guard");
  assert.ok(
    guard.includes('changed.has(\n    "docs/assets/js/sphere-crossings.js"\n  )'),
    "the declaration keys on the crossings module outside the protected directories"
  );
});

test("the layered module threads all four crossings and falls back honestly", () => {
  const layeredPath = require.resolve("../docs/assets/js/sphere-layered-years.js");
  delete require.cache[layeredPath];
  const saved = globalThis.LivingTimeSphereCrossings;
  globalThis.LivingTimeSphereCrossings = {
    crossingDay: (year, id) => (id === "june-solstice" ? 100 : 200)
  };
  try {
    const layered = require(layeredPath);
    assert.equal(layered.CROSSING_KINDS.length, 4, "four crossing kinds thread");
    assert.equal(layered.CROSSING_KINDS[0].id, "march-equinox");
    assert.equal(layered.CROSSING_KINDS[0].colour, 0xe8b759, "the March thread keeps the Stage 1 colour");
    assert.equal(layered.dayForCrossing(2031, "june-solstice"), 100, "the computed road answers beyond the table");
    const point = layered.crossingPoint(2031, layered.layerWindow(2030, [2029, 2030, 2031]), 0.22, () => 100);
    assert.equal(point.day, 100);
    assert.ok(Number.isFinite(point.x) && Number.isFinite(point.y), "the crossing point carries scene coordinates");
  } finally {
    delete require.cache[layeredPath];
    globalThis.LivingTimeSphereCrossings = {
      crossingDay: () => { throw new Error("crossings unavailable"); }
    };
    try {
      const layered = require(layeredPath);
      assert.equal(layered.dayForCrossing(2031, "june-solstice"), null, "no crossings module and no record: no point is faked");
      assert.equal(layered.dayForCrossing(2031, "march-equinox"), null, "the March fallback needs the ledger; absent it, nothing is drawn");
    } finally {
      delete require.cache[layeredPath];
      if (saved === undefined) delete globalThis.LivingTimeSphereCrossings;
      else globalThis.LivingTimeSphereCrossings = saved;
    }
  }
});
