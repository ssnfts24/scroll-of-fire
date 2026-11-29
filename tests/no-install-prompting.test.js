"use strict";
/*
 * No uninvited install prompting — the standing law, pinned
 * (Nov 29, 2026).
 *
 * Aaron, verbatim: "the pop up web installer needs to go. We
 * need everything running and functioning properly to start
 * installs. We want as many first installs to stay installed."
 * PR #413 removed the site's custom pop-up; the browser's own
 * install sheet still surfaced over the Companions page that
 * day, because Chrome offers it to any site that merely stands
 * installable. The one suppression road is to meet the
 * browser's install event and decline it. These pins hold the
 * whole settlement, at grep level, so no install prompting can
 * quietly return:
 *  - the suppression handler stands in site.js, the one script
 *    every page carries: it listens for the install event and
 *    prevents it, and site.js contains no prompt() call;
 *  - the install event is mentioned in exactly two JS files —
 *    site.js (the suppression) and pwa.js (the moons app's
 *    diagnostics, which never prompts either);
 *  - across every JS file the site ships, the only .prompt(
 *    call is window.prompt in spark-keeper-mind.js — a dialog
 *    that asks the keeper for their own words, nothing to do
 *    with installing;
 *  - the manifest and the service worker are untouched by the
 *    settlement: the PWA stays installable through the
 *    browser's own menu, a deliberate visitor act.
 */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const jsRoot = path.join(root, "docs", "assets", "js");

function* walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(p);
    else if (entry.name.endsWith(".js")) yield p;
  }
}
const allJs = [...walk(jsRoot)];
const rel = (p) => path.relative(root, p).split(path.sep).join("/");
const read = (p) => fs.readFileSync(p, "utf8");

test("no-install-prompting: site.js meets the install event and declines it", () => {
  const site = read(path.join(jsRoot, "site.js"));
  const at = site.indexOf('addEventListener("beforeinstallprompt"');
  assert.ok(at >= 0, "the suppression handler stands in site.js");
  const handler = site.slice(at, at + 300);
  assert.ok(handler.includes("preventDefault()"),
    "the handler prevents the browser's install sheet");
  assert.ok(!site.includes(".prompt("),
    "site.js never calls prompt() on anything");
});

test("no-install-prompting: the install event lives in exactly two files", () => {
  const mentioning = allJs
    .filter((p) => read(p).toLowerCase().includes("beforeinstallprompt"))
    .map(rel)
    .sort();
  assert.deepEqual(mentioning, [
    "docs/assets/js/pwa.js",
    "docs/assets/js/site.js",
  ]);
});

test("no-install-prompting: no prompt() call on any install path, anywhere", () => {
  const withPrompt = allJs
    .filter((p) => read(p).includes(".prompt("))
    .map(rel);
  assert.deepEqual(withPrompt, ["docs/assets/js/spark-keeper-mind.js"],
    "the only .prompt( on the site is the keeper-words dialog");
  const keeperMind = read(path.join(jsRoot, "spark-keeper-mind.js"));
  assert.ok(!keeperMind.includes("beforeinstallprompt"),
    "the keeper-words dialog has nothing to do with installing");
  const pwa = read(path.join(jsRoot, "pwa.js"));
  assert.ok(!pwa.includes(".prompt("),
    "the moons PWA module never prompts an install");
});
