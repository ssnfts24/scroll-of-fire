/* The shop's Stripe core — the shop sibling of the
 * door's socket (lib/stripe-core.mjs), written for the
 * one-PR redesign (Nov 24, 2026) in the socket's own
 * discipline, and converted by the payments sweep
 * (Nov 27, 2026) to the stall's proven pattern:
 *
 * THE SHELF NOW SELLS BY ITS OWN RECORD, the way the
 * stall sells by its catalogue. Until the sweep, a
 * charged price reached this code only as a Stripe
 * Price ID through an environment name — two prices
 * Aaron would have had to create in his dashboard,
 * and a till whose probe lit on the key alone while
 * its webhook events had no destination and its
 * orders were never persisted. Now the shelf's own
 * price record below (the amounts that already stand
 * in the open on docs/shop.html) is sent as inline
 * price_data, a paid session's amount is CHECKED
 * against that record before an order may resolve,
 * the shop keeps its OWN webhook secret, its probe
 * lights only when its whole road stands, and its
 * orders persist (the function face writes them to
 * the shop's Blobs store through the stall's store
 * machinery). Nothing for Aaron to create in Stripe
 * beyond the connection and this function's own
 * webhook destination.
 *
 * THE TILL STAYS DARK UNTIL ITS WHOLE ROAD STANDS.
 * With the key or the shop's webhook secret absent,
 * every charging path refuses plainly and fails
 * closed, and the shop's standing order road — email,
 * confirmed by hand before the forge — stands
 * untouched as the way to order.
 *
 * WHAT MAY EVER BE A CHECKOUT ITEM: the standard,
 * repeatable shelf pieces whose prices already stand
 * in the open on the shop shelf — today, the Tensor
 * Band and the Pair Forged Together, and (since
 * Nov 30, 2026) the Pattern Calendar 2027–2028, a
 * printable PDF sold from this same shelf and
 * DELIVERED BY EMAIL: a paid calendar order resolves
 * like any other, and the shop then sends the buyer
 * a token-gated download link through the door's
 * mailer (see CALENDAR DELIVERY, below). One-of-one
 * pieces and custom work are NEVER checkout items:
 * they are ordered through the forge conversation
 * (email), where sizing, finish, and the piece itself
 * are confirmed by hand. Asking this code for one is
 * refused by name. Crypto is not built and never
 * offered (rails paper, Rail 3).
 *
 * The shelf prices below are the shop's price RECORD,
 * copied from docs/shop.html where Aaron's bench
 * pricing already stands in public. They are now the
 * charge as well as the display: the amounts sent to
 * Stripe, and the amounts a paid order is checked
 * against. Prices are Aaron's calls — these stand as
 * he set them ($44.44 / $88.88) and this sweep moved
 * none of them.
 */

import { createHmac, timingSafeEqual } from "node:crypto";

import {
  NOT_CONNECTED_WORDS, PREVIEW_WORDS, STRIPE_ENV, deployContext,
  verifyWebhook,
} from "./stripe-core.mjs";
/* The shop's orders are written through the stall's
 * store machinery (recordOrder, in the function face),
 * so they are read back through the same machinery's
 * reader — one store shape, never a second. */
import { readOrder } from "./stall-core.mjs";

export { NOT_CONNECTED_WORDS, PREVIEW_WORDS, verifyWebhook };

/** Environment NAMES — never values. The shared key
 *  name lives in stripe-core's STRIPE_ENV
 *  (STRIPE_SECRET_KEY). The webhook secret is the
 *  SHOP'S OWN (payments sweep): Stripe issues one
 *  secret per destination, and the shop's destination
 *  is its own — the stall's STRIPE_WEBHOOK_SECRET
 *  verifies the stall's events, never the shop's.
 *  (The old STRIPE_PRICE_TENSOR_BAND /
 *  STRIPE_PRICE_TENSOR_BAND_PAIR names are no longer
 *  read by anything: the shelf sells by its record.) */
export const SHOP_ENV = {
  webhookSecret: "STRIPE_SHOP_WEBHOOK_SECRET",
};

/** The checkout shelf: standard pieces only, each
 *  with the price the shop page already shows — now
 *  the record the charge is built from and checked
 *  against, in cents beside the words. */
export const SHOP_ITEMS = {
  "tensor-band": {
    shelf: "Tensor Band — Single Band",
    shelfPriceWords: "$44.44 USD",
    priceCents: 4444,
  },
  "tensor-band-pair": {
    shelf: "Tensor Band — Pair Forged Together",
    shelfPriceWords: "$88.88 USD",
    priceCents: 8888,
  },
  /* The calendar: the shelf's first delivered piece.
   * Its shelf name is the listing title, verbatim
   * (the selling pack, §2) — the name Stripe shows
   * is the name the buyer read. Its price is SET:
   * $9.99 (the selling pack, §4). Delivery is by
   * email, never by forge: `delivery` names the road
   * the webhook takes once the order stands. */
  "pattern-calendar-2027-2028": {
    shelf: "The Pattern Calendar 2027–2028 — A Printable Year of Thirteen Moons (PDF)",
    shelfPriceWords: "$9.99 USD",
    priceCents: 999,
    delivery: "email-download",
  },
  /* The year now running, at half price (Dec 6, 2026,
   * Aaron's word): Pattern Year 1, April 17, 2026 to
   * April 16, 2027, the same Edition 4 build, the same
   * delivery road, at a clean $5. */
  "pattern-calendar-2026-2027": {
    shelf: "The Pattern Calendar 2026–2027 — A Printable Year of Thirteen Moons (PDF)",
    shelfPriceWords: "$5.00 USD",
    priceCents: 500,
    delivery: "email-download",
  },
};

/** The first delivered item's id, named once here and
 *  read by the function face and the download seat. */
export const CALENDAR_ITEM_ID = "pattern-calendar-2027-2028";

/** The delivered calendars, whole: an item is a
 *  calendar exactly when its shelf record carries the
 *  email-download delivery — the record decides, so a
 *  future year joins the road by its record alone. */
export function isCalendarItem(item) {
  return typeof item === "string"
    && !!(SHOP_ITEMS[item] && SHOP_ITEMS[item].delivery === "email-download");
}

/** Each calendar's short name, the name its delivery
 *  letter carries ("Your Pattern Calendar …"). */
export const CALENDAR_TITLES = {
  "pattern-calendar-2027-2028": "Pattern Calendar 2027–2028",
  "pattern-calendar-2026-2027": "Pattern Calendar 2026–2027",
};

const present = (env, name) =>
  typeof env[name] === "string" && env[name].length > 0;

/** The shop till's standing, read from names alone.
 *  `charging` is the whole-road rule: the key AND the
 *  shop's own webhook secret together — the key alone
 *  lit this probe once, while no destination fed it
 *  and no order persisted. Never again. */
export function shopConfig(env) {
  const items = {};
  for (const [id, item] of Object.entries(SHOP_ITEMS)) {
    items[id] = {
      shelf: item.shelf,
      shelfPriceWords: item.shelfPriceWords,
      priceCents: item.priceCents,
      sellable: true,
      ...(item.delivery ? { delivery: item.delivery } : {}),
    };
  }
  const connected = present(env, STRIPE_ENV.secretKey);
  const webhook = present(env, SHOP_ENV.webhookSecret);
  const context = deployContext(env);
  const preview = context !== "production";
  return {
    connected,
    webhook,
    /* The context law (stripe-core) stands over the
     * whole-road rule: off production, never charging. */
    charging: connected && webhook && !preview,
    items,
    context,
    preview,
  };
}

function refuse(reason) {
  return { ok: false, reason, words: NOT_CONNECTED_WORDS };
}

/**
 * The exact form a shop Checkout Session is created
 * with — a pure function of the shelf record, in the
 * stall's pattern, so a proof can build it for every
 * piece and check every amount against the record
 * itself. Inline price_data: the record's cents are
 * the charge; the piece's shelf name is the product
 * name Stripe shows. Card AND Cash App Pay in one
 * session (rails paper, Rails 1–2).
 */
export function buildShopSessionForm({ item, successUrl, cancelUrl, giftRecipient, account }) {
  if (!(item in SHOP_ITEMS)) {
    return { ok: false, reason: "item-never-sold",
      words: "That piece is not sold by checkout: one-of-one " +
        "and custom work is ordered through the forge " +
        "conversation, by email, and confirmed by hand." };
  }
  /* The gift road (Nov 30, 2026): a calendar buyer may
   * name a recipient; the address rides in the session
   * metadata, and delivery (below) goes to the recipient
   * with a "sent to you by" line. Only the calendar can
   * carry a gift — it is the shelf's delivered piece;
   * the forge pieces are confirmed by conversation, and
   * Spark goods move by record mechanics that do not
   * exist yet, so no other piece accepts one. A gift
   * address that does not read as an email refuses the
   * session whole — nothing is charged on a bad address. */
  const gift = typeof giftRecipient === "string"
    ? giftRecipient.trim().toLowerCase() : "";
  if (gift) {
    if (!isCalendarItem(item)) {
      return { ok: false, reason: "gift-only-for-the-calendar",
        words: "A gift address can only ride with the Pattern " +
          "Calendar — it is the shelf's delivered piece. " +
          "Nothing was charged." };
    }
    if (!EMAIL_SHAPE.test(gift)) {
      return { ok: false, reason: "gift-recipient-shape",
        words: "The gift address does not read as an email " +
          "address. Check it and try again — nothing was charged." };
    }
  }
  const row = SHOP_ITEMS[item];
  const form = new URLSearchParams();
  form.set("mode", "payment");
  form.set("allowed_payment_method_types[0]", "card");
  form.set("allowed_payment_method_types[1]", "cashapp");
  form.set("managed_payments[enabled]", "false");
  form.set("line_items[0][price_data][currency]", "usd");
  form.set("line_items[0][price_data][product_data][name]", row.shelf);
  form.set("line_items[0][price_data][unit_amount]", String(row.priceCents));
  form.set("line_items[0][quantity]", "1");
  form.set("success_url", successUrl);
  form.set("cancel_url", cancelUrl);
  form.set("metadata[item]", item);
  /* The keeper's account id, when the checkout page
   * offered a verified account session (Stage E,
   * purchases-reach-the-spark — the stall's Stage A
   * pattern, carried to the shop road): the shop
   * function verifies the session the accounts way
   * and passes only the account id here — never the
   * session itself. A value that is not an account id
   * in the accounts core's own shape is never carried. */
  if (typeof account === "string" && /^acct-[0-9a-f]{24}$/.test(account)) {
    form.set("metadata[account]", account);
  }
  if (gift) form.set("metadata[gift_recipient]", gift);
  return { ok: true, form };
}

/**
 * Creates a Stripe Checkout session for one standard
 * shelf piece — through the injected transport (the
 * function's real transport is fetch; proofs use a
 * double). Refuses, in order: not connected; an item
 * that is never sold by checkout; the shop's webhook
 * secret not set (the whole-road rule at the till
 * itself — a session is never opened while its order
 * line is missing); a return address that is not the
 * site's own. Sizing and finish are still confirmed
 * by email before the forge: payment reserves the
 * piece, the forge conversation finishes the order —
 * the shop's own standing steps, unchanged.
 */
export async function createShopCheckout({
  env, transport, item, successUrl, cancelUrl, siteOrigin, giftRecipient,
  account,
}) {
  const config = shopConfig(env);
  if (config.preview) {
    return { ok: false, reason: "preview-context", words: PREVIEW_WORDS };
  }
  if (!config.connected) return refuse("stripe-not-connected");
  const built = buildShopSessionForm({
    item, successUrl, cancelUrl, giftRecipient, account,
  });
  if (!built.ok) return built;
  if (!config.webhook) {
    return { ok: false, reason: "stripe-webhook-not-set",
      words: "Stripe is connected, but the shop's webhook " +
        "secret is not set, so a paid order could not be " +
        "recorded. The till stays dark until it is." };
  }
  const origin = siteOrigin || "https://codexofreality.org";
  for (const url of [successUrl, cancelUrl]) {
    if (typeof url !== "string" || !url.startsWith(origin + "/")) {
      return { ok: false, reason: "return-url-not-the-sites" };
    }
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
    /* The road itself failed — the same plain answer
     * as an API error, never an exception (the stall's
     * lesson, applied here by the sweep). */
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
 * event with payment standing paid resolves to an
 * order record — the piece, how it arrived, the rail,
 * and what Stripe itself reports was paid. The amount
 * is CHECKED against the shelf record, the stall's
 * law: a paid session whose total is not the record's
 * price for that piece, in USD, records nothing and
 * is refused by name. Any other event, or an unpaid
 * session, records nothing.
 */
export function orderFromCheckoutCompleted(event, atIso) {
  if (!event || event.type !== "checkout.session.completed") {
    return { ok: false, reason: "event-not-a-completed-checkout" };
  }
  const session = event.data && event.data.object;
  if (!session || session.payment_status !== "paid") {
    return { ok: false, reason: "checkout-not-paid" };
  }
  const md = session.metadata || {};
  if (!md.item || !(md.item in SHOP_ITEMS)) {
    return { ok: false, reason: "order-shape-incomplete" };
  }
  const row = SHOP_ITEMS[md.item];
  if (session.currency !== "usd"
      || session.amount_total !== row.priceCents) {
    return { ok: false, reason: "order-amount-mismatch" };
  }
  const methods = session.payment_method_types || [];
  const rail = methods.includes("cashapp") && !methods.includes("card")
    ? "cash-app-pay" : "stripe-card";
  /* The gift recipient the session's metadata carried,
   * re-checked for shape here — the order record names
   * who the delivery is owed to. */
  const gift = typeof md.gift_recipient === "string"
    && EMAIL_SHAPE.test(md.gift_recipient.trim().toLowerCase())
    ? md.gift_recipient.trim().toLowerCase() : null;
  return {
    ok: true,
    order: {
      item: md.item,
      shelf: row.shelf,
      how: "stripe-checkout",
      rail,
      receivedAt: atIso || "",
      sessionId: session.id || "",
      amountTotalCents: session.amount_total,
      currency: session.currency,
      /* The account the session was stamped with
       * (Stage E), recorded exactly as the stall
       * records it — "" when none rode along, so a
       * guest order and a stamped order read apart
       * at a glance. Additions-only: no standing
       * field above changed. */
      accountId: typeof md.account === "string" ? md.account : "",
      ...(gift ? { giftRecipient: gift } : {}),
    },
  };
}

/* ============================================================
 * CALENDAR DELIVERY — the sold PDF's road home
 * (Nov 30, 2026, the calendar listing).
 *
 * The calendar is delivered, not shipped: when a paid
 * calendar order stands recorded, the shop emails the
 * buyer a download link through the door's own mailer
 * (the accounts mailer's named-purpose pattern — the
 * purpose is the mailer core's CALENDAR_PURPOSE,
 * "codex-calendar-delivery"; callers here use the
 * literal, as the accounts seat uses its own).
 *
 * THE LINK IS A KEY, NOT AN ADDRESS. It carries an
 * HMAC-signed token (below) naming the item, the
 * buyer's email, and the paid session that earned it,
 * signed under the shop's own webhook secret — a
 * secret already standing in the environment for the
 * till's whole road, so delivery needs NO new
 * variable. The PDF itself stands nowhere public:
 * it rides inside the function bundle from a
 * non-public path, and the download seat
 * (../calendar-download.mjs) serves its bytes only
 * to a token that verifies. A non-buyer without the
 * token gets nothing.
 *
 * THE TOKEN DOES NOT EXPIRE. The listing's own copy
 * promises the buyer "print it once, print it again
 * — it's yours", so the token carries no expiry: it
 * is bound to one buyer and one paid session, and it
 * opens that buyer's file for as long as the shop
 * stands. What ends a token is the secret turning,
 * never a clock.
 * ============================================================ */

/* The mailer's environment NAMES — the same two the
 * accounts seat reads (Netlify environment is
 * site-wide): the endpoint Aaron pointed at the
 * door's own mailer function, and the shared secret
 * the door proves itself with. Delivery reads them,
 * it does not add to them. */
const MAILER_ENV = {
  webhook: "ACCOUNTS_EMAIL_WEBHOOK",
  webhookSecret: "ACCOUNTS_EMAIL_WEBHOOK_SECRET",
};

const EMAIL_SHAPE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

/** The buyer's email, read from the completed
 *  session Stripe itself reports — customer_details
 *  first (the checkout's own record), customer_email
 *  behind it. Anything else is no email at all. */
export function buyerEmailFromCheckoutCompleted(event) {
  const session = event && event.data && event.data.object;
  if (!session) return null;
  const details = session.customer_details || {};
  const raw = typeof details.email === "string" && details.email
    ? details.email
    : (typeof session.customer_email === "string"
      ? session.customer_email : "");
  const email = raw.trim().toLowerCase();
  return EMAIL_SHAPE.test(email) ? email : null;
}

const TOKEN_PREFIX = "cal1";

function tokenSignature(secret, body) {
  return createHmac("sha256", secret)
    .update(`${TOKEN_PREFIX}.${body}`).digest("base64url");
}

/** Mints the download token for one paid calendar
 *  order. Fails closed: with the shop's secret unset
 *  there is nothing honest to sign with, and no
 *  token is made. */
export function createCalendarDownloadToken(env, { email, sessionId, item }) {
  const secret = env[SHOP_ENV.webhookSecret];
  if (typeof secret !== "string" || secret.length === 0) {
    return { ok: false, reason: "download-signing-not-set" };
  }
  const payload = {
    v: 1, item: item || CALENDAR_ITEM_ID,
    email: String(email || "").trim().toLowerCase(),
    sid: String(sessionId || ""),
  };
  if (!EMAIL_SHAPE.test(payload.email) || !payload.sid) {
    return { ok: false, reason: "token-shape" };
  }
  const body = Buffer.from(JSON.stringify(payload), "utf8")
    .toString("base64url");
  return { ok: true, token: `${TOKEN_PREFIX}.${body}.${tokenSignature(secret, body)}` };
}

/** Reads a download token back. Every failure — bad
 *  shape, a turned secret, one altered character —
 *  is the same plain refusal; the seat learns nothing
 *  about which part failed. */
export function verifyCalendarDownloadToken(env, token) {
  const secret = env[SHOP_ENV.webhookSecret];
  if (typeof secret !== "string" || secret.length === 0) {
    return { ok: false, reason: "download-signing-not-set" };
  }
  if (typeof token !== "string") return { ok: false, reason: "token-refused" };
  const parts = token.split(".");
  if (parts.length !== 3 || parts[0] !== TOKEN_PREFIX) {
    return { ok: false, reason: "token-refused" };
  }
  const expected = Buffer.from(tokenSignature(secret, parts[1]));
  const given = Buffer.from(parts[2]);
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) {
    return { ok: false, reason: "token-refused" };
  }
  let payload = null;
  try {
    payload = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8"));
  } catch { payload = null; }
  if (!payload || payload.v !== 1 || !isCalendarItem(payload.item)
      || typeof payload.email !== "string" || !EMAIL_SHAPE.test(payload.email)
      || typeof payload.sid !== "string" || payload.sid.length === 0) {
    return { ok: false, reason: "token-refused" };
  }
  return {
    ok: true, item: payload.item,
    email: payload.email, sessionId: payload.sid,
  };
}

/** The link the buyer's email carries: the download
 *  seat's own address on the site's origin, the
 *  token its only key. */
export function buildCalendarDownloadLink({ siteOrigin, token }) {
  const origin = siteOrigin || "https://codexofreality.org";
  return `${origin}/.netlify/functions/calendar-download`
    + `?token=${encodeURIComponent(token)}`;
}

/**
 * Hands one calendar delivery to the door's mailer,
 * through the injected transport (the function's real
 * transport is fetch; proofs use a double). Mirrors
 * the accounts seat's own delivery: the shared secret
 * rides in its header when set, and every failure is
 * a named result — the order stands recorded either
 * way; delivery owed is reported, never hidden.
 */
export async function deliverCalendarDownload({ env, transport, email, link, giftFrom, calendarTitle }) {
  const webhook = env[MAILER_ENV.webhook];
  if (typeof webhook !== "string" || webhook.length === 0) {
    return { ok: false, delivery: "owed", reason: "no-mailer" };
  }
  const headers = { "content-type": "application/json" };
  const webhookSecret = env[MAILER_ENV.webhookSecret];
  if (typeof webhookSecret === "string" && webhookSecret.length > 0) {
    headers["x-codex-mailer-secret"] = webhookSecret;
  }
  let res = null;
  try {
    res = await transport(webhook, {
      method: "POST",
      headers,
      body: JSON.stringify({
        email, link, purpose: "codex-calendar-delivery",
        ...(giftFrom ? { giftFrom } : {}),
        ...(calendarTitle ? { calendarTitle } : {}),
      }),
    });
  } catch {
    return { ok: false, delivery: "owed", reason: "mailer-unreachable" };
  }
  if (!res || res.status !== 200) {
    return { ok: false, delivery: "owed", reason: "mailer-refused" };
  }
  return { ok: true, delivery: "sent" };
}

/**
 * The webhook's delivery decision, whole: a delivery
 * is owed exactly when a calendar order has JUST
 * been recorded (`already` false — a re-delivered
 * event for a standing order sends nothing twice),
 * the paid session names a buyer email, and a token
 * can be signed. Any other order — a Band, a Pair —
 * is owed nothing here; their road is the forge's.
 */
export async function deliverCalendarForOrder({
  env, transport, event, order, already, siteOrigin,
}) {
  if (!order || !isCalendarItem(order.item)) {
    return { ok: true, delivery: "not-owed" };
  }
  if (already) return { ok: true, delivery: "already-standing" };
  const buyer = buyerEmailFromCheckoutCompleted(event);
  if (!buyer) {
    return { ok: false, delivery: "owed", reason: "buyer-email-missing" };
  }
  /* The gift road lands here: when the order names a
   * recipient, the delivery — and the token, bound to
   * the recipient's address — goes to the recipient,
   * and the mailer is told who sent it, so the letter
   * can say so plainly. The buyer's own proof is
   * Stripe's receipt and the recorded order. */
  const gift = typeof order.giftRecipient === "string"
    && EMAIL_SHAPE.test(order.giftRecipient)
    ? order.giftRecipient : null;
  const email = gift || buyer;
  const minted = createCalendarDownloadToken(env, {
    email, sessionId: order.sessionId, item: order.item,
  });
  if (!minted.ok) {
    return { ok: false, delivery: "owed", reason: minted.reason };
  }
  const link = buildCalendarDownloadLink({
    siteOrigin, token: minted.token,
  });
  return deliverCalendarDownload({
    env, transport, email, link,
    ...(gift ? { giftFrom: buyer } : {}),
    calendarTitle: CALENDAR_TITLES[order.item],
  });
}

/* ------------------------------------------------------------------ */
/* My orders — Stage E (purchases-reach-the-spark, Dec 1, 2026).       */
/*                                                                     */
/* A signed-in keeper can read back the shop orders that are           */
/* theirs. Shop orders carry no passport — the stall's road is         */
/* the only one that ever carried one — so an order belongs to         */
/* the keeper exactly when its recorded accountId is their             */
/* account's id, and to no one else: a guest order and another         */
/* keeper's order stay invisible here.                                 */
/*                                                                     */
/* The session itself is verified by the function, the accounts        */
/* way (readSession over ACCOUNTS_SESSION_SECRET); this core           */
/* refuses with the same {ok:false, reason:"session"} shape            */
/* when it is handed no account id, so no road can call it             */
/* unauthenticated.                                                    */
/*                                                                     */
/* Rows are lean — the piece, its shelf name, when the order           */
/* was received, what was paid, and the session id — nothing else      */
/* of the stored order leaves. The read walks the store index          */
/* (the stall store machinery's key, shared because the shop's         */
/* orders are written through recordOrder) and is bounded to           */
/* the latest 50 entries, the stall read's own bound.                  */
/*                                                                     */
/* A CALENDAR ROW CARRIES ITS DOWNLOAD AGAIN: for an order the         */
/* verified session owns, a fresh token is minted with the             */
/* standing createCalendarDownloadToken and linked with                */
/* buildCalendarDownloadLink. The email presented in the request       */
/* only BINDS the token — it is never what decides whose order         */
/* this is: the accountId match above already settled that before      */
/* any minting, so naming an email can never mint a link for an        */
/* order that is not the keeper's own. The download seat verifies      */
/* the token's signature and payload shape, as it always has.          */
/* If the shop's secret is unset the mint fails closed: the row        */
/* stands, the URL is simply omitted.                                  */
/* ------------------------------------------------------------------ */

const SHOP_INDEX_KEY = "index";
export const SHOP_MY_ORDERS_LIMIT = 50;

export async function readMyShopOrders(store, {
  accountId, email, env, siteOrigin,
} = {}) {
  if (!store || typeof accountId !== "string" || !accountId) {
    return { ok: false, reason: "session" };
  }
  const index = await store.get(SHOP_INDEX_KEY);
  const ids = Array.isArray(index) ? index : [];
  const recent = ids.slice(-SHOP_MY_ORDERS_LIMIT);
  const orders = [];
  for (const sessionId of recent) {
    const order = await readOrder(store, sessionId);
    if (!order) continue;
    if (order.accountId !== accountId) continue;
    const row = {
      item: typeof order.item === "string" ? order.item : "",
      shelf: typeof order.shelf === "string" ? order.shelf : "",
      receivedAt: typeof order.receivedAt === "string"
        ? order.receivedAt : "",
      amountTotalCents: typeof order.amountTotalCents === "number"
        ? order.amountTotalCents : null,
      currency: typeof order.currency === "string" ? order.currency : "",
      sessionId: order.sessionId,
    };
    if (isCalendarItem(row.item)) {
      const minted = createCalendarDownloadToken(env || {}, {
        email, sessionId: order.sessionId, item: row.item,
      });
      if (minted.ok) {
        row.downloadUrl = buildCalendarDownloadLink({
          siteOrigin, token: minted.token,
        });
      }
    }
    orders.push(row);
  }
  return { ok: true, orders };
}
