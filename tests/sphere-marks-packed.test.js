"use strict";
/*
 * The marks feed's packed transport (Dec 12, 2026, the
 * outside shaping, Workstream 2).
 *
 * The sphere-marks function gains a packed GET form on
 * both roads (?format=packed): the feed in the tiny-mark
 * language's text form, in the bench's lawful shape (the
 * bench proof of Dec 12, 2026, Load 2): prose in the
 * stream (topic as title, words as body), the reference
 * line (day, colour, image) whole in a data record's D:
 * block. The laws pinned here:
 *  - the JS codec is byte-identical to the office's
 *    Python codec on the standing fixtures: the golden
 *    bodies below were struck by the Python itself, and
 *    the bank-screen 999 mark's store is the bench's own
 *    351-byte store, byte for byte;
 *  - function-encode then client-decode round-trips the
 *    999 mark and a synthetic house feed whole: prose
 *    canonical-exact, the reference line byte-exact;
 *  - the no-param GET is the plain read, unchanged; POST
 *    is unchanged, format parameter or not;
 *  - the keeper packed read keeps the keeper key's
 *    discipline: wrong key 403 before any packing;
 *  - an unknown feed is still 400, an unknown format is
 *    400, and a tampered packed payload is refused whole
 *    by the client module.
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { pathToFileURL } = require("node:url");

const ROOT = path.resolve(__dirname, "..");
const HOUSE_KEY = "house-packed-key";
const KEEPER_KEY = "keeper-packed-key";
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

/* The golden packed bodies, struck by the office's Python
 * codec (tinymarks.py, stamp aab97673) over the lawful
 * shape: the function's encoder must reproduce them byte
 * for byte, and the client must decode them whole. */
const GOLD_KEEPER_999 = "SPHERE-MARKS-TM: tm-1 · dict: aab97673 · road: keeper · writtenAt: 2026-12-09T16:55:00.000Z · check: 7135b120\nTM: tm-1 · dict: aab97673\n@mark-236 ~F\nT 5d5V1xa3Ul055gC4H0Gm#9#0Bd-gC'numerolog`.'Thats`#999#2kFS5M85vD+Aa#2#''`1b.\nS 5gX-5inK5wR\nB 5d5V1xa3Ul055gC4H0Gm#9#0Bd-gC'numerolog`.'Thats`#999#2kFS5M85vD+Aa#2#''`1b.\n\nTM: tm-1 · dict: aab97673\n@mark-236-ref ~F\nT 5hN#236#2M\nS 5gX-5inK5wR\nD 'day 236 · color #FFD35C · image 2026-12-09-bank-screen-999.jpg`\n";
const GOLD_HOUSE = "SPHERE-MARKS-TM: tm-1 · dict: aab97673 · road: house · writtenAt: 2026-12-05T11:30:00.000Z · check: ad2e7eaa\nTM: tm-1 · dict: aab97673\n@mark-238 ~F\nT 5nI1e\nS 5gX-5in0R5wR\n\nTM: tm-1 · dict: aab97673\n@mark-238-ref ~F\nT 5hN#238#2M\nS 5gX-5in0R5wR\nD 'day 238 · color #FF8A5C`\n\nTM: tm-1 · dict: aab97673\n@mark-238-2 ~F\nT 'Supper`Va^H\nS 5gX-5in0R5wR\n\nTM: tm-1 · dict: aab97673\n@mark-238-2-ref ~F\nT 5hN#238#2M\nS 5gX-5in0R5wR\nD 'day 238 · color #5CC8FF`\n\nTM: tm-1 · dict: aab97673\n@mark-240 ~F\nT P^0r2t,3R5kx'!`\nS 5gX-5in0R5wR\n\nTM: tm-1 · dict: aab97673\n@mark-240-ref ~F\nT 5hN#240#2M\nS 5gX-5in0R5wR\nD 'day 240 · color #8AFF5C`\n";
const GOLD_KEEPER2 = "SPHERE-MARKS-TM: tm-1 · dict: aab97673 · road: keeper · writtenAt: 2026-12-10T09:00:00.000Z · check: be7bdf9f\nTM: tm-1 · dict: aab97673\n@mark-236 ~F\nT 5d5V1xa3Ul055gC4H0Gm#9#0Bd-gC'numerolog`.'Thats`#999#2kFS5M85vD+Aa#2#''`1b.\nS 5gX-5inK5wR\nB 5d5V1xa3Ul055gC4H0Gm#9#0Bd-gC'numerolog`.'Thats`#999#2kFS5M85vD+Aa#2#''`1b.\n\nTM: tm-1 · dict: aab97673\n@mark-236-ref ~F\nT 5hN#236#2M\nS 5gX-5inK5wR\nD 'day 236 · color #FFD35C · image 2026-12-09-bank-screen-999.jpg`\n\nTM: tm-1 · dict: aab97673\n@mark-236-2 ~F\nT 2Q5hN,y0r\nS 5gX-5inK5wR\nB aK5eaM0n5eO,+0e5vza4R5R11c.\n\nTM: tm-1 · dict: aab97673\n@mark-236-2-ref ~F\nT 5hN#236#2M\nS 5gX-5inK5wR\nD 'day 236 · color #5CC8FF · image `\n";

const HOUSE_FEED = {
  writtenAt: "2026-12-05T11:30:00Z",
  marks: [
    { day: 238, topic: "Fence work", color: "#FF8A5C" },
    { day: 238, topic: "Supper at the Hearth", color: "#5CC8FF" },
    { day: 240, topic: "Pattern Day count, checked twice!", color: "#8AFF5C" }
  ]
};
const HOUSE_FEED_STORED = {
  writtenAt: "2026-12-05T11:30:00.000Z",
  marks: HOUSE_FEED.marks
};

/* The bench store double, the keeper battery's own road:
 * a temp dir carrying an @netlify/blobs stand-in, into
 * which the real function file is copied, with its lib
 * module beside it in the same relative place, so the
 * function's own bytes run unmodified. */
let bench = null;
async function handler() {
  if (bench) return bench.handler;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "marks-packed-bench-"));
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
  fs.mkdirSync(path.join(dir, "lib"), { recursive: true });
  fs.copyFileSync(
    path.join(ROOT, "netlify/functions/lib/sphere-marks-tinymark.mjs"),
    path.join(dir, "lib", "sphere-marks-tinymark.mjs"));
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

test("the codec port stands at the office stamp, both ends", async () => {
  const lib = await import(
    path.join(ROOT, "netlify/functions/lib/sphere-marks-tinymark.mjs"));
  const client = require("../docs/assets/js/sphere-marks-packed.js");
  assert.equal(lib.TINYMARK_STAMP, "aab97673");
  assert.equal(client.stamp, "aab97673");
  assert.equal(typeof client.decodePacked, "function");
});

test("the encoder reproduces the Python's golden bodies byte for byte", async () => {
  const lib = await import(
    path.join(ROOT, "netlify/functions/lib/sphere-marks-tinymark.mjs"));
  const keeperFeed = {
    writtenAt: "2026-12-09T16:55:00.000Z",
    marks: [MARK_999]
  };
  const body = lib.encodeFeedPacked(keeperFeed, "keeper");
  assert.equal(body, GOLD_KEEPER_999);
  // The store under the framing header is the bench's own
  // measure: 351 bytes for the one real mark, as the bench
  // proof's Load 2 records it.
  const store = body.slice(body.indexOf("\n") + 1);
  assert.equal(Buffer.byteLength(store, "utf8"), 351);
  assert.equal(lib.encodeFeedPacked(HOUSE_FEED_STORED, "house"), GOLD_HOUSE);
  const keeper2 = {
    writtenAt: "2026-12-10T09:00:00.000Z",
    marks: [
      MARK_999,
      {
        day: 236,
        topic: "Second mark, same day",
        words: "The keeper wrote more words here, and they ride the body stream whole.",
        image: "",
        color: "#5CC8FF"
      }
    ]
  };
  assert.equal(lib.encodeFeedPacked(keeper2, "keeper"), GOLD_KEEPER2);
});

test("the 999 mark round-trips function-encode to client-decode whole", async () => {
  const handle = await handler();
  bench.reset();
  const client = require("../docs/assets/js/sphere-marks-packed.js");
  const post = await handle(req(BASE + "?feed=keeper", {
    method: "POST",
    key: KEEPER_KEY,
    body: { writtenAt: "2026-12-09T16:55:00Z", marks: [MARK_999] }
  }));
  assert.equal(post.status, 200);
  const res = await handle(req(BASE + "?feed=keeper&format=packed", {
    key: KEEPER_KEY
  }));
  assert.equal(res.status, 200);
  assert.match(res.headers.get("content-type"), /text\/plain/);
  assert.equal(res.headers.get("x-sphere-marks-format"), "tinymark-text tm-1");
  const body = await res.text();
  assert.equal(body, GOLD_KEEPER_999);
  const back = client.decodePacked(body);
  assert.equal(back.writtenAt, "2026-12-09T16:55:00.000Z");
  assert.equal(back.marks.length, 1);
  // Prose canonical-exact: the decoded sentence is the
  // Python canonical rendering of Aaron's sentence (the
  // number bond renders "2's" as "2' s", exactly as the
  // office codec renders it), and the reference line is
  // byte-exact: day, colour, and image all exact.
  assert.deepEqual(back.marks[0], {
    day: 236,
    topic: "Look at how the things in each account add up to 9 when doing it numerolog. Thats 999 right on my bank screen and all the 2' s.",
    words: "Look at how the things in each account add up to 9 when doing it numerolog. Thats 999 right on my bank screen and all the 2' s.",
    image: "2026-12-09-bank-screen-999.jpg",
    color: "#FFD35C"
  });
  assert.equal(back.marks[0].topic, client.canonical(WORDS_999));
  assert.equal(back.marks[0].words, client.canonical(WORDS_999));
});

test("a synthetic house feed round-trips, and the plain read is unchanged", async () => {
  const handle = await handler();
  bench.reset();
  const client = require("../docs/assets/js/sphere-marks-packed.js");
  const post = await handle(req(BASE, {
    method: "POST",
    key: HOUSE_KEY,
    body: HOUSE_FEED
  }));
  assert.equal(post.status, 200);

  const packedRes = await handle(req(BASE + "?format=packed"));
  assert.equal(packedRes.status, 200);
  const packedBody = await packedRes.text();
  assert.equal(packedBody, GOLD_HOUSE);
  assert.deepEqual(client.decodePacked(packedBody), HOUSE_FEED_STORED);

  // The no-param GET is the plain read, byte-identical in
  // behaviour: same JSON, same content type.
  const plainRes = await handle(req(BASE));
  assert.equal(plainRes.status, 200);
  assert.match(plainRes.headers.get("content-type"), /application\/json/);
  assert.deepEqual(await plainRes.json(), HOUSE_FEED_STORED);

  // POST ignores the format parameter entirely.
  bench.reset();
  const postPacked = await handle(req(BASE + "?format=packed", {
    method: "POST",
    key: HOUSE_KEY,
    body: HOUSE_FEED
  }));
  assert.equal(postPacked.status, 200);
  assert.match(postPacked.headers.get("content-type"), /application\/json/);
  assert.deepEqual(await postPacked.json(), {
    ok: true,
    marks: 3,
    writtenAt: "2026-12-05T11:30:00.000Z"
  });
});

test("key discipline and refusals stand on the packed road", async () => {
  const handle = await handler();
  bench.reset();
  // Wrong keeper key on a packed read: 403, before packing.
  const wrong = await handle(req(BASE + "?feed=keeper&format=packed", {
    key: "not-the-keeper-key"
  }));
  assert.equal(wrong.status, 403);
  // The house key does not unlock the keeper packed read.
  const houseKey = await handle(req(BASE + "?feed=keeper&format=packed", {
    key: HOUSE_KEY
  }));
  assert.equal(houseKey.status, 403);
  // Unknown feed: 400, packed or not.
  const badFeed = await handle(req(BASE + "?feed=bogus&format=packed"));
  assert.equal(badFeed.status, 400);
  // Unknown format: 400 on both roads (the keeper's after
  // its key has matched, in the standing order).
  const badFormat = await handle(req(BASE + "?format=bogus"));
  assert.equal(badFormat.status, 400);
  const badKeeperFormat = await handle(
    req(BASE + "?feed=keeper&format=bogus", { key: KEEPER_KEY }));
  assert.equal(badKeeperFormat.status, 400);
  // No host keeper key: the packed read fails closed 503.
  const saved = process.env.SPHERE_KEEPER_KEY;
  delete process.env.SPHERE_KEEPER_KEY;
  try {
    const noKey = await handle(req(BASE + "?feed=keeper&format=packed", {
      key: KEEPER_KEY
    }));
    assert.equal(noKey.status, 503);
  } finally {
    process.env.SPHERE_KEEPER_KEY = saved;
  }
});

test("empty feeds pack to an empty store and decode to an empty feed", async () => {
  const handle = await handler();
  bench.reset();
  const client = require("../docs/assets/js/sphere-marks-packed.js");
  const house = await handle(req(BASE + "?format=packed"));
  assert.equal(house.status, 200);
  assert.deepEqual(client.decodePacked(await house.text()), {
    writtenAt: null,
    marks: []
  });
  const keeper = await handle(req(BASE + "?feed=keeper&format=packed", {
    key: KEEPER_KEY
  }));
  assert.equal(keeper.status, 200);
  assert.deepEqual(client.decodePacked(await keeper.text()), {
    writtenAt: null,
    marks: []
  });
});

test("a tampered packed payload is refused whole by the client", async () => {
  const client = require("../docs/assets/js/sphere-marks-packed.js");
  const good = GOLD_KEEPER_999;
  assert.equal(client.decodePacked(good).marks.length, 1);
  // A flip inside the store text: the check no longer holds.
  const at = good.indexOf("D '") + 10;
  const flipped = good.slice(0, at) +
    (good[at] === "A" ? "B" : "A") + good.slice(at + 1);
  assert.throws(() => client.decodePacked(flipped), /refused whole/);
  // A flip in the framing stamp.
  const stampAt = good.indexOf("aab97673");
  const badStamp = good.slice(0, stampAt) + "b" + good.slice(stampAt + 1);
  assert.throws(() => client.decodePacked(badStamp), /refused whole/);
  // A flip in a prose stream.
  const proseAt = good.indexOf("T ") + 4;
  const badProse = good.slice(0, proseAt) +
    (good[proseAt] === "z" ? "q" : "z") + good.slice(proseAt + 1);
  assert.throws(() => client.decodePacked(badProse), /refused whole/);
  // Plain JSON is not a packed feed.
  assert.throws(
    () => client.decodePacked(JSON.stringify({ writtenAt: null, marks: [] })),
    /refused whole/);
});
