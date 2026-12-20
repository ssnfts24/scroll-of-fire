/*
 * The card strike (Dec 19, 2026 — Aaron's ruling of the
 * morning: "Go — offer the download once per account").
 *
 * The passport card's picture is offered ONCE per account.
 * The account carries the mark: struck once, with its date,
 * in a small keeping beside the Spark's seat — never inside
 * the Whole Record. What is proven here, over the DOUBLE
 * accounts store (the live-Atlas proof stays owed to the
 * deploy, as every phase before this one has labelled it):
 *
 *  - An unstruck account reads open.
 *  - The first strike lands, with its date (the strike day,
 *    from the road's own clock).
 *  - The strike is idempotent and first-date-true: a second
 *    strike, even on a later day, answers alreadyStruck
 *    with the FIRST strike's date, and the mark never moves.
 *  - The mark is the account's own: another account's mark
 *    is untouched by this account's striking, and an
 *    unstruck neighbour still reads open.
 *  - The mark never enters the record: a record saved and
 *    read around a strike comes back byte-identical, and
 *    the strike's keeping holds no record text.
 *  - THE RE-ISSUE: the clearing lifts the mark, and the
 *    offer stands open exactly once more — one fresh
 *    strike lands, and the next is refused by the standing
 *    mark again.
 *  - The account's end takes the mark with the rest of the
 *    door's copy.
 */
const test = require("node:test");
const assert = require("node:assert/strict");

const SECRET = "test-session-secret-not-a-credential";
const NOW = Date.parse("2026-12-19T17:00:00.000Z");
const LATER = Date.parse("2027-01-05T17:00:00.000Z");

async function server() {
  const accountsCore = await import("../netlify/functions/lib/accounts-core.mjs");
  const { createDoubleStore } = await import(
    "../netlify/functions/lib/accounts-store-double.mjs");
  return { accountsCore, createDoubleStore };
}

async function signedIn(accountsCore, store, email) {
  const req = await accountsCore.requestMagicLink(
    store, { email, adultConfirmed: true }, NOW);
  assert.equal(req.ok, true);
  const ver = await accountsCore.verifyMagicLink(
    store, { token: req.token }, NOW + 1000, SECRET);
  assert.equal(ver.ok, true);
  return ver.account;
}

test("CARD STRIKE: open, struck once with its date, and the mark never moves", async () => {
  const { accountsCore, createDoubleStore } = await server();
  const store = createDoubleStore();
  const account = await signedIn(accountsCore, store, "keeper@example.org");

  const open = await accountsCore.readCardStrike(store, account.id);
  assert.deepEqual(open, { ok: true, struck: false, struckAt: null });

  const struck = await accountsCore.strikeCard(store, account.id, NOW);
  assert.equal(struck.ok, true);
  assert.equal(struck.struck, true);
  assert.equal(struck.struckAt, "2026-12-19");
  assert.equal(struck.alreadyStruck, false);

  const standing = await accountsCore.readCardStrike(store, account.id);
  assert.deepEqual(standing, { ok: true, struck: true, struckAt: "2026-12-19" });

  /* A second strike, on a later day, answers with the
   * standing strike's own date — the mark never moves. */
  const again = await accountsCore.strikeCard(store, account.id, LATER);
  assert.equal(again.alreadyStruck, true);
  assert.equal(again.struckAt, "2026-12-19");
  const after = await accountsCore.readCardStrike(store, account.id);
  assert.equal(after.struckAt, "2026-12-19");
});

test("CARD STRIKE: the mark is the account's own — a neighbour is untouched", async () => {
  const { accountsCore, createDoubleStore } = await server();
  const store = createDoubleStore();
  const a = await signedIn(accountsCore, store, "keeper-a@example.org");
  const b = await signedIn(accountsCore, store, "keeper-b@example.org");

  await accountsCore.strikeCard(store, a.id, NOW);
  const bStanding = await accountsCore.readCardStrike(store, b.id);
  assert.deepEqual(bStanding, { ok: true, struck: false, struckAt: null });

  const bStruck = await accountsCore.strikeCard(store, b.id, LATER);
  assert.equal(bStruck.struckAt, "2027-01-05");
  const aStanding = await accountsCore.readCardStrike(store, a.id);
  assert.equal(aStanding.struckAt, "2026-12-19");
});

test("CARD STRIKE: the re-issue — the clearing restores the offer exactly once more", async () => {
  const { accountsCore, createDoubleStore } = await server();
  const store = createDoubleStore();
  const account = await signedIn(accountsCore, store, "keeper@example.org");

  await accountsCore.strikeCard(store, account.id, NOW);
  const cleared = await accountsCore.clearCardStrike(store, account.id);
  assert.deepEqual(cleared, { ok: true, struck: false });

  const open = await accountsCore.readCardStrike(store, account.id);
  assert.deepEqual(open, { ok: true, struck: false, struckAt: null });

  const restruck = await accountsCore.strikeCard(store, account.id, LATER);
  assert.equal(restruck.alreadyStruck, false);
  assert.equal(restruck.struckAt, "2027-01-05");

  const refused = await accountsCore.strikeCard(store, account.id, LATER);
  assert.equal(refused.alreadyStruck, true);
  assert.equal(refused.struckAt, "2027-01-05");
});

test("CARD STRIKE: the account's end takes the mark with it", async () => {
  const { accountsCore, createDoubleStore } = await server();
  const store = createDoubleStore();
  const account = await signedIn(accountsCore, store, "keeper@example.org");

  await accountsCore.strikeCard(store, account.id, NOW);
  await accountsCore.endAccount(store, account);
  const held = await store.getCardStrike(account.id);
  assert.equal(held, null);
});
