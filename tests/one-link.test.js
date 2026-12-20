/*
 * The One Link — spark-by-code (Dec 20, 2026).
 *
 * Aaron's ruling, Dec 20, 2026: "Someone should be
 * able to simply paste their full passport code and
 * link their spark in that way." Until this road,
 * every Spark road at the door stood behind a session
 * — the code could only confirm a seat the session
 * carried (the finding in one-link-design-2026-12-20
 * §1, and the shape of Aaron's own failure in Living
 * Day that morning). This battery proves the new
 * road, in the design's §2 shape exactly:
 *
 *   POST {action:"spark-by-code", passport}
 *     -> 200 {ok:true, record, passport}   the record, verbatim
 *     -> 400 {ok:false, reason:"code-refused"}   EVERY failure
 *     -> 400 {..., retryAfterMs}           while the source cools
 *
 * Pins, in the design's own order:
 *   THE ROAD — a true code, pasted alone (no session
 *     anywhere), returns its record verbatim + its
 *     passport; the answer carries no accountId, no
 *     email, no session.
 *   THE ONE REFUSAL — a wrong code, a malformed code,
 *     an unparseable code, and a RESTING Spark's code
 *     all answer the same "code-refused", and say
 *     nothing more.
 *   THE BRAKE — ten failed tries from one source cool
 *     it for fifteen minutes (inside the cooling even
 *     the TRUE code is refused, with the wait named);
 *     other sources are untouched; a success clears
 *     the count; after the window the road passes
 *     again.
 *   THE SILENCE — the code appears in no stored or
 *     answered shape the road makes: the brake's guard
 *     rows hold the source only, the store's counts do
 *     not move, and no failure answer echoes the code.
 *   THE OLD ROADS — spark-get behind its session still
 *     answers, and the plain save still refuses
 *     another Spark's record by name: unregressed.
 *   THE HANDLER — the whole road over the function:
 *     register, save behind the session, then the code
 *     ALONE at the open door.
 *
 * The identity is a bench account struck for this
 * purpose only: its Spark is generated from a test
 * seed in this file, saved through spark-save behind
 * its session, fetched by code alone, and the account
 * is ended when the proof is done. No keeper's record
 * is touched. All proofs run over the DOUBLE accounts
 * store, as every accounts phase before this one.
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const root = path.join(path.dirname(new URL(import.meta.url).pathname), "..");
const Core = require(path.join(root, "docs/assets/js/spark-companion.js"));
const Whole = require(path.join(root, "docs/assets/js/spark-whole-record.js"));

const SECRET = "test-session-secret-not-a-credential";
const NOW = Date.parse("2026-12-20T20:00:00.000Z");
const EMAIL = "one-link-bench@example.org";
const PASSWORD = "a-bench-password-for-one-link";

/* Sources are named the way the door names them — the
 * request's network place. These are the documentation
 * ranges (TEST-NET), never a real keeper's address. */
const SRC_A = "203.0.113.7";
const SRC_B = "203.0.113.99";
const SRC_C = "198.51.100.23";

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
    parsePassport: (text) => {
      try {
        return engine.Core.parsePassportCode(text);
      } catch {
        return null;
      }
    },
  };
  return { accountsCore, createDoubleStore, adapter };
}

/* A Spark struck for the bench: a test seed, the
 * engine's own passport for it, and a sealed record
 * composed by the engine's own write door. Nothing
 * here is any keeper's Spark. */
function strikeSpark({ moon, patternDay, kindIndex, nonce, good }) {
  const seed = Core.makeSeed({ moon, patternDay, kindIndex, nonce });
  const companion = Core.generate(seed);
  assert.ok(companion, "the test seed grows a companion");
  const code = Core.passportCodeFor({ seed, name: companion.name });
  assert.match(code, /^SPK1-[A-Z0-9-]{4,64}$/);
  const text = Whole.compose(Whole.withSeal({
    passportCode: code,
    wardrobe: {}, goods: { [good]: "earned" }, dress: {},
    cards: {}, honours: [], team: [],
    voice: null, voiceProfile: null, versionMark: "2",
    preserved: [], seal: null, sealState: "legacy",
  }, Core), Core);
  return { seed, code, text };
}

const BENCH = strikeSpark({
  moon: 3, patternDay: 100, kindIndex: 2, nonce: "ONELINKBENCH1",
  good: "the-bench-lantern",
});
const OTHER = strikeSpark({
  moon: 5, patternDay: 210, kindIndex: 4, nonce: "ONELINKBENCH2",
  good: "the-other-lantern",
});
/* A third struck Spark whose record is never saved
 * anywhere: its code parses true and still names
 * nothing the door holds — the "wrong code" of the
 * refusal pins. */
const STRANGER = strikeSpark({
  moon: 7, patternDay: 42, kindIndex: 1, nonce: "ONELINKBENCH3",
  good: "the-stranger-lantern",
});

/* The bench account, struck for the purpose: created
 * by the password road, its Spark saved through
 * saveSparkRecord behind the account (the core road
 * the session-gated spark-save action speaks). */
async function struckAccount(accountsCore, store, adapter) {
  const reg = await accountsCore.registerWithPassword(
    store, { email: EMAIL, password: PASSWORD, adultConfirmed: true }, NOW, SECRET);
  assert.equal(reg.ok, true);
  const saved = await accountsCore.saveSparkRecord(
    store, reg.account.id, BENCH.text, adapter, NOW);
  assert.equal(saved.ok, true);
  assert.equal(saved.passport, BENCH.code);
  return reg.account;
}

const byCode = (accountsCore, store, adapter, passport, atMs, source) =>
  accountsCore.fetchSparkRecordByPassport(
    store, { passport }, adapter, atMs, source);

/* ================= THE ROAD ================= */

test("THE ROAD: the code alone — no session anywhere — returns the record verbatim", async () => {
  const { accountsCore, createDoubleStore, adapter } = await server();
  const store = createDoubleStore();
  const account = await struckAccount(accountsCore, store, adapter);

  /* Nothing but the code is presented: no session, no
   * email, no account id. The record comes back
   * byte-identical to what spark-save held, with its
   * passport — and the answer carries NOTHING else:
   * no accountId, no email, no session, no updatedAt. */
  const got = await byCode(accountsCore, store, adapter, BENCH.code, NOW + 1000, SRC_A);
  assert.equal(got.ok, true);
  assert.equal(got.record, BENCH.text, "the record travels verbatim");
  assert.equal(got.passport, BENCH.code);
  assert.deepEqual(Object.keys(got).sort(), ["ok", "passport", "record"],
    "the answer is the record and its passport, and nothing else");

  /* The keeper's paste is forgiven its shape: lower
   * case and stray spaces name the same Spark. */
  const pasted = await byCode(
    accountsCore, store, adapter, "  " + BENCH.code.toLowerCase() + " ", NOW + 2000, SRC_A);
  assert.equal(pasted.ok, true);
  assert.equal(pasted.record, BENCH.text);
  assert.equal(pasted.passport, BENCH.code);

  /* The account is ended when the proof is done: the
   * code then names nothing, like any ended account. */
  const ended = await accountsCore.endAccount(store, account);
  assert.equal(ended.ok, true);
  const after = await byCode(accountsCore, store, adapter, BENCH.code, NOW + 3000, SRC_A);
  assert.equal(after.ok, false);
  assert.equal(after.reason, "code-refused");
});

/* ================= THE ONE REFUSAL ================= */

test("THE ONE REFUSAL: wrong, malformed, unparseable, and a resting Spark's code — one answer", async () => {
  const { accountsCore, createDoubleStore, adapter } = await server();
  const store = createDoubleStore();
  const account = await struckAccount(accountsCore, store, adapter);

  /* Seat the second struck Spark over the first,
   * behind the session (the door's deliberate act):
   * BENCH's record now RESTS under the account, whole,
   * and OTHER governs. */
  const seated = await accountsCore.seatSparkRecord(
    store, account.id, OTHER.text, adapter, NOW + 1000);
  assert.equal(seated.ok, true);
  assert.equal(seated.reseated, true);
  assert.equal(seated.displaced, BENCH.code);

  const refusals = [];
  const expectRefusal = async (passport, label) => {
    const no = await byCode(accountsCore, store, adapter, passport, NOW + 2000, SRC_B);
    assert.equal(no.ok, false, label);
    assert.equal(no.reason, "code-refused", label);
    assert.deepEqual(Object.keys(no).sort(), ["ok", "reason"],
      label + ": the refusal says nothing more");
    refusals.push(no.reason);
  };

  /* Wrong: a true passport, struck and parseable, that
   * no account holds. */
  await expectRefusal(STRANGER.code, "a wrong code");
  /* Malformed: not the passport shape at all. */
  await expectRefusal("not-a-passport", "a malformed code");
  await expectRefusal("SPK1-", "a truncated code");
  await expectRefusal("", "an empty code");
  await expectRefusal(undefined, "no code at all");
  await expectRefusal(12345, "a code that is not a string");
  /* Unparseable: the shape stands, but the engine's
   * own parse refuses it — the true code with its
   * check letters broken. */
  const broken = BENCH.code.slice(0, -1) + (BENCH.code.endsWith("Z") ? "Y" : "Z");
  assert.match(broken, /^SPK1-[A-Z0-9-]{4,64}$/);
  assert.equal(Core.parsePassportCode(broken), null,
    "the engine itself refuses the broken code");
  await expectRefusal(broken, "an unparseable code");
  /* Resting: BENCH's code is a true code and its
   * record stands whole in the account — but it RESTS.
   * This road fetches governing records only; re-
   * seating a resting Spark stays behind a session. */
  await expectRefusal(BENCH.code, "a resting Spark's code");

  assert.ok(refusals.every((r) => r === "code-refused"),
    "every failure is the one refusal — the door never says which");

  /* And the governing Spark's code still answers. */
  const governing = await byCode(accountsCore, store, adapter, OTHER.code, NOW + 3000, SRC_B);
  assert.equal(governing.ok, true);
  assert.equal(governing.record, OTHER.text);
});

/* ================= THE BRAKE ================= */

test("THE BRAKE: ten failures cool the source; others pass; success clears; the window ends", async () => {
  const { accountsCore, createDoubleStore, adapter } = await server();
  const store = createDoubleStore();
  await struckAccount(accountsCore, store, adapter);
  const failAt = (source, atMs) =>
    byCode(accountsCore, store, adapter, STRANGER.code, atMs, source);

  /* Nine failures from A: the road still answers the
   * true code — the brake has not tripped. */
  for (let i = 0; i < 9; i++) {
    const no = await failAt(SRC_A, NOW + i * 1000);
    assert.equal(no.reason, "code-refused");
    assert.equal(no.retryAfterMs, undefined, "no wait is named before the trip");
  }
  const nine = await byCode(accountsCore, store, adapter, BENCH.code, NOW + 9000, SRC_A);
  assert.equal(nine.ok, true, "nine failures do not cool the source");

  /* That success cleared A's count: nine MORE failures
   * still do not trip it — the count restarted clean. */
  for (let i = 0; i < 9; i++) await failAt(SRC_A, NOW + 10000 + i * 1000);
  const cleared = await byCode(accountsCore, store, adapter, BENCH.code, NOW + 20000, SRC_A);
  assert.equal(cleared.ok, true, "a success clears the source's count");

  /* Ten in a row trip it. Inside the cooling even the
   * TRUE code is refused — the code is not even looked
   * up — and the answer names only the wait. */
  for (let i = 0; i < 10; i++) await failAt(SRC_A, NOW + 30000 + i * 1000);
  const cooling = await byCode(accountsCore, store, adapter, BENCH.code, NOW + 40000, SRC_A);
  assert.equal(cooling.ok, false);
  assert.equal(cooling.reason, "code-refused", "cooling is the same one refusal");
  assert.equal(typeof cooling.retryAfterMs, "number");
  assert.ok(cooling.retryAfterMs > 0
    && cooling.retryAfterMs <= accountsCore.CODE_BRAKE_MS,
    "the wait named is the cooling that remains");

  /* Attempts inside the window do not grow it: the
   * wait only ever counts down from the trip. */
  const stillCooling = await byCode(
    accountsCore, store, adapter, STRANGER.code, NOW + 50000, SRC_A);
  assert.equal(stillCooling.reason, "code-refused");
  assert.ok(stillCooling.retryAfterMs < cooling.retryAfterMs,
    "the window does not grow inside itself");

  /* Isolation: while A cools, B's road is untouched —
   * B's true code answers, and B's failures are B's. */
  const bPasses = await byCode(accountsCore, store, adapter, BENCH.code, NOW + 51000, SRC_B);
  assert.equal(bPasses.ok, true, "one source's cooling never cools another");
  const bFails = await failAt(SRC_B, NOW + 52000);
  assert.equal(bFails.retryAfterMs, undefined);

  /* After the window, the road passes again from the
   * cooled source itself. */
  const after = await byCode(
    accountsCore, store, adapter, BENCH.code,
    NOW + 40000 + accountsCore.CODE_BRAKE_MS + 1000, SRC_A);
  assert.equal(after.ok, true, "the cooling ends with its window");
  assert.equal(after.record, BENCH.text);
});

test("THE BRAKE: malformed tries count too, and a source-less try is simply unbraked", async () => {
  const { accountsCore, createDoubleStore, adapter } = await server();
  const store = createDoubleStore();
  await struckAccount(accountsCore, store, adapter);

  /* Ten malformed pastes from one source cool it just
   * as ten wrong codes do — a try at this road is a
   * try, and guessing is cooled whatever shape it
   * takes. */
  for (let i = 0; i < 10; i++) {
    const no = await byCode(accountsCore, store, adapter, "junk", NOW + i * 1000, SRC_C);
    assert.equal(no.reason, "code-refused");
  }
  const cooling = await byCode(accountsCore, store, adapter, BENCH.code, NOW + 11000, SRC_C);
  assert.equal(cooling.ok, false);
  assert.equal(typeof cooling.retryAfterMs, "number");

  /* With no source named, no brake can be keyed — the
   * road still judges the code, exactly as the
   * password road treats a source-less sign-in. */
  const noSource = await byCode(accountsCore, store, adapter, BENCH.code, NOW + 12000, null);
  assert.equal(noSource.ok, true);
  const noSourceFail = await byCode(
    accountsCore, store, adapter, STRANGER.code, NOW + 13000, undefined);
  assert.equal(noSourceFail.reason, "code-refused");
  assert.equal(noSourceFail.retryAfterMs, undefined);
});

/* ================= THE SILENCE ================= */

test("THE SILENCE: the code appears in no stored or answered shape the road makes", async () => {
  const { accountsCore, createDoubleStore, adapter } = await server();
  const store = createDoubleStore();
  await struckAccount(accountsCore, store, adapter);
  const countsBefore = await store.countAll();

  /* Drive the road: failures and a success. */
  for (let i = 0; i < 3; i++) {
    await byCode(accountsCore, store, adapter, STRANGER.code, NOW + i * 1000, SRC_A);
  }
  const got = await byCode(accountsCore, store, adapter, BENCH.code, NOW + 4000, SRC_A);
  assert.equal(got.ok, true);

  /* The store's shape does not move: the road stores
   * nothing of its own — no account, token, or line is
   * made by asking. */
  assert.deepEqual(await store.countAll(), countsBefore);

  /* The brake's guard row — the one row the road does
   * write — is keyed by the SOURCE and holds the source
   * only: no code, true or wrong, appears in it. */
  const guard = await store.getSigninGuard(`bycode:${SRC_A}`);
  assert.ok(guard, "the brake's row stands under its source key");
  assert.equal(JSON.stringify(guard).includes(BENCH.code), false);
  assert.equal(JSON.stringify(guard).includes(STRANGER.code), false);
  assert.equal(guard.fails, 0, "the success cleared the count the failures made");

  /* And the by-code brake never touches the sign-in
   * brake's rows: no guard stands under the bare
   * source key the password road uses. */
  assert.equal(await store.getSigninGuard(`src:${SRC_A}`), null);
  assert.equal(await store.getSigninGuard(SRC_A), null);

  /* A failure answer never echoes the code back. */
  const no = await byCode(accountsCore, store, adapter, STRANGER.code, NOW + 5000, SRC_B);
  assert.equal(JSON.stringify(no).includes(STRANGER.code), false);
});

/* ================= THE OLD ROADS ================= */

test("THE OLD ROADS: spark-get behind its session answers; the plain save's fence stands", async () => {
  const { accountsCore, createDoubleStore, adapter } = await server();
  const store = createDoubleStore();
  const account = await struckAccount(accountsCore, store, adapter);

  /* spark-get's core road, behind the account the
   * session names, still hands the record back. */
  const held = await accountsCore.readSparkRecord(store, account.id);
  assert.equal(held.ok, true);
  assert.equal(held.record, BENCH.text);

  /* The plain save still refuses a DIFFERENT Spark's
   * record by name — the by-code road changed no
   * fence: an account never silently trades Sparks,
   * and the governing record stands untouched. */
  const refused = await accountsCore.saveSparkRecord(
    store, account.id, OTHER.text, adapter, NOW + 1000);
  assert.equal(refused.ok, false);
  assert.equal(refused.reason, "spark-record-other-spark");
  const still = await accountsCore.readSparkRecord(store, account.id);
  assert.equal(still.record, BENCH.text);
});

/* ================= THE HANDLER ================= */

test("THE HANDLER: register, save behind the session, then the code alone at the open door", async () => {
  process.env.ACCOUNTS_STORE = "double";
  process.env.ACCOUNTS_SESSION_SECRET = SECRET;
  const handler = (await import("../netlify/functions/accounts.mjs")).default;
  const post = (body, headers = {}) => handler(new Request(
    "https://codexofreality.org/.netlify/functions/accounts", {
      method: "POST",
      headers: { "content-type": "application/json", ...headers },
      body: JSON.stringify(body),
    }));
  const email = "one-link-handler@example.org";

  /* The bench account is struck through the door
   * itself: register, then the record saved behind
   * the session the register minted. */
  const reg = await (await post({
    action: "register", email, password: PASSWORD, adultConfirmed: true,
  })).json();
  assert.equal(reg.ok, true);
  const saved = await (await post({
    action: "spark-save", session: reg.session, record: BENCH.text,
  })).json();
  assert.equal(saved.ok, true);

  /* THE ROAD, over the wire: no session in the body
   * at all — the code alone. The record returns
   * verbatim, and the answer names no account, no
   * email, and mints no session. */
  const gotRes = await post({ action: "spark-by-code", passport: BENCH.code });
  assert.equal(gotRes.status, 200);
  const got = await gotRes.json();
  assert.deepEqual(got, { ok: true, record: BENCH.text, passport: BENCH.code });

  /* A wrong code at the open door: 400, the one
   * refusal, nothing more. */
  const noRes = await post({ action: "spark-by-code", passport: STRANGER.code });
  assert.equal(noRes.status, 400);
  assert.deepEqual(await noRes.json(), { ok: false, reason: "code-refused" });

  /* The session gate still stands where it stood:
   * spark-get with no session is refused as before —
   * the new road opened nothing behind it. */
  const gated = await post({ action: "spark-get" });
  assert.equal(gated.status, 401);
  assert.deepEqual(await gated.json(), { ok: false, reason: "session" });

  /* The keeper ends the bench account through its
   * session, and the code then names nothing. */
  const ended = await (await post({
    action: "end-account", session: reg.session,
  })).json();
  assert.equal(ended.ok, true);
  const afterRes = await post({ action: "spark-by-code", passport: BENCH.code });
  assert.equal(afterRes.status, 400);
  assert.deepEqual(await afterRes.json(), { ok: false, reason: "code-refused" });
});
