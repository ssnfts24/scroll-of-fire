"use strict";
/*
 * The Sparkept page's comments (Dec 12, 2026): Aaron's
 * rulings pinned here:
 *  - a visitor answers the tester call in public with a
 *    name and words only; no account stands on this road;
 *  - a comment stands and is read back, newest first, with
 *    exactly its four fields;
 *  - the guard: a filled honeypot is answered as a comment
 *    and stores nothing; a comment carrying a link is
 *    refused whole; over-cap and under-length words are
 *    refused; the rate fence stops a flooding connection,
 *    counted by a hash that never keeps the address;
 *  - the keeper's removal answers only behind the house
 *    key for this surface: without it nothing moves, with
 *    it the named comment comes down and the rest stand.
 */

import { test } from "node:test";
import assert from "node:assert/strict";

const core = await import("../netlify/functions/lib/sparkept-comments-core.mjs");
const { createCommentsDouble } = await import("../netlify/functions/lib/sparkept-comments-store-double.mjs");

const AT = "2026-12-12T16:30:00.000Z";
const CTX = { houseKeyOk: true, at: AT, ip: "203.0.113.7" };
const NOKEY = { houseKeyOk: false, at: AT, ip: "203.0.113.7" };

test("a comment stands and is read back, newest first", async () => {
  const store = createCommentsDouble();
  const r1 = await core.handleComments(store, "post",
    { name: "Marta", words: "A hand raised here. I would test the vault." }, CTX);
  assert.equal(r1.status, 200);
  assert.equal(r1.json.ok, true);
  const r2 = await core.handleComments(store, "post",
    { name: "Tomas", words: "Does the backup really travel with me?" },
    { ...CTX, at: "2026-12-12T16:31:00.000Z" });
  assert.equal(r2.json.ok, true);

  const out = await core.handleComments(store, "list", {}, CTX);
  assert.equal(out.json.count, 2);
  assert.equal(out.json.comments[0].name, "Tomas");
  assert.equal(out.json.comments[1].name, "Marta");
  assert.deepEqual(Object.keys(out.json.comments[0]).sort(), ["at", "id", "name", "words"]);
});

test("the honeypot is answered as a comment and stores nothing", async () => {
  const store = createCommentsDouble();
  const r = await core.handleComments(store, "post",
    { name: "Bot", words: "A fine comment.", door: "filled by no human" }, CTX);
  assert.equal(r.status, 200);
  assert.equal(r.json.ok, true);
  assert.equal(r.json.fenced, true);
  const out = await core.handleComments(store, "list", {}, CTX);
  assert.equal(out.json.count, 0);
});

test("a comment carrying a link is refused whole", async () => {
  const store = createCommentsDouble();
  for (const words of ["See https://example.com for more", "Visit www.example.com today"]) {
    const r = await core.handleComments(store, "post", { name: "Marta", words }, CTX);
    assert.equal(r.status, 400);
    assert.equal(r.json.reason, "link");
  }
  const out = await core.handleComments(store, "list", {}, CTX);
  assert.equal(out.json.count, 0);
});

test("shape caps refuse what does not fit", async () => {
  const store = createCommentsDouble();
  const longName = await core.handleComments(store, "post",
    { name: "N".repeat(core.COMMENT_NAME_MAX + 1), words: "A word about the app." }, CTX);
  assert.equal(longName.json.reason, "name-shape");
  const longWords = await core.handleComments(store, "post",
    { name: "Marta", words: "w".repeat(core.COMMENT_WORDS_MAX + 1) }, CTX);
  assert.equal(longWords.json.reason, "words-shape");
  const shortWords = await core.handleComments(store, "post",
    { name: "Marta", words: "x" }, CTX);
  assert.equal(shortWords.json.reason, "words-shape");
  const out = await core.handleComments(store, "list", {}, CTX);
  assert.equal(out.json.count, 0);
});

test("the rate fence stops a flooding connection", async () => {
  const store = createCommentsDouble();
  for (let i = 0; i < core.COMMENT_RATE_MAX; i++) {
    const r = await core.handleComments(store, "post",
      { name: "Marta", words: "Comment number " + i + " stands." }, CTX);
    assert.equal(r.json.ok, true);
  }
  const over = await core.handleComments(store, "post",
    { name: "Marta", words: "One comment too many." }, CTX);
  assert.equal(over.status, 429);
  assert.equal(over.json.reason, "rate");
  /* The fence keeps a hash, never the address itself. */
  const fence = store._jsons.get("fence");
  assert.ok(fence && !JSON.stringify(fence).includes("203.0.113.7"));
});

test("removal answers only behind the house key", async () => {
  const store = createCommentsDouble();
  const r = await core.handleComments(store, "post",
    { name: "Marta", words: "A hand raised here." }, CTX);
  const id = r.json.comment.id;

  const refused = await core.handleComments(store, "remove", { id }, NOKEY);
  assert.equal(refused.status, 403);
  let out = await core.handleComments(store, "list", {}, CTX);
  assert.equal(out.json.count, 1);

  const missing = await core.handleComments(store, "remove", { id: "no-such-id" }, CTX);
  assert.equal(missing.status, 404);

  const removed = await core.handleComments(store, "remove", { id }, CTX);
  assert.equal(removed.status, 200);
  assert.equal(removed.json.removed, id);
  out = await core.handleComments(store, "list", {}, CTX);
  assert.equal(out.json.count, 0);
});

test("the standing list is capped and the oldest fall away", async () => {
  const store = createCommentsDouble();
  const total = core.COMMENTS_STANDING_CAP + 5;
  for (let i = 0; i < total; i++) {
    await core.handleComments(store, "post",
      { name: "Keeper " + i, words: "Word number " + i + " stands here." },
      { ...CTX, ip: "203.0.113." + (i % 250), at: new Date(Date.parse(AT) + i * 1000).toISOString() });
  }
  const out = await core.handleComments(store, "list", {}, CTX);
  assert.equal(out.json.count, core.COMMENTS_STANDING_CAP);
  assert.equal(out.json.comments.length, core.COMMENTS_SHOWN_CAP);
  assert.equal(out.json.comments[0].name, "Keeper " + (total - 1));
});

test("an unknown action is refused plainly", async () => {
  const store = createCommentsDouble();
  const r = await core.handleComments(store, "dance", {}, CTX);
  assert.equal(r.status, 400);
  assert.equal(r.json.reason, "action");
});
