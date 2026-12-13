"use strict";
/*
 * The SPATT buying road's own Stripe webhook (Dec 9,
 * 2026, the purchasables build): a piece attaches to a
 * shop ONLY from here — from a Stripe-signed
 * checkout.session.completed whose payment stands paid,
 * resolved by the charge core (lib/spatt-charge-core.mjs)
 * and written by the gate's own attach
 * (attachPurchasedPiece). The signature is verified
 * first, under this road's OWN webhook secret
 * (STRIPE_SPATT_WEBHOOK_SECRET — each function keeps its
 * own, per the house law), and anything unverifiable
 * grants nothing. A windowed piece attaches carrying the
 * Moon standing at payment in its lineage; the attach is
 * idempotent, so a redelivered event changes nothing
 * twice.
 */
import { getStore } from "@netlify/blobs";
import {
  verifySpattWebhook, grantFromPieceCheckout, attachMoonFor,
} from "./lib/spatt-charge-core.mjs";
import { attachPurchasedPiece, pieceById } from "./lib/spatt-host-core.mjs";

function blobsStore() {
  const raw = getStore({ name: "spatt-hosted", consistency: "strong" });
  return {
    async getJSON(key) {
      const v = await raw.get(key, { type: "json" });
      return v === undefined ? null : v;
    },
    async setJSON(key, value) {
      await raw.setJSON(key, value);
    },
  };
}

function json(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" },
  });
}

export default async function handler(req) {
  if (req.method !== "POST") {
    return json(405, { ok: false, reason: "method" });
  }
  const rawBody = await req.text();
  /* the signature first: an unverifiable event grants
     nothing, ever */
  const verdict = verifySpattWebhook({
    env: process.env,
    rawBody,
    signatureHeader: req.headers.get("stripe-signature"),
    nowSeconds: Math.floor(Date.now() / 1000),
  });
  if (!verdict.ok) {
    return json(400, { ok: false, reason: verdict.reason || "signature" });
  }
  let event;
  try { event = JSON.parse(rawBody); }
  catch { return json(400, { ok: false, reason: "json-shape" }); }
  const grant = grantFromPieceCheckout(event);
  if (!grant.ok) {
    /* a true event that grants nothing: answered plainly
       so Stripe does not retry what was never a grant */
    return json(200, { ok: true, granted: false, reason: grant.reason });
  }
  const piece = pieceById(grant.piece);
  if (!piece) return json(200, { ok: true, granted: false, reason: "unknown-piece" });
  const at = new Date().toISOString();
  const moon = attachMoonFor(piece, new Date(at));
  const out = await attachPurchasedPiece(blobsStore(), grant.slug, grant.piece, { moon, at });
  if (!out.ok) return json(200, { ok: true, granted: false, reason: out.reason });
  return json(200, { ok: true, granted: !out.already, already: !!out.already });
}
