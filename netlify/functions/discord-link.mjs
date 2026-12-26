/*
 * The Discord link's door — the site end of the
 * account link (Dec 5, 2026, Aaron's direction; the
 * checkpoint is your_files/account-link-spark-room-
 * checkpoint-2026-12-05.md).
 *
 * Served by Netlify at /.netlify/functions/discord-link
 * on codexofreality.org only. This is not a talking
 * seat: it links a keeper's account to their Discord
 * seat by PRESENCE ONLY (the Spark's name, kind,
 * colour, and page), and the Whole Record itself never
 * crosses — presence is derived live from the
 * account's standing record at every answer, by the
 * site's own birth code (lib/spark-record-core.mjs).
 *
 *   GET   -> public state: whether the door is
 *            configured, and the store kind.
 *   POST  -> one JSON envelope, {action, ...}:
 *            issue    {session}            -> a one-time
 *                                          link code
 *                                          (the keeper's
 *                                          own session
 *                                          is the gate)
 *            status   {session}            -> the
 *                                          account's own
 *                                          view of its
 *                                          link
 *            revoke   {session}            -> the grant
 *                                          and any
 *                                          outstanding
 *                                          code deleted
 *            verify   {code, discordId}    -> the bot's
 *                                          call; the
 *                                          code is the
 *                                          proof, and
 *                                          the answer
 *                                          is presence
 *                                          and nothing
 *                                          else
 *            standing {discordId}          -> the bot's
 *                                          sweep: does
 *                                          the door
 *                                          still hold
 *                                          this seat's
 *                                          link
 *
 * The bot's contract, kept in its own shapes: verify
 * and standing answer 200 with the refusal carried in
 * the body, because the bot reads a non-200 as a door
 * that did not answer at all, and a refused code is
 * not silence. The session roads fail closed exactly
 * as the accounts function's do: the account id comes
 * from the verified session, never from the body.
 *
 * No new secrets: the store and the session secret are
 * the accounts side's own environment, read by name
 * (lib/ACCOUNTS-SETUP.md). Fail-closed throughout: an
 * unconfigured store answers "door-unconfigured" and
 * does nothing.
 */

import {
  readSessionChecked,
} from "./lib/accounts-core.mjs";
import {
  issueLinkCode,
  linkStanding,
  linkStatus,
  revokeLink,
  verifyLinkCode,
} from "./lib/discord-link-core.mjs";
import { loadSparkEngine } from "./lib/spark-record-core.mjs";

/* The birth code behind presence, loaded lazily the
 * way the accounts function loads its record engine.
 * When it cannot be read, the roads that must derive
 * presence fail closed and nothing is granted. */
let sparkEngine = null;
function getSparkEngine() {
  if (sparkEngine) return sparkEngine;
  try {
    sparkEngine = loadSparkEngine();
  } catch {
    sparkEngine = null;
  }
  return sparkEngine;
}

let storePromise = null;

async function getStore() {
  if (!storePromise) {
    storePromise = (async () => {
      if (process.env.ACCOUNTS_STORE === "double") {
        const { createDoubleStore } = await import("./lib/accounts-store-double.mjs");
        return createDoubleStore();
      }
      const { createAtlasStore } = await import("./lib/accounts-store-atlas.mjs");
      return createAtlasStore();
    })();
  }
  return storePromise;
}

function json(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

export default async function handler(request) {
  if (request.method === "GET") {
    let storeKind = "unconfigured";
    try {
      storeKind = (await getStore()).kind;
    } catch {
      storeKind = "unconfigured";
    }
    return json(200, {
      ok: true,
      discordLink: storeKind !== "unconfigured",
      store: storeKind,
      note: "One account links the website and the app. Signed in, "
        + "a keeper can link their Discord seat to their account, "
        + "and only their Spark's presence crosses: its name, its "
        + "kind, its colour, and its page. The record never does.",
    });
  }
  if (request.method !== "POST") return json(405, { ok: false, reason: "method" });

  let body;
  try {
    body = await request.json();
  } catch {
    return json(400, { ok: false, reason: "json-shape" });
  }
  const action = body?.action;
  const nowMs = Date.now();

  let store;
  try {
    store = await getStore();
  } catch {
    return json(503, { ok: false, reason: "door-unconfigured" });
  }

  /* The bot's two roads: no session rides either; the
   * code is the proof on verify, and standing asks
   * about a seat the door itself granted. Both answer
   * 200 with the outcome in the body (see the header):
   * a non-200 would tell the bot the door is silent,
   * which is a different fact than a refusal. */
  if (action === "verify") {
    if (!getSparkEngine()) {
      return json(503, { ok: false, reason: "spark-record-unavailable" });
    }
    const result = await verifyLinkCode(store, {
      code: body.code,
      discordId: body.discordId,
    }, getSparkEngine(), nowMs);
    return json(200, result);
  }
  if (action === "standing") {
    const result = await linkStanding(store, {
      discordId: body.discordId,
    }, getSparkEngine());
    return json(200, result);
  }

  /* Everything past here is the keeper's own, behind
   * their session: the account id comes from the
   * verified session, never from the body. */
  const sessionSecret = process.env.ACCOUNTS_SESSION_SECRET || null;
  const session = await readSessionChecked(store, body?.session, sessionSecret, nowMs);
  if (!session) return json(401, { ok: false, reason: "session" });
  const account = await store.getAccountById(session.accountId);
  if (!account) return json(401, { ok: false, reason: "session" });

  if (action === "issue") {
    if (!getSparkEngine()) {
      return json(503, { ok: false, reason: "spark-record-unavailable" });
    }
    const result = await issueLinkCode(store, account, getSparkEngine(), nowMs);
    return json(result.ok ? 200 : 400, result);
  }
  if (action === "status") {
    const result = await linkStatus(store, account, getSparkEngine());
    return json(200, result);
  }
  if (action === "revoke") {
    const result = await revokeLink(store, account);
    return json(200, result);
  }
  return json(400, { ok: false, reason: "action-unknown" });
}
