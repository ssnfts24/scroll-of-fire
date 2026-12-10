#!/usr/bin/env node
// One-push landing driver (SEALS-AT-LANDING-PLAN.md, Dec 9, 2026).
//
// The old landing pushed twice: the merge, then a seal commit regenerating the
// registry/search/R2 inventories on the merged tree. Every production push is a
// Netlify deploy, so every landing cost two. This driver folds the seal into
// the landing: it prepares the branch's FINAL SHAPE (the branch with current
// main merged in), regenerates the seals on that shape, commits them as a
// pre-seal on the landing line, runs validate:landing on that exact tree, then
// merges into main and pushes ONCE. The merge is tree-identical to the
// validated tree by construction (main is an ancestor of the prepared line),
// and the driver verifies the tree hash before and after the push.
//
// Byte-identity with the two-push road is proven, not assumed: on Dec 9, 2026
// the seal generators were re-run on the merged trees of PR #550 and PR #551
// and the rebuilt tree hashes matched the landed seal trees exactly
// (9e93132b… for #551, d13472de… for #550; see
// ~/workspace/your_files/one-push-landing-2026-12-09.md).
//
// Usage (run in the landing clone only):
//   node scripts/land-one-push.mjs --branch <name> [--branch <name> ...]
//                                  [--remote github] [--pr 551]
//                                  [--from ssnfts24/witness/...] [--push]
// Without --push the driver prepares and validates, then stops before merging
// and prints the validated tree hash. With --push it merges and pushes once.
//
// Hard stops (the two-push road remains lawful whenever this driver stops):
//   - tracked working tree not clean, or a merge already in progress;
//   - the seal environment's extract flavor (pypdf present/absent) differs
//     from the flavor recorded in main's committed extracts — a seal made in
//     the other environment rewrites every PDF record and is not the standing
//     road's seal;
//   - site:seal changes anything outside the generated-output set (that means
//     the branch was not catalog-clean; the fix belongs on the branch);
//   - validate:landing fails on the prepared tree;
//   - the merge into main is not tree-identical to the validated tree.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const branches = [];
let remote = null, pr = null, from = null, push = false;
for (let i = 0; i < args.length; i++) {
  if (args[i] === "--branch") branches.push(args[++i]);
  else if (args[i] === "--remote") remote = args[++i];
  else if (args[i] === "--pr") pr = args[++i];
  else if (args[i] === "--from") from = args[++i];
  else if (args[i] === "--push") push = true;
  else { console.error(`land-one-push: unknown argument ${args[i]}`); process.exit(2); }
}
if (!branches.length) { console.error("land-one-push: at least one --branch is required."); process.exit(2); }

const git = (a, opts = {}) => {
  const out = execFileSync("git", a, { cwd: root, maxBuffer: 1 << 26, ...opts });
  return out ? out.toString("utf8") : ""; // stdio:"inherit" returns null
};
const gitOk = a => { try { git(a, { stdio: "pipe" }); return true; } catch { return false; } };
const run = (cmd, a) => {
  console.log(`\n$ ${cmd} ${a.join(" ")}`);
  try { execFileSync(cmd, a, { cwd: root, stdio: "inherit", maxBuffer: 1 << 28 }); }
  catch { stop(`"${cmd} ${a.join(" ")}" failed (its output stands above). The prepared line is left in place for inspection; nothing was merged or pushed.`); }
};
const stop = msg => { console.error(`\nland-one-push STOPPED: ${msg}`); process.exit(1); };

// --- remote: default to the clone's live remote (the house's is "github") ---
if (!remote) {
  const remotes = git(["remote"]).split("\n").filter(Boolean);
  remote = remotes.includes("github") ? "github" : remotes[0];
  if (!remote) stop("no git remote configured in this clone.");
}

// --- preconditions -----------------------------------------------------------
if (git(["status", "--porcelain", "--untracked-files=no"]).trim())
  stop("tracked working tree is not clean. Land from a clean landing clone.");
if (fs.existsSync(path.join(root, ".git", "MERGE_HEAD")))
  stop("a merge is already in progress in this clone.");

// --- fetch main and the branches into a private namespace --------------------
const NS = "refs/remotes/landing";
const refspecs = [`+refs/heads/main:${NS}/main`, ...branches.map(b => `+refs/heads/${b}:${NS}/${b}`)];
console.log(`Fetching main and ${branches.join(", ")} from ${remote} …`);
git(["fetch", remote, ...refspecs], { stdio: "inherit" });
const mainRef = `${NS}/main`;
const mainTip = git(["rev-parse", mainRef]).trim();

// --- extract-flavor consistency ----------------------------------------------
// The document extract records PDFs as "parser-unavailable" when pypdf is
// absent and with full statistics when it is present. The standing seals were
// made in one flavor; sealing in the other rewrites every PDF record. Refuse.
const envHasPypdf = (() => {
  try { execFileSync("python3", ["-c", "import pypdf"], { cwd: root, stdio: "pipe" }); return true; }
  catch { return false; }
})();
let standingFlavor = null;
try {
  const extracts = JSON.parse(git(["show", `${mainRef}:site-audit/r2/document-extracts.json`]));
  const pdf = Object.values(extracts.files || {}).filter(r => r.format === "pdf");
  if (pdf.some(r => r.status === "parser-unavailable")) standingFlavor = "parser-unavailable";
  else if (pdf.some(r => r.status === "text-extracted" || r.status === "no-text-layer")) standingFlavor = "pypdf";
} catch { /* no extracts on main: nothing to be consistent with */ }
if (standingFlavor === "parser-unavailable" && envHasPypdf)
  stop("this environment has pypdf, but main's committed extracts are parser-unavailable: sealing here would rewrite every PDF record. Seal in the landing clone's standing environment (system python3), or land the pypdf adoption as its own named landing first.");
if (standingFlavor === "pypdf" && !envHasPypdf)
  stop("main's committed extracts carry pypdf statistics, but this environment has no pypdf: sealing here would degrade every PDF record to parser-unavailable. Run where pypdf is available (the house seal venv).");
console.log(`Extract flavor: environment=${envHasPypdf ? "pypdf" : "parser-unavailable"}, standing seals=${standingFlavor || "unknown"} — consistent.`);

// --- prepare the landing line: branch tip, main merged in, then the rest -----
git(["checkout", "--detach", `${NS}/${branches[0]}`], { stdio: "inherit" });
const mergeIn = (ref, what) => {
  try { git(["merge", "--no-ff", "--no-edit", ref], { stdio: "inherit" }); }
  catch { stop(`merging ${what} (${ref}) conflicted. Resolve by hand or land by the two-push road; nothing was pushed.`); }
};
if (!gitOk(["merge-base", "--is-ancestor", mainRef, "HEAD"])) mergeIn(mainRef, "main");
for (const b of branches.slice(1)) mergeIn(`${NS}/${b}`, `branch ${b}`);

// --- regenerate the seals on the final shape ---------------------------------
run("npm", ["run", "site:seal"]);

const GENERATED = [/^site-audit\//, /^docs\/assets\/search\//, /^docs\/assets\/js\/release-state\.js$/, /^docs\/data\//, /^docs\/sitemap\.xml$/];
const changed = git(["status", "--porcelain", "--untracked-files=no"]).split("\n").filter(Boolean).map(l => l.slice(3));
const outside = changed.filter(p => !GENERATED.some(re => re.test(p)));
if (outside.length)
  stop(`site:seal changed files outside the generated-output set:\n  ${outside.join("\n  ")}\nThat means the branch was not catalog-clean; the fix belongs on the branch, not in a seal. The prepared line is left in place for inspection; nothing was pushed.`);
if (changed.length) {
  git(["add", "--", ...changed]);
  git(["commit", "-m", `Pre-seal: registry, search and R2 inventory rebuilt on the branch's final shape (one-push landing; ${branches.join(", ")})`], { stdio: "inherit" });
  console.log(`Pre-seal committed: ${changed.length} generated file(s).`);
} else {
  console.log("Pre-seal: the seals already match the final shape; nothing to commit.");
}

// --- validate the exact tree that will be pushed ------------------------------
run("npm", ["run", "validate:landing"]);
const tree = git(["rev-parse", "HEAD^{tree}"]).trim();
const tip = git(["rev-parse", "HEAD"]).trim();
console.log(`\nValidated tree: ${tree} (landing line tip ${tip.slice(0, 10)})`);

if (!push) {
  console.log(`\nPrepared and validated. Not pushed (--push not given). To finish by hand:\n  git checkout -B main ${mainTip}\n  git merge --no-ff ${tip}   # its tree must equal ${tree}\n  git push ${remote} main`);
  process.exit(0);
}

// --- merge into main, verify tree identity, push once -------------------------
git(["checkout", "-B", "main", mainTip], { stdio: "inherit" });
const message = pr
  ? `Merge pull request #${pr} from ${from || branches[0]}`
  : `Merge ${branches.join(" + ")} (one-push landing)`;
try { git(["merge", "--no-ff", "-m", message, tip], { stdio: "inherit" }); }
catch { git(["merge", "--abort"]); stop("the merge into main failed; main is restored. Nothing was pushed."); }
const mergedTree = git(["rev-parse", "HEAD^{tree}"]).trim();
if (mergedTree !== tree) {
  git(["reset", "--hard", mainTip]);
  stop(`the merge into main produced tree ${mergedTree}, not the validated tree ${tree}. Main is restored to ${mainTip.slice(0, 10)}; nothing was pushed. Land by the two-push road.`);
}
git(["push", remote, "main"], { stdio: "inherit" });
git(["fetch", remote, `+refs/heads/main:${NS}/main`]);
const remoteTree = git(["rev-parse", `${NS}/main^{tree}`]).trim();
if (remoteTree !== tree) stop(`pushed, but the remote main tree reads ${remoteTree}, not the validated ${tree}. Investigate before landing anything else.`);
console.log(`\nLANDED in one push: ${remote} main at tree ${tree} — the validated tree, byte for byte.`);
