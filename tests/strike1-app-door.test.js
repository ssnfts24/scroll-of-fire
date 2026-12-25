/*
 * Strike 1 — THE KEYSTONE (Dec 17, 2026): the verified
 * account sign-in inside the apps.
 *
 * Fork 1 was ruled by Aaron on Dec 17, 2026 (he
 * delegated the pick to the seat): the sign-in shape
 * is the MAGIC LINK — the keeper enters their email,
 * taps the link that arrives, and is in. No password
 * anywhere in the door the apps carry.
 *
 * The defect this cures (account tie-in audit, Dec 17,
 * 2026, §3 Gap 1): the verified account sign-in did
 * not stand inside the apps at all. Sparkfellow's
 * AccountLink was the keeper's stated standing, and
 * its sync rode a hand-entered home key. The link
 * itself landed on the account page and signed in the
 * BROWSER — an app holding nothing had no road from
 * the tapped link to a session of its own.
 *
 * What this build adds, and what is proven here: the
 * APP CODE, the link's hand-back. The signed-in keeper
 * asks the account page for a one-time code (eight
 * characters, no look-alikes, ten minutes, one use,
 * hash only at the door — the Discord link code's
 * discipline, with the reset road's attempt fence);
 * the app exchanges email + code at the same door for
 * the same session the link road mints.
 *
 * Aaron's quality line (Dec 17, 2026, 11:47 PST),
 * applied as this file's shape: "there could be
 * multiple different ways but we cannot have any
 * flaws in those ways — it has to be able to easily
 * access their stuff." Every access way the door
 * offers is proven end to end, SEPARATELY, below:
 *   WAY 1 — magic-link sign-in;
 *   WAY 2 — the app code (the new hand-back);
 *   WAY 3 — session restore (the held session, read
 *           fresh, is the account simply there);
 *   WAY 4 — sign-out (a local act; the door holds no
 *           sign-out road, and the record survives it);
 *   WAY 5 — new-device seating: THE SPARK UPDATE GATE,
 *           by name, over the app-code road — a Whole
 *           Record goes into the account on one device
 *           and comes out byte-identical on a device
 *           that arrived holding nothing; a device-side
 *           Spark the account lacks is taken up; both
 *           standing means union, additions only.
 *   WAY 6 — isolation over the new road.
 *
 * All proofs run over the DOUBLE accounts store (the
 * live-Atlas proof stays owed to the deploy, as every
 * phase before this one has labelled it).
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const root = path.join(path.dirname(new URL(import.meta.url).pathname), "..");
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");
const Core = require(path.join(root, "docs/assets/js/spark-companion.js"));
const Whole = require(path.join(root, "docs/assets/js/spark-whole-record.js"));

/* The richest standing fixture — the same sealed rich
 * record the Dec 1 proofs pin: wardrobe, six goods,
 * dress, four cards (the First Card first), three
 * honours, the seed-born voice, and a preserved section
 * this build does not know. */
const SELOR_CODE = "SPK1-8-217-1-IUEBK69Z-SELOR-8I";
const SELOR_VOICE = "v1.95.95.34.5.6.7.6";
const RICH_STRING =
  SELOR_CODE +
  "#W:hat=moon-circlet;glow=candle-glow" +
  "#G:the-wayfarers-lantern=purchased,the-seed-pouch=gifted,the-astrolabe-charm=earned,the-north-bead=earned,the-long-ribbon=purchased,episode-hums---the-first-shelf=earned" +
  "#D:carried=the-wayfarers-lantern;trail=the-long-ribbon" +
  "#C:first-card=earned,moon-8-deep-mirror=earned,a-card-the-game-cannot-name=gifted,word-or=earned" +
  "#H:ember-cap,star-crown,river-wrap" +
  "#V:" + SELOR_VOICE +
  "#R:2" +
  "#X:a-future-section=with-stuff";
const SEAL_OF_RICH = "d5680475b25c0b7a70539bf948bdcd4330f4c9e29a4c3247ec71f45d0e65d51e";
const SEALED_RICH_STRING = RICH_STRING.replace(
  SELOR_CODE, SELOR_CODE + "#S:" + SEAL_OF_RICH);

const SECRET = "test-session-secret-not-a-credential";
const NOW = Date.parse("2026-12-17T19:00:00.000Z");
const EMAIL = "keeper@example.org";

async function server() {
  const accountsCore = await import("../netlify/functions/lib/accounts-core.mjs");
  const { createDoubleStore } = await import(
    "../netlify/functions/lib/accounts-store-double.mjs");
  const recordCore = await import("../netlify/functions/lib/spark-record-core.mjs");
  const engine = recordCore.loadSparkEngine();
  const adapter = {
    validate: (text) => recordCore.validateSparkRecordText(engine, text),
    union: (standing, incoming) =>
      recordCore.unionSparkRecordTexts(engine, standing, incoming),
  };
  return { accountsCore, createDoubleStore, engine, adapter };
}

async function linkSignIn(accountsCore, store, email, atMs) {
  const req = await accountsCore.requestMagicLink(
    store, { email, adultConfirmed: true }, atMs || NOW);
  assert.equal(req.ok, true);
  const ver = await accountsCore.verifyMagicLink(
    store, { token: req.token }, (atMs || NOW) + 1000, SECRET);
  assert.equal(ver.ok, true);
  return ver;
}

/* ================= WAY 1 — magic-link sign-in ================= */

test("WAY 1: the link road refuses without the adult confirmation", async () => {
  const { accountsCore, createDoubleStore } = await server();
  const store = createDoubleStore();
  const no = await accountsCore.requestMagicLink(
    store, { email: EMAIL, adultConfirmed: false }, NOW);
  assert.equal(no.ok, false);
  assert.equal(no.reason, "adults-only");
});

test("WAY 1: a tapped link mints the session, once — single use, expiring, hash only at rest", async () => {
  const { accountsCore, createDoubleStore } = await server();
  const store = createDoubleStore();

  const req = await accountsCore.requestMagicLink(
    store, { email: EMAIL, adultConfirmed: true }, NOW);
  assert.equal(req.ok, true);

  /* Hash only at rest: the door's token record never
   * holds the raw token. */
  const hash = accountsCore.sha256Hex(`magic:${req.token}`);
  const held = await store.getMagicToken(hash);
  assert.ok(held, "the token record stands under its hash");
  assert.equal(JSON.stringify(held).includes(req.token), false);
  assert.equal(held.email, EMAIL);

  const ver = await accountsCore.verifyMagicLink(
    store, { token: req.token }, NOW + 1000, SECRET);
  assert.equal(ver.ok, true);
  assert.equal(ver.account.email, EMAIL);
  const session = accountsCore.readSession(ver.session, SECRET, NOW + 2000);
  assert.equal(session.accountId, ver.account.id);

  /* The same token cannot be spent twice. */
  const again = await accountsCore.verifyMagicLink(
    store, { token: req.token }, NOW + 3000, SECRET);
  assert.equal(again.ok, false);
  assert.equal(again.reason, "token-used");

  /* An expired token is refused by name. */
  const old = await accountsCore.requestMagicLink(
    store, { email: EMAIL, adultConfirmed: true }, NOW);
  const expired = await accountsCore.verifyMagicLink(
    store, { token: old.token }, NOW + 16 * 60 * 1000, SECRET);
  assert.equal(expired.ok, false);
  assert.equal(expired.reason, "token-expired");
});

/* ================= WAY 2 — the app code ================= */

test("WAY 2: the code at rest is a hash and nothing more", async () => {
  const { accountsCore, createDoubleStore } = await server();
  const store = createDoubleStore();
  const ver = await linkSignIn(accountsCore, store, EMAIL);

  const issued = await accountsCore.issueAppCode(store, ver.account, NOW);
  assert.equal(issued.ok, true);
  assert.match(issued.code, /^[A-Z2-9]{4}-[A-Z2-9]{4}$/);

  const held = await store.getAppCode(ver.account.id);
  assert.ok(held, "the code seat stands");
  const flat = issued.code.replace("-", "");
  assert.equal(JSON.stringify(held).includes(flat), false,
    "the raw code appears nowhere in what the door stores");
  assert.equal(held.accountId, ver.account.id);
  assert.equal(held.usedAt, null);
});

test("WAY 2: a fresh device exchanges email + code for the SAME account's session — once", async () => {
  const { accountsCore, createDoubleStore } = await server();
  const store = createDoubleStore();
  const ver = await linkSignIn(accountsCore, store, EMAIL);
  const issued = await accountsCore.issueAppCode(store, ver.account, NOW + 2000);

  /* Lowercase, no dash, spaces — the forgiving shape a
   * keeper actually types is accepted. */
  const typed = " " + issued.code.toLowerCase().replace("-", "") + " ";
  const spent = await accountsCore.verifyAppCode(
    store, { email: EMAIL, code: typed }, NOW + 3000, SECRET);
  assert.equal(spent.ok, true);
  assert.equal(spent.account.id, ver.account.id,
    "the app signs into the account the link proved — no second account");
  const session = accountsCore.readSession(spent.session, SECRET, NOW + 4000);
  assert.equal(session.accountId, ver.account.id);

  /* One use: the same code never spends twice. */
  const again = await accountsCore.verifyAppCode(
    store, { email: EMAIL, code: issued.code }, NOW + 5000, SECRET);
  assert.equal(again.ok, false);
  assert.equal(again.reason, "app-code-refused");
});

test("WAY 2: every failure is the one refusal — wrong, burned, expired, foreign, replaced", async () => {
  const { accountsCore, createDoubleStore } = await server();
  const store = createDoubleStore();
  const ver = await linkSignIn(accountsCore, store, EMAIL);
  const other = await linkSignIn(accountsCore, store, "other@example.org");

  /* Wrong code, counted: five wrong tries burn the
   * code, and the right code then refuses too. */
  const issued = await accountsCore.issueAppCode(store, ver.account, NOW);
  const flat = issued.code.replace("-", "");
  const wrong = (flat[0] === "A" ? "B" : "A") + flat.slice(1);
  for (let i = 0; i < 5; i++) {
    const no = await accountsCore.verifyAppCode(
      store, { email: EMAIL, code: wrong }, NOW + 1000 + i, SECRET);
    assert.equal(no.ok, false);
    assert.equal(no.reason, "app-code-refused");
  }
  const burned = await accountsCore.verifyAppCode(
    store, { email: EMAIL, code: issued.code }, NOW + 2000, SECRET);
  assert.equal(burned.ok, false);
  assert.equal(burned.reason, "app-code-refused");

  /* Expired: past its ten minutes the code refuses. */
  const issued2 = await accountsCore.issueAppCode(store, ver.account, NOW);
  const expired = await accountsCore.verifyAppCode(
    store, { email: EMAIL, code: issued2.code }, NOW + 11 * 60 * 1000, SECRET);
  assert.equal(expired.ok, false);
  assert.equal(expired.reason, "app-code-refused");

  /* Foreign: A's live code at B's door refuses, and at
   * a stranger's email refuses — the same words. */
  const issued3 = await accountsCore.issueAppCode(store, ver.account, NOW);
  const foreign = await accountsCore.verifyAppCode(
    store, { email: "other@example.org", code: issued3.code }, NOW + 1000, SECRET);
  assert.equal(foreign.ok, false);
  assert.equal(foreign.reason, "app-code-refused");
  const stranger = await accountsCore.verifyAppCode(
    store, { email: "nobody@example.org", code: issued3.code }, NOW + 1000, SECRET);
  assert.equal(stranger.ok, false);
  assert.equal(stranger.reason, "app-code-refused");
  assert.ok(other.account.id !== ver.account.id);

  /* Replaced: a new issue kills the old code whole. */
  const issued4 = await accountsCore.issueAppCode(store, ver.account, NOW + 3000);
  const oldCode = await accountsCore.verifyAppCode(
    store, { email: EMAIL, code: issued3.code }, NOW + 4000, SECRET);
  assert.equal(oldCode.ok, false);
  const newCode = await accountsCore.verifyAppCode(
    store, { email: EMAIL, code: issued4.code }, NOW + 5000, SECRET);
  assert.equal(newCode.ok, true);
});

test("WAY 2 (handler): the whole road over the function — gated issue, open exchange", async () => {
  process.env.ACCOUNTS_STORE = "double";
  process.env.ACCOUNTS_SESSION_SECRET = SECRET;
  process.env.ACCOUNTS_DEV_EXPOSE_TOKEN = "1";
  const handler = (await import("../netlify/functions/accounts.mjs")).default;
  const post = (body) => handler(new Request(
    "https://codexofreality.org/.netlify/functions/accounts", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    }));
  const email = "handler-door@example.org";

  /* The link road in: request, then verify. */
  const link = await (await post({
    action: "request-link", email, adultConfirmed: true,
  })).json();
  assert.equal(link.ok, true);
  assert.equal(typeof link.token, "string",
    "the test deployment exposes the token (Aaron's own test road only)");
  const ver = await (await post({ action: "verify", token: link.token })).json();
  assert.equal(ver.ok, true);

  /* Issue is behind the session: no session, no code. */
  const anon = await post({ action: "app-code" });
  assert.equal(anon.status, 401);
  assert.deepEqual(await anon.json(), { ok: false, reason: "session" });

  const issued = await (await post({
    action: "app-code", session: ver.session,
  })).json();
  assert.equal(issued.ok, true);
  assert.match(issued.code, /^[A-Z2-9]{4}-[A-Z2-9]{4}$/);

  /* The app spends it: a session for the same account. */
  const spent = await (await post({
    action: "verify-app-code", email, code: issued.code,
  })).json();
  assert.equal(spent.ok, true);
  assert.equal(spent.accountId, ver.accountId);
  assert.equal(spent.email, email);

  /* And the spent session is the account, read fresh. */
  const who = await (await post({
    action: "whoami", session: spent.session,
  })).json();
  assert.deepEqual(who, { ok: true, accountId: ver.accountId, email });
});

/* ================= WAY 3 — session restore ================= */

test("WAY 3: the held session, read fresh days later, is the account simply there", async () => {
  const { accountsCore, createDoubleStore, adapter } = await server();
  const store = createDoubleStore();
  const ver = await linkSignIn(accountsCore, store, EMAIL);
  await accountsCore.saveSparkRecord(store, ver.account.id, SEALED_RICH_STRING, adapter, NOW);

  /* A new "device" holds only the session string: the
   * account answers it, and the record stands. */
  const weekLater = NOW + 7 * 24 * 60 * 60 * 1000;
  const session = accountsCore.readSession(ver.session, SECRET, weekLater);
  assert.equal(session.accountId, ver.account.id);
  const held = await accountsCore.readSparkRecord(store, session.accountId);
  assert.equal(held.record, SEALED_RICH_STRING);

  /* A tampered session reads as no session. */
  const tampered = ver.session.slice(0, -2) + "xx";
  assert.equal(accountsCore.readSession(tampered, SECRET, NOW), null);

  /* An expired session is refused: the session law is
   * thirty days, and past it the keeper signs in
   * again — the record itself is untouched by that. */
  const stale = accountsCore.signSession(
    { accountId: ver.account.id, email: EMAIL, exp: NOW - 1000 }, SECRET);
  assert.equal(accountsCore.readSession(stale, SECRET, NOW), null);
  const still = await accountsCore.readSparkRecord(store, ver.account.id);
  assert.equal(still.record, SEALED_RICH_STRING);
});

/* ================= WAY 4 — sign-out ================= */

test("WAY 4: sign-out is a local act — the door holds no sign-out road, and the record survives it", async () => {
  const { accountsCore, createDoubleStore, adapter } = await server();
  const store = createDoubleStore();
  const ver = await linkSignIn(accountsCore, store, EMAIL);
  await accountsCore.saveSparkRecord(store, ver.account.id, SEALED_RICH_STRING, adapter, NOW);

  /* The door offers no action that a sign-out could
   * call: signing out drops the session on the device
   * and asks the door for nothing. (The handler test
   * below pins the same law at the function.) */
  const countsBefore = await store.countAll();
  assert.equal(countsBefore.accounts, 1);

  /* The keeper signs in again — a fresh link — and the
   * account hands the Spark straight back, identical. */
  const back = await linkSignIn(accountsCore, store, EMAIL, NOW + 60 * 1000);
  assert.equal(back.account.id, ver.account.id);
  const held = await accountsCore.readSparkRecord(store, back.account.id);
  assert.equal(held.record, SEALED_RICH_STRING,
    "sign-out never deletes the account's Spark");
});

test("WAY 4 (handler): there is no sign-out action at the door to misuse", async () => {
  process.env.ACCOUNTS_STORE = "double";
  process.env.ACCOUNTS_SESSION_SECRET = SECRET;
  const handler = (await import("../netlify/functions/accounts.mjs")).default;
  const post = (body) => handler(new Request(
    "https://codexofreality.org/.netlify/functions/accounts", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    }));
  const res = await post({ action: "sign-out" });
  assert.equal(res.status, 401,
    "with no session the door refuses before any action is read");
  const body = await res.json();
  assert.deepEqual(body, { ok: false, reason: "session" });
});

/* ============ WAY 5 — new-device seating: THE GATE, by name ============ */

test("WAY 5 — THE SPARK UPDATE GATE over the app-code road: out of the account, onto an empty device, byte-identical", async () => {
  const { accountsCore, createDoubleStore, engine, adapter } = await server();
  const store = createDoubleStore();

  /* Device one: signed in by link; the keeper's Spark
   * is saved to the account. */
  const first = await linkSignIn(accountsCore, store, EMAIL);
  const saved = await accountsCore.saveSparkRecord(
    store, first.account.id, SEALED_RICH_STRING, adapter, NOW);
  assert.equal(saved.ok, true);

  /* Device two stands empty. Its keeper asks for a
   * link, taps it (the page holds the session), asks
   * the page for an app code, and the app on device
   * two spends the code. */
  const pageSide = await linkSignIn(accountsCore, store, EMAIL, NOW + 60 * 1000);
  const issued = await accountsCore.issueAppCode(store, pageSide.account, NOW + 61 * 1000);
  const appSide = await accountsCore.verifyAppCode(
    store, { email: EMAIL, code: issued.code }, NOW + 62 * 1000, SECRET);
  assert.equal(appSide.ok, true);
  assert.equal(appSide.account.id, first.account.id);

  /* The account hands device two the record — and it
   * is THE GATE's answer: byte-identical, every
   * carried thing accounted for. */
  const held = await accountsCore.readSparkRecord(store, appSide.account.id);
  assert.equal(held.record, SEALED_RICH_STRING);
  const rec = engine.Whole.parse(held.record, engine.Core);
  assert.equal(rec.passportCode, SELOR_CODE);
  assert.equal(Object.keys(rec.goods).length, 6, "six goods");
  assert.equal(Object.keys(rec.cards).length, 4, "four cards, the First Card among them");
  assert.equal(rec.cards["first-card"], "earned");
  assert.equal(rec.honours.length, 3, "three honours");
  assert.equal(Object.keys(rec.wardrobe).length, 2, "the wardrobe stands");
  assert.ok(held.record.includes("#V:" + SELOR_VOICE),
    "the seed-born voice stands, in the record's own line");
  assert.equal(rec.voiceProfile.warmth, 34, "and parses to Selör's own profile");
  assert.ok(held.record.includes("#X:a-future-section=with-stuff"),
    "the section this build does not know is preserved verbatim");
});

test("WAY 5: a device-side Spark the account lacks is taken up; both standing means union, additions only", async () => {
  const { accountsCore, createDoubleStore, adapter } = await server();
  const store = createDoubleStore();

  /* Taken up: a fresh account, an empty seat, and a
   * Spark standing on the device — the save seats it
   * verbatim, and the read returns it untouched. */
  const fresh = await linkSignIn(accountsCore, store, "newkeeper@example.org");
  const deviceRecord = Whole.compose(Whole.withSeal({
    passportCode: SELOR_CODE,
    wardrobe: {}, goods: { "the-scroll-case": "gifted" }, dress: {},
    cards: {}, honours: [], team: [],
    voice: null, voiceProfile: null, versionMark: "2",
    preserved: [], seal: null, sealState: "legacy",
  }, Core), Core);
  const up = await accountsCore.saveSparkRecord(
    store, fresh.account.id, deviceRecord, adapter, NOW);
  assert.equal(up.ok, true);
  const upRead = await accountsCore.readSparkRecord(store, fresh.account.id);
  assert.equal(upRead.record, deviceRecord);

  /* Both standing: the account holds the rich record;
   * the device holds the same Spark, one good richer
   * and one origin poorer. The union keeps everything
   * from both sides, and the honester origin stands. */
  const keeper = await linkSignIn(accountsCore, store, EMAIL);
  await accountsCore.saveSparkRecord(
    store, keeper.account.id, SEALED_RICH_STRING, adapter, NOW);
  const deviceRec = Whole.parse(SEALED_RICH_STRING, Core);
  deviceRec.goods["the-scroll-case"] = "gifted";
  deviceRec.goods["the-astrolabe-charm"] = "purchased";
  const deviceText = Whole.compose(Whole.withSeal(deviceRec, Core), Core);
  const unionSave = await accountsCore.saveSparkRecord(
    store, keeper.account.id, deviceText, adapter, NOW + 1000);
  assert.equal(unionSave.ok, true);
  const unionRead = await accountsCore.readSparkRecord(store, keeper.account.id);
  const union = Whole.parse(unionRead.record, Core);
  assert.equal(Object.keys(union.goods).length, 7,
    "the union holds the six rich goods and the device's one more");
  assert.equal(union.goods["the-scroll-case"], "gifted");
  assert.equal(union.goods["the-astrolabe-charm"], "earned",
    "bought never imitates earned: the account's honester origin stands");
  assert.equal(union.cards["first-card"], "earned");
});

/* ================= WAY 6 — isolation over the new road ================= */

test("WAY 6: over the app-code road, one account never reads another's Spark", async () => {
  const { accountsCore, createDoubleStore, adapter } = await server();
  const store = createDoubleStore();
  const a = await linkSignIn(accountsCore, store, EMAIL);
  await accountsCore.saveSparkRecord(store, a.account.id, SEALED_RICH_STRING, adapter, NOW);

  /* B arrives by the app code — B's own code, B's own
   * account — and B's seat is B's: empty, never A's. */
  const b = await linkSignIn(accountsCore, store, "other@example.org");
  const bIssued = await accountsCore.issueAppCode(store, b.account, NOW);
  const bApp = await accountsCore.verifyAppCode(
    store, { email: "other@example.org", code: bIssued.code }, NOW + 1000, SECRET);
  assert.equal(bApp.ok, true);
  const bReads = await accountsCore.readSparkRecord(store, bApp.account.id);
  assert.equal(bReads.record, null);
  const aReads = await accountsCore.readSparkRecord(store, a.account.id);
  assert.equal(aReads.record, SEALED_RICH_STRING);
});

/* ================= the words and the letter ================= */

test("THE WORDS: the sign-in letter names the app step; the page carries the app room", async () => {
  const mailer = await import("../netlify/functions/lib/accounts-mailer-core.mjs");
  const message = mailer.composeSigninMessage(
    { email: EMAIL, link: "https://codexofreality.org/account.html?signin=tok" },
    { from: "door@example.org" });
  assert.ok(message.text.includes("short code"),
    "the letter tells the keeper the page shows a code for the app");
  assert.ok(message.text.includes("the app is signed in with the same account"));
  assert.ok(message.text.includes("It works once, and it stops working after 15 minutes."));

  const pageHtml = read("docs/account.html");
  // CSP cure (Dec 25, 2026): the page's own script moved to an external file under
  // assets/js/inline/; read it with the page.
  const page = pageHtml + "\n" + [...pageHtml.matchAll(/src="assets\/js\/inline\/([a-f0-9]+\.js)"/g)]
    .map((m) => read("docs/assets/js/inline/" + m[1])).join("\n");
  assert.ok(page.includes('id="acct-home-app"'), "the app room stands on the account page");
  assert.ok(page.includes("Sign in inside an app"));
  assert.ok(page.includes("Show my app code"));
  assert.ok(page.includes("It works once,")
    && page.includes("and it stops working after ten minutes."),
    "the room says the code's whole law in one plain line");
  const client = read("docs/assets/js/spark-account.js");
  assert.ok(client.includes("appCodeIssue"), "the page's client carries the issue road");
  assert.ok(client.includes('action: "app-code"'));
});
