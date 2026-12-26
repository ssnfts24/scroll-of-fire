/*
 * Site surge H1 (Dec 25, 2026) — the content and school pages raised.
 *
 * Two working forms struck, both pinned here by running the shipped
 * modules themselves, not by trusting their text:
 *
 *  1. Methods: the "How a date becomes a Pattern Day" card gains the
 *     converter its own prose describes. The module is run against the
 *     canonical PatternCalendar stack and must reproduce the fixtures
 *     printed on the page itself (April 17, 2026 = Pattern Day 1;
 *     July 17, 2026 = Pattern Day 92; September 15, 2026 = Pattern
 *     Day 152) through the module's own call path.
 *
 *  2. Papers: the papers room gains a live filter over its cards.
 *     The module is run against a stub room built from the real
 *     page's card titles: a word narrows the room, a room heading
 *     whose papers have all narrowed away steps aside, and clearing
 *     the box restores the room whole.
 */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const ROOT = path.join(__dirname, "..");
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");

/* ---------- Methods: the converter ---------- */

function loadMethodsConverter() {
  const elements = {
    "meth-date": { value: "", listeners: {}, addEventListener(type, fn) { this.listeners[type] = fn; } },
    "meth-convert": { listeners: {}, addEventListener(type, fn) { this.listeners[type] = fn; } },
    "meth-result": { textContent: "" }
  };
  const RealDTF = Intl.DateTimeFormat;
  function UtcDTF(...args) {
    const inst = new RealDTF(...args);
    const real = inst.resolvedOptions.bind(inst);
    inst.resolvedOptions = () => ({ ...real(), timeZone: "UTC" });
    return inst;
  }
  UtcDTF.supportedLocalesOf = RealDTF.supportedLocalesOf;
  const sandbox = {
    console,
    Intl: { DateTimeFormat: UtcDTF },
    document: { getElementById: (id) => elements[id] || null }
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  for (const f of [
    "calendar/pattern-calendar-version.js",
    "calendar/pattern-calendar-data.js",
    "calendar/pattern-calendar-format.js",
    "calendar/pattern-calendar-boundary.js",
    "calendar/pattern-calendar.js",
    "methods-pattern-day.js"
  ]) {
    vm.runInContext(read(`docs/assets/js/${f}`), sandbox, { filename: f });
  }
  return elements;
}

test("methods: the converter stands wired on the page, after the calendar stack", () => {
  const html = read("docs/methods.html");
  assert.match(html, /id="meth-date"/, "the date input stands in the card");
  assert.match(html, /id="meth-convert"/, "the convert button stands in the card");
  assert.match(html, /id="meth-result"/, "the result line stands in the card");
  const engineAt = html.indexOf("pattern-calendar.js");
  const moduleAt = html.indexOf("methods-pattern-day.js");
  assert.ok(engineAt !== -1 && moduleAt > engineAt,
    "the converter module loads after the calendar engine it runs");
});

test("methods: the converter reproduces the page's own printed fixtures", () => {
  const elements = loadMethodsConverter();
  const run = (iso) => {
    elements["meth-date"].value = iso;
    elements["meth-convert"].listeners.click();
    return elements["meth-result"].textContent;
  };
  assert.match(run("2026-04-17"), /Pattern Day 1\b/, "the anchor date is Pattern Day 1");
  assert.match(run("2026-04-17"), /Moon 1, Seed Flame, Day 1/, "the anchor names Moon 1, Seed Flame, Day 1");
  assert.match(run("2026-07-17"), /Pattern Day 92\b/, "July 17, 2026 is Pattern Day 92, as the page prints");
  assert.match(run("2026-09-15"), /Pattern Day 152\b/, "September 15, 2026 is Pattern Day 152, as the page prints");
});

/* ---------- Papers: the room filter ---------- */

function loadPapersFilter() {
  const makeEl = (tagName, text, cls) => ({
    tagName,
    textContent: text,
    hidden: false,
    classList: { contains: (name) => (cls || "").split(" ").includes(name) }
  });
  const headingRooms = makeEl("H2", "The rooms and their papers");
  const cardSpark = makeEl("DIV", "The Spark: One Companion, Every Surface. The companion and the door.", "paper");
  const cardVault = makeEl("DIV", "Sparkept: The Vault That Never Phones Home. Secrets to keep.", "paper");
  const headingSeals = makeEl("H2", "How the seals are kept");
  const container = { children: [headingRooms, cardSpark, cardVault, headingSeals] };
  cardSpark.parentElement = container;
  cardVault.parentElement = container;
  const input = { value: "", listeners: {}, addEventListener(type, fn) { this.listeners[type] = fn; } };
  const count = { textContent: "" };
  const empty = { hidden: true };
  const byId = { "papers-search": input, "papers-count": count, "papers-empty": empty };
  const sandbox = {
    console,
    document: {
      getElementById: (id) => byId[id] || null,
      querySelectorAll: (sel) => (sel === ".paper" ? [cardSpark, cardVault] : [])
    }
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(read("docs/assets/js/papers-filter.js"), sandbox, { filename: "papers-filter.js" });
  return { input, count, empty, headingRooms, headingSeals, cardSpark, cardVault };
}

test("papers: the filter stands wired on the page", () => {
  const html = read("docs/papers.html");
  assert.match(html, /id="papers-search"/, "the search box stands in the room");
  assert.match(html, /id="papers-count"/, "the count line stands in the room");
  assert.match(html, /papers-filter\.js/, "the filter module is loaded");
  const cards = html.match(/class="paper"/g) || [];
  assert.ok(cards.length >= 20, `the room still carries its papers (${cards.length} cards)`);
});

test("papers: a word narrows the room, an emptied heading steps aside, clearing restores", () => {
  const room = loadPapersFilter();
  assert.equal(room.cardSpark.hidden, false, "the room stands whole on arrival");
  assert.match(room.count.textContent, /All 2 papers/, "the count speaks the whole room");

  room.input.value = "vault";
  room.input.listeners.input();
  assert.equal(room.cardVault.hidden, false, "the matching paper stands");
  assert.equal(room.cardSpark.hidden, true, "the other paper narrows away");
  assert.equal(room.headingRooms.hidden, false, "a heading with a standing paper stays");
  assert.match(room.count.textContent, /1 of 2 papers/, "the count speaks the narrowing");

  room.input.value = "no such word anywhere";
  room.input.listeners.input();
  assert.equal(room.headingRooms.hidden, true, "a heading whose papers all narrowed away steps aside");
  assert.equal(room.empty.hidden, false, "the empty line stands when nothing matches");

  room.input.value = "";
  room.input.listeners.input();
  assert.equal(room.cardSpark.hidden, false, "clearing restores the first paper");
  assert.equal(room.cardVault.hidden, false, "clearing restores the second paper");
  assert.equal(room.headingRooms.hidden, false, "clearing restores the heading");
  assert.equal(room.empty.hidden, true, "clearing puts the empty line away");
});
