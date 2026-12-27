"use strict";

/**
 * The Returning Light (Aaron, Dec 26, 2026): the Christmas Spark
 * is swept out and the seat's greeter carries the season's dawn
 * for the deep winter. The seat the birthday moment made (Dec 5,
 * 2026) stands; the same greeter stands in it, grown from the
 * seat's one seed by the one renderSVG road. Only the dress turns
 * with the season: the Santa hat and the snow are gone, and a dawn
 * at the figure's base grows week by week from the winter
 * solstice to the Year Gate.
 *
 * The dawn is the season's, not a stage. The earned stages are a
 * Spark's own, from its Whole Record alone; this dress names no
 * stage and borrows none.
 *
 * It is a greeter, never a keeper's Spark. No Spark record is read
 * or written by any of it, and the dress is presence only.
 */

const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const Core = require(path.join(root, "docs/assets/js/spark-companion.js"));
const Light = require(path.join(root, "docs/assets/js/spark-returning-light-core.js"));
const Xmas = require(path.join(root, "docs/assets/js/spark-christmas-core.js"));
const Bday = require(path.join(root, "docs/assets/js/spark-birthday-core.js"));

const indexHtml = fs.readFileSync(path.join(root, "docs/index.html"), "utf8");
const coreSrc = fs.readFileSync(path.join(root, "docs/assets/js/spark-returning-light-core.js"), "utf8");
const scrollSrc = fs.readFileSync(path.join(root, "docs/assets/js/spark-returning-light-scroll.js"), "utf8");
const scrollCss = fs.readFileSync(path.join(root, "docs/assets/css/spark-returning-light-scroll.css"), "utf8");

/* ---- the figure: the same greeter, the season's dress ---- */

test("the Returning Light's greeter is the seat's own Spark, the same figure every season grew", () => {
  assert.equal(Light.SEAT_SEED, Xmas.SEAT_SEED, "one seat seed for every season");
  assert.equal(Light.SEAT_SEED, Bday.SEAT_SEED, "one seat seed for every season");
  const greeter = Core.generate(Light.SEAT_SEED);
  assert.ok(greeter, "the seat seed generates");
  assert.deepEqual(greeter, Core.generate(Xmas.SEAT_SEED), "the figure itself does not change");
});

test("the greeter carries the dawn, drawn inside the figure's own frame, and the hat is gone", () => {
  const greeter = Core.generate(Light.SEAT_SEED);
  const fig = Light.hostFigure(Core, greeter, 0.5);
  assert.ok(fig.includes("<svg"), "the figure stands");
  assert.ok(fig.includes("rlight-dawn"), "the dawn stands in the figure's frame");
  assert.ok(!fig.includes("xmas-hat"), "the Santa hat is swept off");
  const dawnAt = fig.indexOf("rlight-dawn");
  const eyeAt = fig.indexOf("spark-eye");
  assert.ok(eyeAt === -1 || dawnAt < eyeAt,
    "the dawn is laid behind the figure, never over its face or its eye");
  assert.equal(Light.hostFigure(null, greeter, 0.5), "", "no road, no figure, never a fake");
});

test("the dawn names no earned stage and borrows none", () => {
  for (const g of [0, 0.5, 1]) {
    const dawn = Light.dawnSVG(g);
    assert.ok(!dawn.includes("Flame") && !dawn.includes("Radiant") && !dawn.includes("stage"),
      "the dawn drawing carries no stage word at any growth");
  }
  const moment = indexHtml.slice(indexHtml.indexOf('id="returningLightMoment"'), indexHtml.indexOf('id="returningLightMoment"') + 900);
  assert.ok(moment.includes("not a stage it earned"), "the moment says plainly the dawn is a season, not a stage");
});

/* ---- the measure: by the week, from the solstice to the Gate ---- */

test("the season's window stands from the solstice through the Day Out of Time", () => {
  assert.equal(Light.inSeason(new Date(2026, 11, 20, 12)), false, "before the solstice, the seat rests");
  assert.equal(Light.inSeason(new Date(2026, 11, 21, 12)), true, "the solstice stands inside");
  assert.equal(Light.inSeason(new Date(2026, 11, 26, 12)), true, "the day the dress was struck stands inside");
  assert.equal(Light.inSeason(new Date(2027, 3, 16, 12)), true, "the Day Out of Time stands inside, the last standing");
  assert.equal(Light.inSeason(new Date(2027, 3, 17, 12)), false, "at the Year Gate the season is complete and the seat rests");
  assert.equal(Light.inSeason(new Date(2027, 11, 25)), false, "the window is this season's, struck once; it does not recur on its own");
  assert.equal(Light.inSeason(null), false, "no date, no showing");
  assert.ok(scrollSrc.includes("inSeason"), "the scroll moment reads the window before it comes out");
});

test("the reckoning is the house's own: Pattern Day 249 at the solstice, the day turning at sunset", () => {
  const solstice = Light.patternStanding(new Date(2026, 11, 21, 12));
  assert.deepEqual([solstice.patternYear, solstice.dayOfYear], [1, 249], "Dec 21, 2026 is Pattern Day 249 of the Sowing Year");
  const today = Light.patternStanding(new Date(2026, 11, 26, 12));
  assert.deepEqual([today.patternYear, today.dayOfYear], [1, 254], "Dec 26, 2026 is Pattern Day 254, Moon 10 Day 2");
  const beforeSunset = Light.patternStanding(new Date(2026, 11, 26, 17, 59));
  const afterSunset = Light.patternStanding(new Date(2026, 11, 26, 18, 0));
  assert.equal(afterSunset.dayOfYear, beforeSunset.dayOfYear + 1, "at the sunset boundary the Pattern Day has turned");
});

test("the dawn grows week by week, and the sun stands higher and warmer as it grows", () => {
  const first = Light.dawnStanding(new Date(2026, 11, 26, 12));
  assert.equal(first.week, 1, "the week the dress was struck is Week 1 of the Returning");
  let lastGrowth = -1;
  let lastWeek = 0;
  for (let w = 0; w < 17; w++) {
    const at = new Date(2026, 11, 21 + w * 7, 12);
    const standing = Light.dawnStanding(at);
    assert.ok(standing.inSeason, `week ${w + 1} stands in the season`);
    assert.equal(standing.week, w + 1, "the weeks are named in order");
    assert.ok(standing.growth > lastGrowth, "the growth never goes backward");
    lastGrowth = standing.growth;
    lastWeek = standing.week;
  }
  assert.equal(lastWeek, 17, "seventeen weeks of the Returning");
  const sunAt = (g) => {
    const m = Light.dawnSVG(g).match(/<circle cx="50" cy="([\d.]+)" r="([\d.]+)" fill="(#[0-9a-f]{6})"\/>/);
    return { cy: parseFloat(m[1]), fill: m[3] };
  };
  const low = sunAt(0);
  const high = sunAt(1);
  assert.ok(high.cy < low.cy, "the sun stands higher at the season's end than at its opening");
  assert.equal(low.fill, Light.EMBER.toLowerCase(), "first light is ember copper");
  assert.equal(high.fill, Light.GOLD.toLowerCase(), "the season's end stands in bright gold");
});

/* ---- the door's place: the home page seat, swept for the season ---- */

test("the home page carries the Returning Light's scroll moment: one line, the shop road", () => {
  assert.ok(indexHtml.includes('id="returningLightMoment"'), "the moment's seat stands on the home page");
  assert.ok(indexHtml.includes('class="rlight-scroll-offer" href="./shop.html"'),
    "one link carries the whole moment to the shop");
  assert.ok(indexHtml.includes('<span class="rlight-scroll-line">The light is returning. The shop is open.</span>'),
    "the one line stands inside the link, in plain words");
  const moment = indexHtml.slice(indexHtml.indexOf('id="returningLightMoment"'), indexHtml.indexOf('id="returningLightMoment"') + 900);
  const offerAt = moment.indexOf("rlight-scroll-offer");
  const figureAt = moment.indexOf("returningLightFigure");
  const lineAt = moment.indexOf("rlight-scroll-line");
  assert.ok(offerAt > -1 && figureAt > offerAt && lineAt > figureAt,
    "the figure and the line both stand inside the one link, so a tap on the Spark itself arrives too");
  assert.ok(indexHtml.includes("spark-returning-light-scroll.js"), "the home page loads the moment");
  assert.ok(indexHtml.includes("spark-returning-light-core.js"), "the home page loads the one dawn road");
  assert.ok(indexHtml.includes("spark-returning-light-scroll.css"), "the home page loads the moment's dress");
});

test("the Christmas moment is swept off the home page, and its assets with it", () => {
  assert.ok(!indexHtml.includes("christmasSparkMoment"), "the Christmas seat no longer stands on the home page");
  assert.ok(!indexHtml.includes("spark-christmas-scroll"), "the Christmas moment's script and dress are no longer loaded");
  assert.ok(!indexHtml.includes("spark-christmas-core"), "the Christmas hat road is no longer loaded for a seat that is not there");
});

test("the moment keeps its shape: out a little way down, gone as the scroll goes on, once per load", () => {
  assert.ok(scrollSrc.includes("SHOW_AT"), "the coming-out mark stands named in the script");
  assert.ok(scrollSrc.includes("GONE_AT"), "the going-away mark stands named in the script");
  assert.ok(scrollSrc.includes("SEAT_SEED") && scrollSrc.includes("hostFigure"),
    "the greeter is grown from the seat seed by the one dawn road");
  assert.ok(scrollSrc.includes("dawnStanding"), "the dawn's height is read from the week's true standing");
  assert.ok(scrollSrc.includes("le-rail"), "the moment lifts clear of the home page's bottom path rail, measured from the rail itself");
  assert.ok(scrollSrc.includes("spark-ember-host"),
    "the moment also lifts clear of the visitor's own Spark ember in the same corner, so its seat never covers the line's last word");
  assert.ok(scrollSrc.includes("spark-encounter"), "the moment waits while the first-visit meeting stands over the page");
  assert.ok(scrollSrc.includes("removeEventListener"), "once it has gone, the moment stops listening");
});

test("the whole moment is the link, and a failed drawing never kills the offering", () => {
  const offerRule = scrollCss.slice(scrollCss.indexOf(".rlight-scroll-offer {"), scrollCss.indexOf("}", scrollCss.indexOf(".rlight-scroll-offer {")));
  assert.ok(offerRule.includes("pointer-events: auto"),
    "the one link takes the tap anywhere on the moment, the figure included");
  assert.ok(scrollSrc.includes("if (!root) return;"),
    "only a missing seat itself stops the moment; the drawing is best-effort around the standing line");
});

/* ---- the Update Gate: no Spark record is read or written ---- */

test("the Gate: the Returning Light scripts touch no storage and no Spark record", () => {
  for (const [name, src] of [["core", coreSrc], ["scroll", scrollSrc]]) {
    for (const token of ["localStorage", "sessionStorage", "indexedDB", "document.cookie",
      "sof.spark", "SparkWholeRecord", "SparkPassport", "recordFromPassport"]) {
      assert.ok(!src.includes(token), `${name} never touches ${token}`);
    }
  }
});

test("no em dash stands in the moment's public wording", () => {
  const momentStart = indexHtml.indexOf('id="returningLightMoment"');
  const momentBlock = indexHtml.slice(indexHtml.lastIndexOf("<!--", momentStart), indexHtml.indexOf("</div>", momentStart));
  assert.ok(!momentBlock.includes("—"), "the moment's own copy on the home page is dash-free");
  assert.ok(!coreSrc.includes("—"), "the moment's core is dash-free");
  assert.ok(!scrollSrc.includes("—"), "the moment's script is dash-free");
  assert.ok(!scrollCss.includes("—"), "the moment's dress is dash-free");
});
