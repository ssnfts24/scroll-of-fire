"use strict";

/**
 * Hadley's gift page (docs/hadley/) — a birthday page Aaron had made for
 * his niece Hadley, landed Dec 2, 2026 on his word: "Build a actual
 * online link. You can tie it to the site. Sent from the codex."
 *
 * The page is UNLISTED by design: no navigation link, no homepage
 * mention, no sitemap entry, no site-search entry — reachable only by
 * its link, https://codexofreality.org/hadley/. These tests hold that
 * shape, plus the gift's working contracts:
 *
 *   - the clip plays from the one named slot beside the page
 *     (hadley-birthday-clip.mp4; swapping the clip is replacing that
 *     one file, never an edit to the page);
 *   - the card it leads into keeps its proven hooks: the video, the
 *     card zone, the counter, the wish panel, the relight button;
 *   - Hadley's name is spelled Hadley everywhere it appears.
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");

const ROOT = path.resolve(__dirname, "..");
const DOCS = path.join(ROOT, "docs");
const PAGE = path.join(DOCS, "hadley", "index.html");
const html = fs.readFileSync(PAGE, "utf8");

test("the gift page stands at hadley/index.html with its clip beside it", () => {
  assert.ok(fs.existsSync(path.join(DOCS, "hadley", "hadley-birthday-clip.mp4")),
    "the clip file sits beside the page");
  assert.ok(fs.existsSync(path.join(DOCS, "hadley", "hadley-birthday-clip-poster.webp")),
    "the poster stands beside the clip, named as the site's video rule names it");
  assert.ok(fs.existsSync(path.join(DOCS, "hadley", "flame-mark.png")), "the Flame Mark stands");
});

test("the video slot is one named file, swappable in one step", () => {
  const srcs = [...html.matchAll(/<video[^>]*\bsrc="([^"]+)"/g)].map(m => m[1]);
  assert.deepEqual(srcs, ["hadley-birthday-clip.mp4"],
    "exactly one video source, the file beside the page");
  assert.ok(html.includes("VIDEO SLOT"), "the slot is named in a comment for the next swap");
});

test("the page is unlisted: noindex on the page, unlisted in the registry, absent from site search", () => {
  assert.ok(/<meta\s+name="robots"\s+content="noindex, nofollow"/.test(html),
    "the page itself asks search engines to leave it unlisted");
  const registry = JSON.parse(
    fs.readFileSync(path.join(DOCS, "assets/data/page-registry.json"), "utf8"));
  const entry = registry.pages.find(e => e.path === "hadley/index.html");
  assert.ok(entry, "the page is registered (ULS-002) like every page");
  assert.equal(entry.navigation_visibility, "unlisted",
    "nothing on the site links to it, so the registry reads unlisted");
  assert.equal(entry.maintenance_status, "unlisted-gift-page");
  const searchPages = fs.readFileSync(path.join(DOCS, "assets/search/pages.json"), "utf8");
  assert.ok(!searchPages.includes("hadley/index.html"),
    "the site search index carries no entry for the gift page");
  const sitemap = fs.readFileSync(path.join(DOCS, "sitemap.xml"), "utf8");
  assert.ok(!sitemap.includes("hadley"), "the sitemap carries no entry for the gift page");
  const knowledge = fs.readFileSync(path.join(DOCS, "assets/js/spark-knowledge.js"), "utf8");
  assert.ok(!knowledge.includes("hadley/index.html"),
    "the Spark's knowledge names no destination at the gift page; it is reached only by its link");
});

test("the card's proven hooks all stand in the page", () => {
  for (const id of ["bdayVideo", "openCardBtn", "cardZone", "sceneWrap", "speechText",
                    "counter", "wishPanel", "relightBtn", "soundBtn", "watchBtn", "confettiBox"]) {
    assert.ok(html.includes(`id="${id}"`), `#${id} is present`);
  }
  assert.ok(html.includes("0 out of 10"), "the counter starts at nought of ten");
  assert.ok(html.includes("Make a wish, Hadley!"), "the wish panel keeps its words");
  assert.ok(html.includes("Light the candles again"), "the relight button keeps its words");
  assert.equal((html.match(/spark-pose-/g) || []).length >= 3, true,
    "the Spark's painted poses stand in the scene");
});

test("the Same Day poster stands beside the page, downloadable from it", () => {
  assert.ok(fs.existsSync(path.join(DOCS, "hadley", "hadley-poster.png")), "the poster picture stands");
  assert.ok(fs.existsSync(path.join(DOCS, "hadley", "hadley-poster.pdf")), "the print-ready poster stands");
  assert.ok(html.includes('src="hadley-poster.png"'), "the page shows her the poster");
  assert.ok(html.includes('href="hadley-poster.pdf" download'), "the button downloads the print-ready poster");
  assert.ok(html.includes('href="hadley-poster.png" download'), "the picture file downloads too");
  assert.ok(html.includes("Download your poster"), "the button speaks plainly, in Aaron's words");
});

test("Hadley's name is spelled Hadley, and the page carries no em dashes", () => {
  assert.ok(!html.includes("Harley"), "no misspelling of her name");
  assert.ok(html.includes("Hadley"), "her name stands on the page");
  assert.ok(!html.includes("—"), "the wording standard holds: no em dashes");
});
