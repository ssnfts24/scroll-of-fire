#!/usr/bin/env node
/*
 * Import the public-safe shelves into the site (knowledge fill,
 * Dec 7, 2026, on Aaron's order: "Fill up the sparks with all of
 * your knowledge as well.").
 *
 * The canonical shelves live with Sparkfellow's seat
 * (~/workspace/spark-at-work/data/, one JSON per shelf). The site
 * Spark answers PUBLIC visitors, so only the public-safe set is
 * imported, and the selection is by shelf, named here in the open:
 *
 *   shelf 1  (the Codex Record)   — whole: the public teaching.
 *   shelf 6  (Sacred Text)        — whole: public-domain texts.
 *   shelf 7  (Classics)           — whole: public-domain works.
 *   shelf 8  (Working World)      — whole: public-source recipes.
 *   shelf 9  (Science and Number) — whole: public facts.
 *   shelf 10 (Language)           — whole: public-domain lexicons.
 *
 * NOT imported, by the same law: shelf 2 (calendar engine data —
 * the site keeps its own calendar machinery), shelf 3 (the house
 * roster — record, not a visitor's shelf), shelf 4 (the keeper's
 * own shelf — schemas that fill with a keeper's private data at
 * runtime; nothing of it may ever stand on a public page), shelf 5
 * (the craft library — it rides the SPATT and Sparkfellow roads,
 * not the public seat).
 *
 * Every imported item keeps its label and its source; the
 * labelling law rides with the item into the site's knowledge.
 *
 * The import REFUSES on any secret-shaped string (the screen
 * below): a passport code, a Spark seed, a court case number, an
 * email address, a signer fingerprint. A refusal stops the whole
 * import; nothing is written. (Verified clean by hand on
 * Dec 7, 2026, before this script was written: the only screen
 * hits in the corpus are the WORDS "seed" and "passport code"
 * used as concepts, never values.)
 *
 * Usage: node scripts/import-spark-shelves.mjs [source-dir]
 *   source-dir defaults to ~/workspace/spark-at-work/data.
 * Output: docs/assets/data/spark-shelves.json (committed data;
 * scripts/build-spark-shelves.mjs builds the served file from it).
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SRC = process.argv[2] || path.join(os.homedir(), "workspace", "spark-at-work", "data");
const OUT = path.join(root, "docs", "assets", "data", "spark-shelves.json");

const SHELVES = [
  [1, "shelf-1-codex-record.json"],
  [6, "shelf-6-sacred-text.json"],
  [7, "shelf-7-classics.json"],
  [8, "shelf-8-working-world.json"],
  [9, "shelf-9-science-number.json"],
  [10, "shelf-10-language.json"]
];

const SECRET_SCREEN = [
  /SPK1-[A-Z0-9-]+/i,
  /spark1-[0-9a-z-]+/i,
  /\b\d{2}-\d-\d{5}-\d{2}\b/,
  /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/,
  /\b[0-9a-f]{8}[0-9a-f]{8,}\b.*(cert|signer|fingerprint)/i,
  /Cassidy|Snohomish|keystore/i
];

const items = [];
for (const [n, file] of SHELVES) {
  const raw = JSON.parse(fs.readFileSync(path.join(SRC, file), "utf8"));
  for (const it of raw.items || []) {
    const text = `${it.title}\n${it.source}\n${typeof it.body === "string" ? it.body : JSON.stringify(it.body)}`;
    for (const pat of SECRET_SCREEN) {
      if (pat.test(text)) {
        console.error(`REFUSED: shelf ${n} item ${it.id} trips the secret screen (${pat}). Nothing written.`);
        process.exit(1);
      }
    }
    if (!it.label || !it.source) {
      console.error(`REFUSED: shelf ${n} item ${it.id} carries no label or no source. Nothing written.`);
      process.exit(1);
    }
    items.push({
      id: `shelf${n}:${it.id}`,
      shelf: n,
      title: String(it.title).trim(),
      label: String(it.label).trim(),
      source: String(it.source).trim(),
      body: String(typeof it.body === "string" ? it.body : JSON.stringify(it.body)).trim()
    });
  }
}
items.sort((a, b) => a.shelf - b.shelf || a.id.localeCompare(b.id));

const data = {
  version: 1,
  generatedFrom: "Sparkfellow shelves 1, 6, 7, 8, 9, 10 — the public-safe selection (see scripts/import-spark-shelves.mjs)",
  count: items.length,
  items
};
fs.writeFileSync(OUT, JSON.stringify(data, null, 1) + "\n");
console.log(`spark shelves imported (${items.length} items from shelves ${SHELVES.map(([n]) => n).join(", ")})`);
