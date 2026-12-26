"use strict";
/*
 * The Farm Board core (Dec 14, 2026).
 *
 * Aaron's commission (Dec 14, 2026, voice call): he, Dan,
 * Tanya, and Irene will use email to communicate, and he
 * asked for a shared household page holding a shared
 * calendar and other shared things, working through a
 * webpage without connecting a bunch of other services:
 * "really easy to understand, make it complex but very
 * simplified." His door ruling, the same call: "make sure
 * the page is only accessible through the email." So the
 * door is an email link and nothing else: no shared word,
 * no accounts, no passwords. A person whose address stands
 * on the household list asks at the door; the board sends
 * that address a sign-in link that works once and only for
 * a short while; tapping it lets that phone in, and the
 * phone remembers (a device token kept on the phone,
 * revocable from inside). An address not on the list hears
 * the same neutral line as one that is, and nothing is
 * sent: the door never says who stands inside.
 *
 * The household is founded from the house's own address:
 * the first claim is made with Aaron's email, which stands
 * on record; once in, he adds the other three addresses
 * from inside the page. Adding them is his step, and no
 * address but his is written anywhere in this code.
 *
 * What the board holds (v1, kept tight): the calendar
 * (things with a day), the board (notes pinned and taken
 * down), and the list (things we need, ticked when got).
 * Every write is gated by a device token. Inputs are
 * cleaned and capped. The keeping is refused whole when it
 * does not read whole: a hurt store shows nothing and
 * changes nothing, rather than half-showing.
 *
 * The letter road is SMTP, read from environment names
 * only (FARM_MAIL_HOST, FARM_MAIL_USER, FARM_MAIL_PASS),
 * and it fails closed: with any name absent the mailer
 * stands unconfigured, the board still stands, and a link
 * request answers plainly that nothing was sent. The mail
 * transport itself lives in farm-board-mailer.mjs; this
 * core takes the mailer as it is handed to it, the way the
 * tester cores take their store.
 *
 * Storage: the Netlify Blobs store "farm-board", this
 * board's own, behind the function face. Sign-in link
 * tokens and device tokens are stored only as hashes; the
 * raw token travels once, in the letter or in the redeem
 * answer, and nowhere else.
 */

import { createHash, randomBytes } from "node:crypto";

/* The founding address (security audit, Dec 24, 2026):
 * it used to stand written in this file — and this repo
 * is PUBLIC, so the keeper's personal Gmail address,
 * the very address his other doors hang on, stood where
 * any stranger could read it, and the board's founding
 * door was keyed to a published address forever. It now
 * comes from the environment by name only
 * (FARM_FOUNDER_EMAIL, set in the host's settings, like
 * the mailer's names). Unset, the founding door fails
 * closed: the board stands, nothing opens, and no
 * address is written anywhere in the code. (The old
 * address remains in this repo's history; the cure is
 * that the standing code no longer carries it and the
 * founding seat can move to a fresh address by a
 * settings change alone.) */
export const FARM_FOUNDER_EMAIL =
  (typeof process !== "undefined" && process.env
    && process.env.FARM_FOUNDER_EMAIL || "").trim().toLowerCase();

export const FARM_EMAIL_MAX = 254;
export const FARM_WHAT_MAX = 140;
export const FARM_WHO_MAX = 60;
export const FARM_NOTE_MAX = 280;
export const FARM_ITEM_MAX = 140;
export const FARM_MEMBERS_MAX = 12;
export const FARM_EVENTS_MAX = 500;
export const FARM_NOTES_MAX = 200;
export const FARM_ITEMS_MAX = 300;
export const FARM_LINK_TTL_MS = 30 * 60 * 1000;
export const FARM_DEVICE_TTL_MS = 180 * 24 * 60 * 60 * 1000;
export const FARM_RATE_MAX = 5;
export const FARM_RATE_WINDOW_MS = 60 * 60 * 1000;

const HOUSEHOLD_KEY = "household";
const DEVICES_KEY = "devices";
const LINKS_KEY = "links";
const BOARD_KEY = "board";
const FENCE_KEY = "fence";

const EMAIL_SHAPE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const DAY_SHAPE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_SHAPE = /^([01]\d|2[0-3]):[0-5]\d$/;

export const NEUTRAL_WORDS = "If that address is on the household list, a sign-in link is on its way.";
const NOT_OPEN_WORDS = "This board has not been opened yet. It opens first from the house's own email address.";
const MAILER_DOWN_WORDS = "The board stands, but its letter road is not switched on yet: the house has one mail setting to paste first. Nothing was sent.";
const DAMAGED_WORDS = "The board's keeping did not read whole, so nothing was shown and nothing was changed.";
const DEVICE_WORDS = "This phone is not let in yet. Open the board's door and sign in by email.";

function sha256(text) {
  return createHash("sha256").update(String(text), "utf8").digest("hex");
}

function newToken() {
  return randomBytes(32).toString("base64url");
}

function newId() {
  return randomBytes(9).toString("base64url");
}

export function normaliseFarmEmail(raw) {
  if (typeof raw !== "string") return null;
  const email = raw.trim().toLowerCase();
  if (email.length === 0 || email.length > FARM_EMAIL_MAX) return null;
  return EMAIL_SHAPE.test(email) ? email : null;
}

/* The founder's tagged seat (the founder test, Dec 25,
 * 2026): the founder's own site account stands under a
 * plus-tagged form of his address (name+tag@…), while
 * FARM_FOUNDER_EMAIL names the plain address — and the
 * founding comparison read the two as strangers, so the
 * door stayed shut to its own founder. The tag is
 * normalised away FOR THE FOUNDER COMPARISON ONLY: an
 * address whose tag-stripped form is the founder's own
 * address is the founder, and is carried under the
 * founder's plain address from there on. No other
 * address's matching widens — this answers one question
 * only: is this the founder? */
export function founderSeatOf(email) {
  if (!email || !FARM_FOUNDER_EMAIL) return null;
  const at = email.lastIndexOf("@");
  if (at < 1) return null;
  const local = email.slice(0, at);
  const plus = local.indexOf("+");
  if (plus < 0) return null;
  const stripped = local.slice(0, plus) + email.slice(at);
  return stripped === FARM_FOUNDER_EMAIL ? FARM_FOUNDER_EMAIL : null;
}

/* Clean a line of household text: trim, drop control
 * characters, fold runs of whitespace to one space, cap. */
export function cleanLine(raw, max) {
  if (typeof raw !== "string") return null;
  const cleaned = raw.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim();
  if (cleaned.length === 0 || cleaned.length > max) return null;
  return cleaned;
}

function validDay(raw) {
  if (typeof raw !== "string" || !DAY_SHAPE.test(raw)) return null;
  const [y, m, d] = raw.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return null;
  return raw;
}

function validTime(raw) {
  if (raw === undefined || raw === null || raw === "") return "";
  if (typeof raw !== "string" || !TIME_SHAPE.test(raw)) return null;
  return raw;
}

/* --- the keeping, read whole or refused whole ---------- */

const DAMAGED = Symbol("damaged");

async function readHousehold(store) {
  const doc = await store.getJSON(HOUSEHOLD_KEY);
  if (doc === null || doc === undefined) return null;
  if (typeof doc !== "object" || Array.isArray(doc)) return DAMAGED;
  if (typeof doc.founder !== "string" || !Array.isArray(doc.members)) return DAMAGED;
  if (!doc.members.every((m) => typeof m === "string")) return DAMAGED;
  return doc;
}

async function readBoard(store) {
  const doc = await store.getJSON(BOARD_KEY);
  if (doc === null || doc === undefined) return { events: [], notes: [], items: [] };
  if (typeof doc !== "object" || Array.isArray(doc)) return DAMAGED;
  if (!Array.isArray(doc.events) || !Array.isArray(doc.notes) || !Array.isArray(doc.items)) return DAMAGED;
  return doc;
}

async function readDevices(store) {
  const doc = await store.getJSON(DEVICES_KEY);
  if (doc === null || doc === undefined) return {};
  if (typeof doc !== "object" || Array.isArray(doc)) return DAMAGED;
  return doc;
}

async function readLinks(store) {
  const doc = await store.getJSON(LINKS_KEY);
  if (doc === null || doc === undefined) return {};
  if (typeof doc !== "object" || Array.isArray(doc)) return DAMAGED;
  return doc;
}

/* The fence is a guard, not the keeping: a hurt fence is
 * rebuilt empty rather than locking the household out. */
async function readFence(store) {
  const doc = await store.getJSON(FENCE_KEY);
  return doc && typeof doc === "object" && !Array.isArray(doc) ? doc : {};
}

function damaged() {
  return { status: 503, json: { ok: false, reason: "store-damaged", words: DAMAGED_WORDS } };
}

function refused(status, reason, words) {
  return { status, json: { ok: false, reason, words } };
}

/* --- the rate fence ------------------------------------- */

async function fenceCheck(store, ctx, email) {
  const fence = await readFence(store);
  const now = Date.parse(ctx && ctx.at) || Date.now();
  const keys = ["ip:" + sha256("farm-board:" + String((ctx && ctx.ip) || "")).slice(0, 24)];
  if (email) keys.push("addr:" + sha256("farm-board:" + email).slice(0, 24));
  for (const key of keys) {
    const recent = (Array.isArray(fence[key]) ? fence[key] : [])
      .filter((t) => typeof t === "number" && now - t < FARM_RATE_WINDOW_MS);
    if (recent.length >= FARM_RATE_MAX) return { fenced: true, fence, keys, recent, now };
    fence[key] = recent;
  }
  return { fenced: false, fence, keys, now };
}

async function fenceStamp(store, check) {
  for (const key of check.keys) {
    const arr = Array.isArray(check.fence[key]) ? check.fence[key] : [];
    arr.push(check.now);
    check.fence[key] = arr;
  }
  await store.setJSON(FENCE_KEY, check.fence);
}

/* --- the letter ----------------------------------------- */

function signinLetter(siteUrl, token) {
  const link = String(siteUrl || "https://codexofreality.org").replace(/\/+$/, "")
    + "/farm.html?key=" + encodeURIComponent(token);
  return {
    subject: "Your sign-in link for the Farm Board",
    text: [
      "Hello from the Farm Board.",
      "",
      "Tap this link to open the board on this phone:",
      link,
      "",
      "The link works once, and only for a short while. If it runs out,",
      "ask for a fresh one at the board's door.",
      "",
      "If you did not ask for this link, you can let it be.",
      "Nothing has been opened.",
    ].join("\n"),
  };
}

/* Mint a link for a member and send it. Shared by the
 * door's request and by a member's resend from inside. */
async function mintAndSend(store, ctx, email) {
  const mailer = ctx && ctx.mailer;
  if (!mailer || !mailer.configured) {
    return { status: 503, json: { ok: false, reason: "mailer-unconfigured", words: MAILER_DOWN_WORDS } };
  }
  const now = Date.parse(ctx.at) || Date.now();
  const links = await readLinks(store);
  if (links === DAMAGED) return damaged();
  /* Prune while we are here: spent and run-out links go. */
  for (const [hash, rec] of Object.entries(links)) {
    if (!rec || typeof rec !== "object" || rec.usedAt || typeof rec.expiresAt !== "number" || rec.expiresAt <= now) {
      delete links[hash];
    }
  }
  const token = newToken();
  links[sha256(token)] = { email, expiresAt: now + FARM_LINK_TTL_MS, usedAt: null };
  await store.setJSON(LINKS_KEY, links);

  const letter = signinLetter(ctx.siteUrl, token);
  let sent;
  try {
    sent = await mailer.send({ to: email, subject: letter.subject, text: letter.text });
  } catch {
    sent = { ok: false };
  }
  if (!sent || !sent.ok) {
    const after = await readLinks(store);
    if (after !== DAMAGED) {
      delete after[sha256(token)];
      await store.setJSON(LINKS_KEY, after);
    }
    return { status: 502, json: { ok: false, reason: "send-failed",
      words: "The letter did not go out. Wait a little and try once more." } };
  }
  return { status: 200, json: { ok: true, words: NEUTRAL_WORDS } };
}

/* --- the door ------------------------------------------- */

/**
 * Ask at the door for a sign-in link. body: { email, door }
 * ("door" is the honeypot a human never fills, in the
 * house manner). The founding claim rides this same road:
 * unopened board + the founder's address opens the board
 * and sends him his first link. Every other answer is the
 * neutral line, whether the address stands inside or not.
 */
export async function requestLink(store, body, ctx) {
  ctx = ctx || {};
  if (body && typeof body.door === "string" && body.door.trim() !== "") {
    return { status: 200, json: { ok: true, fenced: true, words: NEUTRAL_WORDS } };
  }
  let email = normaliseFarmEmail(body && body.email);
  if (!email) {
    return refused(400, "email-shape",
      "That does not read as an email address. Check it and try again. Nothing was stored.");
  }
  /* The founder's tagged seat is the founder (above):
   * carried under his plain address from this door on,
   * so the founding claim, the household list, and every
   * later ask read one address for him. */
  email = founderSeatOf(email) || email;
  if (!store) {
    return refused(503, "store-unconfigured",
      "The board is not standing yet, and nothing was stored.");
  }
  const check = await fenceCheck(store, ctx, email);
  if (check.fenced) {
    return refused(429, "rate-fence",
      "Too many tries from here just now. Wait a little and try once more. The board is not going anywhere.");
  }
  await fenceStamp(store, check);

  let household = await readHousehold(store);
  if (household === DAMAGED) return damaged();

  if (!household) {
    if (email !== FARM_FOUNDER_EMAIL) {
      return { status: 200, json: { ok: true, opened: false, words: NOT_OPEN_WORDS } };
    }
    household = { founder: email, members: [email], createdAt: ctx.at || new Date().toISOString() };
    await store.setJSON(HOUSEHOLD_KEY, household);
  }

  if (!household.members.includes(email)) {
    return { status: 200, json: { ok: true, words: NEUTRAL_WORDS } };
  }
  return mintAndSend(store, ctx, email);
}

/**
 * Redeem a sign-in link. body: { token }. A good link is
 * spent the moment it is used, and the answer carries the
 * phone's device token once: the phone keeps it, and only
 * its hash stands in the store from here on.
 */
export async function redeemLink(store, body, ctx) {
  ctx = ctx || {};
  const token = body && typeof body.token === "string" ? body.token.trim() : "";
  if (!store) return refused(503, "store-unconfigured", "The board is not standing yet.");
  if (token.length < 20 || token.length > 200) {
    return refused(403, "link", "That sign-in link does not stand. Ask for a fresh one at the board's door.");
  }
  const links = await readLinks(store);
  if (links === DAMAGED) return damaged();
  const hash = sha256(token);
  const rec = links[hash];
  if (!rec || typeof rec !== "object" || typeof rec.email !== "string") {
    return refused(403, "link", "That sign-in link does not stand. Ask for a fresh one at the board's door.");
  }
  const now = Date.parse(ctx.at) || Date.now();
  if (rec.usedAt) {
    return refused(403, "link-used", "That sign-in link was already used. Ask for a fresh one at the board's door.");
  }
  if (typeof rec.expiresAt !== "number" || rec.expiresAt <= now) {
    delete links[hash];
    await store.setJSON(LINKS_KEY, links);
    return refused(403, "link-expired", "That sign-in link has run out of time. Ask for a fresh one at the board's door.");
  }
  const household = await readHousehold(store);
  if (household === DAMAGED) return damaged();
  if (!household || !household.members.includes(rec.email)) {
    return refused(403, "link", "That sign-in link does not stand. Ask for a fresh one at the board's door.");
  }
  rec.usedAt = ctx.at || new Date().toISOString();
  links[hash] = rec;
  await store.setJSON(LINKS_KEY, links);

  const devices = await readDevices(store);
  if (devices === DAMAGED) return damaged();
  const deviceToken = newToken();
  devices[sha256(deviceToken)] = {
    email: rec.email,
    createdAt: ctx.at || new Date().toISOString(),
    lastSeenAt: ctx.at || new Date().toISOString(),
  };
  await store.setJSON(DEVICES_KEY, devices);
  return { status: 200, json: { ok: true, deviceToken, email: rec.email, words: "You are in. This phone will remember the board." } };
}

/* --- inside: who is asking ------------------------------- */

async function resolveDevice(store, ctx) {
  const token = ctx && typeof ctx.deviceToken === "string" ? ctx.deviceToken : "";
  if (!token) return { error: refused(401, "device", DEVICE_WORDS) };
  const devices = await readDevices(store);
  if (devices === DAMAGED) return { error: damaged() };
  const hash = sha256(token);
  const rec = devices[hash];
  if (!rec || typeof rec !== "object" || typeof rec.email !== "string") {
    return { error: refused(401, "device", DEVICE_WORDS) };
  }
  const now = Date.parse(ctx.at) || Date.now();
  const lastSeen = Date.parse(rec.lastSeenAt) || 0;
  if (now - lastSeen > FARM_DEVICE_TTL_MS) {
    delete devices[hash];
    await store.setJSON(DEVICES_KEY, devices);
    return { error: refused(401, "device", "This phone's welcome has run out. Sign in by email once more and it will remember you again.") };
  }
  rec.lastSeenAt = ctx.at || new Date().toISOString();
  devices[hash] = rec;
  await store.setJSON(DEVICES_KEY, devices);
  return { email: rec.email, hash };
}

async function inside(store, ctx) {
  const who = await resolveDevice(store, ctx || {});
  if (who.error) return who;
  const household = await readHousehold(store);
  if (household === DAMAGED) return { error: damaged() };
  if (!household || !household.members.includes(who.email)) {
    return { error: refused(401, "device", DEVICE_WORDS) };
  }
  return { email: who.email, deviceHash: who.hash, household };
}

function boardAnswer(board, sess) {
  return {
    status: 200,
    json: {
      ok: true,
      email: sess.email,
      founder: sess.email === sess.household.founder,
      members: sess.household.members.slice(),
      events: board.events,
      notes: board.notes,
      items: board.items,
    },
  };
}

/** The board itself, for a phone that is let in. */
export async function readBoardFor(store, ctx) {
  const sess = await inside(store, ctx || {});
  if (sess.error) return sess.error;
  const board = await readBoard(store);
  if (board === DAMAGED) return damaged();
  return boardAnswer(board, sess);
}

/* One write road for the three parts: gate, read whole,
 * change, save whole, answer with the whole board. */
async function writeBoard(store, ctx, change) {
  const sess = await inside(store, ctx || {});
  if (sess.error) return sess.error;
  const board = await readBoard(store);
  if (board === DAMAGED) return damaged();
  const out = change(board, sess);
  if (out && out.refused) return out.refused;
  await store.setJSON(BOARD_KEY, board);
  return boardAnswer(board, sess);
}

function missing(what) {
  return { refused: refused(404, "missing", "That " + what + " is no longer on the board.") };
}

/* --- the calendar ---------------------------------------- */

function eventShape(body, sess, existing) {
  const what = cleanLine(body && body.what, FARM_WHAT_MAX);
  if (what === null) return { error: refused(400, "what", "Say what the thing is, in a short line. Nothing was changed.") };
  const day = validDay(body && body.day);
  if (day === null) return { error: refused(400, "day", "That day does not read as a day. Nothing was changed.") };
  const time = validTime(body && body.time);
  if (time === null) return { error: refused(400, "time", "That time does not read as a time. Nothing was changed.") };
  let who = "";
  if (body && body.who !== undefined && body.who !== null && body.who !== "") {
    who = cleanLine(body.who, FARM_WHO_MAX);
    if (who === null) return { error: refused(400, "who", "Who is involved needs to be a short line. Nothing was changed.") };
  }
  return {
    event: {
      id: existing ? existing.id : newId(),
      what, day, time, who,
      by: existing ? existing.by : sess.email,
      at: existing ? existing.at : (sess.at || new Date().toISOString()),
      done: existing ? Boolean(existing.done) : false,
    },
  };
}

export async function addEvent(store, body, ctx) {
  return writeBoard(store, ctx, (board, sess) => {
    if (board.events.length >= FARM_EVENTS_MAX) {
      return { refused: refused(400, "full", "The calendar is full to its brim. Take some settled things off before adding more.") };
    }
    const shaped = eventShape(body, { ...sess, at: ctx && ctx.at }, null);
    if (shaped.error) return { refused: shaped.error };
    board.events.push(shaped.event);
    board.events.sort((a, b) => (a.day + (a.time || "")) < (b.day + (b.time || "")) ? -1 : 1);
    return {};
  });
}

export async function editEvent(store, body, ctx) {
  return writeBoard(store, ctx, (board, sess) => {
    const id = body && typeof body.id === "string" ? body.id : "";
    const at = board.events.findIndex((e) => e && e.id === id);
    if (at < 0) return missing("one");
    const merged = { ...board.events[at] };
    for (const field of ["what", "day", "time", "who"]) {
      if (body[field] !== undefined) merged[field] = body[field];
    }
    const shaped = eventShape(merged, sess, board.events[at]);
    if (shaped.error) return { refused: shaped.error };
    board.events[at] = shaped.event;
    board.events.sort((a, b) => (a.day + (a.time || "")) < (b.day + (b.time || "")) ? -1 : 1);
    return {};
  });
}

export async function doneEvent(store, body, ctx) {
  return writeBoard(store, ctx, (board) => {
    const id = body && typeof body.id === "string" ? body.id : "";
    const event = board.events.find((e) => e && e.id === id);
    if (!event) return missing("one");
    if (typeof (body && body.done) !== "boolean") {
      return { refused: refused(400, "done", "Say plainly whether it is done or not. Nothing was changed.") };
    }
    event.done = body.done;
    return {};
  });
}

export async function removeEvent(store, body, ctx) {
  return writeBoard(store, ctx, (board) => {
    const id = body && typeof body.id === "string" ? body.id : "";
    const at = board.events.findIndex((e) => e && e.id === id);
    if (at < 0) return missing("one");
    board.events.splice(at, 1);
    return {};
  });
}

/* --- the board (notes) ------------------------------------ */

export async function addNote(store, body, ctx) {
  return writeBoard(store, ctx, (board, sess) => {
    if (board.notes.length >= FARM_NOTES_MAX) {
      return { refused: refused(400, "full", "The board is full of notes. Take some settled ones down before pinning more.") };
    }
    const text = cleanLine(body && body.text, FARM_NOTE_MAX);
    if (text === null) return { refused: refused(400, "text", "A note needs a few words, kept short. Nothing was pinned.") };
    board.notes.unshift({ id: newId(), text, by: sess.email, at: (ctx && ctx.at) || new Date().toISOString() });
    return {};
  });
}

export async function removeNote(store, body, ctx) {
  return writeBoard(store, ctx, (board) => {
    const id = body && typeof body.id === "string" ? body.id : "";
    const at = board.notes.findIndex((n) => n && n.id === id);
    if (at < 0) return missing("note");
    board.notes.splice(at, 1);
    return {};
  });
}

/* --- the list ---------------------------------------------- */

export async function addItem(store, body, ctx) {
  return writeBoard(store, ctx, (board, sess) => {
    if (board.items.length >= FARM_ITEMS_MAX) {
      return { refused: refused(400, "full", "The list is full. Clear some got things before adding more.") };
    }
    const text = cleanLine(body && body.text, FARM_ITEM_MAX);
    if (text === null) return { refused: refused(400, "text", "A list thing needs a few words, kept short. Nothing was added.") };
    board.items.push({ id: newId(), text, by: sess.email, at: (ctx && ctx.at) || new Date().toISOString(), got: false });
    return {};
  });
}

export async function tickItem(store, body, ctx) {
  return writeBoard(store, ctx, (board) => {
    const id = body && typeof body.id === "string" ? body.id : "";
    const item = board.items.find((i) => i && i.id === id);
    if (!item) return missing("thing");
    if (typeof (body && body.got) !== "boolean") {
      return { refused: refused(400, "got", "Say plainly whether it is got or not. Nothing was changed.") };
    }
    item.got = body.got;
    return {};
  });
}

export async function removeItem(store, body, ctx) {
  return writeBoard(store, ctx, (board) => {
    const id = body && typeof body.id === "string" ? body.id : "";
    const at = board.items.findIndex((i) => i && i.id === id);
    if (at < 0) return missing("thing");
    board.items.splice(at, 1);
    return {};
  });
}

/* --- the household list -------------------------------------- */

function founderOnly(sess) {
  if (sess.email !== sess.household.founder) {
    return refused(403, "founder", "Only the one who opened the board can change who stands on its list.");
  }
  return null;
}

export async function addMember(store, body, ctx) {
  const sess = await inside(store, ctx || {});
  if (sess.error) return sess.error;
  const gate = founderOnly(sess);
  if (gate) return gate;
  const email = normaliseFarmEmail(body && body.email);
  if (!email) {
    return refused(400, "email-shape", "That does not read as an email address. Check it and try again. Nothing was stored.");
  }
  if (sess.household.members.includes(email)) {
    return { status: 200, json: { ok: true, already: true, members: sess.household.members.slice(),
      words: "That address already stands on the household list." } };
  }
  if (sess.household.members.length >= FARM_MEMBERS_MAX) {
    return refused(400, "full", "The household list is full. Take someone off before adding another.");
  }
  sess.household.members.push(email);
  await store.setJSON(HOUSEHOLD_KEY, sess.household);
  return { status: 200, json: { ok: true, already: false, members: sess.household.members.slice(),
    words: "Added. They can ask at the door and a sign-in link will find them." } };
}

export async function removeMember(store, body, ctx) {
  const sess = await inside(store, ctx || {});
  if (sess.error) return sess.error;
  const gate = founderOnly(sess);
  if (gate) return gate;
  const email = normaliseFarmEmail(body && body.email);
  if (!email) {
    return refused(400, "email-shape", "That does not read as an email address. Nothing was changed.");
  }
  if (email === sess.household.founder) {
    return refused(400, "founder", "The one who opened the board stays on its list.");
  }
  const at = sess.household.members.indexOf(email);
  if (at < 0) return missing("address");
  sess.household.members.splice(at, 1);
  await store.setJSON(HOUSEHOLD_KEY, sess.household);
  /* Their phones are let out with them, and their
   * standing links are spent: removal means removal. */
  const devices = await readDevices(store);
  if (devices !== DAMAGED) {
    let changed = false;
    for (const [hash, rec] of Object.entries(devices)) {
      if (rec && rec.email === email) { delete devices[hash]; changed = true; }
    }
    if (changed) await store.setJSON(DEVICES_KEY, devices);
  }
  const links = await readLinks(store);
  if (links !== DAMAGED) {
    let changed = false;
    for (const [hash, rec] of Object.entries(links)) {
      if (rec && rec.email === email) { delete links[hash]; changed = true; }
    }
    if (changed) await store.setJSON(LINKS_KEY, links);
  }
  return { status: 200, json: { ok: true, members: sess.household.members.slice(),
    words: "Taken off the list. Their phones are signed out of the board." } };
}

/** A member inside asks for a link to be sent to a listed
 * address: the recovery road. An unlisted address hears
 * the same neutral line as at the door. */
export async function resendLink(store, body, ctx) {
  const sess = await inside(store, ctx || {});
  if (sess.error) return sess.error;
  const email = normaliseFarmEmail(body && body.email);
  if (!email) {
    return refused(400, "email-shape", "That does not read as an email address. Nothing was sent.");
  }
  const check = await fenceCheck(store, ctx || {}, email);
  if (check.fenced) {
    return refused(429, "rate-fence", "Too many letters asked for just now. Wait a little and try once more.");
  }
  await fenceStamp(store, check);
  if (!sess.household.members.includes(email)) {
    return { status: 200, json: { ok: true, words: NEUTRAL_WORDS } };
  }
  return mintAndSend(store, ctx, email);
}

/** Sign this phone out: its device token is struck. */
export async function signOut(store, ctx) {
  const sess = await inside(store, ctx || {});
  if (sess.error) return sess.error;
  const devices = await readDevices(store);
  if (devices === DAMAGED) return damaged();
  delete devices[sess.deviceHash];
  await store.setJSON(DEVICES_KEY, devices);
  return { status: 200, json: { ok: true, words: "This phone is signed out of the board." } };
}

/** The public standing: whether the board stands opened,
 * and whether its letter road stands. Nothing private. */
export async function readStanding(store, ctx) {
  if (!store) return { status: 503, json: { ok: false, reason: "store-unconfigured", words: "The board is not standing yet." } };
  const household = await readHousehold(store);
  if (household === DAMAGED) return damaged();
  return { status: 200, json: { ok: true, opened: Boolean(household),
    mailer: Boolean(ctx && ctx.mailer && ctx.mailer.configured) } };
}

/** The one handler the face calls. */
export async function handleFarm(store, action, body, ctx) {
  switch (action) {
    case "standing": return readStanding(store, ctx || {});
    case "request-link": return requestLink(store, body || {}, ctx || {});
    case "redeem": return redeemLink(store, body || {}, ctx || {});
    case "board": return readBoardFor(store, ctx || {});
    case "add-event": return addEvent(store, body || {}, ctx || {});
    case "edit-event": return editEvent(store, body || {}, ctx || {});
    case "done-event": return doneEvent(store, body || {}, ctx || {});
    case "remove-event": return removeEvent(store, body || {}, ctx || {});
    case "add-note": return addNote(store, body || {}, ctx || {});
    case "remove-note": return removeNote(store, body || {}, ctx || {});
    case "add-item": return addItem(store, body || {}, ctx || {});
    case "tick-item": return tickItem(store, body || {}, ctx || {});
    case "remove-item": return removeItem(store, body || {}, ctx || {});
    case "add-member": return addMember(store, body || {}, ctx || {});
    case "remove-member": return removeMember(store, body || {}, ctx || {});
    case "resend-link": return resendLink(store, body || {}, ctx || {});
    case "sign-out": return signOut(store, ctx || {});
    default:
      return refused(400, "action", "That is not a road this door carries.");
  }
}
