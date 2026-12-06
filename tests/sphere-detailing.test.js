"use strict";

/**
 * The Sphere detailing pass (Aaron, Dec 6, 2026: "Work on the
 * detailing also so more of it makes sense", re-confirmed the
 * same morning: "Work on all of that").
 *
 * Wording only, under Aaron's standing clarity law (Dec 2,
 * 2026): every form labelled with its job, every measurement
 * carrying its what/how/why, plain words first. The catalogue
 * stands in ~/workspace/your_files/sphere-detailing-checkpoint-
 * 2026-12-06.md (C1–C16). The protected touches are declared
 * in tests/homepage-sphere.test.js (the Sphere detailing
 * declaration), and this file is that declaration's signature:
 * it pins the new wording in place, so a later edit cannot
 * quietly bring the old wording back.
 *
 * No geometry, rendering, camera, motion, selection, or
 * calendar behaviour is touched; no Spark record is read or
 * written by this pass.
 */

const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");

const accessibility = read("docs/assets/js/sphere/living-time-sphere-accessibility.js");
const ui = read("docs/assets/js/sphere/living-time-sphere-ui.js");
const today = read("docs/assets/js/sphere/living-time-sphere-today.js");
const strata = read("docs/assets/js/sphere/living-time-sphere-temporal-strata.js");
const armillary = read("docs/assets/js/sphere-armillary.js");
const geometry = read("docs/assets/js/sphere-geometry.js");
const companion = read("docs/assets/js/spark-companion.js");
const sphereSpark = read("docs/assets/js/sphere-spark.js");
const page = read("docs/living-time-sphere.html");

test("C1: the day in words names the equinox moment for its Moon line", () => {
  assert.ok(
    accessibility.includes("At the equinox moment, the Moon stood at"),
    "the lunar line names its moment, so it cannot read as a second Moon for the day"
  );
  assert.ok(
    !accessibility.includes("at approximately") && !accessibility.includes("illumination."),
    "the old year-line sentence, which contradicted the today line, is gone"
  );
  // The marker's own announcement (buildMarkerDescription)
  // still names itself "Lunar marker" when a visitor selects
  // that marker — a different seat, where the name is the
  // subject, and it stands.
});

test("C2: the Passage is named and its length rounded honestly", () => {
  assert.ok(
    accessibility.includes("The Passage — the stretch from the equinox to the Year Gate, where the Pattern year begins — lasted about"),
    "the Passage line names what the Passage is and rounds its length"
  );
  assert.ok(
    !accessibility.includes("under the selected boundary"),
    "the unexplained 'selected boundary' clause is gone from the year in words"
  );
  assert.ok(
    accessibility.includes("the Passage lasted the same length") &&
      accessibility.includes("hours ${diffHrs > 0 ? \"longer\" : \"shorter\"}"),
    "the year comparison speaks in whole hours, longer or shorter"
  );
  assert.ok(
    accessibility.includes("The Passage arc spans about"),
    "the Passage view's arc line rounds to whole hours too"
  );
});

test("C3: angles and spiral depth carry their measure in one clause", () => {
  assert.ok(
    accessibility.includes("on the ring, measured clockwise from the top, where the Year Gate stands"),
    "today's Pattern angle says where it is measured from"
  );
  assert.ok(
    accessibility.includes("The Year Gate stands at the top of the ring"),
    "the Passage view's Year Gate line names the top of the ring"
  );
  assert.ok(
    accessibility.includes("(0 at the centre, 1 at the rim)"),
    "the spiral summary glosses depth where it first appears"
  );
  assert.ok(
    !accessibility.includes("Current Pattern angle:"),
    "the bare angle line is gone"
  );
});

test("C4: the measured-year span is read from the ledger, not hardcoded", () => {
  assert.ok(
    ui.includes("function _measuredYearSpan()") &&
      ui.includes("AlignmentLedgerData?.listSupportedYears"),
    "the UI module reads the span from the ledger's own list"
  );
  assert.ok(
    ui.includes("`${_measuredYearSpan()} Alignment spiral") &&
      ui.includes("Alignment Spiral · ${_measuredYearSpan()}") &&
      ui.includes("across the ${_measuredYearSpan()} study range") &&
      ui.includes("Passage duration across ${_measuredYearSpan()}"),
    "all four UI texts speak the measured span"
  );
  assert.ok(
    today.includes("in the ${span} spiral") &&
      today.includes("AlignmentLedgerData?.listSupportedYears"),
    "the Today panel's spiral line reads the same span"
  );
  for (const [name, src] of [["ui", ui], ["today", today]]) {
    const hardcoded = src.match(/2014–2026/g) || [];
    assert.ok(
      hardcoded.length <= 1,
      `${name}: the old span survives only as the no-ledger fallback (found ${hardcoded.length})`
    );
  }
});

test("C5: the 'What am I seeing?' lines speak plainly", () => {
  assert.ok(!ui.includes("Shabbat gates"), "the Pattern line says week gates, as the rest of the page does");
  assert.ok(
    ui.includes("the Moon's own marker travels its own road, apart from the Pattern ring"),
    "the Today line names the Moon's road in plain words"
  );
  assert.ok(
    !ui.includes("the lunar marker remains independent"),
    "the jargon line is gone"
  );
});

test("C6: Day Details names the archetype in its telling line", () => {
  assert.ok(
    armillary.includes('moonName + " · Archetype: " + archetype'),
    "the telling line reads 'Moon name · Archetype: word'"
  );
  assert.ok(
    !armillary.includes('moonName + " — " + archetype'),
    "the two bare names joined by a dash are gone"
  );
});

test("C7: the reference year's strata card no longer echoes itself", () => {
  assert.ok(
    strata.includes("the day you are standing on"),
    "the selected year's detail says what the card is"
  );
  assert.ok(
    strata.includes("the same day in ${year}"),
    "every other year keeps its carried-day sentence"
  );
});

test("C8: the star line explains its brightness in plain words first", () => {
  assert.ok(
    geometry.includes("bright enough to see with the naked eye on a clear night (magnitude 2.9 or brighter)"),
    "plain words first, the magnitude after, in the panel's standing line"
  );
});

test("C9: a Spark's introduction agrees its article with its kind", () => {
  assert.ok(
    companion.includes('? "an" : "a"} ${companion.kindName} Spark'),
    "the sample cast's introduction says 'an Air Spark'"
  );
  assert.ok(
    companion.includes('? "an" : "a"} ${companion.form}'),
    "the form line agrees too ('an orb')"
  );
  assert.ok(
    sphereSpark.includes('? "an" : "a"} ${companion.kindName || companion.kind || "spark"} companion'),
    "the keeper's own Spark introduction agrees as well"
  );
  assert.ok(
    !companion.includes("a ${companion.kindName} Spark"),
    "the broken article is gone from the introduction builder"
  );
});

test("the page stamps the two stamped touched assets with the detailing stamp", () => {
  assert.ok(
    page.includes("living-time-sphere-ui.js?v=20260819-b752&r=20260820-b757&a=20260820-b7585v3-auto&dt=20261206-1"),
    "the UI module's stamp carries the detailing pass"
  );
  assert.ok(
    page.includes("living-time-sphere-temporal-strata.js?v=20261123-details&eq=20261203-1&dt=20261206-1"),
    "the temporal strata stamp carries the detailing pass"
  );
});
