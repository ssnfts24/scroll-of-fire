"use strict";
/*
 * The Farm Board's function face (Dec 14, 2026).
 *
 * Aaron's commission (Dec 14, 2026, voice call): a shared
 * household page for the farm — Aaron, Dan, Tanya, and
 * Irene — holding a shared calendar and other shared
 * things, "really easy to understand, make it complex but
 * very simplified," and his door ruling the same call:
 * "make sure the page is only accessible through the
 * email." So this face carries the email-link door and
 * nothing else: no shared word, no accounts, no passwords.
 *
 * GET answers the public standing (whether the board
 * stands opened, and whether its letter road stands —
 * nothing private). POST { action, ... } carries the
 * door and the board: "request-link" and "redeem" at the
 * door; "board", the calendar, the notes, the list, the
 * household list, "resend-link", and "sign-out" inside,
 * each gated by the phone's device token, which rides in
 * the body as deviceToken and is handed to the core as
 * context, never logged and never stored raw anywhere.
 *
 * The board's whole logic stands in the core module
 * (lib/farm-board-core.mjs), which the site tests run
 * unchanged against the double. The letter road stands in
 * lib/farm-board-mailer.mjs: SMTP read from environment
 * names only (FARM_MAIL_HOST, FARM_MAIL_USER,
 * FARM_MAIL_PASS, with FARM_MAIL_PORT and FARM_MAIL_FROM
 * optional), set by Aaron in this host's settings — his
 * one paste for this surface. With any standing name
 * absent the mailer stands unconfigured and the door
 * answers plainly that nothing was sent: fail-closed.
 *
 * Storage: the Netlify Blobs store "farm-board" — this
 * board's own, behind this face only.
 *
 * No CORS: this door is called by the house's own page
 * only, so it opens to no other origin.
 */

import { getStore } from "@netlify/blobs";
import { handleFarm } from "./lib/farm-board-core.mjs";
import { createFarmMailer, mailerForCore } from "./lib/farm-board-mailer.mjs";

function json(status, obj) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
}

function blobsStore() {
  const store = getStore({ name: "farm-board", consistency: "strong" });
  return {
    async getText(key) { return await store.get(key, { type: "text" }); },
    async setText(key, value) { await store.set(key, String(value)); },
    async getJSON(key) { return await store.get(key, { type: "json" }); },
    async setJSON(key, value) { await store.setJSON(key, value); },
  };
}

export default async function handler(req) {
  const store = blobsStore();
  const mailer = mailerForCore(createFarmMailer(process.env));
  const siteUrl = new URL(req.url).origin;

  if (req.method === "GET") {
    try {
      const out = await handleFarm(store, "standing", {}, { mailer, siteUrl });
      return json(out.status, out.json);
    } catch (err) {
      return json(500, { ok: false, error: "the board stumbled; nothing was changed" });
    }
  }
  if (req.method !== "POST") return json(405, { ok: false, error: "method not allowed" });

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") return json(400, { ok: false, error: "the request body must be a JSON object" });
  const action = String(body.action || "");

  const ip = req.headers.get("x-nf-client-connection-ip")
    || (req.headers.get("x-forwarded-for") || "").split(",")[0].trim()
    || "";

  try {
    const out = await handleFarm(store, action, body, {
      mailer,
      siteUrl,
      at: new Date().toISOString(),
      ip,
      deviceToken: typeof body.deviceToken === "string" ? body.deviceToken : "",
    });
    return json(out.status, out.json);
  } catch (err) {
    return json(500, { ok: false, error: "the board stumbled; nothing was changed" });
  }
}
