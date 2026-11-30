/*
 * Gate G — the password road at the accounts door
 * (Nov 30, 2026, Aaron's direction: "the standard
 * password protected account is fine. I don't understand
 * how to sign in or get my account. The passport should
 * still be an option.").
 *
 * Every proof in this file runs against the DOUBLE store,
 * like its sibling suite (gate-g-accounts.test.js) —
 * DOUBLE proofs; the live-Atlas proof rides the door's
 * standing one. No real credential appears here: every
 * password below is a test value, named as one.
 *
 * What is proven: the register → sign-in round trip; the
 * plain refusals (no adult confirmation, a short
 * password, a duplicate email, a wrong password — one
 * refusal that does not say which half was wrong); THE
 * IDENTITY LAW — a link-road account and a password-road
 * account at the same email are the same account with
 * the same id, the id the sealed lines' key is salted
 * from; the recovery road whole (arrive by link, set a
 * password, sign in with it); the failed-attempt brake;
 * sealed lines carried identically for a password
 * account; no hash material in any answer; and account
 * end deleting the password road with the rest.
 */

import { test } from "node:test";
import assert from "node:assert/strict";

import {
  endAccount,
  lineIdFor,
  pullLines,
  pushLines,
  readSession,
  registerWithPassword,
  requestMagicLink,
  setPassword,
  sha256Hex,
  signInWithPassword,
  verifyMagicLink,
} from "../netlify/functions/lib/accounts-core.mjs";
import { createDoubleStore } from "../netlify/functions/lib/accounts-store-double.mjs";

const SECRET = "test-session-secret-not-a-credential";
const PASSWORD = "test-password-not-a-credential";
const PASSWORD2 = "second-test-password-not-a-credential";
const NOW = Date.parse("2026-11-30T08:00:00.000Z");

function sealedLine(address, ct) {
  const value = { sealed: "v1", n: "AAECAwQFBgcICQoL", ct };
  return {
    lineId: lineIdFor(address, value),
    section: "whole",
    address,
    value,
    stamp: { at: "2026-11-30T08:00:00.000Z", surface: "website" },
  };
}

test("register refuses plainly: adults-only, email shape, short password", async () => {
  const store = createDoubleStore();
  const noAdult = await registerWithPassword(store,
    { email: "a@b.co", password: PASSWORD, adultConfirmed: false }, NOW, SECRET);
  assert.equal(noAdult.ok, false);
  assert.equal(noAdult.reason, "adults-only");

  const badEmail = await registerWithPassword(store,
    { email: "not-an-email", password: PASSWORD, adultConfirmed: true }, NOW, SECRET);
  assert.equal(badEmail.ok, false);
  assert.equal(badEmail.reason, "email-shape");

  const short = await registerWithPassword(store,
    { email: "a@b.co", password: "short", adultConfirmed: true }, NOW, SECRET);
  assert.equal(short.ok, false);
  assert.equal(short.reason, "password-short");

  // Nothing was created by any refusal.
  assert.equal(await store.getAccountByEmail("a@b.co"), null);
});

test("register -> sign-in round trip; register signs the keeper in", async () => {
  const store = createDoubleStore();
  const reg = await registerWithPassword(store,
    { email: "Keeper@Example.org", password: PASSWORD, adultConfirmed: true }, NOW, SECRET);
  assert.equal(reg.ok, true);
  // The email is held normalized, as the link road holds it.
  assert.equal(reg.account.email, "keeper@example.org");
  // The account record is exactly what it has always been.
  assert.deepEqual(Object.keys(reg.account).sort(), ["createdAt", "email", "id"]);
  // Registering grants the same session shape verify grants.
  const payload = readSession(reg.session, SECRET, NOW + 1000);
  assert.equal(payload.accountId, reg.account.id);
  assert.equal(payload.email, "keeper@example.org");

  const signIn = await signInWithPassword(store,
    { email: "keeper@example.org", password: PASSWORD }, NOW + 2000, SECRET);
  assert.equal(signIn.ok, true);
  assert.equal(signIn.account.id, reg.account.id);
  const payload2 = readSession(signIn.session, SECRET, NOW + 3000);
  assert.equal(payload2.accountId, reg.account.id);
});

test("duplicate register is refused plainly, whichever road came first", async () => {
  const store = createDoubleStore();
  await registerWithPassword(store,
    { email: "dup@example.org", password: PASSWORD, adultConfirmed: true }, NOW, SECRET);
  const again = await registerWithPassword(store,
    { email: "dup@example.org", password: PASSWORD2, adultConfirmed: true }, NOW + 1, SECRET);
  assert.equal(again.ok, false);
  assert.equal(again.reason, "account-exists");

  // And a link-first account refuses a register just the same.
  const req = await requestMagicLink(store, { email: "linkfirst@example.org", adultConfirmed: true }, NOW);
  await verifyMagicLink(store, { token: req.token }, NOW + 10, SECRET);
  const regAfterLink = await registerWithPassword(store,
    { email: "linkfirst@example.org", password: PASSWORD, adultConfirmed: true }, NOW + 20, SECRET);
  assert.equal(regAfterLink.ok, false);
  assert.equal(regAfterLink.reason, "account-exists");
});

test("a wrong password and an unknown email get the one same refusal", async () => {
  const store = createDoubleStore();
  await registerWithPassword(store,
    { email: "w@example.org", password: PASSWORD, adultConfirmed: true }, NOW, SECRET);
  const wrong = await signInWithPassword(store,
    { email: "w@example.org", password: PASSWORD2 }, NOW + 1, SECRET);
  assert.equal(wrong.ok, false);
  assert.equal(wrong.reason, "sign-in-failed");

  const unknown = await signInWithPassword(store,
    { email: "nobody@example.org", password: PASSWORD }, NOW + 2, SECRET);
  assert.equal(unknown.ok, false);
  assert.equal(unknown.reason, "sign-in-failed");
});

test("THE IDENTITY LAW: link road and password road resolve to the same accountId", async () => {
  const store = createDoubleStore();
  const email = "same@example.org";
  // The id is the standing formula — a pure function of
  // the normalized email, minted on neither road.
  const expectedId = `acct-${sha256Hex(email).slice(0, 24)}`;

  const reg = await registerWithPassword(store,
    { email, password: PASSWORD, adultConfirmed: true }, NOW, SECRET);
  assert.equal(reg.ok, true);
  assert.equal(reg.account.id, expectedId);

  // Arriving by link afterwards is the SAME account —
  // no second account is created, no new id minted.
  const req = await requestMagicLink(store, { email, adultConfirmed: true }, NOW + 100);
  const ver = await verifyMagicLink(store, { token: req.token }, NOW + 200, SECRET);
  assert.equal(ver.ok, true);
  assert.equal(ver.account.id, expectedId);

  // And the other order: link first, then the password
  // road signs into the very account the link created.
  const store2 = createDoubleStore();
  const req2 = await requestMagicLink(store2, { email, adultConfirmed: true }, NOW);
  const ver2 = await verifyMagicLink(store2, { token: req2.token }, NOW + 10, SECRET);
  assert.equal(ver2.account.id, expectedId);
  await setPassword(store2, ver2.account, { password: PASSWORD }, NOW + 20);
  const signIn2 = await signInWithPassword(store2,
    { email, password: PASSWORD }, NOW + 30, SECRET);
  assert.equal(signIn2.ok, true);
  assert.equal(signIn2.account.id, expectedId);
});

test("the recovery road whole: arrive by link, set a password, sign in with it", async () => {
  const store = createDoubleStore();
  const req = await requestMagicLink(store, { email: "rec@example.org", adultConfirmed: true }, NOW);
  const ver = await verifyMagicLink(store, { token: req.token }, NOW + 10, SECRET);
  assert.equal(ver.ok, true);

  // Before a password is set, the password road refuses —
  // with the one plain refusal, not a hint.
  const tooEarly = await signInWithPassword(store,
    { email: "rec@example.org", password: PASSWORD }, NOW + 20, SECRET);
  assert.equal(tooEarly.ok, false);
  assert.equal(tooEarly.reason, "sign-in-failed");

  const short = await setPassword(store, ver.account, { password: "short" }, NOW + 30);
  assert.equal(short.ok, false);
  assert.equal(short.reason, "password-short");

  const set = await setPassword(store, ver.account, { password: PASSWORD }, NOW + 40);
  assert.equal(set.ok, true);
  const signIn = await signInWithPassword(store,
    { email: "rec@example.org", password: PASSWORD }, NOW + 50, SECRET);
  assert.equal(signIn.ok, true);
  assert.equal(signIn.account.id, ver.account.id);

  // Setting a new one replaces the old.
  await setPassword(store, ver.account, { password: PASSWORD2 }, NOW + 60);
  const oldFails = await signInWithPassword(store,
    { email: "rec@example.org", password: PASSWORD }, NOW + 70, SECRET);
  assert.equal(oldFails.ok, false);
  const newWorks = await signInWithPassword(store,
    { email: "rec@example.org", password: PASSWORD2 }, NOW + 80, SECRET);
  assert.equal(newWorks.ok, true);
});

test("the brake: five failures cool the email; the window passes; success clears the count", async () => {
  const store = createDoubleStore();
  const email = "brake@example.org";
  await registerWithPassword(store,
    { email, password: PASSWORD, adultConfirmed: true }, NOW, SECRET);

  // Four failures, then a success — the count resets, so
  // the brake does not trip on old failures.
  for (let i = 0; i < 4; i++) {
    const fail = await signInWithPassword(store,
      { email, password: PASSWORD2 }, NOW + 100 + i, SECRET);
    assert.equal(fail.reason, "sign-in-failed");
  }
  const ok = await signInWithPassword(store,
    { email, password: PASSWORD }, NOW + 200, SECRET);
  assert.equal(ok.ok, true);

  // Five in a row trip it.
  for (let i = 0; i < 5; i++) {
    const fail = await signInWithPassword(store,
      { email, password: PASSWORD2 }, NOW + 300 + i, SECRET);
    assert.equal(fail.reason, "sign-in-failed");
  }
  // Inside the window even the RIGHT password waits, and
  // the answer names the wait, not the password.
  const waiting = await signInWithPassword(store,
    { email, password: PASSWORD }, NOW + 400, SECRET);
  assert.equal(waiting.ok, false);
  assert.equal(waiting.reason, "sign-in-wait");
  assert.ok(waiting.retryAfterMs > 0);

  // After the window (15 minutes from the fifth failure),
  // the right password signs in again.
  const after = await signInWithPassword(store,
    { email, password: PASSWORD }, NOW + 304 + 15 * 60 * 1000 + 1, SECRET);
  assert.equal(after.ok, true);
});

test("sealed lines ride for a password account exactly as for a link account", async () => {
  const store = createDoubleStore();
  const reg = await registerWithPassword(store,
    { email: "carry@example.org", password: PASSWORD, adultConfirmed: true }, NOW, SECRET);
  const line = sealedLine("s1:0123456789abcdef01234567", "aGVsbG8td29ybGQ=");
  const pushed = await pushLines(store, reg.account.id, [line]);
  assert.equal(pushed.ok, true);
  assert.deepEqual(pushed.accepted, [line.lineId]);
  const held = await pullLines(store, reg.account.id);
  assert.equal(held.lines.length, 1);
  assert.equal(held.lines[0].lineId, line.lineId);
});

test("no hash material in any answer the door gives", async () => {
  const store = createDoubleStore();
  const reg = await registerWithPassword(store,
    { email: "hash@example.org", password: PASSWORD, adultConfirmed: true }, NOW, SECRET);
  const auth = await store.getPasswordAuth(reg.account.id);
  assert.ok(auth && typeof auth.salt === "string" && typeof auth.hash === "string");
  const signIn = await signInWithPassword(store,
    { email: "hash@example.org", password: PASSWORD }, NOW + 10, SECRET);
  for (const answer of [reg, signIn]) {
    const wire = JSON.stringify(answer);
    assert.ok(!wire.includes(auth.salt), "the salt never leaves the store");
    assert.ok(!wire.includes(auth.hash), "the hash never leaves the store");
    assert.ok(!wire.includes(PASSWORD), "the password never comes back");
  }
});

test("account end deletes the password road with the rest", async () => {
  const store = createDoubleStore();
  const reg = await registerWithPassword(store,
    { email: "end@example.org", password: PASSWORD, adultConfirmed: true }, NOW, SECRET);
  await endAccount(store, reg.account);
  assert.equal(await store.getPasswordAuth(reg.account.id), null);
  const signIn = await signInWithPassword(store,
    { email: "end@example.org", password: PASSWORD }, NOW + 10, SECRET);
  assert.equal(signIn.ok, false);
  // The email is free again — a fresh account may stand.
  const fresh = await registerWithPassword(store,
    { email: "end@example.org", password: PASSWORD, adultConfirmed: true }, NOW + 20, SECRET);
  assert.equal(fresh.ok, true);
  assert.equal(fresh.account.id, reg.account.id,
    "the fresh account at the same email carries the same id — the formula, not the road");
});

test("the function answers the password road end to end against the double", async () => {
  process.env.ACCOUNTS_STORE = "double";
  process.env.ACCOUNTS_SESSION_SECRET = SECRET;
  process.env.ACCOUNTS_DEV_EXPOSE_TOKEN = "1";
  const { default: handler } = await import("../netlify/functions/accounts.mjs");
  const post = (body) => handler(new Request("https://codexofreality.org/.netlify/functions/accounts", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }));

  // Register through the wire; the answer's shape is
  // verify's shape, and nothing more.
  const reg = await (await post({
    action: "register", email: "wire@example.org",
    password: PASSWORD, adultConfirmed: true,
  })).json();
  assert.equal(reg.ok, true);
  assert.equal(reg.email, "wire@example.org");
  assert.equal(typeof reg.session, "string");
  assert.deepEqual(Object.keys(reg).sort(), ["accountId", "email", "ok", "session"]);

  const dup = await (await post({
    action: "register", email: "wire@example.org",
    password: PASSWORD2, adultConfirmed: true,
  })).json();
  assert.equal(dup.ok, false);
  assert.equal(dup.reason, "account-exists");

  const wrong = await (await post({
    action: "sign-in", email: "wire@example.org", password: PASSWORD2,
  })).json();
  assert.equal(wrong.ok, false);
  assert.equal(wrong.reason, "sign-in-failed");

  const signIn = await (await post({
    action: "sign-in", email: "wire@example.org", password: PASSWORD,
  })).json();
  assert.equal(signIn.ok, true);
  assert.equal(signIn.accountId, reg.accountId);

  // Sealed lines ride under the password session.
  const line = sealedLine("s1:fedcba9876543210fedcba98", "dHdv");
  const pushed = await (await post({
    action: "push", session: signIn.session, lines: [line],
  })).json();
  assert.deepEqual(pushed.accepted, [line.lineId]);
  const pulled = await (await post({
    action: "pull", session: signIn.session,
  })).json();
  assert.equal(pulled.lines.length, 1);

  // The recovery road through the wire: a link keeper
  // sets a password under the link's session, then signs
  // in with it.
  const link = await (await post({
    action: "request-link", email: "wirelink@example.org", adultConfirmed: true,
  })).json();
  assert.equal(link.ok, true);
  const verified = await (await post({ action: "verify", token: link.token })).json();
  assert.equal(verified.ok, true);
  const set = await (await post({
    action: "set-password", session: verified.session, password: PASSWORD,
  })).json();
  assert.equal(set.ok, true);
  const linkSignIn = await (await post({
    action: "sign-in", email: "wirelink@example.org", password: PASSWORD,
  })).json();
  assert.equal(linkSignIn.ok, true);
  assert.equal(linkSignIn.accountId, verified.accountId,
    "the link keeper and the password keeper are one account");

  // set-password without a session is refused at the gate.
  const noSession = await (await post({
    action: "set-password", password: PASSWORD,
  })).json();
  assert.equal(noSession.ok, false);
  assert.equal(noSession.reason, "session");
});
