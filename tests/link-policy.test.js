"use strict";
/*
 * Link policy — the give-away fence, made mechanical
 * (Dec 22, 2026, on the website give-away audit of the same
 * day and Aaron's rule spoken that afternoon):
 *
 *  - the site provides actual software only for Living Day
 *    and Sparkept, and that provision is for testers;
 *  - Sparkfellow is depicted, never given away;
 *  - nothing else is given away; every app may be depicted.
 *
 * The audit found the site compliant and cured the signposts
 * that promised what the rule forbids. This check keeps that
 * state from drifting. It fails if site HTML/JS introduces:
 *
 *  - an .apk or .aab in an href, src, or action;
 *  - a codex-archive URL, or a releases/download URL,
 *    anywhere in the text;
 *  - a Google Play testing URL for any app but Sparkept;
 *  - a "Download …" anchor naming an app whose target is
 *    merely another depiction page (an .html page) — a
 *    download signpost must lead to a file, never to a page
 *    that hands over nothing.
 *
 * The allowlist is exactly Sparkept's two tester URLs (the
 * group and the Play closed-testing link). The archived
 * Living Day build's path-and-seal record in the Library
 * archive is TEXT with no anchor; text is not a link, and
 * this check fences links — the record stands untouched.
 */

const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const docs = path.join(__dirname, "..", "docs");

const SPARKEPT_PLAY_TESTING =
  "https://play.google.com/apps/testing/org.codexofreality.vault";

const APP_NAMES = [
  "Living Day", "Sparkfellow", "Sparkept", "Wake the World",
  "SPATT", "Number Witness", "StarSpark", "Story Witness",
  "PayBack", "Pip's World", "SparkSaver", "Miteshelf",
];

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

const htmlFiles = walk(docs).filter((f) => f.endsWith(".html"));
const jsFiles = walk(path.join(docs, "assets", "js"))
  .filter((f) => f.endsWith(".js"));

function attrValues(text) {
  const values = [];
  const re = /(?:href|src|action)\s*=\s*"([^"]*)"|(?:href|src|action)\s*=\s*'([^']*)'/gi;
  let m;
  while ((m = re.exec(text)) !== null) values.push(m[1] ?? m[2] ?? "");
  return values;
}

function anchors(text) {
  const found = [];
  const re = /<a\b[^>]*?href\s*=\s*"([^"]*)"[^>]*>([\s\S]*?)<\/a>/gi;
  let m;
  while ((m = re.exec(text)) !== null) {
    const label = m[2].replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
    found.push({ href: m[1], label });
  }
  return found;
}

function isPageTarget(href) {
  const clean = href.split(/[?#]/)[0];
  return clean.endsWith(".html");
}

test("link policy: no build file is linked from any site page", () => {
  for (const file of htmlFiles) {
    const text = fs.readFileSync(file, "utf8");
    for (const value of attrValues(text)) {
      assert.ok(!/\.apk\b/i.test(value) && !/\.aab\b/i.test(value),
        `${path.relative(docs, file)} links a build file: ${value}`);
    }
  }
});

test("link policy: no release-road URL stands in site HTML or JS", () => {
  for (const file of [...htmlFiles, ...jsFiles]) {
    const text = fs.readFileSync(file, "utf8");
    assert.ok(!text.includes("codex-archive"),
      `${path.relative(docs, file)} names the release road`);
    assert.ok(!text.includes("releases/download"),
      `${path.relative(docs, file)} carries a release download URL`);
  }
});

test("link policy: the only Play testing URL is Sparkept's", () => {
  for (const file of [...htmlFiles, ...jsFiles]) {
    const text = fs.readFileSync(file, "utf8");
    const urls = text.match(/https:\/\/play\.google\.com\/apps\/testing\/[A-Za-z0-9._]+/g) || [];
    for (const url of urls) {
      assert.equal(url, SPARKEPT_PLAY_TESTING,
        `${path.relative(docs, file)} carries a Play testing URL that is not Sparkept's: ${url}`);
    }
  }
});

test("link policy: no Download signpost names an app and leads only to a page", () => {
  for (const file of htmlFiles) {
    const text = fs.readFileSync(file, "utf8");
    for (const { href, label } of anchors(text)) {
      if (!/download/i.test(label)) continue;
      const namesApp = APP_NAMES.some((name) =>
        label.toLowerCase().includes(name.toLowerCase()));
      if (!namesApp) continue;
      assert.ok(!isPageTarget(href),
        `${path.relative(docs, file)}: the signpost "${label}" leads only to the page ${href}`);
    }
  }
});
