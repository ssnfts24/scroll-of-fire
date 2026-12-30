#!/usr/bin/env node
/*
 * Strike the website's copy of the Hearth's waking-world
 * record from the Discord side's own record.
 *
 * The Hearth (the house's Discord) is a sleeping world its
 * people wake together; its boards there speak from one
 * record, rewritten by the bot at every waking act:
 * ~/workspace/discord-spark-bot/data/waking-world.json
 * (shape specified in the entertainment paper,
 * ~/workspace/your_files/hearth-entertainment-2026-12-30.md §8).
 * Both doors, one record: this script validates that record
 * and strikes the site's copy at docs/data/waking-world.json,
 * which docs/common-hearth.html shows as the Waking World
 * panel. The copy carries the record's own `updated` stamp
 * and the panel prints it on its face, so the copy's age is
 * never hidden.
 *
 * The road, named plainly: the bot's record is the living
 * one and moves at every act; the site's copy is a struck
 * copy, refreshed when this script runs (npm run
 * waking:sync) and the result is committed — on the house's
 * standing rounds, and whenever the site is next struck.
 * There is no feed behind the copy and none is pretended.
 *
 * Source override: WAKING_WORLD_SOURCE=<path>.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUTPUT = path.join(root, "docs", "data", "waking-world.json");
const SOURCE = process.env.WAKING_WORLD_SOURCE
  || path.join(os.homedir(), "workspace", "discord-spark-bot", "data", "waking-world.json");

const COUNT_KEYS = ["cages_freed", "riddles_solved", "stories_told", "guests_welcomed", "shapings"];
const STAGES = ["Ember", "Flame", "Radiant"];

export function validateMirror(record) {
  const problems = [];
  if (!record || typeof record !== "object") return ["the record is not an object"];
  if (record.kind !== "hearth-waking-world") problems.push("kind is not hearth-waking-world");
  if (typeof record.updated !== "string" || Number.isNaN(Date.parse(record.updated))) {
    problems.push("updated is not a readable stamp");
  }
  const world = record.world;
  if (!world || typeof world !== "object") {
    problems.push("world is missing");
  } else {
    for (const key of COUNT_KEYS) {
      if (!Number.isInteger(world[key]) || world[key] < 0) problems.push(`world.${key} is not a whole count`);
    }
    if (!Array.isArray(world.rooms_lit) || world.rooms_lit.some((r) => typeof r !== "string")) {
      problems.push("world.rooms_lit is not a list of room names");
    }
  }
  if (!Number.isInteger(record.acts) || record.acts < 0) problems.push("acts is not a whole count");
  if (!STAGES.includes(record.stage)) problems.push("stage is not one of Ember, Flame, Radiant");
  if (typeof record.honours_line !== "string" || !record.honours_line) problems.push("honours_line is missing");
  if (typeof record.hall_line !== "string" || !record.hall_line) problems.push("hall_line is missing");
  return problems;
}

function main() {
  if (!fs.existsSync(SOURCE)) {
    console.error(`waking-sync: the Discord side's record does not stand at ${SOURCE}`);
    process.exit(1);
  }
  const record = JSON.parse(fs.readFileSync(SOURCE, "utf8"));
  const problems = validateMirror(record);
  if (problems.length) {
    console.error(`waking-sync: the record failed its shape: ${problems.join("; ")}`);
    process.exit(1);
  }
  fs.writeFileSync(OUTPUT, `${JSON.stringify(record, null, 1)}\n`);
  console.log(`waking-sync: struck docs/data/waking-world.json from the record as it stood at ${record.updated} (stage ${record.stage}, ${record.acts} acts).`);
}

if (import.meta.url === `file://${process.argv[1]}`) main();
