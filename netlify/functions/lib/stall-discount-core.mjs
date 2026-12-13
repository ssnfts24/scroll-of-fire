/*
 * The Stall's Ember discount (Dec 8, 2026) — Aaron's
 * phone ruling the same day, the Ember remodel:
 * Ember is a discount, like coupons — never a full
 * purchase price. On digital goods it bites deep, to
 * a floor price; the Stall is where it settles.
 *
 * Built in the discount core's image (ember-discount-
 * core.mjs, the Fourthwall code road): the same
 * parity (each Ember takes 10 cents off, imported
 * from there so the two roads can never drift), the
 * same settle order, the same refusal discipline.
 * What is new is the digital table and the basket
 * composition:
 *
 *  - THE FLOOR. A digital good's floor is the largest
 *    price ending in .99 that stands at or under 30%
 *    of its list price, and never under $0.99. Aaron's
 *    anchor falls out of the rule: a $7 Keeper good
 *    floors at $1.99. The Ember cost of reaching the
 *    floor is the discount at parity in whole Embers;
 *    every floor discount ends in one odd cent ($5.01,
 *    $1.01), and the house gives that cent rather than
 *    mint a fraction — so Embers to the floor is the
 *    discount rounded DOWN to whole Embers.
 *  - THE QUOTE. Against a purse, a good takes Embers
 *    at parity until the floor: a purse that reaches
 *    the floor pays the floor price; a smaller purse
 *    takes 10 cents off per Ember and stops there.
 *  - THE COMPOSITION. A basket's discount is planned
 *    against the purse in basket order — each good
 *    quoted against what the purse still holds — and
 *    settled as ONE spend event per discounted good in
 *    the account's stored Whole Record, through the
 *    record core's own append (the ledger's one door:
 *    a damaged seal refused whole, debt and shortfall
 *    refused by name, an already-standing event never
 *    spent twice). Per-good tags derive from the
 *    claim's tag and the good's place in the basket:
 *    one tag, one basket — the claim's identity, as a
 *    code claim's tag is its identity there.
 *  - THE SETTLE ORDER. The spend is composed, then
 *    STORED, then the Stripe session is opened
 *    carrying the reduced amounts (stall-core). A
 *    store failure refuses the discounted checkout
 *    whole: no session opens on an unsettled spend.
 *    A session failure after the store leaves the
 *    claim settled and standing; the retry with the
 *    same tag and the same basket finds every event
 *    already standing and opens the session without
 *    spending again — as a minted code's spend settles
 *    when the code is made, a discount's spend settles
 *    when the discounted session is composed. The
 *    page's cancelled-return words say so plainly.
 *
 * The resolver's teaching lives in stall-core: a paid
 * order's Ember lines are re-derived from the
 * catalogue and this table alone (validateDiscountLine
 * below), never trusted from the session's metadata —
 * a forged deeper discount is refused by name.
 */

import { EMBER_CENTS_PER_EMBER } from "./ember-discount-core.mjs";
import {
  appendEmberSpendToRecordText, emberBalanceOfRecordText,
} from "./spark-record-core.mjs";

export { EMBER_CENTS_PER_EMBER };

const cents = (price) => Math.round((Number(price) || 0) * 100);

/** A digital good's floor price, in cents: the
 *  largest .99-ending price at or under 30% of list,
 *  never under $0.99, and never above the price
 *  itself (a good priced at or under $0.99 stands at
 *  its price — Ember takes nothing off it). Pure. */
export function digitalFloorCents(priceCents) {
  const price = Math.floor(Number(priceCents) || 0);
  if (price <= 99) return price;
  const cap = Math.floor(price * 0.30);
  if (cap < 99) return 99;
  return Math.floor((cap - 99) / 100) * 100 + 99;
}

/** Whole Embers that take a good from its price to
 *  its floor: the discount at parity, the odd cent
 *  given, never charged. Pure. */
export function embersToFloor(priceCents) {
  const price = Math.floor(Number(priceCents) || 0);
  const due = digitalFloorCents(price);
  if (due >= price) return 0;
  return Math.floor((price - due) / EMBER_CENTS_PER_EMBER);
}

/** The discount a purse carries against one digital
 *  price: at parity until the floor, in whole Embers.
 *  Pure; the one arithmetic the Stall's cards quote
 *  and the composition settles. */
export function stallEmberQuote(balance, priceCents) {
  const bal = Math.floor(Number(balance) || 0);
  const price = Math.floor(Number(priceCents) || 0);
  if (bal <= 0 || price <= 0) {
    return { embers: 0, discountCents: 0, dueCents: price };
  }
  const toFloor = embersToFloor(price);
  if (toFloor < 1) return { embers: 0, discountCents: 0, dueCents: price };
  if (bal >= toFloor) {
    return {
      embers: toFloor,
      discountCents: price - digitalFloorCents(price),
      dueCents: digitalFloorCents(price),
    };
  }
  const discountCents = bal * EMBER_CENTS_PER_EMBER;
  return { embers: bal, discountCents, dueCents: price - discountCents };
}

/** The basket's discount plan against a purse, in
 *  basket order: each good quoted against what the
 *  purse still holds after the goods before it.
 *  `rows` are catalogue rows ({ id, price }). Pure —
 *  the plan the composition settles and the session
 *  carries. Goods the purse cannot touch stand out
 *  of the plan and charge their full price. */
export function planStallDiscount(balance, rows) {
  let remaining = Math.floor(Number(balance) || 0);
  const plan = [];
  for (const row of Array.isArray(rows) ? rows : []) {
    if (!row || typeof row.id !== "string") continue;
    const priceCents = cents(row.price);
    const quote = stallEmberQuote(remaining, priceCents);
    if (quote.embers < 1) continue;
    plan.push({
      id: row.id, priceCents,
      embers: quote.embers,
      discountCents: quote.discountCents,
      dueCents: quote.dueCents,
    });
    remaining -= quote.embers;
  }
  return plan;
}

/** The resolver's check, from the catalogue and the
 *  table alone: is this Ember line ({ embers, dueCents })
 *  one the table itself would quote against SOME
 *  purse for a good at this price? A line is honest
 *  when the due stands at or above the floor and
 *  below the price, and either it is the floor line
 *  (embers exactly the Embers to the floor, due
 *  exactly the floor) or a partial line (fewer Embers,
 *  due exactly price minus Embers at parity). Pure. */
export function validateDiscountLine(priceCents, line) {
  const price = Math.floor(Number(priceCents) || 0);
  if (!line || price <= 0) return false;
  const embers = Math.floor(Number(line.embers) || 0);
  const due = Math.floor(Number(line.dueCents) || 0);
  if (embers < 1 || due < digitalFloorCents(price) || due >= price) {
    return false;
  }
  const toFloor = embersToFloor(price);
  if (embers === toFloor) return due === digitalFloorCents(price);
  if (embers < toFloor) return due === price - embers * EMBER_CENTS_PER_EMBER;
  return false;
}

/**
 * Composes a basket's Ember spend against the
 * account's stored record text: reads the balance the
 * record's own way, plans the discount, and appends
 * one spend event per discounted good, each through
 * the record core's append, so every refusal the
 * ledger knows (damaged, debt, shortfall, shape)
 * lands here by name before anything is stored.
 *
 * Answers { ok, already, balance, text, passport,
 * plan, totalEmbers } — `already` true when every
 * event already stood (a retry of a settled claim);
 * the caller stores `text` and only then opens the
 * session. A refusal answers { ok:false, reason,
 * balance? } and composes nothing.
 *
 * `tag` is the claim's identity (/^[a-z0-9]{4,12}$/,
 * the ledger's own shape); per-good tags are the tag
 * plus the good's place in the basket, kept inside
 * the ledger's 12-char tag shape.
 */
export function composeStallDiscount(engine, recordText, { rows, day, tag } = {}) {
  if (typeof tag !== "string" || !/^[a-z0-9]{4,12}$/.test(tag)) {
    return { ok: false, reason: "tag" };
  }
  const read = emberBalanceOfRecordText(engine, recordText);
  if (!read.ok) return { ok: false, reason: read.reason };
  const list = Array.isArray(rows) ? rows : [];
  /* The tag is the claim's identity (the code road's
   * discipline, checked before any balance refusal —
   * a settled claim leaves a smaller purse behind it,
   * and that smaller purse must not refuse its own
   * answer): if this claim's spend events already
   * stand in the ledger, the claim settled before.
   * The composition stores atomically (one put, in
   * the caller), so the standing events ARE the
   * settled plan: rebuild it from the events
   * themselves, each re-validated against its row,
   * and answer it without spending again. A standing
   * event the table would never quote refuses the
   * claim by name — the book and the table disagree,
   * and nothing papers over that. */
  let rec = null;
  try { rec = engine.Whole.parse(recordText, engine.Core); } catch { rec = null; }
  const events = rec && Array.isArray(rec.embers) ? rec.embers : [];
  const settledPlan = [];
  for (let place = 0; place < list.length; place++) {
    const row = list[place];
    if (!row || typeof row.id !== "string") continue;
    const lineTag = (tag + String(place)).slice(0, 12);
    const raw = events.find((e) =>
      typeof e === "string"
      && new RegExp(`^s\\d{1,3}-${lineTag}:\\d+$`).test(e));
    if (!raw) continue;
    const embers = Number(raw.split(":").pop()) || 0;
    const priceCents = cents(row.price);
    const toFloor = embersToFloor(priceCents);
    const dueCents = embers === toFloor
      ? digitalFloorCents(priceCents)
      : priceCents - embers * EMBER_CENTS_PER_EMBER;
    if (!validateDiscountLine(priceCents, { embers, dueCents })) {
      return { ok: false, reason: "claim-mismatch", balance: read.balance };
    }
    settledPlan.push({
      id: row.id, priceCents, embers,
      discountCents: priceCents - dueCents, dueCents,
    });
  }
  if (settledPlan.length) {
    return {
      ok: true, already: true, balance: read.balance, text: recordText,
      passport: read.passport, plan: settledPlan,
      totalEmbers: settledPlan.reduce((sum, line) => sum + line.embers, 0),
    };
  }
  if (read.balance < 0) return { ok: false, reason: "debt", balance: read.balance };
  const plan = planStallDiscount(read.balance, rows);
  if (!plan.length) return { ok: false, reason: "no-discount", balance: read.balance };
  let text = recordText;
  let balance = read.balance;
  let allAlready = true;
  for (const line of plan) {
    const place = list.findIndex((row) => row && row.id === line.id);
    const lineTag = (tag + String(place < 0 ? 0 : place)).slice(0, 12);
    const spent = appendEmberSpendToRecordText(engine, text, {
      day, tag: lineTag, amount: line.embers,
    });
    if (!spent.ok) return { ok: false, reason: spent.reason, balance: spent.balance };
    if (!spent.already) allAlready = false;
    text = spent.text;
    balance = spent.balance;
  }
  return {
    ok: true, already: allAlready, balance, text,
    passport: read.passport, plan,
    totalEmbers: plan.reduce((sum, line) => sum + line.embers, 0),
  };
}
