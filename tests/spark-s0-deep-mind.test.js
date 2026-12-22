/*
 * SPEC S0 — the deep-mind server build's battery
 * (spec: spark-s0-server-spec-2026-12-08.md §5, hand
 * Trestle; build hand Weir, Dec 8, 2026).
 *
 * The 25 proofs, bench-provable ones run here against
 * the double store and stub transports (the house's
 * core-level manner: gate-g-agent-door proves against
 * cores with one shared store; single-function handler
 * proofs ride the handler alone). Proofs 20 and 21 are
 * LIVE legs — the first real provider call's measured
 * figure, and Aaron's own first purchase seen from
 * both ends — owed after the key and the deploy, named
 * in the build record, NOT waived. Proof 2 (the
 * standing accounts battery, green-to-green) runs as
 * its own command beside this file; its counts stand in
 * the build record.
 *
 * Until this battery passes, the app keeps saying
 * unwired — that sentence stands in this build too.
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";

import { createDoubleStore } from "../netlify/functions/lib/accounts-store-double.mjs";
import {
  createDeepMeter, readStanding, askDeep, applyDeepStripeEvent,
  validateEnvelope, screenAsk, callDeepMind, effectiveTier,
  SIGHT, SIGHT_OPTION_1, SIGHT_OPTION_3, WORST_RATE_USD,
} from "../netlify/functions/lib/deep-core.mjs";
import {
  verifyWebhook, deepStripeConfig, createDeepCheckoutSession,
  DEEP_WEBHOOK_SECRET_ENV,
} from "../netlify/functions/lib/stripe-core.mjs";
import {
  enqueueJob, takeNextJob, markChecking, deliverJob, failJob, listKeepings,
} from "../netlify/functions/lib/media-core.mjs";

/* ---------- bench fixtures ---------- */

const T0 = Date.parse("2026-12-08T12:00:00-08:00"); // Tue Dec 8, noon, the farm's reckoning
const T_JAN = Date.parse("2027-01-01T00:30:00-08:00");

const BENCH_ENV = {
  CONTEXT: "production",
  STRIPE_SECRET_KEY: "sk_test_bench_not_a_credential",
  STRIPE_PRICE_DEEP: "price_deep_bench",
  STRIPE_PRICE_DEEPEST: "price_deepest_bench",
  STRIPE_DEEP_WEBHOOK_SECRET: "whsec_bench_not_a_credential",
  DEEP_MIND_API_KEY: "bench-key-not-a-credential",
};

function clock(start = T0) {
  const c = { t: start };
  return { now: () => c.t, set: (t) => { c.t = t; }, add: (ms) => { c.t += ms; } };
}

function meterFor(store, c) {
  return createDeepMeter(store, { nowFn: c.now });
}

/* A provider transport on command: answers, refuses,
 * misshapes, empties, hangs. Records every call. */
function stubProvider(behaviour) {
  const calls = [];
  const transport = async (url, init) => {
    calls.push({ url, init });
    if (behaviour === "refuse") return { status: 500, json: { error: "bench" } };
    if (behaviour === "status529") return { status: 529, json: {} };
    if (behaviour === "misshape") return { status: 200, json: { nope: true } };
    if (behaviour === "empty") {
      return { status: 200, json: { content: [{ type: "text", text: "   " }] } };
    }
    if (behaviour === "thinks-then-answers") {
      /* The 5-generation shape: adaptive thinking rides
       * first (its text omitted by the provider's
       * default display), the answer after it. */
      return {
        status: 200,
        json: {
          content: [
            { type: "thinking", thinking: "", signature: "bench-signature" },
            { type: "text", text: "Reasoned, then answered." },
          ],
          stop_reason: "end_turn",
          usage: { input_tokens: 900, output_tokens: 700 },
        },
      };
    }
    if (behaviour === "thinks-only") {
      /* The Dec 21, 2026 live empty, replayed: the
       * whole output budget spent thinking — 200,
       * thinking blocks only, stop_reason max_tokens,
       * no text at all. */
      return {
        status: 200,
        json: {
          content: [
            { type: "thinking", thinking: "", signature: "bench-signature" },
          ],
          stop_reason: "max_tokens",
          usage: {
            input_tokens: 800, output_tokens: 1024,
            output_tokens_details: { thinking_tokens: 1024 },
          },
        },
      };
    }
    if (behaviour === "throw") throw new TypeError("bench network down");
    if (behaviour === "hang") {
      await new Promise((r) => setTimeout(r, 300));
      return { status: 200, json: { content: [{ type: "text", text: "too late" }] } };
    }
    if (behaviour === "long") {
      const text = ("A full sentence of reasoning. ").repeat(300);
      return { status: 200, json: { content: [{ type: "text", text }], usage: { input_tokens: 10, output_tokens: 10 } } };
    }
    if (behaviour === "no-usage") {
      return { status: 200, json: { content: [{ type: "text", text: "An answer with no figure." }] } };
    }
    // "answer": a plain returned answer with a usage figure
    return {
      status: 200,
      json: {
        content: [{ type: "text", text: "Deep reasoning, in plain words." }],
        usage: { input_tokens: 1000, output_tokens: 500 },
      },
    };
  };
  return { transport, calls };
}

/* A Stripe transport serving subscription reads from a
 * table, and capturing checkout sessions. */
function stubStripe(subscriptions = {}) {
  const calls = [];
  const transport = async (url, init) => {
    calls.push({ url, init });
    if (url.includes("/checkout/sessions")) {
      return { status: 200, json: { id: "cs_bench", url: "https://checkout.stripe.com/bench" } };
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

function signPayload(raw, secret, nowSec) {
  const sig = createHmac("sha256", secret).update(`${nowSec}.${raw}`).digest("hex");
  return `t=${nowSec},v1=${sig}`;
}

async function standingDoc(store, accountId, fields) {
  await store.putDeepStanding({
    accountId, tier: "floor", source: "house",
    stripeCustomerId: null, stripeSubscriptionId: null,
    stripeStatus: null, currentPeriodEnd: null, updatedAt: T0,
    ...fields,
  });
}

/* ---------- proof 3: standing with no deep record ---------- */

test("proof 3 — standing with no record answers floor and a zero meter; a stripe standing answers its tier", async () => {
  const store = createDoubleStore();
  const c = clock();
  const meter = meterFor(store, c);

  const none = await readStanding(store, meter, "acct-none");
  assert.equal(none.ok, true);
  assert.equal(none.tier, "floor");
  assert.equal(none.meter.calls, 0);
  assert.equal(none.meter.cost_usd, 0);
  assert.equal(none.meter.allowance_usd, 0.25);
  assert.equal(none.meter.resting, false);
  // the standing read touches no Spark record
  assert.equal(await store.getSparkRecord("acct-none"), null);

  await standingDoc(store, "acct-deep", {
    tier: "deep", source: "stripe", stripeStatus: "active",
    stripeCustomerId: "cus_bench", stripeSubscriptionId: "sub_bench",
    currentPeriodEnd: "2027-01-01T00:00:00.000Z",
  });
  const deep = await readStanding(store, meter, "acct-deep");
  assert.equal(deep.tier, "deep");
  assert.equal(deep.source, "stripe");
  assert.equal(deep.currentPeriodEnd, "2027-01-01T00:00:00.000Z");
  assert.equal(deep.meter.allowance_usd, 2.50);

  await standingDoc(store, "acct-pastdue", {
    tier: "deepest", source: "stripe", stripeStatus: "past_due",
  });
  const pastDue = await readStanding(store, meter, "acct-pastdue");
  assert.equal(pastDue.tier, "floor"); // past-due rests the deep mind
  assert.equal(effectiveTier(null), "floor");
});

/* ---------- proof 4: checkout rides the verified road ---------- */

test("proof 4 — checkout builds a subscription session carrying the account; dark roads refuse by name", async () => {
  const { transport, calls } = stubStripe();
  const ok = await createDeepCheckoutSession({
    env: BENCH_ENV, transport, accountId: "acct-1", tier: "deep",
    successUrl: "https://codexofreality.org/account.html?deep=returned",
    cancelUrl: "https://codexofreality.org/account.html?deep=cancelled",
  });
  assert.equal(ok.ok, true);
  assert.equal(ok.url, "https://checkout.stripe.com/bench");
  const form = new URLSearchParams(calls[0].init.body);
  assert.equal(form.get("mode"), "subscription");
  assert.equal(form.get("line_items[0][price]"), "price_deep_bench");
  assert.equal(form.get("metadata[accountId]"), "acct-1");
  assert.equal(form.get("subscription_data[metadata][accountId]"), "acct-1");
  assert.equal(form.get("subscription_data[metadata][tier]"), "deep");

  const noPrice = { ...BENCH_ENV };
  delete noPrice.STRIPE_PRICE_DEEP;
  const darkPrice = await createDeepCheckoutSession({
    env: noPrice, transport, accountId: "acct-1", tier: "deep",
    successUrl: "x", cancelUrl: "y",
  });
  assert.equal(darkPrice.ok, false);
  assert.equal(darkPrice.reason, "stripe-price-not-set");

  const noHook = { ...BENCH_ENV };
  delete noHook.STRIPE_DEEP_WEBHOOK_SECRET;
  const darkHook = await createDeepCheckoutSession({
    env: noHook, transport, accountId: "acct-1", tier: "deepest",
    successUrl: "x", cancelUrl: "y",
  });
  assert.equal(darkHook.ok, false);
  assert.equal(darkHook.reason, "stripe-webhook-not-set");

  const neverSold = await createDeepCheckoutSession({
    env: BENCH_ENV, transport, accountId: "acct-1", tier: "floor",
    successUrl: "x", cancelUrl: "y",
  });
  assert.equal(neverSold.ok, false);
  assert.equal(neverSold.reason, "tier-never-sold");

  const cfg = deepStripeConfig(BENCH_ENV);
  assert.equal(cfg.charging, true);
  assert.equal(cfg.darkReason, null);
});

/* ---------- proof 5: the webhook is the only tier truth ---------- */

test("proof 5 — verified events write the standing whole; forged and secretless deliveries write nothing", async () => {
  const store = createDoubleStore();
  const subs = { sub_1: stripeSub("sub_1", { accountId: "acct-w" }) };
  const { transport } = stubStripe(subs);
  const nowSec = Math.floor(T0 / 1000);

  // checkout.session.completed -> grant, whole from Stripe's facts
  const completed = {
    type: "checkout.session.completed",
    data: { object: {
      mode: "subscription", payment_status: "paid",
      subscription: "sub_1", customer: "cus_bench",
      metadata: { accountId: "acct-w", tier: "deep" },
    } },
  };
  const granted = await applyDeepStripeEvent(store, BENCH_ENV, transport, completed, T0);
  assert.equal(granted.granted, true);
  let doc = await store.getDeepStanding("acct-w");
  assert.equal(doc.tier, "deep");
  assert.equal(doc.source, "stripe");
  assert.equal(doc.stripeStatus, "active");
  assert.equal(doc.stripeSubscriptionId, "sub_1");

  // subscription.updated to past_due -> the read floors
  subs.sub_1 = stripeSub("sub_1", { status: "past_due", accountId: "acct-w" });
  const updated = { type: "customer.subscription.updated", data: { object: { id: "sub_1", customer: "cus_bench", metadata: { accountId: "acct-w" } } } };
  await applyDeepStripeEvent(store, BENCH_ENV, transport, updated, T0);
  doc = await store.getDeepStanding("acct-w");
  assert.equal(doc.stripeStatus, "past_due");
  assert.equal(effectiveTier(doc), "floor");

  // invoice.payment_failed resolves through the stored ids
  const failed = { type: "invoice.payment_failed", data: { object: { subscription: "sub_1", customer: "cus_bench" } } };
  const failResult = await applyDeepStripeEvent(store, BENCH_ENV, transport, failed, T0);
  assert.equal(failResult.granted, true);
  assert.equal(failResult.accountId, "acct-w");

  // subscription.deleted -> canceled -> floors
  subs.sub_1 = stripeSub("sub_1", { status: "canceled", accountId: "acct-w" });
  const deleted = { type: "customer.subscription.deleted", data: { object: { id: "sub_1", customer: "cus_bench" } } };
  await applyDeepStripeEvent(store, BENCH_ENV, transport, deleted, T0);
  doc = await store.getDeepStanding("acct-w");
  assert.equal(doc.stripeStatus, "canceled");
  assert.equal(effectiveTier(doc), "floor");

  // an event outside the five is not acted on
  const other = await applyDeepStripeEvent(store, BENCH_ENV, transport,
    { type: "payment_intent.succeeded", data: { object: {} } }, T0);
  assert.equal(other.granted, false);
  assert.equal(other.reason, "event-not-acted-on");

  // a foreign subscription (not a deep price, not ours) writes nothing
  subs.sub_foreign = stripeSub("sub_foreign", { price: "price_spatt_bench", accountId: "acct-w" });
  const foreign = await applyDeepStripeEvent(store, BENCH_ENV, transport,
    { type: "customer.subscription.created", data: { object: { id: "sub_foreign", customer: "cus_x", metadata: { accountId: "acct-w" } } } }, T0);
  assert.equal(foreign.granted, false);
  assert.equal(foreign.reason, "event-not-acted-on");
  doc = await store.getDeepStanding("acct-w");
  assert.equal(doc.stripeSubscriptionId, "sub_1"); // untouched

  // signature verdicts: forged refused, secretless refused, true passes
  const raw = JSON.stringify(completed);
  const forged = verifyWebhook({
    env: BENCH_ENV, rawBody: raw,
    signatureHeader: signPayload(raw, "whsec_wrong", nowSec),
    nowSeconds: nowSec, secretName: DEEP_WEBHOOK_SECRET_ENV,
  });
  assert.equal(forged.ok, false);
  const noSecretEnv = { ...BENCH_ENV };
  delete noSecretEnv.STRIPE_DEEP_WEBHOOK_SECRET;
  const secretless = verifyWebhook({
    env: noSecretEnv, rawBody: raw,
    signatureHeader: signPayload(raw, BENCH_ENV.STRIPE_DEEP_WEBHOOK_SECRET, nowSec),
    nowSeconds: nowSec, secretName: DEEP_WEBHOOK_SECRET_ENV,
  });
  assert.equal(secretless.ok, false);
  const genuine = verifyWebhook({
    env: BENCH_ENV, rawBody: raw,
    signatureHeader: signPayload(raw, BENCH_ENV.STRIPE_DEEP_WEBHOOK_SECRET, nowSec),
    nowSeconds: nowSec, secretName: DEEP_WEBHOOK_SECRET_ENV,
  });
  assert.equal(genuine.ok, true);
});

/* ---------- proof 7: the envelope caps ---------- */

test("proof 7 — envelope caps refuse by name at the stated numbers", async () => {
  const big = "x".repeat(4001);
  assert.equal(validateEnvelope({ question: big }).reason, "envelope-too-large");
  assert.equal(validateEnvelope({ question: "q".repeat(4000) }).ok, true);

  const nine = Array.from({ length: 9 }, (_, i) => ({ text: `p${i}`, source: "s" }));
  assert.equal(validateEnvelope({ question: "q", ground: nine }).reason, "envelope-too-large");
  const eight = nine.slice(0, 8);
  assert.equal(validateEnvelope({ question: "q", ground: eight }).ok, true);

  const fat = [{ text: "y".repeat(12001), source: "s" }];
  assert.equal(validateEnvelope({ question: "q", ground: fat }).reason, "envelope-too-large");

  const noCite = [{ text: "uncited", source: "" }];
  assert.equal(validateEnvelope({ question: "q", ground: noCite }).reason, "ground-shape");

  const lines41 = Array.from({ length: 41 }, () => "line");
  assert.equal(
    validateEnvelope({ question: "q", recordLines: lines41 }, SIGHT_OPTION_3).reason,
    "envelope-too-large");
});

/* ---------- proof 8: the sight ruling ---------- */

test("proof 8 — under the ruling (Option 2) recordLines are refused if sent; Option 1 refuses ground; Option 3 opens lines", async () => {
  const withLines = { question: "q", recordLines: ["a record line"] };
  assert.equal(validateEnvelope(withLines, SIGHT).reason, "sight-not-open");
  assert.equal(validateEnvelope(withLines).reason, "sight-not-open"); // SIGHT is the default

  const withGround = { question: "q", ground: [{ text: "cited", source: "the library" }] };
  assert.equal(validateEnvelope(withGround, SIGHT).ok, true);
  assert.equal(validateEnvelope(withGround, SIGHT_OPTION_1).reason, "sight-not-open");
  assert.equal(validateEnvelope({ question: "q" }, SIGHT_OPTION_1).ok, true);
  assert.equal(validateEnvelope(withLines, SIGHT_OPTION_3).ok, true);
});

/* ---------- proof 9: the screen stands twice ---------- */

test("proof 9 — a seed, passport, or key shape in any field is refused by class and nothing is sent", async () => {
  assert.equal(screenAsk({ question: "my seed is spark1-9-233-0-16m87ch4 ok" }), "seed");
  assert.equal(screenAsk({
    question: "plain",
    ground: [{ text: "the passport SPK1-9-233-0-16M87CH4-KAMI-60 shows", source: "s" }],
  }), "passport");
  assert.equal(screenAsk({ question: "key sk-ant-benchbenchbench inside" }), "key");
  assert.equal(screenAsk({ question: "an ordinary question about tides" }), null);

  const store = createDoubleStore();
  const c = clock();
  const meter = meterFor(store, c);
  const { transport, calls } = stubProvider("answer");
  const refused = await askDeep(store, {
    env: BENCH_ENV, meter, providerTransport: transport,
  }, {
    accountId: "acct-s",
    body: { question: "here is spark1-9-233-0-16m87ch4" },
  });
  assert.equal(refused.ok, false);
  assert.equal(refused.reason, "screened");
  assert.equal(refused.class, "seed");
  assert.equal(calls.length, 0); // nothing was sent
});

/* ---------- proofs 10 + 12: the floor taste and the roll ---------- */

test("proof 10 — the floor taste: the daily cap binds first, the eleventh ask rests", async () => {
  const store = createDoubleStore();
  const c = clock();
  const meter = meterFor(store, c);
  const { transport } = stubProvider("answer");
  const deps = { env: BENCH_ENV, meter, providerTransport: transport };
  for (let i = 0; i < 10; i++) {
    const r = await askDeep(store, deps, { accountId: "acct-f", body: { question: `q${i}` } });
    assert.equal(r.ok, true, `call ${i + 1} should stand`);
  }
  const state = await meter.stateForReport("acct-f", "floor");
  assert.equal(state.calls, 10);
  assert.ok(state.cost_usd < 0.25, "the daily cap bound before the money did");
  const eleventh = await askDeep(store, deps, { accountId: "acct-f", body: { question: "once more" } });
  assert.equal(eleventh.ok, false);
  assert.equal(eleventh.reason, "resting");
});

test("proof 12 — a new month rolls the ledger fresh, and the roll stands written with no call after it", async () => {
  const store = createDoubleStore();
  const c = clock();
  const meter = meterFor(store, c);
  await meter.noteCall("acct-r", "deep", 1.25);
  let doc = await store.getDeepMeter("acct-r");
  assert.equal(doc.depth.month, "2026-12");
  assert.equal(doc.depth.cost_usd, 1.25);

  c.set(T_JAN);
  const report = await meter.stateForReport("acct-r", "deep"); // a bare read rolls
  assert.equal(report.month, "2027-01");
  assert.equal(report.calls, 0);
  assert.equal(report.cost_usd, 0);
  doc = await store.getDeepMeter("acct-r");
  assert.equal(doc.depth.month, "2027-01"); // written, though no call followed
  assert.equal(doc.depth.calls, 0);
});

/* ---------- proof 11: the counted allowance's arithmetic ---------- */

test("proof 11 — Deep at $2.50 counted: five $0.60 calls stand, the sixth rests", async () => {
  const store = createDoubleStore();
  const c = clock();
  const meter = meterFor(store, c);
  await standingDoc(store, "acct-d", { tier: "deep", source: "stripe", stripeStatus: "active" });
  for (let i = 0; i < 5; i++) {
    assert.equal(await meter.allowsCall("acct-d", "deep"), true, `call ${i + 1} allowed`);
    await meter.noteCall("acct-d", "deep", 0.60);
  }
  const state = await meter.stateForReport("acct-d", "deep");
  assert.equal(state.calls, 5);
  assert.equal(state.cost_usd, 3.00);
  assert.equal(await meter.allowsCall("acct-d", "deep"), false);
  assert.equal(state.resting, true);
});

/* ---------- proof 13: the own-key road ---------- */

test("proof 13 — own-key: no header refuses, the header rides the one call, and our meter counts no cost", async () => {
  const store = createDoubleStore();
  const c = clock();
  const meter = meterFor(store, c);
  await standingDoc(store, "acct-k", { tier: "own-key", source: "keeper" });
  const { transport, calls } = stubProvider("answer");
  const deps = { env: BENCH_ENV, meter, providerTransport: transport };

  const absent = await askDeep(store, deps, { accountId: "acct-k", body: { question: "q" } });
  assert.equal(absent.ok, false);
  assert.equal(absent.reason, "own-key-absent");
  assert.equal(calls.length, 0); // never fell back to Aaron's key

  const rode = await askDeep(store, deps, {
    accountId: "acct-k", body: { question: "q" }, ownKeyHeader: "keeper-bench-key",
  });
  assert.equal(rode.ok, true);
  assert.equal(calls[0].init.headers["x-api-key"], "keeper-bench-key");
  assert.equal(rode.cost.source, "keeper");
  const state = await meter.stateForReport("acct-k", "own-key");
  assert.equal(state.calls, 1);
  assert.equal(state.cost_usd, 0); // the keeper's money never enters our counted cost

  // and it never rests a later house tier in the same month
  await standingDoc(store, "acct-k", { tier: "deep", source: "stripe", stripeStatus: "active" });
  assert.equal(await meter.allowsCall("acct-k", "deep"), true);
});

/* ---------- proof 14: the meter fails closed ---------- */

test("proof 14 — a meter that cannot be read fails the channel closed: no provider call, resting shape", async () => {
  const store = createDoubleStore();
  const broken = {
    ...store,
    getDeepMeter: async () => { throw new Error("bench store down"); },
  };
  const c = clock();
  const meter = meterFor(broken, c);
  const { transport, calls } = stubProvider("answer");
  const r = await askDeep(broken, {
    env: BENCH_ENV, meter, providerTransport: transport,
  }, { accountId: "acct-x", body: { question: "q" } });
  assert.equal(r.ok, false);
  assert.equal(r.reason, "resting");
  assert.equal(calls.length, 0);
});

/* ---------- proof 15 + §2.6: outcomes apart, the resting line ---------- */

test("proof 15 — refused, resting, and no-answer are counted apart from calls; the resting line speaks once in six hours", async () => {
  const store = createDoubleStore();
  const c = clock();
  const meter = meterFor(store, c);

  const refusing = stubProvider("answer");
  await askDeep(store, { env: BENCH_ENV, meter, providerTransport: refusing.transport },
    { accountId: "acct-o", body: { question: "spark1-9-233-0-16m87ch4" } });

  const failing = stubProvider("refuse");
  const noAns = await askDeep(store, { env: BENCH_ENV, meter, providerTransport: failing.transport },
    { accountId: "acct-o", body: { question: "a fair question" } });
  assert.equal(noAns.reason, "no-answer");

  // exhaust the floor money directly, then ask: resting
  const doc0 = await meter.readRaw("acct-o");
  doc0.depth.cost_usd = 0.25;
  await store.putDeepMeter(doc0);
  const good = stubProvider("answer");
  const rest1 = await askDeep(store, { env: BENCH_ENV, meter, providerTransport: good.transport },
    { accountId: "acct-o", body: { question: "q" } });
  assert.equal(rest1.reason, "resting");
  assert.equal(rest1.sayResting, true); // first time: the line is signalled
  const rest2 = await askDeep(store, { env: BENCH_ENV, meter, providerTransport: good.transport },
    { accountId: "acct-o", body: { question: "q" } });
  assert.equal(rest2.sayResting, false); // inside six hours: not again
  c.add(6 * 3600 * 1000 + 1);
  const rest3 = await askDeep(store, { env: BENCH_ENV, meter, providerTransport: good.transport },
    { accountId: "acct-o", body: { question: "q" } });
  assert.equal(rest3.sayResting, true); // the span passed: it may speak again

  const doc = await meter.readRaw("acct-o");
  assert.equal(doc.depth.calls, 0); // none of the three counted as a call
  assert.deepEqual(doc.depth.outcomes, { refused: 1, resting: 3, no_answer: 1 });
});

/* ---------- proofs 16–19: figures, failure classes, timeout, cap ---------- */

test("proof 16 — a returned call counts at the provider's figure when carried, else the worst rate", async () => {
  const store = createDoubleStore();
  const c = clock();
  const meter = meterFor(store, c);

  const withUsage = stubProvider("answer"); // 1000 in / 500 out at Sonnet 5.5 rates = $0.007
  const r1 = await askDeep(store, { env: BENCH_ENV, meter, providerTransport: withUsage.transport },
    { accountId: "acct-m", body: { question: "q" } });
  assert.equal(r1.ok, true);
  assert.equal(r1.cost.source, "provider");
  assert.equal(r1.cost.figure, 0.007);

  const noUsage = stubProvider("no-usage");
  const r2 = await askDeep(store, { env: BENCH_ENV, meter, providerTransport: noUsage.transport },
    { accountId: "acct-m", body: { question: "q" } });
  assert.equal(r2.ok, true);
  assert.equal(r2.cost.source, "worst-rate");
  assert.equal(r2.cost.figure, WORST_RATE_USD);

  const state = await meter.stateForReport("acct-m", "floor");
  assert.equal(state.calls, 2);
  assert.equal(state.cost_usd, 0.057);
});

test("proof 17 — provider failure is a line with its class, never a fake answer, and counts nothing", async () => {
  const store = createDoubleStore();
  const c = clock();
  const meter = meterFor(store, c);
  const cases = [
    ["refuse", "500"], ["status529", "529"], ["misshape", "shape"],
    ["empty", "empty"], ["throw", "TypeError"],
  ];
  for (const [behaviour, cls] of cases) {
    const { transport } = stubProvider(behaviour);
    const r = await askDeep(store, { env: BENCH_ENV, meter, providerTransport: transport },
      { accountId: "acct-n", body: { question: "q" } });
    assert.equal(r.ok, false, behaviour);
    assert.equal(r.reason, "no-answer", behaviour);
    assert.equal(r.class, cls, behaviour);
    assert.equal(r.answer, undefined, behaviour);
  }
  const doc = await meter.readRaw("acct-n");
  assert.equal(doc.depth.calls, 0);
  assert.equal(doc.depth.outcomes.no_answer, cases.length);
});

test("the empty cure — thinking rides inside the budget: the floor asks for room, a thinking-then-answer return answers, a thinking-only return names its stop", async () => {
  const store = createDoubleStore();
  const c = clock();
  const meter = meterFor(store, c);

  /* The floor's call now carries the full standing
   * budget — 3,072, the bound the worst-rate
   * derivation always assumed — not the 1,024 the
   * thinking could spend whole. */
  const answered = stubProvider("thinks-then-answers");
  const r1 = await askDeep(store, { env: BENCH_ENV, meter, providerTransport: answered.transport },
    { accountId: "acct-cure", body: { question: "q" } });
  assert.equal(r1.ok, true);
  assert.equal(r1.answer, "Reasoned, then answered.");
  const sent = JSON.parse(answered.calls[0].init.body);
  assert.equal(sent.max_tokens, 3072);

  /* A thinking-only return is still an empty — never
   * a fake answer, counts nothing — but it now NAMES
   * its stop reason, at the core and at the door's
   * answer alike. */
  const spent = stubProvider("thinks-only");
  const direct = await callDeepMind({
    transport: spent.transport, apiKey: "bench", model: "claude-sonnet-5-5",
    tier: "floor", question: "q", ground: [],
  });
  assert.equal(direct.ok, false);
  assert.equal(direct.class, "empty");
  assert.equal(direct.stop, "max_tokens");

  const r2 = await askDeep(store, { env: BENCH_ENV, meter, providerTransport: spent.transport },
    { accountId: "acct-cure", body: { question: "q" } });
  assert.equal(r2.ok, false);
  assert.equal(r2.reason, "no-answer");
  assert.equal(r2.class, "empty");
  assert.equal(r2.stop, "max_tokens");
  assert.equal(r2.answer, undefined);

  const doc = await meter.readRaw("acct-cure");
  assert.equal(doc.depth.calls, 1); // only the answered call counted
  assert.equal(doc.depth.outcomes.no_answer, 1);
});

test("proof 18 — a call past the timeout counts nothing, and its late answer is dropped", async () => {
  const { transport } = stubProvider("hang");
  const r = await callDeepMind({
    transport, apiKey: "bench", model: "claude-sonnet-5-5", tier: "floor",
    question: "q", ground: [], timeoutMs: 50,
  });
  assert.equal(r.ok, false);
  assert.equal(r.class, "timeout");
  await new Promise((res) => setTimeout(res, 350)); // the late answer lands nowhere
});

test("proof 19 — an over-long answer is capped at the stated size, at a sentence end", async () => {
  const { transport } = stubProvider("long");
  const r = await callDeepMind({
    transport, apiKey: "bench", model: "claude-sonnet-5-5", tier: "floor",
    question: "q", ground: [],
  });
  assert.equal(r.ok, true);
  assert.ok(r.answer.length <= 6000, `capped at ${r.answer.length}`);
  assert.ok(r.answer.endsWith("."), "cut at a sentence end");
});

/* ---------- proof 6: the gate and the unconfigured line (handler level) ---------- */

test("proof 6 — deep-ask with no session is refused at the gate; the probe names the missing key", async () => {
  process.env.ACCOUNTS_STORE = "double";
  process.env.ACCOUNTS_SESSION_SECRET = "bench-session-secret";
  delete process.env.DEEP_MIND_API_KEY;
  const { default: handler } = await import("../netlify/functions/deep.mjs");

  const probe = await (await handler(new Request("https://codexofreality.org/api/deep"))).json();
  assert.equal(probe.ok, true);
  assert.equal(probe.channel, "unconfigured");
  assert.equal(probe.missing, "deep-mind-key");

  const post = (body) => handler(new Request("https://codexofreality.org/api/deep", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }));
  const gated = await (await post({ action: "deep-ask", question: "q" })).json();
  assert.equal(gated.ok, false);
  assert.equal(gated.reason, "session");

  // a forged webhook is refused before anything is read or written
  const forgedRes = await handler(new Request("https://codexofreality.org/api/deep", {
    method: "POST",
    headers: { "Content-Type": "application/json", "stripe-signature": "t=1,v1=forged" },
    body: JSON.stringify({ type: "checkout.session.completed", data: { object: {} } }),
  }));
  assert.equal(forgedRes.status, 400);
});

/* ---------- proof 1: whoami ---------- */

test("proof 1 — whoami answers the session's own account; a dead session is refused", async () => {
  process.env.ACCOUNTS_STORE = "double";
  process.env.ACCOUNTS_SESSION_SECRET = "bench-session-secret";
  const { default: handler } = await import("../netlify/functions/accounts.mjs");
  const post = (body) => handler(new Request("https://codexofreality.org/.netlify/functions/accounts", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }));

  const registered = await (await post({
    action: "register", email: "keeper-who@example.org",
    password: "a-bench-password-1", adultConfirmed: true,
  })).json();
  assert.equal(registered.ok, true, JSON.stringify(registered));

  const me = await (await post({
    action: "whoami", session: registered.session, accountId: "someone-else",
  })).json();
  assert.equal(me.ok, true);
  assert.equal(me.accountId, registered.accountId); // the session's, never the body's
  assert.equal(me.email, "keeper-who@example.org");

  const dead = await post({ action: "whoami", session: "dead.session.value" });
  assert.equal(dead.status, 401);
  assert.equal((await dead.json()).reason, "session");
});

/* ---------- proof 22: the Gate analogue over media ---------- */

const SELOR_CODE = "SPK1-8-217-1-IUEBK69Z-SELOR-8I";
const RICH_STRING =
  SELOR_CODE +
  "#W:hat=moon-circlet;glow=candle-glow" +
  "#G:the-wayfarers-lantern=purchased,the-seed-pouch=gifted" +
  "#D:carried=the-wayfarers-lantern" +
  "#C:first-card=earned" +
  "#H:ember-cap" +
  "#V:v1.95.95.34.5.6.7.6" +
  "#R:2";

test("proof 22 — a record carrying keepings round-trips identical; keepings live beside it, never inside it", async () => {
  const accountsCore = await import("../netlify/functions/lib/accounts-core.mjs");
  const recordCore = await import("../netlify/functions/lib/spark-record-core.mjs");
  const engine = recordCore.loadSparkEngine();
  const adapter = { validate: (text) => recordCore.validateSparkRecordText(engine, text) };
  const store = createDoubleStore();
  const c = clock();
  const meter = meterFor(store, c);

  const req = await accountsCore.requestMagicLink(store, { email: "keeper-gate@example.org", adultConfirmed: true }, T0);
  const ver = await accountsCore.verifyMagicLink(store, { token: req.token }, T0 + 1000, "bench-session-secret");
  const account = ver.account;

  const saved = await accountsCore.saveSparkRecord(store, account.id, RICH_STRING, adapter, T0);
  assert.equal(saved.ok, true, JSON.stringify(saved));

  // a keeping is made and delivered for this account
  const enq = await enqueueJob(store, { accountId: account.id, kind: "image", payloadRef: "ask-1", nowMs: T0 });
  const taken = await takeNextJob(store, T0 + 1);
  assert.equal(taken._id, enq.jobId);
  await deliverJob(store, meter, { jobId: enq.jobId, resultRef: "bench-result-ref-1", costFigure: 0.1, nowMs: T0 + 2 });

  const readBack = await accountsCore.readSparkRecord(store, account.id);
  assert.equal(readBack.ok, true);
  assert.equal(readBack.record, RICH_STRING); // byte-identical
  assert.ok(!readBack.record.includes("bench-result-ref-1"));

  const keepings = await listKeepings(store, account.id);
  assert.equal(keepings.length, 1);
  assert.equal(keepings[0].resultRef, "bench-result-ref-1");
  assert.equal(keepings[0].kind, "image");
});

/* ---------- proof 23: account end takes the deep data with it ---------- */

test("proof 23 — account end deletes the standing, the meter, the jobs, and the keepings", async () => {
  const store = createDoubleStore();
  const c = clock();
  const meter = meterFor(store, c);
  await standingDoc(store, "acct-end", { tier: "deep", source: "stripe", stripeStatus: "active" });
  await meter.noteCall("acct-end", "deep", 0.5);
  const enq = await enqueueJob(store, { accountId: "acct-end", kind: "song", payloadRef: "ask", nowMs: T0 });
  await takeNextJob(store, T0 + 1);
  await deliverJob(store, meter, { jobId: enq.jobId, resultRef: "ref", costFigure: 0.2, nowMs: T0 + 2 });
  assert.ok(await store.getDeepStanding("acct-end"));
  assert.ok(await store.getDeepMeter("acct-end"));

  await store.deleteAccountData("acct-end", "keeper-end@example.org");
  assert.equal(await store.getDeepStanding("acct-end"), null);
  assert.equal(await store.getDeepMeter("acct-end"), null);
  assert.equal(await store.getMediaJob(enq.jobId), null);
  assert.deepEqual(await listKeepings(store, "acct-end"), []);
});

/* ---------- proof 24: the fair queue ---------- */

test("proof 24 — the queue takes in rounds: no keeper's second job before every waiting keeper's first", async () => {
  const store = createDoubleStore();
  const a1 = (await enqueueJob(store, { accountId: "A", kind: "image", payloadRef: "", nowMs: 1 })).jobId;
  const a2 = (await enqueueJob(store, { accountId: "A", kind: "image", payloadRef: "", nowMs: 2 })).jobId;
  const a3 = (await enqueueJob(store, { accountId: "A", kind: "image", payloadRef: "", nowMs: 3 })).jobId;
  const others = [];
  for (const [i, who] of ["B", "C", "D", "E", "F"].entries()) {
    others.push((await enqueueJob(store, { accountId: who, kind: "image", payloadRef: "", nowMs: 4 + i })).jobId);
  }
  const order = [];
  for (let i = 0; i < 8; i++) {
    const taken = await takeNextJob(store, 100 + i);
    order.push(taken._id);
  }
  assert.deepEqual(order, [a1, ...others, a2, a3]);
});

/* ---------- proof 25: the creation ledger counts once ---------- */

test("proof 25 — a delivered keeping counts exactly once; a failed job counts nothing", async () => {
  const store = createDoubleStore();
  const c = clock();
  const meter = meterFor(store, c);

  const enq = await enqueueJob(store, { accountId: "acct-c", kind: "film", payloadRef: "", nowMs: T0 });
  await takeNextJob(store, T0 + 1);
  await markChecking(store, enq.jobId);
  const d1 = await deliverJob(store, meter, { jobId: enq.jobId, resultRef: "ref-1", costFigure: 0.30, nowMs: T0 + 2 });
  assert.equal(d1.alreadyDelivered, false);
  let creation = await meter.creationState("acct-c");
  assert.equal(creation.calls, 1);
  assert.equal(creation.cost_usd, 0.30);

  const d2 = await deliverJob(store, meter, { jobId: enq.jobId, resultRef: "ref-1", costFigure: 0.30, nowMs: T0 + 3 });
  assert.equal(d2.alreadyDelivered, true);
  creation = await meter.creationState("acct-c");
  assert.equal(creation.calls, 1); // not counted twice
  assert.equal(creation.cost_usd, 0.30);

  const enq2 = await enqueueJob(store, { accountId: "acct-c", kind: "song", payloadRef: "", nowMs: T0 + 4 });
  await takeNextJob(store, T0 + 5);
  await failJob(store, { jobId: enq2.jobId, nowMs: T0 + 6 });
  creation = await meter.creationState("acct-c");
  assert.equal(creation.calls, 1); // failure moved nothing
  assert.equal(creation.cost_usd, 0.30);

  // generation stands closed on the face until I1 (the fail-closed line)
  process.env.ACCOUNTS_STORE = "double";
  process.env.ACCOUNTS_SESSION_SECRET = "bench-session-secret";
  delete process.env.MEDIA_GEN_API_KEY;
  const { default: mediaHandler } = await import("../netlify/functions/media.mjs");
  const probe = await (await mediaHandler(new Request("https://codexofreality.org/api/media"))).json();
  assert.equal(probe.generation, "not-yet-standing");
});
