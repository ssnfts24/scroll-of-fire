"use strict";
/*
 * The name-selling road (Dec 9, 2026): SPATT stage two's
 * site half. Aaron's and Namesake's rulings pinned here:
 *  - every road fails CLOSED in its named unconfigured
 *    state (the S0 pattern) — no key, no sale, no storm;
 *  - payment is confirmed FIRST, by a verified webhook,
 *    and only then is a name registered; an unpaid
 *    session, a wrong amount, or an unmatched order
 *    registers nothing;
 *  - the seller is the registrant: the registration
 *    carries a contact made from the seller's own facts,
 *    and an unprovable registrant standing lands in its
 *    named unkept state, in the log, never silent;
 *  - premium names are priced honestly: the true figure
 *    named before any buying, verified again at payment;
 *  - no auto-charge, ever: the renewal telling stands a
 *    month ahead with three honest choices, and renewal
 *    moves only on the keeper's paid yes;
 *  - leaving is built from day one: unlock, and the
 *    registrar emails the code to the seller's own
 *    contact — the code never passes this keeping;
 *  - the Cloudflare seam attaches as code behind the
 *    token's absence, and the Worker carries a name only
 *    when the keeping holds it;
 *  - no key value ever stands in the governor's log.
 * No live call is made anywhere in this file: the
 * transports are doubles shaped from the providers'
 * published APIs.
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");

const gate = await import("../netlify/functions/lib/spatt-host-core.mjs");
const names = await import("../netlify/functions/lib/spatt-names-core.mjs");
const resellerMod = await import("../netlify/functions/lib/spatt-reseller.mjs");
const { createSpattDouble } = await import("../netlify/functions/lib/spatt-host-store-double.mjs");
const workerMod = await import("../cloudflare/spatt-hostname-worker/worker.mjs");

const KEY = "spatt-pub-fixture-key-names";
const SLUG = "martas-pottery";
const AT = "2026-12-09T14:00:00.000Z";

const FULL_ENV = {
  CONTEXT: "production",
  STRIPE_SECRET_KEY: "sk_fixture_value",
  STRIPE_SPATT_NAMES_WEBHOOK_SECRET: "whsec_fixture_value",
  NAMESILO_API_KEY: "ns_fixture_key_value",
  CLOUDFLARE_API_TOKEN: "cf_fixture_token_value",
  CLOUDFLARE_ACCOUNT_ID: "acct_fixture",
  CLOUDFLARE_ZONE_ID: "zone_house",
  CLOUDFLARE_KV_NAMESPACE_ID: "kv_fixture",
  SITE_URL: "https://codexofreality.org",
};
const REGISTRANT = {
  firstName: "Marta", lastName: "Reyes", email: "marta@example.com",
  address: "1 Market Row", city: "Randle", state: "WA",
  postalCode: "98377", country: "US", phone: "+1.3605550100",
};

/* ---------- doubles ---------- */

/* NameSilo's published shape: GET /api/<op>, reply.code
 * "300" is success, prices ride the availability answer. */
function namesiloDouble(fixture = {}) {
  const calls = [];
  const state = {
    available: fixture.available || { "mariasbakery.com": "11.05", "marias-bakery.com": "11.05", "mariasbakery.shop": "12.40" },
    premium: fixture.premium || {},
    taken: fixture.taken || ["google.com"],
    domainNs: fixture.domainNs || ["ns1.dnsowl.com", "ns2.dnsowl.com"],
    expires: fixture.expires || "2027-12-09",
    registerCode: fixture.registerCode || "300",
    associateCode: fixture.associateCode || "300",
  };
  const transport = async (url) => {
    const u = new URL(url);
    const op = u.pathname.split("/").pop();
    const p = Object.fromEntries(u.searchParams.entries());
    calls.push({ op, params: p });
    const reply = (extra) => ({ status: 200, json: { reply: { code: "300", detail: "success", ...extra } } });
    if (op === "checkRegisterAvailability") {
      const wanted = String(p.domains || "").split(",").filter(Boolean);
      const bucket = (map) => ({ domain: Object.entries(map).filter(([n]) => wanted.includes(n)).map(([n, price]) => ({ price, "$t": n })) });
      return reply({
        available: bucket(Object.fromEntries(Object.entries(state.available).filter(([n]) => !state.premium[n]))),
        premium: bucket(state.premium),
        unavailable: { domain: wanted.filter((n) => state.taken.includes(n)) },
      });
    }
    if (op === "contactAdd") return reply({ contact_id: "ct-12345" });
    if (op === "contactDomainAssociate") {
      return state.associateCode === "300" ? reply({}) : { status: 200, json: { reply: { code: state.associateCode, detail: "refused" } } };
    }
    if (op === "registerDomain") {
      return state.registerCode === "300" ? reply({ order_id: "ord-1" }) : { status: 200, json: { reply: { code: state.registerCode, detail: "Domain unavailable for registration." } } };
    }
    if (op === "renewDomain") return reply({});
    if (op === "getPrices") return reply({ prices: { com: { renewal: "11.05" }, shop: { renewal: "12.40" } } });
    if (op === "getDomainInfo") {
      return reply({
        expires: state.expires, locked: "No", private: "Yes",
        nameservers: { nameserver: state.domainNs },
        contact_ids: { registrant: "ct-12345" },
      });
    }
    if (op === "changeNameServers") {
      state.domainNs = [p.ns1, p.ns2].filter(Boolean);
      return reply({});
    }
    if (op === "domainUnlock" || op === "retrieveAuthCode") return reply({});
    return { status: 404, json: { reply: { code: "110", detail: "unknown op" } } };
  };
  return { transport, calls, state };
}

/* Cloudflare's published shape: client v4, success true. */
function cloudflareDouble(fixture = {}) {
  const calls = [];
  const state = {
    zones: new Map(),
    hostnameMade: false,
    kv: new Map(),
    certActive: fixture.certActive !== false,
    destVerified: fixture.destVerified !== false,
    destination: fixture.destination || REGISTRANT.email,
  };
  const ok = (result) => ({ status: 200, json: { success: true, result, errors: [] } });
  const transport = async (url, init = {}) => {
    const u = new URL(url);
    const pathName = u.pathname.replace("/client/v4", "");
    calls.push({ method: init.method || "GET", path: pathName, body: init.body || null });
    if (pathName === "/zones" && init.method === "GET" && u.searchParams.get("name")) {
      const name = u.searchParams.get("name");
      const z = state.zones.get(name);
      return ok(z ? [{ id: z.id, name_servers: z.ns }] : []);
    }
    if (pathName === "/zones" && init.method === "POST") {
      const body = JSON.parse(init.body);
      const z = { id: "zone-" + body.name, ns: ["cara.ns.cloudflare.com", "dan.ns.cloudflare.com"] };
      state.zones.set(body.name, z);
      return ok({ id: z.id, name_servers: z.ns });
    }
    if (pathName === "/zones/zone_house") return ok({ name_servers: ["ada.ns.cloudflare.com", "bob.ns.cloudflare.com"] });
    if (pathName === "/zones/zone_house/custom_hostnames" && init.method === "POST") {
      state.hostnameMade = true;
      const status = state.certActive ? "active" : "pending";
      return ok({ id: "ch-1", status, ssl: { status } });
    }
    if (pathName === "/zones/zone_house/custom_hostnames" && init.method === "GET") {
      if (!state.hostnameMade) return ok([]);
      const status = state.certActive ? "active" : "pending";
      return ok([{ id: "ch-1", status, ssl: { status } }]);
    }
    if (pathName.includes("/storage/kv/namespaces/")) return ok(null);
    if (pathName.endsWith("/dns_records")) return ok({ id: "rec-1" });
    if (pathName.includes("/rulesets/phases/")) return ok({ id: "rs-1" });
    if (pathName === "/accounts/acct_fixture/email/routing/addresses") {
      return ok([{ email: state.destination, verified: state.destVerified ? Date.now() : null }]);
    }
    if (pathName.includes("/email/routing/")) return ok({});
    return { status: 404, json: { success: false, errors: [{ message: "not found: " + pathName }] } };
  };
  return { transport, calls, state };
}

function stripeDouble() {
  const calls = [];
  const transport = async (url, init = {}) => {
    calls.push({ url, body: String(init.body || "") });
    return { status: 200, json: { id: "cs_fixture_" + calls.length, url: "https://checkout.stripe.com/fixture-" + calls.length } };
  };
  return { transport, calls };
}

async function seededStore() {
  const store = createSpattDouble();
  await gate.handleSpatt(store, "claim", { slug: SLUG, key: KEY, display: "Marta's Pottery" }, { houseKeyOk: false, at: AT });
  await store.setJSON("names", [SLUG]);
  return store;
}

function ctxFor(env, doubles = {}) {
  return {
    at: AT, env, base: "https://codexofreality.org",
    stripeTransport: (doubles.stripe || stripeDouble()).transport,
    resellerTransport: (doubles.reseller || namesiloDouble()).transport,
    cloudflareTransport: (doubles.cloudflare || cloudflareDouble()).transport,
  };
}

function paidEvent(order, { amount, paid = true, kind } = {}) {
  return {
    type: "checkout.session.completed",
    data: {
      object: {
        payment_status: paid ? "paid" : "unpaid",
        amount_total: amount != null ? amount : order.quoteCents,
        metadata: { kind: kind || (order.kind === "renewal" ? "spatt-name-renewal" : "spatt-name"), orderId: order.id, slug: order.slug, name: order.name },
      },
    },
  };
}

async function logText(store) {
  return JSON.stringify((await store.getJSON("log")) || []);
}

/* ---------- the standing: fail closed, by name ---------- */

test("standing probe: with nothing plugged in, every piece names its absence and nothing sells", async () => {
  const store = await seededStore();
  const out = await names.handleNames(store, "standing", {}, ctxFor({}));
  assert.equal(out.json.selling, false);
  assert.equal(out.json.till.missing, "stripe-key");
  assert.equal(out.json.reseller.missing, "namesilo-key");
  assert.equal(out.json.cloudflare.missing, "cloudflare-token");
  const full = await names.handleNames(store, "standing", {}, ctxFor(FULL_ENV));
  assert.equal(full.json.selling, true);
  assert.equal(full.json.reseller.provider, "namesilo");
  assert.equal(full.json.missing, null);
});

test("check with no reseller key: the designed unconfigured answer, and no provider call is made", async () => {
  const store = await seededStore();
  const rs = namesiloDouble();
  const env = { ...FULL_ENV }; delete env.NAMESILO_API_KEY;
  const out = await names.handleNames(store, "check", { slug: SLUG, key: KEY, want: "mariasbakery.com" }, ctxFor(env, { reseller: rs }));
  assert.equal(out.status, 503);
  assert.equal(out.json.code, "unconfigured");
  assert.equal(out.json.missing, "namesilo-key");
  assert.match(out.json.words, /not switched on/);
  assert.equal(rs.calls.length, 0);
});

/* ---------- choosing ---------- */

test("check: a free name answers with the standard quote and the year's plain words", async () => {
  const store = await seededStore();
  const out = await names.handleNames(store, "check", { slug: SLUG, key: KEY, want: "mariasbakery.com" }, ctxFor(FULL_ENV));
  assert.equal(out.json.code, "free");
  assert.equal(out.json.quoteCents, 1900);
  assert.equal(out.json.premium, false);
  assert.match(out.json.words, /\$19\.00 for the first year/);
  assert.match(out.json.words, /It is your name\./);
});

test("check: a taken name offers near names, each with its quote", async () => {
  const store = await seededStore();
  const out = await names.handleNames(store, "check", { slug: SLUG, key: KEY, want: "google.com" }, ctxFor(FULL_ENV));
  assert.equal(out.json.code, "taken");
  /* google.com is taken in the double; the near set is
     shaped from it, and none of them stand free in the
     double either — the road still answers whole */
  assert.ok(Array.isArray(out.json.offers));
  const out2 = await names.handleNames(store, "check", { slug: SLUG, key: KEY, want: "mariasbakery.com" }, ctxFor(FULL_ENV, {
    reseller: namesiloDouble({ taken: ["mariasbakery.com"], available: { "marias-bakery.com": "11.05", "mariasbakery.shop": "12.40" } }),
  }));
  assert.equal(out2.json.code, "taken");
  const offerNames = out2.json.offers.map((o) => o.name);
  assert.ok(offerNames.includes("marias-bakery.com"), "hyphen near name offered");
  assert.ok(offerNames.includes("mariasbakery.shop"), "ending near name offered");
  assert.ok(out2.json.offers.every((o) => o.quoteCents === 1900));
});

test("check: a premium name is priced honestly — its true figure, named before any buying", async () => {
  const store = await seededStore();
  const rs = namesiloDouble({ premium: { "mariasbakery.com": "49.99" } });
  const out = await names.handleNames(store, "check", { slug: SLUG, key: KEY, want: "mariasbakery.com" }, ctxFor(FULL_ENV, { reseller: rs }));
  assert.equal(out.json.code, "free");
  assert.equal(out.json.premium, true);
  /* $49.99 wholesale rounds up to $50.00, plus the
     standard keeping of $7.95 */
  assert.equal(out.json.quoteCents, 5795);
  assert.match(out.json.words, /\$57\.95/);
  assert.match(out.json.words, /true price/);
});

test("check: the house's own name and a screened word are refused by name", async () => {
  const store = await seededStore();
  const house = await names.handleNames(store, "check", { slug: SLUG, key: KEY, want: "codexofreality.org" }, ctxFor(FULL_ENV));
  assert.equal(house.json.code, "house");
  const screened = await names.handleNames(store, "check", { slug: SLUG, key: KEY, want: "cocaine.com" }, ctxFor(FULL_ENV));
  assert.equal(screened.json.code, "prohibited");
  assert.equal(screened.json.rule, "Rule 3");
  const free = await names.handleNames(store, "check", { slug: SLUG, key: KEY, want: "marias-bakery.com" }, ctxFor(FULL_ENV));
  assert.equal(free.json.code, "free");
  await store.setJSON("hostnames", { "marias-bakery.com": "another-shop" });
  const taken2 = await names.handleNames(store, "check", { slug: SLUG, key: KEY, want: "marias-bakery.com" }, ctxFor(FULL_ENV));
  assert.equal(taken2.json.code, "taken");
});

/* ---------- buying: payment first ---------- */

test("buy: an order is written and the till opens — and nothing registers before payment", async () => {
  const store = await seededStore();
  const rs = namesiloDouble(); const st = stripeDouble();
  const out = await names.handleNames(store, "buy", { slug: SLUG, key: KEY, name: "mariasbakery.com", registrant: REGISTRANT }, ctxFor(FULL_ENV, { reseller: rs, stripe: st }));
  assert.equal(out.json.code, "checkout");
  assert.equal(out.json.quoteCents, 1900);
  assert.match(out.json.url, /checkout\.stripe\.com/);
  assert.equal(st.calls.length, 1);
  const form = new URLSearchParams(st.calls[0].body);
  assert.equal(form.get("line_items[0][price_data][unit_amount]"), "1900");
  assert.equal(form.get("metadata[kind]"), "spatt-name");
  assert.equal(form.get("metadata[name]"), "mariasbakery.com");
  /* THE ORDER OF THE ROAD: no registration call stands
     anywhere yet — payment has not been confirmed */
  assert.equal(rs.calls.filter((c) => c.op === "registerDomain").length, 0);
  const ids = await store.getJSON("name-orders:" + SLUG);
  const order = await store.getJSON("name-order:" + ids[0]);
  assert.equal(order.state, "awaiting-payment");
  assert.equal(order.registrant.email, REGISTRANT.email);
});

test("buy: refused whole when the till is dark, when the registrant is missing, and when the name is taken", async () => {
  const store = await seededStore();
  const noTill = { ...FULL_ENV }; delete noTill.STRIPE_SECRET_KEY;
  const dark = await names.handleNames(store, "buy", { slug: SLUG, key: KEY, name: "mariasbakery.com", registrant: REGISTRANT }, ctxFor(noTill));
  assert.equal(dark.json.code, "unconfigured");
  assert.equal(dark.json.missing, "stripe-key");
  const noReg = await names.handleNames(store, "buy", { slug: SLUG, key: KEY, name: "mariasbakery.com", registrant: { firstName: "Marta" } }, ctxFor(FULL_ENV));
  assert.equal(noReg.json.code, "registrant");
  const taken = await names.handleNames(store, "buy", { slug: SLUG, key: KEY, name: "google.com", registrant: REGISTRANT }, ctxFor(FULL_ENV));
  assert.equal(taken.json.code, "taken");
  assert.equal((await store.getJSON("name-orders:" + SLUG)), null);
});

test("buy: a second press supersedes the unpaid order for the same name", async () => {
  const store = await seededStore();
  await names.handleNames(store, "buy", { slug: SLUG, key: KEY, name: "mariasbakery.com", registrant: REGISTRANT }, ctxFor(FULL_ENV));
  await names.handleNames(store, "buy", { slug: SLUG, key: KEY, name: "mariasbakery.com", registrant: REGISTRANT }, ctxFor(FULL_ENV));
  const ids = await store.getJSON("name-orders:" + SLUG);
  assert.equal(ids.length, 2);
  assert.equal((await store.getJSON("name-order:" + ids[0])).state, "superseded");
  assert.equal((await store.getJSON("name-order:" + ids[1])).state, "awaiting-payment");
});

/* ---------- the webhook: payment confirmed, then the name ---------- */

async function boughtOrder(store, doubles = {}) {
  const rs = doubles.reseller || namesiloDouble();
  const out = await names.handleNames(store, "buy", { slug: SLUG, key: KEY, name: "mariasbakery.com", registrant: REGISTRANT }, ctxFor(FULL_ENV, { reseller: rs, stripe: doubles.stripe || stripeDouble(), cloudflare: doubles.cloudflare || cloudflareDouble() }));
  assert.equal(out.json.code, "checkout");
  const ids = await store.getJSON("name-orders:" + SLUG);
  return { order: await store.getJSON("name-order:" + ids[ids.length - 1]), rs };
}

test("webhook: an unpaid session and a wrong amount register nothing", async () => {
  const store = await seededStore();
  const { order, rs } = await boughtOrder(store);
  const ctx = ctxFor(FULL_ENV, { reseller: rs });
  const unpaid = await names.applyNamesStripeEvent(store, ctx, paidEvent(order, { paid: false }));
  assert.equal(unpaid.reason, "checkout-not-paid");
  const wrong = await names.applyNamesStripeEvent(store, ctx, paidEvent(order, { amount: 100 }));
  assert.equal(wrong.reason, "amount-mismatch");
  assert.equal(rs.calls.filter((c) => c.op === "registerDomain").length, 0);
  assert.match(await logText(store), /name-paid-wrong-amount/);
  assert.equal((await store.getJSON("name-order:" + order.id)).state, "awaiting-payment");
});

test("webhook: paid and true — the name registers to its seller, attaches, and stands live", async () => {
  const store = await seededStore();
  const cf = cloudflareDouble();
  const { order, rs } = await boughtOrder(store, { cloudflare: cf });
  const out = await names.applyNamesStripeEvent(store, ctxFor(FULL_ENV, { reseller: rs, cloudflare: cf }), paidEvent(order));
  assert.equal(out.ok, true);
  assert.equal(out.registered, true);
  /* the seller's own contact was made and associated */
  const contact = rs.calls.find((c) => c.op === "contactAdd");
  assert.equal(contact.params.email, REGISTRANT.email);
  assert.ok(rs.calls.some((c) => c.op === "contactDomainAssociate"));
  assert.ok(rs.calls.some((c) => c.op === "registerDomain"));
  /* the record carries the house name whole */
  const rec = await store.getJSON("shop:" + SLUG);
  assert.equal(rec.ownName.road, "house");
  assert.equal(rec.ownName.registrar, "namesilo");
  assert.equal(rec.ownName.name, "mariasbakery.com");
  assert.equal(rec.ownName.state, "live");
  assert.equal(rec.ownName.expiresAt, "2027-12-09");
  assert.equal(rec.ownName.attach.state, "live");
  /* stage one's map and the Worker's keeping agree */
  const hostnames = await store.getJSON("hostnames");
  assert.equal(hostnames["www.mariasbakery.com"], SLUG);
  assert.equal(hostnames["mariasbakery.com"], SLUG);
  assert.ok(cf.calls.some((c) => c.path.includes("/storage/kv/namespaces/") && c.method === "PUT"));
  const log = await logText(store);
  assert.match(log, /name-registered/);
  assert.match(log, /name-live/);
  assert.equal((await store.getJSON("name-order:" + order.id)).state, "registered");
  /* NO KEY VALUE STANDS IN THE LOG, ever */
  for (const secret of ["sk_fixture_value", "ns_fixture_key_value", "cf_fixture_token_value", "whsec_fixture_value"]) {
    assert.ok(!log.includes(secret), "log must never carry a key value");
  }
});

test("webhook: a duplicate delivery registers nothing twice", async () => {
  const store = await seededStore();
  const { order, rs } = await boughtOrder(store);
  const ctx = ctxFor(FULL_ENV, { reseller: rs });
  await names.applyNamesStripeEvent(store, ctx, paidEvent(order));
  const again = await names.applyNamesStripeEvent(store, ctx, paidEvent(order));
  assert.equal(again.duplicate, true);
  assert.equal(rs.calls.filter((c) => c.op === "registerDomain").length, 1);
});

test("webhook: a refused registration after payment stands named, in the log, for the house's hand", async () => {
  const store = await seededStore();
  const rs = namesiloDouble({ registerCode: "261" });
  const { order } = await boughtOrder(store, { reseller: rs });
  const out = await names.applyNamesStripeEvent(store, ctxFor(FULL_ENV, { reseller: rs }), paidEvent(order));
  assert.equal(out.reason, "register-failed");
  assert.equal((await store.getJSON("name-order:" + order.id)).state, "register-failed");
  assert.match(await logText(store), /name-register-failed/);
  const rec = await store.getJSON("shop:" + SLUG);
  assert.ok(!rec.ownName || rec.ownName.road !== "house");
});

test("webhook: an unprovable registrant standing lands in its named unkept state", async () => {
  const store = await seededStore();
  const rs = namesiloDouble({ associateCode: "210" });
  const { order } = await boughtOrder(store, { reseller: rs });
  const out = await names.applyNamesStripeEvent(store, ctxFor(FULL_ENV, { reseller: rs }), paidEvent(order));
  assert.equal(out.registered, true);
  assert.equal((await store.getJSON("name-order:" + order.id)).state, "registered-unkept");
  assert.match(await logText(store), /name-registered-unkept/);
});

/* ---------- renewal: the telling, then the keeper's yes ---------- */

async function houseNameStore(expiresAt) {
  const store = await seededStore();
  const rec = await store.getJSON("shop:" + SLUG);
  rec.ownName = { name: "mariasbakery.com", road: "house", registrar: "namesilo", state: "live", setAt: AT, registeredAt: AT, expiresAt, attach: { state: "live", at: AT, steps: {} } };
  await store.setJSON("shop:" + SLUG, rec);
  return store;
}

test("the watch: a month ahead the telling stands with the price and the three honest choices — once", async () => {
  const store = await houseNameStore("2027-01-05T00:00:00.000Z");
  const ctx = { at: "2026-12-09T15:00:00.000Z", env: FULL_ENV, resellerTransport: namesiloDouble().transport };
  const first = await names.runRenewalWatch(store, ctx);
  assert.deepEqual(first.told, ["mariasbakery.com"]);
  const telling = await store.getJSON("name-telling:" + SLUG);
  assert.equal(telling.quoteCents, 1900);
  assert.match(telling.words, /three honest choices/);
  assert.match(telling.words, /nothing renews without it/);
  assert.match(telling.words, /let it lapse/);
  const second = await names.runRenewalWatch(store, ctx);
  assert.deepEqual(second.told, []);
  /* the status road carries the telling to the Spark */
  const status = await names.handleNames(store, "status", { slug: SLUG, key: KEY }, ctxFor(FULL_ENV));
  assert.match(status.json.words, /runs out on 2027-01-05/);
});

test("the watch: a name past its day gets the lapsed telling; a far-off name gets nothing", async () => {
  const store = await houseNameStore("2026-12-08T00:00:00.000Z");
  const ctx = { at: "2026-12-09T15:00:00.000Z", env: FULL_ENV, resellerTransport: namesiloDouble().transport };
  const out = await names.runRenewalWatch(store, ctx);
  assert.deepEqual(out.lapsed, ["mariasbakery.com"]);
  const telling = await store.getJSON("name-telling:" + SLUG);
  assert.match(telling.words, /has run out/);
  assert.match(telling.words, /house address/);
  const far = await houseNameStore("2027-06-01T00:00:00.000Z");
  const out2 = await names.runRenewalWatch(far, ctx);
  assert.deepEqual(out2.told, []);
  assert.equal(await far.getJSON("name-telling:" + SLUG), null);
});

test("renew: the keeper's yes opens the till, and the paid renewal extends the name and clears the telling", async () => {
  const store = await houseNameStore("2027-01-05T00:00:00.000Z");
  await store.setJSON("name-telling:" + SLUG, { at: AT, name: "mariasbakery.com", expiresAt: "2027-01-05T00:00:00.000Z", daysLeft: 27, lapsed: false, quoteCents: 1900, words: "standing" });
  const rs = namesiloDouble({ expires: "2028-01-05" });
  const out = await names.handleNames(store, "renew", { slug: SLUG, key: KEY }, ctxFor(FULL_ENV, { reseller: rs }));
  assert.equal(out.json.code, "checkout");
  assert.equal(out.json.quoteCents, 1900);
  const ids = await store.getJSON("name-orders:" + SLUG);
  const order = await store.getJSON("name-order:" + ids[0]);
  assert.equal(order.kind, "renewal");
  const done = await names.applyNamesStripeEvent(store, ctxFor(FULL_ENV, { reseller: rs }), paidEvent(order));
  assert.equal(done.renewed, true);
  assert.ok(rs.calls.some((c) => c.op === "renewDomain"));
  const rec = await store.getJSON("shop:" + SLUG);
  assert.equal(rec.ownName.expiresAt, "2028-01-05");
  assert.equal(await store.getJSON("name-telling:" + SLUG), null);
});

/* ---------- leaving ---------- */

test("transfer-start: the name unlocks and the code goes to the seller's own email — never through this keeping", async () => {
  const store = await houseNameStore("2027-12-09T00:00:00.000Z");
  const rs = namesiloDouble();
  const out = await names.handleNames(store, "transfer-start", { slug: SLUG, key: KEY }, ctxFor(FULL_ENV, { reseller: rs }));
  assert.equal(out.json.code, "code-sent");
  assert.ok(rs.calls.some((c) => c.op === "domainUnlock"));
  assert.ok(rs.calls.some((c) => c.op === "retrieveAuthCode"));
  assert.match(out.json.words, /never passes through the house's keeping/);
  assert.match(out.json.words, /never darkens your shop/);
  const rec = await store.getJSON("shop:" + SLUG);
  assert.equal(rec.ownName.transfer.state, "code-sent");
  /* the keeping holds no code: the transfer facts are
     a state and a moment, nothing a thief could spend */
  assert.ok(!("authCode" in rec.ownName) && !("eppCode" in rec.ownName));
  assert.ok(!("code" in (rec.ownName.transfer || {})));
});

/* ---------- the attach, behind the token's absence ---------- */

test("attach with no Cloudflare token: the designed owed state, in plain words", async () => {
  const store = await houseNameStore("2027-12-09T00:00:00.000Z");
  const env = { ...FULL_ENV }; delete env.CLOUDFLARE_API_TOKEN;
  const out = await names.handleNames(store, "attach", { slug: SLUG, key: KEY }, ctxFor(env));
  assert.equal(out.json.ok, false);
  assert.equal(out.json.code, "cloudflare-unconfigured");
  assert.match(out.json.words, /Commons waits on/);
  const rec = await store.getJSON("shop:" + SLUG);
  assert.equal(rec.ownName.attach.state, "owed");
});

test("attach while the certificate is being made: pointing and watching, the house address standing", async () => {
  const store = await houseNameStore("2027-12-09T00:00:00.000Z");
  const rec0 = await store.getJSON("shop:" + SLUG);
  rec0.ownName.state = "named"; rec0.ownName.attach = { state: "owed", at: AT };
  await store.setJSON("shop:" + SLUG, rec0);
  const cf = cloudflareDouble({ certActive: false });
  const out = await names.handleNames(store, "attach", { slug: SLUG, key: KEY }, ctxFor(FULL_ENV, { cloudflare: cf }));
  assert.equal(out.json.ok, true);
  assert.equal(out.json.ownName.state, "pointing");
  assert.equal(out.json.ownName.attach.state, "watching");
  assert.match(out.json.words, /certificate is being made/);
  /* the nameserver move was made through the registrar */
  assert.ok(cf.calls.some((c) => c.path.includes("/rulesets/phases/")));
});

test("email-set: forwarding stands only on a verified destination, and says so when it is not", async () => {
  const store = await houseNameStore("2027-12-09T00:00:00.000Z");
  const cfBad = cloudflareDouble({ destVerified: false });
  const bad = await names.handleNames(store, "email-set", { slug: SLUG, key: KEY, destination: REGISTRANT.email }, ctxFor(FULL_ENV, { cloudflare: cfBad }));
  let rec = await store.getJSON("shop:" + SLUG);
  assert.equal(rec.ownName.emailForward.state, "destination-unverified");
  assert.equal(rec.ownName.emailForward.address, "hello@mariasbakery.com");
  const cfGood = cloudflareDouble({ destVerified: true });
  const good = await names.handleNames(store, "email-set", { slug: SLUG, key: KEY, destination: REGISTRANT.email }, ctxFor(FULL_ENV, { cloudflare: cfGood }));
  rec = await store.getJSON("shop:" + SLUG);
  assert.equal(rec.ownName.emailForward.state, "standing");
  assert.ok(cfGood.calls.some((c) => c.path.includes("/email/routing/rules")));
});

/* ---------- the Worker at the seam ---------- */

test("worker: a kept name is carried to the shop's house address; an unkept name is a plain not-found", async () => {
  const fetches = [];
  const worker = workerMod.createSpattHostnameWorker({
    fetchImpl: async (url) => { fetches.push(String(url)); return new Response("<html>marta</html>", { status: 200, headers: { "content-type": "text/html" } }); },
  });
  const env = { HOSTNAMES: { async get(h) { return h === "www.mariasbakery.com" ? SLUG : null; } } };
  const res = await worker.fetch(new Request("https://www.mariasbakery.com/story?x=1"), env);
  assert.equal(res.status, 200);
  assert.equal(fetches[0], "https://codexofreality.org/spatt/martas-pottery/story?x=1");
  assert.equal(res.headers.get("x-spatt-name"), "www.mariasbakery.com");
  const front = await worker.fetch(new Request("https://www.mariasbakery.com/"), env);
  assert.equal(front.status, 200);
  assert.equal(fetches[1], "https://codexofreality.org/spatt/martas-pottery");
  const none = await worker.fetch(new Request("https://www.unknown-bakery.com/"), env);
  assert.equal(none.status, 404);
  assert.match(await none.text(), /No shop stands here/);
});

/* ---------- the second provider, behind the same interface ---------- */

test("porkbun: the same interface, its own published shape — and its two honest limits named", async () => {
  const env = { SPATT_RESELLER_PROVIDER: "porkbun", PORKBUN_API_KEY: "pk1_fixture", PORKBUN_SECRET_KEY: "sk1_fixture" };
  const transport = async (url, init = {}) => {
    if (url.includes("/domain/checkDomain/premiumname.com")) {
      return { status: 200, json: { status: "SUCCESS", response: { avail: "yes", premium: "yes", price: "250.00", additional: { renewal: { price: "250.00" } } } } };
    }
    if (url.includes("/domain/checkDomain/")) {
      return { status: 200, json: { status: "SUCCESS", response: { avail: "yes", premium: "no", price: "11.81", additional: { renewal: { price: "11.81" } } } } };
    }
    return { status: 200, json: { status: "SUCCESS" } };
  };
  const made = resellerMod.createResellerClient(env, transport);
  assert.equal(made.configured, true);
  assert.equal(made.provider, "porkbun");
  const chk = await made.client.check(["plainname.com"]);
  assert.equal(chk.results[0].available, true);
  assert.equal(chk.results[0].priceCents, 1181);
  assert.equal(chk.results[0].renewCents, 1181);
  /* premium names cannot be registered on this
     provider's API — said by name, never failed quietly */
  const prem = await made.client.register({ name: "premiumname.com", registrant: REGISTRANT, nameservers: [] });
  assert.equal(prem.reason, "premium-not-on-this-provider");
  /* and its auth-code road is unproven in the published
     v3 roads — the walk says so rather than inventing */
  const code = await made.client.sendAuthCode("plainname.com");
  assert.equal(code.reason, "auth-code-road-unproven");
});

/* ---------- wiring pins ---------- */

test("wiring: the function's webhook road verifies under its own secret before anything is applied", () => {
  const fn = read("netlify/functions/spatt-names.mjs");
  assert.match(fn, /stripe-signature/);
  assert.match(fn, /verifyWebhook/);
  assert.match(fn, /NAMES_WEBHOOK_SECRET_ENV/);
  assert.match(fn, /spatt-hosted/);
  const watch = read("netlify/functions/spatt-names-watch.mjs");
  assert.match(watch, /schedule: "0 15 \* \* \*"/);
  assert.match(watch, /runRenewalWatch/);
  /* no core of this road logs anything at all */
  for (const f of ["spatt-names-core.mjs", "spatt-reseller.mjs", "spatt-cloudflare.mjs"]) {
    assert.ok(!read("netlify/functions/lib/" + f).includes("console.log"), f + " must never log");
  }
  /* the Worker's deploy papers stand beside it */
  assert.ok(fs.existsSync(path.join(ROOT, "cloudflare/spatt-hostname-worker/README.md")));
  assert.ok(fs.existsSync(path.join(ROOT, "cloudflare/spatt-hostname-worker/wrangler.toml.example")));
});
