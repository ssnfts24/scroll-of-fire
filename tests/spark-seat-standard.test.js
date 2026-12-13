/*
 * The site Sparks at the Oracle standard (Dec 7, 2026) —
 * the per-seat proof for Build 4 (sections C, D, E of the
 * build record, site-sparks-oracle-standard-2026-12-07.md).
 *
 * Aaron's rulings at the head of the build: every site Spark
 * brought up to what was done with the Oracle Spark, and
 * only purposeful Sparks standing — each with the behaviours
 * and wit of the normal Spark, customised to its purpose.
 * The proof is per-seat, as the plan requires:
 *
 *   - each display seat's character is its own: derived from
 *     its seat's fixed seed by the estate's own roads, with
 *     the name, kind, temperament, epithet and finish the
 *     build record names for it;
 *   - each seat's composed greeting, over IDENTICAL day
 *     facts, differs by seat and carries its purpose's words;
 *   - never the same greeting twice in a row at a seat;
 *   - the cast law holds: the seat-standard core holds no
 *     storage and reads no record, and the display glue
 *     keeps greeting state in page memory only;
 *   - Siram stands nowhere in the cast: the stall samples,
 *     the Hearth cast, and the intro crew all skip kindIndex
 *     3, and the kind indices do not move (Galiri stays
 *     sample4, Raan stays sample5).
 */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");
const Core = require(path.join(root, "docs/assets/js/spark-companion.js"));
const Birth = require(path.join(root, "docs/assets/js/spark-birth.js"));
const Standard = require(path.join(root, "docs/assets/js/spark-seat-standard.js"));
const Greeting = require(path.join(root, "docs/assets/js/oracle/spark-greeting-core.js"));
const Hearth = (() => {
  try { return require(path.join(root, "docs/assets/js/sphere-hearth-centre.js")); }
  catch (e) { return null; }
})();

/* The characters the build record derived and verified from
 * the seats' fixed seeds, before a line of this build was
 * written. */
const EXPECTED = {
  shop:    { name: "Pyven",  kindName: "Fire",   temperament: "bold",   epithet: "the Low-Lantern Listener", glowShape: "rays",    valueKey: "bright" },
  library: { name: "Selan",  kindName: "Water",  temperament: "gentle", epithet: "the Long-Echo Witness",    glowShape: "rays",    valueKey: "deep" },
  game:    { name: "Vem",    kindName: "Shadow", temperament: "quiet",  epithet: "the First-Rain Mender",    glowShape: "rays",    valueKey: "mid" },
  lost:    { name: "Zeanel", kindName: "Air",    temperament: "curious", epithet: "the Star Witness",        glowShape: "shimmer", valueKey: "deep" },
  moon:    { name: "Rolior", kindName: "Earth",  temperament: "steady", epithet: "the Ember Listener",       glowShape: "pool",    valueKey: "bright" },
  rest:    { name: "Eliri",  kindName: "Light",  temperament: "bright", epithet: "the Ember Kindler",        glowShape: "rays",    valueKey: "mid", stance: "upright" }
};

test("seats: six display seats stand, each with its purpose in one plain line", () => {
  assert.deepEqual([...Standard.SEAT_IDS].sort(), ["game", "library", "lost", "moon", "rest", "shop"]);
  for (const id of Standard.SEAT_IDS) {
    const def = Standard.seatDef(id);
    assert.ok(def && typeof def.purpose === "string" && def.purpose.length > 10, `${id} states its purpose`);
    assert.ok(Array.isArray(def.purposeWords) && def.purposeWords.length >= 3, `${id} names its purpose words`);
    assert.match(def.seed, /^spark1-1-1-\d+-[a-z]+$/, `${id} holds a fixed seed`);
  }
  assert.equal(Standard.seatDef("siram"), null, "no seat answers to a removed name");
  assert.equal(Standard.seatDef("nowhere"), null);
});

test("seats: each seat's character is the character its fixed seed grows — the record's own cast", () => {
  for (const id of Standard.SEAT_IDS) {
    const c = Standard.characterFor(id, Core, Birth);
    const want = EXPECTED[id];
    assert.ok(c, `${id} grows a character`);
    assert.equal(c.name, want.name, `${id}'s name`);
    assert.equal(c.kindName, want.kindName, `${id}'s kind`);
    assert.equal(c.temperament, want.temperament, `${id}'s temperament`);
    assert.equal(c.epithet, want.epithet, `${id}'s epithet`);
    assert.equal(c.glowShape, want.glowShape, `${id}'s glow shape`);
    assert.equal(c.valueKey, want.valueKey, `${id}'s value key`);
    if (want.stance) assert.equal(c.stance, want.stance, `${id}'s stance`);
    assert.ok(Birth.FINISHES.includes(c.finish), `${id}'s finish is one of the three finishes`);
    /* Pure: the same seat settles the same character again. */
    const again = Standard.characterFor(id, Core, Birth);
    assert.equal(again.name, c.name);
    assert.equal(again.finish, c.finish);
    assert.equal(again.epithet, c.epithet);
  }
});

test("seats: no two seats share a character — name, temperament and finish together are each seat's own", () => {
  const seen = new Set();
  for (const id of Standard.SEAT_IDS) {
    const c = Standard.characterFor(id, Core, Birth);
    const key = [c.name, c.kindName, c.temperament, c.epithet, c.finish, c.seed].join("|");
    assert.ok(!seen.has(key), `${id}'s character repeats another seat's`);
    seen.add(key);
  }
  const names = Standard.SEAT_IDS.map((id) => Standard.characterFor(id, Core, Birth).name);
  assert.equal(new Set(names).size, 6, "six seats, six names");
  const temperaments = Standard.SEAT_IDS.map((id) => Standard.characterFor(id, Core, Birth).temperament);
  assert.equal(new Set(temperaments).size, 6, "six seats, six temperaments");
});

test("seats: the face a seat wears is its seed-born face with its birth profile — not the shared orb", () => {
  for (const id of Standard.SEAT_IDS) {
    const c = Standard.characterFor(id, Core, Birth);
    const svg = Core.renderSVG(c.companion, { stage: 0, birth: c.profile });
    assert.ok(svg.includes(`data-spark-finish="${c.finish}"`), `${id}'s face wears its finish`);
    assert.ok(svg.includes(`data-spark-stance="${c.stance}"`), `${id}'s face wears its bearing`);
    assert.ok(!svg.includes('fill="#f2b63c"'), `${id}'s face is not the old shared gold orb`);
  }
});

/* ---- the composed greeting, per seat ---- */

const FACTS = {
  watchKey: "morning",
  firstVisit: true,
  returnVisit: false,
  patternDay: 236,
  moon: 9,
  moonDay: 4,
  isDayOutOfTime: false,
  moonLine: "The Moon is in Return Path, 62% lit.",
  seasonName: "winter",
  worldName: "The Hearth"
};

function greet(id, state, facts) {
  const speaker = Standard.speakerFor(id, Core, Birth);
  assert.ok(speaker, `${id} has a greeting speaker`);
  assert.equal(speaker.name, EXPECTED[id].name, `${id} greets under its own seed-born name`);
  return Greeting.compose({ facts: facts || FACTS, speakers: [speaker], state });
}

test("greetings: over identical day facts, every seat greets differently, in its own voice", () => {
  const texts = new Map();
  for (const id of Standard.SEAT_IDS) {
    const out = greet(id, { count: 0, lastText: "", lastSource: "" });
    assert.ok(out.text.length > 40, `${id} composes a greeting`);
    for (const [other, text] of texts) {
      assert.notEqual(out.text, text, `${id}'s greeting is ${other}'s greeting restated`);
    }
    texts.set(id, out.text);
  }
});

test("greetings: every seat's greeting carries its purpose's words", () => {
  for (const id of Standard.SEAT_IDS) {
    const out = greet(id, { count: 0, lastText: "", lastSource: "" });
    const words = Standard.seatDef(id).purposeWords;
    const lower = out.text.toLowerCase();
    assert.ok(
      words.some((w) => lower.includes(w)),
      `${id}'s greeting names its purpose (one of: ${words.join(", ")}): ${out.text}`
    );
  }
});

test("greetings: never the same greeting twice in a row at any seat", () => {
  for (const id of Standard.SEAT_IDS) {
    let state = { count: 0, lastText: "", lastSource: "" };
    let last = "";
    for (let i = 0; i < 6; i++) {
      const out = greet(id, state, { ...FACTS, firstVisit: i === 0, returnVisit: i > 0 });
      assert.notEqual(out.text, last, `${id} repeated a greeting at visit ${i + 1}`);
      last = out.text;
      state = out.state;
    }
  }
});

test("greetings: the rest seat greets the day outside the count in its own words", () => {
  const out = greet("rest", { count: 0, lastText: "", lastSource: "" },
    { ...FACTS, isDayOutOfTime: true });
  assert.match(out.text, /outside the count/i);
  const shop = greet("shop", { count: 0, lastText: "", lastSource: "" },
    { ...FACTS, isDayOutOfTime: true });
  assert.match(shop.text, /Day Out of Time/);
  assert.notEqual(out.text, shop.text);
});

/* ---- the cast law ---- */

test("cast law: the seat-standard core holds no storage and reads no record", () => {
  const src = read("docs/assets/js/spark-seat-standard.js");
  assert.ok(!/localStorage|sessionStorage|indexedDB/.test(src), "the core names no storage");
  assert.ok(!/sof\.spark|STORAGE_KEY|SparkWholeRecord|SparkPassport/.test(src), "the core touches no record road");
  assert.ok(!/fetch\(|XMLHttpRequest/.test(src), "the core makes no network call");
});

test("cast law: the display glue keeps greeting state in page memory only", () => {
  const src = read("docs/assets/js/display-sparks.js");
  assert.ok(!/localStorage|sessionStorage|indexedDB/.test(src), "the display glue writes no storage at all");
  assert.match(src, /PAGE MEMORY ONLY/, "the greeting state's lawful home is named in the code");
  assert.match(src, /spark-seat-standard\.js/, "the seats ride the seat-standard road");
  assert.match(src, /oracle\/spark-greeting-core\.js/, "the greeting rides the composed-greeting road");
});

/* ---- Siram stands nowhere in the cast ---- */

test("siram: the stall cast skips kindIndex 3, and the kind indices do not move", () => {
  const src = read("docs/assets/js/spark-goods.js");
  assert.match(src, /SAMPLE_KIND_INDICES = \[0, 1, 2, 4, 5\]/, "the stall cast stands at five kind indices");
  assert.equal(Core.generate(Core.makeSeed({ moon: 1, patternDay: 1, kindIndex: 4, nonce: "sample4" })).name, "Galiri",
    "Galiri stays sample4");
  assert.equal(Core.generate(Core.makeSeed({ moon: 1, patternDay: 1, kindIndex: 5, nonce: "sample5" })).name, "Raan",
    "Raan stays sample5");
  const preview = read("docs/assets/js/shop-spark-preview.js");
  assert.match(preview, /\(Kalo, Nan, Seor,\s*\n?\s*\*?\s*Galiri, Raan/, "the preview header names five");
});

test("siram: the Hearth cast stands at five, grown the stall's road", () => {
  assert.ok(Hearth && typeof Hearth.sampleCastFor === "function", "the hearth centre loads in Node");
  const cast = Hearth.sampleCastFor(Core);
  assert.deepEqual(cast.map((m) => m.name), ["Kalo", "Nan", "Seor", "Galiri", "Raan"],
    "five at work; the last posts stand empty until a crew member takes them");
  assert.ok(!cast.some((m) => m.name === "Siram"), "Siram holds no post at the Hearth");
});

test("siram: the intro crew line names five", () => {
  const src = read("docs/assets/js/spark-intro.js");
  assert.match(src, /for \(const k of \[0, 1, 2, 4, 5\]\)/, "sampleCrewNames grows five kind indices");
});
