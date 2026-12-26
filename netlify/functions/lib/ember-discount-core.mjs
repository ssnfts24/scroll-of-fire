/*
 * The Ember discount road (Dec 5, 2026) — the law.
 *
 * Aaron's ruling the same day: Embers are discount
 * credit — 10 Embers = $1, spent through the #E:
 * ledger, earned never bought. The cap on a made
 * thing is Aaron's phone ruling of Dec 8, 2026 (the
 * Ember remodel): $5 off at most, never the half
 * price the Dec 5 cap allowed — the $14-off-a-shirt
 * line he struck. The game's economy build named the seam
 * honestly (buying runs through the C.O.R. Account
 * shop; no checkout was faked), and Aaron then tested
 * the shop and found no discount standing. This module
 * is the road, built on what the platforms truly hold:
 *
 *  - The goods ride on Fourthwall, whose checkout
 *    honors promo codes. Fourthwall's Open API
 *    (POST /open-api/v1.0/promotions, scope
 *    promotions_write) creates them: a SHOP_SINGLE
 *    promotion — one code, a flat amount off, a total
 *    use limit, one use per customer (the shape its own
 *    promotion objects carry). So a real code CAN be
 *    minted per keeper, per good, for exactly the
 *    Ember amount, and Fourthwall's checkout honors it.
 *  - The keeper's purse stands in the #E: ledger of
 *    the Whole Record their C.O.R. Account holds
 *    (spark-record-core reads it the one way; a damaged
 *    seal is refused whole). The spend settles there
 *    FIRST in law and in fact: the code is minted only
 *    against a balance that covers it, and the spend
 *    event joins the account's stored record in the
 *    same claim, so a second claim from any device
 *    reads the reduced balance. The keeper's page then
 *    writes the same event into the device copy through
 *    the engine's own appendEmberSpend — identical raw,
 *    counted once wherever the two copies meet.
 *  - The road is DARK until Aaron stands the shop's
 *    API key in the function's environment
 *    (FOURTHWALL_API_TOKEN, an API user made in the
 *    Fourthwall dashboard, Settings, For developers).
 *    Dark, the claim refuses BEFORE any spend and the
 *    page names the boundary in plain words. Nothing
 *    here ever shows a discount Fourthwall will not
 *    honor: a code is spoken only after Fourthwall
 *    itself has taken it.
 *
 * Order of a claim, and why: session verified → record
 * read and balance computed → the spend composed
 * against the stored record (refusals all land here,
 * before anything exists at Fourthwall) → the code
 * minted at Fourthwall → the composed record stored.
 * If the mint refuses, nothing is stored and nothing
 * is spent. If the store fails after a mint, the claim
 * answers plainly and the code stands named in the
 * answer's shadow: the keeper holds the code, and the
 * retry with the same tag finds Fourthwall already
 * holding it and answers the code again WITHOUT
 * spending twice (the tag is the claim's identity;
 * the ledger event and the code both derive from it).
 *
 * The catalogue below is the Fourthwall shelf of
 * docs/shop.html, slug for slug, at the page's own
 * prices — a test pins it against the page's JSON-LD
 * so the two can never drift apart silently. Goods
 * that do not check out at Fourthwall (the calendar,
 * the hand-forged work) carry no Ember line here;
 * their roads are their own, and the page says so.
 */

import { readSessionChecked } from "./accounts-core.mjs";
import {
  appendEmberSpendToRecordText, emberBalanceOfRecordText,
} from "./spark-record-core.mjs";

/* slug -> { name, priceCents } — the shop page's own
 * Fourthwall catalogue (docs/shop.html JSON-LD). */
export const EMBER_CATALOGUE = Object.freeze({
  "the-living-equation": { name: "The Living Equation — Tee", priceCents: 2800 },
  "let-there-be-resonance": { name: "Let There Be Resonance — Tee", priceCents: 2800 },
  "the-sphere-wheel": { name: "The Sphere Wheel — Tee", priceCents: 2800 },
  "scroll-of-fire": { name: "Scroll of Fire — Tee", priceCents: 2800 },
  "scribe-of-circuits": { name: "Scribe of Circuits — Tee", priceCents: 2800 },
  "pattern-day": { name: "Pattern Day — Tee", priceCents: 2800 },
  "the-five-steps": { name: "The Five Steps — Tee", priceCents: 2800 },
  "the-five-steps-2": { name: "The Five Steps — Hoodie", priceCents: 4800 },
  "day-out-of-time": { name: "Day Out of Time — Hoodie", priceCents: 4800 },
  "day-out-of-time-2": { name: "Day Out of Time — Tee", priceCents: 2800 },
  "the-hearth-mark": { name: "The Hearth Mark — Hoodie", priceCents: 4800 },
  "the-hearth-mark-2": { name: "The Hearth Mark — Tee", priceCents: 2800 },
  "the-hearth-mark-3": { name: "The Hearth Mark — Mug", priceCents: 1800 },
  "the-resonance-mug": { name: "The Resonance Mug", priceCents: 1800 },
  "the-pattern-year-poster": { name: "The Pattern Year Poster", priceCents: 2400 },
  "day-out-of-time-framed-print": { name: "Day Out of Time — Framed Print", priceCents: 4499 },
  "the-christmas-resonance-tee": { name: "The Christmas Resonance Tee", priceCents: 2800 },
  "the-christmas-resonance-hoodie": { name: "The Christmas Resonance Hoodie", priceCents: 4800 },
  "the-christmas-resonance-mug": { name: "The Christmas Resonance Mug", priceCents: 1800 },
  "the-new-year-resonance-tee": { name: "The New Year Resonance Tee", priceCents: 2800 },
  "the-new-year-resonance-hoodie": { name: "The New Year Resonance Hoodie", priceCents: 4800 },
  "the-new-year-resonance-mug": { name: "The New Year Resonance Mug", priceCents: 1800 },
});

export const EMBER_CENTS_PER_EMBER = 10; /* 10 Embers = $1 */

/* The most Ember ever takes off a made thing: $5.00
 * (Aaron's phone ruling, Dec 8, 2026 — the Ember
 * remodel). The parity stands (10 Embers = $1); the
 * Dec 5 half-price cap is superseded — it was the
 * arithmetic that offered $14 off a $28 shirt. */
export const EMBER_PHYSICAL_CAP_CENTS = 500;

/* The discount a purse carries against a price: the
 * purse's whole dollar value at parity, capped at
 * half the price AND at the $5 physical cap, in whole
 * Embers. Pure; the one arithmetic every surface
 * quotes. On every good the Fourthwall shelf carries
 * (the cheapest is $18), the $5 cap is the one that
 * binds: 50 Embers, $5 off, the rest due. */
export function emberQuote(balance, priceCents) {
  const bal = Math.floor(Number(balance) || 0);
  const price = Math.floor(Number(priceCents) || 0);
  if (bal <= 0 || price <= 0) return { embers: 0, discountCents: 0, dueCents: price };
  const capEmbers = Math.min(
    Math.floor(price / 2 / EMBER_CENTS_PER_EMBER),
    Math.floor(EMBER_PHYSICAL_CAP_CENTS / EMBER_CENTS_PER_EMBER));
  const embers = Math.min(bal, capEmbers);
  const discountCents = embers * EMBER_CENTS_PER_EMBER;
  return { embers, discountCents, dueCents: price - discountCents };
}

/* The code a claim mints: the ledger tag, carried up.
 * One tag, one code, one spend — the claim's identity
 * on every book it touches. */
export function emberCodeFor(tag) {
  return "EMBER-" + String(tag).toUpperCase();
}

/* The promotion payload, in Fourthwall's own shape:
 * a single shop promo code, flat amount off, one use
 * in total and one per customer, biting only on an
 * order of at least the good's own price. */
export function buildPromotionPayload({ code, discountCents, priceCents }) {
  return {
    type: "SHOP_SINGLE",
    code,
    discount: {
      type: "FLAT_RATE",
      money: { value: discountCents / 100, currency: "USD" },
    },
    limits: { maximumUsesNumber: 1, oneUsePerCustomer: true },
    appliesTo: { type: "ENTIRE_ORDER" },
    requirements: {
      minimumOrderValue: { value: priceCents / 100, currency: "USD" },
    },
  };
}

/* The road's standing, by names alone: is the shop's
 * API key standing in the environment? */
export function emberRoadStanding(env) {
  return { roadLit: Boolean(env && env.FOURTHWALL_API_TOKEN) };
}

async function readKeeper(engine, store, session, sessionSecret, nowMs) {
  const payload = await readSessionChecked(store, session, sessionSecret, nowMs);
  if (!payload) return { ok: false, reason: "session" };
  const seat = typeof store.getSparkRecord === "function"
    ? await store.getSparkRecord(payload.accountId)
    : null;
  if (!seat || !seat.text) return { ok: false, reason: "no-record", accountId: payload.accountId };
  const read = emberBalanceOfRecordText(engine, seat.text);
  if (!read.ok) return { ok: false, reason: read.reason, accountId: payload.accountId };
  return {
    ok: true, accountId: payload.accountId, seat,
    balance: read.balance, passport: read.passport,
  };
}

/* POST { action: "quote", session, slug } — the purse
 * and the discount, read from the account's own record.
 * Nothing is written; nothing is minted. */
export async function emberQuoteFor(engine, store, env, { session, slug }, nowMs) {
  const good = EMBER_CATALOGUE[slug];
  if (!good) return { ok: false, reason: "unknown-good" };
  const keeper = await readKeeper(engine, store, session, env.ACCOUNTS_SESSION_SECRET || null, nowMs);
  if (!keeper.ok) return keeper;
  const quote = emberQuote(keeper.balance, good.priceCents);
  return {
    ok: true, slug, name: good.name, priceCents: good.priceCents,
    balance: keeper.balance, ...quote,
    roadLit: emberRoadStanding(env).roadLit,
  };
}

/* POST { action: "claim", session, slug, day, tag } —
 * mint the keeper's one-use code and settle the spend
 * in the account's stored record. The transport is
 * injected: createPromotion(payload) ->
 * { ok, id?, alreadyExists? } — the face builds the
 * real one over Fourthwall's Open API. */
export async function emberClaim(engine, store, env, transport, { session, slug, day, tag }, nowMs) {
  const good = EMBER_CATALOGUE[slug];
  if (!good) return { ok: false, reason: "unknown-good" };
  if (typeof tag !== "string" || !/^[a-z0-9]{4,12}$/.test(tag)) {
    return { ok: false, reason: "tag" };
  }
  const keeper = await readKeeper(engine, store, session, env.ACCOUNTS_SESSION_SECRET || null, nowMs);
  if (!keeper.ok) return keeper;

  /* The tag is the claim's identity: if this claim's
   * spend already stands in the ledger, the claim
   * settled before — answer the same code with the
   * settled event's own amounts, mint nothing, spend
   * nothing. (Checked before any balance refusal: a
   * settled claim leaves a smaller purse behind it,
   * and that smaller purse must not refuse its own
   * answer.) */
  const code = emberCodeFor(tag);
  const dayClamped = Number.isInteger(day) && day >= 0 && day <= 364 ? day : 0;
  const rec = engine.Whole.parse(keeper.seat.text, engine.Core);
  const settledRaw = (rec.embers || []).find(
    (raw) => new RegExp(`^s${dayClamped}-${tag}:\\d+$`).test(raw));
  if (settledRaw) {
    const settled = Number(settledRaw.split(":").pop()) || 0;
    return {
      ok: true, already: true, code, slug,
      embers: settled, discountCents: settled * EMBER_CENTS_PER_EMBER,
      balance: keeper.balance, raw: settledRaw,
    };
  }

  const quote = emberQuote(keeper.balance, good.priceCents);
  if (quote.embers < 1) {
    return { ok: false, reason: keeper.balance < 0 ? "debt" : "shortfall", balance: keeper.balance };
  }

  /* Compose the spend before the mint, in law: every
   * refusal lands here, before anything exists at
   * Fourthwall. */
  const spend = appendEmberSpendToRecordText(engine, keeper.seat.text, {
    day, tag, amount: quote.embers,
  });
  if (!spend.ok) return { ok: false, reason: spend.reason, balance: keeper.balance };

  /* The dark road refuses before the mint and before
   * the store: dark, nothing is spent anywhere. */
  if (!emberRoadStanding(env).roadLit) {
    return { ok: false, reason: "road-dark", balance: keeper.balance, ...quote };
  }

  let minted;
  try {
    minted = await transport.createPromotion(buildPromotionPayload({
      code, discountCents: quote.discountCents, priceCents: good.priceCents,
    }));
  } catch {
    return { ok: false, reason: "fourthwall-unreachable", balance: keeper.balance };
  }
  if (!minted || (!minted.ok && !minted.alreadyExists)) {
    return { ok: false, reason: "fourthwall-refused", balance: keeper.balance };
  }

  /* The mint stands (or already stood, on a retry whose
   * store failed): settle the spend in the account's
   * record now. If THIS store fails, the keeper still
   * holds a working code — say so plainly, and let the
   * retry with the same tag finish the book. */
  try {
    await store.putSparkRecord({
      accountId: keeper.accountId,
      passport: keeper.passport,
      text: spend.text,
      updatedAt: nowMs,
    });
  } catch {
    return {
      ok: false, reason: "settle-failed", code, slug,
      embers: quote.embers, discountCents: quote.discountCents,
      balance: keeper.balance, raw: spend.raw,
    };
  }
  return {
    ok: true, code, slug, name: good.name,
    embers: quote.embers, discountCents: quote.discountCents,
    dueCents: quote.dueCents, priceCents: good.priceCents,
    balance: spend.balance, raw: spend.raw,
  };
}
