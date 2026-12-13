"use strict";

/**
 * sphere-spark-everywhere.test.js — the Spark Everywhere, web
 * slice (Aaron, Dec 9, 2026, 10:52 PST): the Sphere's guide
 * Spark gains the two faculties — ENTER NUMEROLOGY (a number
 * asked plainly is read whole by the Number Witness matching
 * core, the app's engine ported pure, and the guide travels
 * to the Pattern day the number names) and ADD WHATEVER (the
 * keeper's saying or witnessed moment, composed as a keeper
 * mark in the PR #556 feed contract's exact shape, read back
 * whole, and kept only on the keeper's yes — in the guide's
 * local pending store, with the honest line, until the
 * keeper key stands).
 *
 * Pins:
 *  1. THE FIRST LAW, CARRIED FORWARD. #558's R1.7 hash pin
 *     stands byte-identical (the map is read out of the guide
 *     test itself — one source of truth), and the new files
 *     name no protected internal and no Spark record.
 *  2. THE MATCHING-UP. The JS port answers exactly as the
 *     app does: the 999 fixture end to end (2223.45 → 18 → 9,
 *     witnessed, the entry named), 1.17, 2222.28, 614, 615,
 *     an unwitnessed number saying so, the gematria tiers.
 *  3. THE WORDS. "enter 614", "what does 2223.45 mean", a
 *     bare number — number intents with the travel stamp;
 *     the standing roads (travel, adding) are not swallowed.
 *  4. THE MARK'S SHAPE IS EXACT. Keys color/day/image/topic/
 *     words and nothing else; day = the Pattern day index by
 *     the standing reckoning (Pattern Day 237 → 236).
 *  5. NOTHING IS KEPT BEFORE THE YES. In the layer harness:
 *     a visitor gets no mark road at all; the keeper's
 *     proposal keeps nothing; the yes keeps exactly one mark
 *     in the pending store; "Not yet" keeps none.
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const crypto = require("node:crypto");

const ROOT = path.join(__dirname, "..");
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");

const Sched = require(path.join(ROOT, "docs/assets/js/spark-schedule-core.js"));
const Guide = require(path.join(ROOT, "docs/assets/js/sphere-spark-guide-core.js"));
const Num = require(path.join(ROOT, "docs/assets/js/sphere-number-witness-core.js"));

const CTX = { todayCivil: "2026-12-09", todayPatternDay: 237, todayAnchorYear: 2026 };

/* The Moon names come from the one authority — the schedule
 * core's load of PatternCalendarData — exactly as the layer
 * passes them on the page. The number core carries none. */
Sched.stampForCivil(CTX.todayCivil);
const MOON_NAMES = globalThis.PatternCalendarData.moons.map((m) => m.name);
const ENTRY = "The Bank Screen 999 — Wednesday, December 9, 2026 · Pattern Day 237 · Moon 9 Day 13, Return Path";

/* ── 1. The first law, carried forward ───────────────────── */

test("first law carried forward: #558's protected-set pin stands byte-identical", () => {
  const guideTest = read("tests/sphere-spark-guide.test.js");
  const at = guideTest.indexOf("const PROTECTED_BASE = ");
  assert.ok(at >= 0, "the #558 pin stands in its test");
  const mapText = guideTest.slice(at, guideTest.indexOf("};", at) + 2);
  const PROTECTED_BASE = vm.runInNewContext(`${mapText}\nPROTECTED_BASE;`);
  const manifest = read("docs/development/R1.7-PROTECTED-MANIFEST.md");
  for (const [rel, base] of Object.entries(PROTECTED_BASE)) {
    const now = crypto.createHash("sha256").update(fs.readFileSync(path.join(ROOT, rel))).digest("hex");
    assert.equal(now, base, `${rel} must not move under this build`);
    assert.ok(manifest.includes(rel.split("/").pop()), `${rel} is named in the protected manifest`);
  }
});

test("first law: the new files reach for no protected internal and no Spark record", () => {
  const numCore = read("docs/assets/js/sphere-number-witness-core.js");
  const guideCore = read("docs/assets/js/sphere-spark-guide-core.js");
  const layer = read("docs/assets/js/sphere-spark-guide.js");
  for (const src of [numCore, guideCore, layer]) {
    assert.ok(!/LivingTimeSphere(Renderer|Camera|DayZoom|State|Model|Ui|Interaction)/.test(src),
      "no protected module internal is named");
    assert.ok(!/living-time-sphere-/.test(src), "no protected file is loaded or addressed");
    assert.ok(!/SparkWholeRecord|STORAGE_KEY/.test(src), "no Spark record is read or carried");
  }
  // The number core is pure: no DOM, no storage, no clock.
  assert.ok(!/document|window|localStorage|setItem|getItem|Date\(|Date\.now/.test(numCore),
    "the number core touches nothing outside itself");
  // The hook loads the number core with the guide, on the seat only.
  const ds = read("docs/assets/js/display-sparks.js");
  assert.match(ds, /sphere-number-witness-core\.js/);
});

/* ── 2. The matching-up, exactly as the app reads it ─────── */

test("the 999 fixture, end to end: the three figures walk down to 9 and stand witnessed", () => {
  const total = Num.read("$2,223.45");
  assert.equal(total.canonical, "2223.45");
  assert.deepEqual(total.chain, [18, 9]);
  assert.equal(total.root, 9);
  assert.equal(total.chainText, "2+2+2+3+4+5 = 18, then 1+8 = 9");
  assert.equal(total.witnessedEntry, ENTRY);
  assert.equal(total.witnessedAs, "the banking total at the top of the screen");

  const checking = Num.read("1.17");
  assert.deepEqual(checking.chain, [9]);
  assert.equal(checking.root, 9);
  assert.equal(checking.witnessedEntry, ENTRY);

  const savings = Num.read("2222.28");
  assert.deepEqual(savings.chain, [18, 9]);
  assert.equal(savings.root, 9);
  assert.equal(savings.witnessedEntry, ENTRY);

  const nine = Num.read("999", MOON_NAMES);
  assert.equal(nine.root, 9);
  assert.equal(nine.patternDay, 271);
  assert.equal(nine.patternMoon, 10);
  assert.equal(nine.patternMoonDay, 19);
  assert.equal(nine.patternMoonName, MOON_NAMES[9], "the authority's own name for Moon 10");
  assert.equal(nine.witnessedEntry, ENTRY);
  assert.equal(nine.witnessedAs, "the pattern itself: three accounts, three 9s");
});

test("the scores beside: 614 walks to 2, 615 to 3, both witnessed; 441 is not on the shelf", () => {
  const a = Num.read("614");
  assert.deepEqual(a.chain, [11, 2]);
  assert.equal(a.root, 2);
  assert.equal(a.witnessedEntry, ENTRY);
  const b = Num.read("615");
  assert.deepEqual(b.chain, [12, 3]);
  assert.equal(b.root, 3);
  assert.equal(b.witnessedEntry, ENTRY);
  const c = Num.read("441");
  assert.equal(c.witnessedEntry, null);
  const shelf = c.blocks.find((x) => x.heading === "The witnessed shelf");
  assert.match(shelf.body, /Not on the shelf yet/);
  assert.equal(shelf.label, "THE HOUSE RECORD");
});

test("the blocks stand labelled by kind, and the gematria tiers are the app's", () => {
  const r = Num.read("441");
  const labels = Object.fromEntries(r.blocks.map((b) => [b.heading, b.label]));
  assert.equal(labels["The sums"], "FACT");
  assert.equal(labels["The plain arithmetic"], "FACT");
  assert.equal(labels["The Grand 13"], "FACT");
  assert.equal(labels["Its Pattern day"], "FACT");
  assert.equal(labels["The tones"], "FACT");
  assert.equal(labels["The Hebrew values"], "LORE-TRADITION");
  assert.equal(labels["The kept reading"], "LORE-TRADITION");
  const gem = r.blocks.find((b) => b.heading === "The Hebrew values");
  assert.match(gem.body, /Meeting it exactly:/);
  assert.match(gem.body, /אמת — emet, truth: 441/);
  // Every gematria value in the table reduces as the app's battery proved.
  for (const [v] of Num.GEMATRIA) assert.equal(typeof v, "number");
  assert.equal(Num.digitalRoot(441), 9);
  assert.equal(Num.digitalRoot(376), 7);
  assert.equal(Num.digitalRoot(26), 8);
});

test("the Pattern place agrees with the count for every counted day", () => {
  for (let pd = 1; pd <= 364; pd++) {
    const r = Num.read(String(pd), MOON_NAMES);
    assert.equal(r.patternDay, pd);
    assert.equal(r.patternMoon, Math.floor((pd - 1) / 28) + 1);
    assert.equal(r.patternMoonDay, ((pd - 1) % 28) + 1);
    assert.equal(r.patternMoonName, MOON_NAMES[r.patternMoon - 1]);
  }
  // And with no names passed, the core invents none.
  assert.equal(Num.read("999").patternMoonName, null);
  assert.equal(Num.read("no digits here").valid, false);
  assert.equal(Num.read("").valid, false);
});

/* ── 3. The words ──────────────────────────────────────────── */

test("words: 'enter 614' reads the number and names its Pattern day for the travel", () => {
  const intent = Guide.parseGuideAsk("enter 614", CTX, Sched, Num);
  assert.equal(intent.kind, "number");
  assert.equal(intent.reading.root, 2);
  assert.equal(intent.reading.witnessedEntry, ENTRY);
  assert.equal(intent.stamp.patternDay, 250);
  assert.match(Guide.numberSummary(intent.reading), /walks down to 2/);
});

test("words: 'what does 2223.45 mean' reads the whole chain — 18, then 9", () => {
  const intent = Guide.parseGuideAsk("what does 2223.45 mean", CTX, Sched, Num);
  assert.equal(intent.kind, "number");
  assert.deepEqual(intent.reading.chain, [18, 9]);
  assert.equal(intent.reading.root, 9);
  assert.equal(intent.stamp.patternDay, 39);
});

test("words: a bare number, and 999 by name, read as numerology", () => {
  const bare = Guide.parseGuideAsk("999", CTX, Sched, Num);
  assert.equal(bare.kind, "number");
  assert.equal(bare.stamp.patternDay, 271);
  const asked = Guide.parseGuideAsk("what does 999 mean", CTX, Sched, Num);
  assert.equal(asked.kind, "number");
  assert.match(Guide.numberSummary(asked.reading), /The Bank Screen 999/);
  assert.match(Guide.numberSummary(asked.reading), /Pattern Day 271/);
});

test("words: the standing roads are not swallowed by the number road", () => {
  assert.equal(Guide.parseGuideAsk("show me Pattern Day 100", CTX, Sched, Num).kind, "travel");
  assert.equal(Guide.parseGuideAsk("add food bank every Friday", CTX, Sched, Num).kind, "add");
  assert.equal(Guide.parseGuideAsk("what stands on this day", CTX, Sched, Num).kind, "describe");
});

/* ── 4. The mark's shape is exact ──────────────────────────── */

test("mark: 'stand this on the Sphere' composes the feed contract's exact shape", () => {
  const intent = Guide.parseGuideAsk("stand this on the Sphere: The light held at dawn, and we were all there.", CTX, Sched, Num);
  assert.equal(intent.kind, "mark");
  assert.deepEqual(Object.keys(intent.mark), ["color", "day", "image", "topic", "words"]);
  assert.equal(intent.mark.color, "#FFD35C");
  assert.equal(intent.mark.day, 236, "Pattern Day 237 by the standing reckoning is index 236");
  assert.equal(intent.mark.image, "");
  assert.equal(intent.mark.topic, "The light held at dawn, and we were all there.");
  assert.equal(intent.mark.words, "The light held at dawn, and we were all there.");
  const back = Guide.markReadBack(intent.mark, Sched, Sched.stampForCivil(CTX.todayCivil));
  assert.match(back, /kept here until the keeper key stands/);
  assert.match(back, /Nothing is kept until you say yes/);
});

test("mark: the contract's caps hold — words at 2000, topic at its first line's 140", () => {
  const long = "x".repeat(2500);
  const mark = Guide.composeKeeperMark(long, 236);
  assert.equal(mark.words.length, 2000);
  assert.equal(mark.topic.length, 140);
  const two = Guide.composeKeeperMark("First line stands\nthe rest rides in the words", 236);
  assert.equal(two.topic, "First line stands");
  assert.equal(two.words, "First line stands\nthe rest rides in the words");
  assert.equal(Guide.composeKeeperMark("   ", 236), null, "no words, no mark");
});

test("mark: 'stand it on the Sphere' rides the last reading, in the app's own sentence", () => {
  const intent = Guide.parseGuideAsk("stand it on the Sphere", CTX, Sched, Num);
  assert.equal(intent.kind, "mark");
  assert.equal(intent.fromReading, true);
  assert.equal(intent.dayIndex, 236);
  const reading = Num.read("999");
  const words = Guide.markWordsForReading(reading, CTX.todayPatternDay);
  assert.equal(words, "Witnessed: 999 — walks down to 9, read on Pattern Day 237.");
  const mark = Guide.composeKeeperMark(words, intent.dayIndex);
  assert.deepEqual(Object.keys(mark), ["color", "day", "image", "topic", "words"]);
});

test("mark session: the composed mark leaves only through confirm, exactly once", () => {
  const s = Guide.createMarkSession();
  assert.equal(s.confirm(), null);
  const intent = Guide.parseGuideAsk("stand this on the Sphere: A kept word.", CTX, Sched, Num);
  s.propose(intent.mark);
  assert.equal(s.state(), "proposed");
  assert.equal(s.confirm().words, "A kept word.");
  assert.equal(s.confirm(), null, "the mark leaves exactly once");
  s.propose(intent.mark);
  assert.equal(s.cancel(), true);
  assert.equal(s.confirm(), null, "a cancelled mark keeps nothing");
});

/* ── 5. The layer: nothing kept before the yes ─────────────── */

class FakeEl {
  constructor(tag) {
    this.tagName = String(tag || "div").toUpperCase();
    this.children = [];
    this.className = "";
    this._text = "";
    this.hidden = false;
    this.value = "";
    this.type = "";
    this.listeners = {};
    this.attrs = {};
    this.classList = { add() {}, toggle() {}, contains() { return false; } };
  }
  set textContent(v) { this._text = String(v == null ? "" : v); if (this._text === "") this.children = []; }
  get textContent() {
    return this._text + this.children.map((c) => c.textContent).join("");
  }
  setAttribute(k, v) { this.attrs[k] = v; }
  appendChild(c) { this.children.push(c); return c; }
  addEventListener(type, fn) { (this.listeners[type] ||= []).push(fn); }
  fire(type) { for (const fn of this.listeners[type] || []) fn({ preventDefault() {} }); }
  find(cls) {
    for (const c of this.children) {
      if ((c.className || "").split(/\s+/).includes(cls)) return c;
      const hit = c.find && c.find(cls);
      if (hit) return hit;
    }
    return null;
  }
  findAll(cls, out = []) {
    for (const c of this.children) {
      if ((c.className || "").split(/\s+/).includes(cls)) out.push(c);
      if (c.findAll) c.findAll(cls, out);
    }
    return out;
  }
}

function bootLayer({ session = null } = {}) {
  const seat = new FakeEl("section");
  const store = new Map();
  if (session) store.set(Guide.SESSION_KEY, session);
  const calls = { showDay: [], openDayWorld: 0, createPlan: [] };
  const planner = {
    async createPlan(write) { calls.createPlan.push(write); return { id: "plan-1" }; },
    async getPlan(id) { return { id }; },
    async allPlans() { return []; },
  };
  const documentFake = {
    getElementById: (id) => (id === "display-sphere-seat" ? seat : null),
    createElement: (tag) => new FakeEl(tag),
    dispatchEvent() { return true; },
  };
  const ctx = {
    console, setTimeout, clearTimeout, Date, JSON, Promise, CustomEvent: class { constructor(type, opts) { this.type = type; this.detail = opts && opts.detail; } },
    PatternCalendarData: globalThis.PatternCalendarData,
    document: documentFake,
    localStorage: {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => { store.set(k, String(v)); },
    },
    matchMedia: () => ({ matches: true }),
    SOFTemporalCursor: { getDate: () => new Date("2026-12-09T12:00:00Z") },
    SphereRebuild: {
      showDay(spec) { calls.showDay.push(spec); return true; },
      openDayWorld() { calls.openDayWorld += 1; return true; },
      openDeepTime() { return true; },
    },
    CodexLivingPlanner: planner,
    dispatchEvent() { return true; },
  };
  ctx.window = ctx;
  ctx.globalThis = ctx;
  vm.createContext(ctx);
  vm.runInContext(read("docs/assets/js/sphere-number-witness-core.js"), ctx);
  vm.runInContext(read("docs/assets/js/sphere-spark-guide-core.js"), ctx);
  ctx.SparkScheduleCore = Sched;
  vm.runInContext(read("docs/assets/js/sphere-spark-guide.js"), ctx);
  const form = seat.find("sg-form");
  const input = form.children[0];
  const ask = (text) => { input.value = text; form.fire("submit"); };
  const pending = () => {
    const raw = store.get(Guide.PENDING_MARKS_KEY);
    return raw ? JSON.parse(raw) : [];
  };
  return { seat, calls, ask, pending, line: () => seat.find("sg-line"), card: () => seat.find("sg-card") };
}

const tick = (ms) => new Promise((r) => setTimeout(r, ms));

test("layer: numerology is for everyone — a visitor's 999 is read whole and travelled", async () => {
  const h = bootLayer();
  h.ask("what does 999 mean");
  await tick(120);
  assert.match(h.line().textContent, /walks down to 9/);
  assert.match(h.line().textContent, /The Bank Screen 999/);
  assert.equal(h.calls.showDay.length, 1, "the guide travels to the day the number names");
  assert.equal(h.calls.showDay[0].patternDay, 271);
  assert.equal(h.calls.openDayWorld, 1);
  const blocks = h.seat.findAll("sg-block");
  assert.equal(blocks.length, 8, "the whole matching-up stands in the seat");
  const shelf = blocks.map((b) => b.textContent).find((t) => t.includes("The witnessed shelf"));
  assert.match(shelf, /THE HOUSE RECORD/);
  assert.match(shelf, /The Bank Screen 999/);
});

test("layer: the adding road is the keeper's — a visitor is never shown a mark proposal", async () => {
  const h = bootLayer();
  h.ask("stand this on the Sphere: A visitor's words.");
  await tick(30);
  assert.equal(h.line().textContent, Guide.SIGN_IN_LINE);
  assert.equal(h.card().hidden, true, "no proposal card stands for a visitor");
  assert.deepEqual(h.pending(), [], "nothing is kept");
});

test("layer: nothing is kept before the yes — the yes keeps one exact mark, not-yet keeps none", async () => {
  const h = bootLayer({ session: "a-session-stands" });
  h.ask("stand this on the Sphere: The light held at dawn.");
  await tick(30);
  assert.deepEqual(h.pending(), [], "the proposal keeps nothing");
  assert.equal(h.card().hidden, false, "the read-back card stands");
  assert.match(h.seat.find("sg-card-text").textContent, /The light held at dawn\./);
  assert.match(h.seat.find("sg-card-text").textContent, /kept here until the keeper key stands/);
  assert.equal(h.calls.createPlan.length, 0, "a mark never rides the planner road");

  h.seat.find("sg-yes").fire("click");
  await tick(30);
  const kept = h.pending();
  assert.equal(kept.length, 1, "exactly one mark, on the yes");
  assert.deepEqual(Object.keys(kept[0]), ["color", "day", "image", "topic", "words"]);
  assert.equal(kept[0].color, "#FFD35C");
  assert.equal(kept[0].day, 236);
  assert.equal(kept[0].image, "");
  assert.equal(kept[0].words, "The light held at dawn.");
  assert.match(h.line().textContent, /kept here until the keeper key stands/);

  h.ask("stand this on the Sphere: A second word, left unkept.");
  await tick(30);
  assert.equal(h.card().hidden, false);
  h.seat.find("sg-no").fire("click");
  await tick(30);
  assert.equal(h.pending().length, 1, "not-yet keeps nothing more");
  assert.match(h.line().textContent, /Left unkept/);
});

test("layer: 'stand it on the Sphere' after a reading composes that reading's mark", async () => {
  const h = bootLayer({ session: "a-session-stands" });
  h.ask("enter 999");
  await tick(30);
  h.ask("stand it on the Sphere");
  await tick(30);
  assert.equal(h.card().hidden, false);
  assert.match(h.seat.find("sg-card-text").textContent, /Witnessed: 999 — walks down to 9, read on Pattern Day 237\./);
  h.seat.find("sg-yes").fire("click");
  await tick(30);
  const kept = h.pending();
  assert.equal(kept.length, 1);
  assert.equal(kept[0].topic, "Witnessed: 999 — walks down to 9, read on Pattern Day 237.");
  assert.equal(kept[0].day, 236);
});
