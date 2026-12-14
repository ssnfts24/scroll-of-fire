"use strict";
/*
 * The Farm Board page (Dec 14, 2026): the face of Aaron's
 * commission — "really easy to understand, make it complex
 * but very simplified" — and his door ruling: "make sure
 * the page is only accessible through the email."
 *
 * Pinned here:
 *  - the door is an email form and nothing else: no shared
 *    word, no password field anywhere on the page;
 *  - the page is unlisted (noindex) and carries no site
 *    nav and no living layer, in the manner of the house's
 *    other private utility pages, and no Spark figure: a
 *    family tool, not a Codex surface;
 *  - the civil date stands big and the Pattern line small
 *    under it, read from the site's standing calendar
 *    machinery, never a forked count;
 *  - the three parts stand on the page: the calendar, the
 *    board, and the list, with the household room holding
 *    the resend road and the founder's adding form;
 *  - the phone's keeping is one device token in
 *    localStorage, a sign-in link is redeemed once on
 *    arrival and the address cleaned at once, and all
 *    household text reaches the page as text, never as
 *    markup.
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");

const html = read("docs/farm.html");
const js = read("docs/assets/js/farm-board.js");
const css = read("docs/assets/css/farm-board.css");

test("the page stands, unlisted, with the farm board's own name", () => {
  assert.match(html, /<title>The Farm Board · Codex of Reality<\/title>/);
  assert.match(html, /<meta name="robots" content="noindex, nofollow">/);
  assert.match(html, /rel="canonical" href="https:\/\/codexofreality\.org\/farm\.html"/);
  assert.match(html, /assets\/css\/farm-board\.css/);
  assert.ok(css.length > 500, "the room has its own dress");
});

test("the door is email only: an email form, a honeypot, and no password anywhere", () => {
  assert.match(html, /id="farm-door-form"/);
  assert.match(html, /id="farm-email"[^>]*type="email"/);
  assert.match(html, /name="door"/, "the honeypot a human never fills");
  assert.ok(!/type="password"/.test(html), "no password field stands on this page");
  assert.ok(!/type="password"/.test(js), "no password field is built by the hand either");
  assert.match(html, /opens only through the household&rsquo;s email/);
});

test("no nav, no living layer, no Spark figure: a family tool, not a Codex surface", () => {
  for (const banned of ["data-living-nav", "data-sof-header", "living-ui",
    "spark-companion", "spark-presence", "spark-agent"]) {
    assert.ok(!html.includes(banned), "the page must not carry " + banned);
    assert.ok(!js.includes(banned), "the hand must not carry " + banned);
  }
});

test("the date lines: civil big, Pattern small, from the standing calendar machinery", () => {
  assert.match(html, /id="farm-date"/);
  assert.match(html, /id="farm-pattern"/);
  for (const part of ["pattern-calendar-version", "pattern-calendar-data",
    "pattern-calendar-format", "pattern-calendar-boundary", "pattern-calendar.js"]) {
    assert.ok(html.includes("assets/js/calendar/" + part), "loads " + part);
  }
  assert.match(js, /PatternCalendar\.fromCivilDate/);
  assert.match(js, /dayOfPatternYear/);
  assert.match(js, /moonName/);
});

test("the three parts and the household room stand on the page", () => {
  for (const id of ["farm-calendar", "farm-month", "farm-events", "farm-event-form",
    "farm-notes", "farm-note-list", "farm-note-form",
    "farm-list", "farm-item-list", "farm-item-form",
    "farm-household", "farm-member-list", "farm-resend-form", "farm-member-form",
    "farm-sign-out"]) {
    assert.ok(html.includes('id="' + id + '"'), "the page carries #" + id);
  }
});

test("the phone's keeping: one device token, a link redeemed once and the address cleaned", () => {
  assert.match(js, /"farm-board-device"/);
  assert.match(js, /localStorage\.getItem/);
  assert.match(js, /localStorage\.setItem/);
  assert.match(js, /params\.get\("key"\)/);
  assert.match(js, /history\.replaceState/);
  assert.match(js, /"\/\.netlify\/functions\/farm-board"/);
  for (const action of ["request-link", "redeem", "board", "add-event", "edit-event",
    "done-event", "remove-event", "add-note", "remove-note", "add-item", "tick-item",
    "remove-item", "add-member", "remove-member", "resend-link", "sign-out"]) {
    assert.ok(js.includes('"' + action + '"'), "the hand speaks " + action);
  }
});

test("household text reaches the page as text, never as markup", () => {
  assert.ok(!js.includes(".innerHTML"), "the hand never builds from household text as markup");
  assert.match(js, /textContent/);
});

test("the registry names the page in the Living domain", () => {
  const registry = JSON.parse(read("docs/assets/data/page-registry.json"));
  const entry = registry.pages.find((p) => p.path === "farm.html");
  assert.ok(entry, "farm.html stands in the page registry");
  assert.equal(entry.primary_domain, "Living");
});
