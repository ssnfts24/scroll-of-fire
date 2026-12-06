/*
 * The Stripe socket carried to the site + its shop
 * sibling — one-PR redesign, Nov 24, 2026.
 *
 * What is proven, all against injected environment
 * names and a double transport (no key, no network):
 * the till is DARK and refuses plainly while Aaron
 * has not connected Stripe; the tier socket's own
 * discipline survived the carry (free and
 * bring-your-own tiers are never sold; a missing
 * price refuses; the grant shape is the door's one
 * shape, rail named by the session's own methods);
 * the shop shelf sells ONLY its two standard pieces
 * (a one-of-one is refused by name); a checkout asks
 * for card and Cash App Pay in one session, mode
 * payment, with the price taken from the shelf's own
 * record (payments sweep, Nov 27, 2026 — inline
 * price_data, never a dashboard price ID); return
 * addresses must be the site's own; a webhook event
 * is believed only behind a verified signature under
 * its OWN function's secret; and an order record is
 * born only from a paid, completed checkout whose
 * amount matches the record.
 *
 * The sweep's rules are pinned here too: no probe
 * lights on the key alone (each surface's charging
 * needs its whole road, and the dark answer names
 * the first missing piece); each function verifies
 * webhooks under its own secret and no other's; and
 * a paid session for the wrong amount records
 * nothing.
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";

import {
  CHARGEABLE_TIERS, DOOR_WEBHOOK_SECRET_ENV,
  grantFromCheckoutCompleted,
  stripeConfig, createCheckoutSession,
} from "../netlify/functions/lib/stripe-core.mjs";
import {
  CALENDAR_ITEM_ID, SHOP_ENV, SHOP_ITEMS, buildShopSessionForm,
  createShopCheckout, orderFromCheckoutCompleted, readMyShopOrders,
  shopConfig, verifyCalendarDownloadToken, verifyWebhook,
} from "../netlify/functions/lib/shop-core.mjs";
import {
  MemoryOrderStore, readOrder, recordOrder,
} from "../netlify/functions/lib/stall-core.mjs";
import { readSession, signSession } from "../netlify/functions/lib/accounts-core.mjs";

const noTransport = async () => {
  throw new Error("transport must not be called");
};

function recordingTransport(capture) {
  return async (url, options) => {
    capture.url = url;
    capture.options = options;
    return { status: 200, json: { id: "cs_test_1", url: "https://checkout.stripe.com/c/cs_test_1" } };
  };
}

function signedHeader(secret, rawBody, atSec) {
  const sig = createHmac("sha256", secret)
    .update(`${atSec}.${rawBody}`).digest("hex");
  return `t=${atSec},v1=${sig}`;
}

test("dark till: with no environment, both sockets refuse plainly", async () => {
  assert.equal(stripeConfig({}).connected, false);
  assert.equal(shopConfig({}).connected, false);
  const tier = await createCheckoutSession({
    env: {}, transport: noTransport, tier: "connected",
    keeper: "keeper-1",
    successUrl: "https://codexofreality.org/ok",
    cancelUrl: "https://codexofreality.org/no",
  });
  assert.equal(tier.ok, false);
  assert.equal(tier.reason, "stripe-not-connected");
  assert.match(tier.words, /Stripe is not connected/);
  const shop = await createShopCheckout({
    env: {}, transport: noTransport, item: "tensor-band",
    successUrl: "https://codexofreality.org/shop.html?order=placed",
    cancelUrl: "https://codexofreality.org/shop.html?order=cancelled",
    siteOrigin: "https://codexofreality.org",
  });
  assert.equal(shop.ok, false);
  assert.equal(shop.reason, "stripe-not-connected");
});

test("the carried socket keeps the door's tier discipline", async () => {
  const env = { STRIPE_SECRET_KEY: "sk_test_double" };
  for (const tier of ["spark-free", "agent-byo"]) {
    const out = await createCheckoutSession({
      env, transport: noTransport, tier, keeper: "keeper-1",
      successUrl: "https://codexofreality.org/ok",
      cancelUrl: "https://codexofreality.org/no",
    });
    assert.equal(out.reason, "tier-never-sold", tier);
  }
  const unpriced = await createCheckoutSession({
    env, transport: noTransport, tier: "connected", keeper: "keeper-1",
    successUrl: "https://codexofreality.org/ok",
    cancelUrl: "https://codexofreality.org/no",
  });
  assert.equal(unpriced.reason, "stripe-price-not-set");
  assert.deepEqual(Object.keys(CHARGEABLE_TIERS), ["connected", "agent-hosted"]);
});

test("a tier checkout asks one session for card and Cash App Pay", async () => {
  const capture = {};
  const env = {
    STRIPE_SECRET_KEY: "sk_test_double",
    STRIPE_PRICE_CONNECTED: "price_connected_double",
    [DOOR_WEBHOOK_SECRET_ENV]: "whsec_door_double",
  };
  const out = await createCheckoutSession({
    env, transport: recordingTransport(capture), tier: "connected",
    keeper: "keeper-1",
    successUrl: "https://codexofreality.org/ok",
    cancelUrl: "https://codexofreality.org/no",
  });
  assert.equal(out.ok, true);
  const form = new URLSearchParams(capture.options.body);
  assert.equal(form.get("allowed_payment_method_types[0]"), "card");
  assert.equal(form.get("allowed_payment_method_types[1]"), "cashapp");
  /* Second lock (Nov 30, 2026): Managed Payments stands on by
   * default on the account and refuses allowed_payment_method_types
   * — every session opts out of it per-request. */
  assert.equal(form.get("managed_payments[enabled]"), "false");
  /* Regression pin (Nov 30, 2026): Stripe's current API refuses any
   * session create carrying the removed payment_method_types
   * parameter — the request must not carry it at all. */
  assert.equal(form.get("payment_method_types[0]"), null);
  assert.equal(form.get("payment_method_types[1]"), null);
  assert.equal(form.get("line_items[0][price]"), "price_connected_double");
  assert.equal(form.get("metadata[keeper]"), "keeper-1");
  assert.equal(form.get("metadata[tier]"), "connected");
});

test("the grant shape is the door's one shape, rail named by the session", () => {
  const event = {
    type: "checkout.session.completed",
    data: { object: {
      payment_status: "paid",
      payment_method_types: ["card", "cashapp"],
      metadata: { keeper: "keeper-1", tier: "agent-hosted" },
    } },
  };
  const out = grantFromCheckoutCompleted(event, "2026-11-24T00:00:00.000Z");
  assert.equal(out.ok, true);
  assert.deepEqual(Object.keys(out.grant), [
    "keeper", "tier", "how", "rail", "grantedBy",
    "grantedAt", "capMicroUsd", "revokedAt",
  ]);
  assert.equal(out.grant.rail, "stripe-card");
  const cashOnly = grantFromCheckoutCompleted({
    type: "checkout.session.completed",
    data: { object: {
      payment_status: "paid",
      payment_method_types: ["cashapp"],
      metadata: { keeper: "keeper-1", tier: "connected" },
    } },
  }, "2026-11-24T00:00:00.000Z");
  assert.equal(cashOnly.grant.rail, "cash-app-pay");
  const unpaid = grantFromCheckoutCompleted({
    type: "checkout.session.completed",
    data: { object: {
      payment_status: "unpaid",
      payment_method_types: ["card"],
      metadata: { keeper: "keeper-1", tier: "connected" },
    } },
  }, "2026-11-24T00:00:00.000Z");
  assert.equal(unpaid.ok, false);
});

test("the shop shelf sells only its standard pieces, by name", async () => {
  const env = { STRIPE_SECRET_KEY: "sk_test_double" };
  assert.deepEqual(Object.keys(SHOP_ITEMS),
    ["tensor-band", "tensor-band-pair", "pattern-calendar-2027-2028",
     "pattern-calendar-2026-2027"]);
  const oneOfOne = await createShopCheckout({
    env, transport: noTransport, item: "covenant-band-green-tide",
    successUrl: "https://codexofreality.org/shop.html?order=placed",
    cancelUrl: "https://codexofreality.org/shop.html?order=cancelled",
    siteOrigin: "https://codexofreality.org",
  });
  assert.equal(oneOfOne.ok, false);
  assert.equal(oneOfOne.reason, "item-never-sold");
  assert.match(oneOfOne.words, /forge conversation/);
  /* The shelf's prices live in its own record now —
   * what a key-only till refuses is the missing order
   * line: the shop's own webhook secret. */
  const noOrderLine = await createShopCheckout({
    env, transport: noTransport, item: "tensor-band",
    successUrl: "https://codexofreality.org/shop.html?order=placed",
    cancelUrl: "https://codexofreality.org/shop.html?order=cancelled",
    siteOrigin: "https://codexofreality.org",
  });
  assert.equal(noOrderLine.reason, "stripe-webhook-not-set");
});

test("a shop checkout: payment mode, both rails, price from the shelf's record only", async () => {
  const capture = {};
  const env = {
    STRIPE_SECRET_KEY: "sk_test_double",
    [SHOP_ENV.webhookSecret]: "whsec_shop_double",
  };
  const out = await createShopCheckout({
    env, transport: recordingTransport(capture), item: "tensor-band-pair",
    successUrl: "https://codexofreality.org/shop.html?order=placed",
    cancelUrl: "https://codexofreality.org/shop.html?order=cancelled",
    siteOrigin: "https://codexofreality.org",
  });
  assert.equal(out.ok, true);
  const form = new URLSearchParams(capture.options.body);
  assert.equal(form.get("mode"), "payment");
  assert.equal(form.get("allowed_payment_method_types[0]"), "card");
  assert.equal(form.get("allowed_payment_method_types[1]"), "cashapp");
  /* Second lock (Nov 30, 2026): Managed Payments stands on by
   * default on the account and refuses allowed_payment_method_types
   * — every session opts out of it per-request. */
  assert.equal(form.get("managed_payments[enabled]"), "false");
  /* Regression pin (Nov 30, 2026): no removed payment_method_types
   * parameter may ride the create request — Stripe refuses it. */
  assert.equal(form.get("payment_method_types[0]"), null);
  assert.equal(form.get("payment_method_types[1]"), null);
  /* Inline price_data from the record — no dashboard
   * price ID anywhere in the form. */
  assert.equal(form.get("line_items[0][price]"), null);
  assert.equal(form.get("line_items[0][price_data][currency]"), "usd");
  assert.equal(form.get("line_items[0][price_data][unit_amount]"), "8888");
  assert.equal(form.get("line_items[0][price_data][product_data][name]"),
    "Tensor Band — Pair Forged Together");
  assert.equal(form.get("metadata[item]"), "tensor-band-pair");
  const offSite = await createShopCheckout({
    env, transport: noTransport, item: "tensor-band-pair",
    successUrl: "https://elsewhere.example/ok",
    cancelUrl: "https://codexofreality.org/shop.html?order=cancelled",
    siteOrigin: "https://codexofreality.org",
  });
  assert.equal(offSite.reason, "return-url-not-the-sites");
});

test("the shop session form is built for every shelf piece, amounts exact", () => {
  const expected = { "tensor-band": "4444", "tensor-band-pair": "8888" };
  for (const [item, cents] of Object.entries(expected)) {
    const built = buildShopSessionForm({
      item,
      successUrl: "https://codexofreality.org/shop.html?order=placed",
      cancelUrl: "https://codexofreality.org/shop.html?order=cancelled",
    });
    assert.equal(built.ok, true, item);
    assert.equal(
      built.form.get("line_items[0][price_data][unit_amount]"), cents, item);
    assert.equal(SHOP_ITEMS[item].priceCents, Number(cents), item);
  }
});

test("a webhook is believed only behind a verified signature", () => {
  const secret = "whsec_shop_double";
  const env = { [SHOP_ENV.webhookSecret]: secret };
  const nowSec = Math.floor(Date.now() / 1000);
  const event = {
    type: "checkout.session.completed",
    data: { object: {
      id: "cs_test_1", payment_status: "paid",
      payment_method_types: ["card"],
      amount_total: 8888, currency: "usd",
      metadata: { item: "tensor-band-pair" },
    } },
  };
  const rawBody = JSON.stringify(event);
  const good = verifyWebhook({
    env, rawBody, signatureHeader: signedHeader(secret, rawBody, nowSec),
    nowSeconds: nowSec, secretName: SHOP_ENV.webhookSecret,
  });
  assert.equal(good.ok, true);
  const resolved = orderFromCheckoutCompleted(JSON.parse(rawBody),
    "2026-11-24T00:00:00.000Z");
  assert.equal(resolved.ok, true);
  assert.equal(resolved.order.item, "tensor-band-pair");
  assert.equal(resolved.order.amountTotalCents, 8888);
  assert.equal(resolved.order.rail, "stripe-card");
  const forged = verifyWebhook({
    env, rawBody, nowSeconds: nowSec, secretName: SHOP_ENV.webhookSecret,
    signatureHeader: signedHeader("whsec_other", rawBody, nowSec),
  });
  assert.equal(forged.ok, false);
  const stale = verifyWebhook({
    env, rawBody, nowSeconds: nowSec, secretName: SHOP_ENV.webhookSecret,
    signatureHeader: signedHeader(secret, rawBody, nowSec - 3600),
  });
  assert.equal(stale.reason, "signature-stale");
  const noSecret = verifyWebhook({
    env: {}, rawBody, signatureHeader: "t=1,v1=abc", nowSeconds: nowSec,
    secretName: SHOP_ENV.webhookSecret,
  });
  assert.equal(noSecret.reason, "stripe-not-connected");
});

test("each function verifies under its own secret, and no other's", () => {
  const nowSec = Math.floor(Date.now() / 1000);
  const rawBody = JSON.stringify({ type: "checkout.session.completed" });
  const env = {
    STRIPE_WEBHOOK_SECRET: "whsec_stall_double",
    [SHOP_ENV.webhookSecret]: "whsec_shop_double",
    [DOOR_WEBHOOK_SECRET_ENV]: "whsec_door_double",
  };
  /* The stall's secret signs for the stall (the
   * verifier's default name)… */
  assert.equal(verifyWebhook({
    env, rawBody, nowSeconds: nowSec,
    signatureHeader: signedHeader("whsec_stall_double", rawBody, nowSec),
  }).ok, true);
  /* …but never for the shop or the door. */
  for (const name of [SHOP_ENV.webhookSecret, DOOR_WEBHOOK_SECRET_ENV]) {
    assert.equal(verifyWebhook({
      env, rawBody, nowSeconds: nowSec, secretName: name,
      signatureHeader: signedHeader("whsec_stall_double", rawBody, nowSec),
    }).ok, false, name);
    assert.equal(verifyWebhook({
      env, rawBody, nowSeconds: nowSec, secretName: name,
      signatureHeader: signedHeader(
        name === SHOP_ENV.webhookSecret
          ? "whsec_shop_double" : "whsec_door_double", rawBody, nowSec),
    }).ok, true, name);
  }
  /* A surface whose own secret is absent refuses
   * every event, however the others stand. */
  const shopBlind = verifyWebhook({
    env: { STRIPE_WEBHOOK_SECRET: "whsec_stall_double" },
    rawBody, nowSeconds: nowSec, secretName: SHOP_ENV.webhookSecret,
    signatureHeader: signedHeader("whsec_stall_double", rawBody, nowSec),
  });
  assert.equal(shopBlind.reason, "stripe-not-connected");
});

test("no probe lights on the key alone — the whole-road rule", () => {
  /* The door socket: key, then prices, then its own
   * webhook secret; the dark answer names the first
   * missing piece at each step. */
  const key = { STRIPE_SECRET_KEY: "sk_test_double" };
  assert.equal(stripeConfig({}, DOOR_WEBHOOK_SECRET_ENV).charging, false);
  assert.equal(stripeConfig({}, DOOR_WEBHOOK_SECRET_ENV).darkReason,
    "stripe-not-connected");
  assert.equal(stripeConfig(key, DOOR_WEBHOOK_SECRET_ENV).charging, false);
  assert.equal(stripeConfig(key, DOOR_WEBHOOK_SECRET_ENV).darkReason,
    "stripe-webhook-not-set");
  const pricedNoHook = {
    ...key,
    STRIPE_PRICE_CONNECTED: "price_connected_double",
    STRIPE_PRICE_AGENT_HOSTED: "price_agent_double",
  };
  assert.equal(stripeConfig(pricedNoHook, DOOR_WEBHOOK_SECRET_ENV).charging,
    false);
  assert.equal(stripeConfig(pricedNoHook, DOOR_WEBHOOK_SECRET_ENV).darkReason,
    "stripe-webhook-not-set");
  const hookedNoPrices = {
    ...key, [DOOR_WEBHOOK_SECRET_ENV]: "whsec_door_double",
  };
  assert.equal(stripeConfig(hookedNoPrices, DOOR_WEBHOOK_SECRET_ENV).charging,
    false);
  assert.equal(stripeConfig(hookedNoPrices, DOOR_WEBHOOK_SECRET_ENV).darkReason,
    "stripe-price-not-set");
  const wholeRoad = {
    ...pricedNoHook, [DOOR_WEBHOOK_SECRET_ENV]: "whsec_door_double",
  };
  assert.equal(stripeConfig(wholeRoad, DOOR_WEBHOOK_SECRET_ENV).charging, true);
  assert.equal(stripeConfig(wholeRoad, DOOR_WEBHOOK_SECRET_ENV).darkReason, null);
  /* The stall's secret standing in the environment
   * does not light the door: the door reads its own. */
  assert.equal(stripeConfig(
    { ...pricedNoHook, STRIPE_WEBHOOK_SECRET: "whsec_stall_double" },
    DOOR_WEBHOOK_SECRET_ENV).charging, false);

  /* The shop: key + its own secret, or dark. */
  assert.equal(shopConfig({}).charging, false);
  assert.equal(shopConfig(key).charging, false);
  assert.equal(shopConfig(
    { STRIPE_WEBHOOK_SECRET: "whsec_stall_double", ...key }).charging, false);
  assert.equal(shopConfig(
    { ...key, [SHOP_ENV.webhookSecret]: "whsec_shop_double" }).charging, true);
  const items = shopConfig({}).items;
  assert.equal(items["tensor-band"].sellable, true);
  assert.equal(items["tensor-band"].priceCents, 4444);
  assert.equal(items["tensor-band-pair"].priceCents, 8888);
});

test("a tier checkout refuses while the door's own webhook secret is unset", async () => {
  const env = {
    STRIPE_SECRET_KEY: "sk_test_double",
    STRIPE_PRICE_CONNECTED: "price_connected_double",
  };
  const out = await createCheckoutSession({
    env, transport: noTransport, tier: "connected", keeper: "keeper-1",
    successUrl: "https://codexofreality.org/ok",
    cancelUrl: "https://codexofreality.org/no",
  });
  assert.equal(out.ok, false);
  assert.equal(out.reason, "stripe-webhook-not-set");
});

test("a paid shop session for the wrong amount records nothing", () => {
  const base = {
    type: "checkout.session.completed",
    data: { object: {
      id: "cs_test_1", payment_status: "paid",
      payment_method_types: ["card"],
      metadata: { item: "tensor-band" },
    } },
  };
  const wrongAmount = orderFromCheckoutCompleted({
    ...base, data: { object: {
      ...base.data.object, amount_total: 4443, currency: "usd",
    } },
  }, "2026-11-27T00:00:00.000Z");
  assert.equal(wrongAmount.ok, false);
  assert.equal(wrongAmount.reason, "order-amount-mismatch");
  const wrongCurrency = orderFromCheckoutCompleted({
    ...base, data: { object: {
      ...base.data.object, amount_total: 4444, currency: "eur",
    } },
  }, "2026-11-27T00:00:00.000Z");
  assert.equal(wrongCurrency.reason, "order-amount-mismatch");
  const exact = orderFromCheckoutCompleted({
    ...base, data: { object: {
      ...base.data.object, amount_total: 4444, currency: "usd",
    } },
  }, "2026-11-27T00:00:00.000Z");
  assert.equal(exact.ok, true);
  assert.equal(exact.order.amountTotalCents, 4444);
});

test("the context law: previews never charge on any till", async () => {
  /* Nov 29, 2026 — the same law as the stall's, on the
   * shared core and the shop's own core (stripe-core's
   * context helpers): off production, charging is false
   * however complete the environment stands, the dark
   * reason names the context, and every checkout road
   * refuses before any transport call. */
  const doorEnv = {
    STRIPE_SECRET_KEY: "sk_test_double",
    STRIPE_PRICE_CONNECTED: "price_connected_double",
    STRIPE_PRICE_AGENT_HOSTED: "price_agent_double",
    [DOOR_WEBHOOK_SECRET_ENV]: "whsec_door_double",
    STRIPE_WEBHOOK_SECRET: "whsec_stall_double",
    [SHOP_ENV.webhookSecret]: "whsec_shop_double",
  };
  const previewEnv = { ...doorEnv, CONTEXT: "deploy-preview" };
  const tiers = stripeConfig(previewEnv, DOOR_WEBHOOK_SECRET_ENV);
  assert.equal(tiers.connected, true);
  assert.equal(tiers.webhook, true);
  assert.equal(tiers.charging, false);
  assert.equal(tiers.preview, true);
  assert.equal(tiers.darkReason, "preview-context");
  const tier = await createCheckoutSession({
    env: previewEnv, transport: noTransport, tier: "connected",
    keeper: "keeper-1",
    successUrl: "https://codexofreality.org/ok",
    cancelUrl: "https://codexofreality.org/no",
  });
  assert.equal(tier.ok, false);
  assert.equal(tier.reason, "preview-context");
  assert.match(tier.words, /preview copy of the site/);
  const shopCfg = shopConfig(previewEnv);
  assert.equal(shopCfg.connected, true);
  assert.equal(shopCfg.webhook, true);
  assert.equal(shopCfg.charging, false);
  assert.equal(shopCfg.preview, true);
  const shop = await createShopCheckout({
    env: previewEnv, transport: noTransport, item: "tensor-band",
    successUrl: "https://codexofreality.org/shop.html?order=placed",
    cancelUrl: "https://codexofreality.org/shop.html?order=cancelled",
    siteOrigin: "https://codexofreality.org",
  });
  assert.equal(shop.ok, false);
  assert.equal(shop.reason, "preview-context");
  /* Production named, and production by absence, stand
   * exactly as before the law. */
  assert.equal(stripeConfig(doorEnv, DOOR_WEBHOOK_SECRET_ENV).charging, true);
  assert.equal(stripeConfig({ ...doorEnv, CONTEXT: "production" }, DOOR_WEBHOOK_SECRET_ENV).charging, true);
  assert.equal(shopConfig(doorEnv).charging, true);
});

/* ------------------------------------------------------------------ */
/* Stage E — account-stamped shop orders + the shop my-orders read     */
/* (purchases-reach-the-spark). The shop function verifies the         */
/* keeper's account session with the accounts core's readSession       */
/* over ACCOUNTS_SESSION_SECRET, exactly as the stall does (Stage A);  */
/* these proofs cover the core's stamping and recording, the read's    */
/* matching and leaning, and the calendar download-again mint.         */
/* ------------------------------------------------------------------ */

const SHOP_ACCT_SECRET = "acct-session-test-secret";
const SHOP_ACCT_ID = "acct-0123456789abcdef01234567";
const SHOP_OTHER_ACCT_ID = "acct-fedcba9876543210fedcba98";
const SHOP_NOW_MS = 1_800_000_000_000;
const SHOP_ENV_FULL = {
  STRIPE_SECRET_KEY: "sk_test_double",
  [SHOP_ENV.webhookSecret]: "whsec_shop_double",
};
const SHOP_URLS = {
  successUrl: "https://codexofreality.org/shop.html?order=placed",
  cancelUrl: "https://codexofreality.org/shop.html?order=cancelled",
  siteOrigin: "https://codexofreality.org",
};

function shopCompletedEvent(item, cents, { id, account } = {}) {
  return {
    type: "checkout.session.completed",
    data: { object: {
      id: id || "cs_test_shop", payment_status: "paid",
      payment_method_types: ["card"],
      amount_total: cents, currency: "usd",
      metadata: { item, ...(account ? { account } : {}) },
    } },
  };
}

function shopStoredOrder(over) {
  return {
    item: "tensor-band",
    shelf: SHOP_ITEMS["tensor-band"].shelf,
    how: "stripe-checkout",
    rail: "stripe-card",
    receivedAt: "2026-12-01T00:00:00.000Z",
    sessionId: "cs_test_shop_orders",
    amountTotalCents: 4444,
    currency: "usd",
    accountId: "",
    ...over,
  };
}

async function seedShopOrdersStore() {
  const store = new MemoryOrderStore();
  await recordOrder(store, shopStoredOrder({
    sessionId: "cs_test_shop_mine", accountId: SHOP_ACCT_ID,
  }));
  await recordOrder(store, shopStoredOrder({
    sessionId: "cs_test_shop_other", accountId: SHOP_OTHER_ACCT_ID,
    receivedAt: "2026-12-01T01:00:00.000Z",
  }));
  await recordOrder(store, shopStoredOrder({
    sessionId: "cs_test_shop_guest",
    receivedAt: "2026-12-01T02:00:00.000Z",
  }));
  return store;
}

test("stage E: the session gate the shop function applies is the accounts one", () => {
  const session = signSession(
    { accountId: SHOP_ACCT_ID, email: "keeper@example.org", exp: SHOP_NOW_MS + 60_000 },
    SHOP_ACCT_SECRET);
  const read = readSession(session, SHOP_ACCT_SECRET, SHOP_NOW_MS);
  assert.equal(read && read.accountId, SHOP_ACCT_ID);
  assert.equal(readSession("bogus", SHOP_ACCT_SECRET, SHOP_NOW_MS), null);
  const expired = signSession(
    { accountId: SHOP_ACCT_ID, email: "keeper@example.org", exp: SHOP_NOW_MS - 1 },
    SHOP_ACCT_SECRET);
  assert.equal(readSession(expired, SHOP_ACCT_SECRET, SHOP_NOW_MS), null);
});

test("stage E: checkout with a verified account stamps metadata[account]; the shop order records accountId", async () => {
  const capture = {};
  const out = await createShopCheckout({
    env: SHOP_ENV_FULL, transport: recordingTransport(capture),
    item: "tensor-band", account: SHOP_ACCT_ID, ...SHOP_URLS,
  });
  assert.equal(out.ok, true);
  const sent = new URLSearchParams(capture.options.body);
  assert.equal(sent.get("metadata[account]"), SHOP_ACCT_ID);
  assert.equal(sent.get("metadata[item]"), "tensor-band");
  const resolved = orderFromCheckoutCompleted(
    shopCompletedEvent("tensor-band", 4444, { id: "cs_test_shop_acct", account: SHOP_ACCT_ID }),
    "2026-12-01T00:00:00.000Z");
  assert.equal(resolved.ok, true);
  assert.equal(resolved.order.accountId, SHOP_ACCT_ID);
  const store = new MemoryOrderStore();
  await recordOrder(store, resolved.order);
  assert.equal((await readOrder(store, "cs_test_shop_acct")).accountId, SHOP_ACCT_ID);
});

test("stage E: unstamped shop checkout is unchanged — no metadata, no account on the order", async () => {
  for (const account of [undefined, "", "not-an-account-id", null]) {
    const capture = {};
    const out = await createShopCheckout({
      env: SHOP_ENV_FULL, transport: recordingTransport(capture),
      item: "tensor-band", account, ...SHOP_URLS,
    });
    assert.equal(out.ok, true, String(account));
    const sent = new URLSearchParams(capture.options.body);
    assert.equal(sent.get("metadata[account]"), null, String(account));
  }
  const resolved = orderFromCheckoutCompleted(
    shopCompletedEvent("tensor-band", 4444, { id: "cs_test_shop_guest" }),
    "2026-12-01T00:00:00.000Z");
  assert.equal(resolved.ok, true);
  assert.equal(resolved.order.accountId, "");
});

test("stage E: shop my-orders refuses without an account id", async () => {
  const store = await seedShopOrdersStore();
  for (const accountId of [undefined, "", null]) {
    const out = await readMyShopOrders(store, { accountId });
    assert.equal(out.ok, false, String(accountId));
    assert.equal(out.reason, "session", String(accountId));
    assert.equal(out.orders, undefined);
  }
});

test("stage E: shop my-orders matches only the owner's orders, lean rows only", async () => {
  const store = await seedShopOrdersStore();
  const out = await readMyShopOrders(store, {
    accountId: SHOP_ACCT_ID, email: "keeper@example.org",
    env: SHOP_ENV_FULL, siteOrigin: "https://codexofreality.org",
  });
  assert.equal(out.ok, true);
  assert.deepEqual(out.orders.map((o) => o.sessionId), ["cs_test_shop_mine"]);
  const row = out.orders[0];
  assert.deepEqual(Object.keys(row).sort(),
    ["amountTotalCents", "currency", "item", "receivedAt", "sessionId", "shelf"]);
  assert.equal(row.item, "tensor-band");
  assert.equal(row.shelf, "Tensor Band — Single Band");
  assert.equal(row.amountTotalCents, 4444);
  assert.equal(row.currency, "usd");
  /* The other keeper sees exactly their own; the guest
   * order matches nobody. */
  const other = await readMyShopOrders(store, {
    accountId: SHOP_OTHER_ACCT_ID, email: "other@example.org",
    env: SHOP_ENV_FULL, siteOrigin: "https://codexofreality.org",
  });
  assert.deepEqual(other.orders.map((o) => o.sessionId), ["cs_test_shop_other"]);
});

test("stage E: shop my-orders is bounded to the latest 50 index entries", async () => {
  const store = new MemoryOrderStore();
  for (let i = 0; i < 55; i++) {
    await recordOrder(store, shopStoredOrder({
      sessionId: `cs_test_shop_bound_${String(i).padStart(3, "0")}`,
      accountId: SHOP_ACCT_ID,
    }));
  }
  const out = await readMyShopOrders(store, { accountId: SHOP_ACCT_ID });
  assert.equal(out.ok, true);
  assert.equal(out.orders.length, 50);
  assert.equal(out.orders[0].sessionId, "cs_test_shop_bound_005");
  assert.equal(out.orders[49].sessionId, "cs_test_shop_bound_054");
});

test("stage E: a calendar row carries a minted download URL for the owner's stamped order — and the token verifies", async () => {
  const store = new MemoryOrderStore();
  await recordOrder(store, shopStoredOrder({
    item: CALENDAR_ITEM_ID, shelf: SHOP_ITEMS[CALENDAR_ITEM_ID].shelf,
    sessionId: "cs_test_cal_mine", accountId: SHOP_ACCT_ID,
    amountTotalCents: 999,
  }));
  await recordOrder(store, shopStoredOrder({
    item: CALENDAR_ITEM_ID, shelf: SHOP_ITEMS[CALENDAR_ITEM_ID].shelf,
    sessionId: "cs_test_cal_other", accountId: SHOP_OTHER_ACCT_ID,
    amountTotalCents: 999, receivedAt: "2026-12-01T01:00:00.000Z",
  }));
  const out = await readMyShopOrders(store, {
    accountId: SHOP_ACCT_ID, email: "keeper@example.org",
    env: SHOP_ENV_FULL, siteOrigin: "https://codexofreality.org",
  });
  assert.equal(out.ok, true);
  /* Only the owner's order stands — the other keeper's
   * calendar order is not listed, so no link for it can
   * be minted by this read at all. */
  assert.deepEqual(out.orders.map((o) => o.sessionId), ["cs_test_cal_mine"]);
  const row = out.orders[0];
  assert.equal(typeof row.downloadUrl, "string");
  assert.ok(row.downloadUrl.startsWith(
    "https://codexofreality.org/.netlify/functions/calendar-download?token="));
  const token = new URL(row.downloadUrl).searchParams.get("token");
  const verdict = verifyCalendarDownloadToken(SHOP_ENV_FULL, token);
  assert.equal(verdict.ok, true);
  assert.equal(verdict.email, "keeper@example.org");
  assert.equal(verdict.sessionId, "cs_test_cal_mine");
  /* The presented email only binds the token: presenting
   * a different email still answers only the session
   * owner's own orders — it pulls no one else's. */
  const rebound = await readMyShopOrders(store, {
    accountId: SHOP_ACCT_ID, email: "someone-else@example.org",
    env: SHOP_ENV_FULL, siteOrigin: "https://codexofreality.org",
  });
  assert.deepEqual(rebound.orders.map((o) => o.sessionId), ["cs_test_cal_mine"]);
  const reboundToken = new URL(rebound.orders[0].downloadUrl)
    .searchParams.get("token");
  assert.equal(
    verifyCalendarDownloadToken(SHOP_ENV_FULL, reboundToken).email,
    "someone-else@example.org");
});

test("stage E: with the shop secret unset, the calendar row stands and the URL is omitted", async () => {
  const store = new MemoryOrderStore();
  await recordOrder(store, shopStoredOrder({
    item: CALENDAR_ITEM_ID, shelf: SHOP_ITEMS[CALENDAR_ITEM_ID].shelf,
    sessionId: "cs_test_cal_dark", accountId: SHOP_ACCT_ID,
    amountTotalCents: 999,
  }));
  const out = await readMyShopOrders(store, {
    accountId: SHOP_ACCT_ID, email: "keeper@example.org",
    env: {}, siteOrigin: "https://codexofreality.org",
  });
  assert.equal(out.ok, true);
  assert.equal(out.orders.length, 1);
  assert.equal(out.orders[0].item, CALENDAR_ITEM_ID);
  assert.ok(!("downloadUrl" in out.orders[0]),
    "the mint fails closed: no secret, no URL, the row still stands");
});
