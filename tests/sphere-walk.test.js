"use strict";

/*
 * The Sphere Walk (Sphere Evolution Programme, Part D,
 * Dec 2, 2026) — the walk's own proofs (design §18):
 *   1. No code path starts the walk without a keeper act.
 *   2. The skip control stands at every segment, and every
 *      exit path lands in the same closing state and line.
 *   3. The skip line names exactly the unseen segments, and
 *      the overview sentence appears in it once.
 *   4. Per-segment state round-trips across a reload and
 *      clears on a surface reset only.
 *   5. Asking for each segment by each alias resolves to
 *      that segment alone; an unknown name gets the honest
 *      answer with the segment names as roads (spark-answers
 *      intent + the Ask's own matching in spark-intro.js).
 *   6. The closing beat suggests the overview once only.
 *   7. A keeper who skipped is never re-offered the walk.
 *   8. The Today segment's fixtures, read at local midnight.
 *   9. Spark Update Gate: the walk writes only its own key.
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.resolve(__dirname, "..");
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");
const intro = read("docs/assets/js/spark-intro.js");

/* Load spark-intro.js in a stubbed page: boot is deferred
 * (readyState "loading"), the Spark core stands as a stub,
 * and localStorage is a plain map the test can carry across
 * a "reload" (a second load with the same store). */
function loadIntro(store) {
  const localStorage = {
    getItem: (k) => (k in store ? store[k] : null),
    setItem: (k, v) => { store[k] = String(v); },
    removeItem: (k) => { delete store[k]; }
  };
  const documentStub = {
    readyState: "loading",
    addEventListener() {},
    removeEventListener() {},
    querySelector() { return null; },
    querySelectorAll() { return []; },
    createElement() { return { style: {}, classList: { add() {}, remove() {} }, setAttribute() {}, appendChild() {} }; },
    body: { classList: { add() {}, remove() {} }, appendChild() {} },
    head: { appendChild() {} }
  };
  const ctx = {
    console, setTimeout, clearTimeout, setInterval, clearInterval,
    Intl, Date, JSON, Math, Object, Array, String, Number, Boolean, Promise, Map, Set,
    localStorage,
    location: { pathname: "/living-time-sphere.html", search: "" },
    document: documentStub
  };
  ctx.window = ctx;
  ctx.globalThis = ctx;
  ctx.SparkCompanion = { STORAGE_KEY: "sof.spark.v1" };
  ctx.addEventListener = () => {};
  ctx.removeEventListener = () => {};
  vm.runInNewContext(intro, ctx);
  return ctx;
}

test("1 · no code path starts the walk without a keeper act", () => {
  /* The walk's entries are the offer's yes, the Tour door,
   * and the Ask — all keeper acts. Nothing in the module
   * calls the Sphere walk from a timer or a boot path. */
  assert.doesNotMatch(intro, /setTimeout\(\(\) => (runSphereWalk|startSphereSegment)/);
  assert.doesNotMatch(intro, /boot\(\)[\s\S]{0,400}runSphereWalk/);
  const boot = intro.slice(intro.indexOf("function boot()"), intro.indexOf("window.SparkIntro ="));
  assert.doesNotMatch(boot, /runSphereWalk|startSphereSegment/);
  /* the Tour door in boot is a click handler — a keeper act */
  assert.match(boot, /addEventListener\("click", \(\) => \{\s*if \(!readRecord\(\)\)/);
  /* and the retired systems cannot start anything either */
  const opening = read("docs/assets/js/sphere-evolution-opening.js");
  assert.doesNotMatch(opening, /startFilm|shouldAutoOpen/);
  const ui = read("docs/assets/js/sphere/living-time-sphere-ui.js");
  assert.doesNotMatch(ui, /_wireIntro|INTRO_STEPS/);
});

test("2 · the skip control stands at every segment; every exit lands in the same closing", () => {
  assert.match(intro, /if \(roam\.skipBtn\) roam\.skipBtn\.hidden = !sphereWalk \|\| !!stop\.closing/);
  /* one end() path for the button, Escape, outside tap, and scroll */
  assert.match(intro, /roam\.skipBtn\.addEventListener\("click", \(\) => end\("skip"\)\)/);
  assert.match(intro, /if \(e\.key === "Escape"\) end\(\);/);
  assert.match(intro, /function presentClosing\(short\)/);
  assert.match(intro, /presentClosing\(reason === "rest"\)/);
});

test("3 · the skip line names exactly the unseen segments, with the overview sentence once", () => {
  const ctx = loadIntro({});
  const W = ctx.SparkSphereWalk;
  const unseen = [
    { name: "The Centre and the Hearth" },
    { name: "Opening a Day" }
  ];
  const line = W.skipLine(unseen, { overviewSuggested: false, segments: {} });
  assert.match(line, /^We will stop there\. Still to see, whenever you like: The Centre and the Hearth, and Opening a Day\./);
  assert.match(line, /Ask me by name/);
  assert.equal((line.match(/what can I do here/g) || []).length, 1, "the overview sentence appears once");
  const again = W.skipLine(unseen, { overviewSuggested: true, segments: {} });
  assert.doesNotMatch(again, /what can I do here/, "once suggested, never repeated");
  const allSeen = W.skipLine([], { overviewSuggested: true, segments: {} });
  assert.match(allSeen, /every part of the walk has been seen/);
  assert.doesNotMatch(allSeen, /Still to see/);
});

test("4 · per-segment state round-trips across a reload; a surface reset clears it and nothing else", () => {
  const store = {
    "sof.spark.v1": JSON.stringify({ seed: "keeper-seed", carried: ["first-card"] }),
    "sof.spark.sphereWalk.v1": JSON.stringify({
      version: 1,
      segments: { ring: "seen", today: "seen", centre: "skipped" },
      overviewSuggested: true,
      updatedAt: 123
    })
  };
  const ctx = loadIntro(store); // the "reload"
  const state = ctx.SparkSphereWalk.state();
  assert.equal(state.segments.ring, "seen");
  assert.equal(state.segments.today, "seen");
  assert.equal(state.segments.centre, "skipped");
  assert.equal(state.overviewSuggested, true);
  /* a surface reset clears the walk's key only */
  delete store["sof.spark.sphereWalk.v1"];
  const fresh = loadIntro(store).SparkSphereWalk.state();
  assert.equal(Object.keys(fresh.segments).length, 0);
  assert.equal(fresh.overviewSuggested, false);
  assert.ok(store["sof.spark.v1"].includes("keeper-seed"), "the Spark record is untouched");
});

test("5 · every segment resolves by every alias; the Ask carries the intent and the honest unknown", () => {
  const ctx = loadIntro({});
  const W = ctx.SparkSphereWalk;
  for (const seg of W.SEGMENTS) {
    for (const alias of [seg.name, ...seg.aliases]) {
      const hit = W.matchSegment(`show me ${alias}`);
      assert.ok(hit, `alias resolves: ${alias}`);
      assert.equal(hit.id, seg.id, `"${alias}" resolves to ${seg.id}`);
    }
  }
  /* the answers core carries the same names as one intent */
  const Answers = require(path.join(root, "docs/assets/js/spark-answers.js"));
  const a = Answers.answer("show me the walk", {}, null);
  assert.equal(a.id, "sphere-walk");
  for (const seg of W.SEGMENTS) assert.ok(a.text.includes(seg.name), `the intent names ${seg.name}`);
  assert.equal(
    JSON.stringify(Answers.SPHERE_WALK_SEGMENTS.map((s) => s.id)),
    JSON.stringify(W.SEGMENTS.map((s) => s.id)),
    "the answers data and the walk registry name the same segments, in the same order"
  );
  /* the knowledge data carries them too (generated) */
  const knowledge = read("docs/assets/js/spark-knowledge.js");
  for (const seg of W.SEGMENTS) assert.ok(knowledge.includes(`"name": "${seg.name}"`), `knowledge names ${seg.name}`);
  /* an unknown walk name in the Ask gets the honest answer */
  assert.match(intro, /I don't know a part of the walk by that name\. The parts are:/);
});

test("6 · the closing beat suggests the overview once only", () => {
  const ctx = loadIntro({});
  const W = ctx.SparkSphereWalk;
  const first = W.closingLine({ overviewSuggested: false, segments: {} });
  assert.match(first, /That is the whole walk\./);
  assert.match(first, /what can I do here/);
  const second = W.closingLine({ overviewSuggested: true, segments: {} });
  assert.doesNotMatch(second, /what can I do here/);
  /* and the suggestion is words only — nothing opens a panel */
  assert.doesNotMatch(intro, /closing[\s\S]{0,300}overview.*click\(\)/);
});

test("7 · a keeper who skipped is never re-offered: the offer marks stand as before", () => {
  /* offerPageTour's once-only discipline is untouched: the
   * offered mark is written when shown and checked first. */
  assert.match(intro, /if \(marks\.offered\) return;/);
  assert.match(intro, /if \(marks\.seen\) return;/);
  /* the walk adds no re-offer of its own on any visit */
  const boot = intro.slice(intro.indexOf("function boot()"), intro.indexOf("window.SparkIntro ="));
  assert.doesNotMatch(boot, /sphereWalkState|SPHERE_SEGMENTS/);
});

test("8 · the Today segment's fixtures, read at local midnight", () => {
  const calCtx = { Intl, Date, URL, console, location: { href: "https://codexofreality.org/living-time-sphere.html", hostname: "codexofreality.org" } };
  calCtx.globalThis = calCtx;
  calCtx.window = calCtx;
  for (const rel of [
    "docs/assets/js/calendar/pattern-calendar-version.js",
    "docs/assets/js/calendar/pattern-calendar-data.js",
    "docs/assets/js/calendar/pattern-calendar-format.js",
    "docs/assets/js/calendar/pattern-calendar-boundary.js",
    "docs/assets/js/calendar/pattern-calendar.js"
  ]) vm.runInNewContext(read(rel), calCtx);
  const atMidnight = (iso) => calCtx.PatternCalendar.fromCivilDate({
    date: new Date(iso), timeZone: "America/Los_Angeles", boundaryMode: "midnight"
  });
  const jul = atMidnight("2026-07-17T07:00:00Z"); // local midnight, PDT
  assert.deepEqual([jul.moon, jul.day, jul.dayOfPatternYear].map(Number), [4, 8, 92]);
  const sep = atMidnight("2026-09-15T07:00:00Z");
  assert.deepEqual([sep.moon, sep.day, sep.dayOfPatternYear].map(Number), [6, 12, 152]);
  const dec = atMidnight("2026-12-02T08:00:00Z"); // local midnight, PST
  assert.deepEqual([dec.moon, dec.day, dec.dayOfPatternYear].map(Number), [9, 6, 230]);
  /* and the Today segment speaks exactly those fields */
  assert.match(intro, /Today stands in Moon \$\{t\.moon\} · Day \$\{t\.day\} — Pattern Day \$\{t\.dayOfPatternYear\}, read at local midnight\./);
});

test("9 · Spark Update Gate: the walk writes only its own namespace", () => {
  assert.ok(!/setItem\(Core\.STORAGE_KEY/.test(intro), "no write to the Whole Record's key");
  assert.ok(!/setItem\(SPARK|recordFromPassport|newRecord/.test(intro), "no record machinery");
  const writes = [...intro.matchAll(/localStorage\.setItem\((\w+)/g)].map((m) => m[1]);
  for (const key of writes) {
    assert.ok(["INTRO_KEY", "TOURS_KEY", "SPHERE_WALK_KEY"].includes(key),
      `the walk layer writes only its own marks (found ${key})`);
  }
});

test("the registry is versioned: every segment carries its programme stage", () => {
  const ctx = loadIntro({});
  const W = ctx.SparkSphereWalk;
  assert.equal(W.VERSION, 1);
  assert.equal(W.SEGMENTS.filter((s) => s.core).length, 7, "seven core segments");
  for (const seg of W.SEGMENTS) assert.ok(seg.since, `${seg.id} names its stage`);
  assert.equal(W.SEGMENTS.find((s) => s.id === "history").core, false,
    "How It Grew is registered, askable, and never in the first-visit path");
});
