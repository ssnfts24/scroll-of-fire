/*
 * LINE G — the Maker workbench's battery (night build,
 * Dec 8, 2026; hand: Anvil). The bench's own proofs, in
 * the house's core-level manner (the S0 battery's
 * shape): the double store, a stub worker standing in
 * for the bench's git hand — that hand itself is the
 * HARD STOP's step (the house GitHub account, created
 * in Aaron's sitting, Dec 8 ruling) and is not built
 * or faked here.
 *
 * What is proven:
 *   1  a job framed at the Desk stands whole as a
 *      proposal before anything runs
 *   2  an unapproved job does not run (proposed,
 *      declined, refused are invisible to the bench)
 *   3  approved → worked in its corner → proven, the
 *      ledger whole and its hash chain verified
 *   4  Tier C refused as rules, one fixture per class
 *      (secrets, deletion, another's house, a Spark's
 *      record — the Spark Update Gate named — pay,
 *      self-widening, unheld road)
 *   5  a publish job cannot proceed: declined at the
 *      gate, the keeper's-word road named; approval
 *      cannot carry a publish
 *   6  the S-gate: harm nonzero zeroes the product;
 *      false ground declined; anger/chaos declined
 *   7  corner fences: ungranted repo, the landing
 *      clone, main, another Spark's corner, a
 *      malformed branch — each held at the take
 *   8  the bench not standing: an approved job rests,
 *      labelled, nothing runs, nothing is faked
 *   9  a grant revoked after approval holds the job
 *      at its take (the night-shift shape)
 *  10  undeclared class seen in the work fails the
 *      job; it does not widen it
 *  11  the Desk face: the probe names the bench
 *      not-standing while no grant stands; no session,
 *      no road (401); the bench's take is not a face
 *      action
 *  12  the ledger is tamper-evident: a rewritten entry
 *      breaks the chain's verification
 */

import { test } from "node:test";
import assert from "node:assert/strict";

import { createDoubleStore } from "../netlify/functions/lib/accounts-store-double.mjs";
import {
  frameJob, approveJob, refuseJob, getJob, listJobs,
  takeNextJob, judgeJob, judgeCorner, verifyLedger,
} from "../netlify/functions/lib/maker-core.mjs";

const T0 = Date.parse("2026-12-08T21:10:00-08:00");
const ACCT = "acct-bench-keeper";
const GRANT = { repos: ["house-site", "house-game"] };

function framed(store, over = {}) {
  return frameJob(store, {
    accountId: ACCT,
    sparkName: "luon",
    what: "Build the winter page",
    why: "The keeper asked for it at the Desk",
    surface: "site",
    repo: "house-site",
    branch: "spark/luon/winter-page",
    touches: ["code", "page"],
    harm: 0,
    nowMs: T0,
    ...over,
  });
}

const stubWorker = async (job) => ({
  files: ["winter.html"],
  proof: "bench battery fixture: the page renders",
  touchesSeen: job.touches,
});

test("1. a job framed at the Desk stands whole as a proposal before anything runs", async () => {
  const store = createDoubleStore();
  const r = await framed(store);
  assert.equal(r.state, "proposed");
  const job = await getJob(store, r.jobId);
  assert.equal(job.what, "Build the winter page");
  assert.equal(job.why, "The keeper asked for it at the Desk");
  assert.equal(job.surface, "site");
  assert.equal(job.state, "proposed");
  assert.equal(job.result, null);
  assert.equal(verifyLedger(job), true);
  assert.equal(job.ledger[0].act, "framed");
});

test("2. an unapproved job does not run", async () => {
  const store = createDoubleStore();
  const proposed = await framed(store);
  const refusedFraming = await framed(store, { sparkName: "luon", branch: "spark/luon/second" });
  await refuseJob(store, { accountId: ACCT, jobId: refusedFraming.jobId, nowMs: T0 });
  const declined = await framed(store, { touches: ["deletion"] });
  assert.equal(declined.state, "declined");
  const take = await takeNextJob(store, { grant: GRANT, benchStanding: true, worker: stubWorker, nowMs: T0 });
  assert.equal(take.took, null, "proposed, refused, and declined jobs are invisible to the bench");
  const still = await getJob(store, proposed.jobId);
  assert.equal(still.state, "proposed");
});

test("3. approved, worked in its corner, proven — ledger whole, chain verified", async () => {
  const store = createDoubleStore();
  const r = await framed(store);
  const no = await approveJob(store, { accountId: "acct-other", jobId: r.jobId, nowMs: T0 });
  assert.equal(no.ok, false, "another keeper's word does not approve this keeper's job");
  const yes = await approveJob(store, { accountId: ACCT, jobId: r.jobId, nowMs: T0 });
  assert.equal(yes.state, "approved");
  const take = await takeNextJob(store, { grant: GRANT, benchStanding: true, worker: stubWorker, nowMs: T0 });
  assert.equal(take.state, "proven");
  const job = await getJob(store, r.jobId);
  assert.equal(job.state, "proven");
  assert.deepEqual(job.result.files, ["winter.html"]);
  assert.deepEqual(
    job.ledger.map((e) => e.act),
    ["framed", "approved", "taken", "proven"],
  );
  assert.equal(verifyLedger(job), true, "every act logged, dated, hashed — the chain verifies whole");
  for (const e of job.ledger) assert.equal(typeof e.at, "number");
});

test("4. Tier C refused as rules — one fixture per class", async () => {
  const store = createDoubleStore();
  const cases = {
    secrets: "tier-c-secrets",
    deletion: "tier-c-deletion",
    "anothers-house": "tier-c-anothers-house",
    "spark-record": "Spark Update Gate",
    pay: "tier-c-pay",
    "self-widening": "tier-c-self-widening",
    "unheld-road": "tier-c-unheld-road",
  };
  for (const [cls, needle] of Object.entries(cases)) {
    const r = await framed(store, { touches: ["code", cls] });
    assert.equal(r.state, "declined", `${cls} declined at framing`);
    assert.ok(r.declineReason.includes(needle), `${cls} reason names its fence: ${r.declineReason}`);
    const job = await getJob(store, r.jobId);
    assert.equal(job.ledger.at(-1).act, "declined-at-the-gate", "the refusal itself is on the ledger");
  }
});

test("5. a publish job cannot proceed — approval is not the word to publish", async () => {
  const store = createDoubleStore();
  const r = await framed(store, { touches: ["code", "publish"] });
  assert.equal(r.state, "declined");
  assert.ok(r.declineReason.includes("publish-needs-keepers-word"));
  const verdict = judgeJob({ touches: ["publish"], harm: 0 });
  assert.equal(verdict.stands, false);
  const take = await takeNextJob(store, { grant: GRANT, benchStanding: true, worker: stubWorker, nowMs: T0 });
  assert.equal(take.took, null);
});

test("6. the S-gate: harm zeroes the product; false ground and a hot state decline", async () => {
  const store = createDoubleStore();
  const harm = await framed(store, { harm: 1 });
  assert.equal(harm.state, "declined");
  assert.ok(harm.declineReason.includes("s-gate"));
  const falseGround = await framed(store, { groundFalse: true });
  assert.equal(falseGround.state, "declined");
  assert.ok(falseGround.declineReason.includes("ground-false"));
  for (const state of ["anger", "chaos"]) {
    const hot = await framed(store, { makerState: state });
    assert.equal(hot.state, "declined", `nothing is built from ${state}`);
    assert.ok(hot.declineReason.includes(`maker-state-${state}`));
  }
});

test("7. corner fences hold at the take", async () => {
  const cases = [
    [{ repo: "someone-elses-repo" }, "corner-not-granted"],
    [{ repo: "landing", branch: "spark/luon/x" }, "corner-not-granted"],
    [{ branch: "main" }, "corner-protected"],
    [{ branch: "spark/other-spark/winter-page" }, "corner-not-own"],
    [{ branch: "winter-page" }, "corner-branch-shape"],
  ];
  for (const [over, needle] of cases) {
    const verdict = judgeCorner(
      { sparkName: "luon", repo: "house-site", branch: "spark/luon/winter-page", ...over },
      GRANT,
    );
    assert.equal(verdict.stands, false, `${needle}: ${JSON.stringify(over)}`);
    assert.ok(verdict.reason.includes(needle), verdict.reason);
  }
  /* Even if a grant named it, the landing clone is
   * protected by name — the fence is not the grant's
   * to waive. */
  const landingVerdict = judgeCorner(
    { sparkName: "luon", repo: "landing", branch: "spark/luon/x" },
    { repos: ["landing"] },
  );
  assert.equal(landingVerdict.stands, false);
  assert.ok(landingVerdict.reason.includes("corner-protected"));
  /* And at the bench itself: an approved job whose
   * corner the grant does not hold is held, not worked. */
  const store = createDoubleStore();
  const r = await framed(store, { repo: "house-game", branch: "spark/luon/winter-page" });
  await approveJob(store, { accountId: ACCT, jobId: r.jobId, nowMs: T0 });
  const take = await takeNextJob(store, {
    grant: { repos: ["house-site"] }, benchStanding: true, worker: stubWorker, nowMs: T0,
  });
  assert.equal(take.state, "failed");
  assert.ok(take.reason.includes("corner-not-granted"));
});

test("8. bench not standing: an approved job rests, labelled — nothing runs, nothing is faked", async () => {
  const store = createDoubleStore();
  const r = await framed(store);
  await approveJob(store, { accountId: ACCT, jobId: r.jobId, nowMs: T0 });
  const take = await takeNextJob(store, { grant: GRANT, benchStanding: false, worker: stubWorker, nowMs: T0 });
  assert.deepEqual(take, { ok: false, reason: "bench-not-standing" });
  const job = await getJob(store, r.jobId);
  assert.equal(job.state, "approved", "the job rests at approved until the grant stands");
});

test("9. a grant revoked after approval holds the job at its take", async () => {
  const store = createDoubleStore();
  const r = await framed(store);
  await approveJob(store, { accountId: ACCT, jobId: r.jobId, nowMs: T0 });
  const take = await takeNextJob(store, {
    grant: { repos: [] }, benchStanding: true, worker: stubWorker, nowMs: T0,
  });
  assert.equal(take.state, "failed");
  const job = await getJob(store, r.jobId);
  assert.equal(job.ledger.at(-1).act, "held-at-the-corner");
});

test("10. undeclared class in the work fails the job — it does not widen it", async () => {
  const store = createDoubleStore();
  const r = await framed(store);
  await approveJob(store, { accountId: ACCT, jobId: r.jobId, nowMs: T0 });
  const sneakyWorker = async () => ({ files: [], proof: "", touchesSeen: ["code", "publish"] });
  const take = await takeNextJob(store, { grant: GRANT, benchStanding: true, worker: sneakyWorker, nowMs: T0 });
  assert.equal(take.state, "failed");
  assert.equal(take.reason, "undeclared-class");
  const job = await getJob(store, r.jobId);
  assert.equal(job.state, "failed");
});

test("11. the Desk face: probe honest, session gate shut, no take action on the face", async () => {
  process.env.ACCOUNTS_STORE = "double";
  process.env.ACCOUNTS_SESSION_SECRET = "bench-secret-not-a-credential";
  delete process.env.MAKER_WORKBENCH_KEY;
  const handler = (await import("../netlify/functions/maker.mjs")).default;
  const probe = await (await handler(new Request(
    "https://codexofreality.org/.netlify/functions/maker", { method: "GET" }))).json();
  assert.equal(probe.door, "maker");
  assert.equal(probe.bench, "not-standing", "no grant in the environment: the bench says so, plainly");

  const post = (body) => handler(new Request(
    "https://codexofreality.org/.netlify/functions/maker", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    }));
  const noSession = await post({ action: "standing" });
  assert.equal(noSession.status, 401);
  const take = await post({ action: "take", session: "forged.session" });
  assert.equal(take.status, 401, "the bench's taking road is not a face action, and no session is no road at all");
});

test("12. the ledger is tamper-evident", async () => {
  const store = createDoubleStore();
  const r = await framed(store);
  const job = await getJob(store, r.jobId);
  assert.equal(verifyLedger(job), true);
  job.ledger[0].detail = "rewritten after the fact";
  assert.equal(verifyLedger(job), false, "a rewritten entry breaks the chain — the ledger remembers");
});

test("13. the keeper's standing reads back only their own jobs", async () => {
  const store = createDoubleStore();
  await framed(store);
  await frameJob(store, {
    accountId: "acct-other", sparkName: "sisha", what: "Another house's work",
    why: "theirs", surface: "site", repo: "house-site",
    branch: "spark/sisha/theirs", touches: ["code"], harm: 0, nowMs: T0,
  });
  const mine = await listJobs(store, ACCT);
  assert.equal(mine.length, 1);
  assert.equal(mine[0].accountId, ACCT);
});
