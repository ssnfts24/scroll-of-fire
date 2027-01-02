/*
 * Sparkept's gated download — the core (Jan 1, 2027,
 * the direct-sale amendment: "Can't it just be
 * downloadable off the site right after purchase?").
 *
 * THE SHAPE. A card or PayPal payment ends on the
 * processor's own success return, which lands the
 * buyer on the return seat (../sparkept-return.mjs).
 * The return seat proves the payment against the
 * processor's own record — Stripe's checkout session,
 * read back with the house's Stripe key; PayPal's
 * order, read back with the house's PayPal
 * credentials — and only a payment that stands paid,
 * at Sparkept's price, earns a download token. The
 * token is HMAC-signed, bound to this one file and
 * this one sale, and lives for a day. The download
 * seat (../sparkept-download.mjs) serves the APK's
 * bytes only to a token that verifies.
 *
 * THE FILE STANDS NOWHERE PUBLIC. Its bytes ride in
 * the function bundle from lib/assets/ (carried by
 * netlify.toml's included_files, the calendar PDF's
 * own road); nothing under docs/ holds it, and no
 * path on the open site names it. Cash App has no
 * checkout and no success return, so it never reaches
 * this core: Cash App buyers are served by the house's
 * email road, as the page says.
 *
 * FAILS CLOSED, EVERYWHERE. With the download secret
 * unset there is nothing honest to sign with, and no
 * token is made. With a road's credentials unset, that
 * road's return proves nothing and mints nothing —
 * the road stands dark until Aaron sets it. Off the
 * production context, no token is minted either: the
 * stripe-core context law stands over this seat as it
 * stands over the till.
 *
 * Environment NAMES — never values. The download
 * secret is Sparkept's own, set by Aaron in this
 * host's environment settings, like the Guide's key.
 * The Stripe key is the house's shared name
 * (STRIPE_SECRET_KEY, stripe-core's STRIPE_ENV).
 * The PayPal names are the house's PayPal app
 * credentials, Aaron's to create once his PayPal
 * freeze clears.
 */

import { createHmac, timingSafeEqual } from "node:crypto";

import { STRIPE_ENV, deployContext } from "./stripe-core.mjs";

export const SPARKEPT_DOWNLOAD_ENV = {
  secret: "SPARKEPT_DOWNLOAD_SECRET",
  paypalClientId: "PAYPAL_CLIENT_ID",
  paypalClientSecret: "PAYPAL_CLIENT_SECRET",
};

/** The one thing this road sells, and its price —
 *  Aaron's ruled founding price ($29; the standard
 *  $49 stands when the founding closes, and this
 *  number moves only on his word). A paid session at
 *  any other amount earns no token: the amount is
 *  what binds a payment to this sale. */
export const SPARKEPT_ITEM = "sparkept";
export const SPARKEPT_FILE = "sparkept-v5.4.15.apk";
export const SPARKEPT_PRICE_CENTS = 2900;
export const SPARKEPT_PRICE_USD = "29.00";

/** A minted link lives for a day: long enough for a
 *  buyer on a slow connection to come back to it,
 *  short enough that a stray copy of the link dies
 *  on its own. */
export const SPARKEPT_TOKEN_TTL_SECONDS = 86400;

const TOKEN_PREFIX = "skd1";

const present = (env, name) =>
  typeof env[name] === "string" && env[name].length > 0;

function refuse(reason) {
  return { ok: false, reason };
}

/* ============================================================
 * THE TOKEN — signed, single-purpose, expiring.
 * The payload names the item, the file, the road the
 * payment came by, and the payment's own reference
 * (the Stripe session, the PayPal order). Verification
 * accepts nothing else: a token for any other file,
 * any other purpose, or any day past its own is the
 * same plain refusal as a forged one.
 * ============================================================ */

function tokenSignature(secret, body) {
  return createHmac("sha256", secret)
    .update(`${TOKEN_PREFIX}.${body}`).digest("base64url");
}

/** Mints the download token for one proven payment.
 *  Fails closed: with the download secret unset there
 *  is nothing honest to sign with, and no token is
 *  made. `now` is seconds since the epoch, injected
 *  so proofs can walk the clock. */
export function createSparkeptDownloadToken(env, { road, ref, now } = {}) {
  const secret = env[SPARKEPT_DOWNLOAD_ENV.secret];
  if (typeof secret !== "string" || secret.length === 0) {
    return { ok: false, reason: "download-signing-not-set" };
  }
  if (road !== "stripe" && road !== "paypal") {
    return { ok: false, reason: "token-shape" };
  }
  if (typeof ref !== "string" || ref.length === 0) {
    return { ok: false, reason: "token-shape" };
  }
  const at = typeof now === "number" && now > 0
    ? Math.floor(now) : Math.floor(Date.now() / 1000);
  const payload = {
    v: 1,
    item: SPARKEPT_ITEM,
    file: SPARKEPT_FILE,
    road,
    ref,
    iat: at,
    exp: at + SPARKEPT_TOKEN_TTL_SECONDS,
  };
  const body = Buffer.from(JSON.stringify(payload), "utf8")
    .toString("base64url");
  return { ok: true, token: `${TOKEN_PREFIX}.${body}.${tokenSignature(secret, body)}` };
}

/** Reads a download token back. Every failure — bad
 *  shape, a turned secret, one altered character, a
 *  day past its own — is the same plain refusal; the
 *  seat learns nothing about which part failed. */
export function verifySparkeptDownloadToken(env, token, now) {
  const secret = env[SPARKEPT_DOWNLOAD_ENV.secret];
  if (typeof secret !== "string" || secret.length === 0) {
    return { ok: false, reason: "download-signing-not-set" };
  }
  if (typeof token !== "string") return refuse("token-refused");
  const parts = token.split(".");
  if (parts.length !== 3 || parts[0] !== TOKEN_PREFIX) {
    return refuse("token-refused");
  }
  const expected = Buffer.from(tokenSignature(secret, parts[1]));
  const given = Buffer.from(parts[2]);
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) {
    return refuse("token-refused");
  }
  let payload = null;
  try {
    payload = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8"));
  } catch { payload = null; }
  if (!payload || payload.v !== 1
      || payload.item !== SPARKEPT_ITEM
      || payload.file !== SPARKEPT_FILE
      || (payload.road !== "stripe" && payload.road !== "paypal")
      || typeof payload.ref !== "string" || payload.ref.length === 0
      || typeof payload.iat !== "number"
      || typeof payload.exp !== "number") {
    return refuse("token-refused");
  }
  const at = typeof now === "number" && now > 0
    ? Math.floor(now) : Math.floor(Date.now() / 1000);
  if (at >= payload.exp || payload.iat > at + 300) {
    return refuse("token-refused");
  }
  return {
    ok: true, file: payload.file,
    road: payload.road, ref: payload.ref,
  };
}

/** The link the download page carries: the download
 *  seat's pretty address on the site's origin, the
 *  token its only key. */
export function buildSparkeptDownloadLink({ siteOrigin, token }) {
  const origin = siteOrigin || "https://codexofreality.org";
  return `${origin}/sparkept/download`
    + `?token=${encodeURIComponent(token)}`;
}

/* ============================================================
 * THE PAYMENT PROOFS — a success return is a claim;
 * the processor's own record is the proof. Each
 * verifier reads the payment back through the
 * injected transport (the function's real transport
 * is fetch; proofs use a double), and every failure
 * is a named refusal, never an exception.
 * ============================================================ */

/** Stripe: the payment link's after-payment redirect
 *  carries the checkout session's id (the link's
 *  redirect address holds Stripe's own
 *  {CHECKOUT_SESSION_ID} placeholder — the paper
 *  names the exact address Aaron pastes). The session
 *  is read back from Stripe with the house's key.
 *  It earns a token only standing paid, at Sparkept's
 *  price, in USD — and if the session's metadata
 *  names an item, the item must be this one. */
export async function verifyStripePaymentReturn({ env, transport, sessionId }) {
  if (deployContext(env) !== "production") {
    return refuse("preview-context");
  }
  if (!present(env, STRIPE_ENV.secretKey)) {
    return refuse("card-road-not-connected");
  }
  if (typeof sessionId !== "string" || sessionId.length === 0) {
    return refuse("return-shape");
  }
  let res = null;
  try {
    res = await transport(
      "https://api.stripe.com/v1/checkout/sessions/"
        + encodeURIComponent(sessionId),
      {
        method: "GET",
        headers: { authorization: `Bearer ${env[STRIPE_ENV.secretKey]}` },
      });
  } catch {
    return refuse("payment-proof-failed");
  }
  const session = res && res.status === 200 ? res.json : null;
  if (!session || typeof session !== "object") {
    return refuse("payment-proof-failed");
  }
  if (session.payment_status !== "paid") {
    return refuse("payment-not-paid");
  }
  if (session.currency !== "usd"
      || session.amount_total !== SPARKEPT_PRICE_CENTS) {
    return refuse("payment-amount-mismatch");
  }
  const md = session.metadata || {};
  if (typeof md.item === "string" && md.item.length > 0
      && md.item !== SPARKEPT_ITEM) {
    return refuse("payment-not-this-sale");
  }
  return { ok: true, road: "stripe", ref: session.id || sessionId };
}

/** PayPal: the checkout's return address carries the
 *  order's id (PayPal's own `token` parameter). The
 *  order is read back from PayPal — an access token
 *  under the house's PayPal app credentials, then the
 *  order itself. It earns a token only standing
 *  completed, with a completed capture at Sparkept's
 *  price in USD. Until Aaron sets the credentials
 *  (his step, once the freeze clears), this road
 *  proves nothing and mints nothing. */
export async function verifyPaypalPaymentReturn({ env, transport, orderId }) {
  if (deployContext(env) !== "production") {
    return refuse("preview-context");
  }
  if (!present(env, SPARKEPT_DOWNLOAD_ENV.paypalClientId)
      || !present(env, SPARKEPT_DOWNLOAD_ENV.paypalClientSecret)) {
    return refuse("paypal-road-not-connected");
  }
  if (typeof orderId !== "string" || orderId.length === 0) {
    return refuse("return-shape");
  }
  const base = "https://api-m.paypal.com";
  let tokenRes = null;
  try {
    const basic = Buffer.from(
      `${env[SPARKEPT_DOWNLOAD_ENV.paypalClientId]}`
      + `:${env[SPARKEPT_DOWNLOAD_ENV.paypalClientSecret]}`,
      "utf8").toString("base64");
    tokenRes = await transport(`${base}/v1/oauth2/token`, {
      method: "POST",
      headers: {
        authorization: `Basic ${basic}`,
        "content-type": "application/x-www-form-urlencoded",
      },
      body: "grant_type=client_credentials",
    });
  } catch {
    return refuse("payment-proof-failed");
  }
  const accessToken = tokenRes && tokenRes.status === 200
    && tokenRes.json ? tokenRes.json.access_token : null;
  if (typeof accessToken !== "string" || accessToken.length === 0) {
    return refuse("payment-proof-failed");
  }
  let orderRes = null;
  try {
    orderRes = await transport(
      `${base}/v2/checkout/orders/${encodeURIComponent(orderId)}`,
      {
        method: "GET",
        headers: { authorization: `Bearer ${accessToken}` },
      });
  } catch {
    return refuse("payment-proof-failed");
  }
  const order = orderRes && orderRes.status === 200 ? orderRes.json : null;
  if (!order || typeof order !== "object") {
    return refuse("payment-proof-failed");
  }
  if (order.status !== "COMPLETED") {
    return refuse("payment-not-paid");
  }
  const units = Array.isArray(order.purchase_units)
    ? order.purchase_units : [];
  const captures = units.flatMap((unit) => {
    const payments = unit && unit.payments;
    return payments && Array.isArray(payments.captures)
      ? payments.captures : [];
  });
  const paid = captures.some((capture) => capture
    && capture.status === "COMPLETED"
    && capture.amount
    && capture.amount.value === SPARKEPT_PRICE_USD
    && capture.amount.currency_code === "USD");
  if (!paid) return refuse("payment-amount-mismatch");
  return { ok: true, road: "paypal", ref: order.id || orderId };
}
