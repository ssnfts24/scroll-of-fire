"use strict";
/*
 * The Farm Board (Dec 14, 2026): Aaron's rulings pinned here:
 *  - the page is only accessible through the email: an
 *    address on the household list asks at the door and is
 *    sent a sign-in link; the link works once and only for
 *    a short while; tapping it lets that phone in, and the
 *    phone remembers by a device token revocable from
 *    inside;
 *  - an address not on the list hears the same neutral
 *    line as one that is, and nothing is sent: the door
 *    never says who stands inside;
 *  - the household is founded from the founding address
 *    named in the environment (never written in code);
 *    the other addresses are added
 *    from inside, by the founder alone, and no other
 *    address is written anywhere in the code;
 *  - the letter road is SMTP read from environment names
 *    only and fails closed: unconfigured, the board still
 *    stands and a link request answers plainly that
 *    nothing was sent;
 *  - what the board holds is tight: the calendar (what +
 *    day required; time and who optional), the board
 *    (notes pinned and taken down), the list (ticked when
 *    got); every write is gated by a device token; inputs
 *    are cleaned and capped; a hurt store is refused whole.
 */

import { test } from "node:test";
import assert from "node:assert/strict";

/* The founding address comes from the environment by
 * name (security audit, Dec 24, 2026) — the suite sets a
 * synthetic one before the core is read. */
process.env.FARM_FOUNDER_EMAIL = "founder@example.com";
const core = await import("../netlify/functions/lib/farm-board-core.mjs");
const mailerMod = await import("../netlify/functions/lib/farm-board-mailer.mjs");
const { createFarmDouble } = await import("../netlify/functions/lib/farm-board-store-double.mjs");

const FOUNDER = core.FARM_FOUNDER_EMAIL;
const MEMBER = "member@example.com";
const STRANGER = "stranger@example.com";
const T0 = "2026-12-14T12:00:00.000Z";

function ctx(mailer, extra) {
  return Object.assign(
    { mailer, siteUrl: "https://codexofreality.org", at: T0, ip: "203.0.113.7" },
    extra || {});
}

function tokenFrom(letter) {
  const m = letter.text.match(/key=([A-Za-z0-9_-]+)/);
  assert.ok(m, "the letter carries a sign-in link");
  return decodeURIComponent(m[1]);
}

/* Open the board and bring the founder inside; returns
 * { store, mailer, device } for the inside tests. */
async function openedBoard() {
  const store = createFarmDouble();
  const mailer = mailerMod.createCaptureMailer();
  const ask = await core.handleFarm(store, "request-link", { email: FOUNDER }, ctx(mailer));
  assert.equal(ask.status, 200);
  assert.equal(mailer.sent.length, 1);
  const redeem = await core.handleFarm(store, "redeem",
    { token: tokenFrom(mailer.sent[0]) }, ctx(mailer));
  assert.equal(redeem.status, 200);
  return { store, mailer, device: redeem.json.deviceToken };
}

test("the founding claim opens the board and sends the founder his first link", async () => {
  const store = createFarmDouble();
  const mailer = mailerMod.createCaptureMailer();
  const standing = await core.handleFarm(store, "standing", {}, ctx(mailer));
  assert.equal(standing.json.opened, false);
  assert.equal(standing.json.mailer, true);

  const r = await core.handleFarm(store, "request-link", { email: "  Founder@Example.com " }, ctx(mailer));
  assert.equal(r.status, 200);
  assert.equal(r.json.ok, true);
  assert.equal(r.json.words, core.NEUTRAL_WORDS);
  assert.equal(mailer.sent.length, 1);
  assert.equal(mailer.sent[0].to, FOUNDER);
  assert.match(mailer.sent[0].subject, /Farm Board/);
  assert.match(mailer.sent[0].text, /codexofreality\.org\/farm\.html\?key=/);

  const after = await core.handleFarm(store, "standing", {}, ctx(mailer));
  assert.equal(after.json.opened, true);
});

test("before the founding claim, another address is told the board is not opened yet", async () => {
  const store = createFarmDouble();
  const mailer = mailerMod.createCaptureMailer();
  const r = await core.handleFarm(store, "request-link", { email: STRANGER }, ctx(mailer));
  assert.equal(r.status, 200);
  assert.equal(r.json.opened, false);
  assert.match(r.json.words, /not been opened yet/);
  assert.equal(mailer.sent.length, 0);
  const standing = await core.handleFarm(store, "standing", {}, ctx(mailer));
  assert.equal(standing.json.opened, false);
});

test("the founder's plus-tagged seat is the founder: it founds the board, under his plain address", async () => {
  const store = createFarmDouble();
  const mailer = mailerMod.createCaptureMailer();
  const r = await core.handleFarm(store, "request-link",
    { email: "founder+live-seat@example.com" }, ctx(mailer));
  assert.equal(r.status, 200);
  assert.equal(r.json.ok, true);
  assert.equal(mailer.sent.length, 1);
  /* The letter goes to the founder's plain address —
   * the tagged form is carried as the plain address
   * from the door on. */
  assert.equal(mailer.sent[0].to, FOUNDER);
  const standing = await core.handleFarm(store, "standing", {}, ctx(mailer));
  assert.equal(standing.json.opened, true);
  /* And the plain address itself is inside afterwards:
   * a fresh ask from it is a member's ask, link sent. */
  const again = await core.handleFarm(store, "request-link", { email: FOUNDER }, ctx(mailer));
  assert.equal(again.status, 200);
  assert.equal(mailer.sent.length, 2);
  /* The tagged seat likewise, on the opened board. */
  const tagged = await core.handleFarm(store, "request-link",
    { email: "founder+live-seat@example.com" }, ctx(mailer));
  assert.equal(tagged.status, 200);
  assert.equal(mailer.sent.length, 3);
});

test("a stranger's tagged address does not open the board, and no tag widens another address", async () => {
  const store = createFarmDouble();
  const mailer = mailerMod.createCaptureMailer();
  for (const email of [
    "stranger+tag@example.com",
    "member+tag@example.com",
    "founder+tag@other.example.com",
    "foundertag@example.com",
  ]) {
    const r = await core.handleFarm(store, "request-link", { email }, ctx(mailer));
    assert.equal(r.status, 200, email);
    assert.equal(r.json.opened, false, email);
    assert.match(r.json.words, /not been opened yet/, email);
  }
  assert.equal(mailer.sent.length, 0);
  const standing = await core.handleFarm(store, "standing", {}, ctx(mailer));
  assert.equal(standing.json.opened, false);
});

test("an unlisted address hears the neutral line and nothing is sent", async () => {
  const { store, mailer } = await openedBoard();
  const before = mailer.sent.length;
  const r = await core.handleFarm(store, "request-link", { email: STRANGER }, ctx(mailer));
  assert.equal(r.status, 200);
  assert.equal(r.json.ok, true);
  assert.equal(r.json.words, core.NEUTRAL_WORDS);
  assert.equal(mailer.sent.length, before);
});

test("a listed address is sent a link, and the honeypot is answered but stores nothing", async () => {
  const { store, mailer, device } = await openedBoard();
  const added = await core.handleFarm(store, "add-member", { email: MEMBER }, ctx(mailer, { deviceToken: device }));
  assert.equal(added.json.ok, true);
  const before = mailer.sent.length;
  const r = await core.handleFarm(store, "request-link", { email: MEMBER }, ctx(mailer, { ip: "198.51.100.9" }));
  assert.equal(r.json.words, core.NEUTRAL_WORDS);
  assert.equal(mailer.sent.length, before + 1);
  assert.equal(mailer.sent[mailer.sent.length - 1].to, MEMBER);

  const bot = await core.handleFarm(store, "request-link",
    { email: MEMBER, door: "http://spam.example" }, ctx(mailer, { ip: "198.51.100.10" }));
  assert.equal(bot.json.words, core.NEUTRAL_WORDS);
  assert.equal(mailer.sent.length, before + 1);
});

test("a sign-in link works once: redeem lets the phone in and spends the link", async () => {
  const { store, mailer, device } = await openedBoard();
  assert.ok(device.length >= 20);
  const board = await core.handleFarm(store, "board", {}, ctx(mailer, { deviceToken: device }));
  assert.equal(board.status, 200);
  assert.equal(board.json.email, FOUNDER);
  assert.equal(board.json.founder, true);
  assert.deepEqual(board.json.members, [FOUNDER]);
  assert.deepEqual(board.json.events, []);
  assert.deepEqual(board.json.notes, []);
  assert.deepEqual(board.json.items, []);

  const second = await core.handleFarm(store, "redeem",
    { token: tokenFrom(mailer.sent[0]) }, ctx(mailer));
  assert.equal(second.status, 403);
  assert.equal(second.json.reason, "link-used");
});

test("a link that has run out of time, and a link that never stood, are both refused", async () => {
  const store = createFarmDouble();
  const mailer = mailerMod.createCaptureMailer();
  await core.handleFarm(store, "request-link", { email: FOUNDER }, ctx(mailer));
  const token = tokenFrom(mailer.sent[0]);
  const late = new Date(Date.parse(T0) + core.FARM_LINK_TTL_MS + 1000).toISOString();
  const expired = await core.handleFarm(store, "redeem", { token }, ctx(mailer, { at: late }));
  assert.equal(expired.status, 403);
  assert.equal(expired.json.reason, "link-expired");

  const forged = await core.handleFarm(store, "redeem",
    { token: "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" }, ctx(mailer));
  assert.equal(forged.status, 403);
  assert.equal(forged.json.reason, "link");
});

test("the phone's welcome is revocable: sign-out strikes the device token", async () => {
  const { store, mailer, device } = await openedBoard();
  const out = await core.handleFarm(store, "sign-out", {}, ctx(mailer, { deviceToken: device }));
  assert.equal(out.json.ok, true);
  const board = await core.handleFarm(store, "board", {}, ctx(mailer, { deviceToken: device }));
  assert.equal(board.status, 401);
});

test("every write is gated: no device token, no changes", async () => {
  const { store, mailer } = await openedBoard();
  for (const [action, body] of [
    ["add-event", { what: "Vet visit", day: "2026-12-20" }],
    ["add-note", { text: "Gate sticks" }],
    ["add-item", { text: "Eggs" }],
    ["add-member", { email: MEMBER }],
  ]) {
    const r = await core.handleFarm(store, action, body, ctx(mailer));
    assert.equal(r.status, 401, action);
  }
});

test("the calendar: add, change, done, take off — with what and day required", async () => {
  const { store, mailer, device } = await openedBoard();
  const c = ctx(mailer, { deviceToken: device });

  const noWhat = await core.handleFarm(store, "add-event", { day: "2026-12-20" }, c);
  assert.equal(noWhat.status, 400);
  const badDay = await core.handleFarm(store, "add-event", { what: "Vet visit", day: "2026-02-30" }, c);
  assert.equal(badDay.status, 400);
  const badTime = await core.handleFarm(store, "add-event", { what: "Vet visit", day: "2026-12-20", time: "25:99" }, c);
  assert.equal(badTime.status, 400);

  const added = await core.handleFarm(store, "add-event",
    { what: "  Vet   visit  ", day: "2026-12-20", time: "09:30", who: "Dan and the goats" }, c);
  assert.equal(added.json.ok, true);
  assert.equal(added.json.events.length, 1);
  const event = added.json.events[0];
  assert.equal(event.what, "Vet visit");
  assert.equal(event.time, "09:30");
  assert.equal(event.who, "Dan and the goats");
  assert.equal(event.done, false);

  const edited = await core.handleFarm(store, "edit-event",
    { id: event.id, what: "Vet visit, morning", time: "" }, c);
  assert.equal(edited.json.events[0].what, "Vet visit, morning");
  assert.equal(edited.json.events[0].time, "");
  assert.equal(edited.json.events[0].day, "2026-12-20");

  const done = await core.handleFarm(store, "done-event", { id: event.id, done: true }, c);
  assert.equal(done.json.events[0].done, true);
  const vague = await core.handleFarm(store, "done-event", { id: event.id }, c);
  assert.equal(vague.status, 400);

  const gone = await core.handleFarm(store, "remove-event", { id: event.id }, c);
  assert.equal(gone.json.events.length, 0);
  const missing = await core.handleFarm(store, "remove-event", { id: event.id }, c);
  assert.equal(missing.status, 404);
});

test("the board and the list: pin, take down, add, tick, take off", async () => {
  const { store, mailer, device } = await openedBoard();
  const c = ctx(mailer, { deviceToken: device });

  const empty = await core.handleFarm(store, "add-note", { text: "   " }, c);
  assert.equal(empty.status, 400);
  const note = await core.handleFarm(store, "add-note", { text: "The gate sticks when it rains." }, c);
  assert.equal(note.json.notes.length, 1);
  const noteId = note.json.notes[0].id;
  const down = await core.handleFarm(store, "remove-note", { id: noteId }, c);
  assert.equal(down.json.notes.length, 0);

  const item = await core.handleFarm(store, "add-item", { text: "Eggs for Saturday" }, c);
  assert.equal(item.json.items.length, 1);
  const itemId = item.json.items[0].id;
  assert.equal(item.json.items[0].got, false);
  const ticked = await core.handleFarm(store, "tick-item", { id: itemId, got: true }, c);
  assert.equal(ticked.json.items[0].got, true);
  const off = await core.handleFarm(store, "remove-item", { id: itemId }, c);
  assert.equal(off.json.items.length, 0);
});

test("the household list: the founder alone adds and removes, and removal signs their phones out", async () => {
  const { store, mailer, device } = await openedBoard();
  const c = ctx(mailer, { deviceToken: device });

  const added = await core.handleFarm(store, "add-member", { email: MEMBER }, c);
  assert.equal(added.json.ok, true);
  assert.deepEqual(added.json.members, [FOUNDER, MEMBER]);
  const again = await core.handleFarm(store, "add-member", { email: MEMBER }, c);
  assert.equal(again.json.already, true);

  /* The member comes in on their own phone. */
  await core.handleFarm(store, "request-link", { email: MEMBER }, ctx(mailer, { ip: "198.51.100.20" }));
  const memberLetter = mailer.sent[mailer.sent.length - 1];
  const memberIn = await core.handleFarm(store, "redeem",
    { token: tokenFrom(memberLetter) }, ctx(mailer));
  const memberDevice = memberIn.json.deviceToken;
  const memberCtx = ctx(mailer, { deviceToken: memberDevice });

  const notFounder = await core.handleFarm(store, "add-member", { email: STRANGER }, memberCtx);
  assert.equal(notFounder.status, 403);

  const founderStays = await core.handleFarm(store, "remove-member", { email: FOUNDER }, c);
  assert.equal(founderStays.status, 400);

  const removed = await core.handleFarm(store, "remove-member", { email: MEMBER }, c);
  assert.equal(removed.json.ok, true);
  assert.deepEqual(removed.json.members, [FOUNDER]);
  const memberBoard = await core.handleFarm(store, "board", {}, memberCtx);
  assert.equal(memberBoard.status, 401);
});

test("resend from inside: a listed address is sent a link, an unlisted one hears the neutral line", async () => {
  const { store, mailer, device } = await openedBoard();
  const c = ctx(mailer, { deviceToken: device });
  await core.handleFarm(store, "add-member", { email: MEMBER }, c);
  const before = mailer.sent.length;
  const sent = await core.handleFarm(store, "resend-link", { email: MEMBER }, ctx(mailer, { deviceToken: device, ip: "198.51.100.30" }));
  assert.equal(sent.json.words, core.NEUTRAL_WORDS);
  assert.equal(mailer.sent.length, before + 1);
  const quiet = await core.handleFarm(store, "resend-link", { email: STRANGER }, ctx(mailer, { deviceToken: device, ip: "198.51.100.31" }));
  assert.equal(quiet.json.words, core.NEUTRAL_WORDS);
  assert.equal(mailer.sent.length, before + 1);
});

test("the rate fence: the sixth ask inside the hour is refused", async () => {
  /* The fence counts per address as well as per connection,
   * so the founding claim is the first stamp: four more
   * asks stand, and the sixth ask inside the hour — from
   * any connection — is refused. */
  const store = createFarmDouble();
  const mailer = mailerMod.createCaptureMailer();
  const first = await core.handleFarm(store, "request-link", { email: FOUNDER }, ctx(mailer, { ip: "192.0.2.55" }));
  assert.equal(first.status, 200);
  for (let i = 0; i < 4; i++) {
    const r = await core.handleFarm(store, "request-link", { email: FOUNDER }, ctx(mailer, { ip: "192.0.2.55" }));
    assert.equal(r.status, 200);
  }
  const sixth = await core.handleFarm(store, "request-link", { email: FOUNDER }, ctx(mailer, { ip: "192.0.2.99" }));
  assert.equal(sixth.status, 429);
  assert.equal(sixth.json.reason, "rate-fence");
});

test("a hurt store is refused whole: nothing shown, nothing changed", async () => {
  const { store, mailer, device } = await openedBoard();
  const c = ctx(mailer, { deviceToken: device });
  await core.handleFarm(store, "add-note", { text: "Standing note" }, c);

  store._jsons.set("board", { events: "not-a-list", notes: [], items: [] });
  const read = await core.handleFarm(store, "board", {}, c);
  assert.equal(read.status, 503);
  assert.equal(read.json.reason, "store-damaged");
  const write = await core.handleFarm(store, "add-note", { text: "Another" }, c);
  assert.equal(write.status, 503);

  store._jsons.set("board", { events: [], notes: [], items: [] });
  store._jsons.set("household", { founder: 42, members: "no" });
  const standing = await core.handleFarm(store, "standing", {}, ctx(mailer));
  assert.equal(standing.status, 503);
  assert.equal(standing.json.reason, "store-damaged");
});

test("the letter road fails closed: unconfigured, the board stands and nothing is sent", async () => {
  const store = createFarmDouble();
  const down = mailerMod.unconfiguredMailer();
  const standing = await core.handleFarm(store, "standing", {}, ctx(down));
  assert.equal(standing.json.mailer, false);
  const r = await core.handleFarm(store, "request-link", { email: FOUNDER }, ctx(down));
  assert.equal(r.status, 503);
  assert.equal(r.json.reason, "mailer-unconfigured");
  assert.match(r.json.words, /letter road is not switched on yet/);
});

test("a letter that does not go out leaves no standing link behind", async () => {
  const store = createFarmDouble();
  const failing = { configured: true, async send() { return { ok: false }; } };
  const r = await core.handleFarm(store, "request-link", { email: FOUNDER }, ctx(failing));
  assert.equal(r.status, 502);
  assert.equal(r.json.reason, "send-failed");
  assert.deepEqual(store._jsons.get("links"), {});
});

test("the SMTP road: not configured without its names; the conversation runs in order when it is", async () => {
  assert.equal(mailerMod.createFarmMailer({}), null);
  assert.equal(mailerMod.createFarmMailer({ FARM_MAIL_HOST: "h", FARM_MAIL_USER: "u" }), null);

  const spoken = [];
  let written = "";
  const userB64 = Buffer.from("keeper@example.com", "utf8").toString("base64");
  const passB64 = Buffer.from("app-password", "utf8").toString("base64");
  const fakeConnect = async () => ({
    write(text) { written += text; },
    async step(command, expect) {
      spoken.push(command);
      let code;
      if (command === null) code = written ? "250" : "220";
      else if (command.startsWith("EHLO")) code = "250";
      else if (command === "AUTH LOGIN") code = "334";
      else if (command === userB64) code = "334";
      else if (command === passB64) code = "235";
      else if (command.startsWith("MAIL FROM")) code = "250";
      else if (command.startsWith("RCPT TO")) code = "250";
      else if (command === "DATA") code = "354";
      else if (command === "QUIT") code = "221";
      else code = "250";
      assert.ok(expect.includes(code), "step " + command + " expected " + expect);
      return code;
    },
    async startTls() { throw new Error("465 does not step up"); },
    end() {},
  });

  const transport = mailerMod.createFarmMailer(
    { FARM_MAIL_HOST: "stub.invalid", FARM_MAIL_USER: "keeper@example.com", FARM_MAIL_PASS: "app-password", FARM_MAIL_PORT: "465" },
    { connect: fakeConnect });
  assert.ok(transport);
  const sent = await transport.send({ to: MEMBER, subject: "Your sign-in link for the Farm Board", text: "Tap this link." });
  assert.equal(sent.ok, true);
  assert.deepEqual(spoken.slice(0, 3), [null, "EHLO codexofreality.org", "AUTH LOGIN"]);
  assert.ok(spoken.includes("MAIL FROM:<keeper@example.com>"));
  assert.ok(spoken.includes("RCPT TO:<" + MEMBER + ">"));
  assert.ok(spoken.includes("DATA"));
  assert.match(written, /Subject: Your sign-in link for the Farm Board/);
  assert.match(written, /Tap this link\./);

  const refusedConnect = async () => ({
    write() {},
    async step(command) {
      if (command === null) return "220";
      if (command.startsWith("RCPT TO")) throw new Error("smtp step refused: 550");
      return "250";
    },
    async startTls() {},
    end() {},
  });
  const refusedTransport = mailerMod.createFarmMailer(
    { FARM_MAIL_HOST: "stub.invalid", FARM_MAIL_USER: "keeper@example.com", FARM_MAIL_PASS: "app-password", FARM_MAIL_PORT: "465" },
    { connect: refusedConnect });
  const refused = await refusedTransport.send({ to: MEMBER, subject: "s", text: "t" });
  assert.equal(refused.ok, false);
});
