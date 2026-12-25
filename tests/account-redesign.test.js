/*
 * The account page, redesigned (Nov 30, 2026, Aaron's
 * word over his own screenshot: "Redesign this sign in.
 * And sign up. It's too difficult. Other websites are
 * way easier. There should be a way to get your password
 * etc. Or to reset your password.").
 *
 * These pins hold the new shape: two clear modes, the
 * reset standing on the page under the password field,
 * the link road quiet behind one line, and no blocking
 * adult checkbox — the plain line by the Create button
 * carries the saying, and creating is the confirmation.
 * The truths the older pins hold (the sealed-copy
 * disclosure, "links are being sent", "not your Spark's
 * passport") stand untouched in app-surface-truth.
 */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const pageHtml = fs.readFileSync(
  path.join(__dirname, "..", "docs", "account.html"), "utf8");
// CSP cure (Dec 25, 2026): the page's own wiring script moved to an
// external file under assets/js/inline/; page assertions read the page
// together with the script files it loads, as the browser does.
const page = pageHtml + "\n" + [...pageHtml.matchAll(/src="assets\/js\/inline\/([a-f0-9]+\.js)"/g)]
  .map((m) => fs.readFileSync(path.join(__dirname, "..", "docs", "assets", "js", "inline", m[1]), "utf8"))
  .join("\n");
const client = fs.readFileSync(
  path.join(__dirname, "..", "docs", "assets", "js", "spark-account.js"), "utf8");
const signedOut = page.slice(
  page.indexOf('id="signed-out"'), page.indexOf('id="signed-in"'));

test("two clear modes stand at the top of the door", () => {
  assert.ok(signedOut.includes('id="acct-mode-signin"'), "a Sign in mode");
  assert.ok(signedOut.includes('id="acct-mode-create"'), "a Create account mode");
  assert.ok(signedOut.includes('id="acct-panel-signin"'), "the sign-in panel");
  assert.ok(signedOut.includes('id="acct-panel-create" hidden'),
    "the create panel waits behind the switch");
  assert.ok(signedOut.includes('id="acct-signin"'), "the Sign in button stands");
  assert.ok(signedOut.includes('id="acct-register"'), "the Create button stands");
});

test("Forgot your password? stands right under the password field, and the reset is on the page", () => {
  const passwordAt = signedOut.indexOf('id="acct-password"');
  const forgotAt = signedOut.indexOf('id="acct-forgot"');
  assert.ok(passwordAt > -1 && forgotAt > passwordAt,
    "the reset's line follows the password field directly");
  assert.ok(signedOut.includes("Forgot your password?"));
  for (const id of ["acct-reset", "acct-reset-email", "acct-reset-send",
    "acct-reset-code", "acct-reset-password", "acct-reset-set", "acct-reset-again"]) {
    assert.ok(signedOut.includes(`id="${id}"`), `the reset stands on the page: ${id}`);
  }
  assert.ok(page.includes("api.requestPasswordReset("),
    "the page asks the door for a code");
  assert.ok(page.includes("api.setPasswordWithCode("),
    "the page sets the new password with the code");
});

test("no blocking adult checkbox: a plain line carries the saying", () => {
  assert.ok(!signedOut.includes('id="acct-adult"'),
    "the checkbox is gone from the form");
  assert.ok(!page.includes("I am an adult"),
    "the tick-to-proceed wording is gone with it");
  assert.ok(signedOut.includes('id="acct-adult-line"'),
    "the plain line stands in its place");
  assert.ok(signedOut.includes("Creating an account says"),
    "the line says what creating means");
  assert.ok(page.includes("api.register(") && page.includes("true"),
    "the act of creating carries the confirmation to the door");
});

test("the link road is quiet: one line, its working folded behind it", () => {
  assert.ok(signedOut.includes('id="acct-link-line"'), "the one line stands");
  assert.ok(signedOut.includes("Get a sign-in link by email, the recovery road"),
    "the link is named the recovery road (the password door ruled Dec 19, 2026, supersedes the Dec 18 wording this pin once held)");
  assert.ok(signedOut.includes('id="acct-link-road" hidden'),
    "the road's working waits folded behind the line");
  assert.ok(signedOut.includes('id="acct-request"'),
    "the request button still stands, inside the fold");
});

test("the client speaks both new actions, and holds the reset's session like every road's", () => {
  assert.ok(client.includes('action: "request-password-reset"'));
  assert.ok(client.includes('action: "set-password-with-code"'));
  assert.ok(client.includes("requestPasswordReset: requestPasswordReset"));
  assert.ok(client.includes("setPasswordWithCode: setPasswordWithCode"));
  const resetAt = client.indexOf("function setPasswordWithCode");
  const after = client.slice(resetAt, resetAt + 500);
  assert.ok(after.includes("holdSession(r.data)"),
    "a session the reset grants is held the one way every road's is");
});

test("the error words point somewhere: a wrong password names the reset", () => {
  assert.ok(page.includes("tap Forgot your password? and set a new one"),
    "the sign-in refusal offers the way back, not a dead end");
  assert.ok(page.includes("that code does not work"),
    "the code refusal is plain, and points at sending a new one");
});
