"use strict";
/*
 * The renewal watch (Dec 9, 2026 — the own-name road,
 * stage two): the scheduled face of the name-selling
 * road, in the Sunday Letter send's own shape. Run by
 * the platform's clock daily at 15:00 UTC — morning in
 * America/Los_Angeles in both its seasons (7:00 PST,
 * 8:00 PDT; Netlify's clock is UTC and does not follow
 * daylight saving, and the morning stands either way).
 *
 * Each run reads every standing shop's name keeping and
 * hands the work to the names core's watch: a name
 * inside its last thirty-five days gets its telling
 * composed and stood where the shop's status road
 * carries it — the name, its day, its price, and the
 * three honest choices (renew, move, lapse). A name
 * past its day gets the lapsed telling, once.
 *
 * The watch NEVER charges, never renews, never moves a
 * name: renewal is the keeper's yes, every year, paid
 * through the till like the buying was. This face only
 * tells. Its report is its answer, for any hand that
 * runs it directly.
 */

import { getStore } from "@netlify/blobs";
import { runRenewalWatch } from "./lib/spatt-names-core.mjs";

export const config = { schedule: "0 15 * * *" };

async function fetchTransport(url, init) {
  const res = await fetch(url, init);
  let body = null;
  try { body = await res.json(); } catch { body = null; }
  return { status: res.status, json: body };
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

export default async function handler() {
  const report = await runRenewalWatch(blobsStore(), {
    at: new Date().toISOString(),
    env: process.env,
    resellerTransport: fetchTransport,
  });
  return new Response(JSON.stringify(report), {
    status: 200,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
}
