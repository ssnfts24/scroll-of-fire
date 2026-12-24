/*
 * THE GUIDING — the site's side (House App Standard §9;
 * Aaron, Dec 24, 2026, 09:48 PST: "the Spark can seamlessly
 * guide them between each app no matter where they land —
 * that's the idea", widened the same call: "That goes for
 * every single app too. Every single thing.").
 *
 * The law's lines, and where this core keeps them:
 *   - Land anywhere, and the keeper's own Spark leads
 *     onward. The site's leads stand on the standing roads —
 *     the Ask's journeys (spark-intro.js) and the Doors of
 *     the Spark's panel (spark-presence.js) — and every led
 *     journey leaves the arrival note this core reads.
 *   - Each landing is checked before it is spoken, and the
 *     landing is spoken by the side that RECEIVES it, never
 *     by the side that sends. So the note a journey leaves
 *     carries the PLACE ONLY — its page and its path — and
 *     never a line of text: a sender cannot put words in the
 *     far side's mouth. The receiving side checks the
 *     landing against its own standing (this page is the
 *     place the note names; the note is fresh; the place
 *     stands in the knowledge the receiver itself holds)
 *     and only then composes the arrival line, from the
 *     place's own name and telling, on its own side.
 *   - An unchecked landing is never spoken: a note that
 *     names another page, a stale note, a place the
 *     knowledge does not hold — each is spent in silence,
 *     exactly as a refused crossing answers with silence
 *     about everything but the one plain refusal.
 *
 * This core is pure — storage-free, date-free but for the
 * moment handed in — like spark-wayfinding.js beside it.
 * The browser layers (spark-intro.js leaving the note,
 * spark-presence.js receiving it) hand in the session's
 * note, this page's name, the knowledge, and the moment;
 * the core hands back the line, or nothing.
 *
 * Struck Dec 24, 2026 — the One Massive Update, the website
 * strike. Before this strike the arrival word was composed
 * by the SENDING side and carried in the note whole
 * (leaveArrival's line): the far side checked the page and
 * the freshness, but spoke the sender's words. The check
 * now stands where §9 puts it, and the words are the
 * receiver's.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  root.SparkGuiding = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const VERSION = "spark-guiding/1.0.0";

  /* The note's freshness, as it has stood since the arrival
   * word was first struck (Nov 30, 2026): two minutes. A
   * journey's landing is a moment, not a memory. */
  const FRESH_MS = 120000;

  /* The note a led journey leaves, v2: the place only.
   * { page, path, at } — the file's name for the far side's
   * page check, the root-relative path the knowledge names
   * the place by, and the moment it was left. No line: the
   * words are the receiver's to compose, or no words stand. */
  function noteFor({ href, at } = {}) {
    if (!href || typeof href !== "string") return null;
    const clean = href.split("#")[0].split("?")[0];
    if (!clean.endsWith(".html")) return null;
    return { page: clean.split("/").pop(), path: clean, at: typeof at === "number" ? at : null };
  }

  /* The receiving side's check, whole: the note stands, it
   * names THIS page, it is fresh, and the place it names
   * stands in the knowledge handed in. Returns the place,
   * or null — and null is spoken as silence. */
  function landingPlace({ note, herePage, places, now } = {}) {
    if (!note || typeof note !== "object") return null;
    if (typeof note.page !== "string" || note.page !== herePage) return null;
    if (typeof note.at !== "number" || typeof now !== "number") return null;
    if (now - note.at > FRESH_MS) return null;
    if (typeof note.path !== "string" || !note.path) return null;
    const list = Array.isArray(places) ? places : [];
    return list.find((p) => p && p.path === note.path) || null;
  }

  /* The landing line, composed by the receiving side from
   * the place's own record — the same shape the road has
   * always spoken ("This is <place>. <its telling>"), now
   * struck where §9 puts it: here, after the check. */
  function landingLineFor(input) {
    const place = landingPlace(input);
    if (!place) return null;
    return `This is ${place.name}. ${place.about}`;
  }

  return { VERSION, FRESH_MS, noteFor, landingPlace, landingLineFor };
});
