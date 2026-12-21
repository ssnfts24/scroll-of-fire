#!/usr/bin/env node
/*
 * Spark coverage checks (Aaron, Dec 18, 2026, 19:00 PST: "The
 * Sparks should be upon all the new pages just like it is on the
 * pages we have. It should know each and every page.").
 *
 * Two mechanical checks over every page in the page registry
 * (docs/assets/data/page-registry.json):
 *
 *   A. KNOWLEDGE — can the Spark speak for the page? A page is
 *      spoken for when the Guide's ground names it: a place in
 *      spark-knowledge, a topic's pointer in the same, a key or a
 *      target in spark-relations, or an entry in the site catalog
 *      (docs/data/site-catalog.json) — the three grounds the
 *      re-strike of Dec 18 built from, checked together.
 *
 *   B. PRESENCE — does the page carry the Spark's presence in the
 *      site's standing manner: the shared stamp of
 *      scripts/apply-spark-presence.mjs (spark-companion.css +
 *      spark-companion.js + spark-relations.js + spark-presence.js
 *      + the agent seat), or a page's own named seat where the
 *      house keeps one (the Hearth room, the Sphere, the Guide's
 *      own seat, the account walk, Aiyana's own build).
 *
 * A page that fails a check must be named here as an exception
 * with its reason, or the check fails. Zero unexplained
 * exceptions is the bar: an exception with a reason is a design
 * standing in the open; a silent skip is a hole.
 *
 * Usage: npm run spark:coverage [-- --json]
 */
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const docs = path.join(root, "docs");
const require = createRequire(import.meta.url);

const registry = JSON.parse(fs.readFileSync(path.join(docs, "assets/data/page-registry.json"), "utf8"));
const catalog = JSON.parse(fs.readFileSync(path.join(docs, "data/site-catalog.json"), "utf8"));

const knowledgeContext = { window: {} };
knowledgeContext.globalThis = knowledgeContext;
vm.createContext(knowledgeContext);
vm.runInContext(fs.readFileSync(path.join(docs, "assets/js/spark-knowledge.js"), "utf8"), knowledgeContext);
const knowledge = knowledgeContext.window.SparkKnowledge;
const relations = require(path.join(docs, "assets/js/spark-relations.js"));

/* ------------------------- knowledge ground ------------------------- */
const placePaths = new Set((knowledge.places || []).map(p => p.path));
const topicHrefs = new Set((knowledge.topics || []).map(t => t.href).filter(Boolean));
const relationPaths = new Set();
for (const [page, list] of Object.entries(relations.relations || {})) {
  relationPaths.add(page);
  for (const entry of list) relationPaths.add(entry.href);
}
const catalogPaths = new Set((catalog.entries || []).map(e => e.path).filter(Boolean));

function knowledgeVia(page) {
  if (placePaths.has(page)) return "knowledge place";
  if (topicHrefs.has(page)) return "topic pointer";
  if (relationPaths.has(page)) return "relations";
  if (catalogPaths.has(page)) return "catalog entry";
  return null;
}

/* ------------------------- presence ground -------------------------- */
const STANDARD_TAGS = [
  "spark-companion.css",
  "spark-companion.js",
  "spark-relations.js",
  "spark-presence.js",
  "spark-agent-seat.css",
  "spark-agent-seat.js"
];
/* A page's own seat, standing in place of the roaming stamp —
 * the same exceptions apply-spark-presence.mjs names. Each entry
 * is [marker the page must carry, the reason it stands]. */
const OWN_SEAT = {
  "companions.html": ["spark-companions-page.js", "the Spark's home: its own panel stands here instead of the corner presence"],
  "living-time-sphere.html": ["spark-presence", "the Sphere carries its own seat (R1.7 protected; the presence is the Sphere's own build)"],
  "guide.html": ["spark-presence.js", "the Guide's own page carries the roaming presence; the agent seat and the relations extract are withheld by the Guide-seat separation rule (the two seats stay separate)"],
  "codex-guide.html": ["codex-guide", "the Guide's own pages carry the Codex Guide's seat; the two seats stay separate"],
  "account.html": ["spark-account-walk.js", "the account walk stands the Spark beside the form; a second roaming figure would compete with it"],
  "aiyanas-world.html": ["aiyana", "Aiyana's surface carries her own Spark under its own build"],
  "aiyana-dashboard.html": ["aiyana", "Aiyana's Story Door carries her own Spark under its own build"]
};

const CORE_TAGS = ["spark-companion.css", "spark-companion.js", "spark-presence.js"];
function presenceVia(page) {
  const file = path.join(docs, page);
  if (!fs.existsSync(file)) return { missing: "file absent on this branch" };
  const html = fs.readFileSync(file, "utf8");
  const absent = STANDARD_TAGS.filter(tag => !html.includes(tag));
  if (!absent.length) return { via: "the standard stamp" };
  const own = OWN_SEAT[page];
  if (own && html.includes(own[0])) return { via: `its own seat — ${own[1]}` };
  return {
    missing: `lacks ${absent.join(", ")}`,
    core: CORE_TAGS.every(tag => html.includes(tag))
  };
}

/* ---------------------- named exceptions ---------------------------- */
/* path (or page_type / prefix rule) -> the reason it stands.
 * Every exception prints; nothing is skipped silently. */
const KNOWLEDGE_EXCEPTIONS = [
  { match: p => p.page_type === "error", reason: "error page — no destination to speak for" },
  { match: p => p.page_type === "offline", reason: "offline recovery page — a utility state, not a destination" },
  { match: p => p.page_type === "redirect", reason: "redirect stub — it only forwards; the Spark speaks for its target" },
  { match: p => p.page_type === "fragment" || p.page_type === "shelf-fragment", reason: "a fragment inlined into its parent page, which the Spark speaks for" },
  { match: p => p.page_type === "chapter", reason: "a Scripture chapter; spoken for collectively by the Scripture and Scroll Library places" },
  { match: p => p.page_type === "word-study", reason: "a Hebrew word study; spoken for collectively by the word-studies index place" },
  { match: p => p.page_type === "equation-plate", reason: "an equation plate of the Theory Hub; spoken for collectively by the Theory place" },
  { match: p => p.path === "farm.html", reason: "the Farm Board — private by design (household email only, noindex); the Spark does not offer it to visitors" },
  { match: p => p.path === "hadley/index.html", reason: "Hadley's birthday gift page — unlisted by design, reached only by its link" },
  { match: p => p.path === "spatt/keeper.html", reason: "the Gate Spark's log readout — behind the house key, noindex, not a public page" },
  { match: p => p.path === "school.html", reason: "school.html is absent on this branch — it lands on the sibling school branch; its ground (place curation, topic, catalog entry, guide table) is already struck and takes effect when the page lands in the combined tree" }
];
const PRESENCE_EXCEPTIONS = [
  { match: (p, detail) => (p.path.startsWith("scroll/") || p.path.startsWith("scripture/")) && detail && detail.core,
    reason: "generator-owned page: its generator emits the core presence (companion + presence) but not the relations extract or the agent seat — the Spark stands and travels here; adding the seat layer is a change to the Scroll/Scripture generators, named for the coordinator with the recommendation that the generators adopt the same six-tag stamp" },
  { match: p => p.page_type === "error", reason: "error page — utility state, excluded by the presence stamp's own discipline" },
  { match: p => p.page_type === "offline", reason: "offline recovery page — utility state, excluded by the stamp's discipline" },
  { match: p => p.page_type === "redirect", reason: "redirect stub — it only forwards to a page that carries the Spark" },
  { match: p => p.page_type === "fragment" || p.page_type === "shelf-fragment", reason: "a fragment inlined into its parent page, which carries the presence" },
  { match: p => p.path === "farm.html", reason: "the Farm Board — private by design; its content is not this check's to change (design question, named for the coordinator: whether the household board should carry the roaming Spark is the household's call)" },
  { match: p => p.path === "hadley/index.html", reason: "Hadley's birthday gift page — unlisted by design; the stamp is not stood on a child's gift page reached only by its link" },
  { match: p => p.path === "school.html", reason: "school.html is absent on this branch — it lands on the sibling school branch; the coordinator runs the presence stamp at assembly" }
];

function runCheck(pages, via, exceptions) {
  const covered = [];
  const excepted = [];
  const unexplained = [];
  for (const page of pages) {
    const result = via(page.path);
    if (result && (result === "knowledge place" || result.via || !result.missing)) {
      covered.push({ path: page.path, via: result.via || result });
      continue;
    }
    const detail = result && result.missing ? result : null;
    const exception = exceptions.find(e => e.match(page, detail));
    if (exception) excepted.push({ path: page.path, reason: exception.reason });
    else unexplained.push({ path: page.path, detail: result && result.missing ? result.missing : "not in the ground" });
  }
  return { covered, excepted, unexplained };
}

const pages = registry.pages || [];
const knowledgeResult = runCheck(pages, p => knowledgeVia(p), KNOWLEDGE_EXCEPTIONS);
const presenceResult = runCheck(pages, p => presenceVia(p), PRESENCE_EXCEPTIONS);

const asJson = process.argv.includes("--json");
if (asJson) {
  console.log(JSON.stringify({ knowledge: knowledgeResult, presence: presenceResult }, null, 2));
} else {
  const report = (title, result) => {
    console.log(`\n${title}`);
    console.log(`  registered pages: ${pages.length}`);
    console.log(`  covered:          ${result.covered.length}`);
    console.log(`  named exceptions: ${result.excepted.length}`);
    /* Exceptions print grouped by reason: every path is named,
     * and pages that share one standing reason share one line. */
    const groups = new Map();
    for (const e of result.excepted) {
      if (!groups.has(e.reason)) groups.set(e.reason, []);
      groups.get(e.reason).push(e.path);
    }
    for (const [reason, paths] of groups) {
      console.log(`    - [${paths.length}] ${reason}`);
      console.log(`      ${paths.join(", ")}`);
    }
    console.log(`  UNEXPLAINED:      ${result.unexplained.length}`);
    for (const u of result.unexplained) console.log(`    ! ${u.path} — ${u.detail}`);
  };
  report("SPARK COVERAGE A — KNOWLEDGE (can the Spark speak for the page?)", knowledgeResult);
  report("SPARK COVERAGE B — PRESENCE (does the page carry the Spark?)", presenceResult);
}

const failures = knowledgeResult.unexplained.length + presenceResult.unexplained.length;
if (failures) {
  console.error(`\nspark coverage: ${failures} unexplained gap(s)`);
  process.exit(1);
}
console.log("\nspark coverage OK — every registered page is covered or a named exception");
