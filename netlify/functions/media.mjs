/*
 * The media foundation's door — SPEC S0 §3 (hand
 * Trestle; build hand Weir, Dec 8, 2026).
 *
 * The job table's face: enqueue, status, keepings —
 * past the account door's own session gate, over the
 * same store. GENERATION IS NOT THIS BUILD: no
 * generation key stands in this function's environment
 * by design, and enqueue answers its named
 * not-yet-standing line until a real pool does (I1's
 * build). The foundation beneath that line is real and
 * proven: media-core's fair queue, states, keepings,
 * and the creation ledger's counting — the road I1
 * will generate against.
 *
 * The pool's taking road (take / checking / deliver /
 * fail) is media-core's, ridden by the pool itself when
 * it stands — it is deliberately NOT an action on this
 * face: no keeper's session may take, check, or deliver
 * a job.
 */

import { readSessionChecked } from "./lib/accounts-core.mjs";
import { createDeepMeter } from "./lib/deep-core.mjs";
import { enqueueJob, getJob, listKeepings, JOB_KINDS } from "./lib/media-core.mjs";

function json(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
    },
  });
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

/* Generation stands only when a real pool does: a
 * generation key named by the environment (I1 plugs it
 * in) AND production context — a copy of the site never
 * generates, and this build names no key, so the line
 * stands closed until I1. */
function generationStanding() {
  const keySet = typeof process.env.MEDIA_GEN_API_KEY === "string"
    && !!process.env.MEDIA_GEN_API_KEY;
  const preview = typeof process.env.CONTEXT === "string"
    && process.env.CONTEXT !== "" && process.env.CONTEXT !== "production";
  return keySet && !preview;
}

export default async (request) => {
  if (request.method === "GET") {
    let storeKind = "unknown";
    try { storeKind = (await getStore()).kind; } catch { storeKind = "unreachable"; }
    return json(200, {
      ok: true,
      door: "media",
      store: storeKind,
      generation: generationStanding() ? "standing" : "not-yet-standing",
      kinds: [...JOB_KINDS],
    });
  }
  if (request.method !== "POST") {
    return json(405, { ok: false, reason: "method" });
  }

  let body;
  try {
    body = JSON.parse(await request.text());
  } catch {
    return json(400, { ok: false, reason: "json-shape" });
  }
  if (!body || typeof body !== "object" || typeof body.action !== "string") {
    return json(400, { ok: false, reason: "envelope-shape" });
  }

  /* The session gate — the account door's own, exactly
   * as circles.mjs stands behind it: the session
   * travels in the body, proven under the door's
   * secret. */
  const sessionSecret = process.env.ACCOUNTS_SESSION_SECRET || null;
  const store = await getStore();
  const session = await readSessionChecked(store, body?.session, sessionSecret, Date.now());
  if (!session) return json(401, { ok: false, reason: "session" });
  const account = await store.getAccountById(session.accountId);
  if (!account) return json(401, { ok: false, reason: "session" });
  const accountId = account.id;

  try {
    if (body.action === "enqueue") {
      if (!generationStanding()) {
        return json(503, { ok: false, reason: "generation-not-standing" });
      }
      const result = await enqueueJob(store, {
        accountId, kind: body.kind, payloadRef: body.payloadRef,
      });
      if (!result.ok) return json(400, result);
      return json(200, result);
    }

    if (body.action === "status") {
      const job = typeof body.jobId === "string" ? await getJob(store, body.jobId) : null;
      /* A job that is not the keeper's own reads as
       * absent — the door never confirms another
       * keeper's work exists. */
      if (!job || job.accountId !== accountId) {
        return json(404, { ok: false, reason: "job-not-found" });
      }
      return json(200, {
        ok: true,
        job: {
          jobId: job._id, kind: job.kind, state: job.state,
          askedAt: job.askedAt, resultRef: job.resultRef,
        },
      });
    }

    if (body.action === "keepings") {
      const keepings = await listKeepings(store, accountId);
      const meter = createDeepMeter(store, {});
      const creation = await meter.creationState(accountId);
      return json(200, { ok: true, keepings, creation });
    }

    return json(400, { ok: false, reason: "action-unknown" });
  } catch (e) {
    console.log(`[media] road fault on ${body.action}: ${e && e.name}`);
    return json(500, { ok: false, reason: "server" });
  }
};

export const config = { path: "/api/media" };
