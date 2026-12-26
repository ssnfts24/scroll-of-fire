"use strict";
/*
 * The hosted-shop gate (Dec 6, 2026): the receiving function
 * for SPATT's hosted road. The app sends a claim, a publish,
 * a status ask, or an unpublish, carrying the shop's publish
 * key in the x-spatt-key header; the key is hashed the moment
 * it arrives and only the hash is ever kept (see
 * lib/spatt-host-core.mjs). Aaron's hand (the log readout,
 * unpublish, release of a hold, the founding list, and a
 * shop's re-bind to a new publish key) answers
 * only to the house key in the x-spatt-house-key header,
 * against SPATT_HOUSE_KEY, failing closed, in the house
 * manner of spark-house.mjs.
 *
 * Storage: the Netlify Blobs store "spatt-hosted" (the same
 * road the marks feed keeps). The gate's logic stands whole in
 * the core module, which the site tests and the app's local
 * proof server run unchanged.
 *
 * The suggestion road (Dec 8, 2026): the gate's one sending.
 * When a shop's keeper approves a suggestion in the app, the
 * core asks this function to deliver it — a POST to the
 * house mailer (ACCOUNTS_EMAIL_WEBHOOK, the accounts door's
 * own endpoint) with the suggestion purpose, proven by the
 * shared mailer secret when one stands, exactly as the
 * accounts seat's own deliveries are made. The destination
 * never travels in the app's request: the core reads it
 * from the gate's own keeping of the shop's record.
 *
 * CORS: the app is a WebView over a file:// page, so its
 * publishes arrive cross-origin with no Origin to trust; the
 * publish key is the credential, and the door is open to any
 * origin carrying it. The keeper actions answer only to the
 * house key regardless of origin.
 *
 * The own-name roads (Dec 9, 2026): the keeper writes their
 * shop's own domain name down (name-set), the gate checks
 * its pointing (name-check, by the resolver below), and
 * the keeper reads their Month's Telling (telling) — all
 * under the shop's own publish key, like every road here.
 *
 * The account tie (Dec 12, 2026, v10.25): a shop may be
 * tied to its keeper's Codex account (bind-account, proven
 * by the shop's standing key), and a tied shop's key may
 * be re-bound by that account alone (rebind-account) —
 * the recovery road that asks for no house key. The
 * session rides in the body and is resolved below through
 * accounts-core, in the manner of deep.mjs; the house-key
 * re-bind above stands untouched for the house's own shops.
 */

import { getStore } from "@netlify/blobs";
import { createHash, timingSafeEqual } from "node:crypto";
import { resolveCname, resolve4 } from "node:dns/promises";
import { handleSpatt } from "./lib/spatt-host-core.mjs";
import { readSessionChecked } from "./lib/accounts-core.mjs";
import { MAILER_SECRET_HEADER, SUGGESTION_PURPOSE } from "./lib/accounts-mailer-core.mjs";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, X-Spatt-Key, X-Spatt-House-Key",
  "Access-Control-Max-Age": "86400",
};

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
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...CORS },
  });
}

/* The charge road's Stripe transport (Dec 9, 2026, the
   purchasables build): a fetch shaped as the Stripe
   cores expect — the cores stay transport-blind, and
   the tests drive the same shape with a double. */
async function fetchTransport(url, init) {
  const res = await fetch(url, init);
  let body = null;
  try { body = await res.json(); } catch { /* a non-JSON answer reads as no session */ }
  return { status: res.status, json: body };
}

/* The public base a checkout returns to: the site's
   own URL when set, else the request's own host. */
function publicBase(req) {
  const site = process.env.SITE_URL ? String(process.env.SITE_URL).replace(/\/+$/, "") : "";
  if (site) return site;
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
  const proto = req.headers.get("x-forwarded-proto") || "https";
  return host ? proto + "://" + host : "https://codexofreality.org";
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

/* The suggestion delivery, mirroring the accounts seat's
 * deliverMagicLink: a POST to the house mailer with the
 * shared-secret header when the secret stands. Reports a
 * named result, never throws — the core speaks the outcome
 * to the keeper in plain words either way. */
async function deliverSuggestion({ email, shop, text }) {
  const webhook = process.env.ACCOUNTS_EMAIL_WEBHOOK;
  if (!webhook) return { ok: false, reason: "no-mailer" };
  const headers = { "Content-Type": "application/json" };
  const webhookSecret = process.env.ACCOUNTS_EMAIL_WEBHOOK_SECRET;
  if (webhookSecret) headers[MAILER_SECRET_HEADER] = webhookSecret;
  try {
    const res = await fetch(webhook, {
      method: "POST", headers,
      body: JSON.stringify({ email, shop, text, purpose: SUGGESTION_PURPOSE }),
    });
    return res.ok ? { ok: true } : { ok: false, reason: "mailer-refused" };
  } catch { return { ok: false, reason: "mailer-unreachable" }; }
}

/* The pointing check's resolver (Dec 9, 2026): the
 * platform's own DNS, handed to the core, which holds no
 * network of its own. A name the resolver cannot answer
 * reads as an empty answer — the core's check never
 * guesses a name true. */
async function resolveName(name, type) {
  try {
    if (type === "CNAME") return await resolveCname(name);
    if (type === "A") return await resolve4(name);
  } catch { return []; }
  return [];
}

/* The account tie's session resolution (Dec 12, 2026,
 * v10.25): a keeper's Codex account session may ride a
 * request in the body, exactly as it rides to deep,
 * circles and maker. It is proven here — accounts-core's
 * readSessionChecked under the door's secret, then the account
 * read from the accounts store — and handed to the core
 * as ctx.account, in the shape of the DNS resolver the
 * core already receives: the core itself holds no session
 * machinery. Any failure along the road reads as no
 * account, never as an error the keeper must decode: the
 * account roads in the core answer in plain words. */
let accountsStorePromise = null;
async function getAccountsStore() {
  if (!accountsStorePromise) {
    accountsStorePromise = (async () => {
      if (process.env.ACCOUNTS_STORE === "double") {
        const { createDoubleStore } = await import("./lib/accounts-store-double.mjs");
        return createDoubleStore();
      }
      const { createAtlasStore } = await import("./lib/accounts-store-atlas.mjs");
      return createAtlasStore();
    })();
  }
  return accountsStorePromise;
}

async function resolveAccount(session) {
  const secret = process.env.ACCOUNTS_SESSION_SECRET || null;
  try {
    const store = await getAccountsStore();
    const payload = await readSessionChecked(store, session, secret, Date.now());
    if (!payload) return null;
    const account = await store.getAccountById(payload.accountId);
    return account ? { id: account.id, email: account.email } : null;
  } catch { return null; }
}

export default async function handler(req) {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  if (req.method !== "GET" && req.method !== "POST") return json(405, { ok: false, error: "method not allowed" });

  const url = new URL(req.url);
  let body = {};
  if (req.method === "POST") {
    body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") return json(400, { ok: false, error: "the request body must be a JSON object" });
  }
  const action = String(body.action || url.searchParams.get("action") || "");

  const keeperAction = ["log", "keeper-unpublish", "release", "founding-add", "founding-list", "rebind"].includes(action);
  let houseKeyOk = false;
  if (keeperAction) {
    const expected = process.env.SPATT_HOUSE_KEY;
    if (!expected) return json(503, { ok: false, error: "the gate's readout is not switched on yet" });
    houseKeyOk = keyMatches(req.headers.get("x-spatt-house-key"), expected);
  }

  if (body.key == null) {
    const k = req.headers.get("x-spatt-key");
    if (k) body = { ...body, key: k };
  }

  const account = body.session ? await resolveAccount(body.session) : null;

  try {
    const out = await handleSpatt(blobsStore(), action, body, { houseKeyOk, account, at: new Date().toISOString(), deliverSuggestion, resolveName, env: process.env, stripeTransport: fetchTransport, baseUrl: publicBase(req) });
    return json(out.status, out.json);
  } catch (err) {
    return json(500, { ok: false, error: "the gate stumbled; nothing was changed" });
  }
}
