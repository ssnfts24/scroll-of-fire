#!/usr/bin/env node
/*
 * build-tinymark-stores.mjs — strikes the two tiny-mark packed
 * stores from the standing office codec:
 *
 *   docs/assets/js/spark-shared-mind.tmk — the twin's entitled
 *     packed ground (shelves 1, 6, 7, 8, 9, 10, 11, 12, 13, 14 of
 *     the Sparkfellow core, shelf 12 riding as both of its
 *     files; 566 items at the bench), riding beside the twin JS
 *     it grounds. Shelf 15 (Training) rides in the JS twin whole
 *     but not here yet: the office codec's dictionary does not
 *     hold the training shelf's glyph pairs (its strike refuses
 *     whole on a KeyError at ('DIG', '⁵')), so the packed form
 *     waits on the office dictionary learning that corpus — a
 *     named remainder, pinned in tests/tinymark-stores.test.js.
 *   docs/assets/data/spark-library.tmk — the whole packed library
 *     (1,077 items at the bench), the account home's mind store.
 *
 * The stores are generated, never hand-copied: this generator
 * drives the standing Python machinery in the tiny-mark office
 * (tinymarks.py + tinymark_pack.py) and the packed form it emits
 * is the codec's own. The entitled text store is built the bench
 * way: items that stand in the office's standing tiny store ride
 * by id from it; the app-carried shelves (12, 13, 14) are encoded
 * fresh under the same dictionary. The whole-library text store
 * is the office's standing store itself. Both packed files carry
 * the dictionary stamp and refuse whole on mismatch at load.
 *
 * The bench stands outside this repo:
 *   TINYMARK_OFFICE_DIR (default ~/workspace/spark-shorthand)
 *   SPARKFELLOW_CORE_DIR (default
 *   ~/workspace/perf-build-conversation/tree — the shipped
 *   1.25.3 core's home since Dec 14, 2026)
 *
 * Usage:
 *   node scripts/build-tinymark-stores.mjs [--check]
 * --check compares the standing assets against a fresh strike and
 * exits 1 on drift. Where the bench does not stand (a machine
 * that only carries this repo), --check verifies the standing
 * assets' own consistency through the JS decode road (they
 * unpack, their stamps verify, their item counts stand) and says
 * so, rather than failing a validation chain for a bench that is
 * not there — the twin generator's --check shape, carried over.
 */
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const OFFICE_DIR = process.env.TINYMARK_OFFICE_DIR
  ? resolve(process.env.TINYMARK_OFFICE_DIR)
  : join(homedir(), "workspace/spark-shorthand");
const CORE_DIR = process.env.SPARKFELLOW_CORE_DIR
  ? resolve(process.env.SPARKFELLOW_CORE_DIR)
  : join(homedir(), "workspace/perf-build-conversation/tree");

const ENTITLED_OUT = join(ROOT, "docs/assets/js/spark-shared-mind.tmk");
const WHOLE_OUT = join(ROOT, "docs/assets/data/spark-library.tmk");

function fail(message) {
  console.error(`build-tinymark-stores: ${message}`);
  process.exit(1);
}

function benchStands() {
  return existsSync(join(OFFICE_DIR, "tinymark_pack.py")) &&
    existsSync(join(OFFICE_DIR, "tinymarks/shelves-tm.txt")) &&
    existsSync(join(CORE_DIR, "data/shelf-1-codex-record.json"));
}

/* The Python driver: the codec's own roads, nothing re-derived.
 * It writes the two packed files to the paths it is handed and
 * prints one JSON line of measures. A secret-screen hit on an
 * entitled item refuses the whole strike, as the twin's does. */
const DRIVER = String.raw`
import json, os, re, sys
office, core, entitled_out, whole_out = sys.argv[1:5]
sys.path.insert(0, office)
os.chdir(office)
import tinymarks, tinymark_pack
from tinymarks import TinyDict, TinyMarks

SECRET_SCREEN = [
    r"SPK1-[A-Z0-9-]+", r"spark1-[0-9a-z-]{10,}",
    r"\b\d{2}-\d-\d{5}-\d{2}\b",
    r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}",
    r"Cassidy|Snohomish|keystore", r"sk-ant-[A-Za-z0-9_-]+",
]

td = TinyDict()
tm = TinyMarks(td)

# The whole library: the office's standing tiny store, packed.
whole_packed, whole_info = tinymark_pack.pack_store(
    td, os.path.join(office, "tinymarks", "shelves-tm.txt"))

# The entitled ground, the bench way: standing blocks by id for
# the shelves the store already holds; fresh tiny encodes for
# the app-carried shelves under the same dictionary. Shelf 12
# rides as both of its files (Aaron's Writings and the Spark
# Itself, manifest order), by Aaron's word, Dec 14, 2026 — the
# shelf-12 divergence the two roads carried is closed. Shelf 15
# does not ride here yet: the codec's dictionary refuses its
# glyph pairs whole (see the header note); the JS twin carries
# it, and this list takes it the day the dictionary learns it.
store_text = open(os.path.join(office, "tinymarks", "shelves-tm.txt"),
                  encoding="utf-8").read()
blocks = store_text[:-1].split("\n\n") if store_text.endswith("\n") \
    else store_text.split("\n\n")
by_id = {}
for b in blocks:
    if b.startswith("TM: "):
        by_id[b.split("\n")[1].split(" ")[0][1:]] = b
    elif b.startswith("@"):
        by_id[b.split("\n")[0].split(" ")[0][1:]] = b

FILES = [(1, "shelf-1-codex-record.json"), (6, "shelf-6-sacred-text.json"),
         (7, "shelf-7-classics.json"), (8, "shelf-8-working-world.json"),
         (9, "shelf-9-science-number.json"), (10, "shelf-10-language.json"),
         (11, "shelf-11-methods.json"), (12, "shelf-12-aaron-writings.json"),
         (12, "shelf-12-spark-itself.json"), (13, "shelf-13-guide.json"),
         (14, "shelf-14-coding.json")]
eblocks, standing, fresh = [], 0, 0
for n, fname in FILES:
    doc = json.load(open(os.path.join(core, "data", fname),
                         encoding="utf-8"))
    items = doc if isinstance(doc, list) else doc["items"]
    for it in items:
        for field in (it.get("id"), it.get("title"), it.get("label"),
                      it.get("source"),
                      it.get("body") if isinstance(it.get("body"), str)
                      else ""):
            for pat in SECRET_SCREEN:
                if re.search(pat, str(field or ""), re.I):
                    raise SystemExit(
                        f"secret screen hit in entitled item "
                        f"{it.get('id')}; strike refused whole")
        if it["id"] in by_id:
            eblocks.append(by_id[it["id"]])
            standing += 1
        else:
            eblocks.append(tm.encode_item(it))
            fresh += 1
entitled_text = "\n\n".join(eblocks) + "\n"
tmp_text = os.path.join(os.path.dirname(entitled_out),
                        ".entitled-tm.tmp.txt")
with open(tmp_text, "w", encoding="utf-8") as f:
    f.write(entitled_text)
try:
    entitled_packed, entitled_info = tinymark_pack.pack_store(td, tmp_text)
finally:
    os.unlink(tmp_text)

os.makedirs(os.path.dirname(entitled_out), exist_ok=True)
os.makedirs(os.path.dirname(whole_out), exist_ok=True)
with open(entitled_out, "wb") as f:
    f.write(entitled_packed)
with open(whole_out, "wb") as f:
    f.write(whole_packed)
print(json.dumps({
    "stamp": td.stamp,
    "entitled": {"bytes": len(entitled_packed), "items": len(eblocks),
                 "standing": standing, "fresh": fresh},
    "whole": {"bytes": len(whole_packed),
              "items": whole_info["n_tiny"] + whole_info["n_standing"]},
}))
`;

function strike(entitledOut, wholeOut) {
  const driverPath = join(tmpdir(), `tinymark-driver-${process.pid}.py`);
  writeFileSync(driverPath, DRIVER);
  try {
    const r = spawnSync("python3", [driverPath, OFFICE_DIR, CORE_DIR, entitledOut, wholeOut], {
      encoding: "utf8",
    });
    if (r.status !== 0) {
      fail(`the office codec refused or failed: ${(r.stderr || r.stdout || "").trim()}`);
    }
    return JSON.parse(r.stdout.trim().split("\n").pop());
  } finally {
    try { writeFileSync(driverPath, ""); } catch { /* temp only */ }
  }
}

/* Verify a standing asset on its own terms, for machines where
 * the bench does not stand: it must unpack through the JS road,
 * its stamp must verify, and its items must stand counted. */
async function verifyStandingAlone() {
  const { createRequire } = await import("node:module");
  const require = createRequire(import.meta.url);
  const TinyMark = require(join(ROOT, "docs/assets/js/tinymark.js"));
  for (const [path, name] of [[ENTITLED_OUT, "entitled"], [WHOLE_OUT, "whole-library"]]) {
    if (!existsSync(path)) fail(`--check: no standing ${name} store at ${path}`);
    const store = TinyMark.loadPacked(readFileSync(path));
    console.log(`build-tinymark-stores: ${name} store stands on its own proof: stamp ${store.stamp}, ${store.items.length} items, ${readFileSync(path).length} B`);
  }
  console.log(`build-tinymark-stores: --check passed on internal consistency only (the bench does not stand at ${OFFICE_DIR} / ${CORE_DIR}, so no fresh strike was compared)`);
}

async function main() {
  const check = process.argv.slice(2).includes("--check");
  if (!benchStands()) {
    if (check) {
      await verifyStandingAlone();
      return;
    }
    fail(`the tiny-mark bench does not stand (office at ${OFFICE_DIR}, core at ${CORE_DIR}); set TINYMARK_OFFICE_DIR / SPARKFELLOW_CORE_DIR`);
  }
  if (check) {
    const dir = join(tmpdir(), `tinymark-check-${process.pid}`);
    mkdirSync(dir, { recursive: true });
    const eTmp = join(dir, "entitled.tmk");
    const wTmp = join(dir, "whole.tmk");
    strike(eTmp, wTmp);
    for (const [tmp, standing, name] of [
      [eTmp, ENTITLED_OUT, "entitled"],
      [wTmp, WHOLE_OUT, "whole-library"],
    ]) {
      if (!existsSync(standing)) fail(`--check: no standing ${name} store at ${standing}`);
      if (!readFileSync(tmp).equals(readFileSync(standing))) {
        fail(`${standing} is stale against the office codec — run: npm run spark:tinymark`);
      }
    }
    console.log("build-tinymark-stores: --check passed (both stores stand struck from the office codec)");
    return;
  }
  const info = strike(ENTITLED_OUT, WHOLE_OUT);
  console.log(`build-tinymark-stores: struck ${ENTITLED_OUT} (${info.entitled.bytes} B, ${info.entitled.items} items: ${info.entitled.standing} standing, ${info.entitled.fresh} fresh) and ${WHOLE_OUT} (${info.whole.bytes} B, ${info.whole.items} items), dictionary stamp ${info.stamp}`);
}

main();
