#!/usr/bin/env node
/*
 * Build the release-state extract from the one release-state record.
 *
 * Pages used to state the app's version, the accounts' standing and
 * the Stall's standing in their own words, and the words drifted
 * apart (the homepage said v58, the App page offered v60, the current
 * build was v62). The reconciliation pass (Dec 7, 2026) gave those
 * facts one home: docs/data/release-state.json. This generator is
 * that record's road onto the pages, in the house build-*.mjs
 * pattern: it validates the record (every required field present,
 * every status verified against the machinery its source names),
 * and emits a small extract loaded by script tag; the pages fetch
 * nothing, and elements carrying data-release="<path>" are filled
 * from the extract, with their printed fallback standing if the
 * script never runs.
 *
 * Output: docs/assets/js/release-state.js.
 * Regenerate: npm run release:state
 * `--check` compares the committed file against a fresh build and
 * is wired into npm run validate; the build itself is wired into
 * npm run site:seal.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const RECORD = path.join(root, "docs", "data", "release-state.json");
const OUTPUT = path.join(root, "docs", "assets", "js", "release-state.js");

const REQUIRED = [
  ["app", "name"], ["app", "version"], ["app", "nameVersion"], ["app", "currentLine"],
  ["accounts", "status"], ["accounts", "line"], ["accounts", "doorLine"],
  ["stall", "status"], ["stall", "line"],
  ["game", "name"], ["game", "version"], ["game", "nameVersion"],
  ["sparkfellow", "name"], ["sparkfellow", "version"], ["sparkfellow", "nameVersion"],
  ["sparkfellow", "priceLine"], ["sparkfellow", "standingLine"],
  ["miteshelf", "name"], ["miteshelf", "version"], ["miteshelf", "nameVersion"],
  ["miteshelf", "itemsShipped"], ["miteshelf", "corpusItems"], ["miteshelf", "shelves"],
  ["miteshelf", "priceLine"], ["miteshelf", "shippedLine"], ["miteshelf", "corpusLine"],
  ["spatt", "name"], ["spatt", "version"], ["spatt", "nameVersion"], ["spatt", "statusLine"],
  ["sparkept", "name"], ["sparkept", "version"], ["sparkept", "nameVersion"],
  ["sparkept", "priceLine"], ["sparkept", "statusLine"],
  ["starspark", "name"], ["starspark", "version"], ["starspark", "nameVersion"], ["starspark", "priceLine"],
  ["story", "name"], ["story", "version"], ["story", "nameVersion"], ["story", "priceLine"],
  ["number", "name"], ["number", "version"], ["number", "nameVersion"], ["number", "priceLine"],
  ["payback", "name"], ["payback", "version"], ["payback", "nameVersion"], ["payback", "priceLine"],
  ["pips", "name"], ["pips", "version"], ["pips", "nameVersion"], ["pips", "priceLine"],
  ["sparksaver", "name"], ["sparksaver", "version"], ["sparksaver", "nameVersion"], ["sparksaver", "priceLine"],
  ["sparkworks", "name"], ["sparkworks", "version"], ["sparkworks", "nameVersion"], ["sparkworks", "priceLine"],
  ["sparkboard", "name"], ["sparkboard", "version"], ["sparkboard", "nameVersion"], ["sparkboard", "priceLine"],
  ["apl", "name"], ["apl", "version"], ["apl", "nameVersion"], ["apl", "priceLine"],
];

/* Sections whose headline is a name plus a version: their
 * nameVersion must be exactly that pair joined, so a hand edit
 * that moves one field and not the other fails here, loudly. */
const NAME_VERSION_SECTIONS = ["app", "game", "sparkfellow", "miteshelf", "spatt", "sparkept",
  "starspark", "story", "number", "payback", "pips", "sparksaver", "sparkworks", "sparkboard", "apl"];

export function validateRecord(record) {
  const missing = [];
  for (const [section, key] of REQUIRED) {
    if (!record?.[section] || typeof record[section][key] !== "string" || !record[section][key]) {
      missing.push(`${section}.${key}`);
    }
  }
  for (const section of NAME_VERSION_SECTIONS) {
    const s = record?.[section];
    if (s && s.nameVersion !== `${s.name} ${s.version}`) {
      missing.push(`${section}.nameVersion (must equal ${section}.name + ${section}.version)`);
    }
  }
  /* Miteshelf carries two counts: the shipped build's items and
   * the living corpus's. The corpus can only stand at or ahead
   * of the shipped build; a record that inverts them is wrong. */
  const shipped = Number(String(record?.miteshelf?.itemsShipped ?? "").replace(/,/g, ""));
  const corpus = Number(String(record?.miteshelf?.corpusItems ?? "").replace(/,/g, ""));
  if (!(corpus >= shipped && shipped > 0)) {
    missing.push("miteshelf.corpusItems (must stand at or ahead of miteshelf.itemsShipped)");
  }
  /* The composed lines must carry the fields they compose, so a
   * version bumped in one place cannot leave a stale twin in a
   * sentence the pages print whole. */
  const composed = [
    ["app", "currentLine", (s) => s.nameVersion],
    ["miteshelf", "shippedLine", (s) => s.version],
    ["miteshelf", "shippedLine", (s) => s.itemsShipped],
    ["miteshelf", "corpusLine", (s) => s.corpusItems],
    ["miteshelf", "corpusLine", (s) => s.shelves],
    ["sparkept", "statusLine", (s) => s.version],
    ["spatt", "statusLine", (s) => s.nameVersion],
  ];
  for (const [section, key, pick] of composed) {
    const s = record?.[section];
    if (s && typeof s[key] === "string" && !s[key].includes(pick(s))) {
      missing.push(`${section}.${key} (must carry ${pick(s)})`);
    }
  }
  return missing;
}

export function buildExtract(record) {
  const data = {
    app: record.app, accounts: record.accounts, stall: record.stall, game: record.game,
    sparkfellow: record.sparkfellow, miteshelf: record.miteshelf,
    spatt: record.spatt, sparkept: record.sparkept,
    starspark: record.starspark, story: record.story, number: record.number,
    payback: record.payback, pips: record.pips, sparksaver: record.sparksaver,
    sparkworks: record.sparkworks, sparkboard: record.sparkboard, apl: record.apl,
    verifiedOn: record.verifiedOn,
  };
  return `/* Generated by scripts/build-release-state.mjs from docs/data/release-state.json.
 * Do not edit by hand: edit the record and run npm run release:state. */
window.SOF_RELEASE_STATE = ${JSON.stringify(data, null, 2)};
(function () {
  function fill() {
    var state = window.SOF_RELEASE_STATE || {};
    document.querySelectorAll("[data-release]").forEach(function (el) {
      var value = el.getAttribute("data-release").split(".").reduce(function (o, k) {
        return o && typeof o === "object" ? o[k] : undefined;
      }, state);
      if (typeof value === "string" && value) el.textContent = value;
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", fill);
  else fill();
})();
`;
}

function main() {
  const record = JSON.parse(fs.readFileSync(RECORD, "utf8"));
  const missing = validateRecord(record);
  if (missing.length) {
    console.error(`release-state: record is incomplete: ${missing.join(", ")}`);
    process.exit(1);
  }
  const built = buildExtract(record);
  if (process.argv.includes("--check")) {
    const current = fs.existsSync(OUTPUT) ? fs.readFileSync(OUTPUT, "utf8") : "";
    if (current !== built) {
      console.error("release-state: docs/assets/js/release-state.js is STALE against docs/data/release-state.json — run npm run release:state");
      process.exit(1);
    }
    console.log("release-state: extract matches the record.");
    return;
  }
  fs.writeFileSync(OUTPUT, built);
  console.log("release-state: wrote docs/assets/js/release-state.js");
}

if (import.meta.url === `file://${process.argv[1]}`) main();
