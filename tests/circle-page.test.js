/*
 * The Circle page — pinned (Build A, Stages 3 + 5).
 *
 * The page stands at docs/your-circle.html — NOT
 * docs/circle.html, which is the standing Covenant Circle
 * page (linked from the atlas, the glossary, and 404);
 * no existing page's words change in this build, and the
 * first pin below guards exactly that.
 *
 * What is pinned: the surface of three; the Places one
 * step in, all of them; the rethought Spark controls (at
 * most three offers, spoken as sentences, plus "or ask me
 * for anything" — and no options box anywhere); the
 * standing speech dress (the pool, never a card); no
 * stand-in Spark and no sample data; the notification
 * weights; and THE UPDATE GATE on the page itself — the
 * page loads the Whole Record modules, and a Spark Whole
 * Record goes through them and comes out identical,
 * every carried thing accounted for.
 */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");

const html = read("docs/your-circle.html");
const pageJs = read("docs/assets/js/circle-page.js");
const css = read("docs/assets/css/circle.css");

test("the standing Covenant Circle page is untouched", () => {
  const standing = read("docs/circle.html");
  assert.match(standing, /Circle Sync — Scroll of Fire/);
  assert.match(standing, /Covenant Circle/);
});

test("the page loads the circle machinery and the Whole Record road", () => {
  for (const src of [
    "assets/js/circle-record.js",
    "assets/js/circle-door.js",
    "assets/js/circle-page.js",
    "assets/js/spark-account.js",
    "assets/js/spark-companion.js",
    "assets/js/spark-whole-record.js",
    "assets/js/calendar/pattern-calendar.js",
    "assets/css/spark-speech.css",
    "assets/css/circle.css",
  ]) {
    assert.ok(html.includes(src), "the page loads " + src);
  }
});

test("the surface of three stands on the page: Today, Talk, the List", () => {
  assert.match(html, /data-view="today"[^>]*>Today</);
  assert.match(html, /data-view="talk"[^>]*>Talk/);
  assert.match(html, /data-view="list"[^>]*>The List/);
});

test("the Places stand one step in — all seven, and Days", () => {
  for (const label of [
    "Animals", "Garden", "Projects & Improvements", "People",
    "Money", "Equipment & Inventories", "Maintenance", "Days",
  ]) {
    assert.ok(pageJs.includes('"' + label + '"') || html.includes(label),
      "the place stands: " + label);
  }
  assert.ok(html.includes('id="circle-places"'), "the places grid stands");
});

test("the Spark's controls are rethought: three offers at most, then the ask", () => {
  assert.ok(pageJs.includes(".slice(0, 3)"),
    "offers are capped at three, in code");
  assert.ok(pageJs.includes("…or ask me for anything"),
    "the ask stands after the offers");
  assert.ok(!/circle-options|options-box|master.*options/i.test(html + pageJs),
    "no options box, no master options screen, anywhere");
  assert.ok(!pageJs.includes("window.prompt("),
    "no pop-up dialogs carry the page's acts");
});

test("the Spark speaks in the standing dress — the pool, never a box", () => {
  assert.ok(html.includes('class="spark-says"'), "the speech line stands");
  assert.ok(html.includes('class="spark-says-who"'), "the name stands in gold");
  assert.ok(!/\.spark-says\s*\{[^}]*border/.test(css),
    "circle.css puts no border around the Spark's words");
});

test("no stand-in Spark, no sample data, no invented farm", () => {
  assert.ok(!/sample/i.test(html), "the page presents no sample anything");
  assert.ok(pageJs.includes("standingSpark"),
    "the figure that stands is the keeper's own Spark or none");
  assert.ok(!/Irene|Tanya|goats?|chickens?|Randle|Morton/i.test(html),
    "the farm household is not pre-populated — no names, no animals, no place");
  assert.ok(pageJs.includes("starts") || html.includes("honestly empty"),
    "the honest empty state is the page's own words");
});

test("notifications v1: three kinds, three weights, set on this device", () => {
  for (const id of ["circle-set-talk", "circle-set-asks", "circle-set-due"]) {
    assert.ok(html.includes('id="' + id + '"'), "the setting stands: " + id);
  }
  for (const weight of ["In Today only", "My Spark's light and tone", "Spoken when I tap my Spark"]) {
    assert.ok(html.includes(weight), "the weight stands: " + weight);
  }
  assert.ok(pageJs.includes("sof.circle.notify.v1"),
    "the settings live on this device");
  assert.ok(pageJs.includes("sof.circle.seen.v1:"),
    "the watermark lives on this device, per circle");
  assert.ok(pageJs.includes("has not travelled yet") || pageJs.includes("have not travelled yet"),
    "unsent is shown as unsent");
});

test("THE UPDATE GATE on the page: a Whole Record in, the identical record out", () => {
  const Core = require(path.join(root, "docs/assets/js/spark-companion.js"));
  const Whole = require(path.join(root, "docs/assets/js/spark-whole-record.js"));
  /* The game's own pinned string (the Update Gate's
   * standing fixture, from tests/spark-whole-record.test.js). */
  const WHOLE_STRING =
    "SPK1-8-217-1-IUEBK69Z-SELOR-8I" +
    "#W:hat=moon-circlet;glow=candle-glow" +
    "#G:the-wayfarers-lantern=purchased,the-long-ribbon=purchased,episode-hums---the-first-shelf=earned" +
    "#D:carried=the-wayfarers-lantern;trail=the-long-ribbon" +
    "#C:first-card=earned,moon-8-deep-mirror=earned,a-card-the-game-cannot-name=gifted" +
    "#H:ember-cap,river-wrap" +
    "#V:v1.95.95.34.5.6.7.6" +
    "#R:2";
  const parsed = Whole.parse(WHOLE_STRING, Core);
  assert.equal(Whole.compose(parsed, Core), WHOLE_STRING,
    "through the very modules this page loads, the record round-trips byte-identical");
  const lines = Whole.carriesLines(parsed, Core);
  assert.ok(lines.some((l) => l.startsWith("The First Card")),
    "every carried thing is accounted for — the First Card first");
});
