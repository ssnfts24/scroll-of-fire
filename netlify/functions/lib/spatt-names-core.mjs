"use strict";
/*
 * The name-selling road's core (Dec 9, 2026 — the
 * own-name road, stage two): pure logic for selling a
 * SPATT seller their own domain name through the house,
 * so the function, the site tests, and the app's local
 * proof server all run the same road. Namesake's paper
 * (spatt-own-name-domain-road-2026-12-09.md) is the
 * design; Signpost's stage one brought the seller's own
 * brought name; this road sells the name itself.
 *
 * THE ORDER OF THE ROAD, pinned by test: payment is
 * confirmed FIRST (a verified Stripe webhook under this
 * function's OWN secret — one secret per function, the
 * standing law), and only then is a name registered.
 * Nothing registers on a checkout's return address, a
 * client claim, or an unverified event. A paid amount
 * that does not match the order's quoted figure
 * registers nothing.
 *
 * THE SELLER IS THE REGISTRANT, always. The order
 * carries the seller's own facts, given at buying for
 * this purpose; the reseller client registers the name
 * under a contact made from those facts (see
 * spatt-reseller.mjs). A name the seller cannot leave
 * with is a trap this house does not build: the
 * transfer-out walk (unlock, the registrar emails the
 * code to the seller's own contact address) stands from
 * the first day. The code itself never passes through
 * this keeping — the house never reads, stores, or logs
 * it.
 *
 * NO AUTO-CHARGE, EVER. A name is paid by the year
 * because the registry charges by the year; renewal is
 * the keeper's yes, every year. The renewal watch
 * (run daily by spatt-names-watch.mjs) writes the
 * telling a month ahead — renew, move, or let it lapse,
 * three honest choices — and the status road carries it
 * to the Spark, which speaks it in the app.
 *
 * FAIL CLOSED, BY DESIGN. Every road names its
 * unconfigured state and answers it plainly (the S0
 * pattern): no reseller key, no till, no Cloudflare
 * token — a designed answer, never an error storm, and
 * never a half-road: a purchase whose registration
 * cannot follow is refused before any money moves.
 *
 * THE KEEPING, in the same "spatt-hosted" store the
 * gate keeps:
 *   name-order:<id>   an order: { id, slug, name, kind,
 *                     quoteCents, wholesaleCents,
 *                     premium, registrant, state,
 *                     stripeSession, createdAt, paidAt,
 *                     registeredAt }
 *   name-orders:<slug>  the shop's order ids, in order
 *   name-telling:<slug> the standing renewal telling
 *   hostnames          stage one's map, name -> slug;
 *                     this road writes the www and bare
 *                     forms of a house name at attach
 *   shop:<slug>         the record stage one keeps;
 *                     this road extends rec.ownName with
 *                     the house-sold facts only, in the
 *                     same field, never a second record
 *   log                 the governor's log — every step
 *                     of this road is written there, in
 *                     the gate's own shape
 *
 * PRICES ARE THE PAPER'S PROPOSALS, named here once:
 * a standard name is $19 a year; a premium name (the
 * registry prices it above the standard band) is quoted
 * at its true price — the wholesale figure rounded up
 * to the whole dollar, plus the same keeping the
 * standard price carries over the standard wholesale
 * the paper read ($11.05 -> $19). The quote is computed
 * at checking, stored on the order, spoken to the
 * seller before any buying, and the paid amount is
 * verified against it before anything registers.
 * Aaron sets the prices; until his word, these stand
 * as the proposals the paper carried.
 */

import { hashKey, cleanSlug, logLine, PROHIBITED } from "./spatt-host-core.mjs";
import {
  resellerConfig, createResellerClient, splitName,
  RESELLER_UNCONFIGURED_WORDS,
} from "./spatt-reseller.mjs";
import {
  cloudflareConfig, createCloudflareClient,
  CLOUDFLARE_UNCONFIGURED_WORDS,
} from "./spatt-cloudflare.mjs";
import { STRIPE_ENV, PREVIEW_WORDS, deployContext } from "./stripe-core.mjs";

export { resellerConfig, cloudflareConfig };

export const NAMES_WEBHOOK_SECRET_ENV = "STRIPE_SPATT_NAMES_WEBHOOK_SECRET";
export const NAME_PRICE_CENTS = 1900;
export const STANDARD_WHOLESALE_CENTS = 1105;
export const STANDARD_BAND_MAX_CENTS = 1500;
export const RENEWAL_TELLING_DAYS = 35;
export const HOUSE_HOSTS = ["codexofreality.org"];

const LOG_CAP = 500;
const ORDER_CAP = 50;

/* ---------- words ---------- */

export function fmtCents(cents) {
  const c = Math.max(0, Math.round(Number(cents) || 0));
  return "$" + Math.floor(c / 100) + "." + String(c % 100).padStart(2, "0");
}

export function buyWords(name, quoteCents, premium) {
  const base =
    "Your name is the one thing here that is paid by the year, because the registry " +
    "that keeps all names charges by the year. It is " + fmtCents(quoteCents) + " for the first year. " +
    "Next year, a month before it runs out, I will tell you, and it renews at the price " +
    "I name then if you say yes. If you ever want to take your name somewhere else, I will " +
    "walk you through moving it. It is your name.";
  if (!premium) return base;
  return "This name is one the registry prices above the standard figure: its year costs " +
    fmtCents(quoteCents) + ", and that is its true price, named before any buying — standard " +
    "names cost " + fmtCents(NAME_PRICE_CENTS) + ", and nothing about this one is folded in " +
    "silently. " + base;
}

/* ---------- the road's standing ---------- */

function present(env, name) {
  return typeof env[name] === "string" && env[name].length > 0;
}

/* The till for THIS function: Stripe's secret key and
 * this door's own webhook secret. The tier prices of
 * the other doors are not this road's pieces and are
 * never read here. Off production the till is dark
 * (the context law: a copy of the site never charges). */
export function namesTillConfig(env = process.env) {
  const preview = deployContext(env) !== "production";
  const connected = present(env, STRIPE_ENV.secretKey);
  const webhook = present(env, NAMES_WEBHOOK_SECRET_ENV);
  const charging = !preview && connected && webhook;
  const missing = charging ? null
    : preview ? "preview-context"
    : !connected ? "stripe-key"
    : "names-webhook-secret";
  return { charging, missing, preview };
}

export function namesStanding(env = process.env) {
  const reseller = resellerConfig(env);
  const cloudflare = cloudflareConfig(env);
  const till = namesTillConfig(env);
  const missing = !till.charging ? till.missing
    : !reseller.configured ? reseller.missing
    : null;
  return { reseller, cloudflare, till, missing };
}

/* ---------- quoting ---------- */

/* A checked name's house quote. Standard names stand
 * at the proposed $19 whatever the wholesale does
 * inside its band; a premium name is priced honestly:
 * its true wholesale, rounded up to the whole dollar,
 * plus the standard keeping. An unknown wholesale
 * (a provider answer without a price) quotes the
 * standard figure and says it is standing on the
 * standard word — the paid-amount check at the webhook
 * still binds the order to this exact figure. */
export function quoteForCheck(result) {
  if (!result || !result.available) return null;
  const wholesale = result.priceCents == null ? null : result.priceCents;
  const premium = !!result.premium || (wholesale != null && wholesale > STANDARD_BAND_MAX_CENTS);
  if (!premium) {
    return { quoteCents: NAME_PRICE_CENTS, premium: false, wholesaleCents: wholesale, estimated: wholesale == null };
  }
  if (wholesale == null) {
    return { quoteCents: NAME_PRICE_CENTS, premium: true, wholesaleCents: null, estimated: true };
  }
  const keeping = NAME_PRICE_CENTS - STANDARD_WHOLESALE_CENTS;
  return { quoteCents: Math.ceil(wholesale / 100) * 100 + keeping, premium: true, wholesaleCents: wholesale, estimated: false };
}

export function quoteForRenewal(renewCents) {
  if (renewCents == null) {
    return { quoteCents: NAME_PRICE_CENTS, premium: false, wholesaleCents: null, estimated: true };
  }
  const premium = renewCents > STANDARD_BAND_MAX_CENTS;
  if (!premium) return { quoteCents: NAME_PRICE_CENTS, premium: false, wholesaleCents: renewCents, estimated: false };
  const keeping = NAME_PRICE_CENTS - STANDARD_WHOLESALE_CENTS;
  return { quoteCents: Math.ceil(renewCents / 100) * 100 + keeping, premium: true, wholesaleCents: renewCents, estimated: false };
}

/* ---------- near names ---------- */

const NEAR_TLDS = ["com", "shop", "store", "net", "co", "org"];

/* Trade words a shop's name commonly ends or begins
 * with — the split points for the hyphen reshapes. */
const TRADE_WORDS = [
  "woodworks", "ceramics", "antiques", "pottery", "bakery", "florist",
  "flowers", "candles", "jewelry", "kitchen", "garden", "nursery",
  "leather", "quilts", "fabric", "design", "studio", "salon", "market",
  "coffee", "pizza", "bread", "honey", "crafts", "books", "music",
  "photo", "glass", "stone", "ranch", "farm", "cafe", "shop", "store",
  "toys", "gems", "bakes", "goods", "wares", "tea", "art",
];

/* The hyphen reshapes of a name: the hyphens lifted
 * out, and a hyphen set at a trade word's edge —
 * mariasbakery → marias-bakery, the commonest near
 * name a taken want has. Longest word first, one
 * split each way, so the set stays small and sane. */
function hyphenReshapes(sld, tld) {
  const out = [];
  if (sld.includes("-")) out.push(sld.replace(/-/g, "") + "." + tld);
  const byLength = [...TRADE_WORDS].sort((a, b) => b.length - a.length);
  for (const w of byLength) {
    if (sld.length - w.length >= 3 && sld.endsWith(w) && !sld.endsWith("-" + w)) {
      out.push(sld.slice(0, -w.length) + "-" + w + "." + tld);
      break;
    }
  }
  for (const w of byLength) {
    if (sld.length - w.length >= 3 && sld.startsWith(w) && !sld.startsWith(w + "-")) {
      out.push(w + "-" + sld.slice(w.length) + "." + tld);
      break;
    }
  }
  return out;
}

/* Near names for a taken want, in the paper's spirit:
 * the same name on the neighbouring endings, the
 * hyphen reshapes, the shop word joined either way,
 * and the shop's own slug on the want's ending.
 * Deterministic; the caller checks them all and
 * offers only the free ones. */
export function nearNames(want, slug) {
  const parts = splitName(want);
  if (!parts) return [];
  const out = [];
  const push = (n) => { if (n && n !== parts.name && !out.includes(n)) out.push(n); };
  for (const t of NEAR_TLDS) push(parts.sld + "." + t);
  for (const n of hyphenReshapes(parts.sld, parts.tld)) push(n);
  push(parts.sld + "shop." + parts.tld);
  push(parts.sld + "-shop." + parts.tld);
  push("shop-" + parts.sld + "." + parts.tld);
  push(parts.sld + "co." + parts.tld);
  if (slug) { push(slug + "." + parts.tld); push(slug + ".com"); }
  return out.slice(0, 12);
}

/* ---------- the domain screen ---------- */

function termHit(text, term) {
  const t = String(text || "").toLowerCase();
  if (!t) return false;
  if (term.includes(" ")) return t.includes(term);
  return new RegExp("(^|[^a-z0-9])" + term + "([^a-z0-9]|$)").test(t);
}

/* A name the house will not sell: the house's own, a
 * screened word, a shape that does not read as a name.
 * (Another shop's name is refused by the caller, which
 * can read the keeping.) */
export function screenDomainName(name) {
  const parts = splitName(name);
  if (!parts) {
    return { ok: false, code: "shape", words: "\"" + String(name || "") + "\" does not read as a domain name yet — a name like mariasbakery.com: small letters, numbers, and hyphens, with its ending. Shape it so, and ask again." };
  }
  if (HOUSE_HOSTS.some((h) => parts.name === h || parts.name.endsWith("." + h))) {
    return { ok: false, code: "house", words: "That name is the house's own, and the house's names are the house's to give, not a seller's to buy. Choose a name that is your shop's own." };
  }
  const flat = parts.name.replace(/[.-]/g, " ");
  for (const cat of PROHIBITED) {
    for (const term of cat.terms) {
      if (termHit(flat, term)) {
        return { ok: false, code: "prohibited", rule: cat.rule, words: "That name cannot stand under the Codex roof: " + cat.line + " (" + cat.rule + " of the House Rules). Choose a name that is your shop's own." };
      }
    }
  }
  return { ok: true, name: parts.name, sld: parts.sld, tld: parts.tld };
}

/* ---------- the handler ---------- */

/*
 * ctx: { at, env, stripeTransport, resellerTransport,
 * cloudflareTransport, base } — the transports are the
 * function's fetch, shaped per road (stripe and
 * cloudflare: { status, json }; reseller: the same);
 * tests hand doubles. `base` is the site's public base
 * for the checkout's return addresses.
 * Returns { status, json }.
 */
export async function handleNames(store, action, body, ctx) {
  const at = (ctx && ctx.at) || new Date().toISOString();
  const env = (ctx && ctx.env) || {};
  const b = body || {};
  const slug = cleanSlug(b.slug || "");
  const keyHash = b.key ? hashKey(b.key) : null;

  async function readLog() { return (await store.getJSON("log")) || []; }
  async function writeLog(entry) {
    const log = await readLog();
    log.push(entry);
    await store.setJSON("log", log.slice(-LOG_CAP));
  }
  async function readShop() { return slug ? await store.getJSON("shop:" + slug) : null; }
  async function keyedShop() {
    if (!keyHash) return { error: { status: 401, json: { ok: false, code: "no-key", words: "This road needs the shop's publish key. It was born with your shop and stands in your shop record in the app." } } };
    if (!slug) return { error: { status: 400, json: { ok: false, code: "shape", words: "Name the shop." } } };
    const rec = await readShop();
    if (!rec) return { error: { status: 200, json: { ok: false, code: "unclaimed", words: "No shop stands under that name yet. Claim the name first, in My online shop, and the gate will walk with you from there." } } };
    if (rec.keyHash !== keyHash) return { error: { status: 403, json: { ok: false, code: "not-yours", words: "That publish key does not belong to the shop at this name. Nothing was changed." } } };
    return { rec };
  }
  function reseller() { return createResellerClient(env, ctx && ctx.resellerTransport); }
  function cloudflare() { return createCloudflareClient(env, ctx && ctx.cloudflareTransport); }

  async function saveOrder(order) {
    await store.setJSON("name-order:" + order.id, order);
    const ids = (await store.getJSON("name-orders:" + order.slug)) || [];
    if (!ids.includes(order.id)) { ids.push(order.id); await store.setJSON("name-orders:" + order.slug, ids.slice(-ORDER_CAP)); }
  }
  async function readOrder(id) { return id ? await store.getJSON("name-order:" + id) : null; }

  /* The standing of the whole road, named piece by
     piece, no values — any hand may ask. */
  if (action === "standing") {
    const s = namesStanding(env);
    return { status: 200, json: {
      ok: true, door: "spatt-names",
      reseller: { configured: s.reseller.configured, provider: s.reseller.provider, missing: s.reseller.missing },
      cloudflare: { configured: s.cloudflare.configured, missing: s.cloudflare.missing },
      till: { charging: s.till.charging, missing: s.till.missing },
      selling: !s.missing, missing: s.missing,
    } };
  }

  /* ----- choosing: availability and near names ----- */
  if (action === "check") {
    const gate = await keyedShop(); if (gate.error) return gate.error;
    const r = reseller();
    if (!r.configured) return { status: 503, json: { ok: false, code: "unconfigured", missing: r.missing, words: RESELLER_UNCONFIGURED_WORDS } };
    const screen = screenDomainName(b.want || b.name || "");
    if (!screen.ok) return { status: 200, json: { ok: false, code: screen.code, rule: screen.rule || null, words: screen.words } };
    const want = screen.name;
    const hostnames = (await store.getJSON("hostnames")) || {};
    if (hostnames[want] || hostnames["www." + want]) {
      return { status: 200, json: { ok: false, code: "taken", words: "That name already stands over another shop's page here. Choose a name that is your shop's own." } };
    }
    const candidates = [want, ...nearNames(want, slug)];
    const checked = await r.client.check(candidates);
    if (!checked.ok) return { status: 502, json: { ok: false, code: "provider", reason: checked.reason, words: "The registrar did not answer just now. Nothing was checked and nothing was charged; ask again in a little while." } };
    const byName = new Map(checked.results.map((x) => [x.name, x]));
    const mine = byName.get(want);
    const offers = [];
    for (const n of candidates.slice(1)) {
      const x = byName.get(n);
      if (x && x.available) {
        const q = quoteForCheck(x);
        offers.push({ name: n, premium: q.premium, quoteCents: q.quoteCents, words: n + " is free — " + fmtCents(q.quoteCents) + " for the first year." });
      }
    }
    if (mine && mine.available) {
      const q = quoteForCheck(mine);
      return { status: 200, json: { ok: true, code: "free", name: want, premium: q.premium, quoteCents: q.quoteCents, offers, words: want + " is free. " + buyWords(want, q.quoteCents, q.premium) } };
    }
    return { status: 200, json: { ok: true, code: "taken", name: want, offers, words: want + " is taken." + (offers.length ? " Near names stand free: " + offers.map((o) => o.name).join(", ") + ". Or say another name, and I will look." : " Say another name, and I will look.") } };
  }

  /* ----- buying: an order, then the till ----- */
  if (action === "buy") {
    const gate = await keyedShop(); if (gate.error) return gate.error;
    const rec = gate.rec;
    const s = namesStanding(env);
    if (s.till.preview) return { status: 200, json: { ok: false, code: "preview", words: PREVIEW_WORDS } };
    if (!s.till.charging) return { status: 503, json: { ok: false, code: "unconfigured", missing: s.till.missing, words: "The till for names is not switched on yet, so no name can be bought just now. Your page keeps its house address." } };
    const r = reseller();
    if (!r.configured) return { status: 503, json: { ok: false, code: "unconfigured", missing: r.missing, words: RESELLER_UNCONFIGURED_WORDS } };
    const screen = screenDomainName(b.name || b.want || "");
    if (!screen.ok) return { status: 200, json: { ok: false, code: screen.code, rule: screen.rule || null, words: screen.words } };
    const name = screen.name;
    if (rec.ownName && rec.ownName.name === name && rec.ownName.road === "house") {
      return { status: 200, json: { ok: false, code: "already-yours", words: name + " already stands as your shop's own name. Its standing is on the status road." } };
    }
    const reg = b.registrant || {};
    const registrant = {
      firstName: String(reg.firstName || "").slice(0, 60), lastName: String(reg.lastName || "").slice(0, 60),
      email: String(reg.email || "").slice(0, 120), address: String(reg.address || "").slice(0, 120),
      city: String(reg.city || "").slice(0, 60), state: String(reg.state || "").slice(0, 60),
      postalCode: String(reg.postalCode || "").slice(0, 20), country: String(reg.country || "").slice(0, 2).toUpperCase(),
      phone: String(reg.phone || "").slice(0, 30),
    };
    if (!registrant.firstName || !registrant.lastName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(registrant.email) || !registrant.country) {
      return { status: 200, json: { ok: false, code: "registrant", words: "A name is registered to a person: the registrar needs your name as it stands on you, an email that reaches you, and your country, before a name can be bought. What is missing, I will ask for in the walk." } };
    }
    const checked = await r.client.check([name]);
    if (!checked.ok) return { status: 502, json: { ok: false, code: "provider", reason: checked.reason, words: "The registrar did not answer just now. Nothing was charged; ask again in a little while." } };
    const mine = checked.results[0];
    if (!mine || !mine.available) {
      return { status: 200, json: { ok: false, code: "taken", words: name + " is taken — it may have gone since the last look. Nothing was charged. Say another name, and I will look." } };
    }
    const q = quoteForCheck(mine);
    /* a fresh press supersedes an unpaid order for the
       same name; a paid order is never superseded */
    const ids = (await store.getJSON("name-orders:" + slug)) || [];
    for (const id of ids) {
      const old = await readOrder(id);
      if (old && old.name === name && old.kind === "register" && old.state === "awaiting-payment") {
        old.state = "superseded"; await store.setJSON("name-order:" + old.id, old);
      }
    }
    const order = {
      id: "nm_" + hashKey(slug + ":" + name + ":" + at + ":" + Math.random()).slice(0, 20),
      slug, name, kind: "register",
      quoteCents: q.quoteCents, wholesaleCents: q.wholesaleCents, premium: q.premium,
      registrant, state: "awaiting-payment",
      stripeSession: null, createdAt: at, paidAt: null, registeredAt: null,
    };
    await saveOrder(order);
    const session = await createNameCheckout(ctx, {
      order, kind: "spatt-name",
      productName: "Your own name — " + name + " (first year)",
      successUrl: (ctx.base || "") + "/spatt/" + slug + "?name=bought",
      cancelUrl: (ctx.base || "") + "/spatt/" + slug + "?name=cancelled",
    });
    if (!session.ok) {
      order.state = "checkout-failed"; await store.setJSON("name-order:" + order.id, order);
      await writeLog(logLine(at, "name-checkout-failed", slug, name + ": " + session.reason));
      return { status: 200, json: { ok: false, code: "till", reason: session.reason, words: session.words || "Stripe did not open a checkout. Nothing was charged." } };
    }
    order.stripeSession = session.sessionId;
    await store.setJSON("name-order:" + order.id, order);
    await writeLog(logLine(at, "name-ordered", slug, name + " ordered at " + fmtCents(order.quoteCents) + (order.premium ? " (premium, true price named)" : "") + "; awaiting payment"));
    return { status: 200, json: { ok: true, code: "checkout", url: session.url, name, quoteCents: order.quoteCents, premium: order.premium, words: buyWords(name, order.quoteCents, order.premium) } };
  }

  /* ----- renewal: the keeper's yes, by checkout ----- */
  if (action === "renew") {
    const gate = await keyedShop(); if (gate.error) return gate.error;
    const rec = gate.rec;
    const own = rec.ownName;
    if (!own || own.road !== "house" || !own.name) {
      return { status: 200, json: { ok: false, code: "no-name", words: "No name bought through the house stands over this shop, so there is nothing here to renew. A name you brought renews at your own registrar." } };
    }
    const s = namesStanding(env);
    if (s.till.preview) return { status: 200, json: { ok: false, code: "preview", words: PREVIEW_WORDS } };
    if (!s.till.charging) return { status: 503, json: { ok: false, code: "unconfigured", missing: s.till.missing, words: "The till for names is not switched on yet, so the renewal cannot be paid just now. Your name stands until its day; nothing is charged without your yes." } };
    const r = reseller();
    if (!r.configured) return { status: 503, json: { ok: false, code: "unconfigured", missing: r.missing, words: RESELLER_UNCONFIGURED_WORDS } };
    const quote = await r.client.renewQuoteCents(own.name);
    const q = quoteForRenewal(quote.ok ? quote.priceCents : null);
    const order = {
      id: "nm_" + hashKey(slug + ":renew:" + own.name + ":" + at + ":" + Math.random()).slice(0, 20),
      slug, name: own.name, kind: "renewal",
      quoteCents: q.quoteCents, wholesaleCents: q.wholesaleCents, premium: q.premium,
      registrant: null, state: "awaiting-payment",
      stripeSession: null, createdAt: at, paidAt: null, registeredAt: null,
    };
    await saveOrder(order);
    const session = await createNameCheckout(ctx, {
      order, kind: "spatt-name-renewal",
      productName: "Your own name — " + own.name + " (another year)",
      successUrl: (ctx.base || "") + "/spatt/" + slug + "?name=renewed",
      cancelUrl: (ctx.base || "") + "/spatt/" + slug + "?name=cancelled",
    });
    if (!session.ok) {
      order.state = "checkout-failed"; await store.setJSON("name-order:" + order.id, order);
      return { status: 200, json: { ok: false, code: "till", reason: session.reason, words: session.words || "Stripe did not open a checkout. Nothing was charged." } };
    }
    order.stripeSession = session.sessionId;
    await store.setJSON("name-order:" + order.id, order);
    await writeLog(logLine(at, "name-renewal-ordered", slug, own.name + " renewal ordered at " + fmtCents(order.quoteCents) + "; awaiting the keeper's payment"));
    return { status: 200, json: { ok: true, code: "checkout", url: session.url, name: own.name, quoteCents: order.quoteCents, words: "Another year of " + own.name + ": " + fmtCents(order.quoteCents) + ". Paying is your yes; nothing renews without it." } };
  }

  /* ----- the standing of this shop's name ----- */
  if (action === "status") {
    const gate = await keyedShop(); if (gate.error) return gate.error;
    const rec = gate.rec;
    const ids = (await store.getJSON("name-orders:" + slug)) || [];
    const orders = [];
    for (const id of ids.slice(-5)) {
      const o = await readOrder(id);
      if (o) orders.push({ id: o.id, name: o.name, kind: o.kind, state: o.state, quoteCents: o.quoteCents, at: o.createdAt });
    }
    const telling = await store.getJSON("name-telling:" + slug);
    const own = rec.ownName || null;
    let words = "No name stands over this shop yet.";
    if (own && own.road === "house") {
      words = own.state === "live"
        ? "Your page answers on your own name now: www." + own.name + "."
        : "Your name " + own.name + " is kept by the house, and its standing is " + (own.state || "named") + ".";
    } else if (own && own.name) {
      words = "Your page stands under your brought name, " + own.name + " (" + (own.state || "named") + ").";
    }
    if (telling && telling.words) words += " " + telling.words;
    return { status: 200, json: { ok: true, ownName: own, orders, telling: telling || null, words } };
  }

  /* ----- attaching: the Cloudflare seam, run by hand ----- */
  if (action === "attach") {
    const gate = await keyedShop(); if (gate.error) return gate.error;
    const out = await attachName(store, slug, ctx);
    if (!out.ok) return { status: 200, json: { ok: false, code: out.reason, words: out.words } };
    return { status: 200, json: { ok: true, ownName: out.ownName, words: out.words } };
  }

  /* ----- email forwarding on the name ----- */
  if (action === "email-set") {
    const gate = await keyedShop(); if (gate.error) return gate.error;
    const rec = gate.rec;
    const own = rec.ownName;
    if (!own || own.road !== "house" || !own.name) {
      return { status: 200, json: { ok: false, code: "no-name", words: "Email on your name stands with a name bought through the house. No such name stands over this shop yet." } };
    }
    const address = String(b.address || ("hello@" + own.name)).toLowerCase().slice(0, 120);
    const destination = String(b.destination || "").toLowerCase().slice(0, 120);
    if (!address.endsWith("@" + own.name) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(destination)) {
      return { status: 200, json: { ok: false, code: "shape", words: "The address must stand on your own name, and the inbox it forwards to must be a true email address." } };
    }
    own.emailForward = { address, destination, state: "asked", at };
    await store.setJSON("shop:" + slug, rec);
    const out = await attachName(store, slug, ctx);
    return { status: 200, json: { ok: out.ok, code: out.ok ? "email-set" : out.reason, ownName: out.ownName || own, words: out.words } };
  }

  /* ----- leaving: the transfer-out walk ----- */
  if (action === "transfer-start") {
    const gate = await keyedShop(); if (gate.error) return gate.error;
    const rec = gate.rec;
    const own = rec.ownName;
    if (!own || own.road !== "house" || !own.name) {
      return { status: 200, json: { ok: false, code: "no-name", words: "No name bought through the house stands over this shop, so there is nothing here to move. A name you brought is already wholly yours at your registrar." } };
    }
    const r = reseller();
    if (!r.configured) return { status: 503, json: { ok: false, code: "unconfigured", missing: r.missing, words: RESELLER_UNCONFIGURED_WORDS } };
    const unlocked = await r.client.unlock(own.name);
    if (!unlocked.ok) {
      await writeLog(logLine(at, "name-transfer-failed", slug, own.name + ": unlock refused (" + unlocked.reason + ")"));
      return { status: 200, json: { ok: false, code: "provider", words: "The registrar would not unlock your name just now. Nothing changed; your page stands as it did. Ask again in a little while." } };
    }
    const sent = await r.client.sendAuthCode(own.name);
    own.transfer = { state: sent.ok ? "code-sent" : "unlocked", at };
    await store.setJSON("shop:" + slug, rec);
    await writeLog(logLine(at, "name-transfer-started", slug, own.name + (sent.ok ? " unlocked; the code emailed to the registrant" : " unlocked; the code road unproven on this provider")));
    if (!sent.ok) {
      return { status: 200, json: { ok: true, code: "unlocked", words: "Your name " + own.name + " is unlocked, ready to move. On this registrar the transfer code is not sent by the road I hold; it stands in the registrar's own keeping for the name, and the house will walk with you to it. Your page keeps its house address the whole while, so leaving never darkens your shop." } };
    }
    return { status: 200, json: { ok: true, code: "code-sent", words: "Your name " + own.name + " is unlocked, and its transfer code is on its way to the email standing as your name's contact — the code is yours, and it never passes through the house's keeping. Give it to your new registrar; a transfer usually takes some days, and your page keeps its house address the whole while, so leaving never darkens your shop." } };
  }

  return { status: 400, json: { ok: false, code: "action", words: "That is not a road the name gate keeps." } };
}

/* ---------- the till: a one-time checkout ---------- */

/* Modeled on stripe-core's session discipline (preview
 * dark, connected, one checkout with both rails), for a
 * one-time payment at the order's quoted figure — the
 * amount is the order's, computed and spoken before
 * buying, and verified again at the webhook. */
async function createNameCheckout(ctx, { order, kind, productName, successUrl, cancelUrl }) {
  const env = ctx.env || {};
  const till = namesTillConfig(env);
  if (till.preview) return { ok: false, reason: "preview-context", words: PREVIEW_WORDS };
  if (!till.charging) return { ok: false, reason: till.missing };
  const form = new URLSearchParams();
  form.set("mode", "payment");
  form.set("allowed_payment_method_types[0]", "card");
  form.set("allowed_payment_method_types[1]", "cashapp");
  form.set("managed_payments[enabled]", "false");
  form.set("line_items[0][price_data][currency]", "usd");
  form.set("line_items[0][price_data][unit_amount]", String(order.quoteCents));
  form.set("line_items[0][price_data][product_data][name]", productName);
  form.set("line_items[0][quantity]", "1");
  form.set("success_url", successUrl);
  form.set("cancel_url", cancelUrl);
  form.set("metadata[kind]", kind);
  form.set("metadata[orderId]", order.id);
  form.set("metadata[slug]", order.slug);
  form.set("metadata[name]", order.name);
  let res;
  try {
    res = await ctx.stripeTransport("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST",
      headers: {
        authorization: ["Bearer", env[STRIPE_ENV.secretKey]].join(" "),
        "content-type": "application/x-www-form-urlencoded",
      },
      body: form.toString(),
    });
  } catch { return { ok: false, reason: "stripe-unreachable", words: "Stripe did not answer. Nothing was charged." }; }
  if (!res || res.status !== 200 || !res.json || !res.json.url) {
    return { ok: false, reason: "stripe-session-failed", words: "Stripe did not open a checkout. Nothing was charged." };
  }
  return { ok: true, url: res.json.url, sessionId: res.json.id };
}

/* ---------- the webhook: payment first, then the name ---------- */

/*
 * Applies ONE verified checkout.session.completed event
 * (the function verifies the signature before this is
 * ever called). Payment confirmed and amount true, THEN
 * the name moves: registration for a buying, renewal for
 * a renewal. Every outcome is written to the governor's
 * log; a registration that fails after payment stands in
 * its named state for the house's hand — never silent,
 * never smoothed.
 */
export async function applyNamesStripeEvent(store, ctx, event) {
  const at = (ctx && ctx.at) || new Date().toISOString();
  async function writeLog(entry) {
    const log = (await store.getJSON("log")) || [];
    log.push(entry);
    await store.setJSON("log", log.slice(-LOG_CAP));
  }
  if (!event || event.type !== "checkout.session.completed") return { ok: false, reason: "event-not-a-completed-checkout" };
  const session = event.data && event.data.object;
  if (!session || session.payment_status !== "paid") return { ok: false, reason: "checkout-not-paid" };
  const md = session.metadata || {};
  if (md.kind !== "spatt-name" && md.kind !== "spatt-name-renewal") return { ok: false, reason: "not-a-name-session" };
  const order = await store.getJSON("name-order:" + String(md.orderId || ""));
  if (!order || order.slug !== md.slug || order.name !== md.name) {
    await writeLog(logLine(at, "name-paid-unmatched", String(md.slug || ""), "a name payment arrived with no true order under it; nothing registered"));
    return { ok: false, reason: "order-unmatched" };
  }
  if (Number(session.amount_total) !== order.quoteCents) {
    await writeLog(logLine(at, "name-paid-wrong-amount", order.slug, order.name + ": paid " + session.amount_total + " against a quote of " + order.quoteCents + "; nothing registered"));
    return { ok: false, reason: "amount-mismatch" };
  }
  if (order.state === "registered" || order.state === "renewed") return { ok: true, duplicate: true };
  if (order.state === "superseded") {
    const rec = await store.getJSON("shop:" + order.slug);
    if (rec && rec.ownName && rec.ownName.name === order.name && rec.ownName.road === "house") {
      await writeLog(logLine(at, "name-paid-again", order.slug, order.name + ": a second payment for a name that already stands; the house's hand owes the refund"));
      return { ok: true, duplicate: true, paidAgain: true };
    }
    /* the paid press is the live one after all */
    order.state = "awaiting-payment";
  }
  if (order.state !== "awaiting-payment") return { ok: false, reason: "order-state" };
  order.state = "paid";
  order.paidAt = at;
  await store.setJSON("name-order:" + order.id, order);
  const r = createResellerClient(ctx.env || {}, ctx.resellerTransport);
  if (!r.configured) {
    await writeLog(logLine(at, "name-paid-unregistered", order.slug, order.name + ": paid, but the registrar road is dark; registration owed, the house's hand"));
    return { ok: false, reason: "reseller-unconfigured", orderState: order.state };
  }

  if (order.kind === "renewal") {
    const renewed = await r.client.renew(order.name);
    if (!renewed.ok) {
      order.state = "renew-failed";
      await store.setJSON("name-order:" + order.id, order);
      await writeLog(logLine(at, "name-renew-failed", order.slug, order.name + ": paid, renewal refused (" + renewed.reason + "); the house's hand owes the fix or the refund"));
      return { ok: false, reason: "renew-failed", orderState: order.state };
    }
    order.state = "renewed";
    await store.setJSON("name-order:" + order.id, order);
    const rec = await store.getJSON("shop:" + order.slug);
    if (rec && rec.ownName && rec.ownName.name === order.name) {
      const info = await r.client.info(order.name);
      rec.ownName.expiresAt = info.ok && info.expiresAt ? info.expiresAt : addYear(rec.ownName.expiresAt || at);
      rec.ownName.renewedAt = at;
      await store.setJSON("shop:" + order.slug, rec);
    }
    await store.setJSON("name-telling:" + order.slug, null);
    await writeLog(logLine(at, "name-renewed", order.slug, order.name + " renewed for another year at " + fmtCents(order.quoteCents)));
    return { ok: true, renewed: true };
  }

  /* registration: the name's zone first when the seam
     stands, so the name is born under the house's
     Cloudflare nameservers; without the seam it is
     born on the registrar's own, and the attach moves
     them later (a nameserver debt, named) */
  let nameservers = [];
  let cf = createCloudflareClient(ctx.env || {}, ctx.cloudflareTransport);
  if (cf.configured) {
    const z = await cf.ensureZone(order.name);
    if (z.ok && z.nameservers && z.nameservers.length) nameservers = z.nameservers;
  }
  const reg = await r.client.register({ name: order.name, registrant: order.registrant, nameservers });
  if (!reg.ok && !reg.registered) {
    order.state = "register-failed";
    await store.setJSON("name-order:" + order.id, order);
    await writeLog(logLine(at, "name-register-failed", order.slug, order.name + ": paid, registration refused (" + reg.reason + "); the house's hand owes the fix or the refund"));
    return { ok: false, reason: "register-failed", orderState: order.state };
  }
  order.state = reg.ok ? "registered" : "registered-unkept";
  order.registeredAt = at;
  await store.setJSON("name-order:" + order.id, order);
  const rec = await store.getJSON("shop:" + order.slug);
  if (rec) {
    const info = await r.client.info(order.name);
    rec.ownName = {
      ...(rec.ownName || {}),
      name: order.name, road: "house", registrar: r.provider,
      state: "named", setAt: (rec.ownName && rec.ownName.setAt) || order.createdAt,
      registeredAt: at,
      expiresAt: info.ok && info.expiresAt ? info.expiresAt : addYear(at),
      registrantEmail: order.registrant ? order.registrant.email : "",
      attach: { state: "owed", at },
    };
    if (reg.nameserverDebt) rec.ownName.nameserverDebt = true;
    await store.setJSON("shop:" + order.slug, rec);
  }
  await writeLog(logLine(at, reg.ok ? "name-registered" : "name-registered-unkept", order.slug,
    order.name + " registered to its seller at " + fmtCents(order.quoteCents) + (reg.ok ? "" : "; the registrant's standing could not be proven — the house's hand")));
  const attach = await attachName(store, order.slug, ctx);
  if (!attach.ok) await writeLog(logLine(at, "name-attach-owed", order.slug, order.name + ": attach waits (" + attach.reason + ")"));
  return { ok: true, registered: true, attach: attach.ok ? attach.ownName.attach : { state: "owed" } };
}

function addYear(iso) {
  const d = new Date(iso || Date.now());
  d.setUTCFullYear(d.getUTCFullYear() + 1);
  return d.toISOString();
}

/* ---------- the attach: the Cloudflare seam ---------- */

/*
 * Runs the attach sequence for a house-sold name, step
 * by step, each step's standing written on the record:
 * the name's zone standing (its nameservers moved to
 * it, through the registrar, when they differ), the
 * custom hostname created and watched, the Worker's
 * keeping written (and stage one's map, so no road
 * disagrees), the bare name's redirect, and the email
 * forwarding when the seller has asked for it. When the
 * hostname stands active, the name is live — the edge
 * answering on it IS the true answer, and the flip is
 * written here with the celebration in the log.
 */
export async function attachName(store, slugRaw, ctx) {
  const at = (ctx && ctx.at) || new Date().toISOString();
  const slug = cleanSlug(slugRaw || "");
  const rec = slug ? await store.getJSON("shop:" + slug) : null;
  if (!rec || !rec.ownName || rec.ownName.road !== "house" || !rec.ownName.name) {
    return { ok: false, reason: "no-name", words: "No name bought through the house stands over this shop, so there is nothing to attach." };
  }
  const own = rec.ownName;
  const name = own.name;
  const www = "www." + name;
  const cf = createCloudflareClient(ctx.env || {}, ctx.cloudflareTransport);
  if (!cf.configured) {
    own.attach = { state: "owed", at, reason: cf.missing };
    await store.setJSON("shop:" + slug, rec);
    return { ok: false, reason: "cloudflare-unconfigured", ownName: own, words: CLOUDFLARE_UNCONFIGURED_WORDS };
  }
  const steps = { ...(own.attach && own.attach.steps) || {} };
  async function persist(state) {
    own.attach = { state, at, steps };
    await store.setJSON("shop:" + slug, rec);
  }

  const zone = await cf.ensureZone(name);
  if (!zone.ok) { await persist("owed"); return { ok: false, reason: zone.reason, ownName: own, words: "The name's own corner of the house's Cloudflare account would not open just now. Your name is kept; the attach will run again." }; }
  steps.zone = zone.created ? "made" : "standing";

  /* the registrar's nameservers must name this zone's
     pair before anything under the name can answer */
  const r = createResellerClient(ctx.env || {}, ctx.resellerTransport);
  if (r.configured) {
    const info = await r.client.info(name);
    if (info.ok && zone.nameservers.length) {
      const current = (info.nameservers || []).map((n) => n.toLowerCase()).sort();
      const wanted = zone.nameservers.map((n) => n.toLowerCase()).sort();
      if (JSON.stringify(current) !== JSON.stringify(wanted)) {
        const moved = await r.client.setNameservers(name, zone.nameservers);
        steps.nameservers = moved.ok ? "moved" : "refused";
        if (moved.ok) delete own.nameserverDebt;
      } else steps.nameservers = "standing";
    }
  } else steps.nameservers = "owed";

  let host = await cf.customHostnameStanding(www);
  if (!host.ok) {
    const made = await cf.createCustomHostname(www);
    if (!made.ok) { await persist("owed"); return { ok: false, reason: made.reason, ownName: own, words: "Your name would not take its place on the house's serving road just now. The name is kept and registered; the attach will run again." }; }
    host = await cf.customHostnameStanding(www);
    if (!host.ok) {
      host = { ok: true, id: made.id, status: made.status, sslStatus: made.sslStatus, active: made.status === "active" && made.sslStatus === "active" };
    }
  }
  steps.hostname = host.active ? "active" : "watching";

  const kvWww = await cf.putHostname(www, slug);
  const kvBare = await cf.putHostname(name, slug);
  steps.keeping = kvWww.ok && kvBare.ok ? "written" : "owed";
  const hostnames = (await store.getJSON("hostnames")) || {};
  hostnames[www] = slug; hostnames[name] = slug;
  await store.setJSON("hostnames", hostnames);

  const bare = await cf.bareNameRedirect(zone.zoneId, name);
  steps.bareRedirect = bare.ok ? "standing" : "owed";

  if (own.emailForward && own.emailForward.address) {
    const ef = own.emailForward;
    const dest = await cf.destinationStanding(ef.destination);
    if (dest.ok && dest.verified) {
      const fwd = await cf.emailForwarding(zone.zoneId, name, ef.address, ef.destination);
      ef.state = fwd.ok ? "standing" : "refused";
      steps.email = ef.state;
    } else {
      ef.state = "destination-unverified";
      steps.email = "destination-unverified";
    }
  }

  if (host.active) {
    const wasLive = own.state === "live";
    own.state = "live";
    own.liveAt = own.liveAt || at;
    own.pointedAt = own.pointedAt || at;
    await persist("live");
    if (!wasLive) {
      const log = (await store.getJSON("log")) || [];
      log.push(logLine(at, "name-live", slug, name + " answers on its own name now: www." + name));
      await store.setJSON("log", log.slice(-LOG_CAP));
    }
    return { ok: true, ownName: own, words: "Your page answers on your own name now: www." + name + "." };
  }
  own.state = own.state === "live" ? "live" : "pointing";
  await persist("watching");
  return { ok: true, ownName: own, words: "Your name is attaching: its certificate is being made, which takes a little while. Your page keeps its house address until www." + name + " answers, and I will say so when it does." };
}

/* ---------- the renewal watch ---------- */

/*
 * The daily watch (spatt-names-watch.mjs runs it): for
 * every house-sold name inside the telling window, the
 * telling is composed and stood where the status road
 * carries it — the name, its day, its price, and the
 * three honest choices. No charge is ever made here;
 * the telling is all this road does unasked. A name
 * past its day gets the lapsed telling, once: the page
 * falls back to its house address, and the name returns
 * to the open pool after the registry's grace days.
 */
export async function runRenewalWatch(store, ctx) {
  const at = (ctx && ctx.at) || new Date().toISOString();
  const nowMs = Date.parse(at) || Date.now();
  const r = createResellerClient(ctx.env || {}, ctx.resellerTransport);
  const names = (await store.getJSON("names")) || [];
  const told = [];
  const lapsed = [];
  async function writeLog(entry) {
    const log = (await store.getJSON("log")) || [];
    log.push(entry);
    await store.setJSON("log", log.slice(-LOG_CAP));
  }
  for (const slug of names) {
    const rec = await store.getJSON("shop:" + slug);
    const own = rec && rec.ownName;
    if (!own || own.road !== "house" || !own.name || !own.expiresAt) continue;
    const expMs = Date.parse(own.expiresAt);
    if (!Number.isFinite(expMs)) continue;
    const daysLeft = Math.ceil((expMs - nowMs) / 86_400_000);
    const standing = await store.getJSON("name-telling:" + slug);
    if (standing && standing.expiresAt === own.expiresAt) continue;
    if (daysLeft < 0) {
      const words = "Your name " + own.name + " has run out. Your page stands at its house address, codexofreality.org/spatt/" + slug + ", as it always can. The name itself rests in the registry's grace days, and then returns to the open pool, where another hand may take it. If you want it back, say so now, and I will see if it can still be had.";
      await store.setJSON("name-telling:" + slug, { at, name: own.name, expiresAt: own.expiresAt, daysLeft, lapsed: true, quoteCents: null, words });
      await writeLog(logLine(at, "name-lapsed", slug, own.name + " ran out; the lapsed telling stands"));
      lapsed.push(own.name);
      continue;
    }
    if (daysLeft > RENEWAL_TELLING_DAYS) continue;
    let quote = { quoteCents: NAME_PRICE_CENTS, estimated: true };
    if (r.configured) {
      const qc = await r.client.renewQuoteCents(own.name);
      if (qc.ok) quote = quoteForRenewal(qc.priceCents);
    }
    const words = "Your name " + own.name + " runs out on " + String(own.expiresAt).slice(0, 10) + " — " + daysLeft + (daysLeft === 1 ? " day" : " days") + " from now. Another year is " + fmtCents(quote.quoteCents) + ", if you say yes; nothing renews without it. Your three honest choices: renew it here, move it to a registrar of your own (I will walk you through it), or let it lapse — your page then stands at its house address, and the name returns to the open pool after the registry's grace days.";
    await store.setJSON("name-telling:" + slug, { at, name: own.name, expiresAt: own.expiresAt, daysLeft, lapsed: false, quoteCents: quote.quoteCents, words });
    await writeLog(logLine(at, "name-renewal-telling", slug, own.name + " runs out in " + daysLeft + " days; the telling stands at " + fmtCents(quote.quoteCents)));
    told.push(own.name);
  }
  return { ok: true, told, lapsed };
}
