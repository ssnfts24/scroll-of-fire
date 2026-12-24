"use strict";

/**
 * The Noods on the site (Aaron, Dec 23, 2026): the seed road
 * carried to the site whole, and the cast stood in the site's
 * rooms where each element belongs.
 *
 * Aaron's law for them, whole: the body is green for EVERY
 * kind; the kind shows in the crest's cut, the accents, the
 * eyes, the heart gem and the weapon, never the body colour.
 * The element is embodied in look, act, and being, all derived
 * from the seed. Rarity is dress only, never power.
 *
 * A Nood is not a Spark. No Spark record is read or written by
 * any of it.
 */

const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const N = require(path.join(root, "docs/assets/js/nood-companion.js"));

const read = (p) => fs.readFileSync(path.join(root, p), "utf8");
const coreSrc = read("docs/assets/js/nood-companion.js");
const glueSrc = read("docs/assets/js/nood-seats.js");
const dressSrc = read("docs/assets/css/nood-seats.css");
const wakeHtml = read("docs/wake-the-world.html");

/* ---- the kind table: Aaron's record order, Metal appended ---- */

test("the kind table stands in Aaron's record order, with Metal appended and its design row marked", () => {
  assert.deepEqual(N.KINDS.map((k) => k.id), ["fire", "water", "shadow", "wind", "earth", "light", "metal"]);
  const metal = N.KINDS[6];
  assert.equal(metal.designRow, true, "Metal's stats and abilities are design, and the row says so");
  assert.equal(metal.gait, "march");
  assert.equal(N.KINDS[0].ability1, "Flame Strike", "the record's abilities stand as game.js wrote them");
  assert.equal(N.KINDS[3].atk, 110, "Wind carries the record's hardest strike");
  assert.equal(N.KINDS[4].hp, 130, "Earth carries the record's deepest health");
});

/* ---- the fingerprint: the port is the game's own road ---- */

test("the Smith grows exactly as the game's bench strike printed him", () => {
  const smith = N.generate("nood1-6-eldersmith");
  assert.equal(smith.seedName, "Raaor", "the fingerprint the Metal strike struck on Dec 21, 2026");
  assert.equal(smith.crestVariant, "full-plate");
  assert.equal(smith.gait, "march");
  assert.equal(smith.kind.name, "Metal");
});

test("generation is deterministic: the same seed is the same Nood, whole", () => {
  for (const seed of ["nood1-0-elderbrann", "nood1-1-elderwenda", "nood1-0-guardian", "nood1-3-folk7", "nood1-6-folk2"]) {
    assert.deepEqual(N.generate(seed), N.generate(seed), seed);
    assert.equal(N.renderSVG(N.generate(seed)), N.renderSVG(N.generate(seed)), seed + " draws the same");
  }
});

test("the grammar refuses what is not a Nood seed", () => {
  assert.equal(N.generate("spark1-3-310-5-0023lyju"), null, "a Spark seed is refused whole");
  assert.equal(N.generate("nood1-7-folk1"), null, "a kind outside the table is refused");
  assert.equal(N.generate("nood1-x-folk1"), null);
  assert.equal(N.generate("nood1-0"), null);
  assert.equal(N.generate(""), null);
  assert.equal(N.generate(null), null);
});

/* ---- the green law, and kin differing by their seeds ---- */

test("the body is green for every kind, and the kind lives in eyes, gem, crest and weapon", () => {
  for (let k = 0; k < N.KINDS.length; k++) {
    for (let s = 1; s <= 12; s++) {
      const n = N.generate(N.folkSeed(k, s));
      assert.ok(n.bodyHsl[0] >= 100 && n.bodyHsl[0] <= 148,
        `${n.kind.id} folk${s} stays in the green family (hue ${n.bodyHsl[0]})`);
      assert.deepEqual(n.gemHsl, [n.kind.gemHue, 78, 55], "the heart gem is the kind's colour exactly");
      assert.ok(Math.abs(n.eyeHsl[0] - n.kind.eyeHue) <= 8, "the eyes carry the kind's colour, jittered by the seed");
    }
  }
});

test("kin in one element differ by their seeds", () => {
  const a = N.generate("nood1-0-folk1");
  const b = N.generate("nood1-0-folk2");
  const grown = (n) => [n.crestVariant, n.stance, n.featherPattern, n.heightScale, n.widthScale, n.seedName].join("|");
  assert.notEqual(grown(a), grown(b), "two Fire folk are not the same bird");
  assert.equal(a.kind.id, b.kind.id);
  assert.notEqual(N.renderSVG(a), N.renderSVG(b), "and they do not draw the same");
});

test("rarity rides as dress only: the identity exposes nothing for it to move but the roll", () => {
  assert.deepEqual(N.RARITIES, ["Common", "Rare", "Legendary", "God-Tier"]);
  const n = N.generate("nood1-5-elderora");
  assert.ok(Number.isInteger(n.rarity) && n.rarity >= 0 && n.rarity <= 3);
  assert.equal(n.kind.hp, 100, "the kind's record stats stand unmoved by any roll");
});

/* ---- the named cast ---- */

test("the elders stand with their seeds, their kinds, and their own lines", () => {
  const cast = N.ELDERS.map((e) => N.elderByName(e.name));
  assert.deepEqual(cast.map((e) => e.name),
    ["Brann", "Wenda", "Vesh", "Sella", "Torm", "Ora", "Smith", "The Guardian"]);
  assert.equal(N.elderByName("Brann").seed, "nood1-0-elderbrann");
  assert.equal(N.elderByName("Smith").seed, "nood1-6-eldersmith");
  assert.equal(N.elderByName("The Guardian").seed, "nood1-0-guardian");
  assert.equal(N.elderByName("Wenda").line, "Tell me who you freed, and I will tell you the way.");
  const g = N.generate("nood1-0-guardian");
  assert.equal(g.guardian, true, "the Guardian is the rare class, of no kind");
  assert.equal(N.generate("nood1-0-elderbrann").guardian, false);
});

/* ---- the figure ---- */

test("the figure stands: the bird, the crest, the weapon, drawn from the seed", () => {
  const brann = N.renderSVG(N.generate("nood1-0-elderbrann"));
  assert.ok(brann.includes("<svg"), "the figure stands");
  assert.ok(brann.includes("<polygon") && brann.includes("<ellipse"), "drawn from the game's draw list");
  const wenda = N.renderSVG(N.generate("nood1-1-elderwenda"));
  assert.notEqual(brann, wenda, "Fire and Water do not draw alike");
  assert.equal(N.renderSVG(null), "", "no Nood, no figure, never a fake");
});

test("the Guardian's shield stands beside him only when the seat asks for it", () => {
  const g = N.generate("nood1-0-guardian");
  assert.ok(N.renderSVG(g, { shield: true }).length > N.renderSVG(g).length, "the shield adds its drawing");
  const brannShielded = N.renderSVG(N.generate("nood1-0-elderbrann"), { shield: true });
  const brannPlain = N.renderSVG(N.generate("nood1-0-elderbrann"));
  assert.equal(brannShielded, brannPlain, "the shield is the Guardian's alone");
});

/* ---- the spread: the cast on the game's page, the elders in their rooms ---- */

test("the game's page carries the whole cast, grown from their seeds", () => {
  for (const e of N.ELDERS) {
    const el = N.elderByName(e.name);
    assert.ok(wakeHtml.includes(`data-nood-seed="${el.seed}"`), `${el.name} stands on the game's page`);
    assert.ok(wakeHtml.includes(el.line), `${el.name} speaks his own line`);
  }
  for (let k = 0; k < N.KINDS.length; k++) {
    assert.ok(wakeHtml.includes(`data-nood-seed="${N.folkSeed(k, 1)}"`), `a folk of ${N.KINDS[k].name} stands in the folk row`);
  }
  assert.ok(wakeHtml.includes("nood-companion.js") && wakeHtml.includes("nood-seats.js") && wakeHtml.includes("nood-seats.css"),
    "the page loads the road, the glue, and the dress");
});

test("the two Legendaries are named in Aaron's own words, with no figure faked for them", () => {
  assert.ok(wakeHtml.includes("radiant golden armor, glowing fiery wings"), "the Fire Legendary stands in Aaron's words");
  assert.ok(wakeHtml.includes("intricate shadow armor etched with runes"), "the Shadow Legendary stands in Aaron's words");
  assert.ok(wakeHtml.includes("Infernal Burst") && wakeHtml.includes("Void Slash"), "their named powers stand");
  assert.ok(!wakeHtml.includes("legendfire") && !wakeHtml.includes("legendshadow"), "no seed is invented for either");
});

test("each elder stands in the room its element belongs to", () => {
  const seats = [
    ["docs/common-hearth.html", "nood1-0-elderbrann"],
    ["docs/map.html", "nood1-1-elderwenda"],
    ["docs/turning.html", "nood1-2-eldervesh"],
    ["docs/spark-echo.html", "nood1-3-eldersella"],
    ["docs/garden.html", "nood1-4-eldertorm"],
    ["docs/living-horizon.html", "nood1-5-elderora"],
    ["docs/workings.html", "nood1-6-eldersmith"]
  ];
  for (const [page, seed] of seats) {
    const html = read(page);
    assert.ok(html.includes(`data-nood-seed="${seed}"`), `${seed} stands on ${page}`);
    assert.ok(html.includes("nood-companion.js") && html.includes("nood-seats.js"), `${page} loads the road and the glue`);
  }
});

test("the act of each element is carried in the seat's dress, and stilled under reduced motion", () => {
  for (const gait of ["nood-dart", "nood-flow", "nood-slip", "nood-drift", "nood-settle", "nood-breathe", "nood-march"]) {
    assert.ok(dressSrc.includes("@keyframes " + gait), gait + " stands in the dress");
  }
  assert.ok(dressSrc.includes("prefers-reduced-motion"), "the seats stand still under reduced motion");
});

/* ---- the Gate: no Spark record is read or written ---- */

test("the Gate: the Nood scripts touch no storage and no Spark record", () => {
  for (const [name, src] of [["core", coreSrc], ["glue", glueSrc]]) {
    for (const token of ["localStorage", "sessionStorage", "indexedDB", "document.cookie",
      "sof.spark", "SparkWholeRecord", "SparkPassport", "recordFromPassport"]) {
      assert.ok(!src.includes(token), `${name} never touches ${token}`);
    }
  }
});

test("no em dash stands in the cast section's public wording", () => {
  const start = wakeHtml.indexOf("<h2>The Noods</h2>");
  const end = wakeHtml.indexOf("<h2>Where it stands</h2>");
  assert.ok(start > -1 && end > start, "the cast section stands");
  assert.ok(!wakeHtml.slice(start, end).includes("—"), "the section's copy is dash-free");
  assert.ok(!coreSrc.includes("—"), "the road's core is dash-free");
  assert.ok(!glueSrc.includes("—"), "the glue is dash-free");
});
