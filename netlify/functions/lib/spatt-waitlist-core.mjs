"use strict";
/*
 * The SPATT founding wait list's core (Dec 7, 2026).
 *
 * Aaron's word (Dec 7, 2026, 05:08 PST): the wait list on
 * SPATT's page IS the founding hand-raise. A seller leaves a
 * name and an email; the house holds the list privately, and
 * it is used for two things only: the release announcement
 * and founding-circle word. It is never sold, never shared,
 * and never read back through any public face. The only
 * readout is Aaron's, behind the house key, from the keeper
 * readout page (the same key and the same manner as the
 * gate's log: SPATT_HOUSE_KEY, typed each time, never kept).
 *
 * Aaron's word (Dec 12, 2026, 16:39 PST) gives the list its
 * order: "The testers are the first 13 to sign up" — then
 * the founding price ($19), then the standard price ($39).
 * So the list is now the sign-up list, and a sign-up's place
 * in it is a fact the list itself keeps: the first thirteen
 * places are the tester seats. The counting stands on the
 * list alone — a public "standing" answer reads the list and
 * reports counts only (how many stand, how many tester
 * seats stand left), never a name or an address; a join
 * answer tells the joiner their own place, and no one else's.
 *
 * Aaron's word (Dec 12, 2026, 18:19 PST) gives the seats
 * their door: a "Become a tester" button with limited
 * spots — a seller clicks, enters their email, and holds a
 * seat; when the spots run out, it says "Closed". So the
 * claim stands beside the join on this same core and this
 * same list: email only, no name asked or stored, behind
 * the same honeypot and the same rate fence. A claim past
 * the thirteenth stores nothing and answers closed, so the
 * road itself can never seat a fourteenth tester, whatever
 * any page shows. No seat is approved by name anywhere in
 * the copy — Aaron's word on that was "No."
 *
 * The fence, in the house manner: a honeypot field a human
 * never fills (a filled honeypot is answered with the
 * thank-you shape and stores nothing), shape caps on both
 * fields, and a rate fence per connection (joins counted by
 * a hash of the connection's address; the address itself is
 * never kept). An address already standing is answered
 * kindly, as standing, and is never written twice.
 *
 * The store is injected with the hosted gate's own shape
 * ({ getText, setText, getJSON, setJSON }); the Blobs store
 * "spatt-waitlist" stands behind the function face, and the
 * double beside this file serves the proofs.
 */

import { createHash } from "node:crypto";

const EMAIL_SHAPE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
export const WAITLIST_NAME_MAX = 80;
export const WAITLIST_EMAIL_MAX = 254;
export const WAITLIST_RATE_MAX = 5;          /* joins per connection per window */
export const WAITLIST_RATE_WINDOW_MS = 60 * 60 * 1000;
export const TESTER_SEATS = 13;              /* Aaron, Dec 12, 2026: the first 13 to sign up */

const LIST_KEY = "list";
const FENCE_KEY = "fence";

export function hashConnection(ip) {
  return createHash("sha256").update("spatt-waitlist:" + String(ip || "")).digest("hex").slice(0, 24);
}

export function normaliseWaitlistEmail(raw) {
  if (typeof raw !== "string") return null;
  const email = raw.trim().toLowerCase();
  if (email.length === 0 || email.length > WAITLIST_EMAIL_MAX) return null;
  return EMAIL_SHAPE.test(email) ? email : null;
}

export function normaliseWaitlistName(raw) {
  if (typeof raw !== "string") return null;
  const name = raw.replace(/\s+/g, " ").trim();
  if (name.length === 0 || name.length > WAITLIST_NAME_MAX) return null;
  return name;
}

async function readList(store) {
  const list = await store.getJSON(LIST_KEY);
  return Array.isArray(list) ? list : [];
}

/**
 * The standing of the list, and of one place in it. Counts
 * only: how many stand signed up, how many of the thirteen
 * tester seats stand left, and — for a place the caller
 * names as their own — whether that place holds a seat.
 * Nothing here carries a name or an address.
 */
export function standingOf(list, place) {
  const joined = Array.isArray(list) ? list.length : 0;
  const out = {
    joined,
    testerSeats: TESTER_SEATS,
    testerSeatsLeft: Math.max(0, TESTER_SEATS - joined),
  };
  if (typeof place === "number" && place >= 1) {
    out.place = place;
    out.tester = place <= TESTER_SEATS;
  }
  return out;
}

/* The words a join answer speaks, by the joiner's own place. */
function joinWords(place) {
  if (place <= TESTER_SEATS) {
    return "You stand on the list, at number " + place + " of the first thirteen: you hold a tester seat. A tester's founding standing is given, not sold. When SPATT opens, the letter will find you.";
  }
  return "You stand on the list, at number " + place + ". The thirteen tester seats stand filled ahead of you; the founding price of $19 is yours when SPATT opens, and the letter will find you.";
}

function alreadyWords(place) {
  if (place <= TESTER_SEATS) {
    return "That address already stands on the list, at number " + place + ": a tester seat. You are counted once, and the letter will find you. Nothing was written twice.";
  }
  return "That address already stands on the list, at number " + place + ". You are counted once, and the letter will find you. Nothing was written twice.";
}

/* The words a claim answer speaks (Aaron, Dec 12, 2026,
 * 18:19 PST): a seat is held, in the taker's own place. */
function claimWords(place) {
  return "You hold tester seat " + place + " of thirteen. A tester's founding standing is given, not sold. When SPATT opens, the letter will find you.";
}

function claimAlreadyWords(place) {
  if (place <= TESTER_SEATS) {
    return "That address already holds tester seat " + place + " of thirteen. You are counted once, and the letter will find you. Nothing was written twice.";
  }
  return "That address already stands on the list, at number " + place + ". The thirteen tester seats stand filled ahead of you; the founding price of $19 is yours when SPATT opens, and the letter will find you. Nothing was written twice.";
}

const CLAIM_CLOSED_WORDS = "The thirteen tester seats stand filled, and claiming is closed. The founding price of $19 stands next, when SPATT opens.";

/**
 * One join. body: { name, email, door } — "door" is the
 * honeypot: a field the page hides from humans. Outcomes
 * are named results carrying the words the page shows.
 */
export async function joinWaitlist(store, body, ctx) {
  const at = (ctx && ctx.at) || new Date().toISOString();

  /* The honeypot: answered as a join, stored as nothing. */
  if (body && typeof body.door === "string" && body.door.trim() !== "") {
    return { status: 200, json: { ok: true, fenced: true,
      words: "You stand on the list. When SPATT opens, the letter will find you. Watch your inbox on the day." } };
  }

  const name = normaliseWaitlistName(body && body.name);
  if (!name) {
    return { status: 400, json: { ok: false, reason: "name-shape",
      words: "Leave the name you sell under, or your own name, in a short form. Nothing was stored." } };
  }
  const email = normaliseWaitlistEmail(body && body.email);
  if (!email) {
    return { status: 400, json: { ok: false, reason: "email-shape",
      words: "That does not read as an email address. Check it and try again. Nothing was stored." } };
  }
  if (!store) {
    return { status: 503, json: { ok: false, reason: "store-unconfigured",
      words: "The sign-up list is not standing yet, and nothing was stored. Write to codexofrealityshop@gmail.com and ask to be put on the list by hand." } };
  }

  /* The rate fence: joins per connection, counted by hash. */
  const fence = (await store.getJSON(FENCE_KEY)) || {};
  const key = hashConnection(ctx && ctx.ip);
  const now = Date.parse(at) || Date.now();
  const recent = (Array.isArray(fence[key]) ? fence[key] : [])
    .filter((t) => typeof t === "number" && now - t < WAITLIST_RATE_WINDOW_MS);
  if (recent.length >= WAITLIST_RATE_MAX) {
    return { status: 429, json: { ok: false, reason: "rate-fence",
      words: "Too many joins from this connection just now. Wait a little and try once more. The list is not going anywhere." } };
  }
  recent.push(now);
  fence[key] = recent;
  await store.setJSON(FENCE_KEY, fence);

  const list = await readList(store);
  const standingAt = list.findIndex((e) => e && e.email === email);
  if (standingAt >= 0) {
    const place = standingAt + 1;
    return { status: 200, json: { ok: true, already: true,
      standing: standingOf(list, place),
      words: alreadyWords(place) } };
  }
  list.push({ name, email, at, source: "spatt-page" });
  await store.setJSON(LIST_KEY, list);
  const place = list.length;
  return { status: 200, json: { ok: true, already: false,
    standing: standingOf(list, place),
    words: joinWords(place) } };
}

/**
 * One claim. body: { email, door } — "door" is the same
 * honeypot. Aaron's Dec 12, 2026 (18:19 PST) shape: email
 * only; no name is asked or stored, and the entry stands
 * on the same ordered list as a join, so a seat is a place
 * in the one list and the counting never splits. A claim
 * while seats stand open takes the next place; an address
 * already standing is counted once and hears its own
 * place; a claim when the seats stand filled stores
 * nothing and answers closed.
 */
export async function claimWaitlist(store, body, ctx) {
  const at = (ctx && ctx.at) || new Date().toISOString();

  /* The honeypot: answered as a claim, stored as nothing. */
  if (body && typeof body.door === "string" && body.door.trim() !== "") {
    return { status: 200, json: { ok: true, fenced: true,
      words: "You stand on the list. When SPATT opens, the letter will find you. Watch your inbox on the day." } };
  }

  const email = normaliseWaitlistEmail(body && body.email);
  if (!email) {
    return { status: 400, json: { ok: false, reason: "email-shape",
      words: "That does not read as an email address. Check it and try again. Nothing was stored." } };
  }
  if (!store) {
    return { status: 503, json: { ok: false, reason: "store-unconfigured",
      words: "The sign-up list is not standing yet, and nothing was stored. Write to codexofrealityshop@gmail.com and ask to be put on the list by hand." } };
  }

  /* The rate fence: the standing fence, shared with joins. */
  const fence = (await store.getJSON(FENCE_KEY)) || {};
  const key = hashConnection(ctx && ctx.ip);
  const now = Date.parse(at) || Date.now();
  const recent = (Array.isArray(fence[key]) ? fence[key] : [])
    .filter((t) => typeof t === "number" && now - t < WAITLIST_RATE_WINDOW_MS);
  if (recent.length >= WAITLIST_RATE_MAX) {
    return { status: 429, json: { ok: false, reason: "rate-fence",
      words: "Too many joins from this connection just now. Wait a little and try once more. The list is not going anywhere." } };
  }
  recent.push(now);
  fence[key] = recent;
  await store.setJSON(FENCE_KEY, fence);

  const list = await readList(store);
  const standingAt = list.findIndex((e) => e && e.email === email);
  if (standingAt >= 0) {
    const place = standingAt + 1;
    return { status: 200, json: { ok: true, already: true,
      standing: standingOf(list, place),
      words: claimAlreadyWords(place) } };
  }
  if (list.length >= TESTER_SEATS) {
    return { status: 200, json: { ok: false, closed: true, reason: "seats-filled",
      standing: standingOf(list),
      words: CLAIM_CLOSED_WORDS } };
  }
  list.push({ name: "", email, at, source: "spatt-claim" });
  await store.setJSON(LIST_KEY, list);
  const place = list.length;
  return { status: 200, json: { ok: true, already: false, claimed: true,
    standing: standingOf(list, place),
    words: claimWords(place) } };
}

/**
 * The public standing: counts only, read from the list
 * itself, so the number a visitor sees is the number the
 * list keeps — it cannot drift from the seats themselves.
 * No house key: there is nothing private in a count.
 */
export async function readStanding(store) {
  if (!store) {
    return { status: 503, json: { ok: false, reason: "store-unconfigured",
      words: "The sign-up list is not standing yet." } };
  }
  const list = await readList(store);
  return { status: 200, json: { ok: true, standing: standingOf(list) } };
}

/**
 * Aaron's readout. Answers the list only when the face has
 * proven the house key; otherwise it refuses plainly and
 * shows nothing — the list is never read back any other way.
 */
export async function readWaitlist(store, ctx) {
  if (!ctx || !ctx.houseKeyOk) {
    return { status: 403, json: { ok: false, reason: "house-key",
      words: "The founding list answers only to the house key." } };
  }
  if (!store) {
    return { status: 503, json: { ok: false, reason: "store-unconfigured",
      words: "The sign-up list is not standing yet." } };
  }
  const list = await readList(store);
  return { status: 200, json: { ok: true, count: list.length, list } };
}

/** The one handler the face calls, in the gate's own shape. */
export async function handleWaitlist(store, action, body, ctx) {
  if (action === "join") return joinWaitlist(store, body || {}, ctx || {});
  if (action === "claim") return claimWaitlist(store, body || {}, ctx || {});
  if (action === "standing") return readStanding(store);
  if (action === "list") return readWaitlist(store, ctx || {});
  return { status: 400, json: { ok: false, error: "unknown action" } };
}
