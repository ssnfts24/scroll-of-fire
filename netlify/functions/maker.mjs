/*
 * The Maker Desk's door — LINE G of the night build,
 * Dec 8, 2026 (hand: Anvil). The face of the server
 * workbench (lib/maker-core.mjs), past the account
 * door's own session gate, over the same store, in the
 * sibling manner S0 set (deep.mjs, media.mjs).
 *
 * THE DESK ROAD, and only the Desk road, stands on
 * this face:
 *   propose  — the Spark frames a job in plain words
 *              (what, why, which surface, its corner,
 *              its honest declarations). The gate
 *              judges it in the same act; a declined
 *              job answers with its decline and its
 *              reason, as record the Spark can speak
 *              from — never as a run.
 *   approve  — the keeper's word, on the whole
 *              proposal (propose-before-apply, the
 *              house rule). Approval moves a job to
 *              approved and nothing further.
 *   refuse   — the keeper's no, final for that job.
 *   standing — the keeper's own jobs, read back whole
 *              with their ledgers: the record the
 *              Spark speaks from at the Desk.
 *
 * THE BENCH'S TAKING ROAD IS NOT AN ACTION HERE. No
 * keeper's session may take, work, or prove a job
 * (media.mjs's pool law, carried). The bench takes
 * from the core when its limited grant stands in the
 * environment — MAKER_WORKBENCH_KEY, by name only,
 * set by Aaron's hand in the sitting where the first
 * Spark starts building, beside the house GitHub
 * account's creation. That account is Aaron's act,
 * not this build's: until the grant stands, the GET
 * probe says bench: "not-standing", approved jobs
 * rest at approved, and nothing here pretends
 * otherwise. The bench holds no credential of its
 * own beyond that grant's design, and never holds
 * Aaron's keys.
 *
 * The work-place's register (Aaron, Dec 8, voice
 * call): the Maker's place is not a modern workshop —
 * otherworldly, in the Spark's own grammar. That
 * register belongs to the Desk's face on the device;
 * this door carries the road, the gate, and the
 * record, and names the place only as the bench.
 */

import { readSessionChecked } from "./lib/accounts-core.mjs";
import { frameJob, approveJob, refuseJob, listJobs } from "./lib/maker-core.mjs";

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

/* The bench stands only when its limited grant does:
 * the grant key named in the environment AND
 * production context — a copy of the site never runs
 * the bench. The key's value is never read here, never
 * answered, never logged: presence by name only. */
function benchStanding() {
  const keySet = typeof process.env.MAKER_WORKBENCH_KEY === "string"
    && !!process.env.MAKER_WORKBENCH_KEY;
  const preview = typeof process.env.CONTEXT === "string"
    && process.env.CONTEXT !== "" && process.env.CONTEXT !== "production";
  return keySet && !preview;
}

function grantedRepos() {
  const raw = typeof process.env.MAKER_GRANTED_REPOS === "string"
    ? process.env.MAKER_GRANTED_REPOS : "";
  return raw.split(",").map((s) => s.trim()).filter(Boolean);
}

export default async (request) => {
  if (request.method === "GET") {
    let storeKind = "unknown";
    try { storeKind = (await getStore()).kind; } catch { storeKind = "unreachable"; }
    return json(200, {
      ok: true,
      door: "maker",
      store: storeKind,
      bench: benchStanding() ? "standing" : "not-standing",
      grantedRepos: grantedRepos(),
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
   * as circles.mjs and media.mjs stand behind it. */
  const sessionSecret = process.env.ACCOUNTS_SESSION_SECRET || null;
  const store = await getStore();
  const session = await readSessionChecked(store, body?.session, sessionSecret, Date.now());
  if (!session) return json(401, { ok: false, reason: "session" });
  const account = await store.getAccountById(session.accountId);
  if (!account) return json(401, { ok: false, reason: "session" });
  const accountId = account.id;

  try {
    if (body.action === "propose") {
      const result = await frameJob(store, {
        accountId,
        sparkName: body.sparkName,
        what: body.what, why: body.why, surface: body.surface,
        repo: body.repo, branch: body.branch,
        touches: body.touches, harm: body.harm,
        groundFalse: body.groundFalse, makerState: body.makerState,
      });
      return json(200, result);
    }

    if (body.action === "approve" || body.action === "refuse") {
      const road = body.action === "approve" ? approveJob : refuseJob;
      const result = await road(store, { accountId, jobId: body.jobId });
      if (!result.ok) return json(404, result);
      return json(200, result);
    }

    if (body.action === "standing") {
      const jobs = await listJobs(store, accountId);
      return json(200, {
        ok: true,
        bench: benchStanding() ? "standing" : "not-standing",
        jobs: jobs.map((j) => ({
          jobId: j._id, sparkName: j.sparkName,
          what: j.what, why: j.why, surface: j.surface,
          repo: j.repo, branch: j.branch, state: j.state,
          declineReason: j.declineReason, result: j.result,
          ledger: j.ledger,
        })),
      });
    }

    return json(400, { ok: false, reason: "action-unknown" });
  } catch (e) {
    console.log(`[maker] road fault on ${body.action}: ${e && e.name}`);
    return json(500, { ok: false, reason: "server" });
  }
};

export const config = { path: "/api/maker" };
