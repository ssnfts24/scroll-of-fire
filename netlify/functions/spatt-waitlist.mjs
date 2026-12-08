"use strict";
/*
 * The SPATT founding wait list's function face (Dec 7, 2026).
 *
 * POST { action: "join", name, email, door } raises one
 * founding hand from SPATT's page. POST { action: "list" }
 * is Aaron's readout, answering only to the house key in
 * the x-spatt-house-key header against SPATT_HOUSE_KEY,
 * failing closed, in the house manner of spatt-host.mjs.
 * A plain GET answers the seat's standing in words and
 * never the list.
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
import { handleWaitlist } from "./lib/spatt-waitlist-core.mjs";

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
      words: "The founding list stands here. POST a name and an email to raise a founding hand; the list itself is read only by Aaron, behind the house key, and is never sold or shared.",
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
    houseKeyOk = req.headers.get("x-spatt-house-key") === expected;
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
