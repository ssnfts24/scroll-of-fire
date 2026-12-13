/* The Spark Stall catalogue — the data is the stock, so the data
   is what gets tested: every designed good present, every fence
   carried in the data itself, rarity honest, the till open. */
const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const data = JSON.parse(fs.readFileSync(path.join(root, "docs/assets/data/spark-goods.json"), "utf8"));
const items = data.items;
const byName = new Map(items.map((i) => [i.name, i]));

// The 35 goods of the designed shelves (Nov 23 catalogue + world
// goods, tabulated in the Nov 25 stall list) — none may go missing.
const DESIGNED_35 = [
  "The Wayfarer's Lantern", "The Seed Pouch", "The Scroll-Case", "The Traveller's Satchel",
  "The Astrolabe Charm", "The North Bead", "The Key of the Thirteenth Door", "The Kind Scarf",
  "The Moon-Phase Band", "The Cloak-Clasp of the Road", "The Ember Circlet",
  "The Ribbon of the Day Out of Time", "The Veil of Quiet Hours", "Petal Drift", "Ember Motes",
  "Ripple-Step", "Season Motes", "The Long Ribbon", "Chime Set — The Moon Tones",
  "Chime Set — Hearth & Copper", "The Arrival Bell", "The Keeper's Bench", "The Reading Stone",
  "The Resting Hammock", "The Clearing Lamp", "The Path Lanterns (set of three)", "The Hearth Ring",
  "Path Stones (set of seven)", "The Garden Gate", "The Stepping Bridge", "The Round Fountain",
  "The Rain Barrel & Dipper", "The Young Orchard Tree", "The Vine Pergola", "The Threshold Stone",
];

test("all 35 designed goods are on the shelf", () => {
  for (const name of DESIGNED_35) assert.ok(byName.has(name), "missing: " + name);
});

test("every task category is present and non-empty", () => {
  const cats = new Set(items.map((i) => i.category));
  for (const c of ["carried", "worn", "trails", "wraps", "expressions", "stickers", "themes", "home", "game", "sound"])
    assert.ok(cats.has(c), "empty category: " + c);
  assert.strictEqual(data.categories.length, 10);
});

test("every item is a real catalogue entry", () => {
  const ids = new Set();
  for (const it of items) {
    assert.ok(it.id && !ids.has(it.id), "id missing or duplicated: " + it.name);
    ids.add(it.id);
    assert.ok(it.sellingPoint && it.sellingPoint.length > 10, "selling point: " + it.name);
    assert.ok(it.onSpark && it.onSpark.length > 10, "on-Spark line: " + it.name);
    assert.ok(!("gates" in it), "no good may gate anything: " + it.name);
    const text = (it.name + " " + it.sellingPoint).toLowerCase();
    for (const banned of ["loot", "mystery box", "chance of", "random draw", "gacha"])
      assert.ok(!text.includes(banned), "blind-pack language in: " + it.name);
  }
});

test("band prices are the set bands; no good carries an Embers price", () => {
  const price = { Pocket: 2, Keeper: 7, Heirloom: 19 };
  /* Re-pinned Dec 8, 2026 (the Ember remodel): the Dec 1
   * full Ember prices (Pocket 18, Keeper 63) are
   * superseded — Ember is a discount, never a price, so
   * no band and no item carries an `embers` price at
   * all. The bands note carries the discount table
   * instead: the floors the ruling's rule derives. */
  for (const band of Object.keys(price)) {
    assert.strictEqual(data.bands[band].price, price[band], band);
    assert.ok(!("embers" in data.bands[band]), band + " carries no Embers price");
  }
  assert.match(data.bands.note, /Ember is a discount, never a price/);
  assert.match(data.bands.note, /Pocket goods to \$0\.99 \(10 Embers\)/);
  assert.match(data.bands.note, /Keeper goods to \$1\.99 \(50 Embers\)/);
  assert.match(data.bands.note, /Heirloom goods to \$4\.99 \(140 Embers\)/);
  for (const it of items) {
    if (!it.band) continue; // earned-only
    assert.strictEqual(it.price, price[it.band], it.name);
    assert.ok(!("embers" in it), it.name + " carries no Embers price");
  }
});

test("the earned-only tier is visibly distinct: no band, no price, marked earned", () => {
  const earned = items.filter((i) => i.rarity && i.rarity.type === "earned-only");
  assert.ok(earned.length >= 2, "earned-only hum packs present");
  for (const it of earned) {
    assert.strictEqual(it.band, null);
    assert.strictEqual(it.price, null);
    assert.ok(!("embers" in it), "no Embers price stands on an earned good");
    assert.match(it.rarity.note, /Earned, never sold/);
  }
});

test("editions carry their issue day; moon windows announce themselves plainly", () => {
  const eds = items.filter((i) => i.rarity && i.rarity.type === "edition");
  assert.ok(eds.length >= 4);
  for (const it of eds) {
    assert.strictEqual(it.rarity.edition, "First Edition");
    assert.strictEqual(typeof it.rarity.issuedPatternDay, "number");
    assert.strictEqual(typeof it.rarity.issuedMoon, "number");
  }
  const win = items.filter((i) => i.rarity && i.rarity.type === "moon-window");
  assert.ok(win.length >= 2);
  for (const it of win) {
    assert.match(it.rarity.note, new RegExp("Issued for Moon " + it.rarity.issuedMoon + " only"));
    assert.ok(!/countdown|hurry|last chance|don't miss/i.test(it.rarity.note + it.sellingPoint), "no pressure copy: " + it.name);
  }
});

test("the own-Spark sticker pack is the seed-variant flagship", () => {
  const pack = byName.get("Your Spark, In Stickers");
  assert.ok(pack, "flagship pack exists");
  assert.strictEqual(pack.category, "stickers");
  assert.strictEqual(pack.rarity.type, "seed-variant");
  assert.match(pack.rarity.note, /one-of-one/);
});

test("provenance lineage fields ride in the catalogue", () => {
  for (const f of ["itemId", "edition", "issuedMoon", "issuedPatternDay", "obtained", "obtainedPatternDay", "fromWhom", "chainHash"])
    assert.ok(data.lineage.fields.includes(f), "lineage field: " + f);
  for (const v of ["purchased", "gifted", "earned"])
    assert.ok(data.lineage.obtainedValues.includes(v), "obtained value: " + v);
  assert.match(data.lineage.note, /no transfer/);
});

test("the fences stand in the data", () => {
  const all = data.fences.join(" ");
  assert.match(all, /never for sale/); // the Spark itself
  assert.match(all, /nothing is sold to children/i);
  assert.match(all, /No blind packs/);
  assert.match(all, /Earned goods are never sold/);
});

test("the page carries the stall and the open till, and the shelf script holds no checkout", () => {
  const html = fs.readFileSync(path.join(root, "docs/companions.html"), "utf8");
  assert.match(html, /id="spark-stall"/);
  assert.match(html, /The till is open/);
  assert.match(html, /spark-goods\.js/);
  assert.match(html, /spark-goods\.css/);
  const js = fs.readFileSync(path.join(root, "docs/assets/js/spark-goods.js"), "utf8");
  for (const banned of ["stripe", "checkout", "addToCart", "buyNow", "payment"])
    assert.ok(!js.toLowerCase().includes(banned), "checkout lives in spark-stall-checkout.js, not the shelf script: found " + banned);
});

test("the stage can dress the Spark: many goods are stageable", () => {
  const stageable = items.filter((i) => i.stage);
  assert.ok(stageable.length >= 15, "stageable goods: " + stageable.length);
  // the three capture goods exist on the stage
  for (const n of ["The Wayfarer's Lantern", "The Kind Scarf", "The Ember Circlet"])
    assert.ok(byName.get(n).stage, n + " is stageable");
});

/* Nov 27, 2026 — Aaron's word on the voice call: every item in
   the shop is wearable by the keeper's Spark, or custom to it —
   carried, held, or been — and every item carries detail worth
   its price, with the design thought written down. */
test("every good is Spark-bound: all 69 stand on the Spark", () => {
  assert.strictEqual(items.length, 69, "the catalogue is 69 goods");
  for (const it of items) assert.ok(it.stage, "no stage drawing: " + it.name);
});

test("every good carries its full detail, design thought included", () => {
  for (const it of items) {
    assert.ok(it.detail, "no detail: " + it.name);
    for (const f of ["what", "means", "kinds", "design"])
      assert.ok(it.detail[f] && it.detail[f].length > 25, "detail." + f + " too thin: " + it.name);
  }
});

test("the converted families carry the form that binds them to the Spark", () => {
  const form = Object.fromEntries(items.map((i) => [i.id, i.form]));
  assert.strictEqual(form["brightenings---the-first-set"], "expression");
  assert.strictEqual(form["quiet-manners"], "expression");
  assert.strictEqual(form["your-spark-in-stickers"], "carried-sheet");
  assert.strictEqual(form["codex-glyph-stickers"], "carried-sheet");
  assert.strictEqual(form["observatory-night"], "ground-theme");
  assert.strictEqual(form["floating-isles-theme---spark!"], "ground-theme");
  assert.strictEqual(form["the-chronicle-shelf"], "ground-piece");
  assert.strictEqual(form["the-token-shelf"], "ground-piece");
  assert.strictEqual(form["chime-set---the-moon-tones"], "sound");
  assert.strictEqual(form["the-moon-hum-repertoire"], "sound");
  assert.strictEqual(form["game-expressions---spark!"], "game-expression");
  assert.strictEqual(form["victory-brightening---spark!"], "game-expression");
});

test("no sticker or sound line still denies the Spark its form", () => {
  for (const it of items) {
    if (it.category === "stickers" || it.category === "sound")
      assert.ok(!/wears nothing|Nothing to see/.test(it.onSpark), "stale onSpark: " + it.name);
  }
});

/* Nov 27, 2026 — the unified build (Aaron, main chat Nov 27,
   16:26–16:27 PST): one item, one id, everywhere. Goods bought
   on the site are carried to the app and the game; the detail
   is built heavily; in the game a good is presence only —
   nothing sold is power, progress, retries, or time. The law
   and the wardrobe mapping live in the catalogue's `unified`
   section; the keeper-readable record is
   docs/SPARK-GOODS-UNIFIED-DESIGN-2026-11-27.md. */
const NO_COUNTRY = "This one lives on the site and in the app; the game is not its country";
// The game's wardrobe, exactly as SPARK! carries it (Wardrobe.java).
const GAME_WARDROBE_13 = [
  "ember-cap", "moon-circlet", "star-crown", "comet-crest",
  "dawn-wrap", "river-wrap", "storm-wrap",
  "petal-trail", "comet-trail", "prism-trail",
  "candle-glow", "hearth-glow", "aurora-glow",
];

test("every good carries its story, its uses, its game presence, and its worth", () => {
  for (const it of items) {
    assert.ok(it.detail.story && it.detail.story.length > 25, "story: " + it.name);
    assert.ok(it.use && it.use.site && it.use.site.length > 25, "use.site: " + it.name);
    assert.ok(it.use.app && it.use.app.length > 25, "use.app: " + it.name);
    assert.ok(it.gamePresence && it.gamePresence.length > 25, "gamePresence: " + it.name);
    assert.ok(it.worth && it.worth.length > 25, "worth: " + it.name);
  }
});

test("the game split is honest: 47 goods have a game form, 22 say plainly they have none", () => {
  const withGame = items.filter((i) => i.use && i.use.game);
  const without = items.filter((i) => !(i.use && i.use.game));
  assert.strictEqual(withGame.length, 47, "goods with a game form");
  assert.strictEqual(without.length, 22, "goods with no game form");
  for (const it of withGame)
    assert.ok(!it.gamePresence.startsWith(NO_COUNTRY), "game form but no-country text: " + it.name);
  for (const it of without)
    assert.ok(it.gamePresence.startsWith(NO_COUNTRY), "no game form, but the card must say so: " + it.name);
  assert.deepStrictEqual(new Set(data.unified.noGameForm), new Set(without.map((i) => i.id)));
  assert.strictEqual(data.unified.counts.gamePresent, 47);
  assert.strictEqual(data.unified.counts.noGameForm, 22);
  assert.strictEqual(data.unified.counts.goods, 69);
});

test("no power promises anywhere in the new fields", () => {
  const banned = /stronger|faster|extra shots?|retr(y|ies)\b|unlock|easier|bonus power/i;
  for (const it of items) {
    const text = [it.detail.story, it.gamePresence, it.worth, ...Object.values(it.use || {})].join(" ");
    assert.ok(!banned.test(text), "power promise in the new fields of: " + it.name);
  }
});

test("the unified id space: the wardrobe mapping in the data matches the game and the catalogue", () => {
  const u = data.unified;
  assert.ok(u && u.law && u.forms && u.carryingPath.length >= 4, "the unified law stands in the data");
  const rows = u.wardrobeMapping;
  assert.strictEqual(rows.length, 13, "all thirteen wardrobe pieces are mapped");
  assert.deepStrictEqual(new Set(rows.map((r) => r.gameId)), new Set(GAME_WARDROBE_13));
  const catIds = new Set(items.map((i) => i.id));
  const sameGood = [];
  for (const r of rows) {
    assert.ok(["same-good", "slot-kin", "game-native"].includes(r.relation), "relation: " + r.gameId);
    if (r.relation === "game-native") assert.strictEqual(r.catalogueId, null, "game-native carries no catalogue id: " + r.gameId);
    else assert.ok(catIds.has(r.catalogueId), "mapped id exists in the catalogue: " + r.gameId);
    if (r.relation === "same-good") sameGood.push(r.catalogueId);
  }
  assert.deepStrictEqual(new Set(sameGood), new Set(["the-storm-wrap", "petal-drift", "comet-trail---spark!", "comet-crest", "prism-trail"]));
  // Aurora Glow stays game-native: no catalogue id, and under
  // the law it cannot be sold anywhere until the catalogue
  // carries it. Comet Crest and Prism Trail were carried by the
  // catalogue in the ledger-port re-strike (Dec 13, 2026) and
  // stand same-good above; Aurora Glow's 99-cent game price
  // contradicts the set band prices, so it waits on Aaron's word.
  for (const gid of ["aurora-glow"]) {
    const row = rows.find((r) => r.gameId === gid);
    assert.ok(row && row.relation === "game-native" && row.catalogueId === null, "unsellable until catalogued: " + gid);
  }
  const fences = u.fencesCarried.join(" ");
  assert.match(fences, /never an item/); // the Spark itself
  assert.match(fences, /never purchasable/); // the earned-only tier
  assert.match(fences, /Nothing is sold to children/);
});

test("prices stand exactly as set: $2 x26, $7 x28, $19 x13, two earned at no price", () => {
  const counts = { "2": 0, "7": 0, "19": 0, "null": 0 };
  for (const it of items) counts[String(it.price)] += 1;
  assert.deepStrictEqual(counts, { "2": 26, "7": 28, "19": 13, "null": 2 });
});

test("the detail card renders the unified sections and reads the story from the record", () => {
  const js = fs.readFileSync(path.join(root, "docs/assets/js/spark-goods.js"), "utf8");
  assert.match(js, /How you\\'ll use it/);
  assert.match(js, /In the game/);
  assert.match(js, /data-use/);
  assert.match(js, /data-game/);
  assert.match(js, /d\.story \|\| rarityLine\(it\)/);
});

test("the stall shows the keeper's actual Spark — samples framed as samples, never a stand-in (Aaron, Nov 28, 2026)", () => {
  const glue = fs.readFileSync(path.join(root, "docs/assets/js/spark-goods.js"), "utf8");
  assert.ok(glue.includes("Core.renderSVG(keeper.companion"),
    "the stage figure is the record's own Spark, rendered by the shared core");
  assert.ok(!glue.includes('fill="#f4f1e8"/><circle cx="160" cy="118" r="15"'),
    "the generic placeholder face is gone from the stall");
  assert.ok(glue.includes("Sample Sparks wear them here"),
    "with no Spark record, the copy frames the wearers plainly as sample Sparks (Aaron, Nov 28, 2026, 22:26)");
  assert.ok(glue.includes("shown on a sample Spark"),
    "the tile and detail labels carry the sample framing too");
  assert.ok(!glue.includes("On the Spark now:"),
    "no copy claims the visitor's own Spark stands on the stage when none does");
});

/* Dec 1, 2026 — Stage F of "Purchases reach the Spark":
   the usefulness proof. Every good in the catalogue is
   asserted, through the SAME classification figureSVG
   uses, to resolve to a real drawing in spark-goods.js:
   a stage starting "wrap-" routes to WRAP_LOOK (or the
   wrap-spiral path); a ground-theme routes to
   groundBackdrop; everything else routes to overlay.
   The case sets are extracted from the real source —
   not copied — so the test fails the day a good ships
   whose stage key has no drawing behind it. */
test("stage F: every one of the 69 goods resolves to a real drawing, by figureSVG's own routing", () => {
  const js = fs.readFileSync(path.join(root, "docs/assets/js/spark-goods.js"), "utf8");
  const sliceBetween = (a, b) => {
    const i = js.indexOf(a);
    assert.ok(i >= 0, "drawing source stands: " + a);
    const j = js.indexOf(b, i);
    assert.ok(j > i, "drawing source is bounded: " + b);
    return js.slice(i, j);
  };
  const casesOf = (slice) =>
    new Set([...slice.matchAll(/case "([^"]+)":/g)].map((m) => m[1]));
  const overlayKeys = casesOf(sliceBetween(
    "function overlay(key)", "function groundBackdrop(key)"));
  const groundKeys = casesOf(sliceBetween(
    "function groundBackdrop(key)", "var PETALS"));
  const wrapSlice = sliceBetween("var WRAP_LOOK = {", "};");
  const wrapKeys = new Set(
    [...wrapSlice.matchAll(/"([^"]+)":/g)].map((m) => m[1]));
  // The extraction itself is pinned, so a source reshuffle
  // fails loudly here instead of silently proving nothing.
  assert.ok(overlayKeys.size >= 50, "overlay cases extracted: " + overlayKeys.size);
  assert.deepStrictEqual([...groundKeys].sort(), [
    "ground-firstlight", "ground-garden", "ground-hearth", "ground-isles",
    "ground-observatory", "ground-returnpath",
  ]);
  assert.deepStrictEqual([...wrapKeys].sort(), [
    "wrap-hearth", "wrap-petal", "wrap-spiral", "wrap-storm",
  ]);
  // figureSVG's routing, mirrored line for line: wrap
  // first (a wrap stage is claimed before its form is
  // read), then the ground-theme form, then overlay —
  // where body, field, ground-piece and every other
  // form are drawn. groundBackdrop's default is a plain
  // backdrop, not the good's own drawing, so a theme
  // counts only when its key stands among the cases.
  const drawingFor = (it) => {
    const key = it.stage;
    if (!key) return null;
    if (key.indexOf("wrap-") === 0)
      return wrapKeys.has(key) || key === "wrap-spiral" ? "wrap" : null;
    if (it.form === "ground-theme")
      return groundKeys.has(key) ? "ground" : null;
    return overlayKeys.has(key) ? "overlay" : null;
  };
  assert.strictEqual(items.length, 69, "the catalogue is 69 goods");
  const routes = { wrap: 0, ground: 0, overlay: 0 };
  for (const it of items) {
    const route = drawingFor(it);
    assert.ok(route,
      "no drawing resolves for " + it.name + " (" + it.id + ")" +
      " — stage " + JSON.stringify(it.stage) + ", form " +
      JSON.stringify(it.form));
    routes[route] += 1;
  }
  // Every route is really walked by the catalogue, so
  // no branch of the proof stands untested.
  assert.ok(routes.wrap > 0 && routes.ground > 0 && routes.overlay > 0,
    "all three drawing routes are exercised: " + JSON.stringify(routes));
});

test("the sample cast: six kinds from fixed sample seeds, grown in memory only (Aaron, Nov 28, 2026, 22:26)", () => {
  const glue = fs.readFileSync(path.join(root, "docs/assets/js/spark-goods.js"), "utf8");
  assert.ok(glue.includes('nonce: "sample" + k'),
    "each sample grows from a fixed sample seed — the same cast for every visitor");
  assert.ok(glue.includes("Core.generate(seed)"),
    "samples are grown by the same generate as any Spark — real Sparks, framed as samples");
  assert.ok(!glue.includes("localStorage.setItem"),
    "the stall never writes storage — a sample is never written to any record");
});

/* ---------------- the worth pass (record 365, Dec 1, 2026) ----------------
 * Every good now says plainly what it DOES, and its detail text
 * is the deepened Stage 1 rewrite — the copy a keeper reads
 * before the till. The four flagged Heirlooms' deepened text
 * names behaviours the Hearth room now performs (pinned in
 * spark-home-world.test.js); the comet-trail data flag stays
 * open for Aaron's ruling, so its copy claims nothing about ids. */

test("worth pass: every good carries a plain DOES line", () => {
  assert.strictEqual(items.length, 69, "the catalogue still holds 69 goods");
  for (const it of items) {
    assert.ok(typeof it.does === "string" && it.does.length > 25,
      it.id + " is missing its DOES line");
    assert.ok(!it.does.includes("⚑"), it.id + ": flag meta-text leaked into the DOES line");
  }
});

test("worth pass: every good carries the deepened detail text", () => {
  for (const it of items) {
    assert.ok(typeof it.deepDetail === "string" && it.deepDetail.length > 25,
      it.id + " is missing its deepened detail");
    assert.ok(!it.deepDetail.includes("⚑") && !/flagged/i.test(it.deepDetail),
      it.id + ": review-process meta-text leaked into the deepened detail");
  }
});

test("worth pass: the four Heirlooms say what they are, plainly", () => {
  const byId = new Map(items.map((i) => [i.id, i]));
  assert.strictEqual(byId.get("the-resting-hammock").does,
    "A hammock on its own two posts sways gently on your Spark's ground.");
  assert.strictEqual(byId.get("the-hearth-ring").does,
    "A ring of stones stands on your Spark's ground with a small pictured flame at its centre.");
  assert.strictEqual(byId.get("the-stepping-bridge").does,
    "A small arched bridge, three paces long, stands over your Spark's ground's stream or hollow.");
  assert.strictEqual(byId.get("the-vine-pergola").does,
    "A pergola — posts with green vine woven over the top — makes a shaded place to sit on your Spark's ground.");
});

test("worth pass: the Heirlooms' deepened text names the behaviour that ships", () => {
  const byId = new Map(items.map((i) => [i.id, i]));
  assert.match(byId.get("the-resting-hammock").deepDetail, /rests in the hammock/);
  assert.match(byId.get("the-hearth-ring").deepDetail, /brightens when the Spark comes near/);
  assert.match(byId.get("the-stepping-bridge").deepDetail, /rings one soft note/);
  assert.match(byId.get("the-vine-pergola").deepDetail, /blossom in the Spark's kind colour/);
});

test("worth pass: the comet-trail copy claims nothing about ids (Aaron's ruling still open)", () => {
  const comet = items.find((i) => i.id === "comet-trail---spark!");
  assert.ok(comet, "comet-trail---spark! is still its own catalogue entry — no id merge was made");
  assert.ok(items.some((i) => i.id === "comet-tail"), "comet-tail still stands as its own entry too");
  assert.ok(!/one id|single id|same id/i.test(comet.does + " " + comet.deepDetail),
    "the copy must not claim one id while the data carries two");
});

test("worth pass: the DOES line renders on the stall tile, the detail card, and the shelf card", () => {
  const stall = fs.readFileSync(path.join(root, "docs/assets/js/spark-goods.js"), "utf8");
  assert.ok(stall.includes("stall-tile-does"), "the stall tile renders the DOES line");
  assert.ok(stall.includes('data-f="does"'), "the detail card carries a DOES section");
  assert.ok(stall.includes('data-f="deep"'), "the detail card carries the deepened detail");
  const shelfCore = fs.readFileSync(path.join(root, "docs/assets/js/spark-goods-shelf-core.js"), "utf8");
  assert.ok(/does:/.test(shelfCore), "the What-you-have shelf core carries the DOES line");
  const shelf = fs.readFileSync(path.join(root, "docs/assets/js/companions-owned-shelf.js"), "utf8");
  assert.ok(shelf.includes("owned-card-does"), "the What-you-have shelf card renders the DOES line");
});

test("UPDATE GATE (record 365): goods data changes reshape no Spark record — a fixture carrying the pass's own goods round-trips unchanged", () => {
  const Core = require(path.join(root, "docs/assets/js/spark-companion.js"));
  const Whole = require(path.join(root, "docs/assets/js/spark-whole-record.js"));
  /* In the record's canonical (catalogue) order, as every
   * pinned fixture in spark-whole-record.test.js is written. */
  const carried = [
    "the-wayfarers-lantern", "the-resting-hammock", "the-hearth-ring",
    "the-stepping-bridge", "the-vine-pergola", "comet-trail---spark!"
  ];
  const ids = new Set(items.map((i) => i.id));
  for (const id of carried) assert.ok(ids.has(id), "a carried good vanished from the catalogue: " + id);
  const fixture =
    "SPK1-8-217-1-IUEBK69Z-SELOR-8I" +
    "#G:" + carried.map((id) => id + "=purchased").join(",") +
    "#C:first-card=earned" +
    "#V:v1.95.95.34.5.6.7.6" +
    "#R:2";
  assert.strictEqual(Whole.compose(Whole.parse(fixture, Core), Core), fixture,
    "a Whole Record carrying the worth pass's goods must come out byte-identical");
});

/* Every good pictured (Dec 5, 2026 — Aaron, on his phone: the
 * Cloak-Clasp card showed a bare orb, "items are not showing").
 * The census behind this test: all 69 thumbnails existed and all
 * 65 stage keys had drawings; the one failure was a drawing that
 * did not depict its item. These pins hold the class shut:
 * a picture file for every good, a drawing for every stage key,
 * and the clasp drawn as its catalogue defines it — a brass disc
 * with the road's spiral pressed in — in the drawing code and
 * in its harvested thumbnail alike. */
test("every good has its picture file, and every stage key has a drawing", () => {
  const stall = fs.readFileSync(path.join(root, "docs/assets/js/spark-goods.js"), "utf8");
  for (const it of items) {
    const pic = path.join(root, "docs/assets/img/shop/goods", it.id + ".svg");
    assert.ok(fs.existsSync(pic), "no picture file for: " + it.id);
    assert.ok(it.stage, "no stage key for: " + it.id);
    if (it.stage.startsWith("wrap-")) continue; // wraps draw as the petal ring / spiral path
    assert.ok(stall.includes('case "' + it.stage + '":'), "no drawing case for stage: " + it.stage);
  }
});

test("the Cloak-Clasp is drawn as its catalogue defines it, in code and thumbnail alike", () => {
  const stall = fs.readFileSync(path.join(root, "docs/assets/js/spark-goods.js"), "utf8");
  const line = stall.split("\n").find((l) => l.includes('case "clasp":'));
  assert.ok(line, "the clasp drawing case stands");
  assert.ok(line.includes('<circle cx="128" cy="98" r="9.5" fill="#c9a24b"'),
    "the clasp is a filled brass disc at the shoulder");
  assert.ok(line.includes("M154 218 a6 6 0 1 1 6 6 a4 4 0 1 0 -4 -4"),
    "the road's spiral is pressed into its face");
  const thumb = fs.readFileSync(path.join(root, "docs/assets/img/shop/goods/the-cloak-clasp-of-the-road.svg"), "utf8");
  assert.ok(thumb.includes('<circle cx="128" cy="98" r="9.5" fill="#c9a24b"'),
    "the thumbnail carries the disc");
  assert.ok(thumb.includes("M154 218 a6 6 0 1 1 6 6 a4 4 0 1 0 -4 -4"),
    "the thumbnail carries the spiral");
});
