"use strict";
/*
 * The hosted-shop gate's core (Dec 6, 2026): pure screen,
 * shaping, and handling logic for SPATT's hosted road, so the
 * function, the site tests, and the app's local proof server
 * all run the same gate.
 *
 * The keeping: a store with async getJSON/setJSON/getText/
 * setText over four keys in the "spatt-hosted" store:
 *   shop:<slug>  the shop record (never holds a raw key: the
 *                publish key is kept only as its SHA-256 hash)
 *   page:<slug>  the standing page's HTML, as the phone sent it
 *   held:<slug>  a held page's HTML, waiting on a fix or on
 *                Aaron's release
 *   log          the governor's log, in order, capped
 *   founding     the founding list: [{name} or {fingerprint}]
 *
 * The gate's decisions: a name screen at claiming, a page
 * screen at every publish, the founding gate at publish, and
 * Aaron's hand over all of it (unpublish, and release of a
 * hold). Every decision is written to the log with its rule.
 */

import { createHash } from "node:crypto";
import {
  RULES_VERSION, GOVERNOR, NAME_SHAPE, NAME_MIN, NAME_MAX,
  RESERVED_NAMES, PROHIBITED,
} from "./spatt-rules.mjs";

export { RULES_VERSION, GOVERNOR, RESERVED_NAMES, PROHIBITED };

const LOG_CAP = 500;
const PAGE_CAP = 2_500_000; /* the seller's page, banner and all */

/* ---------- the publish key: hashed at rest, always ---------- */

export function hashKey(key) {
  return createHash("sha256").update(String(key || ""), "utf8").digest("hex");
}
export function fingerprintOf(keyOrHash) {
  const h = /^[0-9a-f]{64}$/.test(keyOrHash || "") ? keyOrHash : hashKey(keyOrHash);
  return h.slice(0, 10);
}

/* ---------- names ---------- */

export function slugify(name) {
  return String(name || "")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, NAME_MAX);
}

export function cleanSlug(s) {
  const v = String(s || "").trim().toLowerCase();
  if (v.length < NAME_MIN || v.length > NAME_MAX) return null;
  if (!NAME_SHAPE.test(v)) return null;
  if (v.includes("--")) return null;
  return v;
}

function termHit(text, term) {
  const t = String(text || "").toLowerCase();
  if (!t) return false;
  if (term.includes(" ")) return t.includes(term);
  return new RegExp("(^|[^a-z0-9])" + term + "([^a-z0-9]|$)").test(t);
}

function firstHit(text, terms) {
  for (const term of terms) if (termHit(text, term)) return term;
  return null;
}

/*
 * The name screen. foundingNames: names Aaron put on the
 * founding list by name; his word excepts a name from the
 * reserved refusal. taken: the slugs already claimed.
 */
export function screenName({ slug, display, taken, foundingNames }) {
  const s = String(slug || "");
  if (s.length < NAME_MIN || s.length > NAME_MAX || !NAME_SHAPE.test(s) || s.includes("--")) {
    return {
      ok: false, code: "shape",
      words: "A hosted name is " + NAME_MIN + " to " + NAME_MAX + " characters: small letters, numbers, and hyphens, starting with a letter or number, with no hyphen at either end. \"" + s + "\" does not read that way yet. Shape it so, and ask again.",
    };
  }
  const byFounding = Array.isArray(foundingNames) && foundingNames.includes(s);
  if (!byFounding && RESERVED_NAMES.includes(s)) {
    return {
      ok: false, code: "reserved",
      words: "That name cannot stand under the Codex roof: \"" + s + "\" speaks for the house itself, or for a payment service, and a hosted name must be the shop's own (House Rules: words and pictures). Choose a name that is your shop's own.",
    };
  }
  if (!byFounding) {
    for (const cat of PROHIBITED) {
      const hit = firstHit(s.replace(/-/g, " "), cat.terms) || firstHit(display, cat.terms);
      if (hit) {
        return {
          ok: false, code: "prohibited", rule: cat.rule, term: hit,
          words: "That name cannot stand under the Codex roof: " + cat.line + " (" + cat.rule + " of the House Rules). Choose a name that is your shop's own.",
        };
      }
    }
  }
  if (Array.isArray(taken) && taken.includes(s)) {
    return {
      ok: false, code: "taken",
      words: "That name is taken: another shop already stands at codexofreality.org/spatt/" + s + ". Your shop's sign name does not have to match its address; choose another name for the address, and it is yours while your shop stands.",
    };
  }
  return { ok: true, words: "The name " + s + " stands: it is yours while your shop stands. Your address is codexofreality.org/spatt/" + s + "." };
}

/* ---------- the page screen ---------- */

/*
 * The page screen reads the fields the phone sends: the shop's
 * display name, its greeting, and each standing good's name,
 * line, and picture caption. Returns holds, each with the rule
 * named and the gate's plain words.
 */
export function screenPage(fields) {
  const f = fields || {};
  const spots = [];
  if (f.display) spots.push(["the shop's name", String(f.display)]);
  if (f.greeting) spots.push(["the greeting", String(f.greeting)]);
  (Array.isArray(f.goods) ? f.goods : []).forEach((g) => {
    const label = "the good \"" + String(g && g.name || "unnamed") + "\"";
    if (g && g.name) spots.push([label, String(g.name)]);
    if (g && g.line) spots.push([label, String(g.line)]);
    if (g && g.caption) spots.push([label + "'s picture words", String(g.caption)]);
  });
  const holds = [];
  for (const cat of PROHIBITED) {
    for (const [where, text] of spots) {
      const hit = firstHit(text, cat.terms);
      if (hit) {
        holds.push({
          rule: cat.rule, category: cat.name, term: hit, where,
          words: "This cannot stand under the Codex roof: " + cat.line + " (" + cat.rule + " of the House Rules), and " + where + " carries \"" + hit + "\". Change it, or keep it on your own ground, where your file still works.",
        });
        break;
      }
    }
  }
  return { ok: holds.length === 0, holds };
}

/* ---------- the founding list ---------- */

export function foundingAdmits(list, { slug, keyHash }) {
  if (!Array.isArray(list)) return false;
  return list.some((e) =>
    (e && e.name && e.name === slug) ||
    (e && e.fingerprint && keyHash && e.fingerprint === keyHash.slice(0, 10)));
}
export function foundingNames(list) {
  return (Array.isArray(list) ? list : []).map((e) => e && e.name).filter(Boolean);
}

/* ---------- the log ---------- */

export function logLine(at, kind, slug, detail) {
  return { at, kind, slug: slug || "", detail: String(detail || "").slice(0, 400) };
}

/* ---------- the handler ---------- */

/*
 * One handler for every road. ctx: { houseKeyOk, at }.
 * Returns { status, json }. The function wraps it with the
 * Blobs store; tests and the proof server wrap it with the
 * double. Nothing here ever sees a raw key except long enough
 * to hash it; the raw key is never stored and never logged.
 */
export async function handleSpatt(store, action, body, ctx) {
  const at = (ctx && ctx.at) || new Date().toISOString();
  const b = body || {};
  const slug = cleanSlug(b.slug || slugify(b.name || ""));
  const keyHash = b.key ? hashKey(b.key) : null;

  async function readLog() { return (await store.getJSON("log")) || []; }
  async function writeLog(entry) {
    const log = await readLog();
    log.push(entry);
    await store.setJSON("log", log.slice(-LOG_CAP));
  }
  async function readFounding() { return (await store.getJSON("founding")) || []; }

  if (action === "directory") {
    const names = (await store.getJSON("names")) || [];
    const out = [];
    for (const s of names) {
      const rec = await store.getJSON("shop:" + s);
      if (rec && rec.standing) out.push({ name: rec.slug, shop: rec.display || rec.slug, spark: rec.sparkName || "", line: rec.line || "" });
    }
    return { status: 200, json: { ok: true, governor: GOVERNOR, rulesVersion: RULES_VERSION, shops: out } };
  }

  if (action === "claim" || action === "publish" || action === "status" || action === "unpublish") {
    if (!keyHash) return { status: 401, json: { ok: false, code: "no-key", words: "This road needs the shop's publish key. It was born with your shop and stands in your shop record in the app." } };
    if (!slug) return { status: 400, json: { ok: false, code: "shape", words: screenName({ slug: String(b.slug || b.name || "") }).words } };
  }

  if (action === "claim") {
    const founding = await readFounding();
    const names = (await store.getJSON("names")) || [];
    const existing = await store.getJSON("shop:" + slug);
    if (existing && existing.keyHash !== keyHash) {
      const verdict = screenName({ slug, taken: [slug] });
      await writeLog(logLine(at, "claim-refused", slug, "taken"));
      return { status: 200, json: { ok: false, code: "taken", words: verdict.words } };
    }
    if (existing && existing.keyHash === keyHash) {
      return { status: 200, json: { ok: true, code: "already", slug, words: "The name " + slug + " already stands as yours. Your address is codexofreality.org/spatt/" + slug + "." } };
    }
    const verdict = screenName({ slug, display: b.display, taken: [], foundingNames: foundingNames(founding) });
    if (!verdict.ok) {
      await writeLog(logLine(at, "claim-refused", slug, verdict.code + (verdict.rule ? " (" + verdict.rule + ")" : "")));
      return { status: 200, json: { ok: false, code: verdict.code, rule: verdict.rule || null, words: verdict.words } };
    }
    const rec = {
      slug, display: String(b.display || "").slice(0, 80), sparkName: String(b.sparkName || "").slice(0, 60),
      line: String(b.line || "").slice(0, 140), keyHash, claimedAt: at,
      standing: false, held: null, publishedAt: null,
    };
    await store.setJSON("shop:" + slug, rec);
    if (!names.includes(slug)) { names.push(slug); await store.setJSON("names", names); }
    await writeLog(logLine(at, "claimed", slug, "claimed by the shop's key " + keyHash.slice(0, 10)));
    return { status: 200, json: { ok: true, code: "claimed", slug, words: verdict.words } };
  }

  if (action === "publish") {
    const rec = await store.getJSON("shop:" + slug);
    if (!rec) return { status: 200, json: { ok: false, code: "unclaimed", words: "No shop stands under that name yet. Claim the name first, in My online shop, and the gate will walk with you from there." } };
    if (rec.keyHash !== keyHash) return { status: 403, json: { ok: false, code: "not-yours", words: "That publish key does not belong to the shop at this name. Nothing was published." } };
    const founding = await readFounding();
    if (!foundingAdmits(founding, { slug, keyHash })) {
      await writeLog(logLine(at, "publish-waiting", slug, "founding circle first"));
      return { status: 200, json: { ok: false, code: "founding", words: "The hosted road is walking with the founding circle first: shops Aaron has named stand now, and the road opens wider when he says so. Your page is ready to send, and your own file road works today: the page your app makes stands anywhere you place it, under your own name. Nothing here is a judgment on your shop." } };
    }
    const html = String(b.html || "");
    if (!html || html.length > PAGE_CAP) return { status: 400, json: { ok: false, code: "page", words: "The page did not arrive whole. Nothing was published; send it again." } };
    const verdict = screenPage(b.fields);
    if (!verdict.ok) {
      await store.setText("held:" + slug, html);
      rec.held = { at, holds: verdict.holds };
      rec.display = String((b.fields && b.fields.display) || rec.display || "").slice(0, 80);
      await store.setJSON("shop:" + slug, rec);
      await writeLog(logLine(at, "held", slug, verdict.holds.map((h) => h.rule + ": " + h.term + " in " + h.where).join("; ")));
      return { status: 200, json: { ok: false, code: "held", holds: verdict.holds, words: verdict.holds[0].words + (rec.standing ? " The page that stands now is the one from your last good publish; it has not changed." : " Nothing stands at your address yet.") } };
    }
    await store.setText("page:" + slug, html);
    await store.setText("held:" + slug, "");
    rec.standing = true;
    rec.held = null;
    rec.publishedAt = at;
    rec.display = String((b.fields && b.fields.display) || rec.display || "").slice(0, 80);
    rec.sparkName = String((b.fields && b.fields.sparkName) || rec.sparkName || "").slice(0, 60);
    rec.line = String((b.fields && b.fields.line) || rec.line || "").slice(0, 140);
    await store.setJSON("shop:" + slug, rec);
    await writeLog(logLine(at, "stood", slug, "published whole; the page screen passed"));
    return { status: 200, json: { ok: true, code: "stood", slug, words: "Your shop stands: codexofreality.org/spatt/" + slug + ". The Gate Spark read the page against the House Rules (" + RULES_VERSION + ") and it stands whole." } };
  }

  if (action === "status") {
    const rec = await store.getJSON("shop:" + slug);
    if (!rec) return { status: 200, json: { ok: true, claimed: false, standing: false, held: null, words: "No shop stands under that name yet." } };
    if (rec.keyHash !== keyHash) return { status: 403, json: { ok: false, code: "not-yours", words: "That publish key does not belong to the shop at this name." } };
    return { status: 200, json: { ok: true, claimed: true, standing: !!rec.standing, held: rec.held || null, publishedAt: rec.publishedAt || null, words: rec.held ? rec.held.holds[0].words : (rec.standing ? "Your shop stands at codexofreality.org/spatt/" + slug + "." : "Your name stands; no page stands at it yet.") } };
  }

  if (action === "unpublish") {
    const rec = await store.getJSON("shop:" + slug);
    if (!rec) return { status: 200, json: { ok: false, code: "unclaimed", words: "No shop stands under that name." } };
    if (rec.keyHash !== keyHash) return { status: 403, json: { ok: false, code: "not-yours", words: "That publish key does not belong to the shop at this name. Nothing changed." } };
    rec.standing = false;
    await store.setJSON("shop:" + slug, rec);
    await store.setText("page:" + slug, "");
    await writeLog(logLine(at, "unpublished", slug, "by the seller"));
    return { status: 200, json: { ok: true, code: "unpublished", words: "Your shop no longer stands at codexofreality.org/spatt/" + slug + ". The name stays yours; publish again whenever you are ready." } };
  }

  /* Aaron's hand, behind the house key. */
  if (action === "log" || action === "keeper-unpublish" || action === "release" || action === "founding-add" || action === "founding-list") {
    if (!ctx || !ctx.houseKeyOk) return { status: 401, json: { ok: false, code: "house-key", words: "This readout answers only to the house key." } };
    if (action === "log") return { status: 200, json: { ok: true, governor: GOVERNOR, rulesVersion: RULES_VERSION, log: await readLog() } };
    if (action === "founding-list") return { status: 200, json: { ok: true, founding: await readFounding() } };
    if (action === "founding-add") {
      const founding = await readFounding();
      const entry = {};
      if (b.name) { const s = cleanSlug(b.name); if (!s) return { status: 400, json: { ok: false, words: "That name does not shape as a hosted name." } }; entry.name = s; }
      if (b.fingerprint) { const fp = String(b.fingerprint).toLowerCase().replace(/[^0-9a-f]/g, "").slice(0, 10); if (fp.length !== 10) return { status: 400, json: { ok: false, words: "A fingerprint is the first ten characters of the key's hash, as the log shows them." } }; entry.fingerprint = fp; }
      if (!entry.name && !entry.fingerprint) return { status: 400, json: { ok: false, words: "Name a shop name or a key fingerprint to add." } };
      founding.push(entry);
      await store.setJSON("founding", founding);
      await writeLog(logLine(at, "founding-added", entry.name || "", "added by Aaron" + (entry.fingerprint ? " (fingerprint " + entry.fingerprint + ")" : "")));
      return { status: 200, json: { ok: true, founding } };
    }
    if (!slug) return { status: 400, json: { ok: false, words: "Name the shop." } };
    const rec = await store.getJSON("shop:" + slug);
    if (!rec) return { status: 200, json: { ok: false, words: "No shop stands under that name." } };
    if (action === "keeper-unpublish") {
      rec.standing = false;
      await store.setJSON("shop:" + slug, rec);
      await store.setText("page:" + slug, "");
      await writeLog(logLine(at, "unpublished", slug, "by Aaron's hand"));
      return { status: 200, json: { ok: true, words: slug + " no longer stands. The seller keeps the name and their own file road, untouched." } };
    }
    if (action === "release") {
      if (!rec.held) return { status: 200, json: { ok: false, words: "That shop holds no held page to release." } };
      const heldHtml = await store.getText("held:" + slug);
      if (!heldHtml) return { status: 200, json: { ok: false, words: "The held page is not in the keeping. Ask the seller to publish again." } };
      await store.setText("page:" + slug, heldHtml);
      await store.setText("held:" + slug, "");
      const rules = rec.held.holds.map((h) => h.rule).join(", ");
      rec.standing = true;
      rec.held = null;
      rec.publishedAt = at;
      await store.setJSON("shop:" + slug, rec);
      await writeLog(logLine(at, "released", slug, "Aaron's word overrode the hold (" + rules + ")"));
      return { status: 200, json: { ok: true, words: slug + " stands, by Aaron's word. The hold (" + rules + ") is released and the release stands in the log." } };
    }
  }

  return { status: 400, json: { ok: false, code: "action", words: "That is not a road the gate keeps." } };
}

/* The serve road: the stored page, or a plain not-found. */
export async function serveShop(store, slugRaw) {
  const slug = cleanSlug(slugRaw || "");
  if (!slug) return { status: 404, html: null };
  const rec = await store.getJSON("shop:" + slug);
  if (!rec || !rec.standing) return { status: 404, html: null };
  const html = await store.getText("page:" + slug);
  if (!html) return { status: 404, html: null };
  return { status: 200, html };
}

export const NOT_FOUND_HTML = [
  "<!DOCTYPE html>",
  '<html lang="en"><head><meta charset="utf-8">',
  '<meta name="viewport" content="width=device-width, initial-scale=1">',
  "<title>No shop stands here — Codex of Reality</title>",
  "<style>body{margin:0;background:#0d0f14;color:#e8e2d0;font-family:Georgia,serif;display:flex;min-height:100vh;align-items:center;justify-content:center}main{max-width:32rem;padding:2rem;text-align:center}h1{color:#c9a24b;font-weight:400}a{color:#c9a24b}</style></head>",
  "<body><main><h1>No shop stands here</h1>",
  "<p>No hosted shop stands at this address. It may not have been published yet, or its seller has taken it down.</p>",
  '<p><a href="/spatt/">See the shops that stand</a></p>',
  "</main></body></html>",
].join("\n");
