"use strict";
/*
 * Spark-first account page pins (Nov 29, 2026).
 *
 * Aaron's law (Nov 29, 2026, 08:58 PST): "If someone creates a
 * spark first. Make sure that travels to when to create a
 * account." The account page's creation moment originally named
 * no Spark at all, and the carry opt-in first appeared one step
 * after creation, inside the signed-in block. These pins hold
 * the corrected shape:
 *  - the signed-out (creation) block carries a Spark line and a
 *    carry opt-in of its own;
 *  - the standing Spark's name is read from its own record, via
 *    the Whole Record's parse and the companion core's passport
 *    reading — the same road the carrying views use;
 *  - the creation opt-in persists through SparkAccount.setCarry,
 *    the one preference both checkboxes write;
 *  - the verify handler fires the first sync through syncNow
 *    when carrying was chosen at creation.
 */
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

test("spark-first: the creation block names the standing Spark and offers the carry choice", () => {
  const signedOut = page.slice(
    page.indexOf('id="signed-out"'), page.indexOf('id="signed-in"'));
  assert.ok(signedOut.includes('id="acct-spark-line"'),
    "the creation moment has a line for the standing Spark");
  assert.ok(signedOut.includes('id="acct-carry-first"'),
    "the carry opt-in stands in the creation block");
  assert.ok(signedOut.includes('id="acct-carry-first-text"'),
    "the opt-in's label is set from the Spark's name");
});

test("spark-first: the name is read from the record's own passport", () => {
  assert.ok(page.includes('localStorage.getItem("sof.spark.whole.v1")'),
    "the record is read from its own key");
  assert.ok(page.includes("Whole.parse(text, Core)"),
    "the record is parsed by the Whole Record module");
  assert.ok(page.includes("Core.parsePassportCode(rec.passportCode)"),
    "the name is decoded from the passport by the companion core");
});

test("spark-first: the creation opt-in persists through setCarry and the verify handler syncs", () => {
  assert.ok(page.includes("api.setCarry(carryFirst.checked)"),
    "the creation checkbox writes the one carry preference");
  const verifyAt = page.indexOf("api.verify(token)");
  assert.ok(verifyAt >= 0, "the verify handler stands");
  const after = page.slice(verifyAt, verifyAt + 700);
  assert.ok(after.includes("if (api.carry())") && after.includes("syncNow()"),
    "a successful verify fires the first sync when carrying was chosen");
});
