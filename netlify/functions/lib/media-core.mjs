/*
 * The media foundation's core — SPEC S0 §3 (hand
 * Trestle; build hand Weir, Dec 8, 2026).
 *
 * The job table and the fair queue, built to the laws
 * I1 will generate against: no generation stands behind
 * this build (generation arrives fail-closed — the
 * pool takes no job it cannot run, and no job exists
 * until a real pool does, spec §3, Generation is not
 * this build). What S0 proves here: the queue's order,
 * the job's states, the keeping on delivery, and the
 * creation ledger's counting — exactly once, on
 * delivery, never on failure.
 *
 * THE FAIR QUEUE (spec §3): a job may be TAKEN only by
 * the pool, and the taking is fair — jobs are taken in
 * rounds: no keeper's second job is taken before every
 * waiting keeper's first. Fairness is computed from the
 * whole table at each take (a keeper's taken count is
 * their jobs already running, delivered, or failed this
 * round of asking), never from a counter that could
 * drift from the table itself.
 *
 * THE KEEPING: a delivered job's result is recorded as
 * a keeping — metadata beside the Spark's record, never
 * inside it (spec §3, the Gate law: a record field
 * would fail the round-trip). The bytes themselves are
 * I1's storage question; S0 records where they stand.
 */

import { randomUUID } from "node:crypto";

export const JOB_KINDS = new Set(["image", "song", "film", "icon"]);

export const JOB_STATES = new Set([
  "queued", "running", "checking", "delivered", "failed",
]);

/* Enqueue: the ask stands recorded whole — who, what
 * kind, when, and the payload's reference (the ask's
 * stored shape; the payload itself is the pool's to
 * read when it takes the job). The answer is the job's
 * id, which the keeper's seat polls. */
export async function enqueueJob(store, { accountId, kind, payloadRef, nowMs }) {
  if (!JOB_KINDS.has(kind)) return { ok: false, reason: "kind-not-sold-here" };
  const job = {
    _id: `job-${randomUUID()}`,
    accountId,
    kind,
    state: "queued",
    askedAt: typeof nowMs === "number" ? nowMs : Date.now(),
    startedAt: null,
    payloadRef: typeof payloadRef === "string" ? payloadRef : "",
    resultRef: null,
    costFigure: null,
  };
  await store.putMediaJob(job);
  return { ok: true, jobId: job._id };
}

export async function getJob(store, jobId) {
  return store.getMediaJob(jobId);
}

/* Fair order: sort the waiting jobs by (the keeper's
 * taken count, then the ask's time). Taken = already
 * out of the queue: running, checking, delivered, or
 * failed. A keeper with three jobs queued and ninety-
 * nine keepers with one each sees their first taken in
 * time order among the firsts, their second only after
 * every other first. */
export function fairOrder(jobs) {
  const taken = new Map();
  for (const job of jobs) {
    if (job.state !== "queued") {
      taken.set(job.accountId, (taken.get(job.accountId) || 0) + 1);
    }
  }
  return jobs
    .filter((job) => job.state === "queued")
    .sort((a, b) => {
      const byRound = (taken.get(a.accountId) || 0) - (taken.get(b.accountId) || 0);
      if (byRound !== 0) return byRound;
      return a.askedAt - b.askedAt;
    });
}

/* Take the next job: the pool's one taking road. The
 * job is rewritten whole in its running state before
 * the take is answered, so two takings can never hand
 * out the same job from the same table state. */
export async function takeNextJob(store, nowMs) {
  const jobs = await store.listMediaJobs();
  const [next] = fairOrder(jobs);
  if (!next) return null;
  const taken = {
    ...next,
    state: "running",
    startedAt: typeof nowMs === "number" ? nowMs : Date.now(),
  };
  await store.putMediaJob(taken);
  return taken;
}

/* The pool's checks passed: the job stands checking —
 * the named state between a finished generation and
 * its delivery, where I1's review of its own work
 * stands. */
export async function markChecking(store, jobId) {
  const job = await store.getMediaJob(jobId);
  if (!job) return { ok: false, reason: "job-not-found" };
  if (job.state !== "running") return { ok: false, reason: "job-not-running" };
  await store.putMediaJob({ ...job, state: "checking" });
  return { ok: true };
}

/* Deliver: the result becomes a keeping and the
 * creation ledger counts the job's figure — EXACTLY
 * ONCE. The guard is the job's state: a job already
 * delivered answers already-delivered and counts
 * nothing again; a failed or queued job cannot be
 * delivered. The keeping is written beside the record
 * (spec §3): metadata in the keepings collection,
 * keyed by the job that made it. */
export async function deliverJob(store, meter, { jobId, resultRef, costFigure, nowMs }) {
  const job = await store.getMediaJob(jobId);
  if (!job) return { ok: false, reason: "job-not-found" };
  if (job.state === "delivered") return { ok: true, alreadyDelivered: true };
  if (job.state !== "running" && job.state !== "checking") {
    return { ok: false, reason: "job-not-running" };
  }
  const at = typeof nowMs === "number" ? nowMs : Date.now();
  await store.putMediaJob({
    ...job, state: "delivered", resultRef, costFigure, deliveredAt: at,
  });
  await store.putKeeping({
    accountId: job.accountId,
    keepingId: job._id,
    kind: job.kind,
    resultRef,
    createdAt: at,
  });
  if (meter) await meter.noteCreation(job.accountId, costFigure);
  return { ok: true, alreadyDelivered: false };
}

/* Fail: a job that could not be made is a line in the
 * table, never a charge — the creation ledger is not
 * touched (spec §3: failed generation counts
 * nothing). */
export async function failJob(store, { jobId, nowMs }) {
  const job = await store.getMediaJob(jobId);
  if (!job) return { ok: false, reason: "job-not-found" };
  if (job.state === "delivered") return { ok: false, reason: "job-delivered" };
  await store.putMediaJob({
    ...job,
    state: "failed",
    failedAt: typeof nowMs === "number" ? nowMs : Date.now(),
  });
  return { ok: true };
}

export async function listKeepings(store, accountId) {
  return store.listKeepings(accountId);
}
