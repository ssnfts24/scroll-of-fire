"use strict";
/*
 * The first-load face (Dec 11, 2026 — Aaron's report:
 * "When I first log in to my account online I see no
 * spark and no embers until I reload the page.").
 *
 * The cause, read from the code: the account home
 * subscribed ONCE to the dealer promise it found at
 * page load. On a first sign-in that promise was the
 * load-time sync, which had already settled
 * "signed-out" — no session existed yet. Sign-in then
 * kicked a second sync (SparkAccount.holdSession) whose
 * promise nobody held and whose landing nothing
 * announced, and the one repaint that did happen — the
 * signed-in block unhiding — ran before the record
 * arrived. So the home painted the still-empty device
 * ("No Spark stands on this device yet", a 0 balance)
 * and never painted again. A reload worked because the
 * session then existed from the start.
 *
 * These pins hold the repair:
 *  - the dealer TRACKS every sync: `ready` names the
 *    latest one, the state counts pending and settled,
 *    and each start and settle is announced on the
 *    window as "sof:spark-record-sync";
 *  - the home's paint mode is honest about the middle
 *    state: while the record is travelling the seat
 *    reads as loading and the wallet as counting —
 *    an unloaded seat is never painted as an empty
 *    seat, and an uncounted purse never as 0 Embers;
 *  - the page's static balance is "…", not 0, so even
 *    before any script paints, the wallet claims no
 *    number it has not counted.
 */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");
const Core = require(path.join(root, "docs/assets/js/spark-companion.js"));
const Whole = require(path.join(root, "docs/assets/js/spark-whole-record.js"));
const Home = require(path.join(root, "docs/assets/js/spark-account-home.js"));

const page = read("docs/account.html");

/* ---------------- the paint mode (pure) ---------------- */

test("paint mode: a standing record always paints, whatever the sync says", () => {
  assert.equal(Home.paintMode(true, { present: true, pending: true, settled: 0, sessionHeld: true }), "record");
  assert.equal(Home.paintMode(true, null), "record");
});

test("paint mode: while the record travels, the face waits — it does not empty", () => {
  assert.equal(
    Home.paintMode(false, { present: true, pending: true, settled: 1, sessionHeld: true }),
    "waiting", "a sync in flight is a travelling record");
  assert.equal(
    Home.paintMode(false, { present: true, pending: false, settled: 0, sessionHeld: true }),
    "waiting", "a held session whose first sync has not settled is still travelling");
});

test("paint mode: only a settled road may say the device holds nothing", () => {
  assert.equal(
    Home.paintMode(false, { present: true, pending: false, settled: 1, sessionHeld: true }),
    "settled", "a settled sync with no record is the honest empty");
  assert.equal(
    Home.paintMode(false, { present: true, pending: false, settled: 1, sessionHeld: false }),
    "settled", "signed out, nothing travels");
  assert.equal(Home.paintMode(false, null), "settled",
    "no dealer at all: the fail-soft road paints as it always has");
  assert.equal(
    Home.paintMode(false, { present: false, pending: false, settled: 0, sessionHeld: false }),
    "settled");
});

/* ---------------- the page's static face ---------------- */

test("the wallet's static balance claims no number before the ledger is read", () => {
  const m = /id="acct-wallet-balance">([^<]*)</.exec(page);
  assert.ok(m, "the balance span stands");
  assert.equal(m[1], "…", "the unpainted balance is an ellipsis, never a 0");
});

test("the home listens for the record's landing, and the dealer announces it", () => {
  const home = read("docs/assets/js/spark-account-home.js");
  assert.ok(home.includes('"sof:spark-record-sync"'),
    "the home repaints when a sync starts or settles");
  assert.ok(home.includes("Your Spark is on its way"),
    "the waiting seat speaks as loading, not as empty");
  assert.ok(home.includes("Counting your Embers"),
    "the waiting wallet speaks as counting, not as 0");
  const dealer = read("docs/assets/js/spark-account-record.js");
  assert.ok(dealer.includes('"sof:spark-record-sync"'),
    "the dealer announces its syncs");
});

/* ---------------- the dealer tracking ---------------- */

/* A sealed record for the door to hold: the fixture
 * Spark of the account-home suite, with an ember
 * ledger standing in it. */
function fixtureRecordText() {
  const seed = Core.makeSeed({ moon: 8, patternDay: 223, kindIndex: 5, nonce: "lu0r223x" });
  const record = Core.recordFromPassport({ seed, name: "Luor" }, "2026-11-24");
  const rec = {
    passportCode: Core.passportCodeFor(record),
    wardrobe: {}, goods: {}, dress: {}, cards: {}, honours: [], team: [],
    embers: ["w230", "c230"],
    voice: null, voiceProfile: null, versionMark: "2", preserved: [], seal: null,
  };
  return Whole.compose(Whole.withSeal(rec, Core), Core);
}

/* The dealer's world on the globals, after the manner
 * of the account-holds-the-spark seat: fake storage, a
 * fake door whose spark-get answer the test controls,
 * and a recording ear for the window's announcements. */
function dealerSeat({ getAnswer }) {
  const backing = new Map();
  const fakeStorage = {
    getItem: (k) => (backing.has(k) ? backing.get(k) : null),
    setItem: (k, v) => backing.set(k, String(v)),
    removeItem: (k) => backing.delete(k),
  };
  const events = [];
  const savedGlobals = {
    localStorage: globalThis.localStorage,
    fetch: globalThis.fetch,
    SparkAccount: globalThis.SparkAccount,
    SparkCompanion: globalThis.SparkCompanion,
    SparkWholeRecord: globalThis.SparkWholeRecord,
    dispatchEvent: globalThis.dispatchEvent,
  };
  globalThis.localStorage = fakeStorage;
  globalThis.SparkCompanion = Core;
  globalThis.SparkWholeRecord = Whole;
  globalThis.SparkAccount = {
    session: () => "session-double",
    accountId: () => "account-double",
    DOOR: "/.netlify/functions/accounts",
  };
  globalThis.dispatchEvent = (ev) => { events.push(ev); return true; };
  globalThis.fetch = (url, init) => {
    const body = JSON.parse(init.body);
    if (body.action === "spark-get") return getAnswer();
    if (body.action === "spark-save") {
      return Promise.resolve({ ok: true, json: () => Promise.resolve({ ok: true }) });
    }
    return Promise.resolve({ ok: false, json: () => Promise.resolve({ ok: false }) });
  };
  const dealerPath = path.join(root, "docs/assets/js/spark-account-record.js");
  delete require.cache[require.resolve(dealerPath)];
  const dealer = require(dealerPath);
  return {
    dealer, backing, events,
    restore() {
      for (const [k, v] of Object.entries(savedGlobals)) {
        if (v === undefined) delete globalThis[k];
        else globalThis[k] = v;
      }
    },
  };
}

test("dealer: ready names the LATEST sync — a sign-in sync is held, not orphaned", async () => {
  const text = fixtureRecordText();
  const seat = dealerSeat({
    getAnswer: () => Promise.resolve({
      ok: true, json: () => Promise.resolve({ ok: true, record: text }),
    }),
  });
  try {
    const first = seat.dealer.syncNow();
    assert.equal(seat.dealer.ready, first,
      "ready is the sync that was just kicked");
    const firstResult = await first;
    assert.equal(firstResult.restored, true);
    const second = seat.dealer.syncNow();
    assert.notEqual(second, first, "a later sync replaces ready");
    assert.equal(seat.dealer.ready, second);
    await second;
    assert.equal(seat.dealer.state().settled, 2, "both syncs stand settled");
    assert.equal(seat.dealer.state().pending, false);
  } finally { seat.restore(); }
});

test("dealer: the state says a sync is in flight while the door has not answered", async () => {
  let answer;
  const gate = new Promise((resolve) => { answer = resolve; });
  const seat = dealerSeat({ getAnswer: () => gate });
  try {
    const pending = seat.dealer.syncNow();
    assert.equal(seat.dealer.state().pending, true,
      "in flight reads as in flight");
    assert.equal(seat.dealer.state().settled, 0);
    answer({ ok: true, json: () => Promise.resolve({ ok: true, record: null }) });
    await pending;
    assert.equal(seat.dealer.state().pending, false);
    assert.equal(seat.dealer.state().settled, 1);
  } finally { seat.restore(); }
});

test("dealer: each sync's start and settle are announced for the painters", async () => {
  const seat = dealerSeat({
    getAnswer: () => Promise.resolve({
      ok: true, json: () => Promise.resolve({ ok: true, record: null }),
    }),
  });
  try {
    await seat.dealer.syncNow();
    const phases = seat.events
      .filter((ev) => ev.type === "sof:spark-record-sync")
      .map((ev) => ev.detail && ev.detail.phase);
    assert.deepEqual(phases, ["start", "settled"],
      "a painter that subscribed late still hears the landing");
  } finally { seat.restore(); }
});
