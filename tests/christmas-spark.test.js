"use strict";

/**
 * The Christmas Spark (Aaron, Dec 22, 2026): the birthday Spark on
 * the home page is swept out for the Christmas Spark. The seat the
 * birthday moment made (Dec 5, 2026) stands; the same greeter
 * stands in it, grown from the seat's one seed by the one renderSVG
 * road. Only the dress turns with the season: the party hat and the
 * confetti are gone, a Santa hat and falling snow are on, and the
 * one line leads to the shop.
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
const Xmas = require(path.join(root, "docs/assets/js/spark-christmas-core.js"));
const Bday = require(path.join(root, "docs/assets/js/spark-birthday-core.js"));

const indexHtml = fs.readFileSync(path.join(root, "docs/index.html"), "utf8");
const coreSrc = fs.readFileSync(path.join(root, "docs/assets/js/spark-christmas-core.js"), "utf8");
const scrollSrc = fs.readFileSync(path.join(root, "docs/assets/js/spark-christmas-scroll.js"), "utf8");
const scrollCss = fs.readFileSync(path.join(root, "docs/assets/css/spark-christmas-scroll.css"), "utf8");

/* ---- the figure: the same greeter, the season's dress ---- */

test("the Christmas greeter is the seat's own Spark, the same figure the birthday moment grew", () => {
  assert.equal(Xmas.SEAT_SEED, Bday.SEAT_SEED, "one seat seed for every season");
  const greeter = Core.generate(Xmas.SEAT_SEED);
  assert.ok(greeter, "the seat seed generates");
  assert.deepEqual(greeter, Core.generate(Bday.SEAT_SEED), "the figure itself does not change");
});

test("the greeter wears the Santa hat, drawn inside the figure's own frame", () => {
  const greeter = Core.generate(Xmas.SEAT_SEED);
  const fig = Xmas.hostFigure(Core, greeter);
  assert.ok(fig.includes("<svg"), "the figure stands");
  assert.ok(fig.includes("xmas-hat"), "the Santa hat stands on the figure");
  assert.ok(!fig.includes("bday-hat"), "the party hat is swept off");
  assert.ok(Xmas.santaHatSVG().includes(Xmas.RED), "the cap wears its red by default");
  assert.equal(Xmas.hostFigure(null, greeter), "", "no road, no figure, never a fake");
});

/* ---- the door's place: the home page seat, swept for the season ---- */

test("the home page carries the Christmas scroll moment: one line, the shop road", () => {
  assert.ok(indexHtml.includes('id="christmasSparkMoment"'), "the moment's seat stands on the home page");
  assert.ok(indexHtml.includes('class="xmas-scroll-offer" href="./shop.html"'),
    "one link carries the whole moment to the shop");
  assert.ok(indexHtml.includes('<span class="xmas-scroll-line">Merry Christmas. The shop is open.</span>'),
    "the one line stands inside the link, in plain words");
  const moment = indexHtml.slice(indexHtml.indexOf('id="christmasSparkMoment"'), indexHtml.indexOf('id="christmasSparkMoment"') + 700);
  const offerAt = moment.indexOf("xmas-scroll-offer");
  const figureAt = moment.indexOf("christmasSparkFigure");
  const lineAt = moment.indexOf("xmas-scroll-line");
  assert.ok(offerAt > -1 && figureAt > offerAt && lineAt > figureAt,
    "the figure and the line both stand inside the one link, so a tap on the Spark itself arrives too");
  assert.ok(indexHtml.includes("spark-christmas-scroll.js"), "the home page loads the moment");
  assert.ok(indexHtml.includes("spark-christmas-core.js"), "the home page loads the one hat road");
  assert.ok(indexHtml.includes("spark-christmas-scroll.css"), "the home page loads the moment's dress");
});

test("the birthday moment is swept off the home page, and its assets with it", () => {
  assert.ok(!indexHtml.includes("birthdaySparkMoment"), "the birthday seat no longer stands on the home page");
  assert.ok(!indexHtml.includes("spark-birthday-scroll"), "the birthday moment's script and dress are no longer loaded");
  assert.ok(!indexHtml.includes("spark-birthday-core"), "the birthday hat road is no longer loaded for a seat that is not there");
});

test("the moment keeps its shape: out a little way down, gone as the scroll goes on, once per load", () => {
  assert.ok(scrollSrc.includes("SHOW_AT"), "the coming-out mark stands named in the script");
  assert.ok(scrollSrc.includes("GONE_AT"), "the going-away mark stands named in the script");
  assert.ok(scrollSrc.includes("SEAT_SEED") && scrollSrc.includes("hostFigure"),
    "the greeter is grown from the seat seed by the one hat road");
  assert.ok(scrollSrc.includes("le-rail"), "the moment lifts clear of the home page's bottom path rail, measured from the rail itself");
  assert.ok(scrollSrc.includes("spark-ember-host"),
    "the moment also lifts clear of the visitor's own Spark ember in the same corner, so its seat never covers the line's last word");
  assert.ok(scrollSrc.includes("spark-encounter"), "the moment waits while the first-visit meeting stands over the page");
  assert.ok(scrollSrc.includes("removeEventListener"), "once it has gone, the moment stops listening");
});

test("the whole moment is the link, and a failed drawing never kills the offering", () => {
  const offerRule = scrollCss.slice(scrollCss.indexOf(".xmas-scroll-offer {"), scrollCss.indexOf("}", scrollCss.indexOf(".xmas-scroll-offer {")));
  assert.ok(offerRule.includes("pointer-events: auto"),
    "the one link takes the tap anywhere on the moment, the figure included");
  assert.ok(scrollSrc.includes("if (!root) return;"),
    "only a missing seat itself stops the moment; the drawing is best-effort around the standing line");
});

/* ---- the season's window (Aaron, Dec 23, 2026: the Christmas
 * Spark "needs to show just a little bit longer") ---- */

test("the season's window stands through the New Year turn, January 1, 2027", () => {
  assert.deepEqual(Xmas.SEASON_END, { year: 2027, month: 1, day: 1 }, "the window closes at the season's own turn");
  assert.deepEqual(Xmas.SEASON_START, { year: 2026, month: 12, day: 1 });
  assert.equal(Xmas.inSeason(new Date(2026, 11, 22)), true, "the day it landed stands inside");
  assert.equal(Xmas.inSeason(new Date(2026, 11, 25)), true, "Christmas Day stands inside");
  assert.equal(Xmas.inSeason(new Date(2027, 0, 1)), true, "New Year's Day stands inside, the last day");
  assert.equal(Xmas.inSeason(new Date(2027, 0, 2)), false, "January 2 the seat rests");
  assert.equal(Xmas.inSeason(new Date(2026, 10, 30)), false, "before the season, the seat rests");
  assert.equal(Xmas.inSeason(new Date(2027, 11, 25)), false, "the window is this season's, struck once; it does not recur on its own");
  assert.equal(Xmas.inSeason(null), false, "no date, no showing");
  assert.ok(scrollSrc.includes("inSeason"), "the scroll moment reads the window before it comes out");
});

/* ---- the Update Gate: no Spark record is read or written ---- */

test("the Gate: the Christmas scripts touch no storage and no Spark record", () => {
  for (const [name, src] of [["core", coreSrc], ["scroll", scrollSrc]]) {
    for (const token of ["localStorage", "sessionStorage", "indexedDB", "document.cookie",
      "sof.spark", "SparkWholeRecord", "SparkPassport", "recordFromPassport"]) {
      assert.ok(!src.includes(token), `${name} never touches ${token}`);
    }
  }
});

test("no em dash stands in the moment's public wording", () => {
  const momentStart = indexHtml.indexOf('id="christmasSparkMoment"');
  const momentBlock = indexHtml.slice(indexHtml.lastIndexOf("<!--", momentStart), indexHtml.indexOf("</div>", momentStart));
  assert.ok(!momentBlock.includes("—"), "the moment's own copy on the home page is dash-free");
  assert.ok(!coreSrc.includes("—"), "the moment's core is dash-free");
  assert.ok(!scrollSrc.includes("—"), "the moment's script is dash-free");
  assert.ok(!scrollCss.includes("—"), "the moment's dress is dash-free");
});
