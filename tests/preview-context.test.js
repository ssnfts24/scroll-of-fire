"use strict";

/* The context law's shape pins (Nov 29, 2026 — the fix for
 * Aaron's A16 report from the PR #418 deploy preview: a dark
 * till in not-connected words on a preview, while production
 * stood lit; and a homepage that went blank off and on below
 * Recent Additions). The cores' behaviour is pinned in
 * stall-stripe.test.js and shop-stripe.test.js; these pins
 * hold the faces and the clients to the same law, and the
 * homepage's reveal to one gate. */

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");

test("the shared core names the context law and the preview words", () => {
  const core = read("netlify/functions/lib/stripe-core.mjs");
  assert.match(core, /export function deployContext\(env\)/);
  assert.match(core, /export const PREVIEW_WORDS/);
  assert.match(core, /preview copy of the site/);
  assert.match(core, /codexofreality\.org/);
  /* Off production, charging is false however full the road. */
  assert.match(core, /charging = !preview && connected && webhook/);
  assert.match(core, /reason: "preview-context", words: PREVIEW_WORDS/);
});

test("every till core carries the law", () => {
  for (const rel of [
    "netlify/functions/lib/stall-core.mjs",
    "netlify/functions/lib/shop-core.mjs",
  ]) {
    const src = read(rel);
    assert.match(src, /deployContext/, rel);
    assert.match(src, /charging: connected && webhook && !preview/, rel);
    assert.match(src, /reason: "preview-context", words: PREVIEW_WORDS/, rel);
  }
});

test("every till face answers its context and speaks preview words while dark on a preview", () => {
  for (const rel of [
    "netlify/functions/stall.mjs",
    "netlify/functions/shop.mjs",
    "netlify/functions/stripe.mjs",
  ]) {
    const src = read(rel);
    assert.match(src, /context: config\.context/, rel);
    assert.match(src, /preview: config\.preview/, rel);
    assert.match(src, /config\.preview \? PREVIEW_WORDS : NOT_CONNECTED_WORDS/, rel);
  }
});

test("the stall page replaces its printed standing with plain preview words", () => {
  const client = read("docs/assets/js/spark-stall-checkout.js");
  assert.match(client, /status\.preview/);
  assert.match(client, /This is a preview of/);
  assert.match(client, /buying lives/);
});

test("the shop page and tiers line say preview, never the not-connected words, on a preview", () => {
  const client = read("docs/assets/js/shop-checkout.js");
  assert.match(client, /status\.preview/);
  assert.match(client, /This is a preview copy/);
  assert.match(client, /preview copy of the/);
});

test("the homepage's sections answer to one reveal gate", () => {
  const entry = read("docs/assets/js/living-entry.js");
  const motion = read("docs/assets/js/motion.js");
  const css = read("docs/assets/css/living-entry.css");
  /* living-entry releases motion.js's gate for the sections
   * it owns — motion.js skips elements already carrying .in. */
  assert.match(entry, /classList\.add\("in"\)/);
  assert.match(motion, /classList\.contains\("in"\)\) return/);
  /* The trigger leads the eye, and the sweep stands guard. */
  assert.match(entry, /rootMargin: "0px 0px 30% 0px", threshold: 0/);
  assert.match(entry, /le-reveal-instant/);
  assert.match(css, /\.le-reveal-instant\s*\{[^}]*transition:\s*none/);
  /* The old stacked trigger must not come back. */
  assert.ok(!entry.includes('rootMargin: "0px 0px -8% 0px"'),
    "the late, shaved-edge trigger was the blank's other half");
});
