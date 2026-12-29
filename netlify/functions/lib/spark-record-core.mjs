/*
 * The Spark record's server seat — the account holds
 * the Spark (Dec 1, 2026, Aaron's ruling after the
 * record-362 phone proof failed).
 *
 * Until this build, a keeper's Whole Record lived only
 * in one browser's storage: the account held sealed
 * lines, never the Spark, and a device whose copy was
 * gone had no road back. Now the signed-in ACCOUNT
 * stores the Whole Record text server-side, verbatim,
 * against the account id — and this module is the one
 * server-side reader of that text. It loads the site's
 * own Whole Record engine (docs/assets/js/
 * spark-whole-record.js) and the companion core
 * (docs/assets/js/spark-companion.js) exactly the way
 * the Guide's corpus loads the site's modules (fs read
 * from candidate roots + a vm CommonJS shim;
 * netlify.toml's included_files carries both files
 * into the function bundle), so the server and the
 * page can never drift into two record laws.
 *
 * What this module will and will not do:
 *  - validate a record a signed-in keeper asks their
 *    account to hold: it must parse, it must carry a
 *    verified passport, and a SEALED record whose seal
 *    does not check out is refused whole — never
 *    partially applied, never repaired (Safety §3);
 *  - merge a completed purchase's goods into the
 *    account's stored record, additions-only, through
 *    the engine's own merge (the honester origin
 *    stands: earned > gifted > purchased), composing
 *    canonically and sealing the result — the same
 *    merge the keeper's own page would make;
 *  - read a stored record's passport, so the stall can
 *    match orders stamped under that passport (the
 *    Dec 1 recovery road: an order from before
 *    account-stamping re-attaches to the account that
 *    holds the Spark it names).
 *
 * It never mints a Spark, never invents a record for
 * an account that holds none except the minimal
 * purchase seed (the order's own passport + the bought
 * goods, sealed) — and that seed exists only so a
 * purchase is on the account even before the keeper
 * next brings their Spark; the keeper's full record
 * unions with it, additions-only, at the next sign-in.
 */

import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const CORE_FILE = "docs/assets/js/spark-companion.js";
const WHOLE_FILE = "docs/assets/js/spark-whole-record.js";
const PACKED_FILE = "docs/assets/js/spark-packed-record.js";

/* THE TRAVEL CAP (raised Dec 29, 2026 — the door cure).
 * The cap judges the form that TRAVELS: the text as it
 * arrives at the door, packed or plain (see
 * validateSparkRecordText). It once stood at 64 KiB
 * judged on the OPENED record, and a keeper whose record
 * had honestly outgrown it — Luor's had — was refused
 * whole at every sync though his record's packed twin
 * travels at a fraction of its plain size. The cap now
 * stands at 256 KiB of travelling form: a packed record
 * (which squeezes to roughly two-fifths of its plain
 * size) carries a plain record of well over half a
 * million characters under it, and the envelope's own
 * law still fences what a packed form may open to
 * (1 MiB of plain record, or it does not open at all).
 * Anything past the cap is not a journey this door
 * takes; the record itself is never trimmed to fit. */
export const SPARK_RECORD_MAX_CHARS = 256 * 1024;

function candidateRoots(moduleUrl) {
  const roots = [];
  if (process.env.SPARK_RECORD_ROOT) roots.push(process.env.SPARK_RECORD_ROOT);
  const here = path.dirname(fileURLToPath(moduleUrl));
  roots.push(path.resolve(here, "..", "..", "..")); // netlify/functions/lib -> repo root
  roots.push(path.resolve(here, "..", "..")); // functions/lib mirror layouts
  roots.push(process.cwd());
  return [...new Set(roots)];
}

function loadUmd(rootDir, relative) {
  const text = fs.readFileSync(path.join(rootDir, relative), "utf8");
  const module = { exports: {} };
  const sandbox = {
    module, exports: module.exports, console,
    Date, Intl, URL, URLSearchParams, Math, JSON,
  };
  sandbox.globalThis = sandbox;
  sandbox.window = sandbox;
  sandbox.self = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(text, sandbox, { filename: relative });
  return sandbox.module.exports;
}

let engineCache = null;

/** The site's own record engine, loaded once per
 *  process. Throws when the files cannot be read —
 *  callers fail closed (the accounts function answers
 *  "spark-record-unavailable"; the stall skips its
 *  merge and the order stands on its own). */
export function loadSparkEngine() {
  if (engineCache) return engineCache;
  for (const rootDir of candidateRoots(import.meta.url)) {
    try {
      const Core = loadUmd(rootDir, CORE_FILE);
      const Whole = loadUmd(rootDir, WHOLE_FILE);
      if (Core && Whole && typeof Whole.parse === "function"
          && typeof Core.parsePassportCode === "function") {
        engineCache = { Core, Whole };
        return engineCache;
      }
    } catch { /* try the next candidate root */ }
  }
  throw new Error("spark-record-engine-unavailable");
}

/** A record is FOREIGN-shaped (the canonical cure,
 *  Dec 18, 2026) when its seal fails over the canonical
 *  recompose but stands over the text exactly as stored:
 *  whole, written in another surface's order — never
 *  damage. Foreign records are read whole, and every
 *  write door that unions or merges them re-composes
 *  the result canonically, which is the heal. A record
 *  whose seal stands over neither is damaged and is
 *  refused whole, exactly as before. */
export function isForeignShaped(engine, rec, text) {
  return Boolean(rec) && rec.sealState === "damaged"
    && typeof engine.Whole.sealStandsOverStoredBody === "function"
    && engine.Whole.sealStandsOverStoredBody(text);
}

/* ============ the packed travelling twin (Dec 24, 2026) ============
 * The Whole Record's Mites-packed form (spark-packed-record.js,
 * the PKR1 envelope under the "SPK2-" head) travels BESIDE the
 * plain form. This door accepts both: a packed text is opened
 * to the plain record it carries before any judgement is made,
 * and everything downstream — validation, union, storage —
 * only ever holds the plain canonical record. A packed form
 * that does not open whole (drift, truncation, a foreign
 * envelope) opens to nothing and is refused whole by the same
 * refusals the plain form meets. When the packed module itself
 * cannot be read, a packed text fails closed the way an
 * unavailable engine does; a plain text is never affected. */

let packedCache = undefined;

/** The packed-record module, loaded once per process, or
 *  null when its file cannot be read on this road. */
export function loadPackedRecord() {
  if (packedCache !== undefined) return packedCache;
  const require = createRequire(import.meta.url);
  for (const rootDir of candidateRoots(import.meta.url)) {
    try {
      const packed = require(path.join(rootDir, PACKED_FILE));
      if (packed && typeof packed.openRecord === "function"
          && typeof packed.packRecord === "function") {
        packedCache = packed;
        return packedCache;
      }
    } catch { /* try the next candidate root */ }
  }
  packedCache = null;
  return packedCache;
}

/** A travelling form opened to the plain record it carries.
 *  A plain text returns as it stands; a packed text returns
 *  its plain record, or null when it does not open whole. */
export function openRecordText(text) {
  if (typeof text !== "string") return text;
  if (!text.trim().startsWith("SPK2-")) return text;
  const packed = loadPackedRecord();
  if (!packed) return null;
  try {
    return packed.openRecord(text);
  } catch {
    return null;
  }
}

/** The passport code a record text carries, or null
 *  when the text does not parse to a verified Spark. A
 *  packed text is judged by the record it opens to. */
export function passportOfRecordText(engine, text) {
  if (typeof text !== "string" || !text) return null;
  text = openRecordText(text);
  if (typeof text !== "string" || !text) return null;
  try {
    const rec = engine.Whole.parse(text, engine.Core);
    return rec && rec.passportCode ? rec.passportCode : null;
  } catch {
    return null;
  }
}

/**
 * May this account hold this record? The save door's
 * one validation, shared by every write path:
 *  - a string, non-empty, its TRAVELLING form under the
 *    cap (the text as received — packed or plain; the
 *    door takes the packed measure, Dec 29, 2026);
 *  - parses to a record carrying a verified passport
 *    (a record with no Spark in it is not held);
 *  - a sealed record whose seal does not check out is
 *    DAMAGED and refused whole (Safety §3) — an
 *    unsealed legacy record is held as it stands, the
 *    same mercy the Link has always shown it.
 * Returns { ok, passport, sealState } or
 * { ok:false, reason }.
 */
export function validateSparkRecordText(engine, text) {
  if (typeof text !== "string" || !text) {
    return { ok: false, reason: "spark-record-shape" };
  }
  /* THE TRAVEL MEASURE (Dec 29, 2026 — the door cure):
   * the cap is judged HERE, on the form that travelled,
   * before anything is opened. Everything that travels
   * packs (the Everything-Packs law), and a record is
   * not refused for its plain size when the journey it
   * actually made fits the door. Every judgment below
   * still stands on the opened record, exactly as
   * before; a packed form that does not open whole is
   * refused whole, as shape. */
  if (text.length > SPARK_RECORD_MAX_CHARS) {
    return { ok: false, reason: "spark-record-too-large" };
  }
  text = openRecordText(text);
  if (typeof text !== "string" || !text) {
    return { ok: false, reason: "spark-record-shape" };
  }
  let rec = null;
  try {
    rec = engine.Whole.parse(text, engine.Core);
  } catch {
    return { ok: false, reason: "spark-record-shape" };
  }
  if (!rec || !rec.passportCode) {
    return { ok: false, reason: "spark-record-no-passport" };
  }
  if (rec.sealState === "damaged" && !isForeignShaped(engine, rec, text)) {
    return { ok: false, reason: "spark-record-damaged" };
  }
  return {
    ok: true, passport: rec.passportCode,
    sealState: isForeignShaped(engine, rec, text) ? "foreign" : rec.sealState,
  };
}

/**
 * The Whole Record union of two texts of the SAME
 * Spark — the seating merge (Dec 3, 2026, Aaron's items
 * clause: "Make sure items stay with the account if I
 * resend though. Just incase my passport doesn't have
 * the items"). Both texts must parse, must name the
 * same passport, and neither may be damaged — a damaged
 * text is refused whole, never partially applied
 * (Safety §3). The merge itself is the engine's own
 * mergedWith: additions-only, the honester origin
 * standing (earned > gifted > purchased), the First
 * Card first, the Ember ledger unioned on event
 * identity (append-only in effect — a movement standing
 * on either side stands in the result), unknown
 * sections preserved verbatim from either side. The
 * result is composed canonically and sealed by the
 * engine's own write door.
 */
export function unionSparkRecordTexts(engine, standingText, incomingText) {
  const { Core, Whole } = engine;
  /* Either side may arrive in its packed travelling form;
   * both are opened to their plain records first, and a
   * side that does not open whole refuses the union whole.
   * The result is composed plain, as it always has been. */
  standingText = openRecordText(standingText);
  incomingText = openRecordText(incomingText);
  if (typeof standingText !== "string" || !standingText
      || typeof incomingText !== "string" || !incomingText) {
    return { ok: false, reason: "spark-record-shape" };
  }
  let standing = null;
  let incoming = null;
  try {
    standing = Whole.parse(standingText, Core);
    incoming = Whole.parse(incomingText, Core);
  } catch {
    return { ok: false, reason: "spark-record-shape" };
  }
  if (!standing || !incoming || !standing.passportCode || !incoming.passportCode) {
    return { ok: false, reason: "spark-record-no-passport" };
  }
  if (standing.passportCode !== incoming.passportCode) {
    return { ok: false, reason: "spark-record-other-spark" };
  }
  /* A foreign-shaped side (seal standing over its own
   * stored body) unions whole — the merge reads the
   * parsed sets and the result is composed canonically,
   * which heals the shape. True damage still refuses. */
  if ((standing.sealState === "damaged" && !isForeignShaped(engine, standing, standingText))
      || (incoming.sealState === "damaged" && !isForeignShaped(engine, incoming, incomingText))) {
    return { ok: false, reason: "spark-record-damaged" };
  }
  const merged = Whole.mergedWith(standing, incoming, Core);
  /* The merge reckoned in the open (Dec 21, 2026): item
   * ids on every section, contested slots named — the
   * report a caller may show its keeper, additive beside
   * the standing fields. */
  const report = typeof Whole.mergeReport === "function"
    ? Whole.mergeReport(standing, incoming) : null;
  return { ok: true, text: Whole.compose(merged, Core), passport: standing.passportCode, report };
}

/**
 * A completed purchase joins the record, additions-
 * only: the bought goods stand as "purchased" beside
 * everything the record already carries, and a good
 * already standing under an honester origin keeps it
 * (the engine's merge law). The result is composed
 * canonically and sealed by the engine's own write
 * door. A standing DAMAGED record is refused whole —
 * the purchase merge never launders damage into a
 * fresh seal; it reports "spark-record-damaged" and
 * the caller leaves the stored record untouched (the
 * order itself stands in the order store regardless).
 * A standing FOREIGN-shaped record (its seal stands
 * over its stored body; see isForeignShaped) is not
 * damage and is not refused: the merge proceeds and
 * the canonical recompose heals its shape.
 *
 * With no standing record, the purchase seed is
 * composed from the order's own passport: the passport
 * and the bought goods, nothing else — no identity is
 * invented beyond what the passport itself carries.
 */
export function mergePurchasedGoods(engine, standingText, { passport, goods }) {
  const { Core, Whole } = engine;
  const ids = Array.isArray(goods)
    ? [...new Set(goods.filter((id) => typeof id === "string" && id))]
    : [];
  if (!ids.length) return { ok: false, reason: "no-goods" };
  const bought = {};
  for (const id of ids) bought[id] = "purchased";

  if (typeof standingText === "string" && standingText) {
    let standing = null;
    try {
      standing = Whole.parse(standingText, Core);
    } catch {
      return { ok: false, reason: "spark-record-damaged" };
    }
    if (!standing || !standing.passportCode) {
      return { ok: false, reason: "spark-record-damaged" };
    }
    if (standing.sealState === "damaged"
        && !isForeignShaped(engine, standing, standingText)) {
      return { ok: false, reason: "spark-record-damaged" };
    }
    const incoming = {
      passportCode: standing.passportCode,
      wardrobe: {}, goods: bought, dress: {}, cards: {},
      honours: [], team: [], voice: null, voiceProfile: null,
      versionMark: null, preserved: [], seal: null, sealState: "legacy",
    };
    const merged = Whole.mergedWith(standing, incoming, Core);
    return { ok: true, text: Whole.compose(merged, Core), passport: standing.passportCode };
  }

  if (typeof passport !== "string" || !Core.parsePassportCode(passport)) {
    return { ok: false, reason: "no-standing-record" };
  }
  const seed = Whole.withSeal({
    passportCode: passport,
    wardrobe: {}, goods: bought, dress: {}, cards: {},
    honours: [], team: [], voice: null, voiceProfile: null,
    versionMark: "2", preserved: [], seal: null, sealState: "legacy",
  }, Core);
  return { ok: true, text: Whole.compose(seed, Core), passport };
}

/**
 * The stall's purchase road, over an injected accounts
 * store: a completed order's goods merge into the
 * BUYER'S stored record at purchase time, so the item
 * is on the account even if the buyer never opens
 * Companions. The account is found by the order's
 * stamped account id first; failing that, by the
 * stored record whose passport the order carries.
 * No account either way (a guest purchase) is a plain
 * no-op — the device road carries those, as it always
 * has. Fail-soft by contract: the caller wraps this in
 * try/catch and the order stands regardless.
 */
export async function mergePurchaseIntoStoredRecord(engine, accountsStore, order) {
  if (!accountsStore || !order) return { ok: false, reason: "no-store" };
  const goods = (Array.isArray(order.items) ? order.items : [])
    .map((it) => (it && typeof it.id === "string" ? it.id : null))
    .filter(Boolean);
  if (!goods.length && typeof order.item === "string" && order.item) {
    goods.push(order.item);
  }
  if (!goods.length) return { ok: false, reason: "no-goods" };

  let seat = null;
  let accountId = typeof order.accountId === "string" ? order.accountId : "";
  if (accountId && typeof accountsStore.getSparkRecord === "function") {
    seat = await accountsStore.getSparkRecord(accountId);
  }
  /* The passport road is for orders with NO account
   * stamp — the shape every order had before
   * account-stamping existed. An order WITH a stamp
   * belongs to its stamped account alone: if that
   * account holds no record yet, the purchase seeds
   * one there from the order's own passport, and never
   * lands in another account's seat. */
  if (!seat && !accountId && typeof order.passport === "string" && order.passport
      && typeof accountsStore.getSparkRecordByPassport === "function") {
    seat = await accountsStore.getSparkRecordByPassport(order.passport);
    if (seat) accountId = seat.accountId;
  }
  if (!accountId) return { ok: false, reason: "no-account" };

  const merged = mergePurchasedGoods(engine, seat ? seat.text : null, {
    passport: typeof order.passport === "string" ? order.passport : "",
    goods,
  });
  if (!merged.ok) return merged;
  await accountsStore.putSparkRecord({
    accountId,
    passport: merged.passport,
    text: merged.text,
    updatedAt: Date.now(),
  });
  return { ok: true, accountId, merged: true };
}

/**
 * One Ember spend joins the stored record's ledger
 * (Dec 5, 2026 — the Ember discount road): the server
 * twin of the engine's own appendEmberSpend, over a
 * record TEXT instead of a device store. The event is
 * the ledger's own spend shape, s<day>-<tag>:<amount>,
 * built and validated exactly as the device door builds
 * it (day clamped to 0..364, the tag's standing shape,
 * a whole positive amount). Refusals, all before any
 * composition: the text does not parse or carries no
 * passport (spark-record-shape), the seal is damaged
 * (spark-record-damaged — refused whole, never
 * repaired), the purse stands in debt (debt), or the
 * balance cannot cover the spend (shortfall). The same
 * event already standing counts as appended (already) —
 * a redelivered settlement never spends twice. The
 * result is composed canonically and sealed by the
 * engine's own write door; the caller stores it.
 */
export function appendEmberSpendToRecordText(engine, text, { day, tag, amount } = {}) {
  const { Core, Whole } = engine;
  const n = Math.floor(Number(amount) || 0);
  if (!(n >= 1)) return { ok: false, reason: "amount" };
  const d = Number.isInteger(day) && day >= 0 && day <= 364 ? day : 0;
  if (typeof tag !== "string" || !/^[a-z0-9]{4,12}$/.test(tag)) {
    return { ok: false, reason: "tag" };
  }
  let rec = null;
  try {
    rec = typeof text === "string" && text ? Whole.parse(text, Core) : null;
  } catch {
    return { ok: false, reason: "spark-record-shape" };
  }
  if (!rec || !rec.passportCode) return { ok: false, reason: "spark-record-shape" };
  if (rec.sealState === "damaged" && !isForeignShaped(engine, rec, text)) {
    return { ok: false, reason: "spark-record-damaged" };
  }
  const raw = `s${d}-${tag}:${n}`;
  // the ledger counts tenths (the port's conversion,
  // Dec 7, 2026); this door's amounts and answers stay
  // in whole Embers — the spend event's own shape —
  // with the refusals read from the tenths truth
  const balance = Whole.emberBalance(rec.embers);
  const whole = Math.trunc(balance / 10);
  if ((rec.embers || []).includes(raw)) {
    return { ok: true, already: true, balance: whole, raw, text };
  }
  if (balance < 0) return { ok: false, reason: "debt", balance: whole };
  if (n * 10 > balance) return { ok: false, reason: "shortfall", balance: whole };
  const standing = Whole.withSeal(
    { ...rec, embers: Whole.unionEmbers(rec.embers, [raw]) }, Core);
  const next = Whole.emberBalance(standing.embers);
  return {
    ok: true, already: false, balance: Math.trunc(next / 10), raw,
    text: Whole.compose(standing, Core), passport: rec.passportCode,
  };
}

/**
 * The stored record's Ember balance, read the one way
 * (Dec 5, 2026): parse, refuse a damaged seal whole,
 * and compute the sum from the ledger. Returns
 * { ok, balance } or a named refusal. The ledger
 * counts tenths; the balance answered here is in
 * WHOLE Embers (the spendable whole part) — the
 * discount road's standing unit — while a purse in
 * debt by any tenth answers with its whole part and
 * the spend doors refuse on the tenths truth.
 */
export function emberBalanceOfRecordText(engine, text) {
  const { Core, Whole } = engine;
  let rec = null;
  try {
    rec = typeof text === "string" && text ? Whole.parse(text, Core) : null;
  } catch {
    return { ok: false, reason: "spark-record-shape" };
  }
  if (!rec || !rec.passportCode) return { ok: false, reason: "spark-record-shape" };
  if (rec.sealState === "damaged" && !isForeignShaped(engine, rec, text)) {
    return { ok: false, reason: "spark-record-damaged" };
  }
  return { ok: true, balance: Math.trunc(Whole.emberBalance(rec.embers) / 10), passport: rec.passportCode };
}
