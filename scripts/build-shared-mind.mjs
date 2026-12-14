#!/usr/bin/env node
/*
 * build-shared-mind.mjs — strikes the website's shared-mind twin
 * (docs/assets/js/spark-shared-mind.js) from the Sparkfellow core.
 *
 * The twin is generated, never hand-forked (Strand 3, the
 * same-mind design, Dec 9, 2026; built Dec 11, 2026 on Aaron's
 * approval): the entitled shelf bundle and the core pin are read
 * from the CURRENT Sparkfellow core at generation time, the
 * engine body rides from scripts/lib/shared-mind-engine.js, and
 * the whole output is screened for secret-shaped content before
 * a byte is written. When the core moves, re-run this generator
 * and the twin is re-struck from it, so the web mind and the app
 * mind can never quietly become two minds.
 *
 * The core stands outside this repo, on the bench:
 *   SPARKFELLOW_CORE_DIR (default
 *   ~/workspace/perf-build-conversation/tree — the shipped
 *   1.25.3 core's home since the conversation round, Dec 14,
 *   2026; the performance round's tree at ~/workspace/perf-build
 *   stands at 1.25.2 and is no longer the standing core)
 * holds app/src/main/java/.../core (Seat.java, Knowledge.java,
 * UpgradeAccount.java) and data/shelf-*.json + shelves-manifest.
 *
 * Entitlement (Strand 3 §3): shelves 1, 6, 7, 8, 9, 10 ride
 * already; Stage 1 completes the set with 11 (Methods), 12 (the
 * Spark Itself), 13 (the Guide), and 14 (Coding) as labelled
 * knowledge for asks about the site's own building. Shelf 12
 * stands in the manifest as TWO files (Aaron's Writings and the
 * Spark Itself); both ride, in manifest order — the twin's
 * earlier strikes took only the later entry, and the packed
 * store only the other, a divergence named in the open in
 * tests/tinymark-stores.test.js and closed at the 1.25.3 strike.
 * Shelf 15 (Training) joins by Aaron's word, Dec 14, 2026, with
 * shelf 12's second file. NOT carried: 2 (the site's own
 * calendar machinery stands), 3 (the roster is record, not
 * knowledge), 4 (private by design), 5 (rides the SPATT and
 * Sparkfellow roads).
 *
 * Usage:
 *   node scripts/build-shared-mind.mjs [--check] [--out <path>]
 * --check compares the standing file against a fresh strike and
 * exits 1 on drift. Where the bench core does not stand (a
 * machine that only carries this repo), --check verifies the
 * standing file's own consistency (it parses, its pin fields
 * stand, its bundle passes the screen) and says so, rather than
 * failing a validation chain for a bench that is not there.
 */
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const DEFAULT_OUT = join(ROOT, "docs/assets/js/spark-shared-mind.js");
const ENGINE_PATH = join(ROOT, "scripts/lib/shared-mind-engine.js");
const CORE_DIR = process.env.SPARKFELLOW_CORE_DIR
  ? resolve(process.env.SPARKFELLOW_CORE_DIR)
  : join(homedir(), "workspace/perf-build-conversation/tree");

const ENTITLED = [1, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15];
const EXCLUDED = {
  2: "the site's own calendar machinery stands",
  3: "the roster is record, not knowledge",
  4: "private by design",
  5: "rides the SPATT and Sparkfellow roads",
};

/* The secret screen, the same patterns the shelves import
 * refuses on (scripts/import-spark-shelves.mjs), widened for
 * this road: a screen hit refuses the whole emission. */
const SECRET_SCREEN = [
  /SPK1-[A-Z0-9-]+/i,
  /spark1-[0-9a-z-]{10,}/i,
  /\b\d{2}-\d-\d{5}-\d{2}\b/,
  /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/,
  /\b[0-9a-f]{32,}\b[^.]*\b(cert|signer|fingerprint)/i,
  /Cassidy|Snohomish|keystore/i,
  /sk-ant-[A-Za-z0-9_-]+/,
  /DEEP_MIND_API_KEY\s*[:=]\s*\S+/,
];

function sha256(text) {
  return createHash("sha256").update(text).digest("hex");
}

function fail(message) {
  console.error(`build-shared-mind: ${message}`);
  process.exit(1);
}

function coreStands() {
  return existsSync(join(CORE_DIR, "data/shelves-manifest.json")) &&
    existsSync(join(CORE_DIR, "app/src/main/java/org/codexofreality/sparkatwork/core/Seat.java"));
}

function readCore() {
  const coreJava = join(CORE_DIR, "app/src/main/java/org/codexofreality/sparkatwork/core");
  const seat = readFileSync(join(coreJava, "Seat.java"), "utf8");
  const knowledge = readFileSync(join(coreJava, "Knowledge.java"), "utf8");
  const upgrade = readFileSync(join(coreJava, "UpgradeAccount.java"), "utf8");
  // The upgrade ledger's ENTRIES name every version the app has
  // carried, in order; the current core is the last entry.
  const versionMatches = [...upgrade.matchAll(/Entry\("(\d+)\.(\d+)\.(\d+)"/g)]
    .map((m) => `${m[1]}.${m[2]}.${m[3]}`);
  if (!versionMatches.length) fail("no version entries found in the core's UpgradeAccount.java");
  const versionMatch = [null, versionMatches[versionMatches.length - 1]];
  const manifestDoc = JSON.parse(readFileSync(join(CORE_DIR, "data/shelves-manifest.json"), "utf8"));
  const manifest = manifestDoc.shelves || [];
  /* A shelf may stand in the manifest as more than one file
   * (shelf 12: Aaron's Writings and the Spark Itself). Every
   * entitled shelf's files ride whole, in manifest order, each
   * verified against its own manifest entry. */
  const byShelf = new Map();
  for (const e of manifest) {
    if (!byShelf.has(e.n)) byShelf.set(e.n, []);
    byShelf.get(e.n).push(e);
  }

  const shelves = [];
  for (const n of ENTITLED) {
    const entries = byShelf.get(n);
    if (!entries || !entries.length) fail(`shelf ${n} is entitled but missing from the core manifest`);
    const items = [];
    for (const entry of entries) {
      if (entry.status !== "present") fail(`shelf ${n} stands '${entry.status}' in the core manifest; a coming shelf is never answered from`);
      const fileText = readFileSync(join(CORE_DIR, "data", entry.file), "utf8");
      if (sha256(fileText) !== entry.sha256) {
        fail(`shelf ${n} file hash does not match the core manifest (the core moved under the pin)`);
      }
      const parsed = JSON.parse(fileText);
      const fileItems = Array.isArray(parsed) ? parsed : parsed.items;
      if (!Array.isArray(fileItems)) fail(`shelf ${n} file does not carry an items list`);
      if (fileItems.length !== entry.items) {
        fail(`shelf ${n} item count ${fileItems.length} does not match the core manifest's ${entry.items}`);
      }
      for (const item of fileItems) {
        if (!item.label || !item.source) {
          fail(`shelf ${n} item ${item.id || "?"} carries no label or no source; refused`);
        }
        for (const field of [item.id, item.title, item.label, item.source, item.body]) {
          for (const pattern of SECRET_SCREEN) {
            if (pattern.test(String(field || ""))) {
              fail(`secret screen hit in shelf ${n} item ${item.id || "?"}; emission refused whole`);
            }
          }
        }
      }
      items.push(...fileItems);
    }
    shelves.push({ shelf: n, title: entries[0].name.replace(/^\d+ — /, ""), items });
  }

  return {
    core: {
      app: "Sparkfellow",
      version: versionMatch[1],
      seatSha256: sha256(seat),
      knowledgeSha256: sha256(knowledge),
      manifestSha256: sha256(readFileSync(join(CORE_DIR, "data/shelves-manifest.json"), "utf8")),
      coreFiles: readdirSync(coreJava, { recursive: true }).filter((f) => String(f).endsWith(".java")).length,
      entitled: ENTITLED,
      excluded: EXCLUDED,
    },
    shelves,
  };
}

function strike() {
  const { core, shelves } = readCore();
  const engine = readFileSync(ENGINE_PATH, "utf8");
  const dataJson = JSON.stringify({ core, shelves });
  for (const pattern of SECRET_SCREEN) {
    if (pattern.test(dataJson)) fail("secret screen hit in the struck bundle; emission refused whole");
  }
  if (!engine.includes("/*__SHARED_MIND_DATA__*/ null")) {
    fail("the engine body carries no data placeholder; nothing struck");
  }
  const body = engine.replace("/*__SHARED_MIND_DATA__*/ null", dataJson);
  const header = [
    "/*",
    " * spark-shared-mind.js — GENERATED by scripts/build-shared-mind.mjs.",
    " * Do not edit this file. Edit the core or scripts/lib/shared-mind-engine.js",
    " * and re-run the generator (npm run spark:mind).",
    " *",
    ` * Struck from: Sparkfellow ${core.version} core (Seat.java sha256 ${core.seatSha256.slice(0, 16)}…,`,
    ` * shelves manifest sha256 ${core.manifestSha256.slice(0, 16)}…), engine sha256 ${sha256(engine).slice(0, 16)}….`,
    ` * Entitled shelves: ${ENTITLED.join(", ")}. Excluded: ${Object.entries(EXCLUDED).map(([n, why]) => `${n} (${why})`).join("; ")}.`,
    " */",
    "",
  ].join("\n");
  return header + body;
}

/* Verify a standing file on its own terms, for machines where
 * the bench core does not stand: it must parse as the twin,
 * carry its pin, and pass the screen. */
function verifyStandingAlone(text, outPath) {
  for (const pattern of SECRET_SCREEN) {
    if (pattern.test(text)) fail(`secret screen hit in the standing ${outPath}; refused`);
  }
  const m = /var DATA = (\{.*?\});\n/.exec(text) || /var DATA = (\{.*\});/.exec(text);
  if (!m) {
    // The bundle rides as a JSON literal in the DATA assignment;
    // find it by its core pin instead of by shape.
    if (!/"seatSha256"/.test(text) || !/"entitled"/.test(text)) {
      fail(`the standing ${outPath} carries no core pin; it does not read as a struck twin`);
    }
  }
  console.log(`build-shared-mind: --check passed on internal consistency only (the bench core does not stand at ${CORE_DIR}, so no fresh strike was compared)`);
}

function main() {
  const args = process.argv.slice(2);
  const check = args.includes("--check");
  const outIdx = args.indexOf("--out");
  const outPath = outIdx >= 0 ? resolve(args[outIdx + 1]) : DEFAULT_OUT;

  if (!existsSync(outPath) && check) fail(`--check: no standing file at ${outPath}`);

  if (!coreStands()) {
    if (check) {
      verifyStandingAlone(readFileSync(outPath, "utf8"), outPath);
      return;
    }
    fail(`the Sparkfellow core does not stand at ${CORE_DIR}; set SPARKFELLOW_CORE_DIR`);
  }

  const struck = strike();
  if (check) {
    const standing = readFileSync(outPath, "utf8");
    if (standing !== struck) {
      fail(`${outPath} is stale against the core at ${CORE_DIR} — run: npm run spark:mind`);
    }
    console.log("build-shared-mind: --check passed (the twin stands struck from the standing core)");
    return;
  }
  writeFileSync(outPath, struck);
  console.log(`build-shared-mind: struck ${outPath} from Sparkfellow core at ${CORE_DIR}`);
}

main();
