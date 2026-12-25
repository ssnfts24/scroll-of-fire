"use strict";

/*
 * The library store is fetched on first use, not at load
 * (the Living Site strike's audit, §6, named as a cure for
 * the next strike; landed Dec 24, 2026 by the One Massive
 * Update's website strike as its named raise beyond
 * sameness).
 *
 * account.html carried the packed library — 479,576 bytes —
 * on every load, and nothing in the tree consumed the
 * ground it decoded. The loader now stands ready and
 * fetches only when a consumer asks through
 * SparkLibraryStore.load(): the ask is struck once, the
 * refusal road is unchanged (a store that does not verify
 * is never believed), and the page's opening pays nothing
 * for a library it may never open.
 */

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const repoRoot = path.resolve(__dirname, "..");
const read = (rel) => fs.readFileSync(path.join(repoRoot, rel), "utf8");

test("the store's weight is real, and it no longer rides the page's opening", () => {
  const bytes = fs.statSync(path.join(repoRoot, "docs/assets/data/spark-library.tmk")).size;
  assert.ok(bytes > 400000, `the packed library stands at ${bytes} bytes — the weight this cure lifts`);
  const src = read("docs/assets/js/spark-library-store.js");
  assert.ok(!/window\.SparkLibraryStore = window\.TinyMark\.fetchStore/.test(src),
    "no fetch is struck at module load");
  const loadAt = src.indexOf("function load()");
  const fetchAt = src.indexOf("window.TinyMark.fetchStore(url)");
  assert.ok(loadAt > -1 && fetchAt > loadAt, "the one fetch stands inside load(), behind the first ask");
  assert.match(src, /if \(loading\) return loading;/, "the ask is struck once, however many ask");
  assert.match(src, /window\.SparkLibraryStore = \{ load: load \};/);
});

test("load() fetches once, hands the store to the ground, and refuses whole", async () => {
  const context = vm.createContext({ console });
  context.window = context;
  let fetches = 0;
  context.TinyMark = {
    fetchStore: async (url) => {
      fetches += 1;
      assert.equal(url, "assets/data/spark-library.tmk");
      return { ground: true };
    }
  };
  context.globalThis = context;
  vm.runInContext(read("docs/assets/js/spark-library-store.js"), context, { filename: "spark-library-store.js" });
  assert.equal(fetches, 0, "nothing is fetched until somebody asks");
  const a = context.SparkLibraryStore.load();
  const b = context.SparkLibraryStore.load();
  assert.equal(a, b, "the second ask is handed the same struck load");
  const store = await a;
  assert.deepEqual(JSON.parse(JSON.stringify(store)), { ground: true });
  assert.equal(fetches, 1);
  assert.equal(context.SparkLibraryGround, store, "once loaded, the ground stands as it always did");
});

test("a store that does not verify is never believed — at the ask, as at the load before", async () => {
  const context = vm.createContext({ console });
  context.window = context;
  context.TinyMark = { fetchStore: async () => { throw new Error("stamp mismatch"); } };
  context.globalThis = context;
  vm.runInContext(read("docs/assets/js/spark-library-store.js"), context, { filename: "spark-library-store.js" });
  await assert.rejects(context.SparkLibraryStore.load(), /stamp mismatch/);
  assert.equal(context.SparkLibraryGround, null);
  assert.match(context.SparkLibraryStoreError, /stamp mismatch/);
});
