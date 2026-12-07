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
 * One join. body: { name, email, door } — "door" is the
 * honeypot: a field the page hides from humans. Outcomes
 * are named results carrying the words the page shows.
 */
export async function joinWaitlist(store, body, ctx) {
  const at = (ctx && ctx.at) || new Date().toISOString();

  /* The honeypot: answered as a join, stored as nothing. */
  if (body && typeof body.door === "string" && body.door.trim() !== "") {
    return { status: 200, json: { ok: true, fenced: true,
      words: "You stand on the founding list. When SPATT opens, the list hears first, at the founding price. Watch your inbox on the day." } };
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
      words: "The founding list is not standing yet, and nothing was stored. Write to codexofrealityshop@gmail.com and ask to be put on the list by hand." } };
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
  if (list.some((e) => e && e.email === email)) {
    return { status: 200, json: { ok: true, already: true,
      words: "That address already stands on the founding list. You are counted once, and the letter will find you. Nothing was written twice." } };
  }
  list.push({ name, email, at, source: "spatt-page" });
  await store.setJSON(LIST_KEY, list);
  return { status: 200, json: { ok: true, already: false,
    words: "You stand on the founding list. When SPATT opens, the list hears first, at the founding price. Watch your inbox on the day." } };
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
      words: "The founding list is not standing yet." } };
  }
  const list = await readList(store);
  return { status: 200, json: { ok: true, count: list.length, list } };
}

/** The one handler the face calls, in the gate's own shape. */
export async function handleWaitlist(store, action, body, ctx) {
  if (action === "join") return joinWaitlist(store, body || {}, ctx || {});
  if (action === "list") return readWaitlist(store, ctx || {});
  return { status: 400, json: { ok: false, error: "unknown action" } };
}
