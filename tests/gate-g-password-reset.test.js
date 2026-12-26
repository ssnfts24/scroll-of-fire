/*
 * Gate G — the password reset at the accounts door
 * (Nov 30, 2026, Aaron's word over his own screenshot
 * of the account screen failing him: "There should be
 * a way to get your password etc. Or to reset your
 * password." The password road had shipped with no
 * reset at all; he was right.)
 *
 * The protocol's shape is fixed with the app side, and
 * these pins hold it: request-password-reset {email}
 * always answers success-shaped (no account
 * enumeration); a 6-digit code, hash-only, 15 minutes,
 * single use, mailed through the existing mailer;
 * set-password-with-code {email, code, newPassword}
 * sets the password by the road's own hashing and
 * returns the same success shape as a password sign-in.
 *
 * Like its sibling suites, every proof runs against
 * the DOUBLE store and the DOUBLE mailer transport —
 * DOUBLE proofs; the live proof rides the door's
 * standing one. The function harness at the end is
 * live-shaped: the real accounts handler, its webhook
 * delivery routed into the real mailer handler, and
 * the code read back out of the mailer's outbox — the
 * keeper's inbox, in the double's shape. No real
 * credential appears here: every password is a test
 * value, named as one.
 */

import { test } from "node:test";
import assert from "node:assert/strict";

import {
  RESET_LIMIT,
  RESET_TTL_MS,
  RESET_WINDOW_MS,
  endAccount,
  readSession,
  registerWithPassword,
  requestMagicLink,
  requestPasswordReset,
  setPasswordWithCode,
  sha256Hex,
  signInWithPassword,
  verifyMagicLink,
} from "../netlify/functions/lib/accounts-core.mjs";
import { createDoubleStore } from "../netlify/functions/lib/accounts-store-double.mjs";
import {
  RESET_PURPOSE,
  composeResetMessage,
  validateDelivery,
} from "../netlify/functions/lib/accounts-mailer-core.mjs";
import {
  clearDoubleOutbox,
  doubleOutbox,
} from "../netlify/functions/lib/accounts-mailer-transport-double.mjs";

const SECRET = "test-session-secret-not-a-credential";
const PASSWORD = "test-password-not-a-credential";
const PASSWORD2 = "second-test-password-not-a-credential";
const NOW = Date.parse("2026-11-30T12:00:00.000Z");

async function registered(store, email = "keeper@example.org", at = NOW) {
  const reg = await registerWithPassword(store,
    { email, password: PASSWORD, adultConfirmed: true }, at, SECRET);
  assert.equal(reg.ok, true);
  return reg;
}

test("a code is issued only for a standing account; the request never says which", async () => {
  const store = createDoubleStore();
  await registered(store);

  const known = await requestPasswordReset(store, { email: "Keeper@Example.org" }, NOW);
  assert.equal(known.ok, true);
  assert.equal(known.issued, true);
  assert.match(known.code, /^\d{6}$/, "a six-digit code");

  const unknown = await requestPasswordReset(store, { email: "nobody@example.org" }, NOW);
  assert.deepEqual(
    { ok: unknown.ok, issued: unknown.issued },
    { ok: true, issued: false },
    "an unknown email is answered in the same shape, with nothing issued");

  const malformed = await requestPasswordReset(store, { email: "not-an-email" }, NOW);
  assert.deepEqual(
    { ok: malformed.ok, issued: malformed.issued },
    { ok: true, issued: false },
    "a malformed email likewise — the shape never varies");

  // Only the hash is stored: the record names the code
  // by its hash and holds no copy of the code itself.
  const record = await store.getResetCode("keeper@example.org");
  assert.equal(record.hash, sha256Hex(`reset:keeper@example.org:${known.code}`));
  assert.equal(record.usedAt, null);
  assert.equal(record.expiresAt, NOW + RESET_TTL_MS);
  assert.ok(!("code" in record), "the raw code is never a stored field");
});

test("the reset round trip: wrong code refused, right code sets, old password dies", async () => {
  const store = createDoubleStore();
  const reg = await registered(store);
  const { code } = await requestPasswordReset(store, { email: "keeper@example.org" }, NOW + 1);

  const wrongCode = code === "000000" ? "000001" : "000000";
  const wrong = await setPasswordWithCode(store,
    { email: "keeper@example.org", code: wrongCode, newPassword: PASSWORD2 }, NOW + 2, SECRET);
  assert.deepEqual(wrong, { ok: false, reason: "reset-refused" });

  // A wrong try changes nothing: the old password stands.
  const stillOld = await signInWithPassword(store,
    { email: "keeper@example.org", password: PASSWORD }, NOW + 3, SECRET);
  assert.equal(stillOld.ok, true);

  const set = await setPasswordWithCode(store,
    { email: "keeper@example.org", code, newPassword: PASSWORD2 }, NOW + 4, SECRET);
  assert.equal(set.ok, true);
  // The same success shape a password sign-in returns,
  // for the same account the identity law names.
  assert.equal(set.account.id, reg.account.id);
  // The security cures' session epochs (F3, Dec 24, 2026) ride the
  // record lawfully: a reset bumps the epoch so every session
  // minted before it dies — the record's keys are exactly these
  // four now (merge train, Dec 25, 2026; the epoch's own behaviour
  // is pinned in security-audit-cures.test.js).
  assert.deepEqual(Object.keys(set.account).sort(), ["createdAt", "email", "id", "sessionEpoch"]);
  const payload = readSession(set.session, SECRET, NOW + 5);
  assert.equal(payload.accountId, reg.account.id);

  const oldDead = await signInWithPassword(store,
    { email: "keeper@example.org", password: PASSWORD }, NOW + 6, SECRET);
  assert.deepEqual(oldDead, { ok: false, reason: "sign-in-failed" });
  const newWorks = await signInWithPassword(store,
    { email: "keeper@example.org", password: PASSWORD2 }, NOW + 7, SECRET);
  assert.equal(newWorks.ok, true);
  assert.equal(newWorks.account.id, reg.account.id);
});

test("a used code is refused — single use, burned on success", async () => {
  const store = createDoubleStore();
  await registered(store);
  const { code } = await requestPasswordReset(store, { email: "keeper@example.org" }, NOW);
  const set = await setPasswordWithCode(store,
    { email: "keeper@example.org", code, newPassword: PASSWORD2 }, NOW + 1, SECRET);
  assert.equal(set.ok, true);
  const reuse = await setPasswordWithCode(store,
    { email: "keeper@example.org", code, newPassword: PASSWORD }, NOW + 2, SECRET);
  assert.deepEqual(reuse, { ok: false, reason: "reset-refused" });
});

test("an expired code is refused, in the same one refusal", async () => {
  const store = createDoubleStore();
  await registered(store);
  const { code } = await requestPasswordReset(store, { email: "keeper@example.org" }, NOW);
  const late = await setPasswordWithCode(store,
    { email: "keeper@example.org", code, newPassword: PASSWORD2 },
    NOW + RESET_TTL_MS + 1, SECRET);
  assert.deepEqual(late, { ok: false, reason: "reset-refused" });
  // And an unknown email is refused in exactly the same
  // words — the refusal never says which failure it was.
  const noAccount = await setPasswordWithCode(store,
    { email: "nobody@example.org", code, newPassword: PASSWORD2 }, NOW + 1, SECRET);
  assert.deepEqual(noAccount, { ok: false, reason: "reset-refused" });
});

test("asking again kills the code before it; five wrong tries burn a live code", async () => {
  const store = createDoubleStore();
  await registered(store);
  const first = await requestPasswordReset(store, { email: "keeper@example.org" }, NOW);
  const second = await requestPasswordReset(store, { email: "keeper@example.org" }, NOW + 1);
  assert.notEqual(first.code, second.code);
  const stale = await setPasswordWithCode(store,
    { email: "keeper@example.org", code: first.code, newPassword: PASSWORD2 }, NOW + 2, SECRET);
  assert.deepEqual(stale, { ok: false, reason: "reset-refused" },
    "the replaced code is dead, though it never expired and was never used");

  const wrongCode = second.code === "000000" ? "000001" : "000000";
  for (let i = 0; i < 5; i++) {
    const tryIt = await setPasswordWithCode(store,
      { email: "keeper@example.org", code: wrongCode, newPassword: PASSWORD2 }, NOW + 3 + i, SECRET);
    assert.deepEqual(tryIt, { ok: false, reason: "reset-refused" });
  }
  const burned = await setPasswordWithCode(store,
    { email: "keeper@example.org", code: second.code, newPassword: PASSWORD2 }, NOW + 10, SECRET);
  assert.deepEqual(burned, { ok: false, reason: "reset-refused" },
    "after five wrong tries, even the right code is refused");
});

test("the rate limit: three codes an hour, the fourth request issues nothing", async () => {
  const store = createDoubleStore();
  await registered(store);
  for (let i = 0; i < RESET_LIMIT; i++) {
    const r = await requestPasswordReset(store, { email: "keeper@example.org" }, NOW + i);
    assert.equal(r.issued, true, `code ${i + 1} of the window issues`);
  }
  const over = await requestPasswordReset(store, { email: "keeper@example.org" }, NOW + 10);
  assert.deepEqual({ ok: over.ok, issued: over.issued }, { ok: true, issued: false },
    "past the limit the answer keeps its shape and issues nothing");
  const nextWindow = await requestPasswordReset(store,
    { email: "keeper@example.org" }, NOW + RESET_WINDOW_MS + 1);
  assert.equal(nextWindow.issued, true, "a new window issues again");
});

test("a short new password is a shape refusal, and the code survives it", async () => {
  const store = createDoubleStore();
  await registered(store);
  const { code } = await requestPasswordReset(store, { email: "keeper@example.org" }, NOW);
  const short = await setPasswordWithCode(store,
    { email: "keeper@example.org", code, newPassword: "short" }, NOW + 1, SECRET);
  assert.deepEqual(short, { ok: false, reason: "password-short" });
  const set = await setPasswordWithCode(store,
    { email: "keeper@example.org", code, newPassword: PASSWORD2 }, NOW + 2, SECRET);
  assert.equal(set.ok, true, "the code was not spent by the shape refusal");
});

test("the reset serves a link-first account, under the same identity law", async () => {
  const store = createDoubleStore();
  const req = await requestMagicLink(store, { email: "linkfirst@example.org", adultConfirmed: true }, NOW);
  const verified = await verifyMagicLink(store, { token: req.token }, NOW + 1, SECRET);
  assert.equal(verified.ok, true);

  const { code } = await requestPasswordReset(store, { email: "linkfirst@example.org" }, NOW + 2);
  const set = await setPasswordWithCode(store,
    { email: "linkfirst@example.org", code, newPassword: PASSWORD }, NOW + 3, SECRET);
  assert.equal(set.ok, true);
  assert.equal(set.account.id, verified.account.id,
    "the reset sets the first password on the very account the link made");
  const signIn = await signInWithPassword(store,
    { email: "linkfirst@example.org", password: PASSWORD }, NOW + 4, SECRET);
  assert.equal(signIn.ok, true);
});

test("account end deletes the reset rows with the rest", async () => {
  const store = createDoubleStore();
  const reg = await registered(store);
  await requestPasswordReset(store, { email: "keeper@example.org" }, NOW);
  assert.ok(await store.getResetCode("keeper@example.org"));
  assert.ok(await store.getResetGuard("keeper@example.org"));
  await endAccount(store, reg.account);
  assert.equal(await store.getResetCode("keeper@example.org"), null);
  assert.equal(await store.getResetGuard("keeper@example.org"), null);
});

test("the mailer takes the reset purpose bare, and refuses every other", () => {
  const good = validateDelivery(
    { email: "Keeper@Example.org", code: "123456", purpose: RESET_PURPOSE });
  assert.equal(good.ok, true);
  assert.equal(good.email, "keeper@example.org");
  assert.equal(good.code, "123456");

  assert.equal(validateDelivery(
    { email: "a@b.co", code: "12345", purpose: RESET_PURPOSE }).reason, "code-shape");
  assert.equal(validateDelivery(
    { email: "a@b.co", code: "abcdef", purpose: RESET_PURPOSE }).reason, "code-shape");
  assert.equal(validateDelivery(
    { email: "a@b.co", code: 123456, purpose: RESET_PURPOSE }).reason, "code-shape");
  assert.equal(validateDelivery(
    { email: "not-an-email", code: "123456", purpose: RESET_PURPOSE }).reason, "email-shape");
  assert.equal(validateDelivery(
    { email: "a@b.co", code: "123456", purpose: "newsletter" }).reason, "purpose-refused",
    "the fence stands: no purpose but the door's own two is carried");

  // A reset delivery that arrives carrying a link is
  // still only a code: the composed message has no link
  // in it to ride.
  const message = composeResetMessage(good, { from: "sign-in@codexofreality.org" });
  assert.equal(message.to, "keeper@example.org");
  assert.ok(message.text.includes(
    "Your Codex of Reality password reset code is 123456."));
  assert.ok(!/https?:\/\//.test(message.text), "no link rides the reset mail");
});

/* ---------- the function, live-shaped ---------- */

process.env.ACCOUNTS_STORE = "double";
process.env.ACCOUNTS_SESSION_SECRET = SECRET;
process.env.ACCOUNTS_MAILER_TRANSPORT = "double";
process.env.ACCOUNTS_EMAIL_WEBHOOK =
  "https://codexofreality.org/.netlify/functions/accounts-mailer";
delete process.env.ACCOUNTS_DEV_EXPOSE_TOKEN;

const { default: accountsHandler } = await import("../netlify/functions/accounts.mjs");
const { default: mailerHandler } = await import("../netlify/functions/accounts-mailer.mjs");

/* The webhook road, in-process: the accounts function's
 * delivery fetch lands in the real mailer handler, whose
 * double transport holds what a keeper's inbox would. */
const realFetch = globalThis.fetch;
globalThis.fetch = async (url, init) => {
  if (String(url) === process.env.ACCOUNTS_EMAIL_WEBHOOK) {
    return mailerHandler(new Request(url, init));
  }
  return realFetch(url, init);
};

async function post(body) {
  const res = await accountsHandler(new Request(
    "https://codexofreality.org/.netlify/functions/accounts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }));
  return { status: res.status, data: await res.json() };
}

test("the function, whole: register, code by mail, reset, sign in with the new password", async () => {
  clearDoubleOutbox();
  const reg = await post({
    action: "register",
    email: "door@example.org",
    password: PASSWORD,
    adultConfirmed: true,
  });
  assert.equal(reg.status, 200);
  assert.equal(reg.data.ok, true);

  // The request answers one success shape for a standing
  // account and for a stranger alike — byte-identical.
  const known = await post({ action: "request-password-reset", email: "door@example.org" });
  assert.equal(known.status, 200);
  assert.deepEqual(known.data, { ok: true });
  const unknown = await post({ action: "request-password-reset", email: "ghost@example.org" });
  assert.equal(unknown.status, 200);
  assert.deepEqual(unknown.data, known.data,
    "no enumeration: the two answers cannot be told apart");

  // Exactly one mail went out, to the standing account,
  // carrying the code in the directed plain words.
  const outbox = doubleOutbox();
  assert.equal(outbox.length, 1);
  assert.equal(outbox[0].to, "door@example.org");
  const match = outbox[0].text.match(/password reset code is (\d{6})\./);
  assert.ok(match, "the code stands in the mail, as the keeper would read it");
  const code = match[1];

  const wrong = await post({
    action: "set-password-with-code",
    email: "door@example.org",
    code: code === "000000" ? "000001" : "000000",
    newPassword: PASSWORD2,
  });
  assert.equal(wrong.status, 400);
  assert.deepEqual(wrong.data, { ok: false, reason: "reset-refused" });

  const set = await post({
    action: "set-password-with-code",
    email: "door@example.org",
    code,
    newPassword: PASSWORD2,
  });
  assert.equal(set.status, 200);
  assert.equal(set.data.ok, true);
  assert.equal(set.data.accountId, reg.data.accountId,
    "the reset signs in the same account register made");
  assert.equal(typeof set.data.session, "string");

  const oldDead = await post({
    action: "sign-in", email: "door@example.org", password: PASSWORD,
  });
  assert.equal(oldDead.status, 400);
  assert.equal(oldDead.data.reason, "sign-in-failed");
  const newWorks = await post({
    action: "sign-in", email: "door@example.org", password: PASSWORD2,
  });
  assert.equal(newWorks.status, 200);
  assert.equal(newWorks.data.ok, true);

  const reuse = await post({
    action: "set-password-with-code",
    email: "door@example.org",
    code,
    newPassword: PASSWORD,
  });
  assert.equal(reuse.status, 400);
  assert.deepEqual(reuse.data, { ok: false, reason: "reset-refused" },
    "the code that already served is refused at the door too");
});
