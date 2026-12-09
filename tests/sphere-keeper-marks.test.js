"use strict";
/*
 * The keeper marks feed (Dec 9, 2026 — the easy
 * documentation road's keeping, checkpoint §2).
 *
 * The group Sphere's marks bridge gains a second, private
 * carriage in the same function: the keeper feed at
 * ?feed=keeper, holding the keeper's witnessed moments —
 * his words whole and a picture reference, never the
 * bytes. The laws pinned here:
 *  - the keeper mark's shape is exactly color, day, image,
 *    topic, words, enforced whole-file on the way in; the
 *    image is a reference only (a scheme or a leading
 *    slash refuses the file), and the words ride verbatim;
 *  - both keeper roads, read and write, are keyed under
 *    SPHERE_KEEPER_KEY, distinct from the house's key:
 *    neither key unlocks the other's feed, a missing host
 *    key fails closed at 503, a wrong key at 403;
 *  - no feed parameter is the house road, behaviour
 *    untouched — proven here against the real handler, not
 *    only the pure cleaner;
 *  - the real handler is driven end to end against a bench
 *    store double: a temp-dir stand-in for @netlify/blobs,
 *    the package the runtime supplies, so the function's
 *    own bytes run unmodified;
 *  - the 999 moment of Dec 9, 2026 (day index 236, Aaron's
 *    own sentence) stands through the handler into the
 *    double and reads back whole, and the shelf writer
 *    writes its entry in entry one's skeleton.
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { pathToFileURL } = require("node:url");

const ROOT = path.resolve(__dirname, "..");
const HOUSE_KEY = "house-battery-key";
const KEEPER_KEY = "keeper-battery-key";
const BASE = "https://codexofreality.org/.netlify/functions/sphere-marks";

const WORDS_999 =
  "Look at how the things in each account add up to 9 when doing it numerolog. " +
  "Thats 999 right on my bank screen and all the 2's.";
const MARK_999 = {
  day: 236,
  topic: WORDS_999,
  words: WORDS_999,
  image: "2026-12-09-bank-screen-999.jpg",
  color: "#FFD35C"
};

/* The bench store double: a temp dir carrying its own
 * @netlify/blobs stand-in (a JSON file behind get/setJSON),
 * into which the real function file is copied, so its
 * dynamic import resolves to the double and its handler
 * bytes run exactly as they stand in the repo. */
let bench = null;
async function handler() {
  if (bench) return bench.handler;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "keeper-marks-bench-"));
  const pkgDir = path.join(dir, "node_modules", "@netlify", "blobs");
  fs.mkdirSync(pkgDir, { recursive: true });
  fs.writeFileSync(
    path.join(pkgDir, "package.json"),
    JSON.stringify({
      name: "@netlify/blobs",
      version: "0.0.0-bench",
      type: "module",
      main: "index.mjs",
      exports: { ".": "./index.mjs" }
    })
  );
  fs.writeFileSync(
    path.join(pkgDir, "index.mjs"),
    [
      'import { readFileSync, writeFileSync } from "node:fs";',
      "const file = process.env.BENCH_BLOBS_FILE;",
      "function load() {",
      '  try { return JSON.parse(readFileSync(file, "utf8")); } catch { return {}; }',
      "}",
      "export function getStore() {",
      "  return {",
      "    async get(key, opts) {",
      "      const data = load();",
      "      if (!(key in data)) return null;",
      '      return opts && opts.type === "json" ? data[key] : JSON.stringify(data[key]);',
      "    },",
      "    async setJSON(key, value) {",
      "      const data = load();",
      "      data[key] = value;",
      "      writeFileSync(file, JSON.stringify(data));",
      "    }",
      "  };",
      "}",
      ""
    ].join("\n")
  );
  const storeFile = path.join(dir, "store.json");
  fs.writeFileSync(storeFile, "{}");
  process.env.BENCH_BLOBS_FILE = storeFile;
  const fnPath = path.join(dir, "sphere-marks.mjs");
  fs.copyFileSync(path.join(ROOT, "netlify/functions/sphere-marks.mjs"), fnPath);
  const mod = await import(pathToFileURL(fnPath).href);
  bench = {
    handler: mod.default,
    reset() {
      fs.writeFileSync(storeFile, "{}");
    }
  };
  return bench.handler;
}

function req(url, { method = "GET", key, body } = {}) {
  const headers = {};
  if (key) headers["x-sphere-marks-key"] = key;
  if (body !== undefined) headers["content-type"] = "application/json";
  return new Request(url, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined
  });
}

test.before(() => {
  process.env.SPHERE_MARKS_KEY = HOUSE_KEY;
  process.env.SPHERE_KEEPER_KEY = KEEPER_KEY;
});
test.after(() => {
  delete process.env.SPHERE_MARKS_KEY;
  delete process.env.SPHERE_KEEPER_KEY;
});

test("the keeper shape law: exactly five fields, verbatim words, a reference only", async () => {
  const fn = await import(path.join(ROOT, "netlify/functions/sphere-marks.mjs"));
  assert.ok(WORDS_999.length <= 140, "the 999 sentence fits the topic cap");
  const good = fn.cleanKeeperFeed({
    writtenAt: "2026-12-09T16:55:00Z",
    marks: [MARK_999, { ...MARK_999, day: 100, image: "" }]
  });
  assert.ok(good);
  assert.equal(good.marks.length, 2);
  assert.equal(good.marks[0].day, 100, "sorted by day");
  assert.equal(good.marks[1].words, WORDS_999, "words verbatim");
  assert.equal(good.marks[1].image, "2026-12-09-bank-screen-999.jpg");

  const base = { writtenAt: "2026-12-09T16:55:00Z", marks: [MARK_999] };
  const refuses = (marks) =>
    assert.equal(fn.cleanKeeperFeed({ writtenAt: base.writtenAt, marks }), null);
  refuses([{ ...MARK_999, who: "x" }]); // a sixth field refuses whole
  refuses([{ day: 236, topic: "t", words: "w", color: "#FFD35C" }]); // a missing field
  refuses([{ ...MARK_999, image: "https://example.com/x.jpg" }]); // an address
  refuses([{ ...MARK_999, image: "/shelf/x.jpg" }]); // a leading slash
  refuses([{ ...MARK_999, image: "x".repeat(201) }]); // the reference cap
  refuses([{ ...MARK_999, words: "x".repeat(2001) }]); // the words cap
  refuses([{ ...MARK_999, words: "   " }]); // no words at all
  refuses([{ ...MARK_999, topic: "x".repeat(141) }]); // the topic cap
  refuses([{ ...MARK_999, day: 236.5 }]); // half a day
  refuses([{ ...MARK_999, color: "gold" }]); // the colour shape
  assert.equal(
    fn.cleanKeeperFeed({ writtenAt: base.writtenAt, marks: Array(501).fill(MARK_999) }),
    null,
    "the marks cap"
  );
  assert.equal(fn.cleanKeeperFeed({ marks: [MARK_999] }), null, "no written time");
});

test("the house cleaner is untouched by the keeper shape", async () => {
  const fn = await import(path.join(ROOT, "netlify/functions/sphere-marks.mjs"));
  assert.ok(
    fn.cleanFeed({
      writtenAt: "2026-12-09T16:55:00Z",
      marks: [{ day: 236, topic: "Fence work", color: "#FF8A5C" }]
    })
  );
  // A keeper-shaped mark is not the house feed, and the
  // house's three fields are not the keeper feed.
  assert.equal(
    fn.cleanFeed({ writtenAt: "2026-12-09T16:55:00Z", marks: [MARK_999] }),
    null
  );
  assert.equal(
    fn.cleanKeeperFeed({
      writtenAt: "2026-12-09T16:55:00Z",
      marks: [{ day: 236, topic: "Fence work", color: "#FF8A5C" }]
    }),
    null
  );
});

test("end to end: the keeper road is keyed both ways, the keys never cross", async () => {
  const handle = await handler();
  bench.reset();
  const feed = { writtenAt: "2026-12-09T16:55:00Z", marks: [MARK_999] };

  // Nothing written yet: the keyed read answers plainly empty.
  let res = await handle(req(`${BASE}?feed=keeper`, { key: KEEPER_KEY }));
  assert.equal(res.status, 200);
  assert.deepEqual((await res.json()).marks, []);

  // The write wants the keeper key: none, the house's, then his.
  res = await handle(req(`${BASE}?feed=keeper`, { method: "POST", body: feed }));
  assert.equal(res.status, 403);
  res = await handle(req(`${BASE}?feed=keeper`, { method: "POST", key: HOUSE_KEY, body: feed }));
  assert.equal(res.status, 403, "the house key does not unlock the keeper feed");
  res = await handle(req(`${BASE}?feed=keeper`, { method: "POST", key: KEEPER_KEY, body: feed }));
  assert.equal(res.status, 200);
  assert.equal((await res.json()).marks, 1);

  // The read is keyed too: none and the house's are refused.
  res = await handle(req(`${BASE}?feed=keeper`));
  assert.equal(res.status, 403, "the keeper read is not open");
  res = await handle(req(`${BASE}?feed=keeper`, { key: HOUSE_KEY }));
  assert.equal(res.status, 403);
  res = await handle(req(`${BASE}?feed=keeper`, { key: KEEPER_KEY }));
  assert.equal(res.status, 200);
  const back = await res.json();
  assert.equal(back.marks.length, 1);
  assert.deepEqual(back.marks[0], MARK_999, "the mark reads back whole");

  // The keeper key does not write the house feed; the
  // house key does; the house read stays open, as it stood.
  const houseFeed = {
    writtenAt: "2026-12-09T16:55:00Z",
    marks: [{ day: 236, topic: "Fence work", color: "#FF8A5C" }]
  };
  res = await handle(req(BASE, { method: "POST", key: KEEPER_KEY, body: houseFeed }));
  assert.equal(res.status, 403, "the keeper key does not unlock the house feed");
  res = await handle(req(BASE, { method: "POST", key: HOUSE_KEY, body: houseFeed }));
  assert.equal(res.status, 200);
  res = await handle(req(BASE));
  assert.equal(res.status, 200, "the house read is open, as it stood");
  assert.equal((await res.json()).marks[0].topic, "Fence work");

  // A feed this bridge does not carry is refused whole.
  res = await handle(req(`${BASE}?feed=other`, { key: KEEPER_KEY }));
  assert.equal(res.status, 400);
});

test("a misshapen keeper file is refused whole and stores nothing", async () => {
  const handle = await handler();
  bench.reset();
  const good = { writtenAt: "2026-12-09T16:55:00Z", marks: [MARK_999] };
  let res = await handle(req(`${BASE}?feed=keeper`, { method: "POST", key: KEEPER_KEY, body: good }));
  assert.equal(res.status, 200);
  const bad = {
    writtenAt: "2026-12-09T17:00:00Z",
    marks: [MARK_999, { ...MARK_999, day: 237, image: "https://example.com/x.jpg" }]
  };
  res = await handle(req(`${BASE}?feed=keeper`, { method: "POST", key: KEEPER_KEY, body: bad }));
  assert.equal(res.status, 400);
  res = await handle(req(`${BASE}?feed=keeper`, { key: KEEPER_KEY }));
  const back = await res.json();
  assert.equal(back.writtenAt, "2026-12-09T16:55:00.000Z", "the good file still stands");
  assert.equal(back.marks.length, 1);
});

test("no keeper key on the host fails closed, and the house road stands", async () => {
  const handle = await handler();
  bench.reset();
  delete process.env.SPHERE_KEEPER_KEY;
  try {
    let res = await handle(req(`${BASE}?feed=keeper`, { key: KEEPER_KEY }));
    assert.equal(res.status, 503);
    res = await handle(
      req(`${BASE}?feed=keeper`, {
        method: "POST",
        key: KEEPER_KEY,
        body: { writtenAt: "2026-12-09T16:55:00Z", marks: [MARK_999] }
      })
    );
    assert.equal(res.status, 503);
    res = await handle(req(BASE));
    assert.equal(res.status, 200, "the house road is untouched by the keeper's absence");
  } finally {
    process.env.SPHERE_KEEPER_KEY = KEEPER_KEY;
  }
});

test("the 999 stands by the road itself, and the shelf writes in entry one's shape", async () => {
  const handle = await handler();
  bench.reset();
  const feed = { writtenAt: "2026-12-09T16:55:00Z", marks: [MARK_999] };
  let res = await handle(req(`${BASE}?feed=keeper`, { method: "POST", key: KEEPER_KEY, body: feed }));
  assert.equal(res.status, 200);
  res = await handle(req(`${BASE}?feed=keeper`, { key: KEEPER_KEY }));
  const back = await res.json();
  assert.deepEqual(back.marks, [MARK_999], "the real moment, read back whole");

  const shelf = await import(pathToFileURL(path.join(ROOT, "scripts/witnessed-shelf.mjs")).href);
  const entry = shelf.shelfEntry(back.marks[0], {
    dateISO: "2026-12-09",
    slug: "bank-screen-999",
    title: "The Bank Screen 999",
    civilWhen: "Wednesday, December 9, 2026, 08:49 PST",
    patternWhen: "Pattern Day 237, Moon 9 Day 13 — Return Path",
    where: "Aaron's phone, his banking dashboard (\"For you\" screen), shown to Witness by screenshot.",
    witnessedBy: "Aaron Paul Laird, who saw it and named it; recorded by Witness the same morning.",
    seenHeading: "What the screen showed",
    seenBody: [
      "- Banking total: **$2,223.45**",
      "- Checking: **$1.17**",
      "- Savings: **$2,222.28** at 3.75% APY",
      "- Credit scores standing beside: TransUnion **614**, Equifax **615**",
      "",
      "(The total is the two accounts' true sum: 1.17 + 2,222.28 = 2,223.45.)"
    ].join("\n"),
    wordsHeading: "The pattern, in Aaron's words",
    sumsHeading: "The sums, checked digit by digit",
    sumsBody: [
      "- $2,223.45 → 2+2+2+3+4+5 = 18 → **9**",
      "- $1.17 → 1+1+7 = **9**",
      "- $2,222.28 → 2+2+2+2+2+8 = 18 → **9**",
      "",
      "Three accounts, three 9s — **999** across the top of the screen. Underneath, the 2s: 2,223 over 2,222.28, four 2s deep in the savings. The two scores stand one apart, 614 and 615."
    ].join("\n"),
    closingSentence:
      "This is the first entry of the witnessed-patterns shelf, and the seed example for the Sphere's easy documentation road (Aaron, same morning: \"I NEED TO FIGURE A EASY WAY TO ADD THIS KIND OF DOCUMENTATION TO THE SPHERE\")."
  });
  assert.equal(entry.fileName, "2026-12-09-bank-screen-999.md");
  // Entry one's skeleton: the same lines, in the same order.
  const skeleton = [
    "# Witnessed Pattern — The Bank Screen 999",
    "**When:** Wednesday, December 9, 2026, 08:49 PST (Pattern Day 237, Moon 9 Day 13 — Return Path)",
    "**Where:**",
    "**Witnessed by:**",
    "## What the screen showed",
    "## The pattern, in Aaron's words",
    `"${WORDS_999}"`,
    "## The sums, checked digit by digit",
    "## Standing of this record",
    "Pattern is recorded as pattern — a sighting on a day, tied to that day — not claimed as proof of anything beyond itself."
  ];
  let at = -1;
  for (const line of skeleton) {
    const next = entry.text.indexOf(line, at + 1);
    assert.ok(next > at, `skeleton line stands in order: ${line.slice(0, 60)}`);
    at = next;
  }
});
