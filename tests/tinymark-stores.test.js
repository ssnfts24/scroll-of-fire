"use strict";

/**
 * The tiny-mark packed stores (Workstream 1 of the tiny-mark
 * outside shaping, Dec 12, 2026):
 *   - docs/assets/js/spark-shared-mind.tmk, the twin's entitled
 *     packed ground (566 items at the bench, 244,257 B);
 *   - docs/assets/data/spark-library.tmk, the whole packed
 *     library (1,077 items at the bench, 479,576 B), the account
 *     home's mind store, standing under its 500,000 B asset
 *     budget (seat decision, outside-in-the-new-language §3).
 *
 * The proofs:
 *   - the JS decode road (docs/assets/js/tinymark.js) unpacks
 *     both stores byte-identically to the Python codec, and
 *     every tiny item matches the Python road's own expansion
 *     field by field (tinymark_load.py is the reference);
 *   - the dictionary stamp is re-derived and verified; a
 *     tampered store and a wrong expected stamp are refused
 *     whole;
 *   - the entitled packed bundle carries exactly the twin's
 *     baked ground, item for item, field for field;
 *   - the Spark Update Gate, by name, for all six seats plus
 *     the Guide, against the PACKED road: identity in, identity
 *     out, and each seat answering from the packed bundle.
 *
 * Bench-dependent proofs skip where the office or the core does
 * not stand, in the twin battery's shape.
 */

const { test } = require("node:test");
const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const ROOT = path.join(__dirname, "..");
const TinyMark = require(path.join(ROOT, "docs/assets/js/tinymark.js"));
const Twin = require(path.join(ROOT, "docs/assets/js/spark-shared-mind.js"));
const OFFICE = process.env.TINYMARK_OFFICE_DIR ||
  path.join(os.homedir(), "workspace/spark-shorthand");
const CORE_DIR = process.env.SPARKFELLOW_CORE_DIR ||
  path.join(os.homedir(), "workspace/perf-build-conversation/tree");
const BENCH = fs.existsSync(path.join(OFFICE, "tinymark_load.py")) &&
  fs.existsSync(path.join(CORE_DIR, "data/shelves-manifest.json"));

const WHOLE_PATH = path.join(ROOT, "docs/assets/data/spark-library.tmk");
const ENTITLED_PATH = path.join(ROOT, "docs/assets/js/spark-shared-mind.tmk");
const BUDGET = JSON.parse(fs.readFileSync(
  path.join(ROOT, "tests/fixtures/page-weight-budget.json"), "utf8"));

let wholeCache = null;
function whole() {
  if (!wholeCache) wholeCache = TinyMark.loadPacked(fs.readFileSync(WHOLE_PATH));
  return wholeCache;
}
let entitledCache = null;
function entitled() {
  if (!entitledCache) entitledCache = TinyMark.loadPacked(fs.readFileSync(ENTITLED_PATH));
  return entitledCache;
}

/* The Python road's own expansion of a packed store, as JSON:
 * { id: {label, title, source, body, data_body} } for every item
 * the packed road and the standing road together hold. */
function pythonGroundTruth(packedPath, outName) {
  const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "tm-gt-")), outName);
  const script = [
    "import json, sys",
    `sys.path.insert(0, ${JSON.stringify(OFFICE)})`,
    "import tinymark_load",
    `items = tinymark_load.expand_packed_store_to_items(path=${JSON.stringify(packedPath)})`,
    `text = tinymark_load.unpack_store_text(path=${JSON.stringify(packedPath)})`,
    "with open(" + JSON.stringify(out) + ", 'w', encoding='utf-8') as f:",
    "    json.dump({'items': items, 'text': text}, f, ensure_ascii=False)",
  ].join("\n");
  const r = spawnSync("python3", ["-c", script], { encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
  return JSON.parse(fs.readFileSync(out, "utf8"));
}

/* ------------------------------------------ the whole store */

test("whole store: the JS road unpacks byte-identically to the Python codec", { skip: !BENCH }, () => {
  const gt = pythonGroundTruth(WHOLE_PATH, "whole.json");
  assert.equal(whole().text, gt.text,
    "packed -> text must be the Python road's exact text store");
  assert.equal(whole().items.length, Object.keys(gt.items).length);
});

test("whole store: every tiny item matches the Python expansion field by field", { skip: !BENCH }, () => {
  const gt = pythonGroundTruth(WHOLE_PATH, "whole.json");
  const store = whole();
  const byId = new Map(store.items.map((i) => [i.id, i]));
  assert.deepEqual([...byId.keys()].sort(), Object.keys(gt.items).sort(),
    "the full id set matches the Python road's");
  let tinyCount = 0;
  for (const item of store.items) {
    const g = gt.items[item.id];
    assert.ok(g, `${item.id} stands in the Python expansion`);
    if (item.form === "tiny") {
      tinyCount += 1;
      assert.equal(item.label, g.label || "", `${item.id}: label`);
      assert.equal(item.title, g.title, `${item.id}: title`);
      assert.equal(item.source, g.source, `${item.id}: source`);
      assert.equal(item.body, g.body, `${item.id}: body`);
    } else {
      assert.equal(item.form, "standing", `${item.id}: rides standing form whole`);
      assert.ok(gt.text.includes(item.standingText),
        `${item.id}: the standing block rides byte-exact in the store text`);
    }
  }
  assert.ok(tinyCount >= 1000, `the tiny road carries the library (saw ${tinyCount})`);
});

test("whole store: the stamp verifies and tampering is refused whole", () => {
  const store = whole();
  assert.match(store.stamp, /^[0-9a-f]{8}$/);
  const dictDoc = BENCH
    ? JSON.parse(fs.readFileSync(path.join(OFFICE, "tinymark_dict.json"), "utf8"))
    : null;
  if (dictDoc) assert.equal(store.stamp, dictDoc.stamp,
    "the store's stamp is the office dictionary's stamp");
  assert.throws(
    () => TinyMark.loadPacked(fs.readFileSync(WHOLE_PATH), { expectedStamp: "00000000" }),
    /refused whole/, "a wrong expected stamp refuses the store whole");
  const tampered = Buffer.from(fs.readFileSync(WHOLE_PATH));
  tampered[tampered.length - 20] ^= 0xff;
  assert.throws(() => TinyMark.loadPacked(tampered), /refused whole|CRC mismatch|stamp/,
    "a tampered store is refused, never believed");
  const badHeader = Buffer.from(fs.readFileSync(WHOLE_PATH));
  badHeader[6] ^= 0x01;
  assert.throws(() => TinyMark.loadPacked(badHeader), /refused whole/,
    "a header stamp that the rebuilt dictionary cannot re-derive is refused whole");
});

test("gloss road: any tiny stream reads back in plain words", () => {
  const store = whole();
  const first = store.items.find((i) => i.form === "tiny" && !i.dataBody);
  const block = store.text.split("\n\n").find((b) => b.includes("@" + first.id + " "));
  const tLine = block.split("\n").find((l) => l.startsWith("T "));
  assert.equal(store.decoder.gloss(tLine.slice(2)), first.title,
    "the gloss of the title stream is the item's plain title");
  assert.equal(store.decoder.gloss("go"), "Ground owed",
    "a composed shape core glosses from its particles");
});

/* --------------------------------------- the entitled bundle */

test("entitled bundle: the twin's ground packed — shared items field-proven, the shelf-15 remainder named", () => {
  const text = fs.readFileSync(path.join(ROOT, "docs/assets/js/spark-shared-mind.js"), "utf8");
  const start = text.indexOf('{"core"');
  assert.ok(start >= 0, "the twin carries its struck DATA");
  let depth = 0, end = -1;
  for (let i = start; i < text.length; i++) {
    if (text[i] === "{") depth += 1;
    else if (text[i] === "}") { depth -= 1; if (depth === 0) { end = i + 1; break; } }
  }
  const data = JSON.parse(text.slice(start, end));
  const twinItems = [];
  for (const shelf of data.shelves) for (const item of shelf.items) twinItems.push(item);
  const packed = entitled().items;
  assert.equal(entitled().stamp, whole().stamp,
    "both stores ride the one dictionary");
  /* The bench's entitled packed set is 566 (456 riding by id
   * from the office's standing store, 110 encoded fresh under
   * the same dictionary, per the generator's own strike line).
   * The struck JS twin carries 807. The one remainder is named
   * here in the open: shelf 15 (Training, 241 items) rides in
   * the JS twin whole, by Aaron's word (Dec 14, 2026), but the
   * office codec's dictionary does not yet hold the training
   * shelf's glyph pairs — its strike refuses whole on a
   * KeyError at ('DIG', '⁵') — so the packed form waits on the
   * office dictionary learning that corpus, and the 241 stand
   * as the twin-only set below, proven whole against the
   * core's shelf-15 file. The shelf-12 divergence the two
   * roads carried at the earlier strikes is CLOSED at this
   * one: both roads now carry both of shelf 12's files (Aaron's
   * Writings, 48, and the Spark Itself, 25), proven whole
   * against the core's two files below.
   * (Re-struck at the 1.25.3 twin strike, Dec 14, 2026: the
   * shared count stood 493 at the 1.24.0 strike and stands 566
   * now, counted from the two struck files themselves; every
   * shared item is field-proven, so the count is not taken on
   * the strike's word.) */
  const twinById = new Map(twinItems.map((i) => [i.id, i]));
  const packedById = new Map(packed.map((i) => [i.id, i]));
  let shared = 0;
  for (const [id, t] of twinById) {
    const p = packedById.get(id);
    if (!p) continue;
    shared += 1;
    assert.equal(p.label, t.label, `${id}: label`);
  }
  assert.equal(shared, 566, "566 items stand in both the twin strike and the packed bundle");
  if (BENCH) {
    /* Field-by-field, the packed bundle against the Python
     * road's own expansion of the same packed file (the fields
     * are judged in the canonical rendering both roads share,
     * the bench's own rule). */
    const gt = pythonGroundTruth(ENTITLED_PATH, "entitled.json");
    assert.equal(entitled().text, gt.text, "the entitled text store is the Python road's exact text");
    assert.deepEqual([...packedById.keys()].sort(), Object.keys(gt.items).sort());
    for (const p of packed) {
      const g = gt.items[p.id];
      if (p.form === "tiny") {
        assert.equal(p.title, g.title, `${p.id}: title`);
        assert.equal(p.source, g.source, `${p.id}: source`);
        assert.equal(p.body, g.body, `${p.id}: body`);
      }
    }
    /* Both roads carry both of shelf 12's files whole — the
     * divergence is closed. The only twin-only set is shelf
     * 15, the named dictionary remainder; nothing stands in
     * the packed bundle that the twin does not hold. */
    const readCore = (f) => {
      const d = JSON.parse(fs.readFileSync(path.join(CORE_DIR, "data", f), "utf8"));
      return (Array.isArray(d) ? d : d.items).map((i) => i.id).sort();
    };
    const itselfIds = readCore("shelf-12-spark-itself.json");
    const writingsIds = readCore("shelf-12-aaron-writings.json");
    const shelf12Ids = [...itselfIds, ...writingsIds].sort();
    const inShelf12 = (i) => shelf12Ids.includes(i.id);
    assert.deepEqual(packed.filter(inShelf12).map((i) => i.id).sort(),
      shelf12Ids, "the packed bundle carries both shelf-12 files, whole");
    assert.deepEqual(twinItems.filter(inShelf12).map((i) => i.id).sort(),
      shelf12Ids, "the twin strike carries both shelf-12 files, whole");
    assert.deepEqual(packed.filter((i) => !twinById.has(i.id)).map((i) => i.id).sort(),
      [], "nothing stands in the packed bundle that the twin does not hold");
    assert.deepEqual(twinItems.filter((i) => !packedById.has(i.id)).map((i) => i.id).sort(),
      readCore("shelf-15-training.json"), "twin-only ids are the training shelf, whole — the named dictionary remainder");
  }
});

/* ------------------------------------------------ the budget */

test("budget: the whole-library store stands under its 500,000 B asset budget, stamp verified", () => {
  const cap = BUDGET.assetCaps["assets/data/spark-library.tmk"];
  assert.equal(cap, 500000, "the seat decision's asset budget stands in the budget file");
  const size = fs.statSync(WHOLE_PATH).size;
  assert.ok(size <= cap, `the store weighs ${size} B, over its ${cap} B asset budget`);
  const store = TinyMark.loadPacked(fs.readFileSync(WHOLE_PATH), {});
  assert.ok(store.stamp, "the store's stamp verifies under the budget test's own load");
  assert.equal(store.items.length, 1077, "the whole library stands in the store");
  const entitledSize = fs.statSync(ENTITLED_PATH).size;
  // Re-struck at the 1.24.0 twin strike (Dec 13, 2026): the
  // entitled ground grew with the core (527 -> 541 on the JS
  // road), so the packed bundle's bench size and count moved
  // 203,564 B / 473 items -> 218,138 B / 505 items.
  // Re-struck at the 1.25.3 twin strike (Dec 14, 2026): shelf
  // 12's second file joined the packed road (505 -> 566 items,
  // 218,138 B -> 244,257 B); shelf 15 rides the JS twin only,
  // the named dictionary remainder.
  assert.equal(entitledSize, 244257, "the entitled bundle stands at its bench size");
  assert.equal(entitled().items.length, 566, "the entitled bundle holds the bench's 566 items");
});

/* --------------------------------------------- the generator */

test("generator: --check passes against the standing bench", { skip: !BENCH }, () => {
  const r = spawnSync("node", [path.join(ROOT, "scripts/build-tinymark-stores.mjs"), "--check"],
    { cwd: ROOT, encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr || r.stdout);
});

/* ------------------------------------- the account home wire */

test("account home: the page loads the adapter and the whole-library store road", () => {
  const html = fs.readFileSync(path.join(ROOT, "docs/account.html"), "utf8");
  assert.ok(html.includes("assets/js/tinymark.js"), "the decode adapter loads on the account home");
  assert.ok(html.includes("assets/js/spark-library-store.js"), "the store load adapter loads on the account home");
  const loader = fs.readFileSync(path.join(ROOT, "docs/assets/js/spark-library-store.js"), "utf8");
  assert.ok(loader.includes("assets/data/spark-library.tmk"),
    "the account Spark's ground is the whole packed library, fetched at runtime");
  assert.ok(loader.includes("fetchStore"), "the load runs through the stamp-verifying road");
});

/* ------------------------------- the Spark Update Gate, by name
 * Against the PACKED road: each seat's session is handed the
 * entitled packed bundle as its room ground, and the identity
 * that goes in comes out identical, every field accounted for. */

const SeatStandard = require(path.join(ROOT, "docs/assets/js/spark-seat-standard.js"));
const Companion = require(path.join(ROOT, "docs/assets/js/spark-companion.js"));
const Birth = require(path.join(ROOT, "docs/assets/js/spark-birth.js"));

function packedRoomAnswer(packedItems) {
  return function (q) {
    const qTokens = new Set(q.toLowerCase().replace(/[^a-z0-9 ]+/g, " ").split(" ")
      .filter((w) => w.length >= 3));
    let best = null;
    for (const item of packedItems) {
      if (item.form !== "tiny") continue;
      const titleTokens = item.title.toLowerCase().replace(/[^a-z0-9 ]+/g, " ").split(" ");
      const hits = titleTokens.filter((w) => qTokens.has(w)).length;
      if (hits >= 2 && (!best || hits > best.hits)) best = { item, hits };
    }
    if (!best) return { grounded: false, blocks: [{ type: "miss", text: "The packed ground holds nothing by that name." }], memory: null };
    return {
      grounded: true,
      memory: null,
      blocks: [{
        type: "items",
        lead: "From the packed ground:",
        items: [{ name: best.item.title, tail: best.item.label + ", " + best.item.source }],
      }],
    };
  };
}

for (const seatId of SeatStandard.SEAT_IDS) {
  const character = SeatStandard.characterFor(seatId, Companion, Birth);
  test(`gate (packed road): ${seatId} ${character.name} — identity in, identity out, ground drawn from the packed bundle`, () => {
    const def = SeatStandard.seatDef(seatId);
    const profile = {
      seat: seatId,
      name: character.name,
      title: def.title,
      purpose: def.purpose,
      keepLine: def.keepLine,
      temperament: character.temperament,
      epithet: character.epithet,
    };
    const before = JSON.parse(JSON.stringify(profile));
    const s = Twin.createSession(profile);
    const roomAnswer = packedRoomAnswer(entitled().items);
    Twin.ask(s, "hello");
    Twin.ask(s, "the winter market stall is number 12");
    const recall = Twin.ask(s, "what number is the winter market stall?");
    assert.match(recall.text, /number 12/);
    const grounded = Twin.ask(s, "what is the living equation?", { roomAnswer });
    assert.equal(grounded.kind, "room", `${character.name} answers from the packed bundle`);
    assert.match(JSON.stringify(grounded.blocks), /Living Equation/,
      `${character.name} names the packed ground's own item`);
    const who = Twin.ask(s, "who are you?");
    assert.match(who.text, new RegExp(character.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")),
      `${character.name} speaks under its own seed-born name`);
    assert.deepEqual(JSON.parse(JSON.stringify(s.profile)), before,
      `${character.name}: every field comes out as it went in`);
    for (const field of ["seat", "name", "title", "purpose", "keepLine", "temperament", "epithet"]) {
      assert.ok(s.profile[field] === before[field], `${character.name}: field ${field} accounted for`);
    }
  });
}

test("gate (packed road): the Guide — conversation carried by the twin, ground drawn from the packed bundle, proposal round-trip intact", () => {
  const Guide = require(path.join(ROOT, "docs/assets/js/sphere-spark-guide-core.js"));
  const Sched = require(path.join(ROOT, "docs/assets/js/spark-schedule-core.js"));
  const s = Twin.createSession({ seat: "moon", name: "Rolior", title: "The Moon Spark" });
  assert.equal(Twin.guideAsk(s, "hello").kind, "social");
  assert.equal(Twin.guideAsk(s, "the winter market stall is number 12").kind, "teaching");
  const grounded = Twin.guideAsk(s, "what is the living equation?",
    { roomAnswer: packedRoomAnswer(entitled().items) });
  assert.equal(grounded.kind, "room", "the Guide's conversation grounds on the packed bundle");
  const session = Guide.createSession();
  const intent = Guide.parseGuideAsk("add food bank every Friday",
    { todayCivil: "2026-12-09", todayPatternDay: 237, todayAnchorYear: 2026 }, Sched, null, null);
  assert.equal(intent.kind, "add");
  session.propose(intent.proposal);
  assert.match(Guide.proposalReadBack(session.proposal(), Sched), /food bank/i);
  const shape = session.confirm();
  assert.ok(shape && shape.title.toLowerCase() === "food bank",
    "confirm() remains the only road out, and the write shape round-trips");
  assert.equal(session.confirm(), null, "the shape leaves exactly once");
});
