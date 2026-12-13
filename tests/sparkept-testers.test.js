"use strict";
/*
 * Sparkept's tester claim (Dec 12, 2026): Aaron's rulings
 * pinned here:
 *  - the same tester claim process as SPATT, on Sparkept's
 *    own ground: its own list, its own store, never SPATT's;
 *  - a "Become a tester" button with thirteen spots: click,
 *    enter an email, seat taken; a claim takes the next seat
 *    and answers with the claimer's own place;
 *  - the thirteenth claim holds seat thirteen; a claim for
 *    a new address when the seats stand filled stores
 *    nothing and answers closed, so the road can never seat
 *    a fourteenth tester;
 *  - an address already standing is counted once and
 *    answered with its own place, in both the seat-holder
 *    and the past-the-seats shapes;
 *  - the fence: a honeypot a human never fills (answered as
 *    a claim, stored as nothing), the email shape cap, and
 *    a rate fence per connection counted by a hash that
 *    never keeps the address;
 *  - the public standing is counts only, read from the list
 *    itself, and carries no name or address; the readout of
 *    who holds the seats answers only behind the house key
 *    for this surface (SPARKEPT_HOUSE_KEY).
 */

import { test } from "node:test";
import assert from "node:assert/strict";

const core = await import("../netlify/functions/lib/sparkept-testers-core.mjs");
const { createTestersDouble } = await import("../netlify/functions/lib/sparkept-testers-store-double.mjs");

const AT = "2026-12-12T18:30:00.000Z";
const CTX = { houseKeyOk: true, at: AT, ip: "203.0.113.7" };
const NOKEY = { houseKeyOk: false, at: AT, ip: "203.0.113.7" };
const from = (i) => ({ houseKeyOk: true, at: AT, ip: "198.51.100." + i });

test("a claim takes the first seat and answers with its place", async () => {
  const store = createTestersDouble();
  const r = await core.handleTesters(store, "claim", { email: "Marta@Example.com" }, CTX);
  assert.equal(r.status, 200);
  assert.equal(r.json.ok, true);
  assert.equal(r.json.already, false);
  assert.equal(r.json.words,
    "You hold tester seat 1 of thirteen. The app is free to you as a tester. When Sparkept opens, the letter will find you.");
  assert.deepEqual(r.json.standing, { joined: 1, testerSeats: 13, testerSeatsLeft: 12, place: 1, tester: true });

  const out = await core.handleTesters(store, "list", {}, CTX);
  assert.equal(out.json.count, 1);
  assert.deepEqual(Object.keys(out.json.list[0]).sort(), ["at", "email", "source"]);
  assert.equal(out.json.list[0].email, "marta@example.com");
  assert.equal(out.json.list[0].source, "sparkept-page");
});

test("places count in order, and the thirteenth claim holds seat thirteen", async () => {
  const store = createTestersDouble();
  let last;
  for (let i = 1; i <= 13; i++) {
    last = await core.handleTesters(store, "claim",
      { email: "tester" + i + "@example.com" }, from(i));
    assert.equal(last.json.ok, true, "claim " + i);
    assert.equal(last.json.standing.place, i, "claim " + i);
    assert.equal(last.json.standing.tester, true, "claim " + i);
  }
  assert.equal(last.json.words,
    "You hold tester seat 13 of thirteen. The app is free to you as a tester. When Sparkept opens, the letter will find you.");
  assert.equal(last.json.standing.testerSeatsLeft, 0);
});

test("the fourteenth claim stores nothing and answers closed", async () => {
  const store = createTestersDouble();
  for (let i = 1; i <= 13; i++) {
    await core.handleTesters(store, "claim",
      { email: "tester" + i + "@example.com" }, from(i));
  }
  const r = await core.handleTesters(store, "claim",
    { email: "fourteenth@example.com" }, from(14));
  assert.equal(r.status, 200);
  assert.equal(r.json.ok, true);
  assert.equal(r.json.closed, true);
  assert.equal(r.json.words,
    "The thirteen tester seats stand filled, and claiming is closed. The founding price of $29 stands next, when Sparkept opens.");
  const out = await core.handleTesters(store, "list", {}, CTX);
  assert.equal(out.json.count, 13);
  assert.equal(JSON.stringify(out.json.list).includes("fourteenth@example.com"), false);
});

test("an address already holding a seat is counted once and hears its seat", async () => {
  const store = createTestersDouble();
  await core.handleTesters(store, "claim", { email: "marta@example.com" }, CTX);
  await core.handleTesters(store, "claim", { email: "tomas@example.com" }, from(9));
  const again = await core.handleTesters(store, "claim", { email: "MARTA@example.com" }, CTX);
  assert.equal(again.json.ok, true);
  assert.equal(again.json.already, true);
  assert.equal(again.json.standing.place, 1);
  assert.equal(again.json.words,
    "That address already holds tester seat 1 of thirteen. You are counted once, and the letter will find you. Nothing was written twice.");
  assert.equal(JSON.stringify(again.json).includes("tomas@example.com"), false);
  const out = await core.handleTesters(store, "list", {}, CTX);
  assert.equal(out.json.count, 2);
});

test("an address already standing past the seats hears its place", async () => {
  const store = createTestersDouble();
  /* Seed the list as it could stand if places beyond the
   * seats were already written by another road: the claim
   * must still answer a standing address with its own
   * place, and write nothing twice. */
  const seed = [];
  for (let i = 1; i <= 14; i++) {
    seed.push({ email: "keeper" + i + "@example.com", at: AT, source: "sparkept-page" });
  }
  await store.setJSON("list", seed);
  const again = await core.handleTesters(store, "claim", { email: "keeper14@example.com" }, CTX);
  assert.equal(again.json.ok, true);
  assert.equal(again.json.already, true);
  assert.equal(again.json.standing.place, 14);
  assert.equal(again.json.standing.tester, false);
  assert.equal(again.json.words,
    "That address already stands on the list, at number 14. The thirteen tester seats stand filled ahead of you; the founding price of $29 is yours when Sparkept opens, and the letter will find you. Nothing was written twice.");
  const out = await core.handleTesters(store, "list", {}, CTX);
  assert.equal(out.json.count, 14);
});

test("the honeypot is answered as a claim and stores nothing", async () => {
  const store = createTestersDouble();
  const r = await core.handleTesters(store, "claim",
    { email: "bot@example.com", door: "filled by no human" }, CTX);
  assert.equal(r.status, 200);
  assert.equal(r.json.ok, true);
  assert.equal(r.json.fenced, true);
  const standing = await core.handleTesters(store, "standing", {}, NOKEY);
  assert.equal(standing.json.standing.joined, 0);
});

test("a bad email shape is refused and stores nothing", async () => {
  const store = createTestersDouble();
  for (const body of [
    { email: "not-an-address" },
    { email: "marta@example" },
    { email: "" },
    { email: "   " },
    { email: "x".repeat(core.TESTER_EMAIL_MAX + 1) + "@example.com" },
    {},
    { name: "Marta" },
  ]) {
    const r = await core.handleTesters(store, "claim", body, CTX);
    assert.equal(r.status, 400, JSON.stringify(body));
    assert.equal(r.json.ok, false, JSON.stringify(body));
    assert.equal(r.json.reason, "email-shape", JSON.stringify(body));
  }
  const standing = await core.handleTesters(store, "standing", {}, NOKEY);
  assert.equal(standing.json.standing.joined, 0);
});

test("the rate fence stops a flooding connection and keeps no address", async () => {
  const store = createTestersDouble();
  for (let i = 0; i < core.TESTER_RATE_MAX; i++) {
    const r = await core.handleTesters(store, "claim",
      { email: "flooder" + i + "@example.com" }, CTX);
    assert.equal(r.json.ok, true, "claim " + i);
  }
  const over = await core.handleTesters(store, "claim",
    { email: "onemore@example.com" }, CTX);
  assert.equal(over.status, 429);
  assert.equal(over.json.reason, "rate-fence");
  const fence = await store.getJSON("fence");
  assert.ok(fence && !JSON.stringify(fence).includes("203.0.113.7"));
  const other = await core.handleTesters(store, "claim",
    { email: "elsewhere@example.com" }, from(9));
  assert.equal(other.json.ok, true);
});

test("the public standing counts the list itself, and carries no one", async () => {
  const store = createTestersDouble();
  const empty = await core.handleTesters(store, "standing", {}, NOKEY);
  assert.equal(empty.status, 200);
  assert.deepEqual(empty.json.standing, { joined: 0, testerSeats: 13, testerSeatsLeft: 13 });
  await core.handleTesters(store, "claim", { email: "marta@example.com" }, CTX);
  const one = await core.handleTesters(store, "standing", {}, NOKEY);
  assert.deepEqual(one.json.standing, { joined: 1, testerSeats: 13, testerSeatsLeft: 12 });
  assert.equal(JSON.stringify(one.json).includes("marta@example.com"), false);
});

test("the readout answers only behind the house key", async () => {
  const store = createTestersDouble();
  await core.handleTesters(store, "claim", { email: "marta@example.com" }, CTX);
  const refused = await core.handleTesters(store, "list", {}, NOKEY);
  assert.equal(refused.status, 403);
  assert.equal(refused.json.ok, false);
  assert.equal(refused.json.list, undefined);
  const noCtx = await core.handleTesters(store, "list", {}, {});
  assert.equal(noCtx.status, 403);
  const out = await core.handleTesters(store, "list", {}, CTX);
  assert.equal(out.status, 200);
  assert.equal(out.json.count, 1);
  assert.equal(out.json.list[0].email, "marta@example.com");
});

test("an unknown action is refused plainly", async () => {
  const store = createTestersDouble();
  const r = await core.handleTesters(store, "dance", {}, CTX);
  assert.equal(r.status, 400);
  assert.equal(r.json.ok, false);
  assert.equal(r.json.reason, "action");
});
