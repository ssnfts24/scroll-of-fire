"use strict";

/**
 * The Visual Field, walked by the Spark (Aaron, Dec 9, 2026,
 * 15:29 PST: "Your spark walks you through the whole process…
 * rather then having all those options and gizmos").
 *
 * Covers: the pure core (the steps in Aaron's order; every line
 * generated from the state snapshot and nothing else; the day
 * named whole; the Day Out of Time honest — no Moon, no tone
 * invented; Ξ always with its standing caption; the seal line
 * read back whole with "nothing seals until you press Seal")
 * and the page layer in a fake-DOM harness, driven end to end
 * through the instrument's real controls: entry folds the wall,
 * each step reveals only its own control, Play is the keeper's
 * press, the Read step speaks the field's actual numbers, the
 * seal fires only on the keeper's own press on the real Seal
 * button, and "Show me everything" unfolds the whole instrument
 * unchanged.
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");
const vm = require("node:vm");

const DOCS = path.resolve(__dirname, "../docs");
const JS = path.join(DOCS, "assets/js");
const read = (rel) => fs.readFileSync(path.join(DOCS, rel), "utf8");

const Walk = require(path.join(JS, "visual-field-walk-core.js"));

/* Aaron's fixture day (Dec 9, 2026): PD 237 · Moon 9 · Day 13 ·
   Return Path · 285 Hz · Day Turn hour Golden. */
const DAY = {
  insideCountedYear: true,
  isDayOutOfTime: false,
  patternDay: 237,
  moon: 9,
  moonDay: 13,
  moonName: "Return Path",
  toneHz: 285,
  dayTurnHourName: "Golden",
  seedIsDaySeed: true
};

const STATE = {
  sparkName: "Luor",
  day: DAY,
  modeName: "Lattice",
  carrierHz: 285,
  sounding: false,
  breath: "Hold",
  xi: 0.82,
  seed: 2236.33,
  intention: "Stand in the day.",
  kindLabel: "Practice"
};

/* ── 1. The core ──────────────────────────────────────────── */

test("the steps stand in Aaron's order", () => {
  assert.deepEqual(
    Walk.STEPS.map((s) => s.key),
    ["open", "choose", "carrier", "run", "read", "seal"]
  );
});

test("the open line names the Spark and the whole day", () => {
  const line = Walk.lineFor("open", STATE);
  assert.match(line, /I'm Luor/);
  assert.match(line, /Moon 9 · Return Path · Day 13 · Pattern Day 237/);
  assert.match(line, /285 Hz/);
  assert.match(line, /Golden/);
  assert.match(line, /Tap Today/);
});

test("the Day Out of Time stands honest: no Moon, no tone invented", () => {
  const line = Walk.lineFor("open", {
    ...STATE,
    day: {
      insideCountedYear: false,
      isDayOutOfTime: true,
      patternDay: null,
      moon: null,
      moonDay: null,
      moonName: null,
      toneHz: null,
      dayTurnHourName: null,
      seedIsDaySeed: false
    }
  });
  assert.match(line, /outside the count/);
  assert.doesNotMatch(line, /Hz/);
  assert.doesNotMatch(line, /Moon 9/);
});

test("the read line speaks the field's actual numbers, Ξ with its caption", () => {
  const line = Walk.lineFor("read", { ...STATE, sounding: true });
  assert.match(line, /Mode: Lattice/);
  assert.match(line, /Seed 2236\.33 — the day's own seed/);
  assert.match(line, /Carrier: 285 Hz, sounding/);
  assert.match(line, /Breath: Hold/);
  assert.match(line, /Ξ stands at 0\.82/);
  assert.match(line, /not a measurement of you/);
});

test("the read line invents nothing that does not stand", () => {
  const line = Walk.lineFor("read", { sparkName: null, day: null });
  assert.equal(line, "Here is the field as it stands.");
});

test("the seal line reads the whole of it back, and nothing seals before the press", () => {
  const line = Walk.lineFor("seal", STATE);
  assert.match(line, /Kind: Practice/);
  assert.match(line, /Your line: “Stand in the day\.”/);
  assert.match(line, /Nothing seals until you press Seal/);
  const empty = Walk.lineFor("seal", { ...STATE, intention: "" });
  assert.match(empty, /intention line stands empty/);
});

test("the run line keeps the sound the keeper's act", () => {
  assert.match(Walk.lineFor("run", STATE), /yours to start, never mine/);
  assert.match(
    Walk.lineFor("run", { ...STATE, sounding: true }),
    /The carrier is sounding — 285 Hz/
  );
});

/* ── 2. The layer, in a fake-DOM harness ─────────────────── */

class FakeEl {
  constructor(tag) {
    this.tagName = String(tag || "div").toUpperCase();
    this.children = [];
    this.parent = null;
    this.textContent = "";
    this.hidden = false;
    this.value = "";
    this.id = "";
    this.listeners = {};
    this.attrs = {};
    this._classes = new Set();
    const self = this;
    this.classList = {
      add(...cs) { for (const c of cs) self._classes.add(c); },
      remove(...cs) { for (const c of cs) self._classes.delete(c); },
      contains(c) { return self._classes.has(c); }
    };
  }
  get className() { return [...this._classes].join(" "); }
  set className(v) {
    this._classes = new Set(String(v || "").split(/\s+/).filter(Boolean));
  }
  setAttribute(k, v) { this.attrs[k] = v; }
  appendChild(c) {
    if (c.parent) c.parent.children = c.parent.children.filter((x) => x !== c);
    c.parent = this;
    this.children.push(c);
    return c;
  }
  append(...kids) { for (const k of kids) this.appendChild(k); }
  insertBefore(c, ref) {
    if (c.parent) c.parent.children = c.parent.children.filter((x) => x !== c);
    c.parent = this;
    const i = ref ? this.children.indexOf(ref) : -1;
    if (i >= 0) this.children.splice(i, 0, c);
    else this.children.push(c);
    return c;
  }
  get firstChild() { return this.children[0] || null; }
  matches(sel) {
    if (sel.startsWith(".")) return this._classes.has(sel.slice(1));
    if (sel.startsWith("#")) return this.id === sel.slice(1);
    const [tag, cls] = sel.split(".");
    if (this.tagName !== tag.toUpperCase()) return false;
    return cls ? this._classes.has(cls) : true;
  }
  closest(sel) {
    let el = this;
    while (el) {
      if (el.matches && el.matches(sel)) return el;
      el = el.parent;
    }
    return null;
  }
  querySelector(sel) {
    for (const c of this.children) {
      if (c.matches(sel)) return c;
      const hit = c.querySelector(sel);
      if (hit) return hit;
    }
    return null;
  }
  addEventListener(type, fn) { (this.listeners[type] ||= []).push(fn); }
  fire(type) {
    const event = { target: this, preventDefault() {} };
    let el = this;
    while (el) {
      for (const fn of el.listeners[type] || []) fn(event);
      el = el.parent;
    }
  }
  scrollIntoView() {}
}

function bootLayer({ withCore = true } = {}) {
  const byId = new Map();
  const el = (tag, id, cls) => {
    const e = new FakeEl(tag);
    if (id) { e.id = id; byId.set(id, e); }
    if (cls) e.className = cls;
    return e;
  };

  const article = el("article");
  const stageCard = el("div", null, "card col-8");
  const stage = el("div", null, "stage");
  const trace = el("canvas", "trace");
  const hudBreath = el("span", "hudBreath", "chip");
  hudBreath.textContent = "Breath: Hold";
  stage.append(trace, hudBreath);

  const grid = el("div", null, "control-grid");
  const modeLabel = el("label", null, "span-3");
  const visMode = el("select", "visMode");
  visMode.options = [{ textContent: "Flow" }, { textContent: "Lattice" }];
  visMode.selectedIndex = 1;
  visMode.value = "1";
  modeLabel.append(visMode);
  const rmnLine = el("input", "rmnLine", "lab-input span-12");
  rmnLine.value = "Stand in the day.";
  const btnRow = el("div", null, "span-12 lab-row");
  const autoRun = el("button", "autoRun");
  const rmnSeal = el("button", "rmnSeal");
  btnRow.append(autoRun, rmnSeal);
  const sealFields = el("div", null, "span-12 lab-row manifest-seal-fields");
  const mpKind = el("select", "mpKind");
  mpKind.options = [{ textContent: "Practice" }];
  mpKind.selectedIndex = 0;
  mpKind.value = "practice";
  sealFields.append(mpKind);
  const mpSealStatus = el("p", "mpSealStatus");
  grid.append(modeLabel, rmnLine, btnRow, sealFields, mpSealStatus);
  stageCard.append(stage, grid);

  const aside = el("aside", null, "card col-4");
  const freqPanel = el("div", null, "freq-panel");
  const readout = el("div", null, "freq-readout");
  const freqValue = el("strong", "freqValue");
  freqValue.textContent = "285";
  const toneNow = el("span", "toneNow");
  toneNow.textContent = "stopped";
  readout.append(freqValue, toneNow);
  const freqLabel = el("label");
  const freqSlider = el("input", "freqSlider");
  freqSlider.value = "285";
  freqLabel.append(freqSlider);
  const playRow = el("div", null, "lab-row");
  const freqInput = el("input", "freqInput");
  const playFreq = el("button", "playFreq");
  const stopFreq = el("button", "stopFreq");
  playRow.append(freqInput, playFreq, stopFreq);
  const freqGrid = el("div", null, "freq-grid");
  freqPanel.append(readout, freqLabel, playRow, freqGrid);
  aside.append(freqPanel);
  article.append(stageCard, aside);

  /* The console's own roads, as the page wires them: Play sounds
     the carrier; the keeper's press on Seal is counted, never
     fired by the walk. */
  let sealPresses = 0;
  playFreq.addEventListener("click", () => {
    toneNow.textContent = "285 Hz active";
  });
  rmnSeal.addEventListener("click", () => { sealPresses += 1; });

  const docListeners = {};
  const store = new Map();
  store.set("sof.spark.v1", JSON.stringify({ seed: "spark1-fixture" }));
  const documentFake = {
    readyState: "complete",
    getElementById: (id) => byId.get(id) || null,
    createElement: (tag) => new FakeEl(tag),
    addEventListener(type, fn) { (docListeners[type] ||= []).push(fn); },
    fire(type) { for (const fn of docListeners[type] || []) fn({}); }
  };

  const ctx = {
    console, setTimeout, clearTimeout, Date, JSON, Promise,
    document: documentFake,
    matchMedia: () => ({ matches: true }), // reduced motion: no smooth scroll
    localStorage: {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v))
    },
    SparkCompanion: {
      STORAGE_KEY: "sof.spark.v1",
      parseSeed: (s) => (s ? { seed: s } : null),
      generate: (seed) => ({ name: "Luor", seed }),
      renderSVG: () => "<svg data-fixture-spark></svg>",
      revealsFor: () => ({ revealed: [] }),
      wrapFor: () => null
    },
    CodexManifestPractice: {
      readConsoleState: () => ({
        intention: rmnLine.value,
        carriers: /active/.test(toneNow.textContent) ? [285] : [],
        visualMode: {
          value: visMode.value,
          label: visMode.options[visMode.selectedIndex].textContent
        },
        seed: 2236.33,
        xi: 0.82,
        sessionKind: mpKind.value,
        dayField: null,
        breathPattern: null
      })
    },
    __sofVisualFieldDay: () => ({ ...DAY })
  };
  ctx.window = ctx;
  ctx.globalThis = ctx;
  vm.createContext(ctx);
  if (withCore) {
    vm.runInContext(read("assets/js/visual-field-walk-core.js"), ctx);
  }
  vm.runInContext(read("assets/js/visual-field-walk.js"), ctx);

  const panel = stageCard.querySelector(".vfw-panel") || aside.querySelector(".vfw-panel");
  const findBtn = (text) => {
    const walk = (e) => {
      if (e.tagName === "BUTTON" && e.textContent === text) return e;
      for (const c of e.children) { const hit = walk(c); if (hit) return hit; }
      return null;
    };
    return walk(article);
  };
  return {
    article, stageCard, grid, aside, freqPanel, panel,
    visMode, playFreq, stopFreq, rmnSeal, autoRun, freqInput,
    modeLabel, freqLabel, freqGrid, readout, playRow, btnRow,
    sealFields, mpSealStatus,
    line: () => panel.querySelector(".vfw-line"),
    goOn: () => findBtn("Go on") || findBtn("To the seal"),
    back: () => findBtn("Back"),
    everything: () => findBtn("Show me everything"),
    walkBtn: () => findBtn("Walk with my Spark"),
    sealPresses: () => sealPresses,
    fireRecordsChanged: () => documentFake.fire("sof:life-atlas-records-changed")
  };
}

const tick = (ms) => new Promise((r) => setTimeout(r, ms));

test("the walk driven end to end through the real controls: open → seal", async () => {
  const h = bootLayer();

  /* Entry: the wall is folded, the Spark stands and names the day. */
  assert.equal(h.grid.hidden, true, "the control grid is folded at entry");
  assert.equal(h.aside.hidden, true, "the carrier card is folded at entry");
  assert.ok(h.panel, "the walk panel stands");
  assert.match(h.line().textContent, /I'm Luor/);
  assert.match(h.line().textContent, /Pattern Day 237/);

  /* Choose: only the mode select stands in the unfolded grid. */
  h.goOn().fire("click");
  assert.equal(h.grid.hidden, false);
  assert.ok(h.grid.classList.contains("vfw-step"));
  assert.ok(h.modeLabel.classList.contains("vfw-target"), "the mode is the step's control");
  assert.match(h.line().textContent, /It stands on Lattice/);
  h.visMode.selectedIndex = 0;
  h.visMode.fire("change");
  assert.match(h.line().textContent, /It stands on Flow/, "the Spark reads the real choice back");

  /* Carrier: the aside stands, readout + slider + tones revealed. */
  h.goOn().fire("click");
  assert.equal(h.aside.hidden, false);
  assert.ok(h.readout.classList.contains("vfw-target"));
  assert.ok(h.freqLabel.classList.contains("vfw-target"));
  assert.ok(h.freqGrid.classList.contains("vfw-target"));
  assert.match(h.line().textContent, /carrier stands at 285 Hz/);

  /* Run: only Play/Stop stand in their row; the press is the keeper's. */
  h.goOn().fire("click");
  assert.ok(h.playRow.classList.contains("vfw-btn-row"));
  assert.ok(h.playFreq.classList.contains("vfw-target-btn"));
  assert.ok(!h.freqInput.classList.contains("vfw-target-btn"), "the number box stays folded");
  assert.match(h.line().textContent, /yours to start, never mine/);
  h.playFreq.fire("click");
  await tick(90);
  assert.match(h.line().textContent, /The carrier is sounding — 285 Hz/);

  /* Read: everything folds; the numbers speak, Ξ captioned. */
  h.goOn().fire("click");
  assert.equal(h.grid.hidden, true);
  assert.equal(h.aside.hidden, true);
  assert.match(h.line().textContent, /Mode: Flow/);
  assert.match(h.line().textContent, /Ξ stands at 0\.82/);
  assert.match(h.line().textContent, /not a measurement of you/);

  /* Seal: the seal group stands; nothing has sealed yet. */
  h.goOn().fire("click");
  assert.equal(h.grid.hidden, false);
  assert.ok(h.btnRow.classList.contains("vfw-btn-row"));
  assert.ok(h.rmnSeal.classList.contains("vfw-target-btn"));
  assert.ok(!h.autoRun.classList.contains("vfw-target-btn"), "Auto-Pilot stays folded");
  assert.match(h.line().textContent, /Nothing seals until you press Seal/);
  assert.equal(h.sealPresses(), 0, "the walk itself never seals");

  /* The keeper's own press seals; the record landing closes the walk. */
  h.rmnSeal.fire("click");
  assert.equal(h.sealPresses(), 1, "the real Seal button took the press");
  h.fireRecordsChanged();
  assert.match(h.line().textContent, /Sealed, and witnessed/);
  assert.equal(h.grid.hidden, true, "the walk folds behind the seal");
});

test("the everything road unfolds the whole instrument, unchanged", () => {
  const h = bootLayer();
  h.everything().fire("click");
  assert.equal(h.grid.hidden, false);
  assert.equal(h.freqPanel.hidden, false);
  assert.equal(h.aside.hidden, false);
  assert.ok(!h.grid.classList.contains("vfw-step"), "no step folding remains");
  assert.ok(!h.modeLabel.classList.contains("vfw-target"), "no control stays singled out");
  assert.equal(h.panel.hidden, true, "the walk folds to its return bar");
  h.walkBtn().fire("click");
  assert.equal(h.panel.hidden, false, "the walk returns on its plain road");
  assert.equal(h.grid.hidden, true, "and the wall folds again behind it");
});

test("fail-open: without the walk core, nothing is folded", () => {
  const h = bootLayer({ withCore: false });
  assert.equal(h.grid.hidden, false);
  assert.equal(h.aside.hidden, false);
  assert.equal(h.panel, null, "no panel stands");
});

test("the page carries the walk: core, layer, and styles on teach.html", () => {
  const page = read("teach.html");
  assert.match(page, /visual-field-walk-core\.js\?v=20261209-vfw1/);
  assert.match(page, /visual-field-walk\.js\?v=20261209-vfw1/);
  assert.match(page, /visual-field-walk\.css\?v=20261209-vfw1/);
  const layer = read("assets/js/visual-field-walk.js");
  assert.ok(!/localStorage\.setItem\([^)]*spark/i.test(layer), "the walk never writes a Spark record");
  assert.ok(!layer.includes("rmnSeal.click"), "the walk never presses Seal itself");
});
