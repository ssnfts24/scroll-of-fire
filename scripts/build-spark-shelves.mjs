#!/usr/bin/env node
/*
 * Build the site Spark's carried shelves (knowledge fill, Dec 7,
 * 2026). Input: docs/assets/data/spark-shelves.json — the
 * public-safe shelves imported from Sparkfellow's seat by
 * scripts/import-spark-shelves.mjs, every item carrying its
 * label and its source. Output: docs/assets/js/spark-shelves.js
 * (window.SparkShelves), a data file loaded by script tag beside
 * spark-knowledge.js; the Spark fetches nothing at runtime.
 *
 * Each item is shaped for the wayfinding core's mouth:
 *   line — the first telling, short enough to speak whole.
 *   more — the depth a follow-up earns: the rest of the body.
 *   keys — the phrases a visitor would say, derived from the
 *          item's title deterministically, plus the EXTRA_KEYS
 *          curation below for the titles people do not say
 *          verbatim. Reviewed in the open, like the knowledge
 *          generator's curation; the Spark invents none of them.
 *
 * `--check` compares the committed file against a fresh build,
 * in the house pattern of build-spark-knowledge.mjs.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const INPUT = path.join(root, "docs", "assets", "data", "spark-shelves.json");
const OUTPUT = path.join(root, "docs", "assets", "js", "spark-shelves.js");

/* The hand curation: extra phrases for the items a visitor asks
 * for by their words, not by the item's title. Keys are matched
 * as whole phrases by the wayfinding core, longest first. */
const EXTRA_KEYS = {
  "shelf1:equation-living": ["living equation"],
  "shelf1:grand-13-ladder": ["grand 13", "the grand 13"],
  "shelf1:sunset-standard": ["sunset standard", "when does the day turn", "day begin at sunset", "when does the pattern day begin"],
  "shelf1:spatt": ["spatt", "what does spatt cost", "spatt price"],
  "shelf1:tester-programme": ["tester programme", "testing programme", "be a tester", "thirteen seats"],
  "shelf1:sparkfellow": ["sparkfellow"],
  "shelf1:ember": ["ember", "embers"],
  "shelf1:common-hearth": ["common hearth"],
  "shelf1:codex-pay": ["codex pay"],
  "shelf6:sacred-micah-6-8-asv": ["micah 6:8", "micah 6 8", "what does god require", "what jehovah requires", "do justice love mercy"],
  "shelf6:sacred-psalm-23-asv": ["psalm 23", "the lord is my shepherd"],
  "shelf6:sacred-shema-asv": ["shema", "hear o israel"],
  "shelf6:sacred-lords-prayer-asv": ["lord's prayer", "lords prayer", "our father who art"],
  "shelf6:sacred-genesis-1-web": ["genesis 1", "in the beginning god created"],
  "shelf6:sacred-psalm-90-number-days": ["psalm 90", "teach us to number our days", "number our days"],
  "shelf8:work-bleeding-first-aid": ["severe bleeding", "stop bleeding", "bleeding heavily"],
  "shelf8:work-choking-first-aid": ["choking", "someone is choking", "heimlich"],
  "shelf8:work-burns-first-aid": ["burn treatment", "treat a burn", "scald"],
  "shelf8:work-water-safe": ["make water safe", "safe drinking water", "purify water"],
  "shelf8:work-food-storage-times": ["freezer", "how long food keeps", "food storage times", "how long does food keep"],
  "shelf10:lang-shalom": ["shalom", "what does shalom mean"],
  "shelf10:lang-moed": ["moed", "appointed time"],
  "shelf10:lang-tetragrammaton": ["yhwh", "tetragrammaton", "name of god"],
  "shelf7:classic-aesop-tortoise": ["tortoise and the hare", "tortoise and hare"],
  "shelf9:sci-moon-numbers": ["how big is the moon", "distance to the moon", "how far is the moon"]
};

function clean(text) {
  return String(text || "").replace(/\s+/g, " ").trim();
}

function normPhrase(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/[‘’]/g, "'")
    .replace(/[^a-z0-9' ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/* Title-derived keys: the title's own segments (split on the
 * title's dashes and colons), minus source-note parentheticals
 * and bare translation names, plus the whole cleaned title. */
const NOT_KEYS = new Set([
  "asv", "web", "kjv", "jps 1917", "world english bible",
  "american standard version", "summary", "excerpt"
]);
function titleKeys(title) {
  const out = new Set();
  const whole = normPhrase(String(title).replace(/\([^)]*\)/g, " "));
  if (whole.length >= 4) out.add(whole);
  for (const seg of String(title).split(/\s+—\s+|:\s+/)) {
    const p = normPhrase(seg.replace(/\([^)]*\)/g, " "));
    if (p.length >= 4 && !NOT_KEYS.has(p)) out.add(p);
  }
  return [...out];
}

/* line: the first paragraph, capped at a sentence boundary;
 * more: everything after it. */
function splitLineMore(body) {
  const text = String(body || "").trim();
  const paras = text.split(/\n\s*\n/).map((p) => clean(p)).filter(Boolean);
  if (!paras.length) return { line: "", more: "" };
  let line = paras[0];
  if (line.length > 340) {
    const cut = line.slice(0, 340);
    const end = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf(".\n"));
    line = (end > 120 ? cut.slice(0, end + 1) : cut.trimEnd() + "…");
    const rest = [line.length < paras[0].length ? paras[0].slice(line.replace(/…$/, "").length).trim() : "", ...paras.slice(1)]
      .filter(Boolean)
      .join("\n\n");
    return { line, more: rest };
  }
  return { line, more: paras.slice(1).join("\n\n") };
}

function build() {
  const raw = JSON.parse(fs.readFileSync(INPUT, "utf8"));
  const entries = (raw.items || []).map((it) => {
    const { line, more } = splitLineMore(it.body);
    const keys = [...new Set([...titleKeys(it.title), ...(EXTRA_KEYS[it.id] || [])])].sort();
    const entry = {
      id: it.id,
      shelf: it.shelf,
      title: it.title,
      label: it.label,
      source: it.source,
      line,
      keys
    };
    if (more) entry.more = more;
    return entry;
  });
  entries.sort((a, b) => a.shelf - b.shelf || a.id.localeCompare(b.id));
  return {
    version: 1,
    generatedFrom: raw.generatedFrom,
    count: entries.length,
    entries
  };
}

function render(data) {
  return (
    "/* GENERATED by scripts/build-spark-shelves.mjs — do not edit by hand.\n" +
    " * The site Spark's carried shelves: the public-safe shelves,\n" +
    " * every item with its label and its source riding with it.\n" +
    " * Regenerate: npm run spark:shelves */\n" +
    "\"use strict\";\n" +
    "window.SparkShelves = " + JSON.stringify(data, null, 1) + ";\n"
  );
}

const data = build();
const text = render(data);
if (process.argv.includes("--check")) {
  const current = fs.existsSync(OUTPUT) ? fs.readFileSync(OUTPUT, "utf8") : "";
  if (current !== text) {
    console.error("spark shelves are stale — run: npm run spark:shelves");
    process.exit(1);
  }
  console.log(`spark shelves check OK (${data.count} entries)`);
} else {
  fs.writeFileSync(OUTPUT, text);
  console.log(`spark shelves written (${data.count} entries)`);
}
