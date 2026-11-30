"use strict";
/*
 * The account page joins the site's real menu, and its
 * walkthrough stands with the keeper's actual Spark
 * (Aaron, Nov 29, 2026).
 *
 * Item I — "The accounts page is better but the menu on it
 * sucks." The account page's centred flex body sized the
 * pinned travel bar to its content — 759px wide at a 390px
 * phone, six of its nine links spilled off-screen, half-cut.
 * The bar itself never changed (the living-nav pin holds);
 * the page now stretches the bar full width like every other
 * page, and the page's leftover rooms-row styles are gone.
 *
 * Item J — "the walk through should be with your actual spark
 * just like the rest of the site. The walk through words need
 * to stand out a bit more… and the skip buttons easier to
 * access." The walk now renders the standing Spark's own
 * seed-born figure (the canonical core's renderSVG) beside
 * its words, its speech stands at full strength in a speech
 * panel, and its control bar — Back · Next · a plain "Skip
 * the walk" — sticks under the travel bar for the whole walk,
 * so the way out is reachable on every step. No Spark stands,
 * no figure is borrowed: the section simply offers the walk
 * unsigned, as before.
 */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const page = fs.readFileSync(path.join(root, "docs", "account.html"), "utf8");
const walk = fs.readFileSync(
  path.join(root, "docs", "assets", "js", "spark-account-walk.js"), "utf8");

test("account-menu: the travel bar stretches full width on the account page", () => {
  /* The rule targets the bar's class, not its data attribute —
   * the one-navigation census counts data-living-nav strings,
   * and the bar must count once (reconciled in the validate
   * triage, Nov 29, 2026). */
  assert.ok(page.includes(".living-nav{align-self:stretch;width:100%}"),
    "the page stretches the pinned bar instead of centring it to content width");
  assert.ok(!page.includes("nav.rooms"),
    "the leftover rooms-row styles are gone");
  assert.ok(page.includes('data-living-nav data-travel-bar'),
    "the pinned bar itself stands unchanged");
});

test("account-walk: the keeper's actual Spark stands beside the words", () => {
  assert.ok(page.includes('id="acct-walk-figure"'),
    "the walk section carries a figure seat");
  assert.ok(walk.includes("SparkCompanion.renderSVG"),
    "the figure is the canonical core's own drawing of the standing Spark");
  assert.ok(walk.includes("standingSpark()"),
    "the figure comes from the standing record, never a stand-in");
});

test("account-walk: a plain Skip stands reachable on every step", () => {
  assert.ok(page.includes('id="acct-walk-end">Skip the walk</button>'),
    "the way out is named in plain words");
  assert.ok(page.includes(".acct-walk-live .acct-walk-bar{position:sticky"),
    "the control bar sticks under the travel bar while the walk runs");
  assert.ok(walk.includes('classList.add("acct-walk-live")') &&
            walk.includes('classList.remove("acct-walk-live")'),
    "the live state is raised at the keeper's tap and dropped when the walk ends");
  assert.ok(page.includes("#acct-walk-says{background:rgba(243,201,122,.09)"),
    "the Spark's words stand in their own speech panel, at full strength");
});
