"use strict";
/*
 * The SPATT buying road's charge half (Dec 9, 2026, the
 * purchasables build): the catalogue answer's shaping,
 * the dress-charge session, and the webhook's grant
 * resolution — pure logic beside the gate's core, in the
 * house's Stripe discipline (lib/stripe-core.mjs): price
 * ids are environment facts plugged in by Aaron's hand,
 * never guessed in code; a grant is written only from a
 * verified checkout.session.completed with payment paid;
 * and each function keeps its own webhook secret.
 *
 * THE PRICES ENV: SPATT_PIECE_PRICES is a JSON map of
 * piece id → Stripe price id, filled by Aaron once he
 * rules the prices (every figure in both waves and the
 * five app pieces is a proposal until his word). Until
 * a piece stands in that map, the charge road answers
 * "not priced yet" — by construction, nothing on the
 * live gate can charge real money before Aaron's word.
 *
 * THE WEBHOOK SECRET: STRIPE_SPATT_WEBHOOK_SECRET, this
 * road's own, per the per-function law (the stall keeps
 * STRIPE_WEBHOOK_SECRET, the shop STRIPE_SHOP_WEBHOOK_
 * SECRET, the deep door STRIPE_DEEP_WEBHOOK_SECRET).
 */

import {
  stripeConfig, verifyWebhook, NOT_CONNECTED_WORDS, PREVIEW_WORDS,
} from "./stripe-core.mjs";

export const SPATT_WEBHOOK_SECRET_ENV = "STRIPE_SPATT_WEBHOOK_SECRET";
export const PIECE_PRICES_ENV = "SPATT_PIECE_PRICES";

/* ---------- the Moon reckoner ----------
 * A small proven port of the house's Pattern reckoning,
 * standing here because the window law governs SELLING:
 * a named Moon's piece may be sold only while its Moon
 * stands. The Pattern Day is reckoned from the Pacific
 * date (the fence reads the day in the house's place,
 * America/Los_Angeles — named here because a reckoner
 * that hides its place hides its edge) off the Year
 * Gate anchor: April 17 is Pattern Day 1, thirteen
 * Moons of twenty-eight days make 364, and the 365th
 * day of the span is the Day Out of Time, which stands
 * in no Moon. Pinned against the house fixtures:
 * Jul 17 2026 = PD 92, Moon 4 Day 8; Sep 15 2026 =
 * PD 152, Moon 6 Day 12; Dec 9 2026 = PD 237,
 * Moon 9 Day 13. */
export const MOON_NAMES = [
  "Seed Flame", "Root Waters", "Breath Gate", "Stone Witness",
  "Living Word", "Fire Trial", "Crown Balance", "Deep Mirror",
  "Return Path", "Builder's Hand", "Star Remembrance",
  "River of Signs", "Completion Seal",
];

const DAY_MS = 86_400_000;

function pacificDate(instant) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Los_Angeles",
    year: "numeric", month: "numeric", day: "numeric",
  }).formatToParts(instant);
  const got = {};
  for (const p of parts) if (p.type !== "literal") got[p.type] = Number(p.value);
  return { year: got.year, month: got.month, day: got.day };
}

/* The Pattern reading of an instant: { pd, moon, moonDay,
 * outOfTime } — moon is the Moon's NAME, or null on the
 * Day Out of Time. */
export function patternReading(instant) {
  const at = instant instanceof Date ? instant : new Date(instant || Date.now());
  const { year, month, day } = pacificDate(at);
  /* the Year Gate: the span's anchor is the most recent
     April 17 (Pacific) on or before the day */
  const anchorYear = (month > 4 || (month === 4 && day >= 17)) ? year : year - 1;
  const pd = Math.round((Date.UTC(year, month - 1, day) - Date.UTC(anchorYear, 3, 17)) / DAY_MS) + 1;
  if (pd === 365) return { pd, moon: null, moonDay: null, outOfTime: true };
  const idx = Math.floor((pd - 1) / 28);
  return { pd, moon: MOON_NAMES[idx], moonDay: ((pd - 1) % 28) + 1, outOfTime: false };
}

/* Is a windowed piece's selling window open at an
 * instant? A piece carrying a named Moon sells only
 * while that Moon stands. A windowed piece carrying no
 * named Moon (Moonlight) may be bought in any Moon —
 * and on the Day Out of Time, which stands in no Moon,
 * the named pieces rest and Moonlight still stands:
 * the law names Moons, and the Day Out of Time is
 * outside the count it names.
 *
 * The second purchasables wave (Dec 9, 2026) widens
 * the window shapes, and this one reader reads them
 * all: a range of Moons (a piece carrying `moons`
 * sells while any of them stands — the Turning Year
 * Band carries all thirteen, so it sells in any Moon
 * and rests on the Day Out of Time), and the Day Out
 * of Time alone (a piece carrying `outOfTime` sells
 * only while that day stands). The same reader
 * governs standing for the seasonal family: a piece
 * stands on the page only while its window stands. */
export function windowOpen(piece, instant) {
  if (!piece || !piece.windowed) return true;
  const reading = patternReading(instant);
  if (piece.outOfTime) return reading.outOfTime === true;
  if (Array.isArray(piece.moons) && piece.moons.length) {
    return reading.moon !== null && piece.moons.includes(reading.moon);
  }
  if (!piece.moon) return true;
  return reading.moon === piece.moon;
}

/* The window's name, for the charge road's plain
 * refusal: the Moon, the Moons, or the Day. */
export function windowName(piece) {
  if (!piece) return "";
  if (piece.outOfTime) return "the Day Out of Time";
  if (Array.isArray(piece.moons) && piece.moons.length) {
    if (piece.moons.length >= 13) return "any Moon";
    return piece.moons.join(" or ");
  }
  return piece.moon || "";
}

/* The charge road's refusal clause for a windowed
 * piece outside its window, whole: named for the
 * window the piece carries. */
export function outsideWindowWords(piece) {
  const name = (piece && piece.name) || "That piece";
  if (piece && piece.outOfTime) {
    return name + " is sold only on the Day Out of Time, and that day is not standing now. What is bought on its day stays yours when the year turns.";
  }
  return name + " is sold only while " + windowName(piece) + " stands, and that Moon is not standing now. What is bought in its Moon stays yours when the Moon turns.";
}

/* The Moon a windowed piece's attach records: the Moon
 * standing at payment, named in its lineage (the window
 * law). Moonlight carries no named Moon in the
 * catalogue, so its attach records the Moon standing at
 * payment as its own; a range piece (the second wave's
 * seasonal family) likewise records the Moon standing
 * at payment, the one of its range that stood; on the
 * Day Out of Time no Moon stands, and the attach
 * records none — the Day Out of Time Dress's lineage
 * carries no Moon, because its day stands in none. */
export function attachMoonFor(piece, instant) {
  if (!piece || !piece.windowed) return "";
  if (piece.moon) return piece.moon;
  return patternReading(instant).moon || "";
}

/* ---------- the prices env ---------- */

/* SPATT_PIECE_PRICES read as a plain map of id → price
 * id. A malformed value reads as no prices at all: the
 * road fails closed to "not priced yet", never open. */
export function piecePrices(env) {
  const raw = env && typeof env[PIECE_PRICES_ENV] === "string" ? env[PIECE_PRICES_ENV] : "";
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    const out = {};
    for (const [id, v] of Object.entries(parsed)) {
      if (typeof v === "string" && v) out[String(id).trim().toLowerCase()] = v;
    }
    return out;
  } catch { return {}; }
}

export function priceIdFor(env, pieceId) {
  return piecePrices(env)[String(pieceId || "").trim().toLowerCase()] || "";
}

/* ---------- the ruled list prices, and the Ember law ----------
 *
 * RULED (Aaron, Dec 9, 2026, ~18:50 PST, on the voice
 * call, the full list for both waves read aloud):
 * "Okay. Go for that. I approve all of it." Every
 * figure below is therefore a ruled price, no longer
 * a proposal. The map stands server-side only, for
 * the Ember law below: no amount ever travels in the
 * catalogue answer (amounts are Aaron's, set in his
 * own Stripe), and the charge itself rides the Stripe
 * price id from SPATT_PIECE_PRICES, as it always has.
 * First Light stands at 0 because it is never sold —
 * the charge road refuses it as already-owned before
 * any price is read. The Printed Table Card's figure
 * is the composed card's $7; its printed copies ride
 * the print road at cost-plus, a figure Aaron has NOT
 * ruled, and no code here pretends otherwise. */
export const PIECE_LIST_CENTS = Object.freeze({
  "first-light": 0,
  "heralds-arrival": 700, "the-market-opens": 700, "the-turning": 1900,
  "settling-shelves": 200, "travelling-light": 200, "living-border": 700,
  "spark-at-leisure": 700, "moonlight": 200,
  "header-settling": 200, "goods-arriving": 200, "spark-at-work": 700,
  "the-days-breath": 700, "the-sellers-sky": 700,
  "new-at-the-table": 200, "sale-day": 200,
  "seed-flame": 200, "root-waters": 200, "breath-gate": 200,
  "stone-witness": 200, "living-word": 200, "fire-trial": 200,
  "crown-balance": 200, "deep-mirror": 200, "return-path": 200,
  "builders-hand": 200, "star-remembrance": 200, "river-of-signs": 200,
  "completion-seal": 200,
  "lit-stage": 700, "market-stall": 700,
  "night-market": 1900, "first-light-dress": 1900,
  "lantern-seat": 700, "garland-seat": 700, "the-page-tone": 700,
  "table-card": 700,
  "the-grand-arrival": 700, "the-sparks-flourish": 700,
  "the-table-breathes": 200, "the-coins-turn": 200, "the-turning-table": 200,
  /* the second purchasables wave, at its paper prices */
  "grand-arrival-page": 700, "sparks-page-flourish": 700,
  "page-breathes": 200, "gold-turn": 200, "turning-page": 200,
  "ember-colourway": 700, "riverlight-colourway": 700, "deep-field-colourway": 700,
  "carved-frame": 700, "full-tracery": 1900,
  "long-table": 700, "market-rows": 700, "story-first": 700,
  "gallery-wall": 700, "hours-booking": 700, "gift-road": 700,
  "testimonials-wall": 700, "questions-fold": 200, "letter-list": 700,
  "travelling-cloak": 700, "makers-apron": 700, "canopy-seat": 700,
  "stone-stage": 700, "crowned-seat": 1900,
  "first-fire": 200, "long-light": 200, "harvest-band": 200,
  "deep-hearth": 200, "day-out-of-time-dress": 200, "turning-year-band": 700,
});

export function listCentsFor(pieceId) {
  const v = PIECE_LIST_CENTS[String(pieceId || "").trim().toLowerCase()];
  return typeof v === "number" ? v : null;
}

/* THE EMBER LAW, as ruled (Dec 8, 2026, the Ember
 * remodel; the wave-2 paper's statement of it): Ember
 * is a discount, never a price, and never a full
 * price. Each Ember takes 10¢ off, at parity, until
 * the class floor: a $2 piece floors at $0.99 (a purse
 * of 10 Embers reaches the floor), a $7 piece at
 * $1.99 (50 Embers), a $19 piece at $4.99 (140
 * Embers) — the last Ember of a full purse takes the
 * final cent to the floor. Nothing is ever free by
 * Ember, and Ember is earned, never bought. This
 * function is the law as code, proven by the battery;
 * it computes what a keeper's purse may take off a
 * piece's ruled list price. Applying it at a live
 * checkout rides the till-lighting step (the price
 * ids are Aaron's to plug in), exactly as the charge
 * itself does — until then it stands ready and
 * proven, and no answer anywhere shows a discount
 * that has not been computed by this law. */
export const EMBER_DIGITAL_TABLE = Object.freeze({
  200: Object.freeze({ floorCents: 99, maxEmbers: 10 }),
  700: Object.freeze({ floorCents: 199, maxEmbers: 50 }),
  1900: Object.freeze({ floorCents: 499, maxEmbers: 140 }),
});

export function emberDiscount(listCents, embers) {
  const none = { discountCents: 0, dueCents: listCents, embersSpent: 0 };
  const terms = EMBER_DIGITAL_TABLE[listCents];
  if (!terms) return none;
  const purse = Math.max(0, Math.floor(Number(embers) || 0));
  if (!purse) return none;
  const spent = Math.min(purse, terms.maxEmbers);
  const discountCents = spent >= terms.maxEmbers
    ? listCents - terms.floorCents
    : spent * 10;
  return { discountCents, dueCents: listCents - discountCents, embersSpent: spent };
}

export function emberDiscountForPiece(pieceId, embers) {
  const list = listCentsFor(pieceId);
  if (list === null || list === 0) return { discountCents: 0, dueCents: list, embersSpent: 0 };
  return emberDiscount(list, embers);
}

/* ---------- the checkout session ---------- */

/**
 * Opens a Stripe Checkout session for one piece — a
 * one-time payment, through the injected transport, on
 * the house discipline: preview copies never charge;
 * Stripe dark refuses plainly; card and Cash App Pay on
 * one checkout (the rails law). The session carries the
 * shop and the piece in its own metadata — the grant's
 * facts are resolved from Stripe's verified event,
 * never from a return address.
 */
export async function createPieceCheckoutSession({
  env, transport, slug, piece, successUrl, cancelUrl,
}) {
  const config = stripeConfig(env, SPATT_WEBHOOK_SECRET_ENV);
  if (config.preview) {
    return { ok: false, reason: "preview-context", words: PREVIEW_WORDS };
  }
  if (!config.connected) {
    return { ok: false, reason: "stripe-not-connected", words: NOT_CONNECTED_WORDS };
  }
  const price = priceIdFor(env, piece && piece.id);
  if (!price) {
    return { ok: false, reason: "stripe-price-not-set",
      words: "That piece is not priced yet. Its price is Aaron's call, set in his own Stripe; until it stands there, the piece cannot be bought." };
  }
  if (!config.webhook) {
    return { ok: false, reason: "stripe-webhook-not-set",
      words: "Stripe is connected, but this road's own webhook secret is not set, so a paid piece's attach could not arrive verified. The till stays dark until it is." };
  }
  if (!slug || !piece || !piece.id) return { ok: false, reason: "shape" };
  const form = new URLSearchParams();
  form.set("mode", "payment");
  form.set("allowed_payment_method_types[0]", "card");
  form.set("allowed_payment_method_types[1]", "cashapp");
  form.set("managed_payments[enabled]", "false");
  form.set("line_items[0][price]", price);
  form.set("line_items[0][quantity]", "1");
  form.set("success_url", successUrl);
  form.set("cancel_url", cancelUrl);
  form.set("metadata[spatt_shop]", slug);
  form.set("metadata[spatt_piece]", piece.id);
  const res = await transport("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: {
      authorization: `Bearer ${env.STRIPE_SECRET_KEY}`,
      "content-type": "application/x-www-form-urlencoded",
    },
    body: form.toString(),
  });
  if (!res || res.status !== 200 || !res.json || !res.json.url) {
    return { ok: false, reason: "stripe-session-failed",
      words: "Stripe did not open a checkout. Nothing was charged." };
  }
  return { ok: true, url: res.json.url, sessionId: res.json.id };
}

/* ---------- the webhook's grant resolution ---------- */

/* This road's signature check, under its own secret —
 * the shared verifier, named for this function. */
export function verifySpattWebhook({ env, rawBody, signatureHeader, nowSeconds }) {
  return verifyWebhook({
    env, rawBody, signatureHeader, nowSeconds,
    secretName: SPATT_WEBHOOK_SECRET_ENV,
  });
}

/**
 * A verified event resolves to a piece attach, or to
 * nothing: only a checkout.session.completed with
 * payment standing paid, carrying a shop and a piece
 * in its metadata, grants anything. Any other event,
 * or an unpaid session, grants nothing, ever.
 */
export function grantFromPieceCheckout(event) {
  if (!event || event.type !== "checkout.session.completed") {
    return { ok: false, reason: "event-not-a-completed-checkout" };
  }
  const session = event.data && event.data.object;
  if (!session || session.payment_status !== "paid") {
    return { ok: false, reason: "checkout-not-paid" };
  }
  const md = session.metadata || {};
  const slug = String(md.spatt_shop || "").trim().toLowerCase();
  const piece = String(md.spatt_piece || "").trim().toLowerCase();
  if (!slug || !piece) return { ok: false, reason: "grant-shape-incomplete" };
  return { ok: true, slug, piece };
}
