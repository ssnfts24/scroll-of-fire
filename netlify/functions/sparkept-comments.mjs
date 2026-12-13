"use strict";
/*
 * The Sparkept page's comments function face (Dec 12, 2026).
 *
 * GET answers the standing comments, in the open, newest
 * first. POST { action: "post", name, words, door } leaves
 * one comment. POST { action: "remove", id } is the
 * keeper's takedown, answering only to the house key in
 * the x-sparkept-house-key header against
 * SPARKEPT_HOUSE_KEY, failing closed, in the house manner
 * of spatt-waitlist.mjs: without the key set on this host
 * the removal road is not switched on, and with the wrong
 * key it refuses.
 *
 * Storage: the Netlify Blobs store "sparkept-comments".
 * The comments' logic stands whole in the core module
 * (lib/sparkept-comments-core.mjs), which the site tests
 * run unchanged against the double.
 *
 * No CORS: this door is called by the house's own page
 * only, so it opens to no other origin.
 */

import { getStore } from "@netlify/blobs";
import { createHash, timingSafeEqual } from "node:crypto";
import { handleComments } from "./lib/sparkept-comments-core.mjs";

/* A constant-time key comparison (site security hardening,
 * Dec 9, 2026), in the house manner of spark-house's
 * houseKeyMatches: both sides are hashed first, so the
 * digests compared are always the same length and neither
 * timing nor length can worry the key out of the door a
 * byte at a time. A missing key on either side never
 * matches. */
function keyMatches(offered, expected) {
  if (!offered || !expected) return false;
  const a = createHash("sha256").update(String(offered), "utf8").digest();
  const b = createHash("sha256").update(String(expected), "utf8").digest();
  return timingSafeEqual(a, b);
}

function json(status, obj) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
}

function blobsStore() {
  const store = getStore({ name: "sparkept-comments", consistency: "strong" });
  return {
    async getText(key) { return await store.get(key, { type: "text" }); },
    async setText(key, value) { await store.set(key, String(value)); },
    async getJSON(key) { return await store.get(key, { type: "json" }); },
    async setJSON(key, value) { await store.setJSON(key, value); },
  };
}

export default async function handler(req) {
  const store = blobsStore();

  if (req.method === "GET") {
    try {
      const out = await handleComments(store, "list", {}, {});
      return json(out.status, out.json);
    } catch (err) {
      return json(500, { ok: false, error: "the comments stumbled; nothing was changed" });
    }
  }
  if (req.method !== "POST") return json(405, { ok: false, error: "method not allowed" });

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") return json(400, { ok: false, error: "the request body must be a JSON object" });
  const action = String(body.action || "");

  let houseKeyOk = false;
  if (action === "remove") {
    const expected = process.env.SPARKEPT_HOUSE_KEY;
    if (!expected) return json(503, { ok: false, error: "the removal road is not switched on yet" });
    houseKeyOk = keyMatches(req.headers.get("x-sparkept-house-key"), expected);
  }

  const ip = req.headers.get("x-nf-client-connection-ip")
    || (req.headers.get("x-forwarded-for") || "").split(",")[0].trim()
    || "";

  try {
    const out = await handleComments(store, action, body, {
      houseKeyOk, at: new Date().toISOString(), ip,
    });
    return json(out.status, out.json);
  } catch (err) {
    return json(500, { ok: false, error: "the comments stumbled; nothing was changed" });
  }
}
