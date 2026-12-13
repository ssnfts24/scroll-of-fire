"use strict";
/*
 * The Sparkept page's comments core (Dec 12, 2026).
 *
 * Aaron's word (Dec 12, 2026, 16:13 PST): "Comments where
 * applicable." On the Sparkept page, a visitor can answer
 * the tester call in public: a question, a raised hand, a
 * word about the app. No visitor account stands on this
 * road: a name and the words are all it asks.
 *
 * No public comments machinery stood on the site before
 * this; the road is built in the standing shapes of the
 * SPATT founding wait list (the core, the injected store,
 * the double beside it): a honeypot a human never fills,
 * shape caps on both fields, and a rate fence per
 * connection counted by a hash of the connection's
 * address, which is itself never kept.
 *
 * The guard, in plain words: links cannot ride a comment
 * (a comment carrying one is refused whole and stores
 * nothing), and the keeper can take any comment down. The
 * removal road answers only to the house key for this
 * surface (SPARKEPT_HOUSE_KEY, checked by the function
 * face, failing closed), in the house manner of the wait
 * list's readout.
 *
 * What stands is capped: the newest COMMENTS_STANDING_CAP
 * comments are kept, and the page is handed the newest
 * COMMENTS_SHOWN_CAP. A comment is exactly four fields:
 * id, name, words, at. Nothing else is stored.
 */

import { createHash } from "node:crypto";

export const COMMENT_NAME_MAX = 40;
export const COMMENT_WORDS_MAX = 600;
export const COMMENT_WORDS_MIN = 2;
export const COMMENTS_STANDING_CAP = 200;
export const COMMENTS_SHOWN_CAP = 100;
export const COMMENT_RATE_MAX = 5;          /* posts per connection per window */
export const COMMENT_RATE_WINDOW_MS = 60 * 60 * 1000;

const LIST_KEY = "comments";
const FENCE_KEY = "fence";
const LINK_SHAPE = /https?:\/\/|www\./i;

export function hashConnection(ip) {
  return createHash("sha256").update("sparkept-comments:" + String(ip || "")).digest("hex").slice(0, 24);
}

export function normaliseCommentName(raw) {
  if (typeof raw !== "string") return null;
  const name = raw.replace(/\s+/g, " ").trim();
  if (name.length === 0 || name.length > COMMENT_NAME_MAX) return null;
  return name;
}

export function normaliseCommentWords(raw) {
  if (typeof raw !== "string") return null;
  const words = raw.replace(/\s+/g, " ").trim();
  if (words.length < COMMENT_WORDS_MIN || words.length > COMMENT_WORDS_MAX) return null;
  return words;
}

function commentId(at, name, words) {
  return createHash("sha256").update(at + "|" + name + "|" + words).digest("hex").slice(0, 16);
}

async function readComments(store) {
  const list = await store.getJSON(LIST_KEY);
  return Array.isArray(list) ? list : [];
}

async function readFence(store) {
  const fence = await store.getJSON(FENCE_KEY);
  return fence && typeof fence === "object" && !Array.isArray(fence) ? fence : {};
}

/** The public read: the standing comments, newest first. */
export async function listComments(store) {
  const list = await readComments(store);
  const shown = list.slice(-COMMENTS_SHOWN_CAP).reverse()
    .map((c) => ({ id: c.id, name: c.name, words: c.words, at: c.at }));
  return { status: 200, json: { ok: true, comments: shown, count: list.length } };
}

/**
 * One comment. body: { name, words, door } — "door" is the
 * honeypot: a field the page hides from humans. Outcomes
 * are named results carrying the words the page shows.
 */
export async function postComment(store, body, ctx) {
  const at = (ctx && ctx.at) || new Date().toISOString();

  /* The honeypot: answered as a comment, stored as nothing. */
  if (body && typeof body.door === "string" && body.door.trim() !== "") {
    return { status: 200, json: { ok: true, fenced: true,
      words: "Your comment stands below. Thank you for answering the call." } };
  }

  const rawName = body && body.name;
  const rawWords = body && body.words;
  if ((typeof rawName === "string" && LINK_SHAPE.test(rawName))
      || (typeof rawWords === "string" && LINK_SHAPE.test(rawWords))) {
    return { status: 400, json: { ok: false, reason: "link",
      words: "Comments cannot carry links. Nothing was stored." } };
  }

  const name = normaliseCommentName(rawName);
  if (!name) {
    return { status: 400, json: { ok: false, reason: "name-shape",
      words: "Leave the name you go by, in a short form. Nothing was stored." } };
  }
  const words = normaliseCommentWords(rawWords);
  if (!words) {
    return { status: 400, json: { ok: false, reason: "words-shape",
      words: "Leave a few words, up to " + COMMENT_WORDS_MAX + " characters. Nothing was stored." } };
  }

  /* The rate fence: counted by the connection's hash. */
  const fence = await readFence(store);
  const hash = hashConnection(ctx && ctx.ip);
  const now = Date.parse(at);
  const recent = (Array.isArray(fence[hash]) ? fence[hash] : [])
    .filter((t) => Number.isFinite(t) && now - t < COMMENT_RATE_WINDOW_MS);
  if (recent.length >= COMMENT_RATE_MAX) {
    return { status: 429, json: { ok: false, reason: "rate",
      words: "That is enough comments from this connection for the hour. Nothing was stored." } };
  }
  recent.push(now);
  fence[hash] = recent;
  await store.setJSON(FENCE_KEY, fence);

  const comment = { id: commentId(at, name, words), name, words, at };
  const list = await readComments(store);
  list.push(comment);
  while (list.length > COMMENTS_STANDING_CAP) list.shift();
  await store.setJSON(LIST_KEY, list);

  return { status: 200, json: { ok: true, comment,
    words: "Your comment stands below. Thank you for answering the call." } };
}

/**
 * The keeper's removal. The function face checks the house
 * key and passes houseKeyOk; without it, this road shows
 * nothing and moves nothing.
 */
export async function removeComment(store, body, ctx) {
  if (!ctx || !ctx.houseKeyOk) {
    return { status: 403, json: { ok: false, reason: "house-key",
      words: "The removal road answers to the keeper's house key only." } };
  }
  const id = body && typeof body.id === "string" ? body.id.trim() : "";
  if (!id) {
    return { status: 400, json: { ok: false, reason: "id-shape",
      words: "Name the comment to take down, by its id." } };
  }
  const list = await readComments(store);
  const next = list.filter((c) => c.id !== id);
  if (next.length === list.length) {
    return { status: 404, json: { ok: false, reason: "not-standing",
      words: "No comment with that id stands here." } };
  }
  await store.setJSON(LIST_KEY, next);
  return { status: 200, json: { ok: true, removed: id,
    words: "That comment is down. The rest stand as they were." } };
}

export async function handleComments(store, action, body, ctx) {
  switch (action) {
    case "list": return listComments(store);
    case "post": return postComment(store, body || {}, ctx || {});
    case "remove": return removeComment(store, body || {}, ctx || {});
    default:
      return { status: 400, json: { ok: false, reason: "action",
        words: "That is not a road this door carries." } };
  }
}
