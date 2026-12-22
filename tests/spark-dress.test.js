/*
 * The web Spark wears what's attached (Dec 21, 2026 —
 * Aaron: "So it's whatever I have attached on my account.
 * So all that needs to show on the web spark too then.").
 *
 * The attachment law already bound the apps: a Spark's
 * figure wears its Whole Record's wardrobe (#W) and
 * dressing (#D), drawn from the record, in the Spark's own
 * palette. This file pins the site's half:
 *
 *   - the figure road (renderSVG) draws the dress layer
 *     from the same inputs, with the app figure's own
 *     measures (Sparkfellow's core/Figure dress table:
 *     mantle 1.28 / −0.55…1.12 @96, hem 0.42…0.72 @217,
 *     wrap band 0.06…0.30 @204 in accent2, hat arcs at
 *     0.92 with starts 182/282 and sweep 76 @225, the
 *     trail marks' table, the glow ring at 1.18 @110 —
 *     the body at (50, 54), radius 28, here as there);
 *   - with no dress handed in, the drawing is byte-for-
 *     byte the drawing that stood before — the signed-out
 *     visitor's Spark is untouched;
 *   - the core's gate (dressFor) dresses a Spark only
 *     from its OWN whole record, never another's, never
 *     a damaged one;
 *   - the UPDATE GATE line for this build: a record
 *     carrying a wardrobe, a dressing, and a stranger
 *     good goes in and comes out identical, and the
 *     figure drawn from it wears every item it names.
 */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");
const Core = require(path.join(root, "docs/assets/js/spark-companion.js"));
const Whole = require(path.join(root, "docs/assets/js/spark-whole-record.js"));
const Birth = require(path.join(root, "docs/assets/js/spark-birth.js"));

const SELOR_CODE = "SPK1-8-217-1-IUEBK69Z-SELOR-8I";
const SELOR_SEED = "spark1-8-217-1-iuebk69z";
const companion = Core.generate(SELOR_SEED);
const birth = Birth.birthFor(SELOR_SEED, Core);

const FULL_DRESS = {
  wardrobe: { hat: "moon-circlet", wrap: "dawn-wrap", trail: "petal-trail", glow: "candle-glow" },
  dress: { worn: "the-kind-scarf" }
};

test("no dress, no difference: the standing drawing is byte-identical", () => {
  const standing = Core.renderSVG(companion, { stage: 1, birth });
  assert.equal(Core.renderSVG(companion, { stage: 1, birth, dress: null }), standing);
  assert.equal(
    Core.renderSVG(companion, { stage: 1, birth, dress: { wardrobe: {}, dress: {} } }),
    standing, "an empty dress draws nothing");
  assert.ok(!standing.includes("data-spark-dress"), "nothing worn, nothing claimed");
});

test("the dress layer draws every piece, at the app figure's own measures", () => {
  const svg = Core.renderSVG(companion, { stage: 1, birth, dress: FULL_DRESS });
  /* the garment's mantle, behind the body: 1.28 x radius
   * wide, -0.55..1.12 of the radius tall, accent at 96/255 */
  assert.ok(svg.includes(`rx="35.84" ry="23.38"`), "the mantle stands");
  assert.ok(svg.includes(`fill="${companion.palette.accent}" opacity="0.38"`), "the mantle's measure");
  /* the hem over the body's lower quarter: 0.42..0.72 */
  assert.ok(svg.includes(`y="65.76" width="72.8" height="8.4"`), "the hem band stands");
  /* the wrap's band across the upper middle: 0.06..0.30,
   * in the harmony's second accent — never the item's name */
  assert.ok(svg.includes(`y="55.68" width="72.8" height="6.72"`), "the wrap band stands");
  assert.ok(svg.includes(`fill="${birth.harmony.accent2}" opacity="0.8"`), "the band wears accent2");
  /* the hat's crown band: two arcs at 0.92 of the radii */
  assert.equal((svg.match(/A25\.76 25\.76/g) || []).length, 2, "two crown arcs");
  /* the trail's marks at the lower left, the glow's ring */
  assert.ok(svg.includes(`cx="20.88" cy="68" r="3.64"`), "the first trail mark");
  assert.ok(svg.includes(`cx="14.72" cy="73.6" r="2.8"`), "the second trail mark");
  assert.ok(svg.includes(`cx="9.68" cy="79.76" r="2.1"`), "the third trail mark");
  assert.ok(svg.includes(`rx="33.04" ry="33.04"`), "the glow ring stands");
  /* and the figure names what it wears, in canonical order */
  assert.ok(svg.includes(
    `data-spark-dress="hat=moon-circlet wrap=dawn-wrap trail=petal-trail glow=candle-glow worn=the-kind-scarf"`),
    "every attached item is named on the figure");
});

test("the drawing is chosen by the slot, never by the item's name", () => {
  const a = Core.renderSVG(companion, { stage: 1, birth, dress: { wardrobe: { wrap: "dawn-wrap" }, dress: {} } });
  const b = Core.renderSVG(companion, { stage: 1, birth, dress: { wardrobe: { wrap: "river-wrap" }, dress: {} } });
  const strip = (s) => s.replace(/data-spark-dress="[^"]*"/, "");
  assert.equal(strip(a), strip(b), "two wraps, one band — the slot draws, the name does not");
});

test("dressFor: a Spark is dressed only by its own whole record", () => {
  const rec = Whole.parse(SELOR_CODE +
    "#W:hat=moon-circlet;wrap=dawn-wrap#D:worn=the-kind-scarf#R:2", Core);
  assert.deepEqual(Core.dressFor({ whole: rec, seed: SELOR_SEED }), {
    wardrobe: { hat: "moon-circlet", wrap: "dawn-wrap" },
    dress: { worn: "the-kind-scarf" }
  });
  assert.equal(Core.dressFor({ whole: rec, seed: "spark1-1-1-0-00000000" }), null,
    "another Spark's record dresses nothing here");
  assert.equal(Core.dressFor({ whole: null, seed: SELOR_SEED }), null);
  const bare = Whole.parse(SELOR_CODE + "#R:2", Core);
  assert.equal(Core.dressFor({ whole: bare, seed: SELOR_SEED }), null,
    "a record with nothing attached dresses nothing");
  const damaged = { ...rec, sealState: "damaged" };
  assert.equal(Core.dressFor({ whole: damaged, seed: SELOR_SEED }), null,
    "a damaged record dresses nothing");
});

test("UPDATE GATE, dressed: the record round-trips identical and the figure wears all of it", () => {
  const text = SELOR_CODE +
    "#W:hat=moon-circlet;wrap=dawn-wrap;trail=petal-trail;glow=candle-glow" +
    "#G:the-north-bead=earned,evergreen-wrap=earned" +
    "#D:worn=the-kind-scarf" +
    "#C:first-card=earned" +
    "#R:2";
  const rec = Whole.parse(text, Core);
  assert.equal(Whole.compose(rec, Core), text,
    "a dressed record goes in, the identical record comes out");
  const dress = Core.dressFor({ whole: rec, seed: SELOR_SEED });
  const svg = Core.renderSVG(companion, { stage: 1, birth, dress });
  for (const id of ["moon-circlet", "dawn-wrap", "petal-trail", "candle-glow", "the-kind-scarf"]) {
    assert.ok(svg.includes(id), `the figure wears ${id}`);
  }
  const merged = Whole.mergedWith(rec, rec, Core);
  assert.equal(Whole.compose(merged, Core), Whole.compose(Whole.withSeal(rec, Core), Core),
    "a merge with itself takes nothing — dress, goods, and stranger alike");
});

test("the presence hands the dress to the keeper's figure, and the meeting figure stays plain", () => {
  const src = read("docs/assets/js/spark-presence.js");
  assert.ok(src.includes("function storedDress(record)"), "the presence reads the dress from the record");
  assert.ok(src.includes("dress: storedDress(record)"), "the panel face is dressed");
  assert.ok(src.includes("dress: dressNow"), "a redraw answers to the record as it stands");
  assert.ok(src.includes("dress })"), "the walker's figure is dressed");
  const encounter = src.slice(src.indexOf("spark-encounter-art"));
  assert.ok(!encounter.slice(0, 200).includes("dress"),
    "the not-yet-adopted Spark of the meeting wears nothing — it has no record");
});

test("the account faces hand the dress to the figure", () => {
  const home = read("docs/assets/js/spark-account-home.js");
  assert.ok(home.includes("dressFor({ whole: rec, seed: parsed && parsed.seed })"),
    "the account home's figure is dressed from the account record");
  const shop = read("docs/assets/js/shop-spark-stage.js");
  assert.ok(shop.includes("dressFor({ whole: whole, seed: keeper.record.seed })"),
    "the shop seat's keeper figure is dressed from the same whole");
  const page = read("docs/assets/js/spark-companions-page.js");
  assert.ok(page.includes("function homeDress()"), "the home figure reads the whole dress");
  const walk = read("docs/assets/js/spark-account-walk.js");
  assert.ok(walk.includes("dressFor({ whole: whole, seed: spark.record.seed })"),
    "the account walk's figure is dressed from the same whole");
  const circle = read("docs/assets/js/circle-page.js");
  assert.ok(circle.includes("dressFor({ whole: whole, seed: S.spark.record.seed })"),
    "the seated Spark in the Circle is dressed from the same whole");
  const world = read("docs/assets/js/spark-home-world.js");
  assert.ok(world.includes("dress: figDress"), "the home world's still figure is dressed");
  const hearth = read("docs/assets/js/hearth-window.js");
  assert.ok(hearth.includes("Core.dressFor({ whole, seed: record ? record.seed : null })"),
    "the Hearth window's Spark is dressed — not plainer there than anywhere else");
});
