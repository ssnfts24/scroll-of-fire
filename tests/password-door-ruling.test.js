/*
 * The password door — Aaron's ruling, Dec 19, 2026:
 * "Password accounts — password at the door, magic link
 * kept for recovery." The password road itself stands
 * proven in gate-g-password-accounts.test.js (Nov 30,
 * 2026); this file proves what the ruling adds and
 * names:
 *
 *   - the brake's second half: failures counted per
 *     SOURCE as well as per email — twenty failures from
 *     one source cool the whole source, whichever emails
 *     were tried, while another source walks in freely;
 *     a success starts a source's count clean;
 *   - the ruling wired through the function: the source
 *     arrives on the request's own headers, and the
 *     recovery road runs end to end at the door — link
 *     in, set a password, the old one dead, the new one
 *     signing in;
 *   - hash-only storage, read back from the store's own
 *     shape: the held record is salt + hash and nothing
 *     else, the plain password stands nowhere in it,
 *     and no road's answer carries hash material;
 *   - the set face on the account page: asked once,
 *     confirmed once (two fields, one act), the rule in
 *     one plain line, a mismatch named on the page.
 *
 * DOUBLE proofs, like the rest of the accounts family;
 * the live proof rides the door's standing one. Every
 * password below is a test value, named as one.
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

import {
  registerWithPassword,
  setPassword,
  signInWithPassword,
  SOURCE_BRAKE_MS,
  SOURCE_BRAKE_THRESHOLD,
} from "../netlify/functions/lib/accounts-core.mjs";
import { createDoubleStore } from "../netlify/functions/lib/accounts-store-double.mjs";

const SECRET = "test-session-secret-not-a-credential";
const PASSWORD = "test-password-not-a-credential";
const PASSWORD2 = "second-test-password-not-a-credential";
const NOW = Date.parse("2026-12-19T18:45:00.000Z");
const SRC = "203.0.113.7";
const SRC2 = "198.51.100.9";

test("the source brake: twenty failures from one source cool the whole source", async () => {
  const store = createDoubleStore();
  const reg = await registerWithPassword(store,
    { email: "door@example.org", password: PASSWORD, adultConfirmed: true }, NOW, SECRET);
  assert.equal(reg.ok, true);

  // Nineteen failures from SRC, each against a stranger
  // email of its own (so no email's own brake can trip):
  // the count is the source's, not any email's.
  for (let i = 0; i < SOURCE_BRAKE_THRESHOLD - 1; i++) {
    const fail = await signInWithPassword(store,
      { email: `stranger${i}@example.org`, password: PASSWORD2, source: SRC },
      NOW + 100 + i, SECRET);
    assert.equal(fail.reason, "sign-in-failed");
  }
  // Not yet cooled: the right password from SRC signs in,
  // and the success starts the source's count clean.
  const ok = await signInWithPassword(store,
    { email: "door@example.org", password: PASSWORD, source: SRC }, NOW + 500, SECRET);
  assert.equal(ok.ok, true);

  // Twenty fresh failures trip it.
  for (let i = 0; i < SOURCE_BRAKE_THRESHOLD; i++) {
    const fail = await signInWithPassword(store,
      { email: `other${i}@example.org`, password: PASSWORD2, source: SRC },
      NOW + 1000 + i, SECRET);
    assert.equal(fail.reason, "sign-in-failed");
  }
  // Inside the window even the RIGHT password from SRC
  // waits — the answer names the wait, not the password.
  const waiting = await signInWithPassword(store,
    { email: "door@example.org", password: PASSWORD, source: SRC }, NOW + 2000, SECRET);
  assert.equal(waiting.ok, false);
  assert.equal(waiting.reason, "sign-in-wait");
  assert.ok(waiting.retryAfterMs > 0);

  // Another source is untouched by SRC's cooling.
  const other = await signInWithPassword(store,
    { email: "door@example.org", password: PASSWORD, source: SRC2 }, NOW + 2001, SECRET);
  assert.equal(other.ok, true);

  // And after the window, SRC signs in again.
  const after = await signInWithPassword(store,
    { email: "door@example.org", password: PASSWORD, source: SRC },
    NOW + 1000 + SOURCE_BRAKE_THRESHOLD + SOURCE_BRAKE_MS + 1, SECRET);
  assert.equal(after.ok, true);
});

test("no source named, no source brake: the email brake alone stands", async () => {
  const store = createDoubleStore();
  await registerWithPassword(store,
    { email: "plain@example.org", password: PASSWORD, adultConfirmed: true }, NOW, SECRET);
  // More failures than the source threshold, spread over
  // emails, with no source named: nothing cools but each
  // email's own count, and the right password still walks
  // in — the source brake exists only where a source is.
  for (let i = 0; i < SOURCE_BRAKE_THRESHOLD + 5; i++) {
    const fail = await signInWithPassword(store,
      { email: `ghost${i}@example.org`, password: PASSWORD2 }, NOW + 100 + i, SECRET);
    assert.equal(fail.reason, "sign-in-failed");
  }
  const ok = await signInWithPassword(store,
    { email: "plain@example.org", password: PASSWORD }, NOW + 500, SECRET);
  assert.equal(ok.ok, true);
});

test("hash-only storage, read back from the store's own shape", async () => {
  const store = createDoubleStore();
  const reg = await registerWithPassword(store,
    { email: "vault@example.org", password: PASSWORD, adultConfirmed: true }, NOW, SECRET);
  assert.equal(reg.ok, true);

  const held = await store.getPasswordAuth(reg.account.id);
  // The held record is exactly salt + hash + the seat's
  // own bookkeeping — and the plain password stands
  // nowhere in it.
  assert.deepEqual(Object.keys(held).sort(), ["accountId", "hash", "salt", "updatedAt"]);
  assert.equal(JSON.stringify(held).includes(PASSWORD), false);
  assert.ok(held.salt.length >= 16);
  assert.ok(held.hash.length >= 64);

  // No road's answer carries the hash material either.
  const signIn = await signInWithPassword(store,
    { email: "vault@example.org", password: PASSWORD }, NOW + 10, SECRET);
  assert.equal(signIn.ok, true);
  assert.equal(JSON.stringify(signIn).includes(held.hash), false);
  assert.equal(JSON.stringify(signIn).includes(held.salt), false);
  assert.equal(JSON.stringify(reg).includes(held.hash), false);

  // Setting a fresh password replaces the held record
  // whole: new salt, new hash, the old password dead.
  const before = { salt: held.salt, hash: held.hash };
  await setPassword(store, reg.account, { password: PASSWORD2 }, NOW + 20);
  const replaced = await store.getPasswordAuth(reg.account.id);
  assert.notEqual(replaced.salt, before.salt);
  assert.notEqual(replaced.hash, before.hash);
  const oldFails = await signInWithPassword(store,
    { email: "vault@example.org", password: PASSWORD }, NOW + 30, SECRET);
  assert.equal(oldFails.ok, false);
});

test("the ruling wired through the function: source header, and recovery by link end to end", async () => {
  process.env.ACCOUNTS_STORE = "double";
  process.env.ACCOUNTS_SESSION_SECRET = SECRET;
  process.env.ACCOUNTS_DEV_EXPOSE_TOKEN = "1";
  const { default: handler } = await import("../netlify/functions/accounts.mjs");
  const post = (body, ip) => handler(new Request("https://codexofreality.org/.netlify/functions/accounts", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(ip ? { "x-nf-client-connection-ip": ip } : {}),
    },
    body: JSON.stringify(body),
  }));

  const state = await (await handler(new Request(
    "https://codexofreality.org/.netlify/functions/accounts"))).json();
  assert.equal(state.signIn, "password-or-magic-link");

  const reg = await (await post(
    { action: "register", email: "wire@example.org", password: PASSWORD, adultConfirmed: true },
    SRC)).json();
  assert.equal(reg.ok, true);

  // Twenty failures from one source cool it at the door
  // itself: the right password from that source waits,
  // from another it signs in.
  for (let i = 0; i < SOURCE_BRAKE_THRESHOLD; i++) {
    const fail = await (await post(
      { action: "sign-in", email: `wire${i}@example.org`, password: PASSWORD2 }, SRC)).json();
    assert.equal(fail.reason, "sign-in-failed");
  }
  const waiting = await (await post(
    { action: "sign-in", email: "wire@example.org", password: PASSWORD }, SRC)).json();
  assert.equal(waiting.ok, false);
  assert.equal(waiting.reason, "sign-in-wait");
  const walksIn = await (await post(
    { action: "sign-in", email: "wire@example.org", password: PASSWORD }, SRC2)).json();
  assert.equal(walksIn.ok, true);

  // Recovery, as ruled: the magic link is the way back.
  // In by link, set a fresh password; the old one dies
  // whole and the new one signs in.
  const link = await (await post(
    { action: "request-link", email: "wire@example.org", adultConfirmed: true })).json();
  assert.equal(link.ok, true);
  assert.equal(typeof link.token, "string");
  const verified = await (await post({ action: "verify", token: link.token })).json();
  assert.equal(verified.ok, true);
  const set = await (await post(
    { action: "set-password", session: verified.session, password: PASSWORD2 })).json();
  assert.equal(set.ok, true);
  const oldDead = await (await post(
    { action: "sign-in", email: "wire@example.org", password: PASSWORD }, SRC2)).json();
  assert.equal(oldDead.ok, false);
  assert.equal(oldDead.reason, "sign-in-failed");
  const newWorks = await (await post(
    { action: "sign-in", email: "wire@example.org", password: PASSWORD2 }, SRC2)).json();
  assert.equal(newWorks.ok, true);
});

test("the set face: asked once, confirmed once, the rule in one plain line", async () => {
  const pageHtml = await readFile(new URL("../docs/account.html", import.meta.url), "utf8");
  // CSP cure (Dec 25, 2026): the page's own script moved to an external file under
  // assets/js/inline/; read it with the page.
  const pageScripts = await Promise.all([...pageHtml.matchAll(/src="assets\/js\/inline\/([a-f0-9]+\.js)"/g)]
    .map((m) => readFile(new URL("../docs/assets/js/inline/" + m[1], import.meta.url), "utf8")));
  const page = pageHtml + "\n" + pageScripts.join("\n");
  // Two fields, one act.
  assert.ok(page.includes('id="acct-new-password"'));
  assert.ok(page.includes('id="acct-new-password-confirm"'));
  assert.ok(page.includes("Type it once more"));
  // The rule, in one plain line.
  assert.ok(page.includes("at least 8 characters"));
  // A mismatch is named on the page, before the door is
  // asked at all.
  assert.ok(page.includes("The two typings do not match"));
  assert.ok(page.includes('getElementById("acct-new-password-confirm")'));
  // And the sign-in refusal names the door's other roads.
  assert.ok(page.includes("or use the sign-in link at the bottom of this page"));
});
