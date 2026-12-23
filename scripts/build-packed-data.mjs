#!/usr/bin/env node
/*
 * build-packed-data.mjs: strikes the packed form of the site's
 * large generated data files from their plain JSON, which stays
 * canonical and untouched: this generator only reads it.
 *
 * For each surface in SURFACES, the plain file
 * (docs/assets/data/<name>.json) is struck into
 * docs/assets/data-packed/<name>.tmk plus one packed manifest
 * naming the dictionary stamp, the counts, and the hashes. The
 * client (docs/assets/js/packed-data.js) tries the packed road
 * first and falls back to the plain file on any refusal, so the
 * packed form is an additional artefact, never a replacement.
 *
 * The shape, per file: a root record carrying the file's
 * skeleton (everything but its item list) in a data block,
 * byte-exact; then one record pair per item: the item's long
 * prose fields riding tiny-mark streams, the rest of the item
 * carried whole in a data block. The byte-exact rule decides,
 * field by field: a string rides a prose stream ONLY when it
 * already stands in the codec's canonical form, so the stream
 * returns it unchanged; anything else rides the data block
 * whole. An item whose tiny pair does not beat its plain JSON
 * rides standing, as that plain JSON, inside the same packed
 * store (the packed-search pay rule, carried over). A surface
 * whose whole packed store does not beat its plain file is not
 * struck at all; it is named in the manifest's plainOnly list
 * with its measured numbers.
 *
 * The generator proves the round trip item by item in the
 * office codec before writing anything, and then proves it
 * again through the JS decode road the visitor actually runs:
 * a prose field the JS gloss render does not return byte-exact
 * (its render differs from the Python render on a few token
 * classes) is demoted to its item's data block and counted in
 * the manifest, so byte-exactness is judged by the browser's
 * road, not the bench's. The manifest's hashes let --check
 * verify the standing assets through the JS decode road
 * (docs/assets/js/tinymark.js + the reconstruction in
 * docs/assets/js/packed-data.js) on any machine.
 *
 * The bench stands outside this repo:
 *   TINYMARK_OFFICE_DIR (default ~/workspace/spark-shorthand)
 *
 * Usage:
 *   node scripts/build-packed-data.mjs [--check]
 * --check re-strikes where the bench stands and exits 1 on
 * drift; where it does not, --check verifies the standing
 * assets' own consistency through the JS decode road and says
 * so (the build-search-index-packed.mjs shape).
 */
import { spawnSync } from "node:child_process";
import crypto from "node:crypto";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const OFFICE_DIR = process.env.TINYMARK_OFFICE_DIR
  ? resolve(process.env.TINYMARK_OFFICE_DIR)
  : join(homedir(), "workspace/spark-shorthand");
const OUT_DIR = join(ROOT, "docs/assets/data-packed");
const DATA_DIR = join(ROOT, "docs/assets/data");

const require = createRequire(import.meta.url);
const sha = bytes => crypto.createHash("sha256").update(bytes).digest("hex");

function fail(message) {
  console.error(`build-packed-data: ${message}`);
  process.exit(1);
}

function benchStands() {
  return existsSync(join(OFFICE_DIR, "tinymark_pack.py")) &&
    existsSync(join(OFFICE_DIR, "tinymarks.py")) &&
    existsSync(join(OFFICE_DIR, "tinymark_dict.json"));
}

/* The Python driver: the office codec's own roads, nothing
 * re-derived. It builds each surface's tiny store from the
 * plain file, proves the round trip item by item, packs it
 * with the standing pack_store, and writes the packed files
 * and the manifest data it is handed an output path for. */
const DRIVER = String.raw`
import hashlib, json, os, sys
office, root, outdir = sys.argv[1:4]
only = set(x for x in (sys.argv[4].split(",") if len(sys.argv) > 4 else []) if x)
bans = {}
if len(sys.argv) > 5 and sys.argv[5] and os.path.exists(sys.argv[5]):
    bans = {k: set(v) for k, v in
            json.load(open(sys.argv[5], encoding="utf-8")).items()}
sys.path.insert(0, office)
import tinymarks, tinymark_pack
from tinymarks import TinyDict, TinyMarks, canonical, B

BT = chr(96)  # a backtick, spelled so this driver rides a JS template
td = TinyDict()
tm = TinyMarks(td)
PROSE_MIN = 48
PROSE_CAP = 4

SURFACES = [
    {"name": "school-live", "root": True},
    {"name": "one-word-words", "list": "entries"},
    {"name": "codex-updates", "list": None},
    {"name": "spark-goods", "list": "items"},
    {"name": "documentation-hub", "list": "entries"},
    {"name": "link-graph", "dict": "pages"},
    {"name": "farm-garden-teaching", "list": "guides"},
    {"name": "farm-western-wa", "list": "locations"},
    {"name": "codex-story", "list": "chapters"},
]

def sha(b):
    return hashlib.sha256(b).hexdigest()

def data_block(rid, payload):
    lit = payload.replace(BT, BT + BT)
    return ("TM: " + tinymarks.VERSION + " \u00b7 dict: " + td.stamp +
            "\n@" + rid + " ~S\nT \nS \nD '" + lit + BT)

def prose_block(rid, value):
    # the label must be one the dictionary carries (RECORD, code
    # ~S): an unknown label encodes as an empty code and the
    # record head refuses whole at decode
    return tm.encode_item({"id": rid, "label": "RECORD", "title": "",
                           "source": "", "body": value})

def prose_candidates(item):
    found = []
    def walk(node, path):
        if isinstance(node, dict):
            for k, v in node.items():
                if "." in k:
                    continue
                walk(v, path + [k])
        elif isinstance(node, str):
            if len(node) >= PROSE_MIN and canonical(node) == node:
                found.append((".".join(path), node))
    walk(item, [])
    found.sort(key=lambda kv: -len(kv[1]))
    return found[:PROSE_CAP]

def set_leaf(item, path, value):
    parts = path.split(".")
    node = item
    for p in parts[:-1]:
        node = node[p]
    node[parts[-1]] = value

def get_leaf(item, path):
    node = item
    for p in path.split("."):
        node = node[p]
    return node

def split_item(item, rid, banned):
    plain = json.dumps(item, ensure_ascii=False, separators=(",", ":"))
    if not isinstance(item, dict):
        return None, plain
    cands = [(p, v) for p, v in prose_candidates(item)
             if rid + "~" + p not in banned]
    if not cands:
        return None, plain
    import copy
    rest = copy.deepcopy(item)
    for path, _v in cands:
        set_leaf(rest, path, None)
    rest["__p__"] = [p for p, _v in cands]
    blocks = [prose_block(rid + "~" + p, v) for p, v in cands]
    blocks.append(data_block(rid, json.dumps(rest, ensure_ascii=False,
                                             separators=(",", ":"))))
    return blocks, plain

def round_trip(blocks, item):
    # decode the pair back and compare deep-equal with the item
    rest = None
    prose = {}
    for b in blocks:
        rec = tm.decode_record(b)
        if rec.get("data_body"):
            rest = json.loads(rec["body"])
        else:
            prose[rec["id"].split("~", 1)[1]] = rec["body"]
    if rest is None:
        raise ValueError("no data record in pair")
    for path in rest.get("__p__", []):
        if prose.get(path) is None:
            raise ValueError("prose field lost: " + path)
        set_leaf(rest, path, prose[path])
    rest.pop("__p__", None)
    if rest != item:
        raise ValueError("round trip mismatch")

os.makedirs(outdir, exist_ok=True)
manifest_path = os.path.join(outdir, ".manifest-data.json")
if only and os.path.exists(manifest_path):
    manifest = json.load(open(manifest_path, encoding="utf-8"))
else:
    manifest = {
        "schemaVersion": 1,
        "format": "site-data-tmpk-1",
        "generator": "scripts/build-packed-data.mjs",
        "stamp": td.stamp,
        "note": ("Packed form of the site's large data files in "
                 "docs/assets/data/, which stay canonical. Each packed "
                 "store verifies by its dictionary stamp and refuses "
                 "whole on mismatch; the client then falls back to the "
                 "plain file."),
        "surfaces": {},
        "plainOnly": [],
    }
for surf in SURFACES:
    name = surf["name"]
    if only and name not in only:
        continue
    plain_path = os.path.join(root, "docs", "assets", "data", name + ".json")
    plain_bytes = open(plain_path, "rb").read()
    doc = json.loads(plain_bytes)
    if surf.get("dict"):
        key = surf["dict"]
        items = []
        for k, v in doc[key].items():
            if isinstance(v, dict):
                it = dict(v); it["__key__"] = k
            else:
                it = {"__v__": v, "__key__": k}
            items.append(it)
        skeleton = dict(doc); skeleton[key] = {}
        skeleton["__list__"] = key; skeleton["__dict__"] = True
    elif surf.get("root"):
        items = [doc]
        skeleton = {"__root_record__": True}
    elif surf.get("list"):
        key = surf["list"]
        items = doc[key]
        skeleton = dict(doc); skeleton[key] = []
        skeleton["__list__"] = key
    else:
        items = doc
        skeleton = {"__root_list__": True}
    blocks = [data_block(name + "~root",
                         json.dumps(skeleton, ensure_ascii=False,
                                    separators=(",", ":")))]
    earn = 0
    banned = bans.get(name, set())
    for i, item in enumerate(items):
        rid = name + "-" + str(i)
        pair, plain = split_item(item, rid, banned)
        if pair is not None:
            try:
                round_trip(pair, item)
                cost = sum(B(x) for x in pair) + 2 * len(pair)
                if cost < B(plain):
                    blocks.extend(pair)
                    earn += 1
                    continue
            except Exception:
                pass
        blocks.append(plain)
    store = tinymark_pack.join_store(blocks)
    tmp_path = os.path.join(outdir, "." + name + "-tm.tmp.txt")
    with open(tmp_path, "w", encoding="utf-8") as f:
        f.write(store)
    try:
        packed, info = tinymark_pack.pack_store(td, tmp_path)
    finally:
        os.unlink(tmp_path)
    entry = {"plain": len(plain_bytes), "items": len(items), "earn": earn,
             "plainSha256": sha(plain_bytes)}
    if banned:
        entry["jsDemoted"] = len(banned)
    manifest["plainOnly"] = [p for p in manifest["plainOnly"]
                             if p["name"] != name]
    if len(packed) < len(plain_bytes):
        out_path = os.path.join(outdir, name + ".tmk")
        with open(out_path, "wb") as f:
            f.write(packed)
        entry["packed"] = len(packed)
        entry["packedSha256"] = sha(packed)
        manifest["surfaces"][name] = entry
    else:
        manifest["surfaces"].pop(name, None)
        entry["packed"] = len(packed)
        manifest["plainOnly"].append(
            {"name": name,
             "reason": ("packed store %d B does not beat plain %d B; "
                        "the surface rides plain" %
                        (len(packed), len(plain_bytes))),
             **entry})
    print(name + ": plain " + str(len(plain_bytes)) + " -> packed " +
          str(len(packed)) + " (items " + str(len(items)) +
          ", prose-earned " + str(earn) + ")", flush=True)
with open(os.path.join(outdir, ".manifest-data.json"), "w", encoding="utf-8") as f:
    json.dump(manifest, f, indent=1)
print("driver done", flush=True)
`;

function strikeInto(outTmp, only, bans) {
  /* The strike's scratch stands on the workspace disk, not
   * /tmp: the bench's /tmp is a small shared tmpfs that the
   * season's parallel strikes fill to the brim (a strike died
   * on ENOSPC there on Dec 18); this tree's own disk has room. */
  const tmp = join(ROOT, ".packed-strike");
  mkdirSync(tmp, { recursive: true });
  const driverPath = join(tmp, "driver.py");
  writeFileSync(driverPath, DRIVER);
  mkdirSync(outTmp, { recursive: true });
  let bansPath = "";
  if (bans && Object.keys(bans).length) {
    bansPath = join(tmp, "bans.json");
    writeFileSync(bansPath, JSON.stringify(bans));
  }
  const run = spawnSync("python3",
    [driverPath, OFFICE_DIR, ROOT, outTmp, only || "", bansPath],
    { stdio: "inherit", timeout: 3600_000 });
  if (run.status !== 0) fail("the office driver refused the strike");
  return outTmp;
}

function readManifest(dir) {
  return JSON.parse(readFileSync(join(dir, ".manifest-data.json"), "utf8"));
}

/* -------------------------------------------- the JS gate
 * The Python round trip proves the codec returns a prose field
 * exactly; the visitor's road is the JS one, and its gloss
 * render differs from the Python render on a few token classes
 * (a plural variant, for one: "episodes" came back
 * "episode- say"). Byte-exactness is judged by what the
 * browser returns, so each struck surface is reconstructed
 * through the JS road and compared field by field; a prose
 * field the JS road does not return exact is DEMOTED — it
 * rides its item's data block whole on the next strike — and
 * the manifest counts the demotions. A difference anywhere
 * else (a data block is byte-exact by construction) is a hard
 * failure, not a demotion. */
function diffPaths(a, b, path, out) {
  if (JSON.stringify(a) === JSON.stringify(b)) return;
  if (a && b && typeof a === "object" && typeof b === "object" &&
      !Array.isArray(a) && !Array.isArray(b)) {
    const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
    for (const k of keys) diffPaths(a[k], b[k], path ? `${path}.${k}` : k, out);
    return;
  }
  out.push(path);
}

function itemsOf(doc, count) {
  if (Array.isArray(doc)) return doc;
  for (const k of Object.keys(doc)) {
    if (Array.isArray(doc[k]) && doc[k].length === count) return doc[k];
  }
  return null;
}

function jsGate(dir, manifest) {
  const TinyMark = require(join(ROOT, "docs/assets/js/tinymark.js"));
  const PackedData = require(join(ROOT, "docs/assets/js/packed-data.js"));
  const bans = {};
  const hard = [];
  for (const [name, entry] of Object.entries(manifest.surfaces)) {
    if (!entry.earn) continue;
    const packed = readFileSync(join(dir, `${name}.tmk`));
    const plainValue = JSON.parse(readFileSync(join(DATA_DIR, `${name}.json`), "utf8"));
    const store = TinyMark.decodeStore(packed);
    const value = PackedData.reconstruct(store.items, name);
    const prosePaths = {};
    for (const it of store.items) {
      if (it.form === "standing" || !it.id) continue;
      const m = new RegExp(`^${name.replace(/-/g, "\\-")}-(\\d+)~(.+)$`).exec(it.id);
      if (m) (prosePaths[m[1]] = prosePaths[m[1]] || []).push(m[2]);
    }
    const plainItems = itemsOf(plainValue, entry.items);
    const reconItems = itemsOf(value, entry.items);
    if (!plainItems || !reconItems) {
      hard.push(`${name}: prose earned on a surface whose item list the gate cannot find`);
      continue;
    }
    for (let i = 0; i < plainItems.length; i++) {
      if (JSON.stringify(plainItems[i]) === JSON.stringify(reconItems[i])) continue;
      const diffs = [];
      diffPaths(plainItems[i], reconItems[i], "", diffs);
      for (const p of diffs) {
        if ((prosePaths[i] || []).includes(p)) {
          (bans[name] = bans[name] || []).push(`${name}-${i}~${p}`);
        } else {
          hard.push(`${name} item ${i}: non-prose difference at ${p}`);
        }
      }
    }
  }
  return { bans, hard };
}

function strikeWithGate() {
  const outTmp = join(ROOT, ".packed-strike", "out");
  /* PACKED_DATA_GATE_ONLY=1 resumes at the gate on the last
   * strike's output (a gate fix should not cost a full
   * re-strike of surfaces that earned nothing). */
  if (!(process.env.PACKED_DATA_GATE_ONLY && existsSync(join(outTmp, ".manifest-data.json")))) {
    strikeInto(outTmp, "", null);
  }
  let manifest = readManifest(outTmp);
  const cumulative = {};
  for (let round = 0; round < 6; round++) {
    const gate = jsGate(outTmp, manifest);
    if (gate.hard.length) fail(`JS gate hard failures: ${gate.hard.join("; ")}`);
    const failing = Object.keys(gate.bans);
    if (!failing.length) return { outTmp, manifest };
    for (const name of failing) {
      cumulative[name] = [...new Set([...(cumulative[name] || []), ...gate.bans[name]])];
      console.log(`build-packed-data: JS gate demotes ${gate.bans[name].length} ` +
        `prose field(s) on ${name}: ${gate.bans[name].join(", ")}`);
    }
    if (round === 5) fail("the JS gate did not converge");
    strikeInto(outTmp, failing.join(","), cumulative);
    manifest = readManifest(outTmp);
  }
  return { outTmp, manifest };
}

function verifyViaJs(dir) {
  /* Bench-independent verification: every standing packed
   * store unpacks through the JS decode road, reconstructs,
   * and deep-equals its plain file. */
  const TinyMark = require(join(ROOT, "docs/assets/js/tinymark.js"));
  const PackedData = require(join(ROOT, "docs/assets/js/packed-data.js"));
  const manifestPath = join(dir, "manifest.json");
  if (!existsSync(manifestPath)) fail("no packed manifest stands");
  const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
  let checked = 0;
  for (const [name, entry] of Object.entries(manifest.surfaces)) {
    const packedPath = join(dir, `${name}.tmk`);
    const packed = readFileSync(packedPath);
    if (sha(packed) !== entry.packedSha256) fail(`${name}: packed hash drift`);
    const plain = readFileSync(join(DATA_DIR, `${name}.json`));
    if (sha(plain) !== entry.plainSha256) fail(`${name}: plain file moved under the strike`);
    const store = TinyMark.decodeStore(packed);
    if (store.stamp !== manifest.stamp) fail(`${name}: stamp mismatch`);
    const value = PackedData.reconstruct(store.items, name);
    const plainValue = JSON.parse(plain.toString("utf8"));
    if (JSON.stringify(value) !== JSON.stringify(plainValue)) {
      fail(`${name}: reconstruction does not equal the plain file`);
    }
    checked += 1;
    console.log(`build-packed-data: ${name}: JS road verifies, ` +
      `${entry.plain} -> ${entry.packed} B, reconstruction exact`);
  }
  console.log(`build-packed-data: ${checked} packed surfaces verified through the JS decode road`);
}

const check = process.argv.includes("--check");
if (check && !benchStands()) {
  console.log("build-packed-data: the bench does not stand here; " +
    "verifying the standing assets' own consistency through the JS decode road");
  verifyViaJs(OUT_DIR);
  process.exit(0);
}
if (!benchStands()) fail(`the tiny-mark bench does not stand at ${OFFICE_DIR}`);

const { outTmp: struck, manifest } = strikeWithGate();
if (check) {
  const standingPath = join(OUT_DIR, "manifest.json");
  if (!existsSync(standingPath)) fail("no packed manifest stands to check against");
  const standing = JSON.parse(readFileSync(standingPath, "utf8"));
  const drift = [];
  for (const [name, entry] of Object.entries(manifest.surfaces)) {
    const s = standing.surfaces[name];
    if (!s || s.packedSha256 !== entry.packedSha256) drift.push(name);
  }
  for (const name of Object.keys(standing.surfaces)) {
    if (!manifest.surfaces[name]) drift.push(`${name} (no longer struck)`);
  }
  if (drift.length) fail(`packed drift on: ${drift.join(", ")}`);
  console.log("build-packed-data: standing packed assets match a fresh strike");
  rmSync(join(ROOT, ".packed-strike"), { recursive: true, force: true });
  process.exit(0);
}

mkdirSync(OUT_DIR, { recursive: true });
for (const name of Object.keys(manifest.surfaces)) {
  writeFileSync(join(OUT_DIR, `${name}.tmk`), readFileSync(join(struck, `${name}.tmk`)));
}
writeFileSync(join(OUT_DIR, "manifest.json"), JSON.stringify(manifest, null, 1) + "\n");
rmSync(join(ROOT, ".packed-strike"), { recursive: true, force: true });
console.log(`build-packed-data: struck ${Object.keys(manifest.surfaces).length} surfaces, ` +
  `${manifest.plainOnly.length} named plain-only`);
verifyViaJs(OUT_DIR);
