"use strict";

/**
 * The standing Sphere demo seat (Aaron, Dec 5, 2026, on watching
 * the professional demo: "That is good. Use it." — and at 22:44
 * PST the same night, on the placement's stop at the R1.7 line:
 * "Declare it under the R2 mechanism.").
 *
 * One short film stands on the Sphere page as page furniture:
 * a compact section below the instrument, one line naming what
 * it is, and the player, loading nothing until a visitor comes
 * to it. The instrument's markup, scripts, geometry, and
 * behaviour are untouched; the seat is declared in
 * tests/homepage-sphere.test.js (the Sphere demo seat
 * declaration), and this file is that declaration's signature.
 *
 * The swap (Dec 9, 2026 — Aaron: "the YouTube replacing the
 * videos… So as the YouTube videos come out. We will update
 * the videos."): the seat now carries the film's YouTube embed,
 * in the same place and the same size the local player stood.
 * The film's premiere stands public at youtu.be/5L-Wd7YRPJw
 * ahead of its Dec 15, 2026 moment; an embed of a standing
 * premiere page shows the premiere until the moment, then the
 * film. The web encode has left the publish tree. The 63 MB
 * master was never the working copy and stands untouched in
 * the archive (~/workspace/your_files/
 * sphere-demo-professional-2026-12-05.mp4); it stays the
 * downloads offering. The poster frame remains in the media
 * folder, the seat's still.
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
    page.split("youtube-nocookie.com/embed/5L-Wd7YRPJw").length - 1,
    1,
    "exactly one standing demo: the professional film, no second seat"
  );
  assert.ok(
    !page.includes("sphere-demo.mp4"),
    "the local web encode no longer stands on the page"
  );
});

test("the seat carries the film's YouTube embed, in the local player's place and size", () => {
  const frame = page.match(/<iframe[^>]*5L-Wd7YRPJw[^>]*>/);
  assert.ok(frame, "the seat carries the demo's YouTube embed");
  assert.ok(
    frame[0].includes("youtube-nocookie.com/embed/5L-Wd7YRPJw"),
    "the embed is the film's own YouTube copy"
  );
  assert.ok(frame[0].includes('loading="lazy"'), "nothing loads until a visitor comes to it");
  assert.ok(
    frame[0].includes('width="1280"') && frame[0].includes('height="800"'),
    "the embed stands at the size the local player stood"
  );
  assert.ok(
    frame[0].includes('title="Video: the Living Time Sphere demo'),
    "the frame names the film for every visitor"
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

test("the web encode has left the tree; the poster still stands", () => {
  const mp4 = path.join(root, "docs", "assets", "media", "sphere-demo.mp4");
  const poster = path.join(root, "docs", "assets", "media", "sphere-demo-poster.webp");
  assert.ok(!fs.existsSync(mp4), "the web encode has left the publish tree");
  assert.ok(fs.existsSync(poster), "the poster is seated");
  assert.ok(fs.statSync(poster).size > 10_000, "the poster is a real frame, not a stub");
});
