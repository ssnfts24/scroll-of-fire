"use strict";
/*
 * Step 0 (Dec 12, 2026): the till's store name. The Stripe
 * webhook composed its Blobs store as "spatt-shops" while
 * the gate and the serve road keep everything in
 * "spatt-hosted" — so a first real sale would have granted
 * nothing: the attach would have written to a store no
 * road reads. Pinned here against the REAL webhook entry:
 * the platform's Blobs module is doubled (tests/fixtures/
 * blobs-double.mjs, seated by blobs-loader.mjs) so the
 * name the wrapper asks for is captured as it is asked,
 * and a properly signed checkout event is driven through
 * the handler whole — the grant must land in the
 * "spatt-hosted" keeping, on the standing shop's record.
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { register } from "node:module";

register("./fixtures/blobs-loader.mjs", import.meta.url);

const { __testState } = await import("./fixtures/blobs-double.mjs");
const handler = (await import("../netlify/functions/spatt-stripe-webhook.mjs")).default;
const { backing, storeNames } = __testState;

const SECRET = "whsec_step0_fixture";
process.env.STRIPE_SPATT_WEBHOOK_SECRET = SECRET;

function signedRequest(event) {
  const rawBody = JSON.stringify(event);
  const t = Math.floor(Date.now() / 1000);
  const sig = crypto.createHmac("sha256", SECRET).update(t + "." + rawBody).digest("hex");
  return new Request("https://codexofreality.org/.netlify/functions/spatt-stripe-webhook", {
    method: "POST",
    headers: { "stripe-signature": "t=" + t + ",v1=" + sig, "content-type": "application/json" },
    body: rawBody,
  });
}

test("a signed paid checkout grants into the spatt-hosted store the gate keeps", async () => {
  backing.set("shop:martas-pottery", JSON.stringify({
    slug: "martas-pottery", standing: true, keyHash: "fixture", keeping: null,
  }));
  const event = {
    type: "checkout.session.completed",
    data: {
      object: {
        payment_status: "paid",
        metadata: { spatt_shop: "martas-pottery", spatt_piece: "the-grand-arrival" },
      },
    },
  };
  const res = await handler(signedRequest(event));
  const json = await res.json();
  assert.equal(res.status, 200);
  assert.equal(json.ok, true);
  assert.equal(json.granted, true, "the paid piece is granted");

  assert.ok(storeNames.length >= 1, "the wrapper composed its store");
  assert.ok(storeNames.every((n) => n === "spatt-hosted"),
    "every store the webhook composes is spatt-hosted; got: " + storeNames.join(", "));
  assert.ok(!storeNames.includes("spatt-shops"), "the old, unread store name is never composed");

  const rec = JSON.parse(backing.get("shop:martas-pottery"));
  assert.ok(
    (rec.keeping.dressingOwned || []).some((o) => o.id === "the-grand-arrival" && o.origin === "purchased"),
    "the piece stands attached on the shop's record in the gate's own store"
  );
});

test("an unverifiable event grants nothing", async () => {
  const before = backing.get("shop:martas-pottery");
  const req = new Request("https://codexofreality.org/.netlify/functions/spatt-stripe-webhook", {
    method: "POST",
    headers: { "stripe-signature": "t=" + Math.floor(Date.now() / 1000) + ",v1=" + "0".repeat(64), "content-type": "application/json" },
    body: JSON.stringify({ type: "checkout.session.completed", data: { object: { payment_status: "paid", metadata: { spatt_shop: "martas-pottery", spatt_piece: "the-turning" } } } }),
  });
  const res = await handler(req);
  assert.equal(res.status, 400);
  assert.equal(backing.get("shop:martas-pottery"), before, "the record did not move");
});
