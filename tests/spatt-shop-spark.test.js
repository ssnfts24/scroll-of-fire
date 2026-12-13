"use strict";
/*
 * The shop page's Spark, as a visitor meets him (Dec 13,
 * 2026, Aaron's defect report from his own live shop):
 * "He's not live on the online page though how I asked.
 * And this box shouldn't pop up unless someone sets it
 * up. Someone can just click on the spark."
 *
 * Two defects, one root: the page's opening (openAct)
 * opened the pool and spoke the greeting on EVERY load,
 * unasked — and a pool standing open is exactly what the
 * seat's standing roam refuses to move under, so the
 * Spark stood still behind his own open box.
 *
 * Pinned here, by running the served engine itself in a
 * stubbed room:
 *  - on arrival the pool is closed and nothing is
 *    spoken unasked, under every opening;
 *  - while the visitor is quiet the Spark roams on his
 *    own beat (the liveliness Aaron asked for);
 *  - a tap on the Spark himself opens the conversation
 *    and speaks the greeting; a second tap closes it
 *    and the page stands untouched;
 *  - the walk is a choice inside the conversation: its
 *    Next/Rest row stands only while a walk runs, and
 *    no button outside the pool can open it.
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";

const core = await import("../netlify/functions/lib/spatt-host-core.mjs");
const { createSpattDouble } = await import("../netlify/functions/lib/spatt-host-store-double.mjs");

const KEY = "spatt-pub-fixture-key-0001";
const AT = "2026-12-13T00:05:00.000Z";
const CTX = { houseKeyOk: true, at: AT };
const PAGE = "<!doctype html><html><head><title>x</title></head><body><main><h1>Marta's Pottery</h1><p>Clay goods, made by hand.</p></main></body></html>";
const GREET = "Hello, and welcome to Marta's Pottery.";
const SEASON = "Moon 9, Return Path, stands over the table.";

async function servedPage(opening) {
  const store = createSpattDouble();
  await core.handleSpatt(store, "founding-add", { name: "martas-pottery" }, CTX);
  await core.handleSpatt(store, "claim", { slug: "martas-pottery", display: "Marta's Pottery", sparkName: "Pell", line: "Clay goods.", key: KEY }, CTX);
  const fields = {
    display: "Marta's Pottery", sparkName: "Pell", line: "Clay goods.",
    greeting: GREET, seasonLine: SEASON, opening,
    goods: [
      { name: "Clay Mug", line: "Hand thrown.", price: "$25.00" },
      { name: "Clay Vase", line: "Stoneware.", price: "$40.00" },
    ],
  };
  const pub = await core.handleSpatt(store, "publish", { slug: "martas-pottery", key: KEY, html: PAGE, fields }, CTX);
  assert.equal(pub.json.ok, true, pub.json.words);
  return (await core.serveShop(store, "martas-pottery")).html;
}

function engineSource(html) {
  const blocks = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  const eng = blocks.find((b) => b.includes("gateOrb") && b.includes("openAct"));
  assert.ok(eng, "the served page carries the seat's engine");
  return eng;
}

/* A stubbed room: just enough of a browser for the real
   served engine to live in, with a clock the test turns
   by hand. */
function runEngine(html) {
  let now = 1000000;
  let seq = 0;
  const timers = [];
  const later = (fn, ms, every) => { const t = { id: ++seq, at: now + (ms || 0), fn, every: every || 0, dead: false }; timers.push(t); return t.id; };
  const kill = (id) => { for (const t of timers) if (t.id === id) t.dead = true; };
  function advance(ms) {
    const end = now + ms;
    for (;;) {
      const due = timers.filter((t) => !t.dead && t.at <= end).sort((a, b) => a.at - b.at || a.id - b.id)[0];
      if (!due) break;
      now = due.at;
      if (due.every) due.at = now + due.every; else due.dead = true;
      due.fn();
    }
    now = end;
  }
  function makeEl(id) {
    const el = {
      id, style: {}, textContent: "", value: "", hidden: false,
      offsetLeft: 12, offsetTop: 8, offsetWidth: 76,
      listeners: {},
      classList: {
        _s: new Set(),
        add(c) { this._s.add(c); },
        remove(c) { this._s.delete(c); },
        contains(c) { return this._s.has(c); },
        toggle(c, f) { if (f === undefined) { this._s.has(c) ? this._s.delete(c) : this._s.add(c); } else if (f) this._s.add(c); else this._s.delete(c); },
      },
      addEventListener(ev, fn) { (this.listeners[ev] ||= []).push(fn); },
      getBoundingClientRect() { return { left: 12, top: 8, right: 88, bottom: 84, width: 76, height: 76 }; },
      scrollIntoView() {},
      closest() { return null; },
      click() { for (const f of this.listeners.click || []) f({ preventDefault() {} }); },
    };
    return el;
  }
  const els = {};
  const body = makeEl("__body");
  const seller = makeEl("__seller");
  const cards = ["Clay Mug, hand thrown, $25.00", "Clay Vase, stoneware, $40.00"].map((text, i) => {
    const c = makeEl("__card" + i);
    c.textContent = text;
    c.getBoundingClientRect = () => ({ left: 40, top: 300 + i * 220, right: 350, bottom: 500 + i * 220, width: 310, height: 200 });
    return c;
  });
  const documentStub = {
    readyState: "complete",
    visibilityState: "visible",
    body,
    getElementById(id) { return id === "gateReportForm" ? null : (els[id] ||= makeEl(id)); },
    querySelectorAll(sel) { return sel === ".wcard" ? cards : []; },
    querySelector(sel) { return sel === ".gate-seller" ? seller : null; },
    addEventListener() {},
    elementFromPoint() { return { closest: () => null }; },
  };
  function FakeDate() { return { getHours: () => 12 }; }
  FakeDate.now = () => now;
  const sandbox = {
    window: { matchMedia: () => ({ matches: false }), addEventListener() {} },
    matchMedia: () => ({ matches: false }),
    document: documentStub,
    setTimeout: (fn, ms) => later(fn, ms, 0),
    setInterval: (fn, ms) => later(fn, ms, ms || 0),
    clearTimeout: kill,
    clearInterval: kill,
    Date: FakeDate,
    innerWidth: 390,
    innerHeight: 844,
    localStorage: { getItem: () => null, setItem: () => {} },
    console,
  };
  vm.createContext(sandbox);
  vm.runInContext(engineSource(html), sandbox);
  return { els, body, advance, el: (id) => documentStub.getElementById(id) };
}

for (const opening of ["first-light", "the-turning", "heralds-arrival", "the-market-opens"]) {
  test("arrival (" + opening + "): the pool stands closed and nothing is spoken unasked", async () => {
    const room = runEngine(await servedPage(opening));
    room.advance(30000);
    assert.equal(room.el("gatePool").classList.contains("on"), false, "the pool never opens on arrival");
    assert.equal(room.body.classList.contains("gate-pool-on"), false, "the page is never dimmed for an unasked box");
    assert.equal(room.el("gatePoolLine").textContent, "", "nothing is spoken unasked");
  });
}

test("while the visitor is quiet, the Spark roams on his own beat", async () => {
  const room = runEngine(await servedPage("first-light"));
  room.advance(45000);
  const orb = room.el("gateOrb");
  assert.equal(orb.classList.contains("travelling"), true, "the Spark has left his dock on his own");
  assert.equal(orb.style.position, "fixed", "he travels the page, subtly active");
  assert.equal(room.el("gatePool").classList.contains("on"), false, "and the pool stayed closed while he roamed");
});

test("a tap on the Spark opens the conversation; a second tap closes it, page untouched", async () => {
  const room = runEngine(await servedPage("the-turning"));
  room.advance(5000);
  const orb = room.el("gateOrb");
  orb.click();
  assert.equal(room.el("gatePool").classList.contains("on"), true, "the tap opens the pool");
  assert.equal(room.el("gatePoolLine").textContent, GREET, "and he speaks his greeting");
  orb.click();
  assert.equal(room.el("gatePool").classList.contains("on"), false, "the second tap closes it");
  assert.equal(room.body.classList.contains("gate-pool-on"), false, "the dim lifts with it");
  room.advance(30000);
  assert.equal(orb.classList.contains("travelling"), true, "and he takes up his roam again");
});

test("the walk is a choice inside the conversation, and its row stands only while it runs", async () => {
  const html = await servedPage("first-light");
  assert.ok(!html.includes('id="gateWalkBtn"'), "no walk button stands outside the conversation to open it");
  assert.ok(html.includes('id="gatePoolWalkBtn"'), "the walk is offered inside the pool");
  assert.ok(/id="gatePoolRow" hidden/.test(html), "the Next/Rest row starts put away");
  const room = runEngine(html);
  room.advance(3000);
  const orb = room.el("gateOrb");
  orb.click();
  assert.equal(room.el("gatePoolRow").hidden, true, "with the pool open and no walk running, Next/Rest stay put away");
  assert.equal(room.el("gatePoolWalkRow").hidden, false, "the walk choice stands in the conversation");
  room.el("gatePoolWalkBtn").click();
  assert.equal(room.el("gatePoolRow").hidden, false, "once the walk runs, Next/Rest stand");
  assert.equal(room.el("gatePoolWalkRow").hidden, true, "and the choice gives way to them");
  room.advance(600);
  assert.equal(room.el("gatePoolLine").textContent, GREET, "the walk opens with his greeting at his seat");
  for (let i = 0; i < 4; i++) { room.el("gateNextBtn").click(); room.advance(600); }
  assert.match(room.el("gatePoolLine").textContent, /whole walk/, "the walk ends with its closing line");
  assert.equal(room.el("gatePoolRow").hidden, true, "and its row is put away again");
  room.el("gatePoolWalkBtn").click();
  room.advance(600);
  room.el("gateRestBtn").click();
  assert.equal(room.el("gatePool").classList.contains("on"), false, "Rest now closes the pool and ends the walk");
});

/* The fold-in (Dec 13, 2026, the live diagnosis of
   Aaron's "my Spark is not showing up online"): the
   serve stood complete; the seat stood at the foot of
   a long goods stage (his kept seatPlace is "table"),
   and the engine's flights took raw rects with no
   viewport in them, so the orb could stand off-screen
   while its pool showed. Pinned here: the seat stands
   before the goods stage on a dressed serve, the
   flight home scrolls an off-screen dock into view and
   lands inside the viewport, and the opening no longer
   waits on the window load event. */

const LONGPAGE = "<!doctype html><html><head><title>x</title></head><body><main>"
  + "<h1 class=\"shopname\">Marta's Pottery</h1><p class=\"greetline\">Clay goods, made by hand.</p>"
  + "<div id=\"stage\">"
  + Array.from({ length: 24 }, (_, i) => "<div class=\"wcard\"><h3>Clay Piece " + (i + 1) + "</h3><p>Hand thrown, glazed, and heavy enough to stand a long page between the greeting and the seat.</p></div>").join("")
  + "</div>"
  + "<div class=\"sparkseat\" id=\"wSeat\"><span class=\"wface\">F</span><span class=\"wname\">Pell</span><h3>Pell</h3></div>"
  + "</main></body></html>";

async function servedLongPage() {
  const store = createSpattDouble();
  await core.handleSpatt(store, "founding-add", { name: "martas-pottery" }, CTX);
  await core.handleSpatt(store, "claim", { slug: "martas-pottery", display: "Marta's Pottery", sparkName: "Pell", line: "Clay goods.", key: KEY }, CTX);
  const fields = {
    display: "Marta's Pottery", sparkName: "Pell", line: "Clay goods.",
    greeting: GREET, seasonLine: SEASON, opening: "the-turning", seatPlace: "table",
    goods: [
      { name: "Clay Mug", line: "Hand thrown.", price: "$25.00" },
      { name: "Clay Vase", line: "Stoneware.", price: "$40.00" },
    ],
  };
  const pub = await core.handleSpatt(store, "publish", { slug: "martas-pottery", key: KEY, html: LONGPAGE, fields }, CTX);
  assert.equal(pub.json.ok, true, pub.json.words);
  return (await core.serveShop(store, "martas-pottery")).html;
}

test("placement: with seatPlace 'table' and a long goods stage, the living seat stands before the stage", async () => {
  const html = await servedLongPage();
  const seatAt = html.indexOf('id="gateSeat"');
  const stageAt = html.indexOf('<div id="stage">');
  assert.ok(seatAt >= 0, "the seat stands on the dressed page");
  assert.ok(stageAt >= 0, "the goods stage stands on the dressed page");
  assert.ok(seatAt < stageAt, "the seat stands before the goods stage, in the first screen's reach");
});

test("geometry: the flight home scrolls an off-screen dock into view and lands inside the viewport", async () => {
  const room = runEngine(await servedPage("first-light"));
  room.advance(20000);
  const orb = room.el("gateOrb");
  assert.equal(orb.classList.contains("travelling"), true, "the Spark is out on his roam");
  const dockEl = room.el("gateDock");
  let dockRect = { left: 12, top: 5000, right: 88, bottom: 5076, width: 76, height: 76 };
  dockEl.getBoundingClientRect = () => dockRect;
  dockEl.scrollIntoView = () => { dockRect = { left: 12, top: 300, right: 88, bottom: 376, width: 76, height: 76 }; };
  orb.click();
  assert.equal(room.el("gatePool").classList.contains("on"), true, "the tap opens the pool");
  orb.click();
  assert.equal(room.el("gatePool").classList.contains("on"), false, "the second tap closes it");
  room.advance(500);
  assert.equal(orb.style.top, "300px", "he flies to the dock the scroll brought into view, not to its off-screen place");
  room.advance(2000);
  assert.equal(orb.classList.contains("travelling"), false, "and he docks");
  assert.equal(orb.style.position, "absolute", "docked at his seat, in the page");
});

test("the opening runs early: on DOMContentLoaded, never on the window load event", async () => {
  const eng = engineSource(await servedPage("first-light"));
  assert.ok(eng.includes("DOMContentLoaded"), "the opening is bound to DOMContentLoaded");
  assert.ok(!eng.includes("addEventListener('load',openAct)"), "the opening no longer waits for the whole page to load");
});
