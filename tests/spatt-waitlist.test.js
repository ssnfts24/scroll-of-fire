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
 * And (Dec 12, 2026): the first 13 to sign up are the
 * testers — the public standing is counted from the list
 * itself, a join answer speaks only the joiner's own place,
 * and no public road ever carries a name or an address.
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

/* The tester counting (Aaron, Dec 12, 2026): the first 13
 * to sign up are the testers; the count a visitor sees is
 * read from the list itself, and a join answer speaks only
 * the joiner's own place. */

test("the public standing counts the list itself, and carries no one", async () => {
  const store = createWaitlistDouble();
  const empty = await core.handleWaitlist(store, "standing", {}, NOKEY);
  assert.equal(empty.status, 200);
  assert.deepEqual(empty.json.standing, { joined: 0, testerSeats: 13, testerSeatsLeft: 13 });
  await core.handleWaitlist(store, "join",
    { name: "Marta Ellison", email: "marta@example.com" }, CTX);
  const one = await core.handleWaitlist(store, "standing", {}, NOKEY);
  assert.deepEqual(one.json.standing, { joined: 1, testerSeats: 13, testerSeatsLeft: 12 });
  assert.equal(JSON.stringify(one.json).includes("marta@example.com"), false);
  assert.equal(JSON.stringify(one.json).includes("Marta"), false);
});

test("the first thirteen hold tester seats; the fourteenth stands at the founding price", async () => {
  const store = createWaitlistDouble();
  let thirteenth, fourteenth;
  for (let i = 1; i <= 14; i++) {
    const r = await core.handleWaitlist(store, "join",
      { name: "Seller " + i, email: "seller" + i + "@example.com" },
      { houseKeyOk: true, at: AT, ip: "198.51.100." + i });
    assert.equal(r.json.ok, true, "join " + i);
    if (i === 13) thirteenth = r;
    if (i === 14) fourteenth = r;
  }
  assert.equal(thirteenth.json.standing.place, 13);
  assert.equal(thirteenth.json.standing.tester, true);
  assert.equal(thirteenth.json.standing.testerSeatsLeft, 0);
  assert.match(thirteenth.json.words, /tester seat/);
  assert.match(thirteenth.json.words, /given, not sold/);
  assert.equal(fourteenth.json.standing.place, 14);
  assert.equal(fourteenth.json.standing.tester, false);
  assert.match(fourteenth.json.words, /founding price of \$19/);
  const standing = await core.handleWaitlist(store, "standing", {}, NOKEY);
  assert.deepEqual(standing.json.standing, { joined: 14, testerSeats: 13, testerSeatsLeft: 0 });
});

test("an address already standing hears its own place, and no one else's", async () => {
  const store = createWaitlistDouble();
  await core.handleWaitlist(store, "join",
    { name: "First", email: "first@example.com" }, CTX);
  await core.handleWaitlist(store, "join",
    { name: "Second", email: "second@example.com" },
    { houseKeyOk: true, at: AT, ip: "198.51.100.9" });
  const again = await core.handleWaitlist(store, "join",
    { name: "First Again", email: "FIRST@example.com" }, CTX);
  assert.equal(again.json.already, true);
  assert.equal(again.json.standing.place, 1);
  assert.equal(again.json.standing.tester, true);
  assert.equal(JSON.stringify(again.json).includes("second@example.com"), false);
});

test("a fenced join takes no place and moves no count", async () => {
  const store = createWaitlistDouble();
  const r = await core.handleWaitlist(store, "join",
    { name: "Bot", email: "bot@example.com", door: "spam" }, CTX);
  assert.equal(r.json.fenced, true);
  assert.equal(r.json.standing, undefined);
  const standing = await core.handleWaitlist(store, "standing", {}, NOKEY);
  assert.equal(standing.json.standing.joined, 0);
});

/* The tester claim (Aaron, Dec 12, 2026, 18:19 PST): the
 * "Become a tester" button's road. Email only — no name is
 * asked or stored — on the same list as a join, so the
 * seats are places in the one list. A claim past the
 * thirteenth stores nothing and answers closed: the road
 * itself can never seat a fourteenth tester. */

test("a claim takes a seat with an email alone, and stores no name", async () => {
  const store = createWaitlistDouble();
  const r = await core.handleWaitlist(store, "claim",
    { email: "Marta@Example.com" }, CTX);
  assert.equal(r.status, 200);
  assert.equal(r.json.ok, true);
  assert.equal(r.json.already, false);
  assert.equal(r.json.claimed, true);
  assert.equal(r.json.standing.place, 1);
  assert.equal(r.json.standing.tester, true);
  assert.equal(r.json.words,
    "You hold tester seat 1 of thirteen. A tester's founding standing is given, not sold. When SPATT opens, the letter will find you.");
  const out = await core.handleWaitlist(store, "list", {}, CTX);
  assert.equal(out.json.count, 1);
  assert.equal(out.json.list[0].name, "");
  assert.equal(out.json.list[0].email, "marta@example.com");
  assert.equal(out.json.list[0].source, "spatt-claim");
});

test("a claim and a join share the one list, in the order they came", async () => {
  const store = createWaitlistDouble();
  await core.handleWaitlist(store, "join",
    { name: "First Seller", email: "first@example.com" }, CTX);
  const r = await core.handleWaitlist(store, "claim",
    { email: "second@example.com" },
    { houseKeyOk: true, at: AT, ip: "198.51.100.9" });
  assert.equal(r.json.standing.place, 2);
  const out = await core.handleWaitlist(store, "list", {}, CTX);
  assert.equal(out.json.count, 2);
  assert.equal(out.json.list[0].source, "spatt-page");
  assert.equal(out.json.list[1].source, "spatt-claim");
});

test("an address that already holds a seat is counted once, and hears its seat", async () => {
  const store = createWaitlistDouble();
  await core.handleWaitlist(store, "claim", { email: "marta@example.com" }, CTX);
  const again = await core.handleWaitlist(store, "claim",
    { email: "MARTA@example.com" },
    { houseKeyOk: true, at: AT, ip: "198.51.100.9" });
  assert.equal(again.json.ok, true);
  assert.equal(again.json.already, true);
  assert.equal(again.json.words,
    "That address already holds tester seat 1 of thirteen. You are counted once, and the letter will find you. Nothing was written twice.");
  const out = await core.handleWaitlist(store, "list", {}, CTX);
  assert.equal(out.json.count, 1);
});

test("a claim by an address already standing past the seats hears its place", async () => {
  const store = createWaitlistDouble();
  for (let i = 1; i <= 14; i++) {
    await core.handleWaitlist(store, "join",
      { name: "Seller " + i, email: "seller" + i + "@example.com" },
      { houseKeyOk: true, at: AT, ip: "198.51.100." + i });
  }
  const r = await core.handleWaitlist(store, "claim",
    { email: "seller14@example.com" },
    { houseKeyOk: true, at: AT, ip: "198.51.100.99" });
  assert.equal(r.json.ok, true);
  assert.equal(r.json.already, true);
  assert.equal(r.json.words,
    "That address already stands on the list, at number 14. The thirteen tester seats stand filled ahead of you; the founding price of $19 is yours when SPATT opens, and the letter will find you. Nothing was written twice.");
  const out = await core.handleWaitlist(store, "list", {}, CTX);
  assert.equal(out.json.count, 14);
});

test("the thirteenth claim holds seat thirteen; the fourteenth is closed and stores nothing", async () => {
  const store = createWaitlistDouble();
  let thirteenth;
  for (let i = 1; i <= 13; i++) {
    const r = await core.handleWaitlist(store, "claim",
      { email: "claimer" + i + "@example.com" },
      { houseKeyOk: true, at: AT, ip: "198.51.100." + i });
    assert.equal(r.json.ok, true, "claim " + i);
    if (i === 13) thirteenth = r;
  }
  assert.equal(thirteenth.json.standing.place, 13);
  assert.equal(thirteenth.json.standing.tester, true);
  assert.equal(thirteenth.json.standing.testerSeatsLeft, 0);
  assert.equal(thirteenth.json.words,
    "You hold tester seat 13 of thirteen. A tester's founding standing is given, not sold. When SPATT opens, the letter will find you.");
  const fourteenth = await core.handleWaitlist(store, "claim",
    { email: "claimer14@example.com" },
    { houseKeyOk: true, at: AT, ip: "198.51.100.14" });
  assert.equal(fourteenth.json.ok, false);
  assert.equal(fourteenth.json.closed, true);
  assert.equal(fourteenth.json.words,
    "The thirteen tester seats stand filled, and claiming is closed. The founding price of $19 stands next, when SPATT opens.");
  const out = await core.handleWaitlist(store, "list", {}, CTX);
  assert.equal(out.json.count, 13);
  assert.equal(out.json.list.some((e) => e.email === "claimer14@example.com"), false);
  const standing = await core.handleWaitlist(store, "standing", {}, NOKEY);
  assert.deepEqual(standing.json.standing, { joined: 13, testerSeats: 13, testerSeatsLeft: 0 });
});

test("a claim cannot pass seats the joins already filled", async () => {
  const store = createWaitlistDouble();
  for (let i = 1; i <= 13; i++) {
    await core.handleWaitlist(store, "join",
      { name: "Seller " + i, email: "seller" + i + "@example.com" },
      { houseKeyOk: true, at: AT, ip: "198.51.100." + i });
  }
  const r = await core.handleWaitlist(store, "claim",
    { email: "late@example.com" },
    { houseKeyOk: true, at: AT, ip: "198.51.100.77" });
  assert.equal(r.json.closed, true);
  const out = await core.handleWaitlist(store, "list", {}, CTX);
  assert.equal(out.json.count, 13);
});

test("a fenced claim takes no place and moves no count", async () => {
  const store = createWaitlistDouble();
  const r = await core.handleWaitlist(store, "claim",
    { email: "bot@example.com", door: "spam" }, CTX);
  assert.equal(r.json.ok, true);
  assert.equal(r.json.fenced, true);
  const standing = await core.handleWaitlist(store, "standing", {}, NOKEY);
  assert.equal(standing.json.standing.joined, 0);
});

test("a misshapen claim address is refused, and nothing is stored", async () => {
  const store = createWaitlistDouble();
  for (const body of [{ email: "not-an-address" }, { email: "" }, {}, { name: "No Email" }]) {
    const r = await core.handleWaitlist(store, "claim", body, CTX);
    assert.equal(r.json.ok, false, JSON.stringify(body));
  }
  const out = await core.handleWaitlist(store, "list", {}, CTX);
  assert.equal(out.json.count, 0);
});

test("the rate fence stands over claims as over joins", async () => {
  const store = createWaitlistDouble();
  for (let i = 0; i < core.WAITLIST_RATE_MAX; i++) {
    const r = await core.handleWaitlist(store, "claim",
      { email: "claimer" + i + "@example.com" }, CTX);
    assert.equal(r.json.ok, true, "claim " + i);
  }
  const over = await core.handleWaitlist(store, "claim",
    { email: "onemore@example.com" }, CTX);
  assert.equal(over.status, 429);
  assert.equal(over.json.reason, "rate-fence");
});
