/*
 * The SPATT suggestion road (v10.3, Dec 8, 2026): the Shop
 * Spark may send ONE kind of mail through the house mailer —
 * an improvement suggestion for a shop, to the shop's own
 * email. The fences proven here:
 *
 *   the mailer takes the new purpose and no other shape: the
 *   shop name is a single fenced line, the suggestion text is
 *   bounded, the address must be an email's shape, and the
 *   composed message carries the suggestion whole under a
 *   subject that names the shop;
 *
 *   the gate sends only for a claimed shop, only with the
 *   shop's own publish key, and only to the email standing in
 *   the gate's OWN keeping of the shop's record (the client's
 *   word for a destination is never read); a shop whose
 *   keeping holds no email is refused by name;
 *
 *   every sending is written twice: the gate's log line and
 *   the shop's sent list, and the same words never travel
 *   twice; the road is an occasion, not a drip (five sendings
 *   in a day at the most);
 *
 *   when the mail road is not standing, the gate answers
 *   honestly, sends nothing, and keeps nothing as sent.
 */

import { test } from "node:test";
import assert from "node:assert/strict";

const mailerCore = await import("../netlify/functions/lib/accounts-mailer-core.mjs");
const { SUGGESTION_PURPOSE, validateDelivery, composeSuggestionMessage } = mailerCore;
const hostCore = await import("../netlify/functions/lib/spatt-host-core.mjs");
const { createSpattDouble } = await import("../netlify/functions/lib/spatt-host-store-double.mjs");

const AT = "2026-12-08T18:30:00.000Z";
const KEY = "test-publish-key-not-a-credential";
const SHOP_EMAIL = "marta@example.com";
const SUGGESTION = "Hello from Fael, the Shop Spark of Marta's Pottery, writing from SPATT.\n\nLooking over the shop as it stands, I found this: Blue Mug stands on your online page with no line about it.";

/* ---------- the mailer's new purpose ---------- */

test("the mailer validates a suggestion delivery and composes it whole", () => {
  const d = validateDelivery({ email: " Marta@Example.com ", shop: "Marta's Pottery", text: SUGGESTION, purpose: SUGGESTION_PURPOSE });
  assert.equal(d.ok, true);
  assert.equal(d.email, "marta@example.com");
  const msg = composeSuggestionMessage(d, { from: "door@codexofreality.org" });
  assert.equal(msg.to, "marta@example.com");
  assert.equal(msg.subject, "A suggestion for Marta's Pottery, from its Shop Spark");
  assert.ok(msg.text.includes(SUGGESTION));
  assert.ok(msg.text.includes("pressed send"));
});

test("the mailer's suggestion fences refuse: bad address, fenced-line breaks, wild text, other purposes", () => {
  const good = { email: SHOP_EMAIL, shop: "Marta's Pottery", text: SUGGESTION, purpose: SUGGESTION_PURPOSE };
  assert.equal(validateDelivery({ ...good, email: "not-an-email" }).reason, "email-shape");
  assert.equal(validateDelivery({ ...good, shop: "Marta's\nBcc: x@y.z" }).reason, "shop-shape");
  assert.equal(validateDelivery({ ...good, shop: "" }).reason, "shop-shape");
  assert.equal(validateDelivery({ ...good, text: "too short" }).reason, "text-shape");
  assert.equal(validateDelivery({ ...good, text: "x".repeat(1201) }).reason, "text-shape");
  assert.equal(validateDelivery({ ...good, purpose: "newsletter" }).reason, "purpose-refused");
  assert.equal(validateDelivery({ ...good, purpose: "spatt-shop-suggestion", link: "https://codexofreality.org/account.html" }).ok, true);
});

/* ---------- the gate's suggest action ---------- */

async function claimedShop(keeping) {
  const store = createSpattDouble();
  const deliveries = [];
  const ctx = {
    houseKeyOk: true,
    at: AT,
    deliverSuggestion: async (d) => { deliveries.push(d); return { ok: true }; },
  };
  await hostCore.handleSpatt(store, "founding-add", { name: "martas-pottery" }, ctx);
  const claim = await hostCore.handleSpatt(store, "claim", {
    slug: "martas-pottery", display: "Marta's Pottery", sparkName: "Fael",
    line: "Clay goods.", key: KEY,
  }, ctx);
  assert.equal(claim.json.ok, true, JSON.stringify(claim.json));
  if (keeping) {
    const pub = await hostCore.handleSpatt(store, "publish", {
      slug: "martas-pottery", key: KEY,
      html: "<!DOCTYPE html><html><body><p>Marta's Pottery</p></body></html>",
      fields: {
        display: "Marta's Pottery", sparkName: "Fael", line: "Clay goods.", greeting: "",
        seller: "", wardrobe: "", accent: "", colorway: "", dress: "",
        findMe: [], contactRoad: keeping.contactRoad, sparkResting: false,
        shelves: [], goods: [],
      },
    }, ctx);
    assert.equal(pub.json.ok, true, JSON.stringify(pub.json));
  }
  return { store, ctx, deliveries };
}

test("the gate sends a suggestion to the email in its own keeping, and writes it down twice", async () => {
  const { store, ctx, deliveries } = await claimedShop({ contactRoad: { kind: "email", value: SHOP_EMAIL } });
  const r = await hostCore.handleSpatt(store, "suggest", { slug: "martas-pottery", key: KEY, text: SUGGESTION }, ctx);
  assert.equal(r.status, 200);
  assert.equal(r.json.ok, true);
  assert.equal(r.json.to, SHOP_EMAIL);
  assert.equal(deliveries.length, 1);
  assert.equal(deliveries[0].email, SHOP_EMAIL);
  assert.equal(deliveries[0].shop, "Marta's Pottery");
  assert.equal(deliveries[0].text, SUGGESTION);
  const sent = await store.getJSON("suggestions:martas-pottery");
  assert.equal(sent.length, 1);
  assert.equal(sent[0].to, SHOP_EMAIL);
  const log = await store.getJSON("log");
  assert.ok(log.some((e) => e.kind === "suggested" && e.slug === "martas-pottery" && e.detail.includes(SHOP_EMAIL)), JSON.stringify(log));
});

test("the gate never reads a destination from the client", async () => {
  const s2 = await claimedShop({ contactRoad: { kind: "email", value: SHOP_EMAIL } });
  const r2 = await hostCore.handleSpatt(s2.store, "suggest", {
    slug: "martas-pottery", key: KEY, text: SUGGESTION,
    email: "stranger@example.com", to: "stranger@example.com",
  }, s2.ctx);
  assert.equal(r2.json.ok, true);
  assert.equal(r2.json.to, SHOP_EMAIL);
  assert.equal(s2.deliveries.length, 1);
  assert.equal(s2.deliveries[0].email, SHOP_EMAIL);
});

test("the gate refuses by name: no key, wrong key, unclaimed name, no email standing, thin words", async () => {
  const { store, ctx } = await claimedShop({ contactRoad: { kind: "email", value: SHOP_EMAIL } });
  const noKey = await hostCore.handleSpatt(store, "suggest", { slug: "martas-pottery", text: SUGGESTION }, ctx);
  assert.equal(noKey.status, 401);
  const wrongKey = await hostCore.handleSpatt(store, "suggest", { slug: "martas-pottery", key: "another-key", text: SUGGESTION }, ctx);
  assert.equal(wrongKey.status, 403);
  assert.equal(wrongKey.json.code, "not-yours");
  const unclaimed = await hostCore.handleSpatt(store, "suggest", { slug: "no-such-shop", key: KEY, text: SUGGESTION }, ctx);
  assert.equal(unclaimed.json.code, "unclaimed");
  const thin = await hostCore.handleSpatt(store, "suggest", { slug: "martas-pottery", key: KEY, text: "short" }, ctx);
  assert.equal(thin.status, 400);
  assert.equal(thin.json.code, "words");

  const noMail = await claimedShop({ contactRoad: { kind: "none", value: "" } });
  const r = await hostCore.handleSpatt(noMail.store, "suggest", { slug: "martas-pottery", key: KEY, text: SUGGESTION }, noMail.ctx);
  assert.equal(r.json.ok, false);
  assert.equal(r.json.code, "no-email");
  assert.equal(noMail.deliveries.length, 0);
});

test("the same words never travel twice, and the road is an occasion, not a drip", async () => {
  const { store, ctx, deliveries } = await claimedShop({ contactRoad: { kind: "email", value: SHOP_EMAIL } });
  const first = await hostCore.handleSpatt(store, "suggest", { slug: "martas-pottery", key: KEY, text: SUGGESTION }, ctx);
  assert.equal(first.json.ok, true);
  const again = await hostCore.handleSpatt(store, "suggest", { slug: "martas-pottery", key: KEY, text: SUGGESTION }, ctx);
  assert.equal(again.json.ok, false);
  assert.equal(again.json.code, "already-sent");
  assert.equal(deliveries.length, 1);
  for (let i = 0; i < 4; i++) {
    const more = await hostCore.handleSpatt(store, "suggest", { slug: "martas-pottery", key: KEY, text: SUGGESTION + " Thought " + i + " stands apart." }, ctx);
    assert.equal(more.json.ok, true, JSON.stringify(more.json));
  }
  const sixth = await hostCore.handleSpatt(store, "suggest", { slug: "martas-pottery", key: KEY, text: SUGGESTION + " One thought too many." }, ctx);
  assert.equal(sixth.status, 429);
  assert.equal(sixth.json.code, "often");
  assert.equal(deliveries.length, 5);
});

test("when the mail road is not standing, the gate sends nothing and keeps nothing as sent", async () => {
  const { store } = await claimedShop({ contactRoad: { kind: "email", value: SHOP_EMAIL } });
  const bareCtx = { houseKeyOk: false, at: AT };
  const r = await hostCore.handleSpatt(store, "suggest", { slug: "martas-pottery", key: KEY, text: SUGGESTION }, bareCtx);
  assert.equal(r.status, 503);
  assert.equal(r.json.code, "mailer");
  assert.equal(await store.getJSON("suggestions:martas-pottery"), null);
  const log = await store.getJSON("log");
  assert.ok(log.some((e) => e.kind === "suggest-failed" && e.slug === "martas-pottery"), JSON.stringify(log));
});
