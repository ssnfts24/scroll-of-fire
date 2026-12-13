"use strict";
/* The front door (front-page redesign, Dec 8, 2026; built by
 * Sconce): the homepage is a slim door, not a scroll — a one-line
 * header, the today band as the only telling of today, the
 * Spark's seat with the one breath (the paper's DRAFT words), the
 * five roads, and the keeper's screen. Everything that left the
 * page stands in its named landing place (22 moves, 0
 * deletions), and the Spark-led menu speaks the four groupings
 * Aaron ruled: the Day, the Making, the Deep, the House. */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const repoRoot = path.resolve(__dirname, "..");
const read = (rel) => fs.readFileSync(path.join(repoRoot, rel), "utf8");
const exists = (rel) => fs.existsSync(path.join(repoRoot, rel));

test("the front door: the one travel bar and its menu opener stand; the slim header is retired", () => {
  /* Re-pinned in the open, Dec 13, 2026: this test pinned the
   * Dec 8, 2026 slim-door design (a one-line header, no travel
   * bar). Aaron's report of Dec 13, 2026 — the front page has
   * no symbol to open the menu while every other page carries
   * one — retired that design by his word. The front page now
   * carries the same travel bar and menu opener as every other
   * page, and the duplicated slim header element is gone (its
   * brand and account stand in the bar, same positions). */
  const index = read("docs/index.html");
  assert.ok(index.includes("data-living-nav"), "the travel bar stands on the front page");
  assert.ok(index.includes("data-travel-bar"), "the bar carries its travel-bar mark");
  assert.ok(index.includes("data-living-nav-toggle"), "the menu opener stands");
  assert.ok(index.includes("living-nav-links"), "the menu links stand");
  assert.match(index, /living-nav-account" href="account.html">Your Account/, "Your Account at the right, in the bar");
  assert.ok(!index.includes('<header class="front-door-header">'), "the duplicated slim header is retired");
  assert.ok(!index.includes('class="le-rail"'), "the path rail retires with the spine (M22)");
  assert.ok(index.includes("living-signal-shell"), "the Living Day shell stands — homepage-only furniture by standing law");
  assert.ok(!index.includes("witness-world.html"), "Witness World is not a door here (Aaron's Dec 8 drop order)");
});

test("the front door: the today band stands whole, the only telling of today", () => {
  const index = read("docs/index.html");
  assert.match(index, /id="ambient-door"/, "the day band stands");
  assert.match(index, /data-ambient-coordinate/, "the coordinate reads live");
  assert.match(index, /data-ambient-telling/, "the telling reads live");
  assert.ok(!index.includes("ambient-film"), "the film left the door (M17, to Start Here)");
  assert.ok(!index.includes('id="home-sphere-observatory"'), "the observatory left (M10, to the Sphere room)");
  assert.ok(!index.includes('id="day-loop"'), "the live grid left (M11/M13/M15 ride it out)");
});

test("the front door: the seat, the held breath, and the five roads", () => {
  const index = read("docs/index.html");
  assert.match(index, /id="spark-intro-show"/, "the keeper's Show-me act stands at the seat");
  assert.ok(
    !index.includes("a calendar that turns at sunset, a Spark who keeps your days beside you"),
    "the one breath is HELD: the paper's draft words (§3.4) never received Aaron's exact-text approval, so they do not stand on the live page; the breath seats when he gives his words"
  );
  for (const [name, href] of [
    ["The Shop", "./shop.html"],
    ["The Game", "./app.html"],
    ["The Story", "./start.html"],
  ]) {
    assert.match(index, new RegExp(`<a class="front-road" href="${href.replace(".", "\\.")}">\\s*<span class="front-road-name">${name}</span>`), `${name} road stands`);
  }
  assert.match(index, /<a class="front-road" href="\.\/living-time-sphere\.html\?view=today&amp;marker=today&amp;source=home">\s*<span class="front-road-name">See Today<\/span>/, "See Today road stands, carrying the Today marker");
  assert.match(index, /data-open-spark-doors/, "the Whole House road opens the Spark's Doors");
  assert.match(index, /href="\.\/map\.html">The Traveller's Map/, "the Map stands beside the menu");
  /* STATE: the version lines ride the release-state record,
   * never bare text (the redesign's rule, paper §6). */
  assert.match(index, /data-release="game\.nameVersion"/, "the Game line reads the record");
  assert.match(index, /data-release="app\.nameVersion"/, "the app line reads the record");
  /* §6: the commons line is not printed — the room does not
   * stand yet, and the front page never promises a room that
   * isn't there. */
  assert.ok(!/Hearth room/.test(index), "no commons door is promised before the room stands");
});

test("the front door: screen two — the keeper's strip, the app line, the account line, Connect in the footer", () => {
  const index = read("docs/index.html");
  assert.match(index, /front-keeper/, "the keeper's strip stands");
  assert.match(index, /href="\.\/ledger\.html">Witness Ledger/, "the strip names the Ledger's door");
  assert.match(index, /front-app/, "the app line stands");
  assert.match(index, /front-account-line/, "the account line stands");
  const footer = index.slice(index.indexOf('<footer class="site-footer">'));
  assert.match(footer, /footer-connect/, "Connect lives in the footer now (M19)");
  assert.match(footer, /youtube\.com\/@The-Codex-Of-Reality/, "the social roads stand in the footer");
});

test("Start Here stands as its own page again (M1), carrying the flow, the film, the practice, the closing, and the spine", () => {
  const start = read("docs/start.html");
  assert.ok(!/http-equiv="refresh"/.test(start), "no longer a redirect stub");
  assert.match(start, /id="first-visit"/, "the first-visit flow stands whole");
  assert.match(start, /ambient-film/, "the house film stands here (M17)");
  assert.match(start, /exercise-title/, "the First Practice's performed form stands here (M2)");
  assert.match(start, /witness-title/, "the Daily Return closes the page (M8)");
  assert.match(start, /Witness · Encode · Resonate · Integrate · Illuminate/, "the spine stands as the Story's table of contents (M22)");
  assert.match(start, /stands in the <a href="\.\/ledger\.html">Witness Ledger<\/a>/, "the template's door points to its new home (M3)");
});

test("the moves land: the vision's page, the Ledger's gains, the Moons' panel, the Witness page's rap", () => {
  const horizon = read("docs/living-horizon.html");
  assert.match(horizon, /participation-vision/, "the Living Horizon stands whole on its own page (M4)");
  assert.match(horizon, /Collective Witness Network/, "its chapters stand with it");
  const ledger = read("docs/ledger.html");
  assert.match(ledger, /Quick Witness Template/, "the template stands where it is used (M3)");
  assert.match(ledger, /data-codex-memory-controls/, "the memory controls stand at the record's home (M15)");
  const moons = read("docs/moons.html");
  assert.match(moons, /id="today-panel"/, "Today in the Codex stands with today (M13)");
  assert.match(moons, /living-codex\.js/, "its engine rides with it");
  const witness = read("docs/witness.html");
  assert.match(witness, /codex-rap/, "the rap stands on the Witness page (M16)");
});

test("the Spark-led menu: the four ruled groupings, spoken at the Spark's panel", () => {
  const presence = read("docs/assets/js/spark-presence.js");
  assert.match(presence, /const DOOR_GROUPS = \[/, "the menu's doors stand as data");
  for (const group of ["The Day", "The Making", "The Deep", "The House"]) {
    assert.ok(presence.includes(`name: "${group}"`), `${group} stands as ruled`);
  }
  /* Revised at the re-strike (Dec 13, 2026), in the open: the
   * Dec-8 pin named the Doors bubble on the old panel home —
   * the panel Aaron's Dec-12 makeover removed whole. The
   * menu's facts stand unchanged (the groupings as data, the
   * hook, the spoken doors); their home is now the one
   * conversation, as a choice that opens the Doors in the
   * record's shape. */
  /* Re-pinned Dec 13, 2026, in the open: the purpose line's
   * em dash broke Aaron's standing rule (no em dashes in any
   * Spark line), and the choice now carries its house-signary
   * mark (the wheel) as the one-conversation round ruled.
   * The words' meaning stands unchanged. */
  assert.match(presence, /choiceBtn\("The Whole House", "Every door of the house, in four companies\. Tap one and I'll take you\.", \(\) => showDoors\(\), "spark-panel-choice-doors", "signs\/the-wheel\.svg"\)/, "the Doors stand as a choice in the one conversation");
  assert.match(presence, /function showDoors\(line\) \{/, "the menu opens from the choice");
  assert.match(presence, /window\.SparkDoorsMenu = \{ open:/, "the front page's road hook stands");
  /* Every spoken door's target stands on the site. */
  const doors = [...presence.matchAll(/\["[^"]+", "([a-z0-9./-]+(?:\.html|\/))", "/g)].map((m) => m[1]);
  assert.ok(doors.length >= 18, `the menu speaks the house's doors (${doors.length} found)`);
  for (const href of doors) {
    assert.ok(exists(path.join("docs", href)), `the spoken door stands: ${href}`);
  }
  const look = read("docs/assets/js/home-living-look.js");
  assert.match(look, /data-open-spark-doors/, "the Whole House road is wired");
  assert.match(look, /SparkDoorsMenu/, "it opens the Spark's menu where a Spark stands");
  assert.match(look, /window\.location\.href = "\.\/map\.html"/, "and falls back to the Map, honestly");
});

test("the front door weighs less than the long page it replaces", () => {
  const bytes = fs.statSync(path.join(repoRoot, "docs/index.html")).size;
  assert.ok(bytes < 157342, `the slim door (${bytes}) weighs less than the old homepage (157342)`);
});
