/*
 * The security audit's cures, pinned (Dec 24, 2026).
 *
 * The whole-project security audit found four faults at
 * the accounts door; this file proves the cures against
 * the DOUBLE store, with synthetic values only:
 *
 *  1. A stolen session survived a password reset for up
 *     to thirty days (stateless sessions, no revocation).
 *     The cure is the session epoch: setting or resetting
 *     the password bumps the account's epoch, and the
 *     checked session read refuses every older session.
 *  2. The magic-link road had no rate limit: unbounded
 *     letters to any address, a store write per request.
 *     The cure brakes it per email and per source; past
 *     the limit the answer is the same shape and no
 *     token is served.
 *  3. Register had no brake: one source could mint
 *     accounts without limit. The cure brakes creations
 *     per source.
 *  4. The hand-off redeem counted no misses. The cure
 *     brakes failed redeems per source (defense in depth
 *     — the token itself is a ~59-bit secret).
 */

import { test } from "node:test";
import assert from "node:assert/strict";

import {
  issueHandoff,
  readSession,
  readSessionChecked,
  redeemHandoff,
  registerWithPassword,
  requestMagicLink,
  requestPasswordReset,
  setPasswordWithCode,
  signInWithPassword,
} from "../netlify/functions/lib/accounts-core.mjs";
import { createDoubleStore } from "../netlify/functions/lib/accounts-store-double.mjs";

const SECRET = "audit-test-secret";
const T0 = 1_800_000_000_000;
const EMAIL = "keeper@example.com";
const PASS = "test-password-one";
const PASS2 = "test-password-two";

test("a password reset kills every session minted before it", async () => {
  const store = createDoubleStore();
  const reg = await registerWithPassword(store,
    { email: EMAIL, password: PASS, adultConfirmed: true }, T0, SECRET);
  assert.equal(reg.ok, true);
  const oldSession = reg.session;
  assert.ok(readSession(oldSession, SECRET, T0));
  assert.ok(await readSessionChecked(store, oldSession, SECRET, T0));

  const ask = await requestPasswordReset(store, { email: EMAIL }, T0 + 1000);
  assert.equal(ask.issued, true);
  const reset = await setPasswordWithCode(store,
    { email: EMAIL, code: ask.code, newPassword: PASS2 }, T0 + 2000, SECRET);
  assert.equal(reset.ok, true);

  /* The old session's signature still verifies — and the
   * checked read refuses it anyway: the epoch moved. */
  assert.ok(readSession(oldSession, SECRET, T0 + 3000));
  assert.equal(await readSessionChecked(store, oldSession, SECRET, T0 + 3000), null);
  /* The fresh session minted by the reset stands. */
  assert.ok(await readSessionChecked(store, reset.session, SECRET, T0 + 3000));
  /* And the new password signs in; the old one does not. */
  const again = await signInWithPassword(store,
    { email: EMAIL, password: PASS2 }, T0 + 4000, SECRET);
  assert.equal(again.ok, true);
  const stale = await signInWithPassword(store,
    { email: EMAIL, password: PASS }, T0 + 5000, SECRET);
  assert.equal(stale.ok, false);
});

test("the magic-link road brakes per email and per source", async () => {
  const store = createDoubleStore();
  for (let i = 0; i < 5; i++) {
    const r = await requestMagicLink(store,
      { email: EMAIL, adultConfirmed: true, source: "203.0.113.9" }, T0 + i);
    assert.equal(r.ok, true);
    assert.ok(r.token, `request ${i + 1} is served`);
  }
  const sixth = await requestMagicLink(store,
    { email: EMAIL, adultConfirmed: true, source: "203.0.113.9" }, T0 + 6);
  assert.equal(sixth.ok, true);
  assert.equal(sixth.token, null);
  /* A different email from the same flooded source is
   * served until the source's own, larger limit — the
   * per-email brake is not a source brake. */
  const other = await requestMagicLink(store,
    { email: "other@example.com", adultConfirmed: true, source: "203.0.113.9" },
    T0 + 7);
  assert.ok(other.token);
  /* An hour later the road serves again. */
  const later = await requestMagicLink(store,
    { email: EMAIL, adultConfirmed: true, source: "203.0.113.9" },
    T0 + 60 * 60 * 1000 + 1);
  assert.ok(later.token);
});

test("register brakes per source", async () => {
  const store = createDoubleStore();
  for (let i = 0; i < 10; i++) {
    const r = await registerWithPassword(store, {
      email: `keeper${i}@example.com`, password: PASS,
      adultConfirmed: true, source: "198.51.100.4",
    }, T0 + i, SECRET);
    assert.equal(r.ok, true, `creation ${i + 1} stands`);
  }
  const eleventh = await registerWithPassword(store, {
    email: "keeper11@example.com", password: PASS,
    adultConfirmed: true, source: "198.51.100.4",
  }, T0 + 11, SECRET);
  assert.equal(eleventh.ok, false);
  assert.equal(eleventh.reason, "register-wait");
  /* A different source is not cooled by the flood. */
  const elsewhere = await registerWithPassword(store, {
    email: "keeper12@example.com", password: PASS,
    adultConfirmed: true, source: "192.0.2.8",
  }, T0 + 12, SECRET);
  assert.equal(elsewhere.ok, true);
});

test("failed hand-off redeems cool the source", async () => {
  const store = createDoubleStore();
  const reg = await registerWithPassword(store,
    { email: EMAIL, password: PASS, adultConfirmed: true }, T0, SECRET);
  const account = reg.account;
  const minted = await issueHandoff(store, account,
    { fromApp: "living-day", toApp: "sparkfellow", room: "today" }, T0);
  assert.equal(minted.ok, true);
  for (let i = 0; i < 20; i++) {
    const miss = await redeemHandoff(store,
      { token: "ZZZZ-ZZZZ-ZZZZ", source: "203.0.113.77" }, T0 + i, SECRET);
    assert.equal(miss.ok, false);
  }
  const cooled = await redeemHandoff(store,
    { token: minted.token, source: "203.0.113.77" }, T0 + 21, SECRET);
  assert.equal(cooled.ok, false);
  assert.equal(cooled.reason, "handoff-wait");
  /* The true token still redeems from an uncooled source. */
  const good = await redeemHandoff(store,
    { token: minted.token, source: "192.0.2.9" }, T0 + 22, SECRET);
  assert.equal(good.ok, true);
});
