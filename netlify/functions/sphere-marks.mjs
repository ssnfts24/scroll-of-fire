/*
 * The group Sphere's marks bridge — the receiving address
 * (Dec 5, 2026).
 *
 * Served by Netlify at /.netlify/functions/sphere-marks on
 * codexofreality.org only. This is the site end of the bridge
 * the group Sphere design (Dec 4, 2026) drew and Aaron ruled
 * on the same day: the house's Spark bot pushes the house's
 * meeting marks here, and the Sphere page, standing inside
 * Discord as the group's Activity, reads them back from this
 * same address, same origin as the page itself.
 *
 * WHAT CROSSES. One small file and nothing else: the marks
 * feed. For each meeting exactly three fields — the Pattern
 * day index (whole days from the Pattern anchor, Moon 1
 * Day 1 of Pattern Year 1), the topic in the setter's own
 * words, and the setter's stable colour — under the time the
 * file was written. Never who set it, never where, never who
 * is named in it, never a time finer than the day. The write
 * side of this function enforces that shape: a feed carrying
 * anything else is refused whole, so what is stored here is
 * three fields wide by construction, not by trust.
 *
 * THE GATE (Aaron's ruling 1, Dec 4, 2026: the secret address
 * and feed key now; the stronger Discord sign-in gate is a
 * later stage). The write requires the feed key, held in this
 * host's environment as SPHERE_MARKS_KEY and in the bot's
 * environment beside its token, never in any repo. Without
 * the key set, or with the wrong key, the write fails closed.
 * The read is the address itself: anyone who learns the full
 * address can read three fields that hold no names and no
 * places, which is the honest limit the design states.
 *
 *   POST  { writtenAt, marks: [{ day, topic, color }] }
 *         with header x-sphere-marks-key -> stores the feed
 *   GET   -> the stored feed, or a plainly empty one when no
 *            feed has ever been written
 *
 * The store is a Netlify Blobs store ("sphere-marks"), read
 * and written with strong consistency, the conventions the
 * Spark seat's function keeps. If the store cannot be
 * reached, the read answers an empty feed marked as not
 * written, and the Sphere stands without marks and says so,
 * rather than showing anything stale as fresh.
 *
 * THE KEEPER FEED (Dec 9, 2026 — the easy documentation
 * road). The same bridge carries a second, private feed at
 * ?feed=keeper: the keeper's own witnessed moments, stood
 * from the Living Day app — his words whole and a picture
 * reference (a shelf name, never an address; the bytes never
 * ride the feed). Those marks carry his words and his
 * screens, so this carriage is keyed on BOTH roads, read
 * and write, under its own key (SPHERE_KEEPER_KEY, distinct
 * from the house's; neither key unlocks the other's feed),
 * and it fails closed in the house shapes: no key set on
 * the host, 503; the wrong key, 403. Same store, its own
 * key inside it ("keeper-feed"), the same whole-feed,
 * shape-enforced discipline. No feed parameter at all is
 * the house road above, behaviour unchanged; a feed value
 * this bridge does not carry is refused whole.
 *
 *   POST  ?feed=keeper { writtenAt, marks: [{ day, topic,
 *         words, image, color }] } with the keeper key
 *         -> stores the keeper feed
 *   GET   ?feed=keeper with the keeper key -> the stored
 *         keeper feed, or a plainly empty one
 *
 * THE PACKED READ (Dec 12, 2026, the outside shaping,
 * Workstream 2). Either road's GET gains a packed form,
 * ?format=packed, riding beside the plain read: no format
 * parameter is the plain JSON read above, behaviour
 * unchanged, and the canonical stored record stays plain
 * JSON exactly as today. POST never packs; the parameter
 * is a read's shape only. A format value this bridge does
 * not carry is refused whole (400), in the house shapes.
 *
 * The packed form is the tiny-mark language's TEXT form
 * (the bench proof of Dec 12, 2026, Load 2, whose lawful
 * shape it follows): one framing header line carrying the
 * dictionary stamp (aab97673), the road, the feed's written
 * time byte-exact, and a CRC-32 check of the store text
 * under it; then the marks as tiny records, two per mark:
 * a prose record (topic as the title stream, and for the
 * keeper the words as the body stream, judged canonically
 * like all library prose) and a data record whose D: block
 * carries the reference line (day, colour, and for the
 * keeper the image) whole and byte-exact. The encoder is
 * lib/sphere-marks-tinymark.mjs, a port of the office's
 * codec proven byte-identical against it; the client
 * decoder stands alone as docs/assets/js/sphere-marks-
 * packed.js, stamp-verified, refusing whole on any
 * mismatch. It is deliberately the text form, not the
 * TMPK binary pack: the reasoning stands in the lib
 * module's own header. The response carries content type
 * text/plain; charset=utf-8 and the header
 * x-sphere-marks-format: tinymark-text tm-1. Key
 * discipline is untouched: the keeper packed read is
 * keyed exactly as the plain keeper read, wrong key 403,
 * no host key 503, before any packing happens.
 */

import { createHash, timingSafeEqual } from "node:crypto";

const TOPIC_CAP = 140;
const WORDS_CAP = 2000;
const IMAGE_CAP = 200;
const MARKS_CAP = 500;
const COLOR_SHAPE = /^#[0-9a-fA-F]{6}$/;

function json(body, status) {
  return new Response(JSON.stringify(body), {
    status: status || 200,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store"
    }
  });
}

function emptyFeed(reason) {
  return { writtenAt: null, marks: [], note: reason };
}

/* A constant-time key comparison (site security hardening,
 * Dec 9, 2026), in the house manner of spark-house's
 * houseKeyMatches: both sides are hashed first, so the
 * digests compared are always the same length and neither
 * timing nor length can worry the key out of the door a
 * byte at a time. A missing key on either side never
 * matches. */
function keyMatches(offered, expected) {
  if (!offered || !expected) return false;
  const a = createHash("sha256").update(String(offered), "utf8").digest();
  const b = createHash("sha256").update(String(expected), "utf8").digest();
  return timingSafeEqual(a, b);
}

/* The feed's shape, enforced on the way in. Returns the
 * cleaned feed, or null when the offered file is not the
 * feed: wrong shape anywhere refuses the whole file. */
function cleanFeed(payload) {
  if (!payload || typeof payload !== "object") return null;
  const writtenAt = Date.parse(payload.writtenAt || "");
  if (!Number.isFinite(writtenAt)) return null;
  if (!Array.isArray(payload.marks)) return null;
  if (payload.marks.length > MARKS_CAP) return null;
  const marks = [];
  for (const mark of payload.marks) {
    if (!mark || typeof mark !== "object") return null;
    const keys = Object.keys(mark).sort();
    if (keys.join(",") !== "color,day,topic") return null;
    const day = Number(mark.day);
    if (!Number.isFinite(day) || Math.round(day) !== day) return null;
    if (day < -20000 || day > 20000) return null;
    const topic = String(mark.topic || "").trim();
    if (!topic || topic.length > TOPIC_CAP) return null;
    const color = String(mark.color || "");
    if (!COLOR_SHAPE.test(color)) return null;
    marks.push({ day, topic, color });
  }
  marks.sort((a, b) => a.day - b.day);
  return {
    writtenAt: new Date(writtenAt).toISOString(),
    marks
  };
}

/* The keeper feed's shape, enforced on the way in, the
 * house discipline carried whole: keys exactly color, day,
 * image, topic, words; the day the house's reckoning; the
 * topic the one line, capped as the house caps it; the
 * words the keeper's own, verbatim, capped at 2000; the
 * image a reference only — a scheme or a leading slash is
 * refused whole, so an address can never ride the feed.
 * Wrong shape anywhere refuses the whole file. */
function cleanKeeperFeed(payload) {
  if (!payload || typeof payload !== "object") return null;
  const writtenAt = Date.parse(payload.writtenAt || "");
  if (!Number.isFinite(writtenAt)) return null;
  if (!Array.isArray(payload.marks)) return null;
  if (payload.marks.length > MARKS_CAP) return null;
  const marks = [];
  for (const mark of payload.marks) {
    if (!mark || typeof mark !== "object") return null;
    const keys = Object.keys(mark).sort();
    if (keys.join(",") !== "color,day,image,topic,words") return null;
    const day = Number(mark.day);
    if (!Number.isFinite(day) || Math.round(day) !== day) return null;
    if (day < -20000 || day > 20000) return null;
    const topic = String(mark.topic || "").trim();
    if (!topic || topic.length > TOPIC_CAP) return null;
    if (typeof mark.words !== "string") return null;
    if (!mark.words.trim() || mark.words.length > WORDS_CAP) return null;
    if (typeof mark.image !== "string") return null;
    if (mark.image.length > IMAGE_CAP) return null;
    if (mark.image.includes("://") || mark.image.startsWith("/")) return null;
    const color = String(mark.color || "");
    if (!COLOR_SHAPE.test(color)) return null;
    marks.push({ day, topic, words: mark.words, image: mark.image, color });
  }
  marks.sort((a, b) => a.day - b.day);
  return {
    writtenAt: new Date(writtenAt).toISOString(),
    marks
  };
}

async function openStore() {
  const blobs = await import("@netlify/blobs");
  return blobs.getStore({ name: "sphere-marks", consistency: "strong" });
}

/* The packed read's answer: the feed encoded in the tiny
 * text form by the lib encoder (loaded on this road only,
 * so the plain roads never pay for the dictionary). The
 * stored record is untouched; this is a wire shape. */
async function packed(feed, road) {
  const { encodeFeedPacked } = await import(
    "./lib/sphere-marks-tinymark.mjs");
  return new Response(encodeFeedPacked(feed, road), {
    status: 200,
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "cache-control": "no-store",
      "x-sphere-marks-format": "tinymark-text tm-1"
    }
  });
}

/* A format parameter this bridge does not carry refuses
 * the read whole, before the store is touched. No format
 * parameter at all is the plain read, exactly as before. */
function formatRefused(format) {
  if (format === null || format === "packed") return null;
  return json(
    { ok: false, error: "That format is not a format this bridge carries." },
    400);
}

/* The keeper road: both directions keyed, under the
 * keeper key only. The same header carries it; the value
 * is the keeper's, and the house's key does not match it. */
async function keeperRoad(req, format) {
  if (req.method !== "GET" && req.method !== "POST") {
    return json({ ok: false, error: "Method not allowed." }, 405);
  }
  const expected = (process.env.SPHERE_KEEPER_KEY || "").trim();
  if (!expected) {
    return json({ ok: false, error: "The keeper key is not set on this host." }, 503);
  }
  const offered = (req.headers.get("x-sphere-marks-key") || "").trim();
  if (!keyMatches(offered, expected)) {
    return json({ ok: false, error: "The keeper key did not match." }, 403);
  }
  if (req.method === "GET") {
    const refused = formatRefused(format);
    if (refused) return refused;
    let feed = null;
    try {
      const store = await openStore();
      const stored = await store.get("keeper-feed", { type: "json" });
      if (stored && Array.isArray(stored.marks)) feed = stored;
    } catch {
      /* the store being unreachable reads as never written */
    }
    if (format === "packed") {
      return packed(
        feed || { writtenAt: null, marks: [] }, "keeper");
    }
    if (feed) return json(feed);
    return json(emptyFeed("No keeper marks have been written yet."));
  }
  let payload;
  try {
    payload = await req.json();
  } catch {
    return json({ ok: false, error: "That feed could not be read." }, 400);
  }
  const feed = cleanKeeperFeed(payload);
  if (!feed) {
    return json({ ok: false, error: "That file is not the keeper marks feed." }, 400);
  }
  const store = await openStore();
  await store.setJSON("keeper-feed", feed);
  return json({ ok: true, marks: feed.marks.length, writtenAt: feed.writtenAt });
}

export default async function handler(req) {
  try {
    const params = new URL(req.url).searchParams;
    const feedParam = params.get("feed");
    const format = params.get("format");
    if (feedParam !== null && feedParam !== "keeper") {
      return json({ ok: false, error: "That feed is not a feed this bridge carries." }, 400);
    }
    if (feedParam === "keeper") {
      return await keeperRoad(req, format);
    }
    if (req.method === "GET") {
      const refused = formatRefused(format);
      if (refused) return refused;
      let feed = null;
      try {
        const store = await openStore();
        const stored = await store.get("house-feed", { type: "json" });
        if (stored && Array.isArray(stored.marks)) feed = stored;
      } catch {
        /* the store being unreachable reads as never written */
      }
      if (format === "packed") {
        return packed(feed || { writtenAt: null, marks: [] }, "house");
      }
      if (feed) return json(feed);
      return json(emptyFeed("No marks feed has been written yet."));
    }

    if (req.method === "POST") {
      const expected = (process.env.SPHERE_MARKS_KEY || "").trim();
      if (!expected) {
        return json({ ok: false, error: "The feed key is not set on this host." }, 503);
      }
      const offered = (req.headers.get("x-sphere-marks-key") || "").trim();
      if (!keyMatches(offered, expected)) {
        return json({ ok: false, error: "The feed key did not match." }, 403);
      }
      let payload;
      try {
        payload = await req.json();
      } catch {
        return json({ ok: false, error: "That feed could not be read." }, 400);
      }
      const feed = cleanFeed(payload);
      if (!feed) {
        return json({ ok: false, error: "That file is not the marks feed." }, 400);
      }
      const store = await openStore();
      await store.setJSON("house-feed", feed);
      return json({ ok: true, marks: feed.marks.length, writtenAt: feed.writtenAt });
    }

    return json({ ok: false, error: "Method not allowed." }, 405);
  } catch {
    return json({ ok: false, error: "The marks bridge is not answering just now." }, 500);
  }
}

/* Exported for the build's own tests: the shape laws, pure. */
export { cleanFeed, cleanKeeperFeed };
