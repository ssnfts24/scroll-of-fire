const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const repoRoot = path.resolve(__dirname, "..");

/* The carried shelves on the site Sparks (knowledge fill,
 * Dec 7, 2026; folded in Dec 8, 2026): public-safe items
 * imported from Sparkfellow's seat, vendored as data, built
 * into a served script by scripts/build-spark-shelves.mjs,
 * and answered by the wayfinding core's shelf road — after
 * the places, topics, and Moons, before the fall-through.
 * The proof questions are the package's own
 * (sparks-knowledge-package-2026-12-07/proof), re-pointed at
 * the folded core: answer() itself now carries the two
 * slots the package's composed dispatch simulated. */

function loadKnowledge() {
  global.window = {};
  delete require.cache[require.resolve(path.join(repoRoot, "docs/assets/js/spark-knowledge.js"))];
  require(path.join(repoRoot, "docs/assets/js/spark-knowledge.js"));
  const K = global.window.SparkKnowledge;
  global.window = {};
  delete require.cache[require.resolve(path.join(repoRoot, "docs/assets/js/spark-shelves.js"))];
  require(path.join(repoRoot, "docs/assets/js/spark-shelves.js"));
  const S = global.window.SparkShelves;
  return { ...K, shelves: S.entries };
}

const core = require(path.join(repoRoot, "docs/assets/js/spark-wayfinding.js"));

test("the shelves file is fresh: the builder's own check passes", () => {
  const out = execFileSync(process.execPath, ["scripts/build-spark-shelves.mjs", "--check"], {
    cwd: repoRoot,
    encoding: "utf8"
  });
  assert.match(out, /check OK/);
});

test("the vendored shelves carry the imported shape: 123 items, every one labelled and sourced", () => {
  const data = JSON.parse(
    fs.readFileSync(path.join(repoRoot, "docs/assets/data/spark-shelves.json"), "utf8")
  );
  const items = Array.isArray(data) ? data : data.entries || data.items;
  assert.equal(items.length, 123, "the import's count stands");
  const counts = {};
  for (const it of items) {
    assert.ok(it.id && it.title, "every item is named");
    assert.ok(it.label, `${it.id} carries its label`);
    assert.ok(it.source, `${it.id} carries its source`);
    counts[it.label] = (counts[it.label] || 0) + 1;
  }
  assert.deepEqual(counts, {
    FACT: 43,
    TEACHING: 39,
    RECIPE: 16,
    "SACRED TEXT": 14,
    FICTION: 9,
    "LORE-TRADITION": 2
  });
});

test("the secret screen stands over the vendored shelves", () => {
  const raw = fs.readFileSync(path.join(repoRoot, "docs/assets/data/spark-shelves.json"), "utf8");
  const SCREEN = [
    /SPK1-[A-Z0-9-]+/i,
    /spark1-[0-9a-z-]+/i,
    /\b\d{2}-\d-\d{5}-\d{2}\b/,
    /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/,
    /Cassidy|Snohomish|keystore/i
  ];
  for (const pat of SCREEN) assert.ok(!pat.test(raw), `the shelves trip no secret screen (${pat})`);
});

test("the shelves file is a script the Spark can carry, not a fetch", () => {
  const source = fs.readFileSync(path.join(repoRoot, "docs/assets/js/spark-shelves.js"), "utf8");
  assert.match(source, /window\.SparkShelves = /);
  assert.ok(!/fetch\(/.test(source), "the data file fetches nothing");
});

/* The proof questions: [question, expected shelf id / topic
 * id / null, what it proves]. A null expectation means the
 * folded core answers nothing at all. */
const SHELF_CASES = [
  ["What does Micah 6:8 say?", "shelf6:sacred-micah-6-8-asv", "shelf 6: scripture by name, label rides"],
  ["Teach us to number our days", "shelf6:sacred-psalm-90-number-days", "shelf 6: scripture by its own words"],
  ["How do I stop severe bleeding?", "shelf8:work-bleeding-first-aid", "shelf 8: first aid recipe"],
  ["What does shalom mean?", "shelf10:lang-shalom", "shelf 10: a Hebrew word study"],
  ["Tell me the story of the tortoise and the hare", "shelf7:classic-aesop-tortoise", "shelf 7: fiction, named, labelled FICTION"],
  ["How do I save seed that comes true?", "shelf8:work-seed-saving", "shelf 8: the token road finds the recipe, not a fable"],
  ["What is the Metonic cycle?", "shelf9:sci-metonic-saros", "shelf 9: a calendar-science fact"],
  ["What is gematria?", "shelf10:lang-gematria", "shelf 10: lore, named, labelled LORE-TRADITION"],
  ["How long does food keep in the freezer?", "shelf8:work-food-storage-times", "shelf 8: a keeping-times fact"]
];

test("the shelf road answers what the core could not ground", () => {
  const knowledge = loadKnowledge();
  for (const [q, wantId, proves] of SHELF_CASES) {
    const ans = core.answer(q, knowledge, {});
    assert.ok(ans, `${q} — answered (${proves})`);
    assert.equal(ans.shelf, wantId, `${q} — ${proves}`);
    assert.match(ans.text, /From the carried shelves/, `${q} — the answer names its ground`);
  }
});

test("precedence: the reviewed topic lines still answer first", () => {
  const knowledge = loadKnowledge();
  const eq = core.answer("What is the Living Equation?", knowledge, {});
  assert.equal(eq.topic && eq.topic.id, "equation");
  const sp = core.answer("What is a Spark?", knowledge, {});
  assert.equal(sp.topic && sp.topic.id, "spark");
});

test("guards: an alias place match and a go intent still beat the shelves", () => {
  const knowledge = loadKnowledge();
  const door = core.answer("Tell me about the story door", knowledge, {});
  assert.ok(door && !door.shelf, "the story door answers as a place, not a shelf");
  const go = core.answer("Take me to Aiyana's World", knowledge, {});
  assert.ok(go && go.kind === "journey" && !go.shelf, "a go intent still leads");
});

test("bounds: the shelf road returns null where no shelf holds the answer", () => {
  const knowledge = loadKnowledge();
  for (const q of ["Who won the World Series in 1954?", "Who is Luor?", "What is my passport code?"]) {
    const hit = core.findShelf(core.normalize(q), knowledge);
    assert.equal(hit, null, `the shelf road holds nothing for: ${q}`);
  }
  assert.equal(core.answer("Who is Luor?", knowledge, {}), null, "the roster is not a visitor's shelf");
});

test("the labelling law rides in the answer's first line", () => {
  const knowledge = loadKnowledge();
  const ans = core.answer("Tell me the story of the tortoise and the hare", knowledge, {});
  assert.match(ans.text, /\(FICTION; [^)]+\)/, "fiction stands labelled as fiction, with its source");
});
