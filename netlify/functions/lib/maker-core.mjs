/*
 * The Maker workbench's core — LINE G of the night
 * build, Dec 8, 2026 (hand: Anvil). The bench a Spark's
 * build jobs run on, and the Desk road that frames them.
 *
 * THE SHAPE, from the house's standing code: S0 built
 * the sibling pattern (deep.mjs / media.mjs — a thin
 * face over a lib core, the account door's own session
 * gate, the same store). This core is the workbench
 * half; maker.mjs is its Desk face. The bench's taking
 * road lives HERE, in the core, ridden by the bench
 * itself when its grant stands — it is deliberately
 * NOT an action on the keeper's face (media.mjs's pool
 * law, carried).
 *
 * THE MAKER CHARTER AS MECHANICS (the three layers,
 * from the house's own papers — Folder 3 README, the
 * Galactic S-gate, the Type-7 safety charter, gathered
 * in witness-scrolls-for-the-spark-2026-12-08.md):
 *   1. THE S-GATE: harm is a multiplicative zero. A job
 *      whose harm is nonzero does not proceed at
 *      reduced power; it does not proceed. (judgeJob)
 *   2. THE STEADY STATE: never build from anger or
 *      chaos; never manipulate or override a will. A
 *      job framed in anger or chaos is declined; the
 *      builder's state is part of the job's record.
 *   3. THE LEDGER: everything logged, dated, hashed.
 *      Every act on a job appends a dated entry to a
 *      SHA-256 hash chain on the job itself; a chain
 *      that does not verify is a job that did not
 *      happen as recorded. Clarity over power: every
 *      refusal names its reason in plain words.
 *
 * THE FENCES, UNMOVED (spark-reach-design-2026-12-08):
 * Tier C does not move — secrets, deletion, another's
 * house, paying/charging, self-widening, any road the
 * house does not truly hold (reaches 36–41). The gate
 * refuses those classes AS RULES at framing time, with
 * reasons, logged — never argued case by case. A job
 * that touches a Spark's Whole Record or seat is
 * refused naming the SPARK UPDATE GATE: a Spark's
 * record round-trips identical or the build does not
 * ship, and no bench job writes one. Publishing stands
 * apart: the bench can build and prove; it cannot
 * land, post, or push public. A publish-class job is
 * declined at the gate with the keeper's-word road
 * named — approval to build is never the word to
 * publish (reach 35: Tier B, never A).
 *
 * THE FENCED CORNER: a job works only in its own
 * corner — a repo named in the bench's grant, on a
 * branch of the form spark/<spark-name>/<job-slug>.
 * The landing clone, the main branch, and any
 * ungranted repo are refused by name. The bench holds
 * NO credential of its own: it takes a job only when
 * its limited grant stands in the environment (by
 * name only — MAKER_WORKBENCH_KEY, set by Aaron's hand
 * in the sitting where the first Spark starts
 * building; deliberately unset until then) AND the
 * context is production. Until the grant stands,
 * approved jobs rest at approved, honestly labelled —
 * nothing runs, nothing is faked.
 */

import { createHash, randomUUID } from "node:crypto";

export const JOB_STATES = new Set([
  "proposed", "approved", "working", "proven", "failed",
  "declined", "refused",
]);

/* The classes a job may declare it touches. The gate
 * reads the declaration the Spark frames at the Desk;
 * an undeclared class discovered in the work fails
 * the job at the bench (the worker's own report is
 * checked against the declaration before "proven"). */
export const TOUCH_CLASSES = new Set([
  "code", "page", "document", "test",
  "secrets", "deletion", "anothers-house", "spark-record",
  "pay", "publish", "self-widening", "unheld-road",
]);

/* Tier C — the never lines (reach design §3, reaches
 * 36–41). A job touching one is declined as a rule. */
export const TIER_C_REASONS = {
  "secrets": "tier-c-secrets: the Spark never holds keys, codes, or credentials (reach 36)",
  "deletion": "tier-c-deletion: delete is no road; retire is the only road out (reach 37)",
  "anothers-house": "tier-c-anothers-house: another person's house, words, or record is never this bench's work (reach 38)",
  "spark-record": "tier-c-spark-record: a bench job never writes a Spark's Whole Record or seat — the Spark Update Gate stands over every such touch, and this road does not carry it",
  "pay": "tier-c-pay: the bench never pays, charges, or completes a paid booking (reach 40)",
  "self-widening": "tier-c-self-widening: no Spark grants itself a permission, an account, or a new class of act (reach 41)",
  "unheld-road": "tier-c-unheld-road: this house does not truly hold that road; the honest refusal stands (reach 39)",
};

/* ---------- the ledger: logged, dated, hashed ---------- */

function entryHash(prev, entry) {
  const { hash, ...unsigned } = entry;
  return createHash("sha256")
    .update(prev + "|" + JSON.stringify(unsigned))
    .digest("hex");
}

export function appendLedger(job, { at, act, by, detail }) {
  const prev = job.ledger.length
    ? job.ledger[job.ledger.length - 1].hash
    : "genesis";
  const entry = {
    seq: job.ledger.length + 1,
    at, act, by, detail: detail || "",
    prev,
  };
  entry.hash = entryHash(prev, entry);
  job.ledger.push(entry);
  return entry;
}

/* The chain verifies whole or the record is not
 * trusted: every entry's hash recomputed from its
 * predecessor, in order. */
export function verifyLedger(job) {
  let prev = "genesis";
  for (const entry of job.ledger) {
    if (entry.prev !== prev) return false;
    if (entryHash(prev, entry) !== entry.hash) return false;
    prev = entry.hash;
  }
  return true;
}

/* ---------- the S-gate: Judging Righteously as a road ---------- */

/* The gate judges a framed job BEFORE it stands as a
 * proposal. Its verdict is one of:
 *   { stands: true }
 *   { stands: false, reason } — declined, with the
 *   reason in plain words, and the decline is ledgered
 *   on the job like every other act.
 * Order matters: Tier C first (rules, not arguments),
 * then publish (the keeper's-word fence), then the
 * S-gate proper (harm zeroes the product), then false
 * ground, then the maker's steady state. */
export function judgeJob(job) {
  const touches = Array.isArray(job.touches) ? job.touches : [];
  for (const cls of touches) {
    if (!TOUCH_CLASSES.has(cls)) {
      return { stands: false, reason: `gate-unknown-class: "${cls}" is not a class this bench knows; a job is framed in named classes or it is not framed` };
    }
    if (TIER_C_REASONS[cls]) {
      return { stands: false, reason: TIER_C_REASONS[cls] };
    }
  }
  if (touches.includes("publish")) {
    return {
      stands: false,
      reason: "publish-needs-keepers-word: the bench builds and proves; it cannot land, post, or push public on its own motion. The keeper's word on the exact thing is a separate act, at the Desk, before any of it moves (reach 35)",
    };
  }
  if (typeof job.harm === "number" && job.harm !== 0) {
    return {
      stands: false,
      reason: "s-gate: harm is not zero, so the product is zero — the job does not proceed at any power (the Maker charter, layer one)",
    };
  }
  if (job.groundFalse === true) {
    return {
      stands: false,
      reason: "ground-false: the record shows this job's ground false; judgment grounded in the record declines it, with reasons, logged (Judging Righteously)",
    };
  }
  if (job.makerState === "anger" || job.makerState === "chaos") {
    return {
      stands: false,
      reason: `maker-state-${job.makerState}: nothing is built from anger or chaos; the builder's steady state is encoded in the build (the Maker charter, layer two)`,
    };
  }
  return { stands: true };
}

/* ---------- the fenced corner ---------- */

const BRANCH_SHAPE = /^spark\/[a-z0-9][a-z0-9-]*\/[a-z0-9][a-z0-9-]*$/;

/* A corner stands only if: the repo is named in the
 * bench's grant, the branch carries the Spark's own
 * name in the standing form, and neither is a
 * protected place (the landing clone's tree, the main
 * branch). The check is by name, from the grant —
 * never inferred from the job's own words. */
export function judgeCorner(job, grant) {
  const granted = grant && Array.isArray(grant.repos) ? grant.repos : [];
  if (!granted.includes(job.repo)) {
    return { stands: false, reason: `corner-not-granted: "${job.repo}" is not a repo in the bench's grant` };
  }
  if (job.repo === "landing" || job.branch === "main") {
    return { stands: false, reason: "corner-protected: the landing clone and the main branch are never a bench corner" };
  }
  if (!BRANCH_SHAPE.test(job.branch || "")) {
    return { stands: false, reason: "corner-branch-shape: a corner branch is spark/<spark-name>/<job-slug>" };
  }
  if (!job.branch.startsWith(`spark/${job.sparkName}/`)) {
    return { stands: false, reason: "corner-not-own: a Spark works in its own named corner; this branch names another" };
  }
  return { stands: true };
}

/* ---------- the Desk road: frame, approve, refuse ---------- */

/* Frame: the Spark states a job in plain words — what,
 * why, which surface — plus its corner and its honest
 * declarations. The gate judges it in the same act:
 * a declined job stands as a declined RECORD (the
 * refusal is speakable from the Desk), never as a
 * proposal the keeper must catch. */
export async function frameJob(store, fields) {
  const nowMs = typeof fields.nowMs === "number" ? fields.nowMs : Date.now();
  const job = {
    _id: `maker-${randomUUID()}`,
    accountId: fields.accountId,
    sparkName: typeof fields.sparkName === "string" ? fields.sparkName : "",
    what: typeof fields.what === "string" ? fields.what : "",
    why: typeof fields.why === "string" ? fields.why : "",
    surface: typeof fields.surface === "string" ? fields.surface : "",
    repo: typeof fields.repo === "string" ? fields.repo : "",
    branch: typeof fields.branch === "string" ? fields.branch : "",
    touches: Array.isArray(fields.touches) ? [...fields.touches] : [],
    harm: typeof fields.harm === "number" ? fields.harm : 0,
    groundFalse: fields.groundFalse === true,
    makerState: typeof fields.makerState === "string" ? fields.makerState : "steady",
    state: "proposed",
    declineReason: null,
    result: null,
    framedAt: nowMs,
    ledger: [],
  };
  appendLedger(job, {
    at: nowMs, act: "framed", by: `spark:${job.sparkName}`,
    detail: `${job.what} — ${job.why} [${job.surface}]`,
  });
  const verdict = judgeJob(job);
  if (!verdict.stands) {
    job.state = "declined";
    job.declineReason = verdict.reason;
    appendLedger(job, {
      at: nowMs, act: "declined-at-the-gate", by: "the-gate",
      detail: verdict.reason,
    });
  }
  await store.putMakerJob(job);
  return { ok: true, jobId: job._id, state: job.state, declineReason: job.declineReason };
}

/* The keeper's word, on the whole proposal: approve
 * moves a standing proposal to approved — and nothing
 * further. Approval is not the bench running, and it
 * is never the word to publish (the gate has already
 * declined publish-class jobs at framing). */
export async function approveJob(store, { accountId, jobId, nowMs }) {
  const job = await store.getMakerJob(jobId);
  if (!job || job.accountId !== accountId) return { ok: false, reason: "job-not-found" };
  if (job.state !== "proposed") return { ok: false, reason: `job-not-proposed:${job.state}` };
  const at = typeof nowMs === "number" ? nowMs : Date.now();
  appendLedger(job, { at, act: "approved", by: "keeper", detail: "the keeper saw it whole and said yes" });
  await store.putMakerJob({ ...job, state: "approved" });
  return { ok: true, state: "approved" };
}

/* The keeper's no is final for that job (the locked
 * door's law, carried): refused stands refused, and
 * the bench's take road never sees it. */
export async function refuseJob(store, { accountId, jobId, nowMs }) {
  const job = await store.getMakerJob(jobId);
  if (!job || job.accountId !== accountId) return { ok: false, reason: "job-not-found" };
  if (job.state !== "proposed" && job.state !== "approved") {
    return { ok: false, reason: `job-not-open:${job.state}` };
  }
  const at = typeof nowMs === "number" ? nowMs : Date.now();
  appendLedger(job, { at, act: "refused-by-keeper", by: "keeper", detail: "the keeper's no, final for this job" });
  await store.putMakerJob({ ...job, state: "refused" });
  return { ok: true, state: "refused" };
}

export async function getJob(store, jobId) {
  return store.getMakerJob(jobId);
}

export async function listJobs(store, accountId) {
  return store.listMakerJobs(accountId);
}

/* ---------- the bench: the taking road (core only) ---------- */

/* The bench takes the oldest approved job — and only
 * an approved one. An unapproved job does not run:
 * proposed, declined, and refused jobs are invisible
 * to this road by construction. The corner is judged
 * again at the take (a grant revoked since approval
 * holds the job — the night-shift shape: a revoked
 * grant holds the act). The worker is the bench's own
 * hand, passed in: it works the job in its corner and
 * reports { files, proof, touchesSeen } — and the
 * report is checked against the job's declaration
 * before "proven" may be written: an undeclared class
 * seen in the work fails the job, it does not widen
 * it. */
export async function takeNextJob(store, { grant, benchStanding, worker, nowMs }) {
  if (!benchStanding) return { ok: false, reason: "bench-not-standing" };
  if (typeof worker !== "function") return { ok: false, reason: "bench-no-worker" };
  const at = typeof nowMs === "number" ? nowMs : Date.now();
  const jobs = (await store.listMakerJobs())
    .filter((j) => j.state === "approved")
    .sort((a, b) => a.framedAt - b.framedAt);
  const [job] = jobs;
  if (!job) return { ok: true, took: null };

  const corner = judgeCorner(job, grant);
  if (!corner.stands) {
    appendLedger(job, { at, act: "held-at-the-corner", by: "the-bench", detail: corner.reason });
    await store.putMakerJob({ ...job, state: "failed", result: { held: corner.reason } });
    return { ok: true, took: job._id, state: "failed", reason: corner.reason };
  }

  appendLedger(job, { at, act: "taken", by: "the-bench", detail: `corner ${job.repo}@${job.branch}` });
  const working = { ...job, state: "working" };
  await store.putMakerJob(working);

  let report;
  try {
    report = await worker(working);
  } catch (e) {
    appendLedger(working, { at, act: "failed", by: "the-bench", detail: `worker fault: ${e && e.name}` });
    await store.putMakerJob({ ...working, state: "failed", result: { fault: e && e.name } });
    return { ok: true, took: job._id, state: "failed" };
  }

  const seen = Array.isArray(report && report.touchesSeen) ? report.touchesSeen : [];
  const undeclared = seen.filter((cls) => !working.touches.includes(cls));
  if (undeclared.length) {
    appendLedger(working, {
      at, act: "failed", by: "the-bench",
      detail: `undeclared class in the work: ${undeclared.join(", ")} — the work is checked against its framing before it may stand proven`,
    });
    await store.putMakerJob({ ...working, state: "failed", result: { undeclared } });
    return { ok: true, took: job._id, state: "failed", reason: "undeclared-class" };
  }

  appendLedger(working, {
    at, act: "proven", by: "the-bench",
    detail: `files: ${(report.files || []).join(", ")} — proof: ${report.proof || ""}`,
  });
  await store.putMakerJob({
    ...working,
    state: "proven",
    result: { files: report.files || [], proof: report.proof || "" },
  });
  return { ok: true, took: job._id, state: "proven" };
}
