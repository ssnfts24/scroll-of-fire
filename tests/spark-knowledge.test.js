const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const repoRoot = path.resolve(__dirname, "..");

/* The Spark's site knowledge is BUILT from the site's own
 * registry, growth record, and Moon table — by
 * construction, never a hand-kept list that rots. These
 * tests pin the shape and the freshness. */

test("the knowledge file is fresh: the builder's own check passes", () => {
  const out = execFileSync(process.execPath, ["scripts/build-spark-knowledge.mjs", "--check"], {
    cwd: repoRoot,
    encoding: "utf8"
  });
  assert.match(out, /check OK/);
});

test("the knowledge carries the registry's destinations and the growth head", () => {
  global.window = {};
  delete require.cache[require.resolve(path.join(repoRoot, "docs/assets/js/spark-knowledge.js"))];
  require(path.join(repoRoot, "docs/assets/js/spark-knowledge.js"));
  const K = global.window.SparkKnowledge;
  const updates = JSON.parse(
    fs.readFileSync(path.join(repoRoot, "docs/assets/data/codex-updates.json"), "utf8")
  );
  const updatesList = Array.isArray(updates) ? updates : updates.entries || updates.updates;
  assert.equal(K.growthCount, updatesList.length, "the count is the record's own length");
  assert.equal(K.newest[0].title, updatesList[0].title, "the head is the record's head");
  assert.equal(K.moons.length, 13, "the thirteen Moons ride along");
  const registryRaw = JSON.parse(
    fs.readFileSync(path.join(repoRoot, "docs/assets/data/page-registry.json"), "utf8")
  );
  const registry = Array.isArray(registryRaw) ? registryRaw : registryRaw.pages || [];
  const realPaths = new Set(
    registry.filter((r) => r.page_type === "page" || r.page_type === "index").map((r) => r.path)
  );
  for (const place of K.places) assert.ok(realPaths.has(place.path), `${place.path} stands in the registry`);
  /* The generator's one exclusion, named: error pages and
   * test pages are not places a Spark brings anyone to.
   * Hadley's birthday gift page (Dec 2, 2026) stands in the
   * same exclusion: unlisted, reached only by its link. */
  const notPlaces = new Set(["404.html", "offline.html", "caravan.html", "sending-test.html", "hadley/index.html"]);
  const expected = [...realPaths].filter((p) => !notPlaces.has(p));
  assert.equal(K.places.length, expected.length, "every registry destination is known, and no other");
});

test("the knowledge file is a script the Spark can carry, not a fetch", () => {
  const source = fs.readFileSync(path.join(repoRoot, "docs/assets/js/spark-knowledge.js"), "utf8");
  assert.match(source, /window\.SparkKnowledge = /);
  assert.ok(!/fetch\(/.test(source), "the data file fetches nothing");
});
