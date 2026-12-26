/*
 * The Ember discount road (Dec 5, 2026) — Aaron's
 * ruling the same day: Embers are discount credit,
 * 10 Embers = $1, spent through the #E: ledger,
 * earned never bought. The cap is Aaron's phone
 * ruling of Dec 8, 2026 (the Ember remodel): $5 off
 * a made thing at most — the Dec 5 half-price cap
 * that offered $14 off a $28 shirt is superseded,
 * and this battery's quote expectations were
 * re-pinned to the $5 cap the day the remodel landed.
 * He tested the shop and found no discount standing;
 * this battery proves the road that now stands:
 *
 * the catalogue is the shop page's own (pinned against
 * docs/shop.html's JSON-LD, slug for slug, price for
 * price, so the two can never drift apart silently);
 * the quote arithmetic is the one law (the purse's
 * dollar value at parity, capped at half the price
 * and at $5, whole Embers only); a claim reads the purse from the
 * record the keeper's ACCOUNT holds — never from a
 * number the page hands it; the dark road (no
 * Fourthwall API key in the environment) refuses
 * BEFORE anything is spent, anywhere; a lit claim
 * mints exactly one single-use code at Fourthwall for
 * exactly the Ember amount and settles exactly one
 * spend event in the stored record; a replayed claim
 * answers the same code and spends nothing twice; a
 * damaged seal is refused whole; a purse in debt or
 * too small is refused by name; a Fourthwall refusal
 * spends nothing; and a settle that fails after the
 * mint still hands the keeper their working code and
 * finishes the book on the retry, once.
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  EMBER_CATALOGUE, emberQuote, emberCodeFor, buildPromotionPayload,
  emberRoadStanding, emberQuoteFor, emberClaim,
} from "../netlify/functions/lib/ember-discount-core.mjs";
import { loadSparkEngine } from "../netlify/functions/lib/spark-record-core.mjs";
import { createDoubleStore } from "../netlify/functions/lib/accounts-store-double.mjs";
import { signSession } from "../netlify/functions/lib/accounts-core.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, "..");
const { Core, Whole } = loadSparkEngine();

const SELOR_CODE = "SPK1-8-217-1-IUEBK69Z-SELOR-8I";
const WHOLE_STRING =
  SELOR_CODE +
  "#W:hat=moon-circlet;glow=candle-glow" +
  "#G:the-wayfarers-lantern=purchased,the-long-ribbon=purchased" +
  "#D:carried=the-wayfarers-lantern;trail=the-long-ribbon" +
  "#C:first-card=earned,moon-8-deep-mirror=earned" +
  "#H:ember-cap,river-wrap" +
  "#V:v1.95.95.34.5.6.7.6" +
  "#R:2";

/* 75 Embers, earned the day way (a year anchor would
 * fold the day events out of the count — the ledger's
 * own §4): twenty witnessed days (60), five closed
 * days (10), two garden acts (2), one practice (3). */
const EVENTS_75 = [
  ...Array.from({ length: 20 }, (_, i) => `w${i + 1}`),
  "c1", "c2", "c3", "c4", "c5", "g1a", "g1b", "p1a",
];

function recordText(events) {
  const rec = Whole.parse(WHOLE_STRING, Core);
  assert.ok(rec && rec.passportCode, "fixture record parses with its passport");
  return Whole.compose(Whole.withSeal({ ...rec, embers: events }, Core), Core);
}

const SECRET = "ember-test-secret";
const ACCOUNT = "acct-ember-test";
const NOW = Date.parse("2026-12-05T19:30:00Z");

function sessionFor(accountId = ACCOUNT) {
  return signSession(
    { accountId, email: "keeper@example.test", exp: NOW + 60_000 }, SECRET);
}

function env(lit = true) {
  return {
    ACCOUNTS_SESSION_SECRET: SECRET,
    ...(lit ? { FOURTHWALL_API_TOKEN: "test-token-never-a-real-key" } : {}),
  };
}

async function storeWith(events) {
  const store = createDoubleStore();
  /* The account itself stands in the store, as it does
   * on every production road (a spark record exists only
   * for an account that stands). The F3 follow-up's
   * checked read proves the session against the account's
   * standing epoch, so the fixture stands the account up
   * beside its record — the assertions below are
   * unchanged in meaning. */
  await store.putAccount({
    id: ACCOUNT, email: "keeper@example.test", createdAt: NOW,
  });
  await store.putSparkRecord({
    accountId: ACCOUNT, passport: SELOR_CODE,
    text: recordText(events), updatedAt: NOW,
  });
  return store;
}

function transportDouble(behavior = { ok: true, id: "promo-1" }) {
  const calls = [];
  return {
    calls,
    async createPromotion(payload) {
      calls.push(payload);
      if (behavior.throw) throw new Error("network down");
      return behavior;
    },
  };
}

/* ------------------------- the catalogue ------------------------- */

test("the catalogue is the shop page's own: every slug priced as the page prices it", () => {
  const html = fs.readFileSync(path.join(root, "docs/shop.html"), "utf8");
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
    .map((m) => JSON.parse(m[1]));
  const priced = new Map();
  for (const block of blocks) {
    for (const list of block["@graph"] || []) {
      for (const entry of list.itemListElement || []) {
        const item = entry.item || {};
        const url = item.url || (item.offers && item.offers.url) || "";
        const slug = url.split("/products/")[1];
        if (!slug) continue;
        const offer = item.offers || {};
        /* A single price, or an aggregate's two bounds
         * (a tee-and-hoodie listing prices its variants
         * at the bounds; the catalogue splits them). */
        const cents = new Set();
        if (offer.price) cents.add(Math.round(Number(offer.price) * 100));
        if (offer.lowPrice) cents.add(Math.round(Number(offer.lowPrice) * 100));
        if (offer.highPrice) cents.add(Math.round(Number(offer.highPrice) * 100));
        priced.set(slug, cents);
      }
    }
  }
  assert.ok(priced.size >= 18, "the page prices at least its 18 listed goods");
  for (const [slug, centsSet] of priced) {
    assert.ok(EMBER_CATALOGUE[slug], `catalogue carries ${slug}`);
    assert.ok(centsSet.has(EMBER_CATALOGUE[slug].priceCents),
      `${slug} priced as the page prices it`);
  }
  /* Every catalogue slug is a road the page itself offers. */
  for (const slug of Object.keys(EMBER_CATALOGUE)) {
    assert.ok(html.includes(`/products/${slug}"`), `the page links ${slug}`);
  }
});

/* ------------------------- the arithmetic ------------------------ */

test("the quote law: 10 Embers = $1, capped at $5 on a made thing, whole Embers", () => {
  /* Re-pinned Dec 8, 2026 (the remodel): the $5 cap
   * binds on every good the shelf carries — the $28
   * tee takes $5 off, never the $14 the half-price
   * cap offered. */
  assert.deepEqual(emberQuote(75, 2800), { embers: 50, discountCents: 500, dueCents: 2300 });
  assert.deepEqual(emberQuote(200, 2800), { embers: 50, discountCents: 500, dueCents: 2300 },
    "a deep purse on the $28 tee: $5 off, $23 due — the struck line never returns");
  assert.deepEqual(emberQuote(200, 1800), { embers: 50, discountCents: 500, dueCents: 1300 });
  assert.deepEqual(emberQuote(75, 4499), { embers: 50, discountCents: 500, dueCents: 3999 });
  assert.deepEqual(emberQuote(5, 4499), { embers: 5, discountCents: 50, dueCents: 4449 });
  assert.deepEqual(emberQuote(0, 2800), { embers: 0, discountCents: 0, dueCents: 2800 });
  assert.deepEqual(emberQuote(-4, 2800), { embers: 0, discountCents: 0, dueCents: 2800 });
  /* Aaron's own purse case from the economy build: 75 on a $19 piece. */
  assert.deepEqual(emberQuote(75, 1900), { embers: 50, discountCents: 500, dueCents: 1400 });
  /* A partial purse spends at parity inside the cap:
   * 23 Embers take $2.30 off — Aaron's $2–5 band is a
   * growing purse's visible range. */
  assert.deepEqual(emberQuote(23, 2800), { embers: 23, discountCents: 230, dueCents: 2570 });
});

test("the code and the payload carry Fourthwall's own shape", () => {
  assert.equal(emberCodeFor("ab12cd34"), "EMBER-AB12CD34");
  const payload = buildPromotionPayload({
    code: "EMBER-AB12CD34", discountCents: 750, priceCents: 2800,
  });
  assert.equal(payload.type, "SHOP_SINGLE");
  assert.equal(payload.code, "EMBER-AB12CD34");
  assert.deepEqual(payload.discount, {
    type: "FLAT_RATE", money: { value: 7.5, currency: "USD" },
  });
  assert.deepEqual(payload.limits, { maximumUsesNumber: 1, oneUsePerCustomer: true });
  assert.deepEqual(payload.requirements, {
    minimumOrderValue: { value: 28, currency: "USD" },
  });
});

/* --------------------------- the quote --------------------------- */

test("a quote reads the purse from the account's own record", async () => {
  const store = await storeWith(EVENTS_75);
  const out = await emberQuoteFor(loadSparkEngine(), store, env(), {
    session: sessionFor(), slug: "the-resonance-mug",
  }, NOW);
  assert.equal(out.ok, true);
  assert.equal(out.balance, 75);
  assert.equal(out.embers, 50);
  assert.equal(out.discountCents, 500);
  assert.equal(out.dueCents, 1300);
  assert.equal(out.roadLit, true);
});

test("a quote refuses a bad session, an unknown good, and a missing record", async () => {
  const store = await storeWith(EVENTS_75);
  const engine = loadSparkEngine();
  assert.equal((await emberQuoteFor(engine, store, env(), {
    session: "not-a-session", slug: "the-resonance-mug",
  }, NOW)).reason, "session");
  assert.equal((await emberQuoteFor(engine, store, env(), {
    session: sessionFor(), slug: "no-such-good",
  }, NOW)).reason, "unknown-good");
  /* The missing-record case: the account stands, the
   * record does not — under the checked read an account
   * that does not stand at all is a session refusal
   * before the record is ever asked after. */
  const empty = createDoubleStore();
  await empty.putAccount({
    id: ACCOUNT, email: "keeper@example.test", createdAt: NOW,
  });
  assert.equal((await emberQuoteFor(engine, empty, env(), {
    session: sessionFor(), slug: "the-resonance-mug",
  }, NOW)).reason, "no-record");
});

test("a damaged seal is refused whole, on quote and claim alike", async () => {
  const store = createDoubleStore();
  const good = recordText(EVENTS_75);
  const damaged = good.replace("w1", "w9");
  assert.notEqual(damaged, good);
  await store.putAccount({
    id: ACCOUNT, email: "keeper@example.test", createdAt: NOW,
  });
  await store.putSparkRecord({
    accountId: ACCOUNT, passport: SELOR_CODE, text: damaged, updatedAt: NOW,
  });
  const engine = loadSparkEngine();
  assert.equal((await emberQuoteFor(engine, store, env(), {
    session: sessionFor(), slug: "the-resonance-mug",
  }, NOW)).reason, "spark-record-damaged");
  const transport = transportDouble();
  const claim = await emberClaim(engine, store, env(), transport, {
    session: sessionFor(), slug: "the-resonance-mug", day: 233, tag: "ab12cd34",
  }, NOW);
  assert.equal(claim.ok, false);
  assert.equal(claim.reason, "spark-record-damaged");
  assert.equal(transport.calls.length, 0);
});

/* --------------------------- the claim --------------------------- */

test("the dark road refuses a claim before anything is spent, anywhere", async () => {
  const store = await storeWith(EVENTS_75);
  const before = (await store.getSparkRecord(ACCOUNT)).text;
  const transport = transportDouble();
  const out = await emberClaim(loadSparkEngine(), store, env(false), transport, {
    session: sessionFor(), slug: "the-living-equation", day: 233, tag: "ab12cd34",
  }, NOW);
  assert.equal(out.ok, false);
  assert.equal(out.reason, "road-dark");
  assert.equal(transport.calls.length, 0, "nothing was minted");
  assert.equal((await store.getSparkRecord(ACCOUNT)).text, before, "nothing was spent");
  assert.equal(emberRoadStanding(env(false)).roadLit, false);
  assert.equal(emberRoadStanding(env(true)).roadLit, true);
});

test("a lit claim mints one single-use code and settles one spend", async () => {
  const store = await storeWith(EVENTS_75);
  const transport = transportDouble();
  const out = await emberClaim(loadSparkEngine(), store, env(), transport, {
    session: sessionFor(), slug: "the-living-equation", day: 233, tag: "ab12cd34",
  }, NOW);
  assert.equal(out.ok, true);
  assert.equal(out.code, "EMBER-AB12CD34");
  assert.equal(out.embers, 50);
  assert.equal(out.discountCents, 500);
  assert.equal(out.dueCents, 2300);
  assert.equal(out.balance, 25);
  assert.equal(out.raw, "s233-ab12cd34:50");
  assert.equal(transport.calls.length, 1);
  assert.equal(transport.calls[0].code, "EMBER-AB12CD34");
  assert.equal(transport.calls[0].discount.money.value, 5);
  const held = (await store.getSparkRecord(ACCOUNT)).text;
  assert.ok(held.includes("#E:"), "the ledger stands in the stored record");
  assert.ok(held.includes("s233-ab12cd34:50"), "the spend stands in the ledger");
  const rec = Whole.parse(held, Core);
  assert.equal(rec.sealState, "verified");
  assert.equal(Whole.emberBalance(rec.embers), 250,
    "the ledger counts tenths since the port (Dec 7, 2026): 25.0 Embers stand");
});

test("a replayed claim answers the same code and spends nothing twice", async () => {
  const store = await storeWith(EVENTS_75);
  const transport = transportDouble();
  const engine = loadSparkEngine();
  const input = {
    session: sessionFor(), slug: "the-living-equation", day: 233, tag: "ab12cd34",
  };
  const first = await emberClaim(engine, store, env(), transport, input, NOW);
  const second = await emberClaim(engine, store, env(), transport, input, NOW);
  assert.equal(first.ok, true);
  assert.equal(second.ok, true);
  assert.equal(second.already, true);
  assert.equal(second.code, first.code);
  assert.equal(second.embers, 50, "the settled event's own amount, not a fresh quote");
  assert.equal(second.discountCents, 500);
  assert.equal(transport.calls.length, 1, "the mint happened once");
  const rec = Whole.parse((await store.getSparkRecord(ACCOUNT)).text, Core);
  assert.equal(
    rec.embers.filter((e) => e === "s233-ab12cd34:50").length, 1,
    "exactly one spend event stands");
});

test("an empty purse and a purse in debt are refused by name", async () => {
  const engine = loadSparkEngine();
  const emptyStore = await storeWith(["w1", "s1-zz99yy88:3"]); /* 3 earned, 3 spent */
  const t1 = transportDouble();
  const out1 = await emberClaim(engine, emptyStore, env(), t1, {
    session: sessionFor(), slug: "the-resonance-mug", day: 233, tag: "ab12cd34",
  }, NOW);
  assert.equal(out1.ok, false);
  assert.equal(out1.reason, "shortfall");
  assert.equal(t1.calls.length, 0);

  const debtStore = await storeWith(["y1:-5"]);
  const out2 = await emberClaim(engine, debtStore, env(), transportDouble(), {
    session: sessionFor(), slug: "the-resonance-mug", day: 233, tag: "ab12cd34",
  }, NOW);
  assert.equal(out2.ok, false);
  assert.equal(out2.reason, "debt");
});

test("a Fourthwall refusal spends nothing; an unreachable Fourthwall spends nothing", async () => {
  const engine = loadSparkEngine();
  for (const behavior of [{ ok: false, status: 422 }, { throw: true }]) {
    const store = await storeWith(EVENTS_75);
    const before = (await store.getSparkRecord(ACCOUNT)).text;
    const out = await emberClaim(engine, store, env(), transportDouble(behavior), {
      session: sessionFor(), slug: "the-living-equation", day: 233, tag: "ab12cd34",
    }, NOW);
    assert.equal(out.ok, false);
    assert.ok(["fourthwall-refused", "fourthwall-unreachable"].includes(out.reason));
    assert.equal((await store.getSparkRecord(ACCOUNT)).text, before);
  }
});

test("a settle that fails after the mint hands over the code; the retry finishes the book once", async () => {
  const engine = loadSparkEngine();
  const base = await storeWith(EVENTS_75);
  let failOnce = true;
  const flaky = {
    ...base,
    async putSparkRecord(record) {
      if (failOnce) { failOnce = false; throw new Error("store down"); }
      return base.putSparkRecord(record);
    },
  };
  const input = {
    session: sessionFor(), slug: "the-living-equation", day: 233, tag: "ab12cd34",
  };
  const first = await emberClaim(engine, flaky, env(), transportDouble(), input, NOW);
  assert.equal(first.ok, false);
  assert.equal(first.reason, "settle-failed");
  assert.equal(first.code, "EMBER-AB12CD34", "the keeper still holds a working code");

  const retry = await emberClaim(
    engine, flaky, env(), transportDouble({ ok: true, alreadyExists: true }), input, NOW);
  assert.equal(retry.ok, true);
  assert.equal(retry.code, "EMBER-AB12CD34");
  const rec = Whole.parse((await base.getSparkRecord(ACCOUNT)).text, Core);
  assert.equal(
    rec.embers.filter((e) => e === "s233-ab12cd34:50").length, 1,
    "the book settled exactly once");
  assert.equal(Whole.emberBalance(rec.embers), 250,
    "the ledger counts tenths since the port (Dec 7, 2026): 25.0 Embers stand");
});
