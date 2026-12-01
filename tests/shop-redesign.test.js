/*
 * The one-page storefront — redesign pins, Nov 30, 2026.
 *
 * The shop page markets itself honestly: one promise in
 * the hero, Today's Shelf turning by the real Pattern
 * Day, every selling shelf on the one page in programme
 * order, the calendar as first fruit of the open till,
 * clothing fulfilled by Fourthwall and saying so, footer
 * truths naming who fulfills what — and no sales theatre
 * anywhere: no urgency, no fake scarcity, no struck
 * prices.
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const shop = readFileSync(new URL("../docs/shop.html", import.meta.url), "utf8");
const shelfJs = readFileSync(new URL("../docs/assets/js/shop-todays-shelf.js", import.meta.url), "utf8");

test("the hero carries the one promise, plainly", () => {
  assert.match(shop, /Made by Aaron's hands or by his code, priced plainly/);
  assert.match(shop, /every shelf names who\s+fulfills your order, and nothing is charged that you\s+did not choose/);
});

test("the shelves stand in programme order on the one page", () => {
  const order = [
    'id="shop-title"',
    'id="todays-shelf"',
    'id="pattern-calendar"',
    'id="tensor-bands"',
    'id="spark-goods-shelf"',
    'id="clothing-merch"',
    'id="shop-truths"',
  ];
  let last = -1;
  for (const marker of order) {
    const at = shop.indexOf(marker);
    assert.ok(at > last, `programme order holds at ${marker}`);
    last = at;
  }
});

test("today's shelf turns by the real Pattern Day, from the one authority", () => {
  assert.ok(shop.includes('id="todays-shelf-line"'), "the shelf line stands in the page");
  assert.ok(shop.includes("shop-todays-shelf.js"), "the shelf script is loaded");
  assert.match(shelfJs, /PatternCalendar/);
  assert.match(shelfJs, /fromCivilDate/);
  assert.match(shelfJs, /boundaryMode: "midnight"/);
  for (const road of ["#pattern-calendar", "#tensor-bands", "companions.html#spark-stall", "fourthwall.com/products/"]) {
    assert.ok(shelfJs.includes(road), `the rotation reaches: ${road}`);
  }
});

test("the calendar stands as first fruit, with its delivery truth", () => {
  const cal = shop.slice(shop.indexOf('id="pattern-calendar"'), shop.indexOf('id="tensor-bands"'));
  assert.ok(cal.includes("The Pattern Calendar 2027–2028 — A Printable Year of Thirteen Moons (PDF)"), "the listing title stands verbatim");
  assert.ok(cal.includes("$9.99 USD"), "the set price stands");
  assert.match(cal, /Delivery is by email/);
  assert.match(cal, /does not\s+expire/);
  assert.ok(cal.includes('data-shop-item="pattern-calendar-2027-2028"'), "the calendar buy road stands");
});

test("clothing names its fulfiller and links the real store", () => {
  const cloth = shop.slice(shop.indexOf('id="clothing-merch"'), shop.indexOf('id="shop-truths"'));
  assert.match(cloth, /Printed &amp; Shipped by Fourthwall/);
  for (const slug of ["the-living-equation", "let-there-be-resonance", "the-sphere-wheel", "scroll-of-fire", "scribe-of-circuits", "pattern-day"]) {
    assert.ok(cloth.includes(`https://codex-of-reality-shop.fourthwall.com/products/${slug}`), `tee linked: ${slug}`);
  }
  assert.ok(cloth.includes('href="https://codex-of-reality-shop.fourthwall.com"'), "the store itself is linked");
  assert.match(cloth, /\$28 · at Fourthwall/);
});

test("footer truths name who fulfills what, and the promise closes the page", () => {
  const truths = shop.slice(shop.indexOf('id="shop-truths"'), shop.indexOf('aria-labelledby="contact-title"'));
  for (const who of ["The calendar", "The bands", "Spark goods", "Clothing"]) {
    assert.ok(truths.includes(`<strong>${who}</strong>`), `fulfiller named: ${who}`);
  }
  assert.match(truths, /nothing is charged that you did not choose/);
  assert.ok(truths.includes("codexofrealityshop@gmail.com"), "the support email stands in the truths");
});

test("the day greets the buyer, read by the local-midnight law", () => {
  assert.ok(shop.includes('id="shop-day-line"'), "the day line stands at the hero's head");
  assert.match(shelfJs, /Pattern Day " \+ summary\.dayOfPatternYear/);
  assert.match(shelfJs, /Moon " \+ summary\.moon/);
  assert.match(shelfJs, /DOMContentLoaded/);
});

test("the Spark seat presents the shelf — keeper's own or a plainly-framed sample", () => {
  assert.ok(shop.includes('id="shop-spark-seat"'));
  assert.ok(shop.includes('id="shop-spark-art"'));
  assert.ok(shop.includes("shop-spark-stage.js"), "the seat script is loaded");
  const stage = readFileSync(new URL("../docs/assets/js/shop-spark-stage.js", import.meta.url), "utf8");
  assert.match(stage, /renderSVG/);
  assert.match(stage, /makeSeed/);
  assert.match(stage, /never any/);
  assert.match(stage, /keeper's Spark/);
  assert.match(stage, /localStorage\.getItem/);
  assert.ok(!/localStorage\.setItem/.test(stage), "the seat reads the record; it never writes it");
});

test("the calendar gives a free first taste and a gift road", () => {
  const links = shop.match(/pattern-calendar-moon-9-sample\.pdf/g) || [];
  assert.equal(links.length, 1, "the sample is linked at the calendar stand");
  assert.ok(shop.includes('id="calendar-gift-email"'), "the gift field stands");
  const checkout = readFileSync(new URL("../docs/assets/js/shop-checkout.js", import.meta.url), "utf8");
  assert.match(checkout, /calendar-gift-email/);
  assert.match(checkout, /calendar-gift-placed/);
});

test("numbered runs: the count is only ever what the record says", () => {
  assert.ok(shop.includes('id="numbered-runs"'));
  assert.match(shop, /No run stands at the forge today/);
  const runs = JSON.parse(readFileSync(new URL("../docs/assets/data/copper-runs.json", import.meta.url), "utf8"));
  assert.deepEqual(runs.runs, [], "no run is recorded today — the honest empty state");
  const runsJs = readFileSync(new URL("../docs/assets/js/shop-runs.js", import.meta.url), "utf8");
  assert.match(runsJs, /copper-runs\.json/);
  assert.ok(!/remaining\s*-/.test(runsJs), "no client-side decrement theatre");
});

test("your shelf reflects the keeper's carried goods, read-only", () => {
  assert.ok(shop.includes('id="your-shelf"'));
  assert.ok(shop.includes("shop-your-shelf.js"), "the shelf script is loaded");
  const yours = readFileSync(new URL("../docs/assets/js/shop-your-shelf.js", import.meta.url), "utf8");
  assert.match(yours, /sof\.spark\.goods\.v1/);
  assert.ok(!/localStorage\.setItem/.test(yours), "your shelf reads; it never writes");
});

test("the Sunday Letter signup stands with its function", () => {
  assert.ok(shop.includes('id="sunday-letter"'));
  assert.match(shop, /One true line a week/);
  assert.ok(shop.includes('id="sunday-letter-form"'));
  assert.ok(shop.includes("shop-sunday-letter.js"), "the signup script is loaded");
  const fn = readFileSync(new URL("../netlify/functions/sunday-letter.mjs", import.meta.url), "utf8");
  assert.match(fn, /subscribeSundayLetter/);
});

test("the calendar shows a preview row — plain links, no pop-ups", () => {
  for (const name of ["cover.png", "moon-spread-a.png", "moon-spread-b.png", "year-at-a-glance.png"]) {
    const path = `assets/img/shop/calendar-preview/${name}`;
    assert.ok(shop.includes(`href="${path}"`), `preview links full size: ${name}`);
    assert.ok(shop.includes(`src="${path}"`), `preview thumbnail stands: ${name}`);
  }
});

test("long descriptions expand in place; prices and buy buttons never hide", () => {
  for (const label of [
    "More about this calendar",
    "More about this band — the full spec",
    "More about what this shelf deliberately does not hold",
    "More about how the clothing is made and shipped",
  ]) {
    assert.ok(shop.includes(`<summary>${label}</summary>`), `expansion stands: ${label}`);
  }
  const blocks = shop.match(/<details[\s\S]*?<\/details>/g) || [];
  assert.ok(blocks.length >= 4, "the expansions stand across the shelves");
  for (const block of blocks) {
    assert.ok(!/data-shop-item/.test(block), "no buy button inside an expansion");
    assert.ok(!/\$\d/.test(block), "no price inside an expansion");
  }
});

test("no sales theatre anywhere on the page", () => {
  const theatre = ["act now", "hurry", "only a few left", "limited time", "sale ends", "flash sale", "% off", "buy now or never", "don't miss out"];
  const lower = shop.toLowerCase();
  for (const phrase of theatre) {
    assert.ok(!lower.includes(phrase), `no theatre: "${phrase}"`);
  }
});
