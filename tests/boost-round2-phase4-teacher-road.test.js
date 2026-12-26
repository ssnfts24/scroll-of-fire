/*
 * BOOST PROGRAMME ROUND 2 — PHASE 4: THE TEACHER'S ROAD, MADE CLEAN.
 *
 * The battery for defects D1, D2, D3 named in Round 1's
 * Phase 4 report (boost-phase4-teacher-ready-2026-12-11.md
 * §2.4):
 *
 *   D1 — the account page had no Deep/Deepest purchase
 *        control calling the deep door's checkout action.
 *        Proven here: the control stands on the page, the
 *        page's client sends the right action in the right
 *        shape to the deep door, and the door's refusals
 *        are carried in the page's own words in the door's
 *        order. The signed-in visual verification remains
 *        Aaron's / the browser's — NOT proven here.
 *   D2 — no keeper cancel road: the session-gated portal
 *        action in the deep door + the account face's
 *        manage control. Proven here against fixtures
 *        only: gate refusals, the portal session request
 *        built correctly, the no-customer refusal. No live
 *        charge, no real subscription, no real portal.
 *   D3 — customer.subscription.deleted with an unreadable
 *        subscription stranded the standing at the bought
 *        tier. Proven here: deleted + failed read-back
 *        writes floor from the event's own payload with
 *        meter history intact; deleted + readable
 *        subscription still follows the read-back; the
 *        other acted events are unchanged (an updated
 *        event with a failed read-back still writes
 *        nothing).
 *
 * All Stripe values below are bench fixtures, not
 * credentials. Nothing here touches a live road.
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

import { createDoubleStore } from "../netlify/functions/lib/accounts-store-double.mjs";
import {
  createDeepMeter, readStanding, applyDeepStripeEvent,
  portalForAccount, effectiveTier,
} from "../netlify/functions/lib/deep-core.mjs";
import {
  createDeepPortalSession,
} from "../netlify/functions/lib/stripe-core.mjs";
import { signSession } from "../netlify/functions/lib/accounts-core.mjs";

const T0 = Date.parse("2026-12-11T12:00:00-08:00");

const BENCH_ENV = {
  CONTEXT: "production",
  STRIPE_SECRET_KEY: "sk_test_bench_not_a_credential",
  STRIPE_PRICE_DEEP: "price_deep_bench",
  STRIPE_PRICE_DEEPEST: "price_deepest_bench",
  STRIPE_DEEP_WEBHOOK_SECRET: "whsec_bench_not_a_credential",
  DEEP_MIND_API_KEY: "bench-key-not-a-credential",
};

/* A Stripe transport on command: serves subscription
 * reads from a table (absent id = Stripe cannot read it
 * back), captures checkout and portal session requests. */
function stubStripe(subscriptions = {}) {
  const calls = [];
  const transport = async (url, init) => {
    calls.push({ url, init });
    if (url.includes("/checkout/sessions")) {
      return { status: 200, json: { id: "cs_bench", url: "https://checkout.stripe.com/bench" } };
    }
    if (url.includes("/billing_portal/sessions")) {
      return { status: 200, json: { id: "bps_bench", url: "https://billing.stripe.com/bench" } };
    }
    const m = url.match(/\/subscriptions\/(.+)$/);
    if (m && subscriptions[m[1]]) return { status: 200, json: subscriptions[m[1]] };
    return { status: 404, json: {} };
  };
  return { transport, calls };
}

function stripeSub(id, { status = "active", price = "price_deep_bench", customer = "cus_bench", accountId = null } = {}) {
  return {
    id, customer, status,
    current_period_end: 1798761600,
    items: { data: [{ price: { id: price } }] },
    metadata: accountId ? { accountId } : {},
  };
}

async function standingDoc(store, accountId, fields) {
  await store.putDeepStanding({
    accountId, tier: "floor", source: "house",
    stripeCustomerId: null, stripeSubscriptionId: null,
    stripeStatus: null, currentPeriodEnd: null, updatedAt: T0,
    ...fields,
  });
}

const accountPageHtml = readFileSync(new URL("../docs/account.html", import.meta.url), "utf8");
// CSP cure (Dec 25, 2026): the page's own wiring script moved to an
// external file under assets/js/inline/; page assertions read the page
// together with the script files it loads, as the browser does.
const accountHtml = accountPageHtml + "\n" + [...accountPageHtml.matchAll(/src="assets\/js\/inline\/([a-f0-9]+\.js)"/g)]
  .map((m) => readFileSync(new URL("../docs/assets/js/inline/" + m[1], import.meta.url), "utf8"))
  .join("\n");
const sparkAccountJs = readFileSync(new URL("../docs/assets/js/spark-account.js", import.meta.url), "utf8");

/* ---------- D1: the purchase control stands on the page ---------- */

test("D1 — the account page carries Deep and Deepest purchase controls and the manage control, inside the signed-in face", () => {
  for (const id of [
    "acct-deep-buy-deep", "acct-deep-buy-deepest", "acct-deep-manage",
    "acct-deep-standing", "acct-deep-note", "acct-home-deep",
  ]) {
    assert.ok(accountHtml.includes(`id="${id}"`), `account.html carries #${id}`);
  }
  // the deep room stands inside the signed-in block, not the signed-out one
  const signedInAt = accountHtml.indexOf('id="signed-in"');
  const deepAt = accountHtml.indexOf('id="acct-home-deep"');
  assert.ok(signedInAt > -1 && deepAt > signedInAt, "the deep room is inside the signed-in face");
  // the prices the page names are the prices the code holds
  assert.ok(accountHtml.includes("Deep — $5 a month"));
  assert.ok(accountHtml.includes("Deepest — $15 a month"));
  // the controls are wired to the door's actions, in the page's own script
  assert.ok(accountHtml.includes('deepCheckout("deep")'));
  assert.ok(accountHtml.includes('deepCheckout("deepest")'));
  assert.ok(accountHtml.includes("api.deepPortal()"));
  assert.ok(accountHtml.includes("renderDeep()"));
  // every refusal the door can give the two actions has plain words here
  for (const reason of [
    "preview-context", "stripe-not-connected", "tier-never-sold",
    "stripe-price-not-set", "stripe-webhook-not-set", "account-required",
    "session", "no-stripe-customer", "stripe-session-failed",
  ]) {
    assert.ok(accountHtml.includes(`case "${reason}"`), `page words for ${reason}`);
  }
});

/* ---------- D1: the client sends the right shape to the deep door ---------- */

/* Loads spark-account.js in a sandbox with a stub
 * localStorage holding a session and a capturing fetch. */
function loadClient() {
  const sent = [];
  const storageData = new Map([
    ["sof.account.session.v1", "bench-session-value"],
    ["sof.account.email.v1", "keeper@example.org"],
  ]);
  const sandbox = {
    console,
    localStorage: {
      getItem: (k) => (storageData.has(k) ? storageData.get(k) : null),
      setItem: (k, v) => storageData.set(k, String(v)),
      removeItem: (k) => storageData.delete(k),
    },
    fetch: async (url, init) => {
      sent.push({ url, init });
      return {
        status: 200,
        json: async () => ({ ok: true, url: "https://checkout.stripe.com/bench" }),
      };
    },
  };
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(sparkAccountJs, sandbox);
  return { api: sandbox.SparkAccount, sent };
}

test("D1 — the page client calls the deep door's checkout with the session and the tier, and follows the returned URL shape", async () => {
  const { api, sent } = loadClient();
  assert.equal(typeof api.deepCheckout, "function");
  assert.equal(typeof api.deepStanding, "function");
  assert.equal(typeof api.deepPortal, "function");
  assert.equal(api.DEEP_DOOR, "/.netlify/functions/deep");

  const r = await api.deepCheckout("deep");
  assert.equal(r.data.ok, true);
  assert.equal(r.data.url, "https://checkout.stripe.com/bench");
  assert.equal(sent.length, 1);
  assert.equal(sent[0].url, "/.netlify/functions/deep");
  assert.equal(sent[0].init.method, "POST");
  assert.deepEqual(JSON.parse(sent[0].init.body), {
    action: "checkout", session: "bench-session-value", tier: "deep",
  });

  await api.deepCheckout("deepest");
  assert.deepEqual(JSON.parse(sent[1].init.body), {
    action: "checkout", session: "bench-session-value", tier: "deepest",
  });

  await api.deepStanding();
  assert.deepEqual(JSON.parse(sent[2].init.body), {
    action: "standing", session: "bench-session-value",
  });
});

/* ---------- D2: the portal session request, built correctly ---------- */

test("D2 — createDeepPortalSession builds the Billing Portal request for the standing's customer; dark roads refuse in order", async () => {
  const { transport, calls } = stubStripe();
  const ok = await createDeepPortalSession({
    env: BENCH_ENV, transport, customerId: "cus_bench",
    returnUrl: "https://codexofreality.org/account.html?deep=portal-returned",
  });
  assert.equal(ok.ok, true);
  assert.equal(ok.url, "https://billing.stripe.com/bench");
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, "https://api.stripe.com/v1/billing_portal/sessions");
  assert.equal(calls[0].init.method, "POST");
  assert.equal(calls[0].init.headers.authorization, `Bearer ${BENCH_ENV.STRIPE_SECRET_KEY}`);
  const form = new URLSearchParams(calls[0].init.body);
  assert.equal(form.get("customer"), "cus_bench");
  assert.equal(form.get("return_url"), "https://codexofreality.org/account.html?deep=portal-returned");

  // refusal order: preview first, then not-connected, then the customer shape
  const preview = await createDeepPortalSession({
    env: { ...BENCH_ENV, CONTEXT: "deploy-preview" }, transport,
    customerId: "cus_bench", returnUrl: "x",
  });
  assert.equal(preview.ok, false);
  assert.equal(preview.reason, "preview-context");

  const noKey = { ...BENCH_ENV };
  delete noKey.STRIPE_SECRET_KEY;
  const dark = await createDeepPortalSession({
    env: noKey, transport, customerId: "cus_bench", returnUrl: "x",
  });
  assert.equal(dark.ok, false);
  assert.equal(dark.reason, "stripe-not-connected");

  const noCustomer = await createDeepPortalSession({
    env: BENCH_ENV, transport, customerId: null, returnUrl: "x",
  });
  assert.equal(noCustomer.ok, false);
  assert.equal(noCustomer.reason, "customer-required");
  assert.equal(calls.length, 1); // no refusal ever reached Stripe
});

test("D2 — portalForAccount reads the customer from the standing alone, and refuses standings with none", async () => {
  const store = createDoubleStore();
  const { transport, calls } = stubStripe();

  // no standing at all
  const none = await portalForAccount(store, BENCH_ENV, transport, "acct-none", "x");
  assert.equal(none.ok, false);
  assert.equal(none.reason, "no-stripe-customer");

  // a floor standing (no Stripe customer)
  await standingDoc(store, "acct-floor", {});
  const floor = await portalForAccount(store, BENCH_ENV, transport, "acct-floor", "x");
  assert.equal(floor.ok, false);
  assert.equal(floor.reason, "no-stripe-customer");

  // an own-key standing (the keeper's own money — not this door's portal)
  await standingDoc(store, "acct-own", { tier: "own-key", source: "keeper" });
  const own = await portalForAccount(store, BENCH_ENV, transport, "acct-own", "x");
  assert.equal(own.ok, false);
  assert.equal(own.reason, "no-stripe-customer");
  assert.equal(calls.length, 0);

  // a bought standing opens the portal for ITS customer
  await standingDoc(store, "acct-deep", {
    tier: "deep", source: "stripe", stripeStatus: "active",
    stripeCustomerId: "cus_bench", stripeSubscriptionId: "sub_1",
  });
  const ok = await portalForAccount(store, BENCH_ENV, transport, "acct-deep",
    "https://codexofreality.org/account.html?deep=portal-returned");
  assert.equal(ok.ok, true);
  assert.equal(ok.url, "https://billing.stripe.com/bench");
  const form = new URLSearchParams(calls[0].init.body);
  assert.equal(form.get("customer"), "cus_bench");
});

/* ---------- D2: the door's gate stands over the portal action ---------- */

test("D2 — the deep door refuses the portal action without a session, and with a session for no account", async () => {
  process.env.ACCOUNTS_STORE = "double";
  process.env.ACCOUNTS_SESSION_SECRET = "bench-session-secret";
  const { default: handler } = await import("../netlify/functions/deep.mjs");
  const post = (body) => handler(new Request("https://codexofreality.org/api/deep", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }));

  const noSession = await post({ action: "portal" });
  assert.equal(noSession.status, 401);
  assert.equal((await noSession.json()).reason, "session");

  // a truly signed session, but for an account the door's store does not hold
  const forged = signSession(
    { accountId: "acct-not-in-store", exp: Date.now() + 60000 },
    "bench-session-secret");
  const noAccount = await post({ action: "portal", session: forged });
  assert.equal(noAccount.status, 401);
  assert.equal((await noAccount.json()).reason, "session");

  // and the page client sends the portal action in the same shape
  const { api, sent } = loadClient();
  await api.deepPortal();
  assert.deepEqual(JSON.parse(sent[0].init.body), {
    action: "portal", session: "bench-session-value",
  });
});

/* ---------- D3: the deleted fall ---------- */

test("D3 — deleted event + failed read-back: the standing falls to floor from the event's own payload, meter history intact", async () => {
  const store = createDoubleStore();
  const meter = createDeepMeter(store, { nowFn: () => T0 });
  await standingDoc(store, "acct-d3", {
    tier: "deep", source: "stripe", stripeStatus: "active",
    stripeCustomerId: "cus_bench", stripeSubscriptionId: "sub_gone",
    currentPeriodEnd: "2027-01-08T00:00:00.000Z",
  });
  // counted history stands in the meter before the cancellation
  await meter.noteCall("acct-d3", "deep", 0.011);
  await meter.noteCall("acct-d3", "deep", 0.009);

  // Stripe's table holds no sub_gone: the read-back fails (404)
  const { transport } = stubStripe({});
  const deleted = {
    type: "customer.subscription.deleted",
    data: { object: stripeSub("sub_gone", { status: "canceled", accountId: "acct-d3" }) },
  };
  const result = await applyDeepStripeEvent(store, BENCH_ENV, transport, deleted, T0);
  assert.equal(result.ok, true);
  assert.equal(result.granted, true);
  assert.equal(result.via, "event-payload");
  assert.equal(result.tier, "floor");

  const doc = await store.getDeepStanding("acct-d3");
  assert.equal(doc.source, "stripe");
  assert.equal(doc.tier, "deep"); // the bought tier is retained on the record…
  assert.equal(doc.stripeStatus, "canceled"); // …under a status that floors it
  assert.equal(doc.stripeSubscriptionId, "sub_gone");
  assert.equal(doc.stripeCustomerId, "cus_bench");
  assert.equal(effectiveTier(doc), "floor");

  const standing = await readStanding(store, meter, "acct-d3");
  assert.equal(standing.tier, "floor");
  // the meter's counted history was NOT erased by the fall
  assert.equal(standing.meter.calls, 2);
  assert.equal(standing.meter.cost_usd, 0.02);
});

test("D3 — deleted event + readable subscription: the standing follows the read-back, not the payload", async () => {
  const store = createDoubleStore();
  await standingDoc(store, "acct-d3b", {
    tier: "deepest", source: "stripe", stripeStatus: "active",
    stripeCustomerId: "cus_bench", stripeSubscriptionId: "sub_live",
  });
  // Stripe reads the subscription back as canceled on the deepest price
  const subs = { sub_live: stripeSub("sub_live", { status: "canceled", price: "price_deepest_bench" }) };
  const { transport } = stubStripe(subs);
  // the payload (misleadingly) claims active on the deep price
  const deleted = {
    type: "customer.subscription.deleted",
    data: { object: stripeSub("sub_live", { status: "active", price: "price_deep_bench" }) },
  };
  const result = await applyDeepStripeEvent(store, BENCH_ENV, transport, deleted, T0);
  assert.equal(result.granted, true);
  assert.equal(result.via, undefined); // the read-back road, not the fall
  const doc = await store.getDeepStanding("acct-d3b");
  assert.equal(doc.tier, "deepest"); // from the read-back's price
  assert.equal(doc.stripeStatus, "canceled"); // from the read-back's status
  assert.equal(effectiveTier(doc), "floor");
});

test("D3 — the other acted events are unchanged: an updated event with a failed read-back still writes nothing", async () => {
  const store = createDoubleStore();
  await standingDoc(store, "acct-d3c", {
    tier: "deep", source: "stripe", stripeStatus: "active",
    stripeCustomerId: "cus_bench", stripeSubscriptionId: "sub_x",
  });
  const { transport } = stubStripe({}); // nothing readable
  const updated = {
    type: "customer.subscription.updated",
    data: { object: stripeSub("sub_x", { status: "canceled" }) },
  };
  const result = await applyDeepStripeEvent(store, BENCH_ENV, transport, updated, T0);
  assert.equal(result.granted, false);
  assert.equal(result.reason, "subscription-unreadable");
  const doc = await store.getDeepStanding("acct-d3c");
  assert.equal(doc.stripeStatus, "active"); // untouched — only deleted falls

  // and an event outside the five still writes nothing
  const other = await applyDeepStripeEvent(store, BENCH_ENV, transport,
    { type: "payment_intent.succeeded", data: { object: {} } }, T0);
  assert.equal(other.granted, false);
  assert.equal(other.reason, "event-not-acted-on");
});
