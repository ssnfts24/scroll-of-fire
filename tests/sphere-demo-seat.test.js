"use strict";

/**
 * The standing Sphere demo seat (Aaron, Dec 5, 2026, on watching
 * the professional demo: "That is good. Use it." — and at 22:44
 * PST the same night, on the placement's stop at the R1.7 line:
 * "Declare it under the R2 mechanism.").
 *
 * One short film stands on the Sphere page as page furniture:
 * a compact section below the instrument, one line naming what
 * it is, and the player with its poster, loading nothing until
 * a visitor presses play. The instrument's markup, scripts,
 * geometry, and behaviour are untouched; the seat is declared
 * in tests/homepage-sphere.test.js (the Sphere demo seat
 * declaration), and this file is that declaration's signature.
 *
 * The web encode stands in docs/assets/media/ beside its
 * poster, in the site's standing film pattern. The 63 MB
 * master is never the working copy; it stays the downloads
 * offering.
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

test("the demo seat stands on the Sphere page, once, below the instrument", () => {
  const seatAt = page.indexOf('id="sphereDemoHeading"');
  assert.ok(seatAt > -1, "the demo seat section is on the page");
  const stageAt = page.indexOf('id="sphere-container"');
  assert.ok(stageAt > -1, "the instrument's mount is on the page");
  assert.ok(
    seatAt > stageAt,
    "the seat is page furniture below the instrument, never crowding the stage"
  );
  assert.ok(
    seatAt < page.indexOf("</main>"),
    "the seat stands inside the page's main, at its foot"
  );
  assert.equal(
    page.split("sphere-demo.mp4").length - 1,
    1,
    "exactly one standing demo: the professional film, no second seat"
  );
});

test("the player follows the site's standing film pattern", () => {
  const video = page.match(/<video[^>]*sphere-demo\.mp4[^>]*>/);
  assert.ok(video, "the seat carries the demo player");
  assert.ok(video[0].includes('preload="none"'), "nothing loads until play is pressed");
  assert.ok(video[0].includes("controls"), "the visitor holds the controls");
  assert.ok(
    video[0].includes('poster="assets/media/sphere-demo-poster.webp"'),
    "the poster frame stands in for the film until it plays"
  );
});

test("the seat is furniture only: one naming line, no scripts of its own", () => {
  const seatStart = page.indexOf('aria-labelledby="sphereDemoHeading"');
  const seat = page.slice(page.lastIndexOf("<section", seatStart), page.indexOf("</section>", seatStart));
  assert.ok(!seat.includes("<script"), "the seat brings no script to the page");
  assert.ok(
    seat.includes("One short film:"),
    "one line names what the film is, and nothing more stands with it"
  );
});

test("the web encode and its poster stand in the media folder", () => {
  const mp4 = path.join(root, "docs", "assets", "media", "sphere-demo.mp4");
  const poster = path.join(root, "docs", "assets", "media", "sphere-demo-poster.webp");
  assert.ok(fs.existsSync(mp4), "the web encode is seated");
  assert.ok(fs.existsSync(poster), "the poster is seated");
  const size = fs.statSync(mp4).size;
  assert.ok(
    size > 1_000_000 && size < 20_000_000,
    `the working copy is the web encode (${size} bytes), never the 63 MB master`
  );
  assert.ok(fs.statSync(poster).size > 10_000, "the poster is a real frame, not a stub");
});
