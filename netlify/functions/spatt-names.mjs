"use strict";
/*
 * The name-selling door (Dec 9, 2026 — the own-name
 * road, stage two): the receiving function for SPATT's
 * house-sold domain names. The app sends a check, a buy,
 * a status ask, a renewal, an attach, an email ask, or
 * the start of a leaving, carrying the shop's publish
 * key in the x-spatt-key header — the same credential
 * the hosted-shop gate keeps, hashed the moment it
 * arrives, never kept or logged in plain text.
 *
 * THE STANDING (the webhook): a name's truth arrives
 * ONLY from a verified Stripe webhook under this
 * function's OWN secret (STRIPE_SPATT_NAMES_WEBHOOK_
 * SECRET — one secret per function, the standing law).
 * The handler's first act on a webhook-shaped delivery
 * is the signature verdict; a failed verdict refuses
 * the event whole and writes nothing. Payment confirmed
 * first, registration after — the core's order, pinned.
 *
 * Storage: the Netlify Blobs store "spatt-hosted", the
 * gate's own store — the name keeping stands beside the
 * shop record it extends, and every step is written to
 * the same governor's log Aaron reads at the gate.
 *
 * Aaron's keys (the reseller's, Cloudflare's, this
 * door's webhook secret) are plugged into the
 * environment by his hand; until they stand, the door
 * answers its named unconfigured lines and sells
 * nothing (the context law stands over the till too: a
 * copy of the site never charges).
 */

import { getStore } from "@netlify/blobs";
import { verifyWebhook } from "./lib/stripe-core.mjs";
import {
  handleNames, applyNamesStripeEvent, NAMES_WEBHOOK_SECRET_ENV,
} from "./lib/spatt-names-core.mjs";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, X-Spatt-Key",
  "Access-Control-Max-Age": "86400",
};

function json(status, obj) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...CORS },
  });
}

function blobsStore() {
  const store = getStore({ name: "spatt-hosted", consistency: "strong" });
  return {
    async getText(key) { return await store.get(key, { type: "text" }); },
    async setText(key, value) { await store.set(key, String(value)); },
    async getJSON(key) { return await store.get(key, { type: "json" }); },
    async setJSON(key, value) { await store.setJSON(key, value); },
  };
}

/* One fetch transport per road, all shaped
 * { status, json } — the cores hold no network of
 * their own. Response bodies are read once. A key a
 * provider carries in its address (the reseller's own
 * shape) is never logged here or anywhere. */
async function fetchTransport(url, init) {
  const res = await fetch(url, init);
  let body = null;
  try { body = await res.json(); } catch { body = null; }
  return { status: res.status, json: body };
}

function publicBase(req) {
  const site = typeof process.env.SITE_URL === "string" && process.env.SITE_URL
    ? process.env.SITE_URL.replace(/\/+$/, "")
    : null;
  if (site) return site;
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
  const proto = req.headers.get("x-forwarded-proto") || "https";
  return host ? proto + "://" + host : "";
}

function makeCtx(req) {
  return {
    at: new Date().toISOString(),
    env: process.env,
    stripeTransport: fetchTransport,
    resellerTransport: fetchTransport,
    cloudflareTransport: fetchTransport,
    base: publicBase(req),
  };
}

export default async function handler(req) {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  if (req.method !== "GET" && req.method !== "POST") return json(405, { ok: false, error: "method not allowed" });

  const store = blobsStore();

  if (req.method === "GET") {
    try {
      const out = await handleNames(store, "standing", {}, makeCtx(req));
      return json(out.status, out.json);
    } catch {
      return json(200, { ok: true, door: "spatt-names", selling: false, missing: "store" });
    }
  }

  const raw = await req.text();

  /* The webhook road: signature first, always. A
   * delivery is webhook-shaped when it carries the
   * Stripe signature header; nothing else on this
   * function is allowed to look like one. */
  if (req.headers.get("stripe-signature")) {
    const verdict = verifyWebhook({
      env: process.env,
      rawBody: raw,
      signatureHeader: req.headers.get("stripe-signature"),
      nowSeconds: Math.floor(Date.now() / 1000),
      secretName: NAMES_WEBHOOK_SECRET_ENV,
    });
    if (!verdict.ok) return json(400, verdict);
    let event;
    try { event = JSON.parse(raw); } catch { return json(400, { ok: false, reason: "json-shape" }); }
    try {
      const result = await applyNamesStripeEvent(store, makeCtx(req), event);
      return json(200, result);
    } catch (err) {
      console.log("[spatt-names] webhook road fault: " + (err && err.name));
      return json(500, { ok: false, reason: "server" });
    }
  }

  let body;
  try { body = JSON.parse(raw); } catch { return json(400, { ok: false, error: "the request body must be a JSON object" }); }
  if (!body || typeof body !== "object") return json(400, { ok: false, error: "the request body must be a JSON object" });
  if (body.key == null) {
    const k = req.headers.get("x-spatt-key");
    if (k) body = { ...body, key: k };
  }
  const action = String(body.action || "");
  try {
    const out = await handleNames(store, action, body, makeCtx(req));
    return json(out.status, out.json);
  } catch (err) {
    console.log("[spatt-names] road fault on " + action + ": " + (err && err.name));
    return json(500, { ok: false, error: "the name gate stumbled; nothing was changed" });
  }
}
