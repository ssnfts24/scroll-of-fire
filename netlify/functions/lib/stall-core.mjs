/* The Spark Stall's Stripe core — the catalogue's own
 * till (Nov 27, 2026), written in the discipline of its
 * two elders: the door's socket (lib/stripe-core.mjs)
 * and the shop shelf (lib/shop-core.mjs). Where they
 * differ is the point:
 *
 * THE SHOP SHELF SELLS BY PRICE ID: its two standard
 * pieces charge whatever Aaron's Stripe says, through
 * price names in his environment. THE STALL SELLS BY
 * THE CATALOGUE: docs/assets/data/spark-goods.json is
 * the one price book (bands $2 / $7 / $19, set in the
 * open), so a stall session is built with inline
 * price_data from the catalogue's own amounts — no
 * dashboard price IDs, nothing for Aaron to create in
 * Stripe beyond the connection itself. If the
 * catalogue's amount and a paid session's amount ever
 * disagree, the order is refused by name below: the
 * catalogue is the truth, Stripe's echo must match it.
 *
 * THE EMBER DISCOUNT SEAT (Dec 8, 2026, the remodel):
 * a basket whose Ember discount was settled against
 * the keeper's account record before the session
 * opened (lib/stall-discount-core.mjs composes it;
 * the function drives it) opens with the reduced
 * amounts, the discount carried in metadata. The
 * resolver checks a paid total against the discounted
 * sum, every line re-derived from the catalogue and
 * the discount table — never trusted from metadata.
 *
 * THE TILL STAYS DARK UNTIL AARON CONNECTS STRIPE.
 * This code holds no key: it reads STRIPE_SECRET_KEY
 * and STRIPE_WEBHOOK_SECRET from the environment,
 * names only, and with them absent every charging
 * path refuses plainly and fails closed — the same
 * law as the socket and the shelf. The catalogue's
 * standing line stays true until then: nothing here
 * can be bought yet, and no price charges anyone.
 *
 * THE CATALOGUE'S OWN FENCES ARE ENFORCED HERE, not
 * merely printed: earned goods are never sold (they
 * carry no price, and asking is refused by name); an
 * item with no price is never sold; the Spark itself
 * is not in the catalogue and can never be asked for.
 * Every session carries the item id — and the Spark's
 * passport code, when the keeper's own page offers it
 * — in its metadata, so a fulfilled order knows what
 * was bought and whose Spark it dresses.
 *
 * ORDERS ARE RECORDED in the store pattern the site
 * already uses (the aiyana-stories pattern: a core
 * over an injected store, Netlify Blobs in production,
 * a memory double in proofs), under the session's own
 * id. The webhook writes them; the keeper's return
 * reads them back to write the good's provenance on
 * the keeper's own device, in the catalogue's lineage
 * shape — the brass tag, written "purchased", forever.
 */

import {
  NOT_CONNECTED_WORDS, PREVIEW_WORDS, STRIPE_ENV, deployContext,
  verifyWebhook,
} from "./stripe-core.mjs";
import { validateDiscountLine } from "./stall-discount-core.mjs";

export { NOT_CONNECTED_WORDS, PREVIEW_WORDS, verifyWebhook };

const present = (env, name) =>
  typeof env[name] === "string" && env[name].length > 0;

/** The stall till's standing, read from names alone.
 *  `sellable` counts what the catalogue itself offers
 *  the road: priced, and not earned.
 *
 *  `charging` is the WHOLE-ROAD rule (payments sweep,
 *  Nov 27, 2026): key AND webhook secret together.
 *  The stall's first day live, the probe lit on the
 *  key alone — the till stood lit before its order
 *  line existed. `connected` still reports the key's
 *  presence as a fact; only `charging` may light a
 *  till, and it never lights on half a road again. */
export function stallConfig(env, catalogue) {
  const items = catalogueItems(catalogue);
  let sellable = 0;
  for (const item of items) if (refusalFor(item) === null) sellable++;
  const connected = present(env, STRIPE_ENV.secretKey);
  const webhook = present(env, STRIPE_ENV.webhookSecret);
  const context = deployContext(env);
  const preview = context !== "production";
  return {
    connected,
    webhook,
    /* The context law (stripe-core) stands over the
     * whole-road rule: off production, never charging. */
    charging: connected && webhook && !preview,
    sellable,
    catalogueSize: items.length,
    context,
    preview,
  };
}

function catalogueItems(catalogue) {
  return catalogue && Array.isArray(catalogue.items) ? catalogue.items : [];
}

export function catalogueItem(catalogue, id) {
  return catalogueItems(catalogue).find((it) => it && it.id === id) || null;
}

/** Why this item may not be sold by the stall road, or
 *  null when it may. The catalogue's fences, as code:
 *  earned goods are never sold; unpriced goods are
 *  never sold. */
function refusalFor(item) {
  if (!item) return "item-unknown";
  if (item.rarity && item.rarity.type === "earned-only") {
    return "item-earned-never-sold";
  }
  if (typeof item.price !== "number" || !(item.price > 0)) {
    return "item-has-no-price";
  }
  return null;
}

/** The basket's catalogue rows, in basket order, or
 *  the first refusal the catalogue names. The Ember
 *  composition (stall.mjs, over stall-discount-core)
 *  plans against these rows, so the discount is
 *  quoted from the same rows the session charges. */
export function sellableRows(catalogue, ids) {
  const rows = [];
  for (const id of Array.isArray(ids) ? ids : []) {
    const row = catalogueItem(catalogue, id);
    const refusal = refusalFor(row);
    if (refusal) return { ok: false, reason: refusal };
    rows.push(row);
  }
  if (!rows.length) return { ok: false, reason: "item-unknown" };
  return { ok: true, rows };
}

const REFUSAL_WORDS = {
  "item-unknown":
    "That good is not in the catalogue, so it cannot be bought here.",
  "item-earned-never-sold":
    "That good is earned, never sold — it carries no price, ever. " +
    "It comes by living the days, not by paying.",
  "item-has-no-price":
    "That good carries no price in the catalogue, so the till " +
    "cannot sell it.",
};

function refuse(reason) {
  return { ok: false, reason, words: NOT_CONNECTED_WORDS };
}

function refuseItem(reason) {
  return { ok: false, reason, words: REFUSAL_WORDS[reason] || reason };
}

/**
 * The basket's id list, from either road in: `items`
 * (the basket road, Nov 29, 2026) or the single `item`
 * the till has always taken. Duplicates are folded —
 * a good stands in a basket once — and anything that
 * is not a plain id string is dropped; an empty list
 * is refused by the caller as an unknown good.
 */
export function resolveItemIds({ item, items }) {
  const raw = Array.isArray(items) && items.length
    ? items : (item != null ? [item] : []);
  const seen = new Set();
  const out = [];
  for (const id of raw) {
    if (typeof id !== "string" || !id || seen.has(id)) continue;
    seen.add(id);
    out.push(id);
  }
  return out;
}

/* Stripe metadata values cap at 500 characters. A
 * basket's whole id list rarely fits one value, so
 * the list rides chunked — metadata[items],
 * metadata[items2], … — each chunk whole ids only,
 * joined by commas, never an id split across chunks.
 * The reader below is the same law read backwards. */
const METADATA_CHUNK = 480;

function chunkItemIds(ids) {
  const chunks = [];
  let cur = "";
  for (const id of ids) {
    const next = cur ? cur + "," + id : id;
    if (next.length > METADATA_CHUNK && cur) {
      chunks.push(cur);
      cur = id;
    } else {
      cur = next;
    }
  }
  if (cur) chunks.push(cur);
  return chunks;
}

function itemIdsFromMetadata(md) {
  const chunks = [];
  if (typeof md.items === "string" && md.items) chunks.push(md.items);
  for (let i = 2; typeof md["items" + i] === "string" && md["items" + i]; i++) {
    chunks.push(md["items" + i]);
  }
  if (chunks.length) {
    return chunks.join(",").split(",").filter(Boolean);
  }
  return typeof md.item === "string" && md.item ? [md.item] : [];
}

/* The Ember discount's seat in the metadata (Dec 8,
 * 2026, the remodel): when a basket's discount was
 * settled against the keeper's record before the
 * session opened, each discounted good rides as one
 * entry "id:dueCents:embers" — what the keeper
 * actually pays for it, and the Embers that stand
 * spent for it — chunked under the same cap law as
 * the item list, under metadata[ember], [ember2], …,
 * with the claim's tag at metadata[emberTag]. The
 * resolver below re-derives every entry from the
 * catalogue and the discount table alone; the
 * metadata is a claim to be checked, never a truth
 * to be trusted. */
function chunkStrings(entries) {
  const chunks = [];
  let cur = "";
  for (const entry of entries) {
    const next = cur ? cur + "," + entry : entry;
    if (next.length > METADATA_CHUNK && cur) {
      chunks.push(cur);
      cur = entry;
    } else {
      cur = next;
    }
  }
  if (cur) chunks.push(cur);
  return chunks;
}

function emberLinesFromMetadata(md) {
  const chunks = [];
  if (typeof md.ember === "string" && md.ember) chunks.push(md.ember);
  for (let i = 2; typeof md["ember" + i] === "string" && md["ember" + i]; i++) {
    chunks.push(md["ember" + i]);
  }
  const lines = new Map();
  if (!chunks.length) return lines;
  for (const entry of chunks.join(",").split(",").filter(Boolean)) {
    const parts = entry.split(":");
    if (parts.length !== 3) continue;
    const dueCents = Number(parts[1]);
    const embers = Number(parts[2]);
    if (!parts[0] || !Number.isInteger(dueCents) || !Number.isInteger(embers)) {
      continue;
    }
    lines.set(parts[0], { dueCents, embers });
  }
  return lines;
}

/**
 * The exact form a stall Checkout Session is created
 * with — a pure function of the catalogue rows, so a
 * proof can build it for every good in the book and
 * check every amount against the catalogue itself.
 * Inline price_data: the catalogue's dollar amount,
 * in cents, is the charge; the good's own name is the
 * product name Stripe shows. Card AND Cash App Pay in
 * one session, like the socket and the shelf (rails
 * paper, Rails 1–2). Metadata carries the item id,
 * and the Spark's passport code when the keeper's
 * page offered one (a short code, validated in shape
 * here — it is never trusted beyond being carried).
 *
 * THE BASKET (Nov 29, 2026, Aaron's word: "Make it
 * like a actual store"): `items` names the whole
 * basket — one line item per good, in basket order,
 * one session, one payment. A single good builds the
 * exact form it always did. For several, metadata
 * still carries metadata[item] as the first good (so
 * any single-good reader keeps working) and the full
 * list chunked beside it, as above.
 */
export function buildSessionForm({
  catalogue, item, items, passport, account, successUrl, cancelUrl,
  discount,
}) {
  const ids = resolveItemIds({ item, items });
  if (!ids.length) return refuseItem("item-unknown");
  const rows = [];
  for (const id of ids) {
    const row = catalogueItem(catalogue, id);
    const refusal = refusalFor(row);
    if (refusal) return refuseItem(refusal);
    rows.push(row);
  }
  /* The Ember discount seat (Dec 8, 2026): a plan
   * composed and settled before the session (the
   * composition lives in stall-discount-core, driven
   * by the function). A plan line is honored only
   * when the discount table itself validates it
   * against the catalogue row — a line the table
   * would never quote is dropped here and the good
   * charges its full price, so this form can never
   * carry a discount deeper than the law. */
  const planById = new Map();
  if (discount && Array.isArray(discount.plan)) {
    for (const line of discount.plan) {
      if (!line || typeof line.id !== "string") continue;
      const row = rows.find((r) => r.id === line.id);
      if (row && validateDiscountLine(Math.round(row.price * 100), line)) {
        planById.set(line.id, line);
      }
    }
  }
  const form = new URLSearchParams();
  form.set("mode", "payment");
  form.set("allowed_payment_method_types[0]", "card");
  form.set("allowed_payment_method_types[1]", "cashapp");
  form.set("managed_payments[enabled]", "false");
  rows.forEach((row, i) => {
    const line = planById.get(row.id);
    form.set(`line_items[${i}][price_data][currency]`, "usd");
    form.set(`line_items[${i}][price_data][product_data][name]`, row.name);
    form.set(`line_items[${i}][price_data][unit_amount]`,
      String(line ? line.dueCents : Math.round(row.price * 100)));
    form.set(`line_items[${i}][quantity]`, "1");
  });
  form.set("success_url", successUrl);
  form.set("cancel_url", cancelUrl);
  form.set("metadata[item]", rows[0].id);
  if (rows.length > 1) {
    chunkItemIds(rows.map((row) => row.id)).forEach((chunk, i) => {
      form.set(i === 0 ? "metadata[items]" : `metadata[items${i + 1}]`, chunk);
    });
  }
  if (planById.size
      && discount && typeof discount.emberTag === "string"
      && /^[a-z0-9]{4,12}$/.test(discount.emberTag)) {
    form.set("metadata[emberTag]", discount.emberTag);
    const entries = rows.filter((row) => planById.has(row.id))
      .map((row) => {
        const line = planById.get(row.id);
        return `${row.id}:${line.dueCents}:${line.embers}`;
      });
    chunkStrings(entries).forEach((chunk, i) => {
      form.set(i === 0 ? "metadata[ember]" : `metadata[ember${i + 1}]`, chunk);
    });
  }
  if (typeof passport === "string" && /^SPK1-[A-Z0-9-]{4,64}$/.test(passport)) {
    form.set("metadata[passport]", passport);
  }
  /* The keeper's account id, when the checkout page
   * offered a verified account session (Stage A,
   * purchases-reach-the-spark): the stall function
   * verifies the session the accounts way and passes
   * only the account id here — never the session
   * itself. A value that is not an account id in the
   * accounts core's own shape is never carried. */
  if (typeof account === "string" && /^acct-[0-9a-f]{24}$/.test(account)) {
    form.set("metadata[account]", account);
  }
  return { ok: true, form };
}

/**
 * Creates a Stripe Checkout session for one catalogue
 * good — or, given `items`, for a whole basket in one
 * session — through the injected transport (the
 * function's real transport is fetch; proofs use a
 * double). Refuses, in order: not connected; a good
 * the catalogue will not sell; a return address that
 * is not the site's own.
 */
export async function createStallCheckout({
  env, transport, catalogue, item, items, passport, account,
  successUrl, cancelUrl, siteOrigin, discount,
}) {
  const config = stallConfig(env, catalogue);
  if (config.preview) {
    return { ok: false, reason: "preview-context", words: PREVIEW_WORDS };
  }
  if (!config.connected) return refuse("stripe-not-connected");
  const built = buildSessionForm({
    catalogue, item, items, passport, account, successUrl, cancelUrl,
    discount,
  });
  if (!built.ok) return built;
  const origin = siteOrigin || "https://codexofreality.org";
  for (const url of [successUrl, cancelUrl]) {
    if (typeof url !== "string" || !url.startsWith(origin + "/")) {
      return { ok: false, reason: "return-url-not-the-sites" };
    }
  }
  if (!config.webhook) {
    /* The whole-road rule at the till itself: a session
     * is never opened while the order line is missing —
     * the key alone does not sell (payments sweep). */
    return { ok: false, reason: "stripe-webhook-not-set",
      words: "Stripe is connected, but the stall's webhook " +
        "secret is not set, so a paid order could not be " +
        "recorded. The till stays dark until it is." };
  }
  let res = null;
  try {
    res = await transport("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST",
      headers: {
        authorization: `Bearer ${env[STRIPE_ENV.secretKey]}`,
        "content-type": "application/x-www-form-urlencoded",
      },
      body: built.form.toString(),
    });
  } catch {
    /* The road itself failed — a network error between here
     * and Stripe. That is the same plain answer as an API
     * error, never an exception thrown at the keeper. */
    return { ok: false, reason: "stripe-session-failed",
      words: "Stripe did not open a checkout. Nothing was charged." };
  }
  if (!res || res.status !== 200 || !res.json || !res.json.url) {
    return { ok: false, reason: "stripe-session-failed",
      words: "Stripe did not open a checkout. Nothing was charged." };
  }
  return { ok: true, url: res.json.url, sessionId: res.json.id };
}

/**
 * Order-on-payment: a verified checkout.session.completed
 * event with payment standing paid resolves to a stall
 * order record — the goods, whose Spark they dress, how
 * they arrived, the rail, and what Stripe itself reports
 * was paid. The amount is CHECKED against the
 * catalogue: a paid session whose total is not the
 * catalogue's price for the good — or, for a basket,
 * the sum of the catalogue's prices for every good in
 * it — in USD, records nothing and is refused by name.
 * Any other event, or an unpaid session, records
 * nothing. The order names every good in `items`, and
 * keeps `item` / `name` as the first good, as it
 * always has.
 */
export function orderFromStallCheckoutCompleted(event, catalogue, atIso) {
  if (!event || event.type !== "checkout.session.completed") {
    return { ok: false, reason: "event-not-a-completed-checkout" };
  }
  const session = event.data && event.data.object;
  if (!session || session.payment_status !== "paid") {
    return { ok: false, reason: "checkout-not-paid" };
  }
  const md = session.metadata || {};
  const ids = itemIdsFromMetadata(md);
  if (!ids.length) return { ok: false, reason: "order-shape-incomplete" };
  const rows = [];
  for (const id of ids) {
    const row = catalogueItem(catalogue, id);
    if (refusalFor(row)) return { ok: false, reason: "order-shape-incomplete" };
    rows.push(row);
  }
  /* The Ember teaching (Dec 8, 2026): a session that
   * carries Ember lines is checked against the
   * DISCOUNTED total — each line re-derived from the
   * catalogue and the discount table alone. A line
   * naming a good outside the basket, or a due the
   * table would never quote (below the floor, or a
   * partial that is not price minus Embers at
   * parity), refuses the order in the same named
   * family as any other wrong total: a forged deeper
   * discount records nothing. */
  const emberLines = emberLinesFromMetadata(md);
  let emberTotal = 0;
  for (const [id, line] of emberLines) {
    const row = rows.find((r) => r.id === id);
    if (!row || !validateDiscountLine(Math.round(row.price * 100), line)) {
      return { ok: false, reason: "order-amount-mismatch" };
    }
    emberTotal += line.embers;
  }
  const totalCents = rows.reduce((sum, row) => {
    const line = emberLines.get(row.id);
    return sum + (line ? line.dueCents : Math.round(row.price * 100));
  }, 0);
  if (session.currency !== "usd" || session.amount_total !== totalCents) {
    return { ok: false, reason: "order-amount-mismatch" };
  }
  const methods = session.payment_method_types || [];
  const rail = methods.includes("cashapp") && !methods.includes("card")
    ? "cash-app-pay" : "stripe-card";
  return {
    ok: true,
    order: {
      item: rows[0].id,
      name: rows[0].name,
      items: rows.map((row) => {
        const line = emberLines.get(row.id);
        if (!line) return { id: row.id, name: row.name };
        const priceCents = Math.round(row.price * 100);
        return {
          id: row.id, name: row.name,
          embers: line.embers,
          discountCents: priceCents - line.dueCents,
          dueCents: line.dueCents,
        };
      }),
      passport: typeof md.passport === "string" ? md.passport : "",
      accountId: typeof md.account === "string" ? md.account : "",
      how: "stripe-checkout",
      rail,
      receivedAt: atIso || "",
      sessionId: session.id || "",
      amountTotalCents: session.amount_total,
      currency: session.currency,
      ...(emberLines.size ? {
        emberTag: typeof md.emberTag === "string" ? md.emberTag : "",
        emberTotal,
      } : {}),
    },
  };
}

/* ------------------------------------------------------------------ */
/* The order store — the aiyana-stories pattern: an injected store,    */
/* Netlify Blobs in production, a memory double in proofs.             */
/* ------------------------------------------------------------------ */

const orderKey = (sessionId) => `order:${sessionId}`;
const INDEX_KEY = "index";

export class MemoryOrderStore {
  constructor() { this.values = new Map(); }
  async get(key) {
    return this.values.has(key) ? this.values.get(key) : null;
  }
  async set(key, value) { this.values.set(key, value); }
}

export class NetlifyBlobsOrderStore {
  constructor(blobs) { this.blobs = blobs; }
  async get(key) {
    return (await this.blobs.get(key, { type: "json" })) || null;
  }
  async set(key, value) { await this.blobs.setJSON(key, value); }
}

export async function createProductionOrderStore(
  storeName = "spark-stall-orders",
) {
  const blobs = await import("@netlify/blobs");
  const store = blobs.getStore({ name: storeName, consistency: "strong" });
  return new NetlifyBlobsOrderStore(store);
}

const SESSION_ID_SHAPE = /^cs_[A-Za-z0-9_]{6,200}$/;

/** Records a resolved order under its session id.
 *  Idempotent: the same session recorded twice is the
 *  same record, written once. */
export async function recordOrder(store, order) {
  if (!store || !order || !SESSION_ID_SHAPE.test(order.sessionId || "")) {
    return { ok: false, reason: "order-shape-incomplete" };
  }
  const existing = await store.get(orderKey(order.sessionId));
  if (existing) {
    /* Already recorded — but a first write may have died
     * between the order and the index, leaving the order
     * standing with no index naming it. A redelivery
     * heals that half-state before it answers. */
    const index = await store.get(INDEX_KEY);
    const ids = Array.isArray(index) ? index : [];
    if (!ids.includes(order.sessionId)) {
      ids.push(order.sessionId);
      await store.set(INDEX_KEY, ids);
    }
    return { ok: true, order: existing, already: true };
  }
  await store.set(orderKey(order.sessionId), order);
  const index = await store.get(INDEX_KEY);
  const ids = Array.isArray(index) ? index : [];
  if (!ids.includes(order.sessionId)) {
    ids.push(order.sessionId);
    await store.set(INDEX_KEY, ids);
  }
  return { ok: true, order, already: false };
}

export async function readOrder(store, sessionId) {
  if (!store || !SESSION_ID_SHAPE.test(sessionId || "")) return null;
  const order = await store.get(orderKey(sessionId));
  return order && typeof order === "object" ? order : null;
}

/* ------------------------------------------------------------------ */
/* My orders — Stage B (purchases-reach-the-spark, Dec 1, 2026).       */
/*                                                                     */
/* A signed-in keeper can read back the stall orders that are          */
/* theirs: an order belongs to them when its recorded accountId        */
/* is their account's id, OR when its recorded passport is the         */
/* passport they present here. The passport is shape-checked             */
/* exactly as at checkout (/^SPK1-[A-Z0-9-]{4,64}$/); a malformed      */
/* passport is ignored — never an error, never a match. An order       */
/* matching neither stays invisible: this read never leaks another    */
/* keeper's order.                                                     */
/*                                                                     */
/* THE RECOVERY ROAD (Dec 1, 2026, the account holds the Spark):       */
/* `storedPassport` is the passport of the Whole Record the            */
/* keeper's ACCOUNT holds server-side, resolved by the function        */
/* from the verified session — never supplied by the client. An        */
/* order stamped under that passport (as every order was before        */
/* account-stamping existed, Aaron's Dec 1 purchase among them)        */
/* belongs to the account that holds that Spark, so it reads back      */
/* even on a device whose own record is gone.                          */
/*                                                                     */
/* The session itself is verified by the function, the accounts        */
/* way (readSession over ACCOUNTS_SESSION_SECRET); this core refuses   */
/* with the same {ok:false, reason:"session"} shape when it is         */
/* handed no account id, so no road can call it unauthenticated.       */
/*                                                                     */
/* Rows are lean — the goods (id + name), when the order was           */
/* received, what was paid, and the session id — nothing else of       */
/* the stored order leaves. The read walks the store index and is      */
/* bounded to the latest 50 entries.                                   */
/* ------------------------------------------------------------------ */

const PASSPORT_SHAPE = /^SPK1-[A-Z0-9-]{4,64}$/;
export const MY_ORDERS_LIMIT = 50;

export async function readMyOrders(store, { accountId, passport, storedPassport } = {}) {
  if (!store || typeof accountId !== "string" || !accountId) {
    return { ok: false, reason: "session" };
  }
  const wantedPassport =
    typeof passport === "string" && PASSPORT_SHAPE.test(passport)
      ? passport : "";
  const heldPassport =
    typeof storedPassport === "string" && PASSPORT_SHAPE.test(storedPassport)
      ? storedPassport : "";
  const index = await store.get(INDEX_KEY);
  const ids = Array.isArray(index) ? index : [];
  const recent = ids.slice(-MY_ORDERS_LIMIT);
  const orders = [];
  for (const sessionId of recent) {
    const order = await readOrder(store, sessionId);
    if (!order) continue;
    const byAccount = order.accountId === accountId;
    const byPassport = !!wantedPassport && order.passport === wantedPassport;
    const byHeldPassport = !!heldPassport && order.passport === heldPassport;
    if (!byAccount && !byPassport && !byHeldPassport) continue;
    const items = Array.isArray(order.items) && order.items.length
      ? order.items
        .filter((it) => it && typeof it.id === "string")
        .map((it) => ({ id: it.id, name: typeof it.name === "string" ? it.name : "" }))
      : (typeof order.item === "string" && order.item
        ? [{ id: order.item, name: typeof order.name === "string" ? order.name : "" }]
        : []);
    orders.push({
      items,
      receivedAt: typeof order.receivedAt === "string" ? order.receivedAt : "",
      amountTotalCents: typeof order.amountTotalCents === "number"
        ? order.amountTotalCents : null,
      currency: typeof order.currency === "string" ? order.currency : "",
      sessionId: order.sessionId,
    });
  }
  return { ok: true, orders };
}

/**
 * Fulfilment, read by the keeper's own returning page:
 * the stored order if the webhook already wrote it;
 * otherwise Stripe itself is asked for the session
 * (through the injected transport), and a session
 * standing paid — passed through the very same
 * order resolution the webhook uses, amount check and
 * all — is recorded on the spot and returned. The
 * webhook remains the record of first resort; this is
 * the road healing its own race, never a second truth.
 */
export async function fulfilStallOrder({
  env, transport, store, catalogue, sessionId, atIso,
}) {
  if (!SESSION_ID_SHAPE.test(sessionId || "")) {
    return { ok: false, reason: "session-id-malformed" };
  }
  const stored = await readOrder(store, sessionId);
  if (stored) return { ok: true, order: stored, source: "record" };
  const config = stallConfig(env, catalogue);
  if (config.preview) {
    /* A preview never asks Stripe about a session and
     * never writes an order (context law, stripe-core). */
    return { ok: false, reason: "preview-context", words: PREVIEW_WORDS };
  }
  if (!config.connected) return refuse("stripe-not-connected");
  let res = null;
  try {
    res = await transport(
      `https://api.stripe.com/v1/checkout/sessions/${sessionId}`, {
        method: "GET",
        headers: { authorization: `Bearer ${env[STRIPE_ENV.secretKey]}` },
      });
  } catch {
    /* The road itself failed: the order is simply not
     * readable yet — the same plain answer as a session
     * Stripe does not know, never an exception. */
    return { ok: false, reason: "order-not-recorded-yet" };
  }
  if (!res || res.status !== 200 || !res.json) {
    return { ok: false, reason: "order-not-recorded-yet" };
  }
  const resolved = orderFromStallCheckoutCompleted({
    type: "checkout.session.completed",
    data: { object: res.json },
  }, catalogue, atIso);
  if (!resolved.ok) return { ok: false, reason: resolved.reason };
  const recorded = await recordOrder(store, resolved.order);
  if (!recorded.ok) return recorded;
  return { ok: true, order: recorded.order, source: "stripe" };
}
