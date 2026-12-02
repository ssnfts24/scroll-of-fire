"use strict";

/*
 * Accretion — Sphere Evolution Programme, Stage 2 (Aaron,
 * Dec 2, 2026: "Work on all of this", the fence go-ahead in
 * his own words the same day). Witnessed days glow on the
 * ring and stay lit; embers bank at the Hearth; each
 * completed year leaves a thread. Accretion is READ through
 * the projection road; the Sphere stores nothing new.
 *
 * Built to the fail-proofed design (Part I, P1-7 to P1-10)
 * as amended by the Visibility Doctrine, and these tests pin
 * its laws:
 *
 *   P1-7 — the summary is plain per-year facts computed from
 *   handed-in reads: the witnessed day set for the year the
 *   record is living, the banked balance, the faced year's
 *   thread state. The layer's source shows the picture is
 *   recomputed on change events and a throttled fingerprint
 *   poll, never per frame.
 *   Attribution — the Spark record's witness carries no year,
 *   so it belongs to the standing year. The glow never
 *   repaints onto another year's ring; a past year speaks
 *   only through its folded anchor (thread + sum).
 *   P1-8 — the bank is read from the checkpoint the ledger's
 *   own writer keeps with the mirror ({balance, lines}): the
 *   balance is trusted only when the line count matches the
 *   parsed ledger; otherwise it is counted from the start.
 *   The stage's own writer tests prove the checkpoint is
 *   written at banking time by the ledger's three doors.
 *   P1-9 — the empty bank's plain words; the open year
 *   carries a thread in progress, named as still growing;
 *   only a folded year carries the full thread; no thread is
 *   drawn early.
 *   P1-10 — a damaged ledger shows only what could be read,
 *   in the settled words, with no number for the unread
 *   part; a damaged seal shows no number at all. The
 *   standing line stands wherever a balance shows. The four
 *   askings are answered from the same summary.
 *
 * THE SPARK UPDATE GATE, for this stage: banking acts are
 * exercised through the record's own writer and the Whole
 * Record comes out byte-identical on a parse/compose
 * round-trip; the checkpoint lives on the ledger's mirror
 * road, never inside the record text.
 *
 * Fixtures are Aaron's calendar: July 17, 2026 = Moon 4 ·
 * Day 8 · Pattern Day 92; September 15, 2026 = Pattern Day
 * 152 · Moon 6 · Day 12; December 2, 2026 = Pattern Day 230
 * · Moon 9 · Day 6.
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const Accretion = require(path.join(root, "docs/assets/js/sphere-accretion-core.js"));
const SparkCore = require(path.join(root, "docs/assets/js/spark-companion.js"));
const Whole = require(path.join(root, "docs/assets/js/spark-whole-record.js"));

const DAY_230 = {
  civilDate: "2026-12-02", patternYear: 2026, patternDay: 230,
  moon: 9, moonDay: 6, moonName: "Return Path",
  isDayOutOfTime: false, intercalary: false
};

function baseInput(overrides) {
  return Object.assign({
    currentYear: 2026,
    faceYear: 2026,
    witnessedDays: [],
    closedDays: [],
    openedDay: null,
    anchors: {},
    bank: { seal: "none", events: 0, rawEvents: 0, countedBalance: 0, mirror: null }
  }, overrides || {});
}

function okBank(overrides) {
  return Object.assign(
    { seal: "ok", events: 2, rawEvents: 2, countedBalance: 5, mirror: null },
    overrides || {});
}

/* ── the summary: witness, attribution, glow (P1-7) ────── */

test("the summary merges seen and closed days into one witnessed set", () => {
  const s = Accretion.summarize(baseInput({
    witnessedDays: [230, 92, 92, 0, 365, -3],
    closedDays: [152, 230]
  }));
  assert.deepEqual(s.witnessed, [92, 152, 230]);
  assert.equal(s.witnessedCount, 3);
  assert.deepEqual(s.glowDays, [92, 152, 230]);
  assert.equal(s.glowYear, 2026);
});

test("attribution: facing another year never borrows the standing year's glow", () => {
  const s = Accretion.summarize(baseInput({
    faceYear: 2025,
    witnessedDays: [92, 230]
  }));
  assert.deepEqual(s.witnessed, [92, 230], "the set itself is the standing year's fact");
  assert.deepEqual(s.glowDays, [], "no glow is repainted onto 2025's ring");
  assert.equal(s.glowYear, null);
  assert.equal(Accretion.glowLine(s), null, "the bank block claims no glow for another year");
});

test("the opened day's witness: known in the standing year, unclaimed in a past year", () => {
  const inYear = Accretion.summarize(baseInput({
    witnessedDays: [230], openedDay: DAY_230
  }));
  assert.equal(inYear.openedWitnessed, true);
  const notYet = Accretion.summarize(baseInput({
    witnessedDays: [92], openedDay: DAY_230
  }));
  assert.equal(notYet.openedWitnessed, false);
  const pastYear = Accretion.summarize(baseInput({
    witnessedDays: [230],
    openedDay: Object.assign({}, DAY_230, { patternYear: 2025 })
  }));
  assert.equal(pastYear.openedWitnessed, null,
    "a past year's days are not claimed witnessed or unwitnessed, day by day");
});

/* ── the thread (P1-9) ─────────────────────────────────── */

test("the open year carries a thread in progress, named as still growing", () => {
  const s = Accretion.summarize(baseInput({ witnessedDays: [92, 152] }));
  assert.equal(s.thread.kind, "growing");
  assert.deepEqual(s.thread.points, [92, 152]);
  assert.match(Accretion.threadLine(s), /^This year's thread, still growing/);
});

test("only a folded year carries the full thread, holding its folded sum", () => {
  const s = Accretion.summarize(baseInput({
    faceYear: 2025, anchors: { 2025: 140 }
  }));
  assert.equal(s.thread.kind, "full");
  assert.equal(s.thread.sum, 140);
  assert.match(Accretion.threadLine(s), /thread of 2025 stands/);
  assert.match(Accretion.threadLine(s), /140 banked embers/);
});

test("no thread is drawn early: an unanchored past year and an unwitnessed year stand bare", () => {
  const past = Accretion.summarize(baseInput({ faceYear: 2024, witnessedDays: [92] }));
  assert.equal(past.thread.kind, "none");
  assert.match(Accretion.threadLine(past), /^No thread stands for 2024 yet\./);
  const fresh = Accretion.summarize(baseInput({}));
  assert.equal(fresh.thread.kind, "none");
  assert.match(Accretion.threadLine(fresh), /^This year's thread has not begun\./);
});

/* ── the bank: checkpoint adjudication (P1-8) ──────────── */

test("the checkpoint is trusted when its line count matches the ledger as parsed", () => {
  const s = Accretion.summarize(baseInput({
    bank: okBank({ countedBalance: 999, mirror: { balance: 5, lines: 2 } })
  }));
  assert.equal(s.bank.state, "ok");
  assert.equal(s.bank.road, "checkpoint");
  assert.equal(s.bank.balance, 5, "the checkpoint's balance stands, not a recount");
});

test("a stale or legacy checkpoint falls back to counting from the start", () => {
  const stale = Accretion.summarize(baseInput({
    bank: okBank({ mirror: { balance: 5, lines: 1 } })
  }));
  assert.equal(stale.bank.road, "counted");
  assert.equal(stale.bank.balance, 5);
  const legacy = Accretion.summarize(baseInput({
    bank: okBank({ mirror: { balance: 5 } })
  }));
  assert.equal(legacy.bank.road, "counted",
    "a mirror written before the checkpoint existed carries no lines and is never trusted");
});

test("the bank's states: none, partial, refused (P1-9, P1-10)", () => {
  const none = Accretion.summarize(baseInput({}));
  assert.equal(none.bank.state, "none");
  assert.deepEqual(Accretion.bankLines(none),
    ["No embers banked yet. Witness a day and the bank begins."]);

  const partial = Accretion.summarize(baseInput({
    bank: okBank({ events: 2, rawEvents: 4 })
  }));
  assert.equal(partial.bank.state, "partial");
  const partialLines = Accretion.bankLines(partial);
  assert.equal(partialLines[0], "5 embers could be read in the bank.");
  assert.ok(partialLines.includes(
    "The bank shows what could be read. Part of the ember record could not be read on this device."));
  assert.ok(!partialLines.some((l) => /\b2\b/.test(l)),
    "no number is ever given for the unread part");

  const refused = Accretion.summarize(baseInput({
    bank: { seal: "damaged", events: 9, rawEvents: 9, countedBalance: 42, mirror: { balance: 42, lines: 9 } }
  }));
  assert.equal(refused.bank.state, "refused");
  assert.equal(refused.bank.balance, null, "a damaged seal yields no number at all");
  assert.deepEqual(Accretion.bankLines(refused),
    ["The ember record could not be read on this device."]);
});

test("the standing line stands wherever a balance shows", () => {
  const ok = Accretion.summarize(baseInput({ bank: okBank({}) }));
  assert.deepEqual(Accretion.bankLines(ok),
    ["5 embers are banked.", "Embers are banked witness, not a score."]);
});

/* ── the four askings, from the same summary (P1-10) ───── */

test("asking: how many embers are banked", () => {
  const parsed = Accretion.parseAccretionAsking("How many embers are banked?");
  assert.deepEqual(parsed, { kind: "bank" });
  const s = Accretion.summarize(baseInput({ bank: okBank({}) }));
  const answer = Accretion.answerAccretion(parsed, s, {});
  assert.equal(answer.lines[0], "5 embers are banked.");
  assert.ok(answer.lines.includes("Embers are banked witness, not a score."));
});

test("asking: is this day witnessed — the Dec 2, 2026 fixture day", () => {
  const parsed = Accretion.parseAccretionAsking("Is this day witnessed?");
  assert.deepEqual(parsed, { kind: "day-witnessed" });
  const yes = Accretion.answerAccretion(parsed,
    Accretion.summarize(baseInput({ witnessedDays: [230], openedDay: DAY_230 })), {});
  assert.equal(yes.lines[0], "Pattern Day 230 — Moon 9, Day 6 is witnessed.");
  const no = Accretion.answerAccretion(parsed,
    Accretion.summarize(baseInput({ openedDay: DAY_230 })), {});
  assert.match(no.lines[0], /^Pattern Day 230 — Moon 9, Day 6 is not witnessed yet\./);
  const past = Accretion.answerAccretion(parsed,
    Accretion.summarize(baseInput({
      witnessedDays: [230], anchors: { 2025: 140 },
      openedDay: Object.assign({}, DAY_230, { patternYear: 2025 })
    })), {});
  assert.match(past.lines[0], /stands in 2025/);
  assert.match(past.lines[1], /thread of 2025 holds 140 banked embers/);
});

test("asking: show me my witnessed days this Moon — fixtures across Moons 4, 6, 9", () => {
  const parsed = Accretion.parseAccretionAsking("Show me my witnessed days this Moon");
  assert.deepEqual(parsed, { kind: "moon-witnessed" });
  const s = Accretion.summarize(baseInput({ witnessedDays: [92, 152, 225, 227, 230] }));
  const moon9 = Accretion.answerAccretion(parsed, s, { moon: 9, moonName: "Return Path", moonYear: 2026 });
  assert.equal(moon9.lines[0],
    "Your witnessed days this Moon — Moon 9, Return Path: Pattern Days 225, 227, 230.");
  const moon4 = Accretion.answerAccretion(parsed, s, { moon: 4, moonName: null, moonYear: 2026 });
  assert.equal(moon4.lines[0], "Your witnessed days this Moon — Moon 4: Pattern Days 92.");
  const moon5 = Accretion.answerAccretion(parsed, s, { moon: 5, moonName: null, moonYear: 2026 });
  assert.equal(moon5.lines[0], "No days stand witnessed yet in Moon 5.");
});

test("asking: what did last year's thread hold", () => {
  const parsed = Accretion.parseAccretionAsking("What did last year's thread hold?");
  assert.deepEqual(parsed, { kind: "last-year-thread" });
  const held = Accretion.answerAccretion(parsed,
    Accretion.summarize(baseInput({ anchors: { 2025: 140 } })), {});
  assert.match(held.lines[0], /thread of 2025 — holds 140 banked embers, folded at its Year Gate/);
  const notYet = Accretion.answerAccretion(parsed,
    Accretion.summarize(baseInput({})), {});
  assert.match(notYet.lines[0], /^No thread stands for last year yet\./);
});

test("the accretion askings do not swallow other questions", () => {
  assert.equal(Accretion.parseAccretionAsking("What happened here?"), null);
  assert.equal(Accretion.parseAccretionAsking("Has this happened before?"), null);
  assert.equal(Accretion.parseAccretionAsking(""), null);
});

/* ── the checkpoint, written by the ledger's own doors ─── */

function makeStorage(seedRecord) {
  const map = new Map();
  if (seedRecord) map.set(SparkCore.STORAGE_KEY, JSON.stringify(seedRecord));
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    map
  };
}

const SEED = "spark1-8-217-1-iuebk69z";
const seedRecord = () => SparkCore.newRecord({ seed: SEED, name: "", civilDate: "2026-09-23" });

test("P1-8: every banking door writes the checkpoint line count with the balance", () => {
  const storage = makeStorage(seedRecord());
  const first = Whole.syncEmberLedger(storage, SparkCore, {
    daysSeen: [92], closedDays: [92], practiceByDay: { 92: 1 }, gardenByDay: { 92: 2 }
  });
  let mirror = JSON.parse(storage.getItem(Whole.EMBERS_MIRROR_KEY));
  let rec = Whole.parse(storage.getItem(Whole.RECORD_KEY), SparkCore);
  assert.equal(mirror.balance, first.balance);
  assert.equal(mirror.lines, rec.embers.length,
    "the earning sync writes the count of lines its balance stands on");

  const spent = Whole.appendEmberSpend(storage, SparkCore, 3, { day: 92, tag: "ab12cd34" });
  assert.equal(spent.ok, true);
  mirror = JSON.parse(storage.getItem(Whole.EMBERS_MIRROR_KEY));
  rec = Whole.parse(storage.getItem(Whole.RECORD_KEY), SparkCore);
  assert.equal(mirror.balance, spent.balance);
  assert.equal(mirror.lines, rec.embers.length,
    "the settlement door refreshes the checkpoint with the spend aboard");

  Whole.refreshEmberMirror(storage, SparkCore);
  mirror = JSON.parse(storage.getItem(Whole.EMBERS_MIRROR_KEY));
  assert.equal(mirror.lines, rec.embers.length,
    "the refresh door writes the same checkpoint");
  assert.equal(mirror.balance, spent.balance);
});

test("the Spark Update Gate: banking exercised, the Whole Record round-trips identical", () => {
  const storage = makeStorage(seedRecord());
  Whole.syncEmberLedger(storage, SparkCore, { daysSeen: [92, 152, 230], closedDays: [230] });
  Whole.appendEmberSpend(storage, SparkCore, 3, { day: 230, tag: "zz99yy88" });
  const text = storage.getItem(Whole.RECORD_KEY);
  const rec = Whole.parse(text, SparkCore);
  assert.equal(rec.sealState, "verified");
  assert.equal(Whole.compose(rec, SparkCore), text,
    "a Whole Record that banked and spent comes out byte-identical");
  assert.ok(!text.includes('"lines"') && !/#[A-Z]:[^#]*lines/.test(text),
    "the checkpoint never enters the record text — it lives on the mirror road");
  /* and the accretion read of this very store takes the checkpoint road */
  const mirror = JSON.parse(storage.getItem(Whole.EMBERS_MIRROR_KEY));
  const s = Accretion.summarize(baseInput({
    bank: {
      seal: "ok", events: rec.embers.length, rawEvents: rec.embers.length,
      countedBalance: -999, mirror: mirror
    }
  }));
  assert.equal(s.bank.road, "checkpoint");
  assert.equal(s.bank.balance, mirror.balance);
});

/* ── the layer's discipline, guarded in source ─────────── */

const layerSource = fs.readFileSync(
  path.join(root, "docs/assets/js/sphere-accretion.js"), "utf8");
const coreSource = fs.readFileSync(
  path.join(root, "docs/assets/js/sphere-accretion-core.js"), "utf8");

test("the layer writes nothing and reads the day from the published coordinate only", () => {
  assert.ok(!/\.setItem\s*\(/.test(layerSource), "no storage writes stand in the layer");
  assert.ok(!/localStorage\s*\.\s*setItem/.test(layerSource));
  assert.ok(layerSource.includes("SOFCurrentTemporalCoordinate"),
    "the faced day comes from the published Canonical Living State coordinate");
  assert.ok(!/syncEmberLedger|appendEmberSpend/.test(layerSource),
    "the layer never touches the ledger's writing doors");
  assert.ok(!/fromCivilDate/.test(layerSource), "the layer converts nothing");
  assert.ok(!/boundaryMode:\s*["']sunset["']/.test(layerSource),
    "no sunset boundary mode stands anywhere in the stage");
  assert.ok(layerSource.includes('boundaryMode: "midnight"'),
    "today resolves at local midnight, the page's own road");
  assert.ok(layerSource.includes("anchorDate"),
    "the standing year is read from the position's own anchor — the engine position's patternYear is the era index, not the civil year");
  assert.ok(!/setItem|localStorage/.test(coreSource),
    "the pure core knows no storage at all");
});

test("the picture is computed on change, never per frame (P1-7 in source)", () => {
  assert.ok(/sof:temporal-cursor-change/.test(layerSource));
  assert.ok(/sof:life-atlas-records-changed/.test(layerSource));
  const frameBody = layerSource.slice(layerSource.indexOf("function frame()"));
  assert.ok(!/summarize\s*\(/.test(frameBody.split("function startLoop")[0]),
    "the frame loop polls a fingerprint; it never recomputes the summary per frame");
  assert.ok(/pollCounter >= 45/.test(layerSource), "the fingerprint poll is throttled");
  assert.ok(/fp === summaryFingerprint/.test(layerSource),
    "every recompute road passes the fingerprint gate first");
  assert.ok(/setInterval\(/.test(layerSource),
    "the standing heal covers a cursor that stood before this late layer listened");
});

test("the loader and the one door stand in source", () => {
  const loader = fs.readFileSync(
    path.join(root, "docs/assets/js/sphere-companion-layer.js"), "utf8");
  assert.ok(loader.includes("sphere-accretion-core.js"));
  assert.ok(loader.includes("sphere-accretion.js"));
  assert.ok(loader.includes("sphere-accretion.css"));
  assert.ok(loader.includes("data-sphere-accretion"));
  assert.ok(loader.includes("spark-whole-record.js"),
    "the loader brings the Whole Record's own module, guarded — the Sphere page does not carry it standing");
  const answering = fs.readFileSync(
    path.join(root, "docs/assets/js/sphere-answering.js"), "utf8");
  assert.ok(answering.includes("SphereAccretion"),
    "the Stage 1 Ask seat offers unknown askings to the accretion layer — one door");
  const css = fs.readFileSync(
    path.join(root, "docs/assets/css/sphere-accretion.css"), "utf8");
  assert.ok(/\.sphere-accretion-glow\s*\{[^}]*opacity: 0\.34/.test(css),
    "the glow stands at presence strength by default");
  assert.ok(/\.is-open\s*\{[^}]*opacity: 1/.test(css),
    "the faced day's glow stands at full strength");
  assert.ok(css.includes("hearth-centre-active"),
    "the bank stands at full strength in the Hearth's opened place");
});
