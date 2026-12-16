"use strict";

/* Gap sweep fixes (Nov 19, 2026): the contracts this PR establishes.
   - Explainer and rap videos load only when tapped: preload="none" and a
     poster frame, on the pages and in the generators that place them.
   - The homepage links the sphere stylesheet once, not twice.
   - The Documentation Hub's two scripts share one fetch of the hub data.
   - The 13 Moons page leads with the day: its configuration note stands
     after the day's telling, and the first-screen terms are glossed. */

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const root = path.resolve(__dirname, "..");
const docs = path.join(root, "docs");
const read = (...parts) => fs.readFileSync(path.join(...parts), "utf8");

function* htmlFiles(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) yield* htmlFiles(full);
    else if (entry.name.endsWith(".html")) yield full;
  }
}

test("no page preloads video metadata any more", () => {
  for (const file of htmlFiles(docs)) {
    assert.ok(!read(file).includes('preload="metadata"'), path.relative(root, file));
  }
  for (const gen of ["scripts/build-scroll-library.mjs", "scripts/r2_02_pages.py"]) {
    const source = read(root, gen);
    assert.ok(!source.includes('preload="metadata"'), gen);
    assert.ok(source.includes('preload="none"'), gen);
  }
});

test("every mp4 video waits for a tap and shows a poster frame", () => {
  const tagRe = /<video\b[^>]*>/gs;
  const srcRe = /src="([^"]+\.mp4)"/;
  let seen = 0;
  for (const file of htmlFiles(docs)) {
    const html = read(file);
    for (const match of html.matchAll(tagRe)) {
      const tag = match[0];
      const src = srcRe.exec(tag);
      if (!src) continue;
      seen++;
      assert.ok(tag.includes('preload="none"'), `${path.relative(root, file)}: ${src[1]}`);
      if (src[1].endsWith("downloads-explainer.mp4")) continue; // corrupt on main: no frame exists to take
      const poster = /poster="([^"]+)"/.exec(tag);
      assert.ok(poster, `${path.relative(root, file)}: ${src[1]} has no poster`);
      assert.equal(poster[1], src[1].replace(/\.mp4$/, "-poster.webp"));
      const posterPath = path.resolve(path.dirname(file), poster[1]);
      assert.ok(fs.existsSync(posterPath), `poster missing on disk: ${poster[1]}`);
    }
  }
  assert.equal(seen, 78, "the 72 explainer and rap videos, the Spark demo film, the Ambient Door cartoon film, the vision trailer in the Episode Library, and Hadley's birthday film on her gift page are all covered — the standing Sphere demo film left this count on Dec 9, 2026, when its seat on the Sphere page became the film's YouTube embed (tests/sphere-demo-seat.test.js); the Sparkept tester-call film joined the count on Dec 12, 2026, standing on the Sparkept page with its poster, waiting for a tap like every other; the count moved once more on Dec 15, 2026, when the tester-call film came off the Sparkept page on Aaron's order and two films took its place there, the short promo leading and the full walkthrough under its own line, each with its poster");
});

test("the homepage links the sphere stylesheet exactly once", () => {
  const html = read(docs, "index.html");
  const links = html.match(/assets\/css\/living-time-sphere\.css/g) || [];
  assert.equal(links.length, 1);
});

test("the hub's two scripts share one fetch of the hub data file", () => {
  const hub = read(docs, "assets/js/documentation-hub.js");
  const patterns = read(docs, "assets/js/documentation-hub-patterns.js");
  for (const script of [hub, patterns]) {
    assert.ok(script.includes("window.__codexHubResponse"), "shared response promise");
    assert.ok(script.includes("response.clone()"), "each reader clones before reading");
  }
  assert.ok(!patterns.includes("await fetch(HUB_URL)"), "the pattern layer no longer fetches the file itself");
});

test("13 Moons: the day leads, and the page's terms are plain (Dec 6, 2026 redo)", () => {
  /* The old app-page opened with a configuration note ("Living
     Calendar Mode: …") standing over the day's telling, with the
     Field number glossed beside it. The redo retired that whole
     surface: the day leads in the today band, the year's shape is
     stated in plain words, and no configuration block opens the
     page. */
  const html = read(docs, "moons.html");
  const bandAt = html.indexOf('class="today-band"');
  const wheelAt = html.indexOf('id="wheel"');
  assert.ok(bandAt > -1 && wheelAt > bandAt, "the day leads: the today band stands before the wheel");
  assert.ok(!html.includes("Living Calendar Mode:"), "no configuration note stands on the page");
  assert.ok(!html.includes("dayTellingPanel"), "the retired telling panel does not stand");
  assert.ok(html.includes("Day Out of Time"), "the outside days are named in plain words");
  assert.ok(html.includes("local sunset"), "the day boundary is stated in plain words");
});
