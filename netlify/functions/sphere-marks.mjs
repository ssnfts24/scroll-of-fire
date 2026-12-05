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
 */

const TOPIC_CAP = 140;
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

async function openStore() {
  const blobs = await import("@netlify/blobs");
  return blobs.getStore({ name: "sphere-marks", consistency: "strong" });
}

export default async function handler(req) {
  try {
    if (req.method === "GET") {
      try {
        const store = await openStore();
        const feed = await store.get("house-feed", { type: "json" });
        if (feed && Array.isArray(feed.marks)) return json(feed);
      } catch {
        /* the store being unreachable reads as never written */
      }
      return json(emptyFeed("No marks feed has been written yet."));
    }

    if (req.method === "POST") {
      const expected = (process.env.SPHERE_MARKS_KEY || "").trim();
      if (!expected) {
        return json({ ok: false, error: "The feed key is not set on this host." }, 503);
      }
      const offered = (req.headers.get("x-sphere-marks-key") || "").trim();
      if (!offered || offered !== expected) {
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

/* Exported for the build's own tests: the shape law, pure. */
export { cleanFeed };
