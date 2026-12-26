/* The Spark Stall's function face — the catalogue
 * till's seat beside stripe.mjs and shop.mjs, in their
 * own shape (lib/stall-core.mjs holds the law).
 *
 * GET answers the till's standing: is charging
 * connected, is the webhook's secret set, and how
 * much of the catalogue the road may sell — names and
 * counts only, never a key. The stall page reads it
 * to decide whether buy buttons exist at all; while
 * the answer is dark, no button is drawn and the
 * catalogue stands exactly as it stands today.
 *
 * POST with a Stripe-Signature header is the webhook
 * road: the signature is verified against the raw
 * body or the event is refused; a paid, completed
 * checkout for a catalogue good is recorded in the
 * stall's order store, under its session id.
 *
 * POST { action: "checkout", item, passport,
 * successUrl, cancelUrl } creates a session for one
 * catalogue good and answers its hosted URL. Return
 * addresses must be the site's own. Since the basket
 * (Nov 29, 2026) the same action also takes `items` —
 * the whole basket — and creates ONE session with a
 * line item per good; the webhook then records one
 * order naming every good in it.
 *
 * POST { action: "fulfilment", sessionId } answers
 * the keeper's returning page: the recorded order for
 * that session, so the page can write the good's
 * provenance onto the keeper's own device.
 *
 * POST { action: "checkout", session } — when the
 * page holds the keeper's account session, it rides
 * along and is verified the accounts way (Stage A);
 * a verified account id is stamped on the Stripe
 * session and recorded on the order. A bad session
 * never blocks checkout.
 *
 * POST { action: "checkout", emberTag, day } — the
 * Ember discount claim (Dec 8, 2026): with a verified
 * session, the basket's discount is composed against
 * the account's stored record and stored before the
 * session opens at the reduced amounts; the answer's
 * `ember` field says plainly whether it applied.
 *
 * POST { action: "my-orders", session, passport }
 * answers a signed-in keeper's own recorded orders
 * (Stage B): those stamped with their account id, or
 * carrying the passport they present. Lean rows only,
 * the latest 50, and never another keeper's order.
 *
 * The catalogue reaches this function as a file the
 * build carries (netlify.toml's included_files, the
 * Guide's own road): docs/assets/data/spark-goods.json,
 * read from the candidate roots below. If it cannot
 * be read, the till answers dark and plain — a stall
 * that cannot read its own price book sells nothing.
 *
 * Like the seats beside it: built, dark, fail-closed.
 * Aaron's two pastes are the only missing steps.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  createProductionOrderStore, createStallCheckout, fulfilStallOrder,
  orderFromStallCheckoutCompleted, readMyOrders, recordOrder,
  resolveItemIds, sellableRows, stallConfig, verifyWebhook,
} from "./lib/stall-core.mjs";
import { composeStallDiscount } from "./lib/stall-discount-core.mjs";
import { NOT_CONNECTED_WORDS, PREVIEW_WORDS } from "./lib/stripe-core.mjs";
import { readSessionChecked } from "./lib/accounts-core.mjs";
import {
  loadSparkEngine, mergePurchaseIntoStoredRecord,
} from "./lib/spark-record-core.mjs";

/* The accounts store, for the purchase merge and the
 * my-orders recovery road (Dec 1, 2026, the account
 * holds the Spark). Selected exactly as the accounts
 * function selects it, and FAIL-SOFT throughout: when
 * the accounts side is unconfigured or unreachable,
 * every road here answers null and the stall stands
 * exactly as it stood — orders record, checkouts open,
 * and the merge simply waits for a road that can make
 * it (the keeper's own sign-in sync carries the record
 * the rest of the way). */
let accountsStorePromise = null;
async function getAccountsStore() {
  if (!accountsStorePromise) {
    accountsStorePromise = (async () => {
      try {
        if (process.env.ACCOUNTS_STORE === "double") {
          const { createDoubleStore } = await import("./lib/accounts-store-double.mjs");
          return createDoubleStore();
        }
        const { createAtlasStore } = await import("./lib/accounts-store-atlas.mjs");
        return createAtlasStore();
      } catch {
        return null;
      }
    })();
  }
  return accountsStorePromise;
}

/* The checked session read (the F3 follow-up,
 * Dec 25, 2026): the stall's session gates prove the
 * session's epoch against the account's standing
 * epoch, exactly as the accounts door does, so a
 * session minted before a password reset is refused
 * here too. Fail-soft in this function's standing
 * shape: no store reads as no verified session —
 * my-orders refuses, and checkout simply records
 * no account. */
async function readAccountSession(session, secret, nowMs) {
  const store = await getAccountsStore();
  if (!store) return null;
  try {
    return await readSessionChecked(store, session, secret, nowMs);
  } catch {
    return null;
  }
}

/* A completed order's goods join the buyer's stored
 * Spark record at purchase time. Best-effort by law:
 * any failure — no accounts store, no engine, a
 * damaged stored record refused whole — leaves the
 * order standing and the stored record untouched. */
async function mergePurchaseIntoAccount(order) {
  try {
    const accountsStore = await getAccountsStore();
    if (!accountsStore) return;
    const engine = loadSparkEngine();
    await mergePurchaseIntoStoredRecord(engine, accountsStore, order);
  } catch { /* the order stands; the merge is a kindness, never a gate */ }
}

/* The passport of the Spark record the account holds,
 * for the my-orders recovery road — resolved from the
 * verified session's account id, never from the body. */
async function storedPassportFor(accountId) {
  try {
    const accountsStore = await getAccountsStore();
    if (!accountsStore) return "";
    const held = await accountsStore.getSparkRecord(accountId);
    return held && typeof held.passport === "string" ? held.passport : "";
  } catch {
    return "";
  }
}

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status, headers: { "content-type": "application/json" },
  });
}

async function fetchTransport(url, init) {
  const res = await fetch(url, init);
  let body = null;
  try { body = await res.json(); } catch { body = null; }
  return { status: res.status, json: body };
}

let catalogueCache = null;
function loadCatalogue() {
  if (catalogueCache) return catalogueCache;
  const candidates = [];
  if (process.env.STALL_CATALOGUE_PATH) {
    candidates.push(process.env.STALL_CATALOGUE_PATH);
  }
  const here = path.dirname(fileURLToPath(import.meta.url));
  candidates.push(path.join(here, "..", "..", "docs", "assets", "data", "spark-goods.json"));
  candidates.push(path.join(process.cwd(), "docs", "assets", "data", "spark-goods.json"));
  candidates.push(path.join(here, "docs", "assets", "data", "spark-goods.json"));
  for (const candidate of candidates) {
    try {
      const parsed = JSON.parse(fs.readFileSync(candidate, "utf8"));
      if (parsed && Array.isArray(parsed.items)) {
        catalogueCache = parsed;
        return catalogueCache;
      }
    } catch { /* try the next candidate */ }
  }
  return null;
}

export default async function handler(req) {
  const env = process.env;
  const catalogue = loadCatalogue();
  if (!catalogue) {
    return json({
      ok: false, charging: false, reason: "catalogue-unreadable",
      words: "The stall cannot read its own catalogue just now, " +
        "so its till stays closed. Nothing can be charged.",
    }, 200);
  }
  const config = stallConfig(env, catalogue);

  if (req.method === "GET") {
    /* charging is the whole-road answer (payments
     * sweep, Nov 27, 2026): key AND webhook secret.
     * It lit on the key alone on the stall's first
     * day; the probe tells the whole truth now. */
    return json({
      ok: true, charging: config.charging,
      stripe: { connected: config.connected, webhook: config.webhook },
      sellable: config.sellable,
      catalogueSize: config.catalogueSize,
      context: config.context,
      preview: config.preview,
      ...(config.charging ? {} : {
        words: config.preview ? PREVIEW_WORDS : NOT_CONNECTED_WORDS,
      }),
    });
  }
  if (req.method !== "POST") return json({ ok: false }, 405);

  const raw = await req.text();
  const signature = req.headers.get("stripe-signature");
  if (signature) {
    /* The webhook road: verify first, read second. */
    const verdict = verifyWebhook({
      env, rawBody: raw, signatureHeader: signature,
      nowSeconds: Math.floor(Date.now() / 1000),
    });
    if (!verdict.ok) return json(verdict, 400);
    let stripeEvent = null;
    try { stripeEvent = JSON.parse(raw); } catch { stripeEvent = null; }
    if (!stripeEvent) return json({ ok: false, reason: "body-not-json" }, 400);
    const resolved = orderFromStallCheckoutCompleted(
      stripeEvent, catalogue, new Date().toISOString());
    if (!resolved.ok) return json({ ok: true, recorded: false, reason: resolved.reason });
    const store = await createProductionOrderStore();
    const recorded = await recordOrder(store, resolved.order);
    if (recorded.ok) {
      /* The account holds the Spark: the bought goods
       * merge into the buyer's stored record now, at
       * purchase time — not when they next open a page. */
      await mergePurchaseIntoAccount(recorded.order);
    }
    return json(recorded.ok
      ? { ok: true, recorded: true, already: !!recorded.already }
      : { ok: false, reason: recorded.reason }, recorded.ok ? 200 : 400);
  }

  let body = null;
  try { body = JSON.parse(raw); } catch { body = null; }
  if (!body || (body.action !== "checkout" && body.action !== "fulfilment"
      && body.action !== "my-orders")) {
    return json({ ok: false, reason: "action-unknown" }, 400);
  }
  if (body.action === "my-orders") {
    /* Stage B (purchases-reach-the-spark): the keeper's
     * own orders, read back. The session is verified
     * exactly the accounts way — the same checked
     * read, the same secret — and an invalid session
     * is refused in the accounts shape, 401
     * {ok:false, reason:"session"}. Unlike checkout,
     * this road serves no guest: there is nothing to
     * answer without knowing whose orders are asked. */
    const accountSession = await readAccountSession(
      body.session, env.ACCOUNTS_SESSION_SECRET || null, Date.now());
    if (!accountSession) return json({ ok: false, reason: "session" }, 401);
    const store = await createProductionOrderStore();
    const storedPassport = await storedPassportFor(accountSession.accountId);
    const mine = await readMyOrders(store, {
      accountId: accountSession.accountId, passport: body.passport,
      storedPassport,
    });
    return json(mine, mine.ok ? 200 : 401);
  }
  const origin = env.SITE_URL || "https://codexofreality.org";
  if (body.action === "checkout") {
    /* Stage A (purchases-reach-the-spark): when the
     * page holds the keeper's account session, verify
     * it the accounts way — the same checked read the
     * accounts function uses, over the same secret —
     * and stamp the account id on the Stripe session.
     * A bad, absent or expired session never refuses
     * or delays checkout: the order simply records
     * no account, and guest checkout is unchanged. */
    let accountId = "";
    try {
      const accountSession = await readAccountSession(
        body.session, env.ACCOUNTS_SESSION_SECRET || null, Date.now());
      if (accountSession && typeof accountSession.accountId === "string") {
        accountId = accountSession.accountId;
      }
    } catch { accountId = ""; }
    /* The Ember discount (Dec 8, 2026, the remodel):
     * when the page asks with a claim tag and a verified
     * account stands behind it, the basket's discount is
     * composed against the account's stored record and
     * STORED before the session opens (stall-discount-
     * core's settle order) — spend first, session second,
     * so no session ever promises a discount the ledger
     * has not settled. Any failure to compose or store
     * leaves the checkout whole at full price and says
     * so in the answer's `ember` field: never a silent
     * promise broken, never a dead end. A basket the
     * catalogue itself refuses is refused by the
     * checkout below, as it always has been, and no
     * composition is attempted over it. */
    let discount = null;
    let emberAnswer = null;
    const emberTag = typeof body.emberTag === "string"
      && /^[a-z0-9]{4,12}$/.test(body.emberTag) ? body.emberTag : "";
    if (emberTag && accountId) {
      emberAnswer = { applied: false, reason: "no-store" };
      try {
        const accountsStore = await getAccountsStore();
        const rowsRes = sellableRows(
          catalogue, resolveItemIds({ item: body.item, items: body.items }));
        if (accountsStore && rowsRes.ok) {
          const held = await accountsStore.getSparkRecord(accountId);
          if (!held || !held.text) {
            emberAnswer = { applied: false, reason: "no-record" };
          } else {
            const engine = loadSparkEngine();
            const composed = engine
              ? composeStallDiscount(engine, held.text, {
                rows: rowsRes.rows, day: body.day, tag: emberTag,
              })
              : { ok: false, reason: "no-engine" };
            if (!composed.ok) {
              emberAnswer = { applied: false, reason: composed.reason };
            } else {
              try {
                await accountsStore.putSparkRecord({
                  accountId,
                  passport: composed.passport || held.passport,
                  text: composed.text,
                  updatedAt: Date.now(),
                });
                discount = { plan: composed.plan, emberTag };
                emberAnswer = {
                  applied: true, already: !!composed.already,
                  totalEmbers: composed.totalEmbers,
                  plan: composed.plan,
                };
              } catch {
                emberAnswer = { applied: false, reason: "settle-failed" };
              }
            }
          }
        } else if (accountsStore && !rowsRes.ok) {
          emberAnswer = null; /* the checkout's own refusal speaks */
        }
      } catch {
        emberAnswer = { applied: false, reason: "no-store" };
      }
    }
    const session = await createStallCheckout({
      env, transport: fetchTransport, catalogue,
      item: body.item, items: body.items, passport: body.passport,
      account: accountId,
      successUrl: body.successUrl, cancelUrl: body.cancelUrl,
      siteOrigin: origin,
      discount,
    });
    return json(
      emberAnswer ? { ...session, ember: emberAnswer } : session,
      session.ok ? 200 : 400);
  }
  const store = await createProductionOrderStore();
  const fulfilled = await fulfilStallOrder({
    env, transport: fetchTransport, store, catalogue,
    sessionId: body.sessionId, atIso: new Date().toISOString(),
  });
  if (fulfilled.ok && fulfilled.order) {
    /* The fulfilment road heals the webhook race by
     * recording the order itself; the purchase merge
     * rides the same healing, so the account's stored
     * record gains the good even if the webhook never
     * lands. Idempotent — the merge is additions-only
     * and a good already standing is already standing. */
    await mergePurchaseIntoAccount(fulfilled.order);
  }
  return json(fulfilled, fulfilled.ok ? 200 : 400);
}
