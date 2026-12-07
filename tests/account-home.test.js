"use strict";
/*
 * The account home (Dec 3, 2026, Aaron's word: the web
 * account must look like a legitimate professional game
 * account — "a very obvious wallet… everything should
 * be stylized so people know what they're looking at,
 * not just text boxes").
 *
 * These pins hold the new signed-in face: the Spark
 * presented as itself, the Ember wallet with its mark,
 * balance and statement, the carried things shown as
 * things (goods as tiles, cards as cards, honours as
 * honours), the passport in its own plate, and the
 * standing controls dressed as Account settings. The
 * module is presentation only — the behaviour pins drive
 * its pure views with the real record and companion
 * modules, and the wallet's numbers are the ledger's
 * own (emberBalance over the record's events), never a
 * second counting.
 */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const page = fs.readFileSync(
  path.join(__dirname, "..", "docs", "account.html"), "utf8");
const Home = require("../docs/assets/js/spark-account-home.js");
const Whole = require("../docs/assets/js/spark-whole-record.js");
const Core = require("../docs/assets/js/spark-companion.js");

const signedIn = page.slice(
  page.indexOf('id="signed-in"'), page.indexOf("Bring your Spark from the app"));

test("the account home stands inside the signed-in block, before the settings", () => {
  const home = signedIn.indexOf('id="acct-home"');
  const settings = signedIn.indexOf('id="acct-home-settings"');
  assert.ok(home > -1 && settings > home,
    "the home stands, and the settings room follows it");
  for (const id of ["acct-home-spark", "acct-home-wallet", "acct-home-carries",
    "acct-home-passport", "acct-wallet-balance", "acct-home-passport-code",
    "acct-home-spark-body", "acct-home-wallet-body", "acct-home-carries-body"]) {
    assert.ok(signedIn.includes(`id="${id}"`), `the room stands: ${id}`);
  }
  assert.ok(page.includes("spark-account-home.js?v=20261203-1"),
    "the home's painter is loaded");
  assert.ok(page.includes("account-home.css?v=20261203-1"),
    "the home's dress is loaded");
});

test("the wallet is obvious on the page's face: mark, balance, and what Ember is", () => {
  assert.ok(signedIn.includes("Ember wallet"), "the wallet is named");
  assert.ok(signedIn.includes('class="acct-wallet-mark"'), "the ember mark stands");
  assert.ok(signedIn.includes("They are never\n            bought, and never sold.") ||
    signedIn.includes("never bought, and never sold"),
    "the plain line says what Ember is and is not");
});

test("the passport stands in its own plate, with the road to the passport door", () => {
  assert.ok(signedIn.includes("acct-home-passport-plate"),
    "the passport has a plate of its own");
  assert.ok(signedIn.includes("keep it\n            like a key") ||
    signedIn.includes("like a key"),
    "the plate says what the code is, plainly");
  assert.ok(signedIn.includes("./companions.html#spark-passport"),
    "the passport door is named from the account home");
});

/* ------------------------- behaviour ------------------------- */

function aRecord() {
  const seed = Core.makeSeed({ moon: 8, patternDay: 223, kindIndex: 5, nonce: "lu0r223x" });
  const record = Core.recordFromPassport({ seed, name: "Luor" }, "2026-11-24");
  const rec = {
    passportCode: Core.passportCodeFor(record),
    wardrobe: { hat: "ember-cap", glow: "candle-glow" },
    goods: { "the-wayfarers-lantern": "purchased", "petal-drift": "gifted" },
    dress: {},
    cards: { "first-card": "earned", "moon-08": "earned" },
    honours: ["ember-cap", "candle-glow"],
    team: [],
    embers: ["w230", "c230", "p229a", "g229a", "v3-12", "s230-x7k2:10"],
    voice: null, versionMark: null, preserved: [],
  };
  return { rec, record };
}

test("the wallet view: the balance is the ledger's own, and the statement speaks plainly", () => {
  const { rec } = aRecord();
  const view = Home.walletView(rec, Whole, 8);
  assert.equal(view.balance, Whole.emberBalance(rec.embers),
    "the wallet shows emberBalance's number, not a second counting");
  assert.equal(view.balance, 20,
    "counted in tenths since the port learned the game's count (Dec 7, 2026): 2.0 Embers");
  assert.equal(view.debt, false);
  const labels = view.recent.map((l) => l.label);
  assert.ok(labels.includes("Witnessed Pattern Day 230"));
  assert.ok(labels.includes("Closed Pattern Day 230"));
  assert.ok(labels.includes("Practice — Pattern Day 229"));
  assert.ok(labels.includes("Garden witness — Pattern Day 229"));
  assert.ok(labels.includes("The game — World 3, place 12"));
  assert.ok(view.recent.some((l) => l.amount === -100 &&
    /Spent on things for your Spark/.test(l.label)), "the spend stands as a spend");
  assert.equal(view.recent[0].label, "The game — World 3, place 12",
    "the most recent movement stands first");
});

test("the wallet view: debt is a state the words name, and a year anchor folds", () => {
  const debt = Home.walletView({ embers: ["s100-ab12:50"] }, Whole, 8);
  assert.equal(debt.balance, -500, "a 50-Ember spend, counted in tenths");
  assert.equal(debt.debt, true);
  const folded = Home.walletView({ embers: ["w100", "y2:41"] }, Whole, 8);
  assert.equal(folded.folded, true);
  assert.equal(folded.balance, 410,
    "with an anchor standing, the day's events are not counted twice");
});

test("the carries view: goods, cards, honours and the wardrobe wear their names", () => {
  const { rec } = aRecord();
  const catalogue = {
    "the-wayfarers-lantern": { name: "The Wayfarer's Lantern", does: "A small brass lantern hangs at your Spark's side." },
  };
  const moons = ["Seed Flame", "Root Waters", "Breath Gate", "Stone Witness",
    "Living Word", "Fire Trial", "Crown Balance", "Deep Mirror"];
  const view = Home.carriesView(rec, catalogue, (n) => moons[n - 1]);
  const lantern = view.goods.find((g) => g.id === "the-wayfarers-lantern");
  assert.equal(lantern.name, "The Wayfarer's Lantern");
  assert.equal(lantern.originWord, "Bought");
  const drift = view.goods.find((g) => g.id === "petal-drift");
  assert.equal(drift.name, "petal-drift",
    "a good the catalogue does not know stands under its own id, never renamed");
  assert.equal(drift.originWord, "Gifted");
  assert.equal(view.cards[0].name, "The First Card");
  assert.equal(view.cards[0].first, true);
  assert.equal(view.cards[1].name, "Deep Mirror — Moon Card");
  assert.deepEqual(view.honours.map((h) => h.name), ["Ember Cap", "Candle Glow"]);
  assert.deepEqual(view.wardrobe.map((w) => `${w.slotName}: ${w.name}`),
    ["Hat: Ember Cap", "Glow: Candle Glow"]);
});

test("the Spark view: name, kind, and the born day read from its own passport", () => {
  const { rec, record } = aRecord();
  const parsed = Core.parsePassportCode(rec.passportCode);
  parsed.seedParts = Core.parseSeed(parsed.seed);
  const view = Home.sparkView(rec, parsed, record);
  assert.equal(view.kindName, "Light");
  assert.match(view.kindLine, /^Light Spark — bright/);
  assert.equal(view.bornLine, "Born of its seed on Pattern Day 223, Moon 8");
});

test("an empty record paints an empty purse and no carries — nothing invented", () => {
  const wallet = Home.walletView({ embers: [] }, Whole, 8);
  assert.equal(wallet.balance, 0);
  assert.equal(wallet.count, 0);
  const carries = Home.carriesView({}, {}, () => null);
  assert.deepEqual(carries.goods, []);
  assert.deepEqual(carries.cards, []);
  assert.deepEqual(carries.honours, []);
});
