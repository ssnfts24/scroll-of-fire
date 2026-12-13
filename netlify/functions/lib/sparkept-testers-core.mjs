"use strict";
/*
 * Sparkept's tester list core (Dec 12, 2026).
 *
 * Aaron's order (Dec 12, 2026, 18:25 PST): "Do the same
 * tester claim process as spatt with sparkept." The SPATT
 * claim he ruled the same evening (18:19 PST) stands
 * settled in its own paper: a "Become a tester" button with
 * limited spots; they click to become a tester and enter
 * their email; if the spots run out, it says closed. And on
 * whether the page should speak a seat-approval step:
 * "No." Seating is first-come claiming by the button.
 *
 * This list is Sparkept's own: its own core, its own store
 * ("sparkept-testers" behind the function face), never
 * SPATT's list or store. The two tester programmes are
 * separate; nothing is shared but the shapes, which are the
 * standing shapes of the SPATT founding wait list and of
 * this page's own comments road: an ordered list in an
 * injected store, a honeypot a human never fills, shape
 * caps, and a rate fence per connection counted by a hash
 * of the connection's address, which is itself never kept.
 *
 * The order, in Sparkept's ruled prices: the first thirteen
 * to claim are the testers, and the app is free to them
 * (the posted tester call's standing promise); then the
 * founding price, $29; then the standard price, $49. A
 * claim while seats stand open takes the next seat; an
 * address already standing is counted once and answered
 * with its own place; a claim for a new address when the
 * seats stand filled stores nothing and answers closed, so
 * this road can never seat a fourteenth tester, whatever
 * the page shows.
 *
 * The counting stands on the list alone: the public
 * "standing" answer reports counts only (how many stand,
 * how many of the thirteen seats stand left), never a name
 * or an address; a claim answer tells the claimer their own
 * place, and no one else's. The only readout of who stands
 * is Aaron's, behind the house key for this surface
 * (SPARKEPT_HOUSE_KEY, checked by the function face,
 * failing closed) — that is how he reads who holds the
 * seats, to send the app and start the Play clock.
 *
 * An entry is exactly three fields: email, at, source.
 * Nothing else is stored.
 */

import { createHash } from "node:crypto";

const EMAIL_SHAPE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
export const TESTER_EMAIL_MAX = 254;         /* the wait list's shape */
export const TESTER_SEATS = 13;              /* Aaron, Dec 12, 2026: the first 13 to claim */
export const TESTER_RATE_MAX = 5;            /* claims per connection per window */
export const TESTER_RATE_WINDOW_MS = 60 * 60 * 1000;

const LIST_KEY = "list";
const FENCE_KEY = "fence";

export function hashConnection(ip) {
  return createHash("sha256").update("sparkept-testers:" + String(ip || "")).digest("hex").slice(0, 24);
}

export function normaliseTesterEmail(raw) {
  if (typeof raw !== "string") return null;
  const email = raw.trim().toLowerCase();
  if (email.length === 0 || email.length > TESTER_EMAIL_MAX) return null;
  return EMAIL_SHAPE.test(email) ? email : null;
}

async function readList(store) {
  const list = await store.getJSON(LIST_KEY);
  return Array.isArray(list) ? list : [];
}

async function readFence(store) {
  const fence = await store.getJSON(FENCE_KEY);
  return fence && typeof fence === "object" && !Array.isArray(fence) ? fence : {};
}

/**
 * The standing of the list, and of one place in it. Counts
 * only: how many stand, how many of the thirteen tester
 * seats stand left, and — for a place the caller names as
 * their own — whether that place holds a seat. Nothing
 * here carries an address.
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

/* The words a claim answer speaks, by the claimer's own place. */
function seatWords(place) {
  return "You hold tester seat " + place + " of thirteen. The app is free to you as a tester. When Sparkept opens, the letter will find you.";
}

function alreadyWords(place) {
  if (place <= TESTER_SEATS) {
    return "That address already holds tester seat " + place + " of thirteen. You are counted once, and the letter will find you. Nothing was written twice.";
  }
  return "That address already stands on the list, at number " + place + ". The thirteen tester seats stand filled ahead of you; the founding price of $29 is yours when Sparkept opens, and the letter will find you. Nothing was written twice.";
}

function closedWords() {
  return "The thirteen tester seats stand filled, and claiming is closed. The founding price of $29 stands next, when Sparkept opens.";
}

/**
 * One claim. body: { email, door } — "door" is the
 * honeypot: a field the page hides from humans. Outcomes
 * are named results carrying the words the page shows.
 */
export async function claimSeat(store, body, ctx) {
  const at = (ctx && ctx.at) || new Date().toISOString();

  /* The honeypot: answered as a claim, stored as nothing. */
  if (body && typeof body.door === "string" && body.door.trim() !== "") {
    return { status: 200, json: { ok: true, fenced: true,
      words: "You stand on the list. When Sparkept opens, the letter will find you." } };
  }

  const email = normaliseTesterEmail(body && body.email);
  if (!email) {
    return { status: 400, json: { ok: false, reason: "email-shape",
      words: "That does not read as an email address. Check it and try again. Nothing was stored." } };
  }
  if (!store) {
    return { status: 503, json: { ok: false, reason: "store-unconfigured",
      words: "The tester list is not standing yet, and nothing was stored. Questions go to the support address: codexofrealitysupport@gmail.com." } };
  }

  /* The rate fence: claims per connection, counted by hash. */
  const fence = await readFence(store);
  const key = hashConnection(ctx && ctx.ip);
  const now = Date.parse(at) || Date.now();
  const recent = (Array.isArray(fence[key]) ? fence[key] : [])
    .filter((t) => typeof t === "number" && now - t < TESTER_RATE_WINDOW_MS);
  if (recent.length >= TESTER_RATE_MAX) {
    return { status: 429, json: { ok: false, reason: "rate-fence",
      words: "Too many claims from this connection just now. Wait a little and try once more. The list is not going anywhere." } };
  }
  recent.push(now);
  fence[key] = recent;
  await store.setJSON(FENCE_KEY, fence);

  const list = await readList(store);

  /* An address already standing is counted once, and hears
   * its own place: a seat-holder hears their seat; a later
   * place hears its place. Nothing is written twice. */
  const standingAt = list.findIndex((e) => e && e.email === email);
  if (standingAt >= 0) {
    const place = standingAt + 1;
    return { status: 200, json: { ok: true, already: true,
      standing: standingOf(list, place),
      words: alreadyWords(place) } };
  }

  /* The seats stand filled: a new claim stores nothing, so
   * this road can never seat a fourteenth tester. */
  if (list.length >= TESTER_SEATS) {
    return { status: 200, json: { ok: true, closed: true,
      standing: standingOf(list),
      words: closedWords() } };
  }

  list.push({ email, at, source: "sparkept-page" });
  await store.setJSON(LIST_KEY, list);
  const place = list.length;
  return { status: 200, json: { ok: true, already: false,
    standing: standingOf(list, place),
    words: seatWords(place) } };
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
      words: "The tester list is not standing yet." } };
  }
  const list = await readList(store);
  return { status: 200, json: { ok: true, standing: standingOf(list) } };
}

/**
 * Aaron's readout. Answers the list only when the face has
 * proven the house key; otherwise it refuses plainly and
 * shows nothing — the list is never read back any other
 * way. This is how Aaron reads who holds the seats.
 */
export async function readTesters(store, ctx) {
  if (!ctx || !ctx.houseKeyOk) {
    return { status: 403, json: { ok: false, reason: "house-key",
      words: "The tester list answers only to the house key." } };
  }
  if (!store) {
    return { status: 503, json: { ok: false, reason: "store-unconfigured",
      words: "The tester list is not standing yet." } };
  }
  const list = await readList(store);
  return { status: 200, json: { ok: true, count: list.length, list } };
}

/** The one handler the face calls, in the gate's own shape. */
export async function handleTesters(store, action, body, ctx) {
  switch (action) {
    case "claim": return claimSeat(store, body || {}, ctx || {});
    case "standing": return readStanding(store);
    case "list": return readTesters(store, ctx || {});
    default:
      return { status: 400, json: { ok: false, reason: "action",
        words: "That is not a road this door carries." } };
  }
}
