"use strict";
/*
 * The SPATT founding wait list (Dec 7, 2026): Aaron's rulings
 * pinned here:
 *  - the wait list IS the founding hand-raise: a name and an
 *    email, held privately by the house, used for the release
 *    announcement and founding-circle word, never sold, never
 *    shared;
 *  - the list is read back only by Aaron, behind the house
 *    key; every other road is refused and shows nothing;
 *  - the fence: a honeypot a human never fills (answered as a
 *    join, stored as nothing), shape caps on both fields, and
 *    a rate fence per connection, counted by hash — the
 *    connection's address itself is never kept;
 *  - an address already standing is answered kindly and is
 *    never written twice.
 */

import { test } from "node:test";
import assert from "node:assert/strict";

const core = await import("../netlify/functions/lib/spatt-waitlist-core.mjs");
const { createWaitlistDouble } = await import("../netlify/functions/lib/spatt-waitlist-store-double.mjs");

const AT = "2026-12-07T13:00:00.000Z";
const CTX = { houseKeyOk: true, at: AT, ip: "203.0.113.7" };
const NOKEY = { houseKeyOk: false, at: AT, ip: "203.0.113.7" };

test("a founding hand lands on the list, with its name", async () => {
  const store = createWaitlistDouble();
  const r = await core.handleWaitlist(store, "join",
    { name: "Marta Ellison", email: "Marta@Example.com" }, CTX);
  assert.equal(r.status, 200);
  assert.equal(r.json.ok, true);
  assert.equal(r.json.already, false);
  const out = await core.handleWaitlist(store, "list", {}, CTX);
  assert.equal(out.json.count, 1);
  assert.equal(out.json.list[0].name, "Marta Ellison");
  assert.equal(out.json.list[0].email, "marta@example.com");
  assert.equal(out.json.list[0].source, "spatt-page");
});

test("the list answers only to the house key", async () => {
  const store = createWaitlistDouble();
  await core.handleWaitlist(store, "join",
    { name: "Marta Ellison", email: "marta@example.com" }, CTX);
  const refused = await core.handleWaitlist(store, "list", {}, NOKEY);
  assert.equal(refused.status, 403);
  assert.equal(refused.json.ok, false);
  assert.equal(refused.json.list, undefined);
  const noCtx = await core.handleWaitlist(store, "list", {}, {});
  assert.equal(noCtx.status, 403);
});

test("an address already standing is never written twice", async () => {
  const store = createWaitlistDouble();
  await core.handleWaitlist(store, "join",
    { name: "Marta Ellison", email: "marta@example.com" }, CTX);
  const again = await core.handleWaitlist(store, "join",
    { name: "Marta E.", email: "MARTA@example.com" }, CTX);
  assert.equal(again.json.ok, true);
  assert.equal(again.json.already, true);
  const out = await core.handleWaitlist(store, "list", {}, CTX);
  assert.equal(out.json.count, 1);
  assert.equal(out.json.list[0].name, "Marta Ellison");
});

test("misshapen names and addresses are refused, and nothing is stored", async () => {
  const store = createWaitlistDouble();
  for (const body of [
    { name: "", email: "marta@example.com" },
    { name: "   ", email: "marta@example.com" },
    { name: "x".repeat(core.WAITLIST_NAME_MAX + 1), email: "marta@example.com" },
    { name: "Marta", email: "not-an-address" },
    { name: "Marta", email: "marta@example" },
    { name: "Marta", email: "" },
    { name: "Marta" },
    { email: "marta@example.com" },
    {},
  ]) {
    const r = await core.handleWaitlist(store, "join", body, CTX);
    assert.equal(r.json.ok, false, JSON.stringify(body));
  }
  const out = await core.handleWaitlist(store, "list", {}, CTX);
  assert.equal(out.json.count, 0);
});

test("the honeypot is answered as a join and stored as nothing", async () => {
  const store = createWaitlistDouble();
  const r = await core.handleWaitlist(store, "join",
    { name: "Bot", email: "bot@example.com", door: "http://spam.example" }, CTX);
  assert.equal(r.json.ok, true);
  assert.equal(r.json.fenced, true);
  const out = await core.handleWaitlist(store, "list", {}, CTX);
  assert.equal(out.json.count, 0);
});

test("the rate fence trips per connection, and keeps no raw address", async () => {
  const store = createWaitlistDouble();
  for (let i = 0; i < core.WAITLIST_RATE_MAX; i++) {
    const r = await core.handleWaitlist(store, "join",
      { name: "Seller " + i, email: "seller" + i + "@example.com" }, CTX);
    assert.equal(r.json.ok, true, "join " + i);
  }
  const over = await core.handleWaitlist(store, "join",
    { name: "One More", email: "onemore@example.com" }, CTX);
  assert.equal(over.status, 429);
  assert.equal(over.json.reason, "rate-fence");
  const fence = await store.getJSON("fence");
  assert.equal(JSON.stringify(fence).includes("203.0.113.7"), false);
  const other = await core.handleWaitlist(store, "join",
    { name: "Elsewhere", email: "else@example.com" },
    { houseKeyOk: true, at: AT, ip: "198.51.100.9" });
  assert.equal(other.json.ok, true);
});

test("unknown actions are refused plainly", async () => {
  const store = createWaitlistDouble();
  const r = await core.handleWaitlist(store, "send-everyone-a-letter", {}, CTX);
  assert.equal(r.status, 400);
  assert.equal(r.json.ok, false);
});
