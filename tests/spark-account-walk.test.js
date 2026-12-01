/* The Spark's account walkthrough (Aaron, Nov 29, 2026): the
 * Spark offers to walk a visitor through setting up an account.
 * These pins hold its fences: consent first, it guides and
 * points but never fills the form, the mailer's honest state is
 * spoken at the email step, and a Spark that stands is named
 * and travels in — nobody starts over. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const DOCS = path.join(__dirname, "..", "docs");
const ACCOUNT = fs.readFileSync(path.join(DOCS, "account.html"), "utf8");
const WALK = fs.readFileSync(path.join(DOCS, "assets/js/spark-account-walk.js"), "utf8");

test("the account page carries the walk, offered in the Spark's speech", () => {
  assert.match(ACCOUNT, /id="acct-walk-start"/, "the offer's consent button stands");
  assert.match(ACCOUNT, /Walk me through it/);
  assert.match(ACCOUNT, /id="acct-walk-steps" hidden/, "the steps wait, hidden, for consent");
  assert.match(ACCOUNT, /spark-account-walk\.js/, "the page loads the walkthrough");
  assert.match(ACCOUNT, /spark-speech\.css/, "the speech wears the board-wide treatment");
  assert.match(ACCOUNT, /class="spark-says" id="acct-walk-offer"/, "the offer is spoken, not printed");
});

test("consent first: nothing is pointed at until the keeper taps to begin", () => {
  assert.match(WALK, /startBtn\.addEventListener\("click"/, "the walk starts on the keeper's tap");
  const startAt = WALK.indexOf('startBtn.addEventListener("click"');
  const firstShowCall = WALK.indexOf("show();");
  assert.ok(firstShowCall > startAt,
    "the walk is first shown from inside the consent tap — no call site precedes it");
  assert.ok(!/show\(\)/.test(WALK.slice(0, startAt).replace(/function show\(\)/, "")),
    "no earlier code path shows a step");
});

test("the walk never fills the form: no values set, no clicks, no link requested", () => {
  assert.ok(!/\.value\s*=/.test(WALK), "the walk sets no field's value");
  assert.ok(!/\.click\(\)/.test(WALK), "the walk presses nothing");
  assert.ok(!/requestLink/.test(WALK), "the walk never asks the door for a link");
  assert.ok(!/\.checked\s*=/.test(WALK), "the walk ticks no box");
});

test("at the email step the walk speaks the mailer's honest state", () => {
  /* RE-PINNED Nov 30, 2026: the mailer is live and proven
   * (a link answered delivery:"sent" Nov 29, 2026), and
   * the password road stands beside the link road. The
   * walk now speaks the new truth at the same step, and
   * the stale claim stays out of the Spark's mouth. */
  assert.match(WALK, /links are being sent/);
  assert.ok(!/not being sent/.test(WALK),
    "the stale claim — links waiting on a final switch — is never spoken");
  assert.match(WALK, /never my passport/,
    "the walk says what the password is not, at the field where it is typed");
  assert.match(WALK, /target: "acct-email"/, "the truth is spoken at the email field itself");
});

test("Spark-first: a standing Spark is named, and the walk says it travels in whole", () => {
  assert.match(WALK, /displayName/, "the standing Spark is read by its own name");
  assert.match(WALK, /older than any account/);
  assert.match(WALK, /travel in whole|travels in whole/);
  assert.match(WALK, /no Spark stands on this device yet/, "and where none stands, the speech says so — no stand-in");
});

test("the walk points at the real controls, in the form's own order", () => {
  /* RE-PINNED Nov 30, 2026 (the account redesign): the
   * adult checkbox is gone — creating the account is the
   * saying — so the walk's second stop is the plain adult
   * line; the reset line and the link road's line follow,
   * in the order the redesigned form presents them. */
  const email = WALK.indexOf('target: "acct-email"');
  const adult = WALK.indexOf('target: "acct-adult-line"');
  const forgot = WALK.indexOf('target: "acct-forgot"');
  const link = WALK.indexOf('target: "acct-link-line"');
  assert.ok(email > -1 && adult > email && forgot > adult && link > forgot,
    "email, then the adult line, then the way back in, then the link road — the road as the form walks it");
  for (const id of ["acct-email", "acct-adult-line", "acct-forgot", "acct-link-line", "acct-carry"]) {
    assert.ok(ACCOUNT.includes(`id="${id}"`), `the pointed-at control exists: ${id}`);
  }
});
