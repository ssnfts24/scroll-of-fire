/*
 * The deep mind's door — SPEC S0 (Strand H2; spec:
 * spark-s0-server-spec-2026-12-08.md, hand Trestle;
 * build hand Weir, Dec 8, 2026).
 *
 * ONE sibling function beside accounts.mjs, two roads:
 *
 *   1. THE CHANNEL (deep-ask, standing): the trained
 *      mind, reached only past the account door's own
 *      session gate — the same gate, the same secret,
 *      the same store (spec §2.5: the deep mind is a
 *      capability of the account, never a new door).
 *      The whole road past the gate is deep-core's
 *      askDeep: envelope, screen, tier, meter, call,
 *      count — payloads never logged.
 *
 *   2. THE STANDING (checkout, portal, webhook): the
 *      portal action (Boost Round 2, defect D2) opens
 *      Stripe's own Billing Portal for the standing's
 *      customer so a keeper can cancel from the account
 *      page; tier truth
 *      arrives ONLY from a verified Stripe webhook
 *      under this function's OWN secret
 *      (STRIPE_DEEP_WEBHOOK_SECRET — one secret per
 *      function, the standing law), never from a
 *      client claim and never from a checkout's return
 *      URL. The handler's first act on a webhook-shaped
 *      delivery is the signature verdict; a failed
 *      verdict refuses the event whole and writes
 *      nothing.
 *
 * THE DOOR'S OWN LOG holds the fact of a call, its
 * tier, its counted cost, and its outcome class —
 * never a payload, never a key.
 *
 * Aaron's key (DEEP_MIND_API_KEY) and the deep
 * webhook's secret are plugged into the environment by
 * his hand; until they stand, the door answers its
 * named unconfigured line and spends nothing (the
 * context law stands over the spending road too: a
 * copy of the site never spends the credit).
 */

import { readSessionChecked } from "./lib/accounts-core.mjs";
import {
  verifyWebhook, deepStripeConfig, createDeepCheckoutSession,
  DEEP_WEBHOOK_SECRET_ENV,
} from "./lib/stripe-core.mjs";
import {
  createDeepMeter, readStanding, askDeep, applyDeepStripeEvent,
  portalForAccount, SIGHT,
} from "./lib/deep-core.mjs";

/* The function's Stripe transport (stripe.mjs's own
 * shape): fetch, the JSON body read once. */
async function fetchTransport(url, init) {
  const res = await fetch(url, init);
  let body = null;
  try { body = await res.json(); } catch { body = null; }
  return { status: res.status, json: body };
}

function baseHeaders(extra = {}) {
  return {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
    ...extra,
  };
}

function json(status, body, extraHeaders = {}) {
  return new Response(JSON.stringify(body), {
    status, headers: baseHeaders(extraHeaders),
  });
}

function publicBase(request) {
  const site = typeof process.env.SITE_URL === "string" && process.env.SITE_URL
    ? process.env.SITE_URL.replace(/\/+$/, "")
    : null;
  if (site) return site;
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host");
  const proto = request.headers.get("x-forwarded-proto") || "https";
  return host ? `${proto}://${host}` : "";
}

let storePromise = null;
async function getStore() {
  if (!storePromise) {
    storePromise = (async () => {
      if (process.env.ACCOUNTS_STORE === "double") {
        const { createDoubleStore } = await import("./lib/accounts-store-double.mjs");
        return createDoubleStore();
      }
      const { createAtlasStore } = await import("./lib/accounts-store-atlas.mjs");
      return createAtlasStore();
    })();
  }
  return storePromise;
}

function getMeter(store) {
  return createDeepMeter(store, {
    onError: (line) => console.log(line),
  });
}

/* The door's own state probe: what stands plugged in,
 * named piece by piece, and nothing's value. The first
 * missing piece is named, in the plug-in order. */
async function probe(request) {
  const store = await getStore();
  const deepCfg = deepStripeConfig();
  const keySet = typeof process.env.DEEP_MIND_API_KEY === "string"
    && !!process.env.DEEP_MIND_API_KEY;
  const stripeDark = deepCfg.darkReason;
  const missing = !keySet ? "deep-mind-key"
    : stripeDark === "stripe-not-connected" ? "stripe-key"
    : stripeDark === "price-deep-not-set" ? "price-deep"
    : stripeDark === "price-deepest-not-set" ? "price-deepest"
    : stripeDark === "stripe-webhook-not-set" ? "deep-webhook-secret"
    : stripeDark === "preview-context" ? "preview"
    : null;
  return json(200, {
    ok: true,
    door: "deep",
    store: store.kind,
    context: deepCfg.context,
    preview: deepCfg.preview,
    channel: keySet && !deepCfg.preview ? "standing" : "unconfigured",
    standingRoad: deepCfg.charging ? "standing" : "unconfigured",
    missing,
  });
}

/* The webhook road: signature first, always. A delivery
 * is webhook-shaped when it carries the Stripe
 * signature header; nothing else on this function is
 * allowed to look like one. */
async function webhookRoad(request, raw) {
  const signature = request.headers.get("stripe-signature");
  const verdict = verifyWebhook({
    env: process.env,
    rawBody: raw,
    signatureHeader: signature,
    nowSeconds: Math.floor(Date.now() / 1000),
    secretName: DEEP_WEBHOOK_SECRET_ENV,
  });
  if (!verdict.ok) return json(400, verdict);
  let event;
  try {
    event = JSON.parse(raw);
  } catch {
    return json(400, { ok: false, reason: "json-shape" });
  }
  const store = await getStore();
  const result = await applyDeepStripeEvent(
    store, process.env, fetchTransport, event, Date.now());
  return json(200, result);
}

export default async (request) => {
  if (request.method === "GET") {
    try {
      return await probe(request);
    } catch {
      return json(200, {
        ok: true, door: "deep", store: "unreachable",
        channel: "unconfigured", standingRoad: "unconfigured",
        missing: "store",
      });
    }
  }
  if (request.method !== "POST") {
    return json(405, { ok: false, reason: "method" });
  }

  const raw = await request.text();
  if (request.headers.get("stripe-signature")) {
    try {
      return await webhookRoad(request, raw);
    } catch (e) {
      console.log(`[deep] webhook road fault: ${e && e.name}`);
      return json(500, { ok: false, reason: "server" });
    }
  }

  let body;
  try {
    body = JSON.parse(raw);
  } catch {
    return json(400, { ok: false, reason: "json-shape" });
  }
  if (!body || typeof body !== "object" || typeof body.action !== "string") {
    return json(400, { ok: false, reason: "envelope-shape" });
  }

  /* The session gate — the account door's own, before
   * every action on this function (spec §2.5): the
   * session travels in the body and is proven by
   * accounts-core's readSessionChecked under the door's
   * secret, exactly as circles.mjs stands behind it. */
  const sessionSecret = process.env.ACCOUNTS_SESSION_SECRET || null;
  const store = await getStore();
  const session = await readSessionChecked(store, body?.session, sessionSecret, Date.now());
  if (!session) return json(401, { ok: false, reason: "session" });
  const account = await store.getAccountById(session.accountId);
  if (!account) return json(401, { ok: false, reason: "session" });
  const accountId = account.id;
  const meter = getMeter(store);

  try {
    if (body.action === "standing") {
      return json(200, await readStanding(store, meter, accountId));
    }

    if (body.action === "checkout") {
      const base = publicBase(request);
      const result = await createDeepCheckoutSession({
        env: process.env,
        transport: fetchTransport,
        accountId,
        tier: body.tier,
        successUrl: `${base}/account.html?deep=returned`,
        cancelUrl: `${base}/account.html?deep=cancelled`,
      });
      if (!result.ok) {
        return json(200, {
          ok: false, reason: result.reason,
          ...(result.words ? { words: result.words } : {}),
        });
      }
      return json(200, { ok: true, url: result.url });
    }

    if (body.action === "portal") {
      /* The keeper's cancel/manage road (Boost Round 2
       * Phase 4, defect D2): session-gated like every
       * action here, and it opens Stripe's own Billing
       * Portal for the standing's customer — the keeper
       * cancels there, in Stripe's hands, and the tier
       * truth of that cancellation still arrives only by
       * the verified webhook, exactly as a purchase's
       * does. A standing with no Stripe customer (floor,
       * own-key, house) has nothing to manage and is
       * refused by name. */
      const base = publicBase(request);
      const result = await portalForAccount(
        store, process.env, fetchTransport, accountId,
        `${base}/account.html?deep=portal-returned`);
      if (!result.ok) {
        return json(200, {
          ok: false, reason: result.reason,
          ...(result.words ? { words: result.words } : {}),
        });
      }
      return json(200, { ok: true, url: result.url });
    }

    if (body.action === "own-key-standing") {
      /* The keeper's own declaration that their Spark
       * rides their own key — a standing fact the door
       * records (spec §2.3). The key VALUE never
       * crosses this action: it lives on the keeper's
       * device and rides the ask's header only. */
      const standing = await store.getDeepStanding(accountId);
      const hold = body.hold === true;
      const doc = {
        accountId,
        tier: hold ? "own-key" : "floor",
        source: "keeper",
        stripeCustomerId: standing ? standing.stripeCustomerId : null,
        stripeSubscriptionId: standing ? standing.stripeSubscriptionId : null,
        stripeStatus: standing ? standing.stripeStatus : null,
        currentPeriodEnd: standing ? standing.currentPeriodEnd : null,
        updatedAt: Date.now(),
      };
      await store.putDeepStanding(doc);
      return json(200, await readStanding(store, meter, accountId));
    }

    if (body.action === "deep-ask") {
      const result = await askDeep(store, {
        env: process.env,
        meter,
        sight: SIGHT,
        log: (line) => console.log(line),
      }, {
        accountId,
        body,
        ownKeyHeader: request.headers.get("x-own-mind-key"),
      });
      const { status, ...answer } = result;
      return json(status || 200, answer);
    }

    return json(400, { ok: false, reason: "action-unknown" });
  } catch (e) {
    console.log(`[deep] road fault on ${body.action}: ${e && e.name}`);
    return json(500, { ok: false, reason: "server" });
  }
};

export const config = { path: "/api/deep" };
