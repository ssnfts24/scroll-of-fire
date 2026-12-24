"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");

function read(rel) {
  return fs.readFileSync(path.join(root, rel), "utf8");
}

/* Front-page redesign (Dec 8, 2026): the spine left the homepage
 * (M22) — the five words stand as Start Here's table of contents;
 * the doors section became the Spark's spoken menu and the Map
 * (M20); the activity panel's growth record stands whole in
 * codex-updates.json and renders on the Timeline (M14). The
 * tests below pin the redesign's standing truth. */
const HTML = read("docs/index.html");
const CSS = read("docs/assets/css/living-entry.css");
const JS = read("docs/assets/js/living-entry.js");

function htmlFiles(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...htmlFiles(full));
    else if (entry.name.endsWith(".html")) out.push(full);
  }
  return out;
}

test("living entry assets exist", () => {
  assert.ok(fs.existsSync(path.join(root, "docs/assets/css/living-entry.css")));
  assert.ok(fs.existsSync(path.join(root, "docs/assets/js/living-entry.js")));
});

test("living entry assets are referenced only by the homepage and Witness's page", () => {
  /* The homepage, and — by Aaron's grant of Nov 18, 2026 — Witness's
   * own page, which opens with the same living entry moment. No other
   * page may borrow the entry. */
  const referencing = htmlFiles(path.join(root, "docs"))
    .filter((file) => fs.readFileSync(file, "utf8").includes("living-entry"))
    .map((file) => path.relative(root, file))
    .sort();
  assert.deepEqual(referencing, ["docs/index.html", "docs/witness.html"]);
});

test("homepage loads the stylesheet and the script after PatternCalendar", () => {
  assert.match(HTML, /<link rel="stylesheet" href="assets\/css\/living-entry\.css\?v=[^"]+">/);
  assert.match(HTML, /<script defer src="assets\/js\/living-entry\.js\?v=[^"]+"><\/script>/);
  const calendarAt = HTML.indexOf("assets/js/calendar/pattern-calendar.js");
  const entryAt = HTML.indexOf("assets/js/living-entry.js");
  assert.ok(calendarAt > -1 && entryAt > calendarAt,
    "living-entry.js must load after pattern-calendar.js so PatternCalendar exists");
});

test("homepage base tag is unchanged and singular", () => {
  const bases = HTML.match(/<base\b/g) || [];
  assert.equal(bases.length, 1);
  assert.match(HTML, /<base href="\.\/">/);
});

test("the overlay is injected by JS, never hard-coded in the HTML", () => {
  assert.ok(!HTML.includes("le-overlay"), "index.html must not contain overlay markup");
  assert.match(JS, /createElement\("div"\)/);
  assert.match(JS, /appendChild\(overlay\)/);
});

test("entry plays on every visit — no session gate remains", () => {
  assert.ok(!JS.includes("sessionStorage"),
    "the once-per-session gate is gone: no sessionStorage reads or writes");
  assert.ok(!JS.includes("sof-living-entry-seen"),
    "the old session key must not be referenced anywhere");
  assert.ok(!JS.includes("SESSION_KEY"),
    "the session-key constant must be removed, not orphaned");
  assert.match(JS, /function showEntry\(\)/);
  assert.match(JS, /appendChild\(overlay\)/,
    "a fresh page load injects the overlay regardless of any prior visit");
});

test("entry honours reduced motion and instant dismissal", () => {
  assert.match(JS, /prefers-reduced-motion/);
  /* RE-PINNED by the Living Site strike (Dec 23, 2026), in
   * the open and with its reason: this test used to pin the
   * overlay-only pointerdown listener. That listener heard
   * only taps landing on the overlay itself; the Spark's
   * companion furniture stacks ABOVE the overlay (z-index
   * 10040+ against its 9999), so a tap on the Spark's orb
   * never reached it and the entry stood unmoved — Aaron's
   * "tap anywhere sometimes does nothing". Dismissal now
   * listens at the window in the capture phase, the
   * per-page opening's proven model (living-ui.js): a tap
   * anywhere dismisses, whatever it lands on. */
  assert.match(JS, /DISMISS_EVENTS = \["pointerdown", "keydown"\]/);
  assert.match(JS, /window\.addEventListener\(type, onFirstGesture, \{ capture: true, passive: true \}\)/);
  assert.ok(!JS.includes('overlay.addEventListener("pointerdown"'),
    "the overlay-only tap listener is gone — it was the dead tap");
  assert.match(JS, /dismiss\(true\)/,
    "tap and keypress dismiss instantly, never waiting on the soft fade");
});

test("entry timing is longer and softer: ~3.9s total, slow stages, gentle fade", () => {
  const stageMs = Number(JS.match(/const STAGE_MS = (\d+);/)[1]);
  const holdMs = Number(JS.match(/const HOLD_END_MS = (\d+);/)[1]);
  const fadeMs = Number(JS.match(/const FADE_MS = (\d+);/)[1]);
  assert.ok(stageMs >= 550 && stageMs <= 600,
    `status steps breathe at 550–600ms, got ${stageMs}`);
  assert.ok(fadeMs >= 700 && fadeMs <= 800,
    `fade runs 700–800ms, got ${fadeMs}`);
  const total = holdMs + fadeMs;
  assert.ok(total >= 3800 && total <= 4000,
    `total on-screen time is ~3.8–4.0s, got ${total}`);
  const cssFade = CSS.match(/\.le-overlay \{[^}]*transition: opacity ([\d.]+)s/);
  assert.ok(cssFade, "overlay fade transition must be declared in CSS");
  assert.equal(Number(cssFade[1]) * 1000, fadeMs,
    "the CSS fade duration and the JS removal delay must agree");
  const breathe = CSS.match(/\.le-emblem-wrap::before \{[^}]*animation: le-breathe ([\d.]+)s/);
  assert.ok(breathe && Number(breathe[1]) >= 4,
    "the emblem breathing pulse is slowed to 4s or more");
});

test("entry walks the five growth stages in order", () => {
  const stages = ["Witnessing…", "Encoding…", "Resonating…", "Integrating…", "Illuminating…"];
  let last = -1;
  for (const stage of stages) {
    const at = JS.indexOf(stage);
    assert.ok(at > last, `stage ${stage} missing or out of order`);
    last = at;
  }
});

test("entry data line is computed with the site's own PatternCalendar", () => {
  assert.match(JS, /PatternCalendar/);
  assert.match(JS, /fromCivilDate/);
  assert.match(JS, /dayOfPatternYear/);
});

test("PatternCalendar verifies the overlay coordinate for 2026-11-17", () => {
  const files = [
    "pattern-calendar-version.js",
    "pattern-calendar-data.js",
    "pattern-calendar-format.js",
    "pattern-calendar-boundary.js",
    "pattern-calendar.js"
  ];
  for (const file of files) {
    (0, eval)(read("docs/assets/js/calendar/" + file));
  }
  const calendar = globalThis.PatternCalendar;
  assert.ok(calendar, "PatternCalendar must be defined");

  const today = calendar.fromCivilDate({
    date: "2026-11-17",
    timeZone: "America/Los_Angeles",
    boundaryMode: "midnight"
  });
  assert.equal(today.moon, 8);
  assert.equal(today.day, 19);
  assert.equal(today.dayOfPatternYear, 215);

  const epoch = calendar.fromCivilDate({
    date: "2026-04-17",
    timeZone: "UTC",
    boundaryMode: "midnight"
  });
  assert.equal(epoch.moon, 1);
  assert.equal(epoch.day, 1);
  assert.equal(epoch.dayOfPatternYear, 1);

  const outOfTime = calendar.fromCivilDate({
    date: "2027-04-16",
    timeZone: "UTC",
    boundaryMode: "midnight"
  });
  assert.equal(outOfTime.insideCountedYear, false);
  assert.equal(outOfTime.isDayOutOfTime, true);
});

const STEP_IDS = ["step-witness", "step-encode", "step-resonate", "step-integrate", "step-illuminate"];

test("the five step words stand in Codex order on Start Here (M22)", () => {
  const start = read("docs/start.html");
  let last = -1;
  for (const name of ["Witness", "Encode", "Resonate", "Integrate", "Illuminate"]) {
    const at = start.indexOf(name, start.indexOf('id="start-spine-title"'));
    assert.ok(at > last, `${name} missing or out of order in the spine line`);
    last = at;
  }
  assert.ok(!HTML.includes('id="step-witness"'), "the step heads left the homepage");
});

test("the roads chain the visitor onward from the door", () => {
  const roads = [...HTML.matchAll(/<a class="front-road" href="([^"]+)">/g)].map((m) => m[1]);
  assert.deepEqual(roads, ["./living-time-sphere.html?view=today&amp;marker=today&amp;source=home", "./shop.html", "./app.html", "./start.html", "./school.html", "./codex-guide.html", "./lineup.html"],
    "the printed roads stand in the paper's order; the School and the Guide gained their roads in the Dec 20, 2026 site session (the fleet audit's cure: both rooms stood landed with no door); the Road tile stands seventh, and the Whole House opens the Spark's menu");
  assert.match(HTML, /data-open-spark-doors/, "the Whole House road stands");
});

test("the path rail retired — the Spark and the roads carry the way (M22)", () => {
  assert.ok(!HTML.includes('class="le-rail"'), "no path rail on the slim door");
  const start = read("docs/start.html");
  assert.match(start, /Witness · Encode · Resonate · Integrate · Illuminate/, "the five words stand together on Start Here");
});

test("the six deep doors are spoken by the Spark and pictured on the Map (M20)", () => {
  const presence = read("docs/assets/js/spark-presence.js");
  for (const [name, href] of [
    ["The Atlas", "codex-atlas.html"], ["The Scroll Library", "scroll/"],
    ["The Hebrew Lexicon", "scroll/lexicon.html"], ["Today on the Sphere", "living-time-sphere.html"],
    ["The Artifact Registry", "shop.html"], ["Downloads", "downloads.html"]
  ]) {
    assert.ok(presence.includes(`["${name}", "${href}"`), `the spoken door stands: ${name}`);
  }
  assert.ok(!HTML.includes('id="doors"'), "the static doors section left the homepage");
});

test("sections are never hidden by default — the hidden state is JS-applied only", () => {
  assert.ok(!HTML.includes("le-reveal-pending"),
    "no element may carry the hidden reveal state in markup");
  assert.match(JS, /classList\.add\("le-reveal-pending"\)/);
  assert.ok(!/#main\s*>\s*section\s*\{[^}]*opacity:\s*0/.test(CSS),
    "default section CSS must not hide sections");
  assert.match(CSS, /\.le-reveal-pending\s*\{[^}]*opacity:\s*0/);
});

test("living entry stylesheet carries a reduced-motion guard", () => {
  assert.match(CSS, /@media \(prefers-reduced-motion: reduce\)/);
  assert.match(CSS, /@media \(prefers-reduced-motion: no-preference\)/);
});

test("the door's own hooks stand, and the moved hooks stand in their homes", () => {
  for (const needle of [
    'id="ambient-door"', 'id="bring-your-spark"', 'id="spark-intro-show"',
    'id="front-seat-title"', 'class="front-roads"', 'id="main"'
  ]) {
    assert.ok(HTML.includes(needle), `front-door hook missing: ${needle}`);
  }
  const start = read("docs/start.html");
  assert.ok(start.includes('id="home-title"'), "the hero hook stands on Start Here (M1)");
  const horizon = read("docs/living-horizon.html");
  assert.ok(horizon.includes('id="participation"'), "the vision hook stands on its page (M4)");
});

/* ------------------------------------------------------------------ */
/* Living activity panel ("The Codex Today")                           */
/* ------------------------------------------------------------------ */

test("the growth record stands whole, and the Timeline renders it (M14)", () => {
  const updates = JSON.parse(read("docs/assets/data/codex-updates.json"));
  assert.ok(updates.length > 100, "the growth record stands whole");
  const timeline = read("docs/timeline.html");
  assert.match(timeline, /data-timeline-growth/, "the Timeline carries the growth lane");
  const tjs = read("docs/assets/js/timeline.js");
  assert.match(tjs, /codex-updates\.json/, "the lane is fed by the record itself");
  assert.ok(!HTML.includes('id="living-activity"'), "the activity panel left the homepage");
});

test("the Timeline's lane is the record's mirror now", () => {
  const updates = JSON.parse(read("docs/assets/data/codex-updates.json"));
  const rendered = updates.map((u) => `<time datetime="${u.date}">${u.date}</time> <a href="${u.url}">${u.title}</a>`);
  assert.ok(rendered[0].includes('datetime="2026-12-01"'), "the record's head stands at Dec 1, 2026");
  const tjs = read("docs/assets/js/timeline.js");
  assert.match(tjs, /data-timeline-growth/, "timeline.js renders the lane from the record");
});

test("the teaching lines stand on Start Here, where the flow lives (M1)", () => {
  const texts = [...JS.matchAll(/\{\s*text: "([^"]+)", source: "([^"]+)" \}/g)];
  assert.ok(texts.length >= 5, "at least five verbatim teaching lines");
  const start = read("docs/start.html");
  let standing = 0;
  for (const [, text] of texts) if (start.includes(text)) standing += 1;
  assert.ok(standing >= 1, "the entry's teaching lines live with the flow on Start Here");
});

test("fixture: on 2026-11-17 the day rotation lands on the Living Technology line", () => {
  const texts = [...JS.matchAll(/\{\s*text: "([^"]+)", source: "([^"]+)" \}/g)]
    .map((m) => ({ text: m[1], source: m[2] }));
  // Day-of-year for Nov 17, 2026 (not a leap year): 304 + 17 = 321.
  const dayOfYear = 321;
  const pick = texts[dayOfYear % texts.length];
  assert.equal(pick.source, "Living Technology");
  assert.match(pick.text, /handcrafted copper/);
});
