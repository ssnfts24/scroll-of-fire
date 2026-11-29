/* The Hearth becoming + the Companions page played, not read
 * (Aaron, Nov 29, 2026, 11:12 PST: a real game-like feel, more
 * active, more living — "with the hearth becoming"). Two pins:
 * the hearth fire answers the same phase the room's sky reads,
 * and the keeper's own Spark greets each room on walk-in —
 * never a stand-in, never on the page's first settle. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const DOCS = path.join(__dirname, "..", "docs");
const HOME = fs.readFileSync(path.join(DOCS, "assets/js/spark-home-world.js"), "utf8");
const PAGE = fs.readFileSync(path.join(DOCS, "assets/js/spark-companions-page.js"), "utf8");
const COMPANIONS = fs.readFileSync(path.join(DOCS, "companions.html"), "utf8");

test("the hearth fire answers the phase: a fire for each of the day's four phases", () => {
  const table = HOME.match(/const FIRE_BY_PHASE = \{([\s\S]*?)\};/);
  assert.ok(table, "the fire-by-phase table stands");
  for (const phase of ["night", "dawn", "day", "dusk"]) {
    assert.match(table[1], new RegExp(phase + ": \\{ color: 0x[0-9a-f]+, base: [0-9.]+ \\}"),
      `a fire for ${phase}`);
  }
  const night = parseFloat(table[1].match(/night: \{ color: 0x[0-9a-f]+, base: ([0-9.]+) \}/)[1]);
  const day = parseFloat(table[1].match(/day: \{ color: 0x[0-9a-f]+, base: ([0-9.]+) \}/)[1]);
  assert.ok(night > day, "the fire carries the room at night and rests under the sun");
});

test("the fire is built from the phase, and its flicker rides the phase's base", () => {
  assert.match(HOME, /FIRE_BY_PHASE\[model\.sky\.phase\]/, "the build reads the sky's own phase");
  assert.match(HOME, /new THREE\.PointLight\(fireSpec\.color, fireSpec\.base, 7\)/);
  assert.match(HOME, /fireLight\.intensity = fireSpec\.base \+ Math\.sin/,
    "the flicker rides the base — so a still room keeps the right fire for the hour");
});

test("the Spark greets each room on walk-in, in the speech treatment", () => {
  assert.match(COMPANIONS, /class="spark-speech" id="comp-room-speech"/,
    "the greeting line stands under the room bar, wearing the speech treatment");
  for (const room of ["watch", "spark", "stall", "home", "carrying", "about"]) {
    assert.match(PAGE, new RegExp(room + ": \"[^\"]+\""), `a greeting for the ${room} room`);
  }
  assert.match(PAGE, /The Hearth — the heart of the house/,
    "the Hearth's greeting names what it is becoming");
});

test("only the keeper's own Spark greets — and never on the first settle", () => {
  assert.match(PAGE, /Core\.parseSeed\(record\.seed\)/, "the greeting checks the record itself");
  assert.match(PAGE, /line\.textContent = stands && GREETINGS\[name\] \? GREETINGS\[name\] : ""/,
    "where no Spark stands, the line stays empty — no stand-in greets");
  assert.match(PAGE, /if \(settled\) greetRoom\(name\)/, "the greeting waits for the keeper's own steps");
});
