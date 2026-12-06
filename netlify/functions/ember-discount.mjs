/* The Ember discount road's function face (Dec 5,
 * 2026) — lib/ember-discount-core.mjs holds the law.
 *
 * GET answers the road's standing, by names alone: is
 * the shop's Fourthwall API key standing in the
 * environment? While it is not, the road is dark: the
 * shop page shows the purse and what it would carry,
 * and names the boundary in plain words — and a claim
 * refuses before anything is spent, here and in the
 * core alike. Aaron's one step lights it: an API user
 * in the Fourthwall dashboard (Settings, For
 * developers, scope promotions_write), its token
 * pasted into this function's environment as
 * FOURTHWALL_API_TOKEN. The token is never answered,
 * logged, or carried anywhere else.
 *
 * POST { action: "quote", session, slug } answers the
 * signed-in keeper's purse and the discount a good
 * would carry, read from the record their account
 * holds. POST { action: "claim", session, slug, day,
 * tag } mints their one-use code at Fourthwall and
 * settles the spend in that same record. A bad session
 * is refused plainly; nothing here ever invents a
 * balance, a code, or a discount.
 */

import {
  emberClaim, emberQuoteFor, emberRoadStanding,
} from "./lib/ember-discount-core.mjs";
import { loadSparkEngine } from "./lib/spark-record-core.mjs";

async function getStore() {
  if (process.env.ACCOUNTS_STORE === "double") {
    const { createDoubleStore } = await import("./lib/accounts-store-double.mjs");
    return createDoubleStore();
  }
  const { createAtlasStore } = await import("./lib/accounts-store-atlas.mjs");
  return createAtlasStore();
}

function json(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

/* The real transport: Fourthwall's Open API, over the
 * shop's own key. A duplicate-code refusal on a retry
 * is answered as alreadyExists — the code stands, and
 * the core finishes the book without spending twice. */
function fourthwallTransport(env) {
  return {
    async createPromotion(payload) {
      const res = await fetch("https://api.fourthwall.com/open-api/v1.0/promotions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${env.FOURTHWALL_API_TOKEN}`,
        },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const body = await res.json().catch(() => ({}));
        return { ok: true, id: body && body.id ? String(body.id) : "" };
      }
      const text = await res.text().catch(() => "");
      if (res.status === 409 || /already|exists|duplicate/i.test(text)) {
        return { ok: true, alreadyExists: true };
      }
      return { ok: false, status: res.status };
    },
  };
}

export default async function handler(request) {
  if (request.method === "GET") {
    return json(200, { ok: true, ...emberRoadStanding(process.env) });
  }
  if (request.method !== "POST") return json(405, { ok: false, reason: "method" });

  let body;
  try {
    body = await request.json();
  } catch {
    return json(400, { ok: false, reason: "json-shape" });
  }
  const action = body?.action;
  if (action !== "quote" && action !== "claim") {
    return json(400, { ok: false, reason: "action" });
  }

  let store;
  try {
    store = await getStore();
  } catch {
    return json(503, { ok: false, reason: "door-unconfigured" });
  }
  let engine;
  try {
    engine = loadSparkEngine();
  } catch {
    return json(503, { ok: false, reason: "spark-record-unavailable" });
  }

  const nowMs = Date.now();
  const input = {
    session: typeof body.session === "string" ? body.session : "",
    slug: typeof body.slug === "string" ? body.slug : "",
    day: body.day,
    tag: typeof body.tag === "string" ? body.tag : "",
  };
  const result = action === "quote"
    ? await emberQuoteFor(engine, store, process.env, input, nowMs)
    : await emberClaim(engine, store, process.env, fourthwallTransport(process.env), input, nowMs);
  return json(result.ok ? 200 : 400, result);
}
