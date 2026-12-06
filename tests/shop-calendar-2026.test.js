/*
 * The Pattern Calendar 2026–2027's road — Dec 6, 2026.
 *
 * Pattern Year 1 (April 17, 2026 to April 16, 2027),
 * the year now running, joins the shelf at half price
 * on Aaron's word: a clean $5, the same Edition 4
 * build, the same delivery road as the 2027–2028
 * calendar (tests/shop-calendar.test.js carries that
 * road's whole battery). What is proven here, all
 * with doubles (no key, no network, no charge):
 *  - the shelf record: the listing title in the
 *    standing form, 500 cents, "$5.00 USD", delivered
 *    by email like its sister;
 *  - the session a buy opens carries the record
 *    exactly, and a paid checkout at 500 resolves to
 *    an order while the sister's 999 against this
 *    item resolves to nothing;
 *  - the order sends EXACTLY ONE delivery email
 *    through the real mailer face, and the letter
 *    names THIS calendar (2026–2027), with a token
 *    that verifies for this item;
 *  - a gift of this calendar rides the gift road and
 *    its letter names this calendar too;
 *  - the download seat serves THIS file's exact
 *    bytes (SHA-256 pinned to the verified product)
 *    to this item's token, and the sister's token
 *    still serves only the sister's file; the file
 *    stands nowhere under docs/, and the bundle
 *    carries it.
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";

import {
  CALENDAR_ITEM_ID, SHOP_ITEMS, buildShopSessionForm,
  createCalendarDownloadToken, createShopCheckout,
  deliverCalendarForOrder, isCalendarItem,
  orderFromCheckoutCompleted, verifyCalendarDownloadToken,
} from "../netlify/functions/lib/shop-core.mjs";
import {
  clearDoubleOutbox, doubleOutbox,
} from "../netlify/functions/lib/accounts-mailer-transport-double.mjs";
import mailerHandler from "../netlify/functions/accounts-mailer.mjs";
import downloadHandler from "../netlify/functions/calendar-download.mjs";

/* The verified product: the Edition 4 build of
 * Pattern Year 1 — 17 pages, US Letter landscape,
 * 3,589,875 bytes, every page rendered and read
 * before it was shelved (Dec 6, 2026). The sold
 * bytes must be THESE bytes. */
const ITEM_ID = "pattern-calendar-2026-2027";
const PDF_SHA256 =
  "aa9ba778e455474aaff350b70dc85e0dddd0bc0e2cc2839245481e9909056551";
const PDF_BYTES = 3589875;

const LISTING_TITLE =
  "The Pattern Calendar 2026–2027 — A Printable Year of Thirteen Moons (PDF)";

const ENV = {
  STRIPE_SECRET_KEY: "sk_test_double",
  STRIPE_SHOP_WEBHOOK_SECRET: "<MASKED_SECRET_001>",
  ACCOUNTS_EMAIL_WEBHOOK:
    "https://codexofreality.org/.netlify/functions/accounts-mailer",
  ACCOUNTS_EMAIL_WEBHOOK_SECRET: "<MASKED_SECRET_002>",
};

const SUCCESS = "https://codexofreality.org/shop.html?order=calendar-placed";
const CANCEL = "https://codexofreality.org/shop.html?order=cancelled";

function recordingTransport(capture) {
  return async (url, options) => {
    capture.url = url;
    capture.options = options;
    return {
      status: 200,
      json: { id: "cs_test_cal26", url: "https://checkout.stripe.com/c/cs_test_cal26" },
    };
  };
}

function calendarEvent({
  amount = 500, email = "Buyer@Example.com", sid = "cs_test_cal26_1",
  gift = null,
} = {}) {
  return {
    type: "checkout.session.completed",
    data: {
      object: {
        id: sid, payment_status: "paid", currency: "usd",
        amount_total: amount,
        metadata: {
          item: ITEM_ID,
          ...(gift ? { gift_recipient: gift } : {}),
        },
        payment_method_types: ["card"],
        customer_details: { email },
      },
    },
  };
}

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

async function mailerFaceTransport(url, init) {
  const res = await mailerHandler(new Request(url, init));
  return { status: res.status };
}

test("the shelf record carries the listing title and the half price", () => {
  const row = SHOP_ITEMS[ITEM_ID];
  assert.equal(row.shelf, LISTING_TITLE);
  assert.equal(row.priceCents, 500);
  assert.equal(row.shelfPriceWords, "$5.00 USD");
  assert.equal(row.delivery, "email-download");
  assert.equal(isCalendarItem(ITEM_ID), true);
  assert.equal(isCalendarItem(CALENDAR_ITEM_ID), true);
  assert.equal(isCalendarItem("tensor-band"), false);
});

test("a session for the year now running is built from the record", () => {
  const built = buildShopSessionForm({
    item: ITEM_ID, successUrl: SUCCESS, cancelUrl: CANCEL,
  });
  assert.equal(built.ok, true);
  const form = built.form;
  assert.equal(form.get("mode"), "payment");
  assert.equal(form.get("allowed_payment_method_types[0]"), "card");
  assert.equal(form.get("allowed_payment_method_types[1]"), "cashapp");
  assert.equal(form.get("managed_payments[enabled]"), "false");
  assert.equal(
    form.get("line_items[0][price_data][product_data][name]"),
    LISTING_TITLE);
  assert.equal(form.get("line_items[0][price_data][unit_amount]"), "500");
  assert.equal(form.get("metadata[item]"), ITEM_ID);

  const capture = {};
  return createShopCheckout({
    env: ENV, transport: recordingTransport(capture),
    item: ITEM_ID, successUrl: SUCCESS, cancelUrl: CANCEL,
  }).then((session) => {
    assert.equal(session.ok, true);
    const body = new URLSearchParams(capture.options.body);
    assert.equal(body.get("line_items[0][price_data][unit_amount]"), "500");
    assert.equal(body.get("metadata[item]"), ITEM_ID);
  });
});

test("a paid checkout at $5 resolves; the sister's price does not", () => {
  const resolved = orderFromCheckoutCompleted(
    calendarEvent(), "2026-12-06T00:00:00.000Z");
  assert.equal(resolved.ok, true);
  assert.equal(resolved.order.item, ITEM_ID);
  assert.equal(resolved.order.shelf, LISTING_TITLE);
  assert.equal(resolved.order.amountTotalCents, 500);

  const wrongAmount = orderFromCheckoutCompleted(
    calendarEvent({ amount: 999 }), "2026-12-06T00:00:00.000Z");
  assert.equal(wrongAmount.ok, false);
  assert.equal(wrongAmount.reason, "order-amount-mismatch");
});

test("a token for this calendar names this calendar, and only whole", () => {
  const minted = createCalendarDownloadToken(ENV, {
    email: "Buyer@Example.com", sessionId: "cs_test_cal26_1", item: ITEM_ID,
  });
  assert.equal(minted.ok, true);
  const verdict = verifyCalendarDownloadToken(ENV, minted.token);
  assert.equal(verdict.ok, true);
  assert.equal(verdict.item, ITEM_ID);
  assert.equal(verdict.email, "buyer@example.com");

  // A token re-bodied to name the sister calendar
  // under this token's signature is a refusal: the
  // seat never serves one year's file on the other's
  // word.
  const parts = minted.token.split(".");
  const otherBody = Buffer.from(JSON.stringify({
    v: 1, item: CALENDAR_ITEM_ID,
    email: "buyer@example.com", sid: "cs_test_cal26_1",
  }), "utf8").toString("base64url");
  assert.equal(
    verifyCalendarDownloadToken(ENV, `cal1.${otherBody}.${parts[2]}`).ok,
    false);

  // A token minted for a piece that is not a
  // calendar is refused at the door.
  const band = createCalendarDownloadToken(ENV, {
    email: "buyer@example.com", sessionId: "cs_1", item: "tensor-band",
  });
  if (band.ok) {
    assert.equal(verifyCalendarDownloadToken(ENV, band.token).ok, false);
  }
});

test("a fresh order sends exactly one delivery email naming this year", async () => {
  await withMailerFace(async () => {
    const event = calendarEvent();
    const resolved = orderFromCheckoutCompleted(
      event, "2026-12-06T00:00:00.000Z");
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
    assert.equal(
      message.subject,
      "Your Pattern Calendar 2026–2027 — its download link");
    const linkMatch = message.text.match(
      /https:\/\/codexofreality\.org\/\.netlify\/functions\/calendar-download\?token=\S+/);
    assert.ok(linkMatch, "the message carries the download link");
    const token = new URL(linkMatch[0]).searchParams.get("token");
    const verdict = verifyCalendarDownloadToken(ENV, token);
    assert.equal(verdict.ok, true);
    assert.equal(verdict.item, ITEM_ID);
    assert.equal(verdict.sessionId, "cs_test_cal26_1");
  });
});

test("a gift of this calendar goes to its recipient, named by year", async () => {
  await withMailerFace(async () => {
    const built = buildShopSessionForm({
      item: ITEM_ID, successUrl: SUCCESS, cancelUrl: CANCEL,
      giftRecipient: "Friend@Example.com",
    });
    assert.equal(built.ok, true);
    assert.equal(built.form.get("metadata[gift_recipient]"), "friend@example.com");

    const event = calendarEvent({ gift: "friend@example.com" });
    const resolved = orderFromCheckoutCompleted(
      event, "2026-12-06T00:00:00.000Z");
    assert.equal(resolved.ok, true);
    const delivery = await deliverCalendarForOrder({
      env: ENV, transport: mailerFaceTransport, event,
      order: resolved.order, already: false,
      siteOrigin: "https://codexofreality.org",
    });
    assert.equal(delivery.delivery, "sent");
    const outbox = doubleOutbox();
    assert.equal(outbox.length, 1);
    assert.equal(outbox[0].to, "friend@example.com");
    assert.equal(
      outbox[0].subject,
      "A Pattern Calendar 2026–2027 — sent to you as a gift");
  });
});

test("the download seat serves this file to this token, the sister's to hers", async () => {
  const saved = process.env.STRIPE_SHOP_WEBHOOK_SECRET;
  process.env.STRIPE_SHOP_WEBHOOK_SECRET =
    ENV.STRIPE_SHOP_WEBHOOK_SECRET;
  try {
    const minted = createCalendarDownloadToken(ENV, {
      email: "buyer@example.com", sessionId: "cs_test_cal26_1", item: ITEM_ID,
    });
    const okRes = await downloadHandler(new Request(
      `https://codexofreality.org/.netlify/functions/calendar-download?token=${minted.token}`));
    assert.equal(okRes.status, 200);
    assert.equal(okRes.headers.get("content-type"), "application/pdf");
    assert.match(
      okRes.headers.get("content-disposition"),
      /pattern-calendar-2026-2027\.pdf/);
    const bytes = Buffer.from(await okRes.arrayBuffer());
    assert.equal(bytes.length, PDF_BYTES);
    assert.equal(
      createHash("sha256").update(bytes).digest("hex"), PDF_SHA256);

    const sister = createCalendarDownloadToken(ENV, {
      email: "buyer@example.com", sessionId: "cs_test_cal_1",
    });
    const sisterRes = await downloadHandler(new Request(
      `https://codexofreality.org/.netlify/functions/calendar-download?token=${sister.token}`));
    assert.equal(sisterRes.status, 200);
    assert.match(
      sisterRes.headers.get("content-disposition"),
      /pattern-calendar-2027-2028\.pdf/);
    const sisterBytes = Buffer.from(await sisterRes.arrayBuffer());
    assert.notEqual(
      createHash("sha256").update(sisterBytes).digest("hex"), PDF_SHA256);

    const noToken = await downloadHandler(new Request(
      "https://codexofreality.org/.netlify/functions/calendar-download"));
    assert.equal(noToken.status, 403);
  } finally {
    if (saved === undefined) delete process.env.STRIPE_SHOP_WEBHOOK_SECRET;
    else process.env.STRIPE_SHOP_WEBHOOK_SECRET = saved;
  }
});

test("the sold file stands nowhere public, and the bundle carries it", () => {
  assert.equal(
    existsSync(new URL("../docs/pattern-calendar-2026-2027.pdf", import.meta.url)),
    false);
  const bundled = readFileSync(
    new URL(
      "../netlify/functions/lib/assets/pattern-calendar-2026-2027.pdf",
      import.meta.url));
  assert.equal(bundled.length, PDF_BYTES);
  assert.equal(
    createHash("sha256").update(bundled).digest("hex"), PDF_SHA256);
  const toml = readFileSync(
    new URL("../netlify.toml", import.meta.url), "utf8");
  assert.ok(toml.includes(
    "netlify/functions/lib/assets/pattern-calendar-2026-2027.pdf"));
});
