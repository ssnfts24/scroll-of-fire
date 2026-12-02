/*
 * The Pattern Calendar's road, whole — Nov 30, 2026.
 *
 * The calendar stands on the shop shelf as a buyable
 * item at its SET price ($9.99, the selling pack §4),
 * and it is DELIVERED, not shipped: a paid order sends
 * the buyer one email through the door's mailer,
 * carrying a token-gated download link, and the
 * download seat serves the exact sold PDF only to a
 * token that verifies.
 *
 * What is proven, all with doubles (no key, no
 * network, no charge):
 *  - the session a calendar buy opens carries the
 *    shelf record exactly — mode payment, card and
 *    Cash App Pay, managed payments off (the standing
 *    post-#438 shape), the listing title (§2) as the
 *    product name, 999 cents, the item named in
 *    metadata;
 *  - a paid, completed checkout for the calendar
 *    resolves to an order at the record's amount, and
 *    a wrong amount resolves to nothing;
 *  - that order triggers EXACTLY ONE delivery email,
 *    through the real mailer function face standing on
 *    its double transport, addressed to the buyer
 *    Stripe reported, carrying a link whose token
 *    verifies for that buyer and that session — and a
 *    re-delivered event, a Band order, and a session
 *    with no buyer email each send nothing;
 *  - the mailer's fence holds the calendar purpose to
 *    its own seat: a stranger's link, an off-origin
 *    link, or a tokenless link is refused;
 *  - the download seat serves the sold file's exact
 *    bytes (SHA-256 pinned to the verified product)
 *    to a verifying token, and refuses — the same
 *    plain refusal — a missing, tampered, or
 *    foreign-signed token; the file stands nowhere
 *    under docs/.
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";

import {
  CALENDAR_ITEM_ID, SHOP_ITEMS, buildShopSessionForm,
  buyerEmailFromCheckoutCompleted, createCalendarDownloadToken,
  createShopCheckout, deliverCalendarForOrder,
  orderFromCheckoutCompleted, verifyCalendarDownloadToken,
} from "../netlify/functions/lib/shop-core.mjs";
import {
  CALENDAR_PURPOSE, composeCalendarMessage, validateDelivery,
} from "../netlify/functions/lib/accounts-mailer-core.mjs";
import {
  clearDoubleOutbox, doubleOutbox,
} from "../netlify/functions/lib/accounts-mailer-transport-double.mjs";
import mailerHandler from "../netlify/functions/accounts-mailer.mjs";
import downloadHandler from "../netlify/functions/calendar-download.mjs";

/* The verified product: Edition 4 (one page per Moon,
 * each Moon whole on its own page with its own picture) —
 * 17 pages, 3,589,578 bytes, this hash. The sold bytes
 * must be THESE bytes. */
const SOLD_PDF_SHA256 =
  "d470b779115843c3beab71523861eb9a12413374b27ad90ff18dfe53dd4fadfa";
const SOLD_PDF_BYTES = 3589578;

const LISTING_TITLE =
  "The Pattern Calendar 2027–2028 — A Printable Year of Thirteen Moons (PDF)";

const ENV = {
  STRIPE_SECRET_KEY: "sk_test_double",
  STRIPE_SHOP_WEBHOOK_SECRET: "whsec_shop_double",
  ACCOUNTS_EMAIL_WEBHOOK:
    "https://codexofreality.org/.netlify/functions/accounts-mailer",
  ACCOUNTS_EMAIL_WEBHOOK_SECRET: "mailer-double-secret",
};

const SUCCESS = "https://codexofreality.org/shop.html?order=calendar-placed";
const CANCEL = "https://codexofreality.org/shop.html?order=cancelled";

function recordingTransport(capture) {
  return async (url, options) => {
    capture.url = url;
    capture.options = options;
    return {
      status: 200,
      json: { id: "cs_test_cal", url: "https://checkout.stripe.com/c/cs_test_cal" },
    };
  };
}

function calendarEvent({
  amount = 999, email = "Buyer@Example.com", sid = "cs_test_cal_1",
} = {}) {
  return {
    type: "checkout.session.completed",
    data: {
      object: {
        id: sid, payment_status: "paid", currency: "usd",
        amount_total: amount,
        metadata: { item: CALENDAR_ITEM_ID },
        payment_method_types: ["card"],
        customer_details: { email },
      },
    },
  };
}

function bandEvent() {
  return {
    type: "checkout.session.completed",
    data: {
      object: {
        id: "cs_test_band_1", payment_status: "paid", currency: "usd",
        amount_total: 4444,
        metadata: { item: "tensor-band" },
        payment_method_types: ["cashapp"],
        customer_details: { email: "band.buyer@example.com" },
      },
    },
  };
}

/* Stands the mailer function face on its double
 * transport for the length of one proof, exactly as
 * the gate-g mailer proofs stand it. */
async function withMailerFace(fn) {
  const names = [
    "ACCOUNTS_MAILER_TRANSPORT", "ACCOUNTS_EMAIL_WEBHOOK_SECRET",
    "ACCOUNTS_EMAIL_WEBHOOK", "SITE_URL",
  ];
  const saved = {};
  for (const name of names) saved[name] = process.env[name];
  process.env.ACCOUNTS_MAILER_TRANSPORT = "double";
  process.env.ACCOUNTS_EMAIL_WEBHOOK_SECRET =
    ENV.ACCOUNTS_EMAIL_WEBHOOK_SECRET;
  process.env.ACCOUNTS_EMAIL_WEBHOOK = ENV.ACCOUNTS_EMAIL_WEBHOOK;
  delete process.env.SITE_URL;
  clearDoubleOutbox();
  try {
    return await fn();
  } finally {
    for (const name of names) {
      if (saved[name] === undefined) delete process.env[name];
      else process.env[name] = saved[name];
    }
  }
}

/* A transport that carries the shop's delivery POST
 * into the real mailer face, the way fetch carries it
 * on the live site. */
async function mailerFaceTransport(url, init) {
  const res = await mailerHandler(new Request(url, init));
  return { status: res.status };
}

test("the shelf record carries the listing title and the set price", () => {
  const row = SHOP_ITEMS[CALENDAR_ITEM_ID];
  assert.equal(row.shelf, LISTING_TITLE);
  assert.equal(row.priceCents, 999);
  assert.equal(row.shelfPriceWords, "$9.99 USD");
  assert.equal(row.delivery, "email-download");
});

test("a calendar session is built from the record, in the standing shape", () => {
  const built = buildShopSessionForm({
    item: CALENDAR_ITEM_ID, successUrl: SUCCESS, cancelUrl: CANCEL,
  });
  assert.equal(built.ok, true);
  const form = built.form;
  assert.equal(form.get("mode"), "payment");
  assert.equal(form.get("allowed_payment_method_types[0]"), "card");
  assert.equal(form.get("allowed_payment_method_types[1]"), "cashapp");
  assert.equal(form.get("payment_method_types[0]"), null);
  assert.equal(form.get("managed_payments[enabled]"), "false");
  assert.equal(form.get("line_items[0][price_data][currency]"), "usd");
  assert.equal(
    form.get("line_items[0][price_data][product_data][name]"),
    LISTING_TITLE);
  assert.equal(form.get("line_items[0][price_data][unit_amount]"), "999");
  assert.equal(form.get("line_items[0][quantity]"), "1");
  assert.equal(form.get("metadata[item]"), CALENDAR_ITEM_ID);
  assert.equal(form.get("success_url"), SUCCESS);
  assert.equal(form.get("cancel_url"), CANCEL);
});

test("a calendar checkout opens through the till like any shelf piece", async () => {
  const capture = {};
  const session = await createShopCheckout({
    env: ENV, transport: recordingTransport(capture),
    item: CALENDAR_ITEM_ID, successUrl: SUCCESS, cancelUrl: CANCEL,
  });
  assert.equal(session.ok, true);
  assert.equal(session.url, "https://checkout.stripe.com/c/cs_test_cal");
  assert.equal(capture.url, "https://api.stripe.com/v1/checkout/sessions");
  const body = new URLSearchParams(capture.options.body);
  assert.equal(body.get("line_items[0][price_data][unit_amount]"), "999");
  assert.equal(body.get("metadata[item]"), CALENDAR_ITEM_ID);
});

test("a paid calendar checkout resolves to an order at the record's amount", () => {
  const resolved = orderFromCheckoutCompleted(
    calendarEvent(), "2026-11-30T00:00:00.000Z");
  assert.equal(resolved.ok, true);
  assert.equal(resolved.order.item, CALENDAR_ITEM_ID);
  assert.equal(resolved.order.shelf, LISTING_TITLE);
  assert.equal(resolved.order.amountTotalCents, 999);
  assert.equal(resolved.order.sessionId, "cs_test_cal_1");

  const wrongAmount = orderFromCheckoutCompleted(
    calendarEvent({ amount: 1000 }), "2026-11-30T00:00:00.000Z");
  assert.equal(wrongAmount.ok, false);
  assert.equal(wrongAmount.reason, "order-amount-mismatch");

  const band = orderFromCheckoutCompleted(
    bandEvent(), "2026-11-30T00:00:00.000Z");
  assert.equal(band.ok, true);
  assert.equal(band.order.item, "tensor-band");
  assert.equal(band.order.amountTotalCents, 4444);
});

test("the buyer's email is read from the session Stripe reports", () => {
  assert.equal(
    buyerEmailFromCheckoutCompleted(calendarEvent()),
    "buyer@example.com");
  const fallback = calendarEvent({ email: "" });
  fallback.data.object.customer_details = {};
  fallback.data.object.customer_email = "Second@Example.com";
  assert.equal(buyerEmailFromCheckoutCompleted(fallback), "second@example.com");
  const none = calendarEvent({ email: "" });
  none.data.object.customer_details = {};
  assert.equal(buyerEmailFromCheckoutCompleted(none), null);
});

test("a download token verifies for its buyer, and only whole", () => {
  const minted = createCalendarDownloadToken(ENV, {
    email: "Buyer@Example.com", sessionId: "cs_test_cal_1",
  });
  assert.equal(minted.ok, true);
  const verdict = verifyCalendarDownloadToken(ENV, minted.token);
  assert.equal(verdict.ok, true);
  assert.equal(verdict.email, "buyer@example.com");
  assert.equal(verdict.sessionId, "cs_test_cal_1");
  assert.equal(verdict.item, CALENDAR_ITEM_ID);

  // One altered character anywhere is a refusal.
  const tampered = minted.token.slice(0, -1)
    + (minted.token.endsWith("A") ? "B" : "A");
  assert.equal(verifyCalendarDownloadToken(ENV, tampered).ok, false);

  // A token re-bodied for another buyer under the
  // first token's signature is a refusal.
  const parts = minted.token.split(".");
  const otherBody = Buffer.from(JSON.stringify({
    v: 1, item: CALENDAR_ITEM_ID,
    email: "stranger@example.com", sid: "cs_test_cal_1",
  }), "utf8").toString("base64url");
  assert.equal(
    verifyCalendarDownloadToken(ENV, `cal1.${otherBody}.${parts[2]}`).ok,
    false);

  // A token signed under another secret is a refusal,
  // and with no secret standing nothing is minted.
  const foreign = createCalendarDownloadToken(
    { ...ENV, STRIPE_SHOP_WEBHOOK_SECRET: "whsec_other" },
    { email: "buyer@example.com", sessionId: "cs_test_cal_1" });
  assert.equal(verifyCalendarDownloadToken(ENV, foreign.token).ok, false);
  assert.equal(
    createCalendarDownloadToken({}, { email: "a@b.co", sessionId: "cs_1" }).ok,
    false);
  assert.equal(verifyCalendarDownloadToken({}, minted.token).ok, false);
  assert.equal(verifyCalendarDownloadToken(ENV, null).ok, false);
  assert.equal(verifyCalendarDownloadToken(ENV, "cal1..").ok, false);
});

test("a fresh calendar order sends exactly one delivery email, through the mailer face", async () => {
  await withMailerFace(async () => {
    const event = calendarEvent();
    const resolved = orderFromCheckoutCompleted(
      event, "2026-11-30T00:00:00.000Z");
    const delivery = await deliverCalendarForOrder({
      env: ENV, transport: mailerFaceTransport, event,
      order: resolved.order, already: false,
      siteOrigin: "https://codexofreality.org",
    });
    assert.equal(delivery.ok, true);
    assert.equal(delivery.delivery, "sent");

    const outbox = doubleOutbox();
    assert.equal(outbox.length, 1);
    const message = outbox[0];
    assert.equal(message.to, "buyer@example.com");
    assert.match(message.subject, /Pattern Calendar 2027–2028/);
    const linkMatch = message.text.match(
      /https:\/\/codexofreality\.org\/\.netlify\/functions\/calendar-download\?token=\S+/);
    assert.ok(linkMatch, "the message carries the download link");
    const token = new URL(linkMatch[0]).searchParams.get("token");
    const verdict = verifyCalendarDownloadToken(ENV, token);
    assert.equal(verdict.ok, true);
    assert.equal(verdict.email, "buyer@example.com");
    assert.equal(verdict.sessionId, "cs_test_cal_1");
  });
});

test("no second email: a standing order, a Band order, a missing buyer", async () => {
  await withMailerFace(async () => {
    const event = calendarEvent();
    const resolved = orderFromCheckoutCompleted(
      event, "2026-11-30T00:00:00.000Z");

    const again = await deliverCalendarForOrder({
      env: ENV, transport: mailerFaceTransport, event,
      order: resolved.order, already: true,
      siteOrigin: "https://codexofreality.org",
    });
    assert.equal(again.ok, true);
    assert.equal(again.delivery, "already-standing");

    const band = orderFromCheckoutCompleted(
      bandEvent(), "2026-11-30T00:00:00.000Z");
    const bandDelivery = await deliverCalendarForOrder({
      env: ENV, transport: mailerFaceTransport, event: bandEvent(),
      order: band.order, already: false,
      siteOrigin: "https://codexofreality.org",
    });
    assert.equal(bandDelivery.delivery, "not-owed");

    const noEmail = calendarEvent({ email: "" });
    noEmail.data.object.customer_details = {};
    const owed = await deliverCalendarForOrder({
      env: ENV, transport: mailerFaceTransport, event: noEmail,
      order: resolved.order, already: false,
      siteOrigin: "https://codexofreality.org",
    });
    assert.equal(owed.ok, false);
    assert.equal(owed.delivery, "owed");
    assert.equal(owed.reason, "buyer-email-missing");

    assert.equal(doubleOutbox().length, 0);
  });
});

test("an unstanding mailer leaves the delivery owed, named", async () => {
  const event = calendarEvent();
  const resolved = orderFromCheckoutCompleted(
    event, "2026-11-30T00:00:00.000Z");
  const noMailerEnv = { ...ENV };
  delete noMailerEnv.ACCOUNTS_EMAIL_WEBHOOK;
  const owed = await deliverCalendarForOrder({
    env: noMailerEnv,
    transport: async () => { throw new Error("must not be called"); },
    event, order: resolved.order, already: false,
    siteOrigin: "https://codexofreality.org",
  });
  assert.equal(owed.ok, false);
  assert.equal(owed.reason, "no-mailer");

  const refused = await deliverCalendarForOrder({
    env: ENV, transport: async () => ({ status: 502 }),
    event, order: resolved.order, already: false,
    siteOrigin: "https://codexofreality.org",
  });
  assert.equal(refused.ok, false);
  assert.equal(refused.reason, "mailer-refused");
});

test("the mailer fence holds the calendar purpose to its own seat", () => {
  const minted = createCalendarDownloadToken(ENV, {
    email: "buyer@example.com", sessionId: "cs_test_cal_1",
  });
  const goodLink = "https://codexofreality.org"
    + `/.netlify/functions/calendar-download?token=${minted.token}`;
  const good = validateDelivery(
    { email: "Buyer@Example.com", link: goodLink, purpose: CALENDAR_PURPOSE },
    { siteUrl: "https://codexofreality.org" });
  assert.equal(good.ok, true);
  assert.equal(good.email, "buyer@example.com");
  assert.equal(good.purpose, "codex-calendar-delivery");

  for (const link of [
    `https://stranger.example/.netlify/functions/calendar-download?token=${minted.token}`,
    "https://codexofreality.org/account.html?signin=abc",
    "https://codexofreality.org/.netlify/functions/calendar-download",
    "https://codexofreality.org/.netlify/functions/calendar-download?other=1",
  ]) {
    const refused = validateDelivery(
      { email: "buyer@example.com", link, purpose: CALENDAR_PURPOSE },
      { siteUrl: "https://codexofreality.org" });
    assert.equal(refused.ok, false, `refused: ${link}`);
    assert.equal(refused.reason, "link-refused");
  }

  const message = composeCalendarMessage(
    { email: "buyer@example.com", link: goodLink, purpose: CALENDAR_PURPOSE },
    { from: "shop@example.com" });
  assert.equal(message.to, "buyer@example.com");
  assert.ok(message.text.includes(goodLink));
  assert.match(message.text, /it's yours/);
});

test("the download seat serves the sold bytes to a verifying token only", async () => {
  const saved = process.env.STRIPE_SHOP_WEBHOOK_SECRET;
  process.env.STRIPE_SHOP_WEBHOOK_SECRET =
    ENV.STRIPE_SHOP_WEBHOOK_SECRET;
  try {
    const minted = createCalendarDownloadToken(ENV, {
      email: "buyer@example.com", sessionId: "cs_test_cal_1",
    });
    const okRes = await downloadHandler(new Request(
      `https://codexofreality.org/.netlify/functions/calendar-download?token=${minted.token}`));
    assert.equal(okRes.status, 200);
    assert.equal(okRes.headers.get("content-type"), "application/pdf");
    const bytes = Buffer.from(await okRes.arrayBuffer());
    assert.equal(bytes.length, SOLD_PDF_BYTES);
    assert.equal(
      createHash("sha256").update(bytes).digest("hex"), SOLD_PDF_SHA256);

    const noToken = await downloadHandler(new Request(
      "https://codexofreality.org/.netlify/functions/calendar-download"));
    assert.equal(noToken.status, 403);

    const tampered = minted.token.slice(0, -1)
      + (minted.token.endsWith("A") ? "B" : "A");
    const badRes = await downloadHandler(new Request(
      `https://codexofreality.org/.netlify/functions/calendar-download?token=${tampered}`));
    assert.equal(badRes.status, 403);

    const post = await downloadHandler(new Request(
      `https://codexofreality.org/.netlify/functions/calendar-download?token=${minted.token}`,
      { method: "POST" }));
    assert.equal(post.status, 405);
  } finally {
    if (saved === undefined) delete process.env.STRIPE_SHOP_WEBHOOK_SECRET;
    else process.env.STRIPE_SHOP_WEBHOOK_SECRET = saved;
  }
});

test("the sold file stands nowhere public, and the bundle carries it", () => {
  assert.equal(
    existsSync(new URL("../docs/pattern-calendar-2027-2028.pdf", import.meta.url)),
    false);
  const bundled = readFileSync(
    new URL(
      "../netlify/functions/lib/assets/pattern-calendar-2027-2028.pdf",
      import.meta.url));
  assert.equal(bundled.length, SOLD_PDF_BYTES);
  assert.equal(
    createHash("sha256").update(bundled).digest("hex"), SOLD_PDF_SHA256);
  const toml = readFileSync(
    new URL("../netlify.toml", import.meta.url), "utf8");
  assert.ok(toml.includes(
    "netlify/functions/lib/assets/pattern-calendar-2027-2028.pdf"));
});
