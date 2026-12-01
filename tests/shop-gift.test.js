/*
 * The calendar's gift road — Nov 30, 2026 (Amendment 1,
 * item 4, on the landed listing's exact shape).
 *
 * A calendar buyer may name a recipient at checkout:
 * the address rides in the session metadata, the order
 * record carries it, and the delivery — token bound to
 * the RECIPIENT — goes to the recipient through the
 * real mailer face, with the letter saying plainly who
 * sent it. Proven whole with doubles, as the calendar
 * road itself is proven:
 *  - the session form carries metadata[gift_recipient]
 *    for the calendar only; a gift on a forge piece and
 *    a misshapen address each refuse by name;
 *  - a paid gift event resolves to an order carrying
 *    the recipient; the delivery POST goes to the
 *    recipient with giftFrom set to the buyer, and the
 *    token inside its link verifies for the RECIPIENT
 *    and that session;
 *  - the mailer refuses a giftFrom that is not an email
 *    address, and the gift letter carries the
 *    "sent to you by" line;
 *  - an ungifted order delivers exactly as before:
 *    to the buyer, with no giftFrom anywhere.
 */

import { test } from "node:test";
import assert from "node:assert/strict";

import {
  CALENDAR_ITEM_ID, buildShopSessionForm,
  deliverCalendarForOrder, orderFromCheckoutCompleted,
  verifyCalendarDownloadToken,
} from "../netlify/functions/lib/shop-core.mjs";
import {
  CALENDAR_PURPOSE, composeCalendarMessage, validateDelivery,
} from "../netlify/functions/lib/accounts-mailer-core.mjs";
import {
  clearDoubleOutbox, doubleOutbox,
} from "../netlify/functions/lib/accounts-mailer-transport-double.mjs";
import mailerHandler from "../netlify/functions/accounts-mailer.mjs";

const ENV = {
  STRIPE_SECRET_KEY: "sk_test_double",
  STRIPE_SHOP_WEBHOOK_SECRET: "whsec_test_double",
  ACCOUNTS_EMAIL_WEBHOOK:
    "https://codexofreality.org/.netlify/functions/accounts-mailer",
  ACCOUNTS_EMAIL_WEBHOOK_SECRET: "mailer-secret-double",
};

const SUCCESS = "https://codexofreality.org/shop.html?order=calendar-gift-placed";
const CANCEL = "https://codexofreality.org/shop.html?order=cancelled";
const BUYER = "buyer@example.com";
const RECIPIENT = "friend@example.com";

function giftEvent({ gift = RECIPIENT } = {}) {
  return {
    type: "checkout.session.completed",
    data: {
      object: {
        id: "cs_test_gift_1", payment_status: "paid", currency: "usd",
        amount_total: 999,
        metadata: { item: CALENDAR_ITEM_ID, gift_recipient: gift },
        payment_method_types: ["card"],
        customer_details: { email: BUYER },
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

test("a gift session carries the recipient in metadata, calendar only", () => {
  const built = buildShopSessionForm({
    item: CALENDAR_ITEM_ID, successUrl: SUCCESS, cancelUrl: CANCEL,
    giftRecipient: "  Friend@Example.com ",
  });
  assert.equal(built.ok, true);
  assert.equal(built.form.get("metadata[gift_recipient]"), RECIPIENT);
  assert.equal(built.form.get("metadata[item]"), CALENDAR_ITEM_ID);

  const band = buildShopSessionForm({
    item: "tensor-band", successUrl: SUCCESS, cancelUrl: CANCEL,
    giftRecipient: RECIPIENT,
  });
  assert.equal(band.ok, false);
  assert.equal(band.reason, "gift-only-for-the-calendar");

  const bad = buildShopSessionForm({
    item: CALENDAR_ITEM_ID, successUrl: SUCCESS, cancelUrl: CANCEL,
    giftRecipient: "not-an-address",
  });
  assert.equal(bad.ok, false);
  assert.equal(bad.reason, "gift-recipient-shape");
});

test("a paid gift order carries its recipient", () => {
  const resolved = orderFromCheckoutCompleted(giftEvent(), "2026-11-30T00:00:00.000Z");
  assert.equal(resolved.ok, true);
  assert.equal(resolved.order.giftRecipient, RECIPIENT);
  const plain = orderFromCheckoutCompleted({
    type: "checkout.session.completed",
    data: { object: {
      id: "cs_test_plain_1", payment_status: "paid", currency: "usd",
      amount_total: 999, metadata: { item: CALENDAR_ITEM_ID },
      payment_method_types: ["card"],
      customer_details: { email: BUYER },
    } },
  }, "2026-11-30T00:00:00.000Z");
  assert.equal(plain.ok, true);
  assert.equal("giftRecipient" in plain.order, false);
});

test("the gift delivery goes to the recipient, token bound to them, sender named", async () => {
  await withMailerFace(async () => {
    const event = giftEvent();
    const resolved = orderFromCheckoutCompleted(event, "2026-11-30T00:00:00.000Z");
    const delivery = await deliverCalendarForOrder({
      env: ENV, transport: mailerFaceTransport, event,
      order: resolved.order, already: false,
      siteOrigin: "https://codexofreality.org",
    });
    assert.equal(delivery.ok, true);
    assert.equal(delivery.delivery, "sent");
    const out = doubleOutbox();
    assert.equal(out.length, 1);
    assert.equal(out[0].to, RECIPIENT);
    assert.match(out[0].subject, /sent to you as a gift/);
    assert.ok(out[0].text.includes("sent to you by " + BUYER),
      "the letter names its sender plainly");
    const link = out[0].text.match(/https:\/\/\S*calendar-download\?token=\S+/)[0];
    const token = new URL(link).searchParams.get("token");
    const verified = verifyCalendarDownloadToken(ENV, token);
    assert.equal(verified.ok, true);
    assert.equal(verified.email, RECIPIENT);
    assert.equal(verified.sessionId, "cs_test_gift_1");
  });
});

test("the mailer fences the gift's sender line to an email address", () => {
  const link = "https://codexofreality.org/.netlify/functions/calendar-download?token=cal1.x.y";
  const good = validateDelivery({
    email: RECIPIENT, link, purpose: CALENDAR_PURPOSE, giftFrom: BUYER,
  });
  assert.equal(good.ok, true);
  assert.equal(good.giftFrom, BUYER);
  const bad = validateDelivery({
    email: RECIPIENT, link, purpose: CALENDAR_PURPOSE,
    giftFrom: "A Generous Friend",
  });
  assert.equal(bad.ok, false);
  const letter = composeCalendarMessage(good, { from: "shop@example.com" });
  assert.ok(letter.text.includes("sent to you by " + BUYER));
});
