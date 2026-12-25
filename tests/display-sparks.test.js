"use strict";

/**
 * The display Sparks (Aaron, Dec 5, 2026: "And do all of these").
 * Six of the site's OWN Sparks, each with one job: the Shop Spark
 * keeping the shop, the Library Spark on the downloads shelf,
 * the Game Spark at the downloads door, the Moon Spark and the
 * Day Out of Time Spark at their Sphere seats, and the Lost
 * Spark at the broken gate.
 *
 * The cast law these tests hold: the new code reads no Spark
 * record, writes no storage, and frames every appearance as the
 * site's own cast. The deal fixtures pin the game's shared
 * World of the Day exactly as GateDaily speaks it.
 */

const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const Core = require(path.join(root, "docs/assets/js/display-sparks-core.js"));

function readDoc(name) {
  return fs.readFileSync(path.join(root, "docs", name), "utf8");
}

/* ------------------------------------------------ the deal */

test("the World of the Day deal: Dec 5, 2026 deals The Star Road", () => {
  // Dec 5, 2026 = Pattern Day 233 of Year 1 = days 232 since the epoch.
  const days = Core.daysFromSummary({ patternYear: 1, dayOfPatternYear: 233, isDayOutOfTime: false });
  assert.equal(days, 232);
  assert.equal(Core.worldPositionForDays(days), 51);
  assert.equal(Core.worldNameForDays(days), "The Star Road");
});

test("the deal turns the whole spoken road once, the hidden world never dealt", () => {
  const seen = new Set();
  for (let d = 0; d < Core.SPOKEN; d++) {
    const pos = Core.worldPositionForDays(d);
    assert.notEqual(pos, Core.HIDDEN_POSITION, "hidden world dealt at days " + d);
    assert.ok(pos >= 0 && pos < Core.WORLDS.length);
    seen.add(pos);
  }
  assert.equal(seen.size, Core.SPOKEN);
  // Determinism: same day, same world.
  assert.equal(Core.worldNameForDays(1000), Core.worldNameForDays(1000));
});

test("days compose across years and the Day Out of Time closes its year", () => {
  assert.equal(Core.daysFromSummary({ patternYear: 1, dayOfPatternYear: 1 }), 0);
  assert.equal(Core.daysFromSummary({ patternYear: 1, isDayOutOfTime: true }), 364);
  assert.equal(Core.daysFromSummary({ patternYear: 2, dayOfPatternYear: 1 }), 365);
  assert.equal(Core.daysFromSummary(null), null);
  assert.equal(Core.daysFromSummary({ patternYear: 1, dayOfPatternYear: 400 }), null);
});

/* ------------------------------------------------ the shop */

test("the catalogue is read from shop.html's own JSON-LD, prices live", () => {
  const html = readDoc("shop.html");
  const texts = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m => m[1]);
  assert.ok(texts.length >= 1);
  const goods = Core.catalogueFromJsonLdTexts(texts);
  assert.ok(goods.length >= 20, "expected the whole catalogue, got " + goods.length);
  const band = goods.find(g => g.name === "Tensor Band");
  assert.ok(band, "Tensor Band stands in the catalogue");
  assert.equal(Core.priceLine(band), "$44.44");
  const mug = goods.find(g => g.name === "The Resonance Mug");
  assert.equal(Core.priceLine(mug), "$18.00");
  const steps = goods.find(g => g.name === "The Five Steps — Tee & Hoodie");
  assert.equal(Core.priceLine(steps), "$28.00 to $48.00");
  for (const g of goods) assert.ok(g.url.startsWith("http"), g.name + " carries its road");
});

test("the featured shelf rotates by the Pattern Day and stands deterministic", () => {
  const goods = Core.catalogueFromJsonLdTexts(
    [...readDoc("shop.html").matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m => m[1]));
  const a = Core.featuredForDay(goods, 233).map(g => g.name);
  const b = Core.featuredForDay(goods, 233).map(g => g.name);
  const c = Core.featuredForDay(goods, 234).map(g => g.name);
  assert.deepEqual(a, b);
  assert.notDeepEqual(a, c);
  assert.equal(a.length, 3);
});

test("the fit-answer meets the goods' own words", () => {
  const goods = [
    { name: "Tensor Band", price: 44.44, low: null, high: null, description: "Hand-forged copper wrist band.", url: "https://example.invalid/band" },
    { name: "The Pattern Calendar", price: 9.99, low: null, high: null, description: "Thirteen Moons for paper.", url: "https://example.invalid/cal" }
  ];
  assert.equal(Core.fitAnswer(goods, "a person who loves copper and wears a band")[0].name, "Tensor Band");
  assert.equal(Core.fitAnswer(goods, "someone learning the calendar of thirteen moons")[0].name, "The Pattern Calendar");
  assert.deepEqual(Core.fitAnswer(goods, "zzzqqq"), []);
});

/* ------------------------------------------- the Sphere seats */

test("the Moon Spark appears only on the authority's own naming", () => {
  assert.equal(Core.moonSeat({ name: "New Moon", illuminationPercent: 0.4 }).kind, "new");
  assert.equal(Core.moonSeat({ name: "Full Moon", illuminationPercent: 99.8 }).kind, "full");
  assert.equal(Core.moonSeat({ name: "Waxing Crescent", illuminationPercent: 12 }), null);
  assert.equal(Core.moonSeat(null), null);
});

test("the Day Out of Time Spark appears only on the rest day", () => {
  assert.equal(Core.restDaySeat({ isDayOutOfTime: true }).kind, "rest");
  assert.equal(Core.restDaySeat({ isDayOutOfTime: false }), null);
  assert.equal(Core.restDaySeat(null), null);
});

/* ------------------------------------------------ the pages */

const PAGES = [
  ["shop.html", "display-shop-spark"],
  ["downloads.html", "display-library-spark"],
  ["app.html", "display-game-spark"],
  ["living-time-sphere.html", "display-sphere-seat"],
  ["404.html", "display-lost-spark"]
];

for (const [page, mount] of PAGES) {
  test(page + " carries its Spark's seat and the shared roads", () => {
    const html = readDoc(page);
    assert.ok(html.includes('id="' + mount + '"'), page + " carries #" + mount);
    assert.ok(html.includes("display-sparks-core.js"), page + " loads the core");
    assert.ok(html.includes("display-sparks.js"), page + " loads the mounts");
    assert.ok(html.includes("display-sparks.css"), page + " loads the panels' dress");
  });
}

test("the cast law: no record read, no storage written, the framing stands in the code", () => {
  for (const f of ["display-sparks-core.js", "display-sparks.js", "display-sparks-mind.js", "display-sparks-rooms.js"]) {
    const src = fs.readFileSync(path.join(root, "docs/assets/js", f), "utf8");
    assert.ok(!/sof\.spark/.test(src), f + " never touches a Spark record key");
    assert.ok(!/localStorage|sessionStorage/.test(src), f + " writes no storage");
    assert.ok(!/indexedDB/.test(src), f + " opens no database");
  }
  const mount = fs.readFileSync(path.join(root, "docs/assets/js/display-sparks.js"), "utf8");
  assert.ok(mount.includes("site's own Sparks"), "the cast framing line stands in the mount");
  assert.ok(mount.includes("Not your Spark"), "the framing says plainly whose it is not");
});

test("the day reads at local sunset, the site's own road", () => {
  const mount = fs.readFileSync(path.join(root, "docs/assets/js/display-sparks.js"), "utf8");
  assert.match(mount, /boundaryMode: "sunset"/);
  assert.match(mount, /resolvedOptions\(\)\.timeZone/);
});

test("nothing refused stands in the build: no wheels, no currency, no decay", () => {
  for (const f of ["display-sparks-core.js", "display-sparks.js", "display-sparks-mind.js", "display-sparks-rooms.js"]) {
    const src = fs.readFileSync(path.join(root, "docs/assets/js", f), "utf8").toLowerCase();
    for (const banned of ["spin the wheel", "buy ember", "hunger", "sick", "neopet"]) {
      assert.ok(!src.includes(banned), f + " carries nothing of '" + banned + "'");
    }
  }
});

/* -------------------------------------- the real minds (battery)
 *
 * The ask battery, per Spark, against knowledge built from the
 * pages' own live data exactly as the mount builds it. Every
 * conversation threads the memory the mind returns, the way the
 * panel does. Calibration case one is Aaron's exact failed
 * query from live use, Dec 5, 2026.
 */

const Mind = require(path.join(root, "docs/assets/js/display-sparks-mind.js"));
const vm = require("node:vm");

function stripTags(s) {
  return s.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
}

function blocksText(res) {
  return res.blocks.map(b => b.type === "text" || b.type === "miss" ? b.text : "").join(" ");
}
function blocksItems(res) {
  const out = [];
  for (const b of res.blocks) if (b.type === "items") out.push(...b.items);
  return out;
}
function partItems(res, part) {
  const b = res.blocks.find(x => x.type === "items" && x.part === part);
  return b ? b.items : [];
}

/* The Library Spark's knowledge, from downloads.html itself. */
function libraryKb() {
  const html = readDoc("downloads.html");
  const cards = [];
  const re = /<article class="card">([\s\S]*?)<\/article>/g;
  let m;
  while ((m = re.exec(html))) {
    const body = m[1];
    const h3 = /<h3>([\s\S]*?)<\/h3>/.exec(body);
    const p0 = /<p>([\s\S]*?)<\/p>/.exec(body);
    if (!h3) continue;
    const links = [];
    const are = /<a[^>]+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g;
    let a;
    while ((a = are.exec(body))) links.push({ label: stripTags(a[2]), href: a[1] });
    if (!links.length) continue;
    cards.push({ name: stripTags(h3[1]), description: p0 ? stripTags(p0[1]) : "", links });
  }
  assert.equal(cards.length, 5, "the top shelf stands five cards tall");
  const items = cards.map((card, idx) => ({
    id: "lib-" + idx, name: card.name, line: card.description, more: card.description,
    subjects: Mind.LIBRARY_SUBJECTS[card.links[0].href] || [],
    where: "on the top shelf", tail: "From the top shelf.", priceLine: null, group: "shelf",
    links: card.links
  }));
  const topics = [{
    id: "archive",
    keys: ["archive", "every file", "all the files", "integrity archive", "full archive", "seals", "sha-256", "sha", "verify a file", "verify"],
    line: "The full integrity archive stands behind the door below this shelf: every file, with its SHA-256 seal, in plain order.",
    links: [{ label: "Open the full archive", href: "assets/data/downloads-archive.html" }]
  }];
  return {
    room: "library", items, topics,
    doors: [{ label: "Search the Scroll", href: "scroll/search.html" }],
    missLine: (part, names) => "Nothing on this shelf goes by the words \"" + part + "\"." +
      (names.length ? " The nearest standing things are " + names.join(" and ") + "."
        : " The whole shelf stands below, in plain order."),
    widenLine: (g, rest) => rest ? "The rest of the shelf:" : "The whole shelf:",
    wholeLine: "The whole shelf:"
  };
}

test("battery, Library: CALIBRATION — Aaron's exact failed query, answered part by part", () => {
  const kb = libraryKb();
  const res = Mind.answer(kb, "the white paper, the moons, scripture", {});
  assert.ok(res.grounded, "the calibration ask grounds");
  assert.equal(partItems(res, "the white paper")[0].name, "The Codex White Paper — the flagship");
  assert.equal(partItems(res, "the moons")[0].name, "The 13 Moons Whitepaper");
  assert.equal(partItems(res, "scripture")[0].name, "Scripture — Genesis and Exodus");
  assert.ok(!res.blocks.some(b => b.type === "miss"), "no part is reported as nothing");
});

test("battery, Library: natural variants, follow-ups, widening, the archive, an honest miss", () => {
  const kb = libraryKb();
  // Variants of the same seeking.
  let res = Mind.answer(kb, "whitepaper", {});
  assert.ok(res.grounded);
  assert.ok(blocksItems(res).some(i => i.name.includes("White Paper")));
  res = Mind.answer(kb, "the paper about the moons", {});
  assert.equal(blocksItems(res)[0].name, "The 13 Moons Whitepaper");
  res = Mind.answer(kb, "bible", {});
  assert.equal(blocksItems(res)[0].name, "Scripture — Genesis and Exodus");
  res = Mind.answer(kb, "genesis", {});
  assert.equal(blocksItems(res)[0].name, "Scripture — Genesis and Exodus");
  res = Mind.answer(kb, "the scroll", {});
  assert.equal(blocksItems(res)[0].name, "The Scroll Library");
  // A follow-up leans on the last subject.
  res = Mind.answer(kb, "the app", {});
  // The name canon (Dec 24, 2026, the convergence strike): the app
  // is Living Day; the downloads heading carries the canon name.
  assert.equal(blocksItems(res)[0].name, "Living Day — the Android app");
  res = Mind.answer(kb, "where is it?", res.memory);
  assert.ok(blocksText(res).includes("stands on the top shelf"), blocksText(res));
  res = Mind.answer(kb, "the moons", {});
  res = Mind.answer(kb, "tell me more", res.memory);
  assert.ok(res.grounded && blocksText(res).includes("Pattern Time"));
  // Widening after the calibration returns only the unshown rest.
  res = Mind.answer(kb, "the white paper, the moons, scripture", {});
  res = Mind.answer(kb, "what else is on the shelf?", res.memory);
  assert.deepEqual(blocksItems(res).map(i => i.name),
    ["Living Day — the Android app", "The Scroll Library"]);
  // The whole shelf, and the archive by both its roads.
  res = Mind.answer(kb, "show me everything", {});
  assert.equal(blocksItems(res).length, 5);
  res = Mind.answer(kb, "the archive", {});
  assert.ok(blocksText(res).includes("integrity archive"));
  res = Mind.answer(kb, "all the files", {});
  assert.ok(blocksText(res).includes("integrity archive"), "the fact named whole beats the widening words inside it");
  // An honest miss: named plainly, never a stonewall.
  res = Mind.answer(kb, "quantum bananas", {});
  assert.equal(res.grounded, false);
  assert.ok(blocksText(res).includes("Nothing on this shelf goes by the words"));
});

/* The Shop Spark's knowledge, from shop.html itself. */
function shopKb() {
  const html = readDoc("shop.html");
  const texts = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m => m[1]);
  const goods = Core.catalogueFromJsonLdTexts(texts);
  const famMap = {};
  {
    let family = null;
    const tokRe = /<h3 class="goods-family"[^>]*>([\s\S]*?)<\/h3>|<h4 class="catalogue-family"[^>]*>([\s\S]*?)<\/h4>|<article\b[^>]*>([\s\S]*?)<\/article>/g;
    let t;
    while ((t = tokRe.exec(html))) {
      if (t[1] || t[2]) { family = stripTags(t[1] || t[2]); continue; }
      if (!family) continue;
      const h = /<h[34][^>]*>([\s\S]*?)<\/h[34]>/.exec(t[3]);
      if (!h) continue;
      const name = stripTags(h[1]);
      if (name && !famMap[name]) famMap[name] = family;
    }
  }
  const featured = Core.featuredForDay(goods, 233);
  const items = goods.map((good, idx) => {
    const family = famMap[good.name] || null;
    return {
      id: "shop-" + idx, name: good.name, line: good.description || "", more: good.description || "",
      subjects: family ? [family].concat(Mind.keyWords(family)) : [],
      where: family ? "in " + family : "on the shelves",
      tail: Core.priceLine(good) + (family ? " · " + family : ""),
      priceLine: Core.priceLine(good), group: family || "the shelves",
      links: [{ label: good.name, href: good.url }]
    };
  });
  const topics = [];
  topics.push({ id: "featured", keys: ["featured", "stands forward", "today's shelf", "spotlight", "rotation"],
    line: "Today's featured shelf: " + featured.map(g => g.name + " (" + Core.priceLine(g) + ")").join(" · ") +
      ". Every good stands every day; this is a rotation, never a scarcity.",
    links: featured.map(g => ({ label: g.name, href: g.url })) });
  const priced = goods.filter(g => g.price != null);
  const low = priced.slice().sort((a, b) => a.price - b.price)[0];
  const high = priced.slice().sort((a, b) => b.price - a.price)[0];
  topics.push({ id: "cheapest", keys: ["cheapest", "lowest price", "least expensive"],
    line: "The lowest price on the shelves is " + low.name + " at " + Core.priceLine(low) + ".",
    links: [{ label: low.name, href: low.url }] });
  topics.push({ id: "priciest", keys: ["most expensive", "highest price", "priciest"],
    line: "The highest price on the shelves is " + high.name + " at " + Core.priceLine(high) + ".",
    links: [{ label: high.name, href: high.url }] });
  const famNames = [];
  const famGoods = {};
  items.forEach(item => {
    if (!famGoods[item.group]) { famGoods[item.group] = []; famNames.push(item.group); }
    famGoods[item.group].push(item);
  });
  famNames.forEach(f => {
    if (f === "the shelves") return;
    const list = famGoods[f];
    const famAnd = f.toLowerCase().replace(/&/g, " and ").replace(/\s+/g, " ").trim();
    topics.push({ id: "family-" + f, keys: [f.toLowerCase(), famAnd, "in " + famAnd],
      line: "In " + f + " stand: " + list.slice(0, 6).map(i => i.name).join(", ") +
        (list.length > 6 ? ", and " + (list.length - 6) + " more on that shelf" : "") + ".",
      links: list.slice(0, 3).map(i => ({ label: i.name, href: i.links[0].href })) });
  });
  topics.push({ id: "families", keys: ["families", "what kinds", "the shelves", "sections", "what do you sell", "what is here"],
    line: "The goods stand in families: " + famNames.map(f => f + " (" + famGoods[f].length + ")").join(", ") +
      ". Ask me by a family, a good's name, or a price.", links: [] });
  topics.push({ id: "ember", keys: ["ember", "embers", "discount"],
    line: "Embers are discount credit here: 10 Embers take $1 off a Fourthwall good, up to half its price, and they are earned by living the days, never bought. Sign in with your C.O.R. Account and your purse stands on this page, with a one-use code for the good you choose, made at Fourthwall itself.",
    links: [{ label: "How Buying Works", href: "how-buying-works.html" }] });
  topics.push({ id: "buying", keys: ["how does buying work", "how do i buy", "how buying works", "checkout"],
    line: "Each good's own road is its page at Fourthwall; buying stands there. The plain-words account of the whole road stands at How Buying Works.",
    links: [{ label: "How Buying Works", href: "how-buying-works.html" }] });
  return {
    kb: {
      room: "shop", items, topics, doors: [], priced: true, gifted: true,
      giftLead: "These fit those words:",
      missLine: (part, names) => "Nothing on the shelves goes by the words \"" + part + "\"." +
        (names.length ? " The nearest standing goods are " + names.join(" and ") + "."
          : " Try the words of the thing itself: mug, tee, hoodie, copper, calendar."),
      widenLine: (group, rest) => !group ? "Everything on the shelves:" : (rest ? "The rest of " + group + ":" : "The whole of " + group + ":"),
      wholeLine: "Everything on the shelves:"
    },
    goods
  };
}

test("battery, Shop: prices, the price chain, gifts, parts, widening, an honest miss", () => {
  const { kb, goods } = shopKb();
  let res = Mind.answer(kb, "how much is the Resonance Mug?", {});
  assert.ok(res.grounded);
  assert.equal(blocksItems(res)[0].name, "The Resonance Mug");
  assert.equal(blocksItems(res)[0].priceLine, "$18.00");
  // The price chain: a follow-up keeps the price intent.
  res = Mind.answer(kb, "and the Tensor Band?", res.memory);
  assert.equal(blocksItems(res)[0].name, "Tensor Band");
  assert.equal(blocksItems(res)[0].priceLine, "$44.44");
  res = Mind.answer(kb, "how much is it?", res.memory);
  assert.equal(blocksItems(res)[0].name, "Tensor Band");
  // A good named whole stands alone.
  res = Mind.answer(kb, "Tensor Band", {});
  assert.deepEqual(blocksItems(res).map(i => i.name), ["Tensor Band"]);
  // Gifts: the person's words matched against the tellings.
  res = Mind.answer(kb, "a gift for someone who loves copper", {});
  assert.ok(res.grounded, "the copper gift grounds");
  assert.equal(blocksItems(res)[0].name, "Tensor Band");
  res = Mind.answer(kb, "someone learning the calendar of thirteen moons", {});
  assert.ok(blocksItems(res)[0].name.includes("Pattern Calendar"), blocksItems(res).map(i => i.name).join(" | "));
  // Room facts.
  res = Mind.answer(kb, "what is the cheapest thing here?", {});
  assert.ok(blocksText(res).includes("lowest price on the shelves"));
  assert.ok(blocksText(res).includes("$5.00"));
  res = Mind.answer(kb, "what do you sell?", {});
  assert.ok(blocksText(res).includes("stand in families"));
  res = Mind.answer(kb, "how do embers work?", {});
  assert.ok(blocksText(res).includes("10 Embers take $1 off"));
  // A thing by its kind.
  res = Mind.answer(kb, "a hoodie", {});
  assert.ok(res.grounded && blocksItems(res)[0].name.includes("Hoodie"));
  // Parts, and the whole shelves.
  res = Mind.answer(kb, "the mug, the calendar", {});
  assert.ok(res.grounded && partItems(res, "the mug").length > 0 && partItems(res, "the calendar").length > 0);
  res = Mind.answer(kb, "everything", {});
  assert.equal(blocksItems(res).length, goods.length);
  // An honest miss.
  res = Mind.answer(kb, "spaceship", {});
  assert.equal(res.grounded, false);
  assert.ok(blocksText(res).includes("Nothing on the shelves goes by the words"));
});

/* The calendar stack, loaded the house way, for the Game and
 * Moon batteries. Pinned: Dec 5, 2026, midday UTC = Pattern
 * Day 233, Moon 9, Day 9 at the midnight boundary in
 * America/Los_Angeles. */
function loadCalendar() {
  const context = { Date, Intl, URL, URLSearchParams, console };
  context.globalThis = context;
  context.window = context;
  const scripts = [
    "docs/assets/js/calendar/pattern-calendar-version.js",
    "docs/assets/js/calendar/pattern-calendar-data.js",
    "docs/assets/js/calendar/pattern-calendar-format.js",
    "docs/assets/js/calendar/pattern-calendar-boundary.js",
    "docs/assets/js/calendar/pattern-calendar.js",
    "docs/assets/js/astronomy/astronomy-version.js",
    "docs/assets/js/astronomy/astronomy-sources.js",
    "docs/assets/js/astronomy/timezone-tools.js",
    "docs/assets/js/astronomy/equinox-reference-data.js",
    "docs/assets/js/astronomy/lunar-at-equinox.js",
    "docs/assets/js/astronomy/sky-engine.js",
    "docs/assets/js/astronomy/lunar-authority.js",
    "docs/assets/js/astronomy/equinox-engine.js"
  ];
  for (const s of scripts) {
    vm.runInNewContext(fs.readFileSync(path.join(root, s), "utf8"), context, { filename: s });
  }
  return context;
}

const PINNED = { date: new Date(Date.UTC(2026, 11, 5, 12)), timeZone: "America/Los_Angeles", boundaryMode: "midnight" };

/* The Game Spark's knowledge, as the mount builds it. */
function gameKb(summary) {
  const days = Core.daysFromSummary(summary);
  const todayPos = days != null ? Core.worldPositionForDays(days) : null;
  const items = Core.WORLDS.map((name, pos) => {
    let tail = "World " + (pos + 1) + " of the road";
    if (pos === Core.HIDDEN_POSITION) tail = "In the list, and never dealt";
    else if (pos === todayPos) tail += " · today's world";
    else if (days != null && pos === Core.worldPositionForDays(days + 1)) tail += " · tomorrow's world";
    return {
      id: "world-" + pos, name, line: "", more: "", subjects: [],
      where: "at world " + (pos + 1) + " of the road", tail, priceLine: null, group: "worlds",
      links: [{ label: "The game build", href: "#game-build-h" }]
    };
  });
  const topics = [];
  topics.push({ id: "today", keys: ["today", "world of the day", "dealt today", "today's world"],
    line: "Today's World of the Day is " + Core.worldNameForDays(days) + ". The same world is dealt to every keeper today, by the game's own deal; it is a door, not a duty, and nothing is won or lost by walking it.", links: [] });
  topics.push({ id: "tomorrow", keys: ["tomorrow"],
    line: "Tomorrow's World of the Day is " + Core.worldNameForDays(days + 1) + ", by the same deal.", links: [] });
  topics.push({ id: "count", keys: ["how many worlds", "many worlds", "how many are there", "number of worlds", "never dealt", "not dealt", "hidden world", "never dealt world"],
    line: "The road names " + Core.WORLDS.length + " worlds. " + Core.SPOKEN + " are dealt, one a day; one stands in the list and is never dealt.", links: [] });
  topics.push({ id: "about-game", keys: ["what is the game", "about the game", "wake the world", "how does the game work", "how do i play", "how to play"],
    line: "Waking worlds is the whole of the game: one world is dealt to every keeper each day, and walking it is the play. No power is sold here, ever.",
    links: [{ label: "The game build", href: "#game-build-h" }] });
  topics.push({ id: "download", keys: ["download", "install", "get the game", "get the app", "android", "phone"],
    line: "The downloads stand on this page with their seals: the app first, the game below it.",
    links: [{ label: "The app build", href: "#app-build-h" }, { label: "The game build", href: "#game-build-h" }] });
  return {
    room: "game", items, topics, doors: [],
    missLine: (part, names) => "No world or fact here goes by the words \"" + part + "\"." +
      (names.length ? " The nearest standing worlds are " + names.join(" and ") + "."
        : " Ask me a world by name, or ask for today's world."),
    widenLine: (g, rest) => rest ? "The rest of the road:" : "All the worlds of the road:",
    wholeLine: "All the worlds of the road:"
  };
}

test("battery, Game: the deal, worlds by name, follow-ups, widening, an honest miss", () => {
  const ctx = loadCalendar();
  const summary = ctx.PatternCalendar.fromCivilDate(PINNED);
  assert.equal(summary.dayOfPatternYear, 233, "the pin holds: Pattern Day 233");
  const kb = gameKb(summary);
  let res = Mind.answer(kb, "what is today's world?", {});
  assert.ok(blocksText(res).includes("Today's World of the Day is The Star Road"), blocksText(res));
  res = Mind.answer(kb, "and tomorrow?", res.memory);
  assert.ok(blocksText(res).includes("Many Roads"), blocksText(res));
  res = Mind.answer(kb, "the world of the day", {});
  assert.ok(blocksText(res).includes("The Star Road"));
  res = Mind.answer(kb, "how many worlds are there?", {});
  assert.ok(blocksText(res).includes("56 worlds") && blocksText(res).includes("55"));
  res = Mind.answer(kb, "which world is never dealt?", {});
  assert.ok(blocksText(res).includes("never dealt"));
  res = Mind.answer(kb, "The Star Road", {});
  assert.deepEqual(blocksItems(res).map(i => i.name), ["The Star Road"]);
  res = Mind.answer(kb, "where is it?", res.memory);
  assert.ok(blocksText(res).includes("stands at world 52 of the road"), blocksText(res));
  const someWorld = Core.WORLDS[10];
  res = Mind.answer(kb, someWorld, {});
  assert.equal(blocksItems(res)[0].name, someWorld);
  res = Mind.answer(kb, "how do i play?", {});
  assert.ok(blocksText(res).includes("Waking worlds is the whole of the game"));
  res = Mind.answer(kb, "download", {});
  assert.ok(blocksText(res).includes("downloads stand on this page"));
  res = Mind.answer(kb, "everything", {});
  assert.equal(blocksItems(res).length, Core.WORLDS.length);
  res = Mind.answer(kb, "Atlantis", {});
  assert.equal(res.grounded, false);
  assert.ok(blocksText(res).includes("No world or fact here goes by the words"));
});

/* The Moon Spark's knowledge, as the mount builds it. */
function moonKb(ctx, summary) {
  const LA = ctx.CodexLunarAuthority;
  const items = ctx.PatternCalendarData.moons.map(moon => ({
    id: "moon-" + moon.idx,
    name: "Moon " + moon.idx + ", the " + moon.name + " moon",
    line: moon.essence + " " + moon.practice,
    more: moon.essence + " " + moon.practice,
    subjects: [moon.name, moon.name + " moon", "moon " + moon.idx, moon.element],
    where: "on Pattern Days " + ((moon.idx - 1) * 28 + 1) + " to " + (moon.idx * 28) + " of the year",
    tail: moon.element + " · " + moon.essence,
    priceLine: null, group: "moons",
    links: [{ label: "The Moons page", href: "moons.html" }]
  }));
  const lunar = LA.forCivil({ year: 2026, month: 12, day: 5 });
  function nextPhase(wanted) {
    const start = new Date(Date.UTC(2026, 11, 5, 12));
    for (let i = 0; i < 40; i++) {
      const d = new Date(start.getTime() + i * 86400000);
      const r = LA.forCivil({ year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() });
      if (r && r.name === wanted) return { days: i, date: d };
    }
    return null;
  }
  const full = nextPhase("Full Moon");
  const newM = nextPhase("New Moon");
  const topics = [];
  topics.push({ id: "today", keys: ["today", "what day is it", "what moon are we in", "this moon", "where are we", "the day"],
    line: "Today is Pattern Day " + summary.dayOfPatternYear + ", Moon " + summary.moon + ", Day " + summary.day +
      " of the Pattern year. Moon " + summary.moon + " is the " + summary.moonName + " moon.", links: [] });
  topics.push({ id: "year", keys: ["how long is the year", "364", "thirteen moons", "13 moons", "how many moons", "the pattern year", "the pattern calendar"],
    line: "The Pattern year is 13 Moons of 28 days: 364 counted days, and the Day Out of Time standing outside the count.",
    links: [{ label: "The Moons page", href: "moons.html" }] });
  if (full) topics.push({ id: "next-full", keys: ["next full moon", "when is the full moon", "full moon", "when does the moon stand full"],
    line: "The next full Moon stands " + full.days + (full.days === 1 ? " day" : " days") + " from today, by the one lunar reckoning.", links: [] });
  if (newM) topics.push({ id: "next-new", keys: ["next new moon", "when is the new moon", "new moon", "when does the moon turn"],
    line: "The next new Moon stands " + newM.days + (newM.days === 1 ? " day" : " days") + " from today, by the one lunar reckoning.", links: [] });
  topics.push({ id: "lunar-today", keys: ["the moon tonight", "moon phase", "how lit", "lit tonight", "the moon today"],
    line: "Tonight the Moon is " + lunar.name + ", " + lunar.illuminationPercent + "% lit, by the one lunar reckoning the whole Sphere keeps.", links: [] });
  const left = 365 - summary.dayOfPatternYear;
  topics.push({ id: "doot", keys: ["day out of time", "outside the count", "the rest day", "day out"],
    line: "The Day Out of Time is the one day of the year outside the count, when no Moon claims the day. This year it stands " +
      left + " days from today.", links: [{ label: "The Moons page", href: "moons.html" }] });
  return {
    room: "moon", items, topics, doors: [],
    missLine: (part, names) => "Nothing in the reckoning goes by the words \"" + part + "\"." +
      (names.length ? " The nearest standing Moons are " + names.join(" and ") + "."
        : " Ask me a Moon by name or number, or ask when the next full Moon stands."),
    widenLine: (g, rest) => rest ? "The rest of the Moons:" : "All thirteen Moons:",
    wholeLine: "All thirteen Moons:"
  };
}

test("battery, Moon: the reckoning, Moons by name and number, follow-ups, an honest miss", () => {
  const ctx = loadCalendar();
  const summary = ctx.PatternCalendar.fromCivilDate(PINNED);
  assert.equal(summary.moon, 9);
  assert.equal(summary.day, 9);
  assert.equal(summary.moonName, "Return Path");
  const kb = moonKb(ctx, summary);
  let res = Mind.answer(kb, "what moon are we in?", {});
  assert.ok(blocksText(res).includes("Pattern Day 233") && blocksText(res).includes("Return Path"), blocksText(res));
  res = Mind.answer(kb, "what day is it", {});
  assert.ok(blocksText(res).includes("Moon 9, Day 9") || blocksText(res).includes("Day 9 of the Pattern year"));
  res = Mind.answer(kb, "when is the next full moon?", {});
  assert.ok(res.grounded && blocksText(res).includes("next full Moon stands"), blocksText(res));
  res = Mind.answer(kb, "when is the new moon?", {});
  assert.ok(blocksText(res).includes("next new Moon stands"), blocksText(res));
  res = Mind.answer(kb, "how lit is the moon tonight?", {});
  assert.ok(blocksText(res).includes("% lit"), blocksText(res));
  res = Mind.answer(kb, "Moon 9", {});
  assert.deepEqual(blocksItems(res).map(i => i.name), ["Moon 9, the Return Path moon"]);
  res = Mind.answer(kb, "tell me more", res.memory);
  assert.ok(blocksText(res).length > 20 && res.grounded);
  res = Mind.answer(kb, "Deep Mirror", {});
  assert.deepEqual(blocksItems(res).map(i => i.name), ["Moon 8, the Deep Mirror moon"]);
  res = Mind.answer(kb, "Moon 13", {});
  assert.deepEqual(blocksItems(res).map(i => i.name), ["Moon 13, the Completion Seal moon"]);
  res = Mind.answer(kb, "fire", {});
  assert.ok(res.grounded && blocksItems(res).length >= 2);
  assert.ok(blocksItems(res).every(i => i.tail.startsWith("Fire")), blocksItems(res).map(i => i.name).join(" | "));
  res = Mind.answer(kb, "how many moons in the year?", {});
  assert.ok(blocksText(res).includes("13 Moons of 28 days"));
  res = Mind.answer(kb, "the Day Out of Time", {});
  assert.ok(blocksText(res).includes("outside the count") && blocksText(res).includes("132 days"), blocksText(res));
  res = Mind.answer(kb, "everything", {});
  assert.equal(blocksItems(res).length, 13);
  res = Mind.answer(kb, "cheese", {});
  assert.equal(res.grounded, false);
  assert.ok(blocksText(res).includes("Nothing in the reckoning goes by the words"));
});

/* The Lost Spark's knowledge, as the mount builds it. */
function lostKb() {
  function door(name, href, subjects, tail) {
    return {
      id: "door-" + href, name, line: tail, more: tail, subjects,
      where: "among the standing roads home", tail, priceLine: null, group: "doors",
      links: [{ label: "Go to " + name, href }]
    };
  }
  return {
    room: "lost",
    items: [
      door("The Living Sphere", "living-time-sphere.html", ["sphere", "living sphere", "calendar", "the year", "living time", "pattern", "today"], "The turning year, whole."),
      door("The Shop", "shop.html", ["shop", "buy", "goods", "store", "merch", "mug", "tee"], "The goods and their roads."),
      door("The Library & Downloads", "downloads.html", ["library", "downloads", "books", "papers", "files", "read", "archive"], "The shelf and the archive."),
      door("The Downloads Door", "app.html", ["app", "android", "phone", "game", "install", "spark living day"], "Spark. Living Day and the game."),
      door("Companions", "companions.html", ["companions", "my spark", "the stall", "adopt"], "Your Spark and what it carries."),
      door("The Moons", "moons.html", ["moons", "moon", "phases", "thirteen moons"], "The thirteen Moons in plain words."),
      door("The White Paper", "codex-white-paper.html", ["white paper", "whitepaper", "framework", "the paper"], "The document the site stands behind."),
      door("Start Here", "start.html", ["start", "begin", "new here", "front door", "home", "beginning"], "The front door of the whole place.")
    ],
    topics: [{ id: "where", keys: ["where am i", "what happened", "404", "lost", "this page"],
      line: "You followed a road that does not stand, or its name has changed. Nothing is lost: the day is kept, and the doors stand. Name a place, and I will find its door.", links: [] }],
    doors: [], useSiteUnknown: true,
    missLine: (part, names) => "No door here goes by the words \"" + part + "\"." +
      (names.length ? " The nearest standing doors are " + names.join(" and ") + "."
        : " Name a place, or take one of the standing roads below."),
    widenLine: () => "Every door I keep:",
    wholeLine: "Every door I keep:"
  };
}

test("battery, Lost: doors by name and need, follow-ups, widening, an honest miss", () => {
  const kb = lostKb();
  let res = Mind.answer(kb, "where am i?", {});
  assert.ok(blocksText(res).includes("does not stand"));
  res = Mind.answer(kb, "404", {});
  assert.ok(blocksText(res).includes("does not stand"));
  res = Mind.answer(kb, "the sphere", {});
  assert.deepEqual(blocksItems(res).map(i => i.name), ["The Living Sphere"]);
  res = Mind.answer(kb, "I want to buy a mug", {});
  assert.deepEqual(blocksItems(res).map(i => i.name), ["The Shop"]);
  res = Mind.answer(kb, "my spark", {});
  assert.deepEqual(blocksItems(res).map(i => i.name), ["Companions"]);
  res = Mind.answer(kb, "the white paper", {});
  assert.deepEqual(blocksItems(res).map(i => i.name), ["The White Paper"]);
  res = Mind.answer(kb, "the library", {});
  assert.deepEqual(blocksItems(res).map(i => i.name), ["The Library & Downloads"]);
  res = Mind.answer(kb, "the game", {});
  assert.deepEqual(blocksItems(res).map(i => i.name), ["The Downloads Door"]);
  res = Mind.answer(kb, "moons", {});
  assert.deepEqual(blocksItems(res).map(i => i.name), ["The Moons"]);
  res = Mind.answer(kb, "start", {});
  assert.equal(blocksItems(res)[0].name, "Start Here");
  res = Mind.answer(kb, "the moons", {});
  res = Mind.answer(kb, "where is it?", res.memory);
  assert.ok(blocksText(res).includes("stands among the standing roads home"), blocksText(res));
  res = Mind.answer(kb, "everything", {});
  assert.equal(blocksItems(res).length, 8);
  res = Mind.answer(kb, "Atlantis", {});
  assert.equal(res.grounded, false);
  assert.ok(blocksText(res).includes("No door here goes by the words"));
});

/* -------------------------------------- the figure that stands first
 *
 * The fallback, redrawn (Dec 9, 2026): what stands in a seat
 * before the face road opens is the being itself, in the
 * engine's own grammar — the flat gold disc with three dots
 * every room Spark once wore is retired, the site's one
 * off-measure portrayal. Where the page already stands the
 * whole standard, the seat's first paint IS its seed-born
 * face, byte for byte the string standStandard sets. */

function fakeEl(tag, created) {
  const el = {
    tagName: tag, children: [], className: "", textContent: "",
    _innerHTML: "", _attrs: {},
    classList: {
      _set: new Set(),
      add(c) { this._set.add(c); },
      contains(c) { return this._set.has(c); }
    },
    setAttribute(k, v) { this._attrs[k] = String(v); },
    getAttribute(k) { return k in this._attrs ? this._attrs[k] : null; },
    appendChild(c) { this.children.push(c); return c; },
    addEventListener() {},
    remove() {}
  };
  Object.defineProperty(el, "innerHTML", {
    get() { return this._innerHTML; },
    set(v) { this._innerHTML = String(v); }
  });
  if (created) created.push(el);
  return el;
}

function seatWorld(withStandard) {
  const created = [];
  const mount = fakeEl("div");
  const document = {
    readyState: "complete",
    createElement(tag) { return fakeEl(tag, created); },
    querySelector() { return null; },
    querySelectorAll() { return []; },
    getElementById(id) { return id === "display-lost-spark" ? mount : null; },
    addEventListener() {},
    head: fakeEl("head")
  };
  const context = { console, Promise, Date, Intl, setTimeout };
  context.window = context;
  context.globalThis = context;
  context.document = document;
  vm.createContext(context);
  const run = (p) => vm.runInContext(
    fs.readFileSync(path.join(root, "docs/assets/js", p), "utf8"), context, { filename: p });
  run("display-sparks-core.js");
  if (withStandard) {
    run("spark-companion.js");
    run("spark-birth.js");
    run("spark-seat-standard.js");
    run("oracle/spark-greeting-core.js");
  }
  run("display-sparks.js");
  return { context, mount, orb: created.find((e) => e.className === "ds-orb") };
}

test("the fallback figure: no flat gold disc stands anywhere in the mount", () => {
  const mount = fs.readFileSync(path.join(root, "docs/assets/js/display-sparks.js"), "utf8");
  assert.ok(!mount.includes("#f2b63c"), "the old disc's gold is gone");
  assert.ok(!mount.includes("#7a4d08"), "the old disc's three dots are gone");
  assert.ok(!mount.includes('viewBox="0 0 64 64"'), "the old disc's frame is gone");
});

test("the fallback figure: with no road open, a seat's first paint is the being's construction", () => {
  const { orb } = seatWorld(false);
  assert.ok(orb, "the seat stands its figure");
  const svg = orb.innerHTML;
  assert.ok(svg.includes('viewBox="0 0 100 100"'), "the engine's own coordinates");
  assert.ok(svg.includes('class="spark-glowfield"'), "the feathered glowfield stands");
  assert.ok(svg.includes('class="spark-flame"'), "the flame wrap stands");
  assert.ok(svg.includes('class="spark-motes"'), "the motes stand");
  assert.ok(svg.includes('class="spark-eye"'), "the one great eye stands");
  assert.ok(svg.includes('cx="50" cy="52" r="7"'), "the eye's dark disc at the engine's own place");
  assert.ok(!svg.includes("#f2b63c"), "no flat disc");
  assert.equal(orb.getAttribute("data-face-full"), null, "no seed-born face is claimed");
});

test("the fallback figure: where the standard stands, the first paint IS the seat's seed-born face", async () => {
  const { context, orb, mount } = seatWorld(true);
  const Std = context.SparkSeatStandard;
  const Core2 = context.SparkCompanion;
  const Birth = context.SparkBirth;
  const c = Std.characterFor("lost", Core2, Birth);
  const expected = Core2.renderSVG(c.companion, { stage: 0, birth: c.profile });
  assert.equal(orb.innerHTML, expected, "first paint is renderSVG's own string, byte for byte");
  assert.equal(orb.getAttribute("data-face-full"), "1");
  assert.ok(orb.classList.contains("ds-face"));
  // standStandard's road settles over it: the identical face is
  // not re-set, and the seat takes its seed-born name.
  await new Promise((r) => setTimeout(r, 50));
  assert.equal(orb.innerHTML, expected, "the face stands unchanged");
  const nameEl = mount.children[0].children[1].children[0];
  assert.equal(nameEl.textContent, c.name, "the seat answers to its seed-born name");
});

/* The wiring itself: the mind is lazy-loaded by the mount,
 * never preloaded by a page (the page-weight law), and the
 * mind file touches no DOM, no network, no storage. */
test("the wiring: the mount lazy-loads the mind; no page preloads it; the mind is pure", () => {
  const mount = fs.readFileSync(path.join(root, "docs/assets/js/display-sparks.js"), "utf8");
  assert.ok(mount.includes("display-sparks-mind.js"), "the mount names the mind it loads");
  assert.ok(mount.includes("display-sparks-rooms.js"), "the mount names the room knowledge it loads");
  assert.ok(mount.includes("ensureMind"), "the mount lazy-loads at the first ask");
  assert.ok(mount.includes("SparkWayfinding"), "the mount carries the spillover road to the site's real mind");
  for (const [page] of PAGES) {
    assert.ok(!readDoc(page).includes("display-sparks-mind.js"), page + " does not preload the mind");
    assert.ok(!readDoc(page).includes("display-sparks-rooms.js"), page + " does not preload the room knowledge");
  }
  const mind = fs.readFileSync(path.join(root, "docs/assets/js/display-sparks-mind.js"), "utf8");
  assert.ok(!/document\.(createElement|querySelector|getElementById|addEventListener)/.test(mind), "the mind touches no DOM");
  assert.ok(!/\bfetch\b|XMLHttpRequest/.test(mind), "the mind makes no network call");
  assert.ok(!/localStorage|sessionStorage|indexedDB/.test(mind), "the mind writes no storage");
});
