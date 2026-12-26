"use strict";
/*
 * The account door's link landing (Dec 25, 2026, site surge
 * Hound 6): a stranger who taps a sign-in link that is spent,
 * expired, or mistyped must be told, in one plain line, what
 * happened and what to do next. Before this strike the verify
 * handler simply re-rendered the signed-out form in silence —
 * the door's one stranded state. The pins: the failure line
 * stands, both the resolved-refusal and the rejected-promise
 * shapes land on it, a refusal to make a link is answered in
 * the door's own plain words, signing out says what happened,
 * and a failed end-account is never silent.
 */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const pageHtml = fs.readFileSync(path.join(__dirname, "..", "docs", "account.html"), "utf8");
// Merge train (Dec 25, 2026): the CSP cure moved the page's own
// wiring script to an external file under assets/js/inline/; page
// assertions read the page together with the script files it
// loads, as the browser does — the same teaching the CSP strike
// gave the other account tests. Assertions unchanged in meaning.
const page = pageHtml + "\n" + [...pageHtml.matchAll(/src="assets\/js\/inline\/([a-f0-9]+\.js)"/g)]
  .map((m) => fs.readFileSync(path.join(__dirname, "..", "docs", "assets", "js", "inline", m[1]), "utf8"))
  .join("\n");

test("a sign-in link that does not land says so, in one plain line", () => {
  assert.ok(page.includes("function linkDidNotLand()"), "the landing-failure line stands");
  assert.ok(page.includes("That sign-in link did not sign you in."), "what happened is named");
  assert.ok(page.includes("A link works "), "the once-and-fifteen-minutes rule is named as the cause");
  assert.ok(page.includes("ask for a fresh link at the bottom "), "the next step is named");
  assert.ok(page.includes("if (!api.email())"), "a resolved-but-refused verify is checked, not assumed");
  assert.ok(page.includes("}).catch(function () {\n          linkDidNotLand();"), "a rejected verify lands on the same line");
});

test("the door's other once-silent states now speak", () => {
  assert.ok(page.includes('"No link was made: " +\n              doorWords(r.data && r.data.reason)'), "a refused link request is answered in the door's plain words");
  assert.ok(page.includes("You are signed out. Nothing was deleted"), "signing out says what happened and what did not");
  assert.ok(page.includes("The account was not ended: the door did not answer"), "a failed end-account is never silent");
});

test("the passport card's re-issue line stays honest", () => {
  const home = fs.readFileSync(path.join(__dirname, "..", "docs", "assets", "js", "spark-account-home.js"), "utf8");
  assert.ok(home.includes("That road stands closed today, waiting on its key; "), "the re-issue road reads closed until its key is set");
  assert.ok(home.includes("on your word alone, the offer can be struck open "), "re-issue stays the keeper's word alone");
});
