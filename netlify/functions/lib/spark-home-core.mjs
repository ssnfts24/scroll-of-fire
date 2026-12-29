"use strict";
/*
 * The account home's core (Dec 9, 2026): the gate home
 * where a keeper's apps meet. Pure handling logic over an
 * injected store, in the spatt-host-core shape, so the
 * function, the site tests, and the apps' bench doubles
 * all run the same home.
 *
 * The contract (fixed in the account-sync design before
 * any app code; it does not move):
 *   Endpoint  /.netlify/functions/spark-home
 *   Key       header x-spark-home-key, against the host
 *             env SPARK_HOME_KEY — set by Aaron in Netlify
 *             Production by his own hand. No hand seeks or
 *             sees its value; the bench proves every road
 *             against a test key in a local double.
 *   Store     the "spark-home" Blobs store, key "record",
 *             strong consistency; the envelope
 *             { text, updatedAt }.
 *   GET       the standing record, or standing:false.
 *   POST      validate the incoming record whole; store
 *             it as it stands when nothing stands; union
 *             it with what stands when something does —
 *             additions-only, the standing engine's own
 *             union — and answer with the union and a
 *             report that names what came from each side.
 *             Conflicts are surfaced, never silent.
 *
 * The two keys stand untangled here as everywhere: this
 * home answers to the HOME key alone (the keeper's home
 * phrase, entered in the apps' "Account home key" field).
 * The marks key (the "Keeper key") opens the marks road
 * and no other; it is refused here by this home's own
 * refusal, like any wrong key.
 *
 * The passport is the ground: the home is a meeting
 * place, never the only copy. A keeper whose home ever
 * vanished re-offers their passport copy and the home
 * stands again whole — the first POST to an empty home
 * is that restore road.
 */

import { createHash, timingSafeEqual } from "node:crypto";
import {
  loadSparkEngine,
  openRecordText,
  validateSparkRecordText,
  unionSparkRecordTexts,
} from "./spark-record-core.mjs";

export const HOME_STORE_KEY = "record";

/* A constant-time key comparison (site security
 * hardening, Dec 9, 2026), in the house manner of
 * sphere-marks' keyMatches: both sides are hashed first,
 * so the digests compared are always the same length and
 * neither timing nor length can worry the key out of the
 * door a byte at a time. A missing key on either side
 * never matches. */
function keyMatches(offered, expected) {
  if (!offered || !expected) return false;
  const a = createHash("sha256").update(String(offered), "utf8").digest();
  const b = createHash("sha256").update(String(expected), "utf8").digest();
  return timingSafeEqual(a, b);
}

/* The engine's own origin ranking (spark-whole-record:
 * earned > gifted > purchased), named here so the report
 * reads the union the way the engine merged it. */
function originRank(o) {
  return o === "earned" ? 3 : o === "gifted" ? 2 : o === "purchased" ? 1 : 0;
}

/* The carried sets the report reads, as id lists: goods
 * and cards by their ids; honours by their ids; the
 * wardrobe and the dressing by the item ids they hold;
 * the Ember ledger by its event strings. */
function carriedIds(rec) {
  if (!rec) return { goods: [], cards: [], honours: [], wardrobe: [], dress: [], embers: [] };
  return {
    goods: Object.keys(rec.goods || {}),
    cards: Object.keys(rec.cards || {}),
    honours: [...(rec.honours || [])],
    wardrobe: Object.values(rec.wardrobe || {}),
    dress: Object.values(rec.dress || {}),
    embers: [...(rec.embers || [])],
  };
}

function allIds(sets) {
  return [...sets.goods, ...sets.cards, ...sets.honours,
    ...sets.wardrobe, ...sets.dress, ...sets.embers];
}

/*
 * The report: what the union brought from each side,
 * named in the open. fromHome — carried ids standing in
 * the home but not in the device copy; fromDevice — the
 * reverse; originRaised — goods and cards whose union
 * origin is honester than the device copy's (the ruled
 * resolution, named, not hidden). When nothing stood,
 * the home side is empty by construction.
 */
export function homeReport(standingRec, deviceRec) {
  const home = carriedIds(standingRec);
  const device = carriedIds(deviceRec);
  const homeAll = new Set(allIds(home));
  const deviceAll = new Set(allIds(device));
  const fromHome = [...homeAll].filter((id) => !deviceAll.has(id)).sort();
  const fromDevice = [...deviceAll].filter((id) => !homeAll.has(id)).sort();
  const originRaised = [];
  for (const kind of ["goods", "cards"]) {
    const standingMap = (standingRec && standingRec[kind]) || {};
    const deviceMap = (deviceRec && deviceRec[kind]) || {};
    for (const [id, origin] of Object.entries(standingMap)) {
      if (id in deviceMap && originRank(origin) > originRank(deviceMap[id])) {
        originRaised.push(id);
      }
    }
  }
  return { fromHome, fromDevice, originRaised: originRaised.sort() };
}

/**
 * The home's one handler. store: the injected store
 * (async getJSON/setJSON over the home's keys, the
 * spatt-host shape). request: { method, key, body } —
 * the offered header key and the parsed JSON body.
 * ctx: { env, at } — the host environment and the
 * moment, handed in so the bench runs the same home.
 * Answers { status, json }.
 */
export async function handleSparkHome(store, request, ctx) {
  const { method, key, body } = request || {};
  const env = (ctx && ctx.env) || {};
  const at = (ctx && ctx.at) || new Date().toISOString();

  if (method !== "GET" && method !== "POST") {
    return { status: 405, json: { ok: false, error: "spark-home-method" } };
  }

  const expected = String(env.SPARK_HOME_KEY || "").trim();
  if (!expected) {
    return { status: 503, json: { ok: false, error: "spark-home-unset" } };
  }
  if (!keyMatches(key == null ? "" : String(key).trim(), expected)) {
    return { status: 403, json: { ok: false, error: "spark-home-key" } };
  }

  let engine;
  try {
    engine = loadSparkEngine();
  } catch {
    return { status: 500, json: { ok: false, error: "spark-record-unavailable" } };
  }
  const { Core, Whole } = engine;
  const parse = (text) => {
    try { return Whole.parse(text, Core); } catch { return null; }
  };

  const envelope = await store.getJSON(HOME_STORE_KEY);
  const standingText = envelope && typeof envelope.text === "string" && envelope.text
    ? envelope.text : null;

  if (method === "GET") {
    if (standingText == null) {
      return { status: 200, json: { ok: true, standing: false, record: null } };
    }
    return {
      status: 200,
      json: {
        ok: true, standing: true, record: standingText,
        updatedAt: envelope.updatedAt || null,
      },
    };
  }

  /* POST: the incoming record is validated whole before
   * anything is read into a merge or written anywhere. */
  const incomingText = body && typeof body === "object" ? body.record : undefined;
  const verdict = validateSparkRecordText(engine, incomingText);
  if (!verdict.ok) {
    return { status: 400, json: { ok: false, error: verdict.reason } };
  }

  if (standingText == null) {
    /* Nothing stands: the validated record is stored as
     * the PLAIN record it is (Dec 29, 2026 — the door
     * cure): a record that travelled in its packed form
     * is stored as the record it opens to, never as its
     * envelope, and the answer carries the plain record
     * too. This is also the restore road — a home
     * rebuilt whole from the keeper's passport copy. */
    const openedText = openRecordText(incomingText);
    const seatText = typeof openedText === "string" && openedText
      ? openedText : incomingText;
    await store.setJSON(HOME_STORE_KEY, { text: seatText, updatedAt: at });
    return {
      status: 200,
      json: {
        ok: true, merged: false, record: seatText,
        report: homeReport(null, parse(seatText)),
      },
    };
  }

  const union = unionSparkRecordTexts(engine, standingText, incomingText);
  if (!union.ok) {
    if (union.reason === "spark-record-other-spark") {
      return { status: 409, json: { ok: false, error: "spark-record-other-spark" } };
    }
    if (union.reason === "spark-record-damaged") {
      /* The incoming side was validated whole above, so
       * the damage stands at home. It is never
       * overwritten, ever — the keeper's own copy is the
       * road back, by their hand, not by a silent repair. */
      return { status: 500, json: { ok: false, error: "spark-record-damaged-standing" } };
    }
    return { status: 400, json: { ok: false, error: union.reason } };
  }

  const report = homeReport(parse(standingText), parse(incomingText));
  await store.setJSON(HOME_STORE_KEY, { text: union.text, updatedAt: at });
  return {
    status: 200,
    json: { ok: true, merged: true, record: union.text, report },
  };
}
