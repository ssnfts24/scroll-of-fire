"use strict";

/**
 * The Sphere page's share stack (Aaron, Dec 5, 2026: granted as
 * a small named release at 23:22 PST, and at 23:49 PST, when
 * the R1.7 guard refused the prepared change for want of a
 * declaration: "Declare it under the R2 mechanism.").
 *
 * The Sphere page carried no share stack at all: no og, no
 * twitter. This release seats one in the page's head only —
 * the title separator brought to the house middle dot and the
 * full og/twitter stack after the canonical link, the share
 * image at the Sphere master. The canonical and theme-color
 * already stood and stay untouched; the body is byte-identical
 * and the instrument's markup, scripts, geometry, and
 * behaviour are untouched. The release is declared in
 * tests/homepage-sphere.test.js (the Sphere share-meta
 * declaration), and this file is that declaration's signature.
 */

const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const page = fs.readFileSync(
  path.join(root, "docs", "living-time-sphere.html"),
  "utf8"
);
const head = page.slice(0, page.indexOf("</head>"));

test("the Sphere page's title carries the house middle dot", () => {
  assert.ok(
    head.includes(
      "<title>Living Time Sphere · The 13 Moons Remnant Living Time Observatory</title>"
    ),
    "the title separator is the middle dot, as the release prepared"
  );
});

test("the full og stack stands in the head, after the canonical", () => {
  const canonicalAt = head.indexOf('rel="canonical"');
  assert.ok(canonicalAt > -1, "the canonical link stands, untouched");
  const stack = [
    '<meta property="og:type" content="website">',
    '<meta property="og:site_name" content="Codex of Reality">',
    '<meta property="og:title" content="Living Time Sphere · The 13 Moons Remnant Living Time Observatory">',
    '<meta property="og:description" content="The Living Time Sphere places fixed Pattern Time at the center and lets moving astronomical cycles travel around it. Select a day, Passage, or year to witness how the layers meet.">',
    '<meta property="og:url" content="https://codexofreality.org/living-time-sphere.html">',
    '<meta property="og:image" content="https://codexofreality.org/assets/img/shared/social/og-sphere-1200x630.jpg">',
    '<meta property="og:image:width" content="1200">',
    '<meta property="og:image:height" content="630">',
    '<meta property="og:image:alt" content="The Living Sphere · Codex of Reality">'
  ];
  for (const line of stack) {
    assert.ok(head.includes(line), `the head carries: ${line}`);
    assert.ok(
      head.indexOf(line) > canonicalAt,
      "the stack stands after the canonical link"
    );
  }
});

test("the full twitter stack stands in the head", () => {
  const stack = [
    '<meta name="twitter:card" content="summary_large_image">',
    '<meta name="twitter:title" content="Living Time Sphere · The 13 Moons Remnant Living Time Observatory">',
    '<meta name="twitter:description" content="The Living Time Sphere places fixed Pattern Time at the center and lets moving astronomical cycles travel around it. Select a day, Passage, or year to witness how the layers meet.">',
    '<meta name="twitter:image" content="https://codexofreality.org/assets/img/shared/social/og-sphere-1200x630.jpg">'
  ];
  for (const line of stack) {
    assert.ok(head.includes(line), `the head carries: ${line}`);
  }
});

test("the share stack is head furniture only: nothing of it below the head", () => {
  const body = page.slice(page.indexOf("</head>"));
  assert.ok(!body.includes("og:image"), "no share tag stands in the body");
  assert.ok(
    !body.includes("twitter:card"),
    "no twitter tag stands in the body"
  );
});

test("the Sphere master the stack names stands in the repo", () => {
  const master = path.join(
    root,
    "docs",
    "assets",
    "img",
    "shared",
    "social",
    "og-sphere-1200x630.jpg"
  );
  assert.ok(fs.existsSync(master), "the Sphere share master is seated");
  assert.ok(
    fs.statSync(master).size > 10_000,
    "the master is a real image, not a stub"
  );
});
