/*
 * The witnessed-patterns shelf writer — the bench half of
 * the keeper marks keeping (Dec 9, 2026, the easy
 * documentation road).
 *
 * Given a stood keeper mark (the keeper feed's shape:
 * { day, topic, words, image, color }) and the documenting
 * details a hand supplies beside it, this writes one shelf
 * entry in entry one's exact shape — the shape Witness set
 * by hand on the morning of Dec 9, 2026 for the bank-screen
 * 999 (~/workspace/your_files/witnessed-patterns/
 * 2026-12-09-bank-screen-999.md):
 *
 *   # Witnessed Pattern — <title>
 *   **When:** <civil> (<Pattern reckoning>)
 *   **Where:** <where>
 *   **Witnessed by:** <who>
 *   ## <what was seen>
 *   ## <the keeper's words>   — quoted whole, his own voice
 *   ## <the checked sums>     — only when a hand supplies them
 *   ## Standing of this record — the standing paragraph,
 *      carrying the fence sentence: pattern is recorded
 *      as pattern, never upgraded into a claim.
 *
 * One file per entry: YYYY-MM-DD-<slug>.md. The phone's
 * feed and this shelf are the same marks in two keepings:
 * the feed for the Sphere, the shelf for reading. The
 * picture itself never rides the feed; beside the shelf it
 * stands under the shelf name the mark's image field
 * carries, kept by the keeper, never published by the road.
 *
 * Use as a library (shelfEntry / writeShelfEntry) or as a
 * tool:
 *   node scripts/witnessed-shelf.mjs <entry.json> <outDir>
 * where entry.json is { "mark": {...}, "details": {...} }.
 */

import { mkdir, writeFile } from "node:fs/promises";
import { readFileSync } from "node:fs";
import path from "node:path";

export const STANDING_PARAGRAPH =
  "A witnessed pattern, kept as Aaron saw it and named it. " +
  "Pattern is recorded as pattern — a sighting on a day, tied to that day — " +
  "not claimed as proof of anything beyond itself.";

function need(details, field) {
  const value = details && details[field];
  if (typeof value !== "string" || !value.trim()) {
    throw new Error(`witnessed-shelf: details.${field} is required`);
  }
  return value;
}

export function shelfEntry(mark, details) {
  if (!mark || typeof mark !== "object") {
    throw new Error("witnessed-shelf: a mark is required");
  }
  if (typeof mark.words !== "string" || !mark.words.trim()) {
    throw new Error("witnessed-shelf: the mark's words are required");
  }
  const dateISO = need(details, "dateISO");
  const slug = need(details, "slug");
  const title = need(details, "title");
  const civilWhen = need(details, "civilWhen");
  const patternWhen = need(details, "patternWhen");
  const where = need(details, "where");
  const witnessedBy = need(details, "witnessedBy");
  const seenHeading = details.seenHeading || "What was seen";
  const seenBody = need(details, "seenBody");
  const wordsHeading = details.wordsHeading || "The keeper's words, in his own voice";
  const standing = details.closingSentence
    ? `${STANDING_PARAGRAPH} ${details.closingSentence}`
    : STANDING_PARAGRAPH;

  const lines = [
    `# Witnessed Pattern — ${title}`,
    "",
    `**When:** ${civilWhen} (${patternWhen})`,
    `**Where:** ${where}`,
    `**Witnessed by:** ${witnessedBy}`,
    "",
    `## ${seenHeading}`,
    "",
    seenBody,
    "",
    `## ${wordsHeading}`,
    "",
    `"${mark.words}"`,
    ""
  ];
  if (details.sumsBody) {
    lines.push(`## ${details.sumsHeading || "The sums, checked"}`, "", details.sumsBody, "");
  }
  lines.push("## Standing of this record", "", standing, "");

  return {
    fileName: `${dateISO}-${slug}.md`,
    text: lines.join("\n")
  };
}

export async function writeShelfEntry(outDir, mark, details) {
  const entry = shelfEntry(mark, details);
  await mkdir(outDir, { recursive: true });
  const target = path.join(outDir, entry.fileName);
  await writeFile(target, entry.text, "utf8");
  return target;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const [inputPath, outDir] = process.argv.slice(2);
  if (!inputPath || !outDir) {
    console.error("use: node scripts/witnessed-shelf.mjs <entry.json> <outDir>");
    process.exit(2);
  }
  const input = JSON.parse(readFileSync(inputPath, "utf8"));
  const target = await writeShelfEntry(outDir, input.mark, input.details);
  console.log(target);
}
