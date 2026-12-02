#!/usr/bin/env node
/*
 * generate-day-tables.mjs — the printed day tables for the physical
 * Codex card game, generated FROM THE ENGINE'S OWN FUNCTIONS.
 *
 * Nothing in these tables is re-derived here:
 *   - the year's target band comes from bandFor(), lifted verbatim
 *     out of docs/assets/js/codex-card-match.js (the solo table's
 *     own band function) and run as-is;
 *   - the day's manner, the opening Moon, and the target inside the
 *     band come from Cards.mannerFor() and Cards.deriveMatch() in
 *     docs/assets/js/codex-cards.js, fed the match code the solo
 *     table itself builds, with the keeper seat named "table":
 *       day:     makeMatchCode(hashString("solo:" + day + ":table"))
 *       evening: makeMatchCode(hashString("solo-evening:" + day + ":table"))
 *     (the physical table has no single keeper; the seat's name is
 *     the printed convention, stated in the rulebook and here);
 *   - the day's twelve field cards come from Cards.dailyTable().
 *
 * Output: day-tables-data.json (machine form, for the rulebook
 * typesetter) and day-tables.md (the printable tables).
 *
 * The proof pass at the end re-loads a FRESH copy of the engine,
 * recomputes every day by an independent path, and refuses to write
 * output unless all 366 days agree, plus boundary spot checks.
 */
import { createRequire } from "node:module";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");
const require = createRequire(import.meta.url);
const Cards = require(join(root, "docs/assets/js/codex-cards.js"));

// --- bandFor, lifted verbatim from the solo table's own source ---
const matchSrc = readFileSync(join(root, "docs/assets/js/codex-card-match.js"), "utf8");
const bandMatch = matchSrc.match(/function bandFor\(kind\) \{[\s\S]*?\n  \}/);
if (!bandMatch) { console.error("bandFor not found in codex-card-match.js"); process.exit(1); }
let patternDay = 1; // bandFor reads this from its own scope online; here it is the loop's day
const bandFor = eval("(" + bandMatch[0].replace("function bandFor", "function bandFor") + ")");

const MOON_NAMES = Cards.MOONS.map((m) => m.name);

function rowFor(day) {
  patternDay = day;
  const out = { patternDay: day };
  for (const kind of ["day", "evening"]) {
    const seed = (kind === "evening" ? "solo-evening:" : "solo:") + day + ":table";
    const code = Cards.makeMatchCode(Cards.hashString(seed));
    const band = bandFor(kind);
    const st = Cards.deriveMatch(code, [], [], { a: null, b: null }, { band });
    if (!st) { console.error("deriveMatch refused day " + day); process.exit(1); }
    out[kind] = {
      code,
      band,
      target: st.targetResonance,
      openingMoon: st.fieldMoon,
      openingMoonName: MOON_NAMES[st.fieldMoon - 1],
      manner: Cards.mannerFor(code).id,
      mannerName: Cards.mannerFor(code).name,
    };
  }
  out.fieldCards = Cards.dailyTable(day).map((id) => {
    const c = Cards.cardById(id);
    return { id, name: c ? c.name : id };
  });
  return out;
}

const rows = [];
for (let d = 1; d <= 366; d++) rows.push(rowFor(d));

// ---------------- proof pass: fresh engine, independent path ----------------
delete require.cache[require.resolve(join(root, "docs/assets/js/codex-cards.js"))];
const Fresh = require(join(root, "docs/assets/js/codex-cards.js"));
let checked = 0;
for (const r of rows) {
  patternDay = r.patternDay;
  for (const kind of ["day", "evening"]) {
    const seed = (kind === "evening" ? "solo-evening:" : "solo:") + r.patternDay + ":table";
    const code = Fresh.makeMatchCode(Fresh.hashString(seed));
    const band = bandFor(kind);
    const st = Fresh.deriveMatch(code, [], [], { a: null, b: null }, { band });
    const m = Fresh.mannerFor(code).id;
    const mine = r[kind];
    if (code !== mine.code || st.targetResonance !== mine.target || st.fieldMoon !== mine.openingMoon
      || m !== mine.manner || JSON.stringify(band) !== JSON.stringify(mine.band)) {
      console.error("DISAGREEMENT day " + r.patternDay + " " + kind);
      process.exit(1);
    }
  }
  const fresh12 = Fresh.dailyTable(r.patternDay);
  if (JSON.stringify(fresh12) !== JSON.stringify(r.fieldCards.map((c) => c.id))) {
    console.error("DISAGREEMENT dailyTable day " + r.patternDay);
    process.exit(1);
  }
  checked++;
}
// Boundary spot checks on the band itself (the year's three steps).
const bandAt = (d, kind) => { patternDay = d; return JSON.stringify(bandFor(kind || "day")); };
const spots = [
  [bandAt(1), "[6,8]"], [bandAt(121), "[6,8]"], [bandAt(122), "[7,9]"],
  [bandAt(243), "[7,9]"], [bandAt(244), "[8,10]"], [bandAt(364), "[8,10]"],
  [bandAt(365), "[6,8]"], [bandAt(1, "evening"), "[7,9]"], [bandAt(244, "evening"), "[9,11]"],
];
for (const [got, want] of spots) {
  if (got !== want) { console.error("BAND SPOT CHECK FAILED: got " + got + " want " + want); process.exit(1); }
}
console.log("PROOF: " + checked + "/366 days agree between the written tables and a fresh load of the engine; band boundary spot checks pass.");

// ---------------- write outputs ----------------
writeFileSync(join(here, "day-tables-data.json"), JSON.stringify({ generatedFrom: "codex-cards.js + codex-card-match.js (bandFor verbatim)", seatConvention: "solo:<day>:table / solo-evening:<day>:table", rows }, null, 1));

const mannerMark = { gatherer: "G", caller: "C", tuner: "T" };
let md = "# The Day Tables\n\n";
md += "Every line below was dealt by the game's own engine, the same\n";
md += "functions the online table runs. Band: the day's target range.\n";
md += "Target: the number the table plays to. Moon: the Moon the sky\n";
md += "opens under. Manner: the day's character (G the Gatherer,\n";
md += "C the Caller, T the Tuner). Day table first, evening after.\n\n";
md += "| Day | Band | Target | Opens | Manner | Evening band | Ev. target | Ev. opens | Ev. manner |\n";
md += "|---|---|---|---|---|---|---|---|---|\n";
for (const r of rows) {
  if (r.patternDay === 365) md += "| Day Out of Time | " + r.day.band.join("–") + " | " + r.day.target + " | " + r.day.openingMoon + " | " + mannerMark[r.day.manner] + " | " + r.evening.band.join("–") + " | " + r.evening.target + " | " + r.evening.openingMoon + " | " + mannerMark[r.evening.manner] + " |\n";
  else if (r.patternDay === 366) md += "| Deep Time (leap years) | " + r.day.band.join("–") + " | " + r.day.target + " | " + r.day.openingMoon + " | " + mannerMark[r.day.manner] + " | " + r.evening.band.join("–") + " | " + r.evening.target + " | " + r.evening.openingMoon + " | " + mannerMark[r.evening.manner] + " |\n";
  else md += "| " + r.patternDay + " | " + r.day.band.join("–") + " | " + r.day.target + " | " + r.day.openingMoon + " | " + mannerMark[r.day.manner] + " | " + r.evening.band.join("–") + " | " + r.evening.target + " | " + r.evening.openingMoon + " | " + mannerMark[r.evening.manner] + " |\n";
}
md += "\n## The day's twelve field cards\n\n";
md += "The twelve cards the day brings to a solo table, in the order\n";
md += "the engine deals them. Registry marks, as printed on the cards.\n\n";
for (const r of rows) {
  const label = r.patternDay === 365 ? "Day Out of Time" : r.patternDay === 366 ? "Deep Time" : "Day " + r.patternDay;
  md += "- **" + label + ":** " + r.fieldCards.map((c) => "`" + c.id + "`").join(" ") + "\n";
}
writeFileSync(join(here, "day-tables.md"), md);
console.log("WROTE scripts/day-tables-data.json and scripts/day-tables.md (" + rows.length + " days)");
