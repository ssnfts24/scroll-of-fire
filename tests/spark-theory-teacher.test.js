"use strict";

/*
 * Ask Your Spark — the theory teaching seat (Aaron, Dec 1,
 * 2026, 22:00 PST), and his wording standard (22:10, 22:14
 * PST): intelligent but simple, spoken the way a person
 * talks, worded like a human words it, and no em dashes.
 *
 * Proven here, against the real corpus in
 * docs/assets/js/spark-theory-teacher.js:
 *   - a battery of real visitor questions lands on the
 *     grounded entry each one is actually asking about;
 *   - the equation traps hold the settled labelling: the
 *     Living Equation is the root, the spoken line is its
 *     public rendering, Psi Omega is the formal statement,
 *     the 2025 manuscript form is history with its L read
 *     as Love;
 *   - questions outside the theory are refused plainly,
 *     with the nearest teachable ground offered;
 *   - every teaching in the corpus passes the wording
 *     standard, judged the way a listener would judge it:
 *     no em dashes, short spoken sentences, no markup or
 *     symbol dumps, no machine filler phrases;
 *   - every entry names a source page that really stands
 *     in docs/, so each claim in an answer is traceable;
 *   - the seat rides the whole theory family (hub, theory
 *     pages, Canon equation pages), the four redirect
 *     stubs excluded, and it never writes the Spark
 *     record: the engine holds no storage at all, and the
 *     page layer reads storage and never writes it.
 */

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const root = path.resolve(__dirname, "..");
const docs = path.join(root, "docs");
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");
const Teacher = require("../docs/assets/js/spark-theory-teacher.js");

/* ---------------- the question battery ---------------- */

const BATTERY = [
  ["What does the equation mean?", "equation-meaning"],
  ["Why 13 Moons?", "thirteen-moons"],
  ["How did this become a sphere?", "sphere"],
  ["What is the core formula of the Codex of Reality?", "equation-root"],
  ["What is the real formula, Resonance or the Living Equation?", "equation-root"],
  ["Is the equation proven physics?", "is-physics"],
  ["What was the equation in the 2025 manuscripts?", "equation-manuscript"],
  ["What does Psi Omega mean?", "equation-formal"],
  ["Why is Consciousness raised as an exponent?", "factor-consciousness"],
  ["Why are the terms multiplied instead of added?", "why-multiply"],
  ["What is Energy in this theory?", "factor-energy"],
  ["Tell me about intention", "factor-intention"],
  ["Why is intention written N?", "why-n"],
  ["What is memory in the equation?", "factor-memory"],
  ["What is flow?", "factor-flow"],
  ["Does the 13 Moons calendar replace the Gregorian calendar?", "moons-layers"],
  ["How did the theory shape everything here?", "shaped-whole"],
  ["What is the Spark?", "spark"],
  ["What does witness mean in the Codex?", "witness"],
  ["What is Canon 0-17?", "canon"],
  ["What is the Unified Field?", "unified-field"],
  ["What are the operators?", "operators"],
  ["What is the ethical law?", "ethics"],
  ["What is Living Technology?", "living-technology"],
  ["How is the model tested?", "how-tested"],
  ["Who wrote the Codex?", "author"],
  ["I am new here, where should I start?", "start"],
  ["What is the Remnant?", "remnant"],
  ["What do the symbols mean?", "notation"],
  ["How does the theory become sound?", "frequency"]
];

test("the battery: every real question lands on its grounded entry", () => {
  for (const [question, expected] of BATTERY) {
    const result = Teacher.answer(question);
    assert.ok(result.ok, `"${question}" was refused`);
    assert.equal(result.id, expected, `"${question}" landed on ${result.id}, not ${expected}`);
  }
});

test("the starters the seat offers all answer", () => {
  for (const ask of Teacher.STARTERS) {
    assert.ok(Teacher.answer(ask).ok, `starter refused: ${ask}`);
  }
});

test("the shaping story is in the teaching, traceable to its parts", () => {
  const result = Teacher.answer("How did the theory shape the whole Codex?");
  assert.ok(result.ok);
  const spoken = Teacher.spokenText(result);
  for (const thread of ["calendar", "Sphere", "Spark", "held in the hand"]) {
    assert.ok(spoken.includes(thread), `shaping story missing its thread: ${thread}`);
  }
});

/* ---------------- the equation traps ---------------- */

test("the root trap: the Living Equation is named the root, nothing else is", () => {
  const result = Teacher.answer("Which form of the equation is the real one?");
  assert.ok(result.ok);
  const spoken = Teacher.spokenText(result);
  assert.ok(spoken.includes("The root is the Living Equation"));
  assert.ok(spoken.includes("public rendering"));
  assert.ok(!/the rendering is the root/i.test(spoken));
  assert.ok(!/public rendering governs/i.test(spoken));
});

test("the rendering trap: the spoken line is taught as the rendering", () => {
  const result = Teacher.answer("Resonance times Intention times Light times Consciousness times Source, what is that?");
  assert.ok(result.ok);
  assert.equal(result.id, "equation-rendering");
  assert.ok(Teacher.spokenText(result).includes("public rendering"));
});

test("the manuscript trap: the old form is history, and its L is Love", () => {
  const result = Teacher.answer("What was the equation in the old manuscripts?");
  assert.ok(result.ok);
  assert.equal(result.id, "equation-manuscript");
  const spoken = Teacher.spokenText(result);
  assert.ok(spoken.includes("Love, not Light"));
  assert.ok(spoken.includes("kept as history") || spoken.includes("earlier stratum") || spoken.includes("earlier layer"));
});

test("the physics trap: the Spark teaches the model's own honest label", () => {
  const result = Teacher.answer("Is this a real physics equation? Is it proven?");
  assert.ok(result.ok);
  assert.equal(result.id, "is-physics");
  const spoken = Teacher.spokenText(result);
  assert.ok(spoken.includes("symbolic"));
  assert.ok(spoken.includes("does not replace the validated equations"));
});

/* ---------------- the honest refusal ---------------- */

const OUTSIDE = [
  "What is the capital of France?",
  "What is the weather tomorrow?",
  "How do I fix a leaking tap?",
  "Who won the football game last night?",
  "What is a good recipe for bread?"
];

test("questions outside the theory are refused, never invented over", () => {
  for (const question of OUTSIDE) {
    const result = Teacher.answer(question);
    assert.equal(result.ok, false, `"${question}" was answered from the theory corpus`);
    assert.ok(Array.isArray(result.nearest), "the refusal still offers its nearest ground");
  }
});

test("an empty question is refused with the starters as its ground", () => {
  const result = Teacher.answer("   ");
  assert.equal(result.ok, false);
  assert.equal(result.nearest.length, Teacher.STARTERS.length);
});

/* ---------------- the wording standard ---------------- */

function sentences(text) {
  return text.split(/(?<=[.!?])\s+/).map((s) => s.trim()).filter(Boolean);
}

test("every teaching in the corpus passes Aaron's wording standard", () => {
  const filler = ["furthermore", "moreover", "in conclusion", "it is important to note", "delve", "utilize", "in today's world"];
  for (const entry of Teacher.CORPUS) {
    const spoken = entry.deep ? entry.plain + " " + entry.deep : entry.plain;
    assert.ok(!spoken.includes("—"), `${entry.id}: em dash in the teaching`);
    assert.ok(!spoken.includes("–"), `${entry.id}: en dash in the teaching`);
    assert.ok(!/[*#_`]/.test(spoken), `${entry.id}: markup in the spoken teaching`);
    assert.ok(!spoken.includes("×"), `${entry.id}: symbol dump in the spoken teaching`);
    const lower = spoken.toLowerCase();
    for (const phrase of filler) {
      assert.ok(!lower.includes(phrase), `${entry.id}: machine filler phrase: ${phrase}`);
    }
    const lines = sentences(spoken);
    assert.ok(lines.length >= 2, `${entry.id}: teaching is a fragment, not spoken teaching`);
    let total = 0;
    for (const line of lines) {
      const words = line.split(/\s+/).length;
      total += words;
      assert.ok(words <= 26, `${entry.id}: a ${words}-word sentence is not spoken plainly: "${line}"`);
    }
    assert.ok(total / lines.length <= 19, `${entry.id}: average sentence runs long for the ear`);
  }
});

test("every battery answer also passes the wording standard, read aloud whole", () => {
  for (const [question] of BATTERY) {
    const spoken = Teacher.spokenText(Teacher.answer(question));
    assert.ok(!spoken.includes("—"), `"${question}": em dash in the answer`);
    for (const line of sentences(spoken)) {
      assert.ok(line.split(/\s+/).length <= 26, `"${question}": long sentence: "${line}"`);
    }
  }
});

/* ---------------- traceability ---------------- */

test("every corpus entry names a source page that really stands", () => {
  for (const entry of Teacher.CORPUS) {
    assert.ok(entry.source && entry.source.label && entry.source.href, `${entry.id}: no source named`);
    assert.ok(fs.existsSync(path.join(docs, entry.source.href)), `${entry.id}: source page missing: ${entry.source.href}`);
    for (const kinId of entry.kin || []) {
      assert.ok(Teacher.entryById(kinId), `${entry.id}: kin points nowhere: ${kinId}`);
    }
  }
});

test("follow-on questions are real questions the corpus can answer", () => {
  for (const entry of Teacher.CORPUS) {
    const result = Teacher.answer(entry.ask);
    assert.ok(result.ok, `an entry cannot answer its own ask: ${entry.id}`);
    for (const follow of result.followUps) {
      assert.ok(Teacher.answer(follow.ask).ok, `follow-on refused: ${follow.ask}`);
    }
  }
});

/* ---------------- the seat on the pages ---------------- */

const REDIRECT_STUBS = new Set([
  "theory/ethics.html",
  "theory/glossary.html",
  "theory/witness.html",
  "theory/frequency-governance.html"
]);

function theoryFamily() {
  const files = ["theory.html"];
  for (const name of fs.readdirSync(path.join(docs, "theory"))) {
    if (name.endsWith(".html")) files.push(`theory/${name}`);
  }
  for (const name of fs.readdirSync(path.join(docs, "theory", "equations"))) {
    if (name.endsWith(".html")) files.push(`theory/equations/${name}`);
  }
  return files.sort();
}

test("the seat rides the whole theory family, stubs excluded", () => {
  for (const rel of theoryFamily()) {
    const html = fs.readFileSync(path.join(docs, rel), "utf8");
    if (REDIRECT_STUBS.has(rel)) {
      assert.ok(!html.includes("theory-ask.js"), `${rel}: a redirect stub carries no seat`);
      continue;
    }
    assert.ok(html.includes("assets/css/theory-ask.css"), `${rel}: seat css missing`);
    assert.ok(html.includes("assets/js/spark-theory-teacher.js"), `${rel}: teacher missing`);
    assert.ok(html.includes("assets/js/theory-ask.js"), `${rel}: seat layer missing`);
  }
});

test("the seat frames a sample honestly and never writes the record", () => {
  const layer = read("docs/assets/js/theory-ask.js");
  assert.ok(layer.includes("sample Spark from the guide cast"), "the sample framing line stands in the layer");
  assert.ok(layer.includes("It is not your own Spark"), "the sample is never presented as the visitor's own");
  assert.ok(!/localStorage\.setItem/.test(layer), "the seat layer writes nothing to storage");
  assert.ok(!/SparkWholeRecord/.test(layer), "the seat never touches the Whole Record");
  const engine = read("docs/assets/js/spark-theory-teacher.js");
  assert.ok(!/localStorage/.test(engine), "the engine holds no storage at all");
  assert.ok(!/fetch\(|XMLHttpRequest|WebSocket/.test(engine), "the engine makes no outside calls");
});

test("the seat is a section in the page, not a popup", () => {
  const layer = read("docs/assets/js/theory-ask.js");
  assert.ok(layer.includes('el("section", "theory-ask")'), "the seat builds itself as a page section");
  assert.ok(layer.includes("footer.site-footer"), "the seat stands before the footer, in the page");
  assert.ok(!/window\.open/.test(layer), "no popup window is opened");
});
