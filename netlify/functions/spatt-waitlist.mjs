"use strict";
/*
 * The SPATT founding wait list's function face (Dec 7, 2026).
 *
 * POST { action: "join", name, email, door } raises one
 * founding hand from SPATT's page. POST { action: "claim",
 * email, door } is the tester claim (Dec 12, 2026, 18:19
 * PST): email only, the "Become a tester" button's road —
 * it takes a seat while seats stand open and answers
 * closed, storing nothing, when they stand filled.
 * POST { action: "list" }
 * is Aaron's readout, answering only to the house key in
 * the x-spatt-house-key header against SPATT_HOUSE_KEY,
 * failing closed, in the house manner of spatt-host.mjs.
 * POST { action: "standing" } is the public count (Dec 12,
 * 2026): how many stand signed up and how many of the
 * thirteen tester seats stand left — counts only, no key,
 * no names. A plain GET answers the seat's standing in
 * words and never the list.
 *
 * Storage: the Netlify Blobs store "spatt-waitlist", in the
 * SPATT keeping. The list's logic stands whole in the core
 * module (lib/spatt-waitlist-core.mjs), which the site tests
 * run unchanged against the double.
 *
 * No CORS: this door is called by the house's own pages
 * only (SPATT's page joins; the keeper readout reads), so
 * it opens to no other origin.
 */

import { getStore } from "@netlify/blobs";
import { createHash, timingSafeEqual } from "node:crypto";
import { handleWaitlist } from "./lib/spatt-waitlist-core.mjs";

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
  const store = getStore({ name: "spatt-waitlist", consistency: "strong" });
  return {
    async getText(key) { return await store.get(key, { type: "text" }); },
    async setText(key, value) { await store.set(key, String(value)); },
    async getJSON(key) { return await store.get(key, { type: "json" }); },
    async setJSON(key, value) { await store.setJSON(key, value); },
  };
}

export default async function handler(req) {
  if (req.method === "GET") {
    return json(200, {
      ok: true,
      seat: "spatt-waitlist",
      words: "The sign-up list stands here. POST an email to claim a tester seat, or a name and an email to sign up: the first thirteen are the testers. The list itself is read only by Aaron, behind the house key, and is never sold or shared.",
    });
  }
  if (req.method !== "POST") return json(405, { ok: false, error: "method not allowed" });

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") return json(400, { ok: false, error: "the request body must be a JSON object" });
  const action = String(body.action || "");

  let houseKeyOk = false;
  if (action === "list") {
    const expected = process.env.SPATT_HOUSE_KEY;
    if (!expected) return json(503, { ok: false, error: "the list's readout is not switched on yet" });
    houseKeyOk = keyMatches(req.headers.get("x-spatt-house-key"), expected);
  }

  const ip = req.headers.get("x-nf-client-connection-ip")
    || (req.headers.get("x-forwarded-for") || "").split(",")[0].trim()
    || "";

  try {
    const out = await handleWaitlist(blobsStore(), action, body, {
      houseKeyOk, at: new Date().toISOString(), ip,
    });
    return json(out.status, out.json);
  } catch (err) {
    return json(500, { ok: false, error: "the list stumbled; nothing was changed" });
  }
}
