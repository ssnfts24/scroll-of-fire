#!/usr/bin/env node
/*
 * build-search-index-packed.mjs: strikes the packed form of the
 * Living Search index from the sealed plain index.
 *
 * The plain index (docs/assets/search/, built by
 * scripts/build-search-index.mjs) stays canonical and untouched:
 * this generator only reads it. From it, this generator strikes
 * docs/assets/search-packed/<area>.tmk for the areas that earn it,
 * plus a packed manifest naming the dictionary stamp, the counts,
 * and the hashes. The search client tries the packed road first
 * and falls back to the plain shard on any refusal, so the packed
 * form is an additional artefact, never a replacement.
 *
 * The shape, per document: a prose record (title, headings, body
 * riding the tiny-mark streams) paired with a data record (the
 * addressing fields: area, URL, status, group, home, place, keys:
 * carried whole in a data block, byte-exact), in the standing
 * record shapes the office codec and the JS decode road
 * (docs/assets/js/tinymark.js) already speak. The per-record pay
 * rule decides, document by document: a document whose tiny pair
 * does not beat its plain JSON rides standing, as that plain JSON,
 * inside the same packed shard.
 *
 * Judged by the numbers (measured in this tree, Dec 12, 2026,
 * dictionary + model + header counted in, round trip field by
 * field with 0 mismatches over all 4,860 documents):
 *   pages    1,805,696 plain -> 1,059,266 packed  (-41.3%)
 *   scrolls  1,290,856 plain ->   892,829 packed  (-30.8%)
 *   atlas       25,840 plain ->    42,045 packed standalone, but
 *              19,678 once the shared dictionary rides (-23.8%)
 *   lexicon   195,940 plain ->   157,837 packed  (-19.4%; no
 *              lexicon record earns tiny text: the shard's saving
 *              is the pack's standing section, entropy-coded)
 *   claims     12,523 plain ->    12,278 marginal once the shared
 *              dictionary rides: a saving of 245 bytes, which does
 *              not earn a decode road. Claims rides plain, named
 *              in the packed manifest's plainOnly list.
 * The dictionary (22,367 B packed) is counted once against the
 * whole set: with it shared and claims plain, the packed road
 * serves 2,097,399 B against 3,330,855 B plain (-37.0%).
 *
 * THE SEARCH-TOKEN GATE, the second pay rule of this index: the
 * codec's canonical rendering can split a token the search core
 * reads as one (a curly apostrophe inside a word renders with a
 * space after it: "today's" in the page's curly form comes back
 * as two search tokens, not one). A document earns tiny form here
 * only if its decoded prose carries the identical search token
 * stream, field by field, under the search core's own normalize
 * rule; otherwise it rides standing, byte-identical. That gate
 * stands 375 pages documents, 799 scrolls documents, and 2 atlas
 * documents in standing form, and it is what makes the packed
 * road's search provably the plain road's search: identical
 * tokens in, identical results out.
 *
 * The bench stands outside this repo:
 *   TINYMARK_OFFICE_DIR (default ~/workspace/spark-shorthand)
 *
 * Guarded composition (the office codec's tm-2.1 fold, Dec 18,
 * 2026) rides the manifest: the strike copies the codec's
 * composed registry into manifest.json as [word, fragment,
 * suffix] triples with a count and a sha256, and the site's
 * decode road reads composed streams only under that registry.
 * The registry is the same class of data as the dictionary the
 * shards already carry in the open; the canon stays home. A
 * decoder without the registry reads composed forms as their
 * base word, a hyphen, and a particle, and says nothing: that
 * silent misreading is the drift this generator was cured of,
 * and the registry in the manifest is what makes it impossible
 * to repeat quietly.
 *
 * Usage:
 *   node scripts/build-search-index-packed.mjs [--check]
 * --check compares the standing assets against a fresh strike and
 * exits 1 on drift. Where the bench does not stand, --check
 * proves the standing pair the other way: every shard decoded
 * through the site's own JS road, under the manifest's registry,
 * matched against the plain index field by field (prose by the
 * search token stream, data exact), and it says so.
 */
import { spawnSync } from "node:child_process";
import crypto from "node:crypto";
import { existsSync, mkdirSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const OFFICE_DIR = process.env.TINYMARK_OFFICE_DIR
  ? resolve(process.env.TINYMARK_OFFICE_DIR)
  : join(homedir(), "workspace/spark-shorthand");
const OUT_DIR = join(ROOT, "docs/assets/search-packed");
const AREAS = ["pages", "scrolls", "atlas", "lexicon"];

const require = createRequire(import.meta.url);
const sha = bytes => crypto.createHash("sha256").update(bytes).digest("hex");

function fail(message) {
  console.error(`build-search-index-packed: ${message}`);
  process.exit(1);
}

function benchStands() {
  return existsSync(join(OFFICE_DIR, "tinymark_pack.py")) &&
    existsSync(join(OFFICE_DIR, "tinymarks.py")) &&
    existsSync(join(OFFICE_DIR, "tinymark_dict.json"));
}

/* The Python driver: the office codec's own roads, nothing
 * re-derived. It builds each shard's tiny store from the plain
 * index, packs it with the standing pack_store, proves the round
 * trip field by field before writing anything, and writes the
 * packed shards and the packed manifest to the output directory
 * it is handed. */
const DRIVER = String.raw`
import hashlib, json, os, re, sys, unicodedata
office, root, outdir = sys.argv[1:4]
sys.path.insert(0, office)
import tinymarks, tinymark_pack
from tinymarks import TinyDict, TinyMarks, canonical, B

FINALS = {"ך": "כ", "ם": "מ", "ן": "נ", "ף": "פ", "ץ": "צ"}

def search_tokenize(value):
    # living-search-core.js normalize + tokenize, mirrored: NFKD,
    # marks stripped, Hebrew finals folded, apostrophes dropped,
    # lower-cased, runs of non-letter/non-number become one space.
    s = unicodedata.normalize("NFKD", str(value or ""))
    s = "".join(c for c in s
                if not unicodedata.category(c).startswith("M"))
    s = "".join(FINALS.get(c, c) for c in s)
    s = re.sub(r"[‘’ʼ\`']", "", s)
    s = s.lower()
    s = "".join(c if (unicodedata.category(c).startswith("L") or
                      unicodedata.category(c).startswith("N"))
                else " " for c in s)
    s = re.sub(r" +", " ", s).strip()
    return s.split(" ") if s else []

AREAS = ["pages", "scrolls", "atlas", "lexicon"]
PLAIN_ONLY = [{"area": "claims",
               "reason": "marginal packed saving of 245 B once the "
                         "shared dictionary rides (12,278 B against "
                         "12,523 B plain) does not earn a decode "
                         "road; the shard rides plain"}]
PROSE = ["t", "h", "b"]
BT = chr(96)  # a backtick, spelled so this driver rides a JS template
td = TinyDict()
tm = TinyMarks(td)

def sha(b):
    return hashlib.sha256(b).hexdigest()

# The composed registry rides the manifest: [word, fragment,
# suffix] triples, sorted, with a sha256 over the canonical JSON
# the JS road recomputes (JSON.stringify of the same array; the
# entries are ASCII by the codec's own shape, asserted here so a
# future entry that breaks the parity fails the strike loudly).
COMPOSED_PAIRS = sorted([w, f, s] for w, (f, s) in td.composed.items())
for _t in COMPOSED_PAIRS:
    if any(ord(c) > 127 for c in "".join(_t)):
        raise SystemExit("the composed registry holds a non-ASCII "
                         "entry; the manifest hash road cannot "
                         "carry it")
COMPOSED_SHA = sha(json.dumps(COMPOSED_PAIRS, ensure_ascii=False,
                              separators=(",", ":")).encode("utf-8"))

def plain_record(doc):
    return json.dumps(doc, ensure_ascii=False, separators=(",", ":"))

def data_json(doc):
    return json.dumps({k: doc[k] for k in doc
                       if k not in PROSE and k != "i"},
                      ensure_ascii=False, separators=(",", ":"))

def prose_block(doc):
    return tm.encode_item({"id": doc["i"], "label": "RECORD",
                           "title": str(doc.get("t", "")),
                           "source": str(doc.get("h", "")),
                           "body": str(doc.get("b", ""))})

def data_block(doc):
    lit = data_json(doc).replace(BT, BT + BT)
    return ("TM: " + tinymarks.VERSION + " \u00b7 dict: " + td.stamp +
            "\n@" + doc["i"] + "~data ~S\nT \nS \nD '" + lit + BT)

def decode_pair(pblock, dblock):
    p = tm.decode_record(pblock)
    d = tm.decode_record(dblock)
    if d["id"] != p["id"] + "~data":
        raise ValueError("data record does not pair: " + d["id"])
    rec = {"i": p["id"], "t": p["title"], "h": p["source"],
           "b": p["body"]}
    rec.update(json.loads(d["body"]))
    return rec

def fields_match(orig, rec):
    if set(rec) != set(orig):
        return False
    for k, v in orig.items():
        if k in PROSE:
            if canonical(str(v)) != rec[k]:
                return False
        elif rec[k] != v:
            return False
    return True

def tokens_match(orig, rec):
    return all(search_tokenize(orig.get(k, "")) ==
               search_tokenize(rec.get(k, "")) for k in PROSE)

os.makedirs(outdir, exist_ok=True)
search_dir = os.path.join(root, "docs", "assets", "search")
manifest = {
    "schemaVersion": 1,
    "format": "living-search-tmpk-1",
    "generator": "scripts/build-search-index-packed.mjs",
    "engine": "living-search-bm25-v1",
    "stamp": td.stamp,
    "note": ("Packed form of the sealed plain index in "
             "docs/assets/search/, which stays canonical. Each "
             "packed shard verifies by its dictionary stamp and "
             "refuses whole on mismatch; the client then falls "
             "back to the plain shard."),
    "shards": {},
    "plainOnly": PLAIN_ONLY,
    "composedPairs": COMPOSED_PAIRS,
    "composedCount": len(COMPOSED_PAIRS),
    "composedSha256": COMPOSED_SHA,
    "composedNote": ("The office codec's guarded-composition "
                     "registry (tm-2.1): a derived word may ride "
                     "as its base's coded fragment + '-' + a "
                     "suffix letter, registered pairs only. The "
                     "decode road reads composed streams only "
                     "under this registry; its sha256 is over the "
                     "canonical JSON of composedPairs."),
}
summary = {}
for area in AREAS:
    plain_bytes = open(os.path.join(search_dir, area + ".json"),
                       "rb").read()
    docs = json.loads(plain_bytes)["docs"]
    blocks = []
    earn = 0
    token_gate = 0
    round_trip = 0
    for doc in docs:
        if not re.fullmatch(r"\S+", doc["i"]):
            raise SystemExit("document id carries a space: " + doc["i"])
        plain = plain_record(doc)
        try:
            pb, db = prose_block(doc), data_block(doc)
            rec = decode_pair(pb, db)
            if not fields_match(doc, rec):
                raise ValueError("round trip mismatch")
            if not tokens_match(doc, rec):
                # the search-token gate: the decoded prose would
                # change the tokens BM25 ranks on, so the document
                # rides standing, byte-identical
                token_gate += 1
                blocks.append(plain)
                continue
        except Exception:
            round_trip += 1
            blocks.append(plain)
            continue
        if B(pb) + B(db) + 2 < B(plain):
            blocks.extend([pb, db])
            earn += 1
        else:
            blocks.append(plain)
    store = tinymark_pack.join_store(blocks)
    tmp_path = os.path.join(outdir, "." + area + "-tm.tmp.txt")
    with open(tmp_path, "w", encoding="utf-8") as f:
        f.write(store)
    try:
        packed, info = tinymark_pack.pack_store(td, tmp_path)
    finally:
        os.unlink(tmp_path)
    # the proof, over the packed bytes themselves, before writing
    back = tinymark_pack.unpack_store(packed, td)
    if back != store:
        raise SystemExit(area + ": unpack differs from the tiny store")
    by_i = {d["i"]: d for d in docs}
    seen = 0
    bl = tinymark_pack.split_store(back)
    j = 0
    while j < len(bl):
        if bl[j].startswith("TM: "):
            rec = decode_pair(bl[j], bl[j + 1])
            j += 2
            if not fields_match(by_i[rec["i"]], rec):
                raise SystemExit(area + ": field mismatch in " + rec["i"])
            if not tokens_match(by_i[rec["i"]], rec):
                raise SystemExit(area + ": search-token mismatch in " + rec["i"])
        else:
            rec = json.loads(bl[j])
            j += 1
            if rec != by_i[rec["i"]]:
                raise SystemExit(area + ": standing field mismatch in " + rec["i"])
        seen += 1
    if seen != len(docs):
        raise SystemExit(area + ": decoded " + str(seen) +
                         " of " + str(len(docs)) + " documents")
    with open(os.path.join(outdir, area + ".tmk"), "wb") as f:
        f.write(packed)
    manifest["shards"][area] = {
        "file": area + ".tmk",
        "count": len(docs),
        "bytes": len(packed),
        "sha256": sha(packed),
        "plainBytes": len(plain_bytes),
        "plainSha256": sha(plain_bytes),
        "tinyTextBytes": B(store),
        "recordsEarningTiny": earn,
        "recordsRidingStanding": len(docs) - earn,
        "recordsSearchTokenGateStanding": token_gate,
        "recordsRoundTripStanding": round_trip,
    }
    if "dictionaryCodedBytes" in manifest and \
            manifest["dictionaryCodedBytes"] != \
            info["sections"]["dictionary_coded_bytes"]:
        raise SystemExit("dictionary section differs between shards")
    manifest["dictionaryCodedBytes"] = \
        info["sections"]["dictionary_coded_bytes"]
    summary[area] = {"bytes": len(packed), "count": len(docs),
                     "earn": earn}
with open(os.path.join(outdir, "manifest.json"), "w",
          encoding="utf-8") as f:
    json.dump(manifest, f, ensure_ascii=False, indent=2)
    f.write("\n")
print(json.dumps({"stamp": td.stamp, "shards": summary}))
`;

function strike(outDir) {
  const driverPath = join(tmpdir(), `search-packed-driver-${process.pid}.py`);
  writeFileSync(driverPath, DRIVER);
  try {
    const r = spawnSync("python3", [driverPath, OFFICE_DIR, ROOT, outDir], {
      encoding: "utf8",
      maxBuffer: 64 * 1024 * 1024,
    });
    if (r.status !== 0) {
      fail(`the office codec refused or failed: ${(r.stderr || r.stdout || "").trim()}`);
    }
    return JSON.parse(r.stdout.trim().split("\n").pop());
  } finally {
    try { unlinkSync(driverPath); } catch { /* temp only */ }
  }
}

function outputNames() {
  return [...AREAS.map(area => `${area}.tmk`), "manifest.json"];
}

/* Verify the standing assets on their own terms, for machines
 * where the bench does not stand: every packed shard must decode
 * through the site's own JS road, under the manifest's stamp and
 * its composed registry, and reproduce the plain index field by
 * field: prose by the search core's token stream, data exact.
 * This is the guard that bites where no bench stands (a fresh
 * checkout, CI, a landing): a codec drift that changes what the
 * road reads fails here loudly instead of serving stale text. */
function verifyStandingAlone() {
  const manifestPath = join(OUT_DIR, "manifest.json");
  if (!existsSync(manifestPath)) fail("--check: no standing packed manifest");
  const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
  const Packed = require(join(ROOT, "docs/assets/js/living-search-packed.js"));
  const Core = require(join(ROOT, "docs/assets/js/living-search-core.js"));
  if (!Packed.verifyComposedTable(manifest)) {
    fail("--check: the packed manifest's composed registry does not match its own count or sha256; run: npm run search:packed");
  }
  const composed = Packed.composedFromManifest(manifest) || undefined;
  let total = 0;
  for (const area of AREAS) {
    const entry = manifest.shards[area];
    const path = join(OUT_DIR, entry.file);
    if (!existsSync(path)) fail(`--check: no standing packed shard at ${path}`);
    const bytes = readFileSync(path);
    if (bytes.length !== entry.bytes || sha(bytes) !== entry.sha256) {
      fail(`--check: ${entry.file} does not match the packed manifest`);
    }
    const docs = Packed.decodePackedShard(bytes, {
      stamp: manifest.stamp, area, count: entry.count, composed
    });
    const plainPath = join(ROOT, "docs/assets/search", `${area}.json`);
    const plain = JSON.parse(readFileSync(plainPath, "utf8"));
    if (plain.stamp !== manifest.stamp) {
      fail(`--check: the plain ${area} shard's stamp differs from the packed manifest's`);
    }
    if (docs.length !== plain.docs.length) {
      fail(`--check: ${area}: packed road reads ${docs.length} documents, the plain index holds ${plain.docs.length}`);
    }
    docs.forEach((doc, n) => {
      const want = plain.docs[n];
      if (doc.i !== want.i) {
        fail(`--check: ${area} document ${n} is ${doc.i} on the packed road, ${want.i} in the plain index`);
      }
      for (const field of Object.keys(want)) {
        if (field === "t" || field === "h" || field === "b") {
          if (JSON.stringify(Core.tokenize(doc[field])) !==
              JSON.stringify(Core.tokenize(want[field]))) {
            fail(`--check: ${area} ${doc.i}: the packed road's ${field} token stream differs from the plain index; run: npm run search:packed`);
          }
        } else if (typeof want[field] === "object") {
          if (JSON.stringify(doc[field]) !== JSON.stringify(want[field])) {
            fail(`--check: ${area} ${doc.i}: data field ${field} differs from the plain index`);
          }
        } else if (String(doc[field]) !== String(want[field])) {
          fail(`--check: ${area} ${doc.i}: data field ${field} differs from the plain index`);
        }
      }
    });
    total += docs.length;
    console.log(`build-search-index-packed: ${area}: ${docs.length} documents decoded through the site's road and matched to the plain index field by field`);
  }
  console.log(`build-search-index-packed: --check passed on the internal proof: ${total} documents across ${AREAS.length} shards, decoded under the manifest's composed registry (${manifest.composedCount} pairs) and matched to the plain index (the bench does not stand at ${OFFICE_DIR}, so no fresh strike was compared)`);
}

async function main() {
  const check = process.argv.slice(2).includes("--check");
  if (!benchStands()) {
    if (check) {
      verifyStandingAlone();
      return;
    }
    fail(`the tiny-mark bench does not stand (office at ${OFFICE_DIR}); set TINYMARK_OFFICE_DIR`);
  }
  if (check) {
    const dir = join(tmpdir(), `search-packed-check-${process.pid}`);
    mkdirSync(dir, { recursive: true });
    strike(dir);
    for (const name of outputNames()) {
      const standing = join(OUT_DIR, name);
      if (!existsSync(standing)) fail(`--check: no standing ${name} at ${standing}`);
      if (!readFileSync(join(dir, name)).equals(readFileSync(standing))) {
        fail(`${standing} is stale against the office codec; run: npm run search:packed`);
      }
    }
    console.log("build-search-index-packed: --check passed (all packed shards stand struck from the plain index by the office codec)");
    return;
  }
  const info = strike(OUT_DIR);
  const parts = AREAS.map(area => `${area} ${info.shards[area].bytes} B (${info.shards[area].count} documents, ${info.shards[area].earn} earning tiny form)`);
  console.log(`build-search-index-packed: struck ${OUT_DIR}: ${parts.join("; ")}, dictionary stamp ${info.stamp}`);
}

main();
