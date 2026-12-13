"use strict";
/*
 * The account home (Dec 9, 2026): the receiving function
 * for the keyed carriage the apps ride. A keeper's apps
 * hold the home key — the keeper's own home phrase, set
 * on this host as SPARK_HOME_KEY by Aaron's hand — in a
 * device-store settings field (the marks discipline), and
 * send it in the x-spark-home-key header; the home reads
 * and unions the keeper's Whole Record under it, beside
 * the session account road, which is untouched.
 *
 * The home's logic stands whole in lib/spark-home-core
 * .mjs, which the site tests run against a double. This
 * wrapper only opens the store and carries the request.
 *
 * Storage: the Netlify Blobs store "spark-home", strong
 * consistency, key "record" — the envelope
 * { text, updatedAt }.
 *
 * CORS: the apps arrive cross-origin (SPATT is a WebView
 * over a file:// page; the native apps hold no origin to
 * trust), so the door is open to any origin carrying the
 * key — the key is the credential, as at the shop gate.
 */

import { getStore } from "@netlify/blobs";
import { handleSparkHome } from "./lib/spark-home-core.mjs";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, X-Spark-Home-Key",
  "Access-Control-Max-Age": "86400",
};

function json(status, obj) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...CORS },
  });
}

function blobsStore() {
  const store = getStore({ name: "spark-home", consistency: "strong" });
  return {
    async getText(key) { return await store.get(key, { type: "text" }); },
    async setText(key, value) { await store.set(key, String(value)); },
    async getJSON(key) { return await store.get(key, { type: "json" }); },
    async setJSON(key, value) { await store.setJSON(key, value); },
  };
}

export default async function handler(req) {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  if (req.method !== "GET" && req.method !== "POST") {
    return json(405, { ok: false, error: "spark-home-method" });
  }

  let body = null;
  if (req.method === "POST") {
    body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return json(400, { ok: false, error: "spark-record-shape" });
    }
  }

  try {
    const out = await handleSparkHome(blobsStore(), {
      method: req.method,
      key: req.headers.get("x-spark-home-key"),
      body,
    }, { env: process.env, at: new Date().toISOString() });
    return json(out.status, out.json);
  } catch {
    return json(500, { ok: false, error: "the home stumbled; nothing was changed" });
  }
}
