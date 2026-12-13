/*
 * The Stall's Ember discount (Dec 8, 2026) — Aaron's
 * phone ruling the same day, the Ember remodel: Ember
 * is a discount, like coupons, never a full purchase
 * price. On digital goods it bites deep, to a floor.
 *
 * This battery proves the road Farthing's paper §5
 * named: the floor table (Aaron's anchor, $7 → $1.99,
 * falls out of the rule); the quote against a purse
 * (floor for a deep purse, parity for a partial one);
 * the basket plan in order; the composition settling
 * one spend event per discounted good in the account's
 * stored record, a retry spending nothing twice, a
 * damaged record and a purse in debt refused by name;
 * the session form carrying the reduced amounts and
 * the discount in metadata, and dropping a plan line
 * the table itself would never quote; and the order
 * resolver accepting a paid discounted total while
 * refusing a forged deeper discount by name.
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";

import {
  digitalFloorCents, embersToFloor, stallEmberQuote,
  planStallDiscount, validateDiscountLine, composeStallDiscount,
} from "../netlify/functions/lib/stall-discount-core.mjs";
import {
  buildSessionForm, createStallCheckout,
  orderFromStallCheckoutCompleted,
} from "../netlify/functions/lib/stall-core.mjs";
import { loadSparkEngine } from "../netlify/functions/lib/spark-record-core.mjs";

const require = createRequire(import.meta.url);
const catalogue = JSON.parse(fs.readFileSync(
  new URL("../docs/assets/data/spark-goods.json", import.meta.url), "utf8"));
const sellable = catalogue.items.filter((it) =>
  !(it.rarity && it.rarity.type === "earned-only")
  && typeof it.price === "number" && it.price > 0);
const pocket = sellable.find((it) => it.band === "Pocket");
const keeper = sellable.find((it) => it.band === "Keeper");
const heirloom = sellable.find((it) => it.band === "Heirloom");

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
/* 75 Embers, earned the day way (the discount battery's
 * own fixture shape): twenty witnessed days (60), five
 * closed days (10), two garden acts (2), one practice (3). */
const EVENTS_75 = [
  ...Array.from({ length: 20 }, (_, i) => `w${i + 1}`),
  "c1", "c2", "c3", "c4", "c5", "g1a", "g1b", "p1a",
];
function recordText(events) {
  const rec = Whole.parse(WHOLE_STRING, Core);
  assert.ok(rec && rec.passportCode, "fixture record parses with its passport");
  return Whole.compose(Whole.withSeal({ ...rec, embers: events }, Core), Core);
}

const OK_URLS = {
  successUrl: "https://codexofreality.org/companions.html?order=placed&session_id={CHECKOUT_SESSION_ID}",
  cancelUrl: "https://codexofreality.org/companions.html?order=cancelled",
  siteOrigin: "https://codexofreality.org",
};
const ENV = { STRIPE_SECRET_KEY: "sk_test_double", STRIPE_WEBHOOK_SECRET: "whsec_test_double" };

/* ------------------------- the table ------------------------- */

test("the floor table: the anchor falls out of the rule", () => {
  /* Farthing §2's rows, derived — not stored anywhere:
   * the floor is the largest .99-ending price at or
   * under 30% of list, never under $0.99. */
  const rows = [
    [200, 99, 10],     /* Pocket $2 → $0.99 */
    [500, 99, 40],     /* Year 1 PDF $5 → $0.99 */
    [700, 199, 50],    /* Keeper $7 → $1.99 — Aaron's anchor */
    [999, 299, 70],    /* Year 2 PDF $9.99 → $2.99 */
    [1900, 499, 140],  /* Heirloom $19 → $4.99 */
  ];
  for (const [price, floor, embers] of rows) {
    assert.equal(digitalFloorCents(price), floor, `floor of ${price}`);
    assert.equal(embersToFloor(price), embers, `Embers to the floor of ${price}`);
  }
  /* the edges: a good at or under $0.99 stands at its
   * price, and a $1 good's 30% cap is under the $0.99
   * floor, so the floor is $0.99 and one Ember of
   * discount cannot be whole — no discount stands */
  assert.equal(digitalFloorCents(99), 99);
  assert.equal(digitalFloorCents(50), 50);
  assert.equal(embersToFloor(99), 0);
  assert.equal(digitalFloorCents(100), 99);
  assert.equal(embersToFloor(100), 0);
});

test("the quote: floor for a deep purse, parity for a partial one", () => {
  assert.deepEqual(stallEmberQuote(50, 700),
    { embers: 50, discountCents: 501, dueCents: 199 },
    "the anchor: 50 Embers take a $7 good to $1.99, the odd cent given");
  assert.deepEqual(stallEmberQuote(200, 700),
    { embers: 50, discountCents: 501, dueCents: 199 },
    "a deeper purse pays no more than the floor costs");
  assert.deepEqual(stallEmberQuote(23, 700),
    { embers: 23, discountCents: 230, dueCents: 470 },
    "the paper's partial: 23 Embers on $7 leave $4.70 due");
  assert.deepEqual(stallEmberQuote(10, 200),
    { embers: 10, discountCents: 101, dueCents: 99 });
  assert.deepEqual(stallEmberQuote(0, 700),
    { embers: 0, discountCents: 0, dueCents: 700 });
  assert.deepEqual(stallEmberQuote(75, 1900),
    { embers: 75, discountCents: 750, dueCents: 1150 },
    "75 Embers against an Heirloom good: parity, short of its 140 floor");
});

test("the plan walks the basket in order against what the purse still holds", () => {
  const rows = [pocket, keeper, heirloom];
  const deep = planStallDiscount(200, rows);
  assert.deepEqual(deep.map((l) => [l.id, l.embers, l.dueCents]), [
    [pocket.id, 10, 99], [keeper.id, 50, 199], [heirloom.id, 140, 499],
  ], "a 200-Ember purse floors the whole basket");
  const mid = planStallDiscount(60, rows);
  assert.deepEqual(mid.map((l) => [l.id, l.embers, l.dueCents]), [
    [pocket.id, 10, 99], [keeper.id, 50, 199],
  ], "60 Embers floor the first two; the third stands out of the plan at full price");
  const thin = planStallDiscount(5, rows);
  assert.deepEqual(thin.map((l) => [l.id, l.embers, l.dueCents]), [
    [pocket.id, 5, 150],
  ], "a thin purse takes parity off the first good it can touch");
  assert.deepEqual(planStallDiscount(0, rows), []);
});

test("the resolver's check: honest lines pass, forged lines fail", () => {
  assert.equal(validateDiscountLine(700, { embers: 50, dueCents: 199 }), true,
    "the floor line");
  assert.equal(validateDiscountLine(700, { embers: 23, dueCents: 470 }), true,
    "a partial line at parity");
  assert.equal(validateDiscountLine(700, { embers: 50, dueCents: 99 }), false,
    "a due below the floor is forged");
  assert.equal(validateDiscountLine(700, { embers: 60, dueCents: 199 }), false,
    "more Embers than the floor costs is forged");
  assert.equal(validateDiscountLine(700, { embers: 23, dueCents: 460 }), false,
    "a partial that is not price minus parity is forged");
  assert.equal(validateDiscountLine(700, { embers: 0, dueCents: 700 }), false);
  assert.equal(validateDiscountLine(700, { embers: 10, dueCents: 700 }), false,
    "no discount at a discount's name");
});

/* ---------------------- the composition ---------------------- */

test("the composition settles one spend per discounted good; a retry spends nothing twice", () => {
  const engine = loadSparkEngine();
  const text = recordText(EVENTS_75);
  const rows = [pocket, keeper];
  const out = composeStallDiscount(engine, text, {
    rows, day: 237, tag: "testtag1",
  });
  assert.equal(out.ok, true);
  assert.equal(out.already, false);
  assert.equal(out.totalEmbers, 60, "10 to the Pocket floor, 50 to the Keeper floor");
  assert.equal(out.balance, 15);
  assert.deepEqual(out.plan.map((l) => [l.id, l.embers, l.dueCents]), [
    [pocket.id, 10, 99], [keeper.id, 50, 199],
  ]);
  const rec = Whole.parse(out.text, Core);
  assert.equal(rec.sealState, "verified");
  const spends = Array.from(rec.embers.filter((e) => e.startsWith("s"))).sort();
  assert.deepEqual(spends, ["s237-testtag10:10", "s237-testtag11:50"],
    "one spend event per good, tagged from the claim and the good's place");
  /* the retry: same tag, same basket, the settled text */
  const retry = composeStallDiscount(engine, out.text, {
    rows, day: 237, tag: "testtag1",
  });
  assert.equal(retry.ok, true);
  assert.equal(retry.already, true, "every event already stood");
  assert.equal(retry.text, out.text, "the book is untouched by the retry");
  assert.equal(retry.balance, 15);
});

test("the composition refuses a damaged record, a purse in debt, and an empty purse, by name", () => {
  const engine = loadSparkEngine();
  const rows = [pocket];
  const good = recordText(EVENTS_75);
  const damaged = good.replace("w1", "w9");
  assert.notEqual(damaged, good);
  assert.equal(
    composeStallDiscount(engine, damaged, { rows, day: 1, tag: "testtag1" }).reason,
    "spark-record-damaged");
  assert.equal(
    composeStallDiscount(engine, recordText(["y1:-5"]), { rows, day: 1, tag: "testtag1" }).reason,
    "debt");
  assert.equal(
    composeStallDiscount(engine, recordText(["w1", "s1-zz99yy88:3"]), { rows, day: 1, tag: "testtag1" }).reason,
    "no-discount", "a purse at zero has no discount to compose");
  assert.equal(
    composeStallDiscount(engine, good, { rows, day: 1, tag: "BAD TAG!" }).reason,
    "tag");
});

/* ------------------- the session and the order ------------------- */

test("the session form charges the due amounts and carries the discount in metadata", () => {
  const plan = planStallDiscount(200, [pocket, keeper]);
  const built = buildSessionForm({
    catalogue, items: [pocket.id, keeper.id], discount: { plan, emberTag: "testtag1" },
    ...OK_URLS,
  });
  assert.equal(built.ok, true);
  const form = built.form;
  assert.equal(form.get("line_items[0][price_data][unit_amount]"), "99");
  assert.equal(form.get("line_items[1][price_data][unit_amount]"), "199");
  assert.equal(form.get("metadata[emberTag]"), "testtag1");
  assert.equal(form.get("metadata[ember]"),
    `${pocket.id}:99:10,${keeper.id}:199:50`);
});

test("the session form drops a plan line the table would never quote", () => {
  const forged = [{ id: keeper.id, priceCents: 700, embers: 50, discountCents: 601, dueCents: 99 }];
  const built = buildSessionForm({
    catalogue, items: [keeper.id], discount: { plan: forged, emberTag: "testtag1" },
    ...OK_URLS,
  });
  assert.equal(built.ok, true);
  assert.equal(built.form.get("line_items[0][price_data][unit_amount]"), "700",
    "a forged line charges the full price — the form cannot carry a deeper discount than the law");
  assert.equal(built.form.get("metadata[ember]"), null);
  assert.equal(built.form.get("metadata[emberTag]"), null);
});

test("createStallCheckout carries the discount through to Stripe's form", async () => {
  let body = null;
  const plan = planStallDiscount(60, [pocket, keeper]);
  const out = await createStallCheckout({
    env: ENV, catalogue, items: [pocket.id, keeper.id],
    discount: { plan, emberTag: "testtag1" }, ...OK_URLS,
    transport: async (url, options) => {
      body = new URLSearchParams(options.body);
      return { status: 200, json: { id: "cs_test_discount", url: "https://checkout.stripe.com/c/cs_test_discount" } };
    },
  });
  assert.equal(out.ok, true);
  assert.equal(body.get("line_items[0][price_data][unit_amount]"), "99");
  assert.equal(body.get("line_items[1][price_data][unit_amount]"), "199");
  assert.equal(body.get("metadata[emberTag]"), "testtag1");
});

test("a paid discounted order resolves whole, its items naming the Ember part", () => {
  const plan = planStallDiscount(60, [pocket, keeper]);
  const built = buildSessionForm({
    catalogue, items: [pocket.id, keeper.id], discount: { plan, emberTag: "testtag1" },
    ...OK_URLS,
  });
  const md = {};
  for (const [key, value] of built.form.entries()) {
    if (key.startsWith("metadata[")) md[key.slice(9, -1)] = value;
  }
  const event = {
    type: "checkout.session.completed",
    data: {
      object: {
        id: "cs_test_discount", payment_status: "paid", currency: "usd",
        amount_total: 99 + 199, payment_method_types: ["card"], metadata: md,
      },
    },
  };
  const resolved = orderFromStallCheckoutCompleted(event, catalogue, "2026-12-08T00:00:00Z");
  assert.equal(resolved.ok, true);
  assert.deepEqual(resolved.order.items, [
    { id: pocket.id, name: pocket.name, embers: 10, discountCents: 101, dueCents: 99 },
    { id: keeper.id, name: keeper.name, embers: 50, discountCents: 501, dueCents: 199 },
  ], "each discounted item names its Ember part: spent, taken off, and due");
  assert.equal(resolved.order.emberTag, "testtag1");
  assert.equal(resolved.order.emberTotal, 60);
  assert.equal(resolved.order.amountTotalCents, 298);
});

test("a forged deeper discount records nothing, refused by name", () => {
  const md = {
    item: keeper.id,
    emberTag: "testtag1",
    ember: `${keeper.id}:99:50`, /* $0.99 for a $7 good — below its floor */
  };
  const event = {
    type: "checkout.session.completed",
    data: {
      object: {
        id: "cs_test_forged", payment_status: "paid", currency: "usd",
        amount_total: 99, payment_method_types: ["card"], metadata: md,
      },
    },
  };
  const resolved = orderFromStallCheckoutCompleted(event, catalogue, "");
  assert.equal(resolved.ok, false);
  assert.equal(resolved.reason, "order-amount-mismatch");
  /* and a discounted session whose paid total is not
   * the discounted sum refuses the same way */
  const honest = {
    item: keeper.id, emberTag: "testtag1", ember: `${keeper.id}:199:50`,
  };
  const short = {
    type: "checkout.session.completed",
    data: {
      object: {
        id: "cs_test_short", payment_status: "paid", currency: "usd",
        amount_total: 150, payment_method_types: ["card"], metadata: honest,
      },
    },
  };
  assert.equal(orderFromStallCheckoutCompleted(short, catalogue, "").reason,
    "order-amount-mismatch");
});
