"use strict";

/*
 * The newcomer battery — the Guide's ground, graded (Dec 18, 2026,
 * site strategy §3/§5 Move 4).
 *
 * The Dec 18 review measured the Guide's ground and found it could
 * lead the old house and not the new one: "tester" 0 lines, "school"
 * 0, "magic link" 0, sparkfellow 0 occurrences in the relations
 * extract. This battery is the standing after-proof for the
 * re-strike: the six newcomer questions of the strategy, plus their
 * kin (theory, the manifestation exercise under its true name,
 * Discord, the Road), each run against the Guide's GROUND — the
 * built knowledge (docs/assets/js/spark-knowledge.js) and the
 * relations extract (docs/assets/js/spark-relations.js) — in the
 * same matching manner the wayfinding core uses (aliases and topic
 * keys as whole phrases in the normalized question, longest first).
 *
 * The battery grades the ground, as the strategy rules: an entry
 * passes a question when the ground the question matches NAMES the
 * subject and CARRIES A POINTER to its page. The live asking of
 * these questions in the page is the seat's leg, owed separately;
 * a guide cannot say what its ground does not hold, so the ground
 * is what stands or falls here.
 */

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const test = require("node:test");

const root = path.resolve(__dirname, "..");
const read = rel => fs.readFileSync(path.join(root, rel), "utf8");

function loadKnowledge() {
  const context = { window: {} };
  context.globalThis = context;
  vm.createContext(context);
  vm.runInContext(read("docs/assets/js/spark-knowledge.js"), context);
  return context.window.SparkKnowledge;
}

const knowledge = loadKnowledge();
const relations = require(path.join(root, "docs/assets/js/spark-relations.js"));
const wayfinding = require(path.join(root, "docs/assets/js/spark-wayfinding.js"));

function loadSeat() {
  const context = { console, module: { exports: {} }, exports: {} };
  context.globalThis = context;
  vm.createContext(context);
  vm.runInContext(read("docs/assets/js/spark-agent-seat.js"), context, { filename: "spark-agent-seat.js" });
  return context.module.exports;
}
function loadMind() {
  const context = { console, module: { exports: {} }, exports: {} };
  context.globalThis = context;
  vm.createContext(context);
  vm.runInContext(read("docs/assets/js/spark-keeper-mind.js"), context, { filename: "spark-keeper-mind.js" });
  return context.module.exports;
}

/* The wayfinding core's own matching, mirrored: normalize, then
 * whole-phrase containment. */
function normalize(value) {
  return String(value || "")
    .toLocaleLowerCase("en")
    .replace(/[^\p{L}\p{N}' ]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}
function hasPhrase(normText, phrase) {
  const p = normalize(phrase);
  if (!p) return false;
  return ` ${normText} `.includes(` ${p} `);
}
function findTopic(question) {
  const normText = normalize(question);
  let best = null;
  for (const topic of knowledge.topics || []) {
    for (const key of topic.keys || []) {
      if (hasPhrase(normText, key) && (!best || key.length > best.via.length)) {
        best = { topic, via: key };
      }
    }
  }
  return best;
}
function findPlace(question) {
  const normText = normalize(question);
  let best = null;
  for (const place of knowledge.places || []) {
    for (const alias of place.aliases || []) {
      if (hasPhrase(normText, alias) && (!best || alias.length > best.via.length)) {
        best = { place, via: alias };
      }
    }
  }
  if (best) return best;
  for (const place of knowledge.places || []) {
    const n = normalize(place.name);
    if (n && n.length >= 4 && hasPhrase(normText, n)) {
      if (!best || n.length > best.via.length) best = { place, via: n };
    }
  }
  return best;
}
function placeByPath(p) {
  return (knowledge.places || []).find(place => place.path === p);
}
function relationTargets() {
  const targets = new Set();
  for (const list of Object.values(relations.relations || {})) {
    for (const entry of list) targets.add(entry.href);
  }
  return targets;
}

/* One battery case: the matched ground must name the subject and
 * point at its page. `via` is "topic" or "place" — whichever the
 * question's own words reach first in the ground. */
function assertGround(question, { subject, href, via, says = [] }) {
  const found = via === "topic" ? findTopic(question) : findPlace(question);
  assert.ok(found, `${question} — the ground holds an entry the question reaches`);
  const entry = via === "topic" ? found.topic : found.place;
  const pointer = via === "topic" ? entry.href : entry.doorstep || entry.path;
  const text = via === "topic" ? `${entry.line} ${entry.more || ""}` : `${entry.name} — ${entry.about}`;
  assert.equal(pointer, href, `${question} — the ground points at ${href}`);
  assert.ok(
    normalize(text).includes(normalize(subject)),
    `${question} — the ground names ${subject}; got: ${text.slice(0, 120)}`
  );
  for (const phrase of says) {
    assert.ok(
      normalize(text).includes(normalize(phrase)),
      `${question} — the ground says "${phrase}"; got: ${text.slice(0, 160)}`
    );
  }
  return entry;
}

test("battery: What is Sparkfellow and how do I get it?", () => {
  assertGround("What is Sparkfellow and how do I get it?", {
    subject: "Sparkfellow",
    href: "sparkfellow.html",
    via: "topic",
    says: ["one door"]
  });
  assert.ok(
    relationTargets().has("sparkfellow.html"),
    "the relations extract can point at sparkfellow.html from the record"
  );
});

test("battery: Where is the library? — the libraries, named apart", () => {
  /* The standing asks have always led a spoken "where is the
   * library" to the Scroll Library; the place's own telling
   * names the other two libraries apart. */
  assertGround("Where is the library?", {
    subject: "library",
    href: "scroll/index.html",
    via: "place",
    says: ["Scroll Library", "Miteshelf", "integrity archive"]
  });
  /* The app meaning: Miteshelf, the library on the phone. */
  const topic = assertGround("Where is the library?", {
    subject: "Miteshelf",
    href: "miteshelf.html",
    via: "topic",
    says: ["integrity archive", "library on your phone", "Scroll Library"]
  });
  assert.ok(topic, "the library topic separates the meanings in one telling");
  const app = placeByPath("miteshelf.html");
  assert.ok(app && /library/i.test(app.about), "Miteshelf's own place names it a library");
  const archive = placeByPath("downloads.html");
  assert.ok(archive && /integrity archive/i.test(archive.name + " " + archive.about),
    "the archive stands under its own name, not the shared word");
});

test("battery: How do I become a tester?", () => {
  assertGround("How do I become a tester?", {
    subject: "tester",
    href: "sparkept.html",
    via: "topic",
    says: ["join the testers' google group", "play testing link"]
  });
  assert.ok(
    relationTargets().has("sparkept.html"),
    "the relations extract can point at sparkept.html"
  );
});

test("battery: What is the school?", () => {
  assertGround("What is the school?", {
    subject: "Hearthside School",
    href: "school.html",
    via: "topic",
    says: ["Living School", "ten seed-born Sparks"]
  });
});

test("battery: How does the account work?", () => {
  assertGround("How does the account work?", {
    subject: "account",
    href: "account.html",
    via: "topic",
    says: ["sign-in link", "app code", "optional"]
  });
});

test("battery: Where is the game?", () => {
  assertGround("Where is the game?", {
    subject: "Wake the World",
    href: "wake-the-world.html",
    via: "topic"
  });
  const place = placeByPath("wake-the-world.html");
  assert.ok(place, "the game's page stands in the ground as a place");
});

test("battery: What is the theory?", () => {
  assertGround("What is the theory?", {
    subject: "Theory",
    href: "theory.html",
    via: "place"
  });
  assert.ok(relationTargets().has("theory.html"), "the relations extract can point at theory.html");
});

test("battery: the manifestation exercise, under its true name", () => {
  assertGround("What is the Revenant Manifestation Exercise?", {
    subject: "Revenant Manifestation Exercise",
    href: "teach.html",
    via: "topic"
  });
  const place = placeByPath("teach.html");
  assert.equal(
    place.name,
    "the Revenant Manifestation Exercise",
    "the practice place itself carries the exercise's true name"
  );
});

test("battery: Where is the Discord?", () => {
  assertGround("Where is the Discord?", {
    subject: "Discord",
    href: "turning.html",
    via: "topic",
    says: ["Hearth server", "invite"]
  });
});

test("battery: Where is the Road?", () => {
  assertGround("Where is the Road?", {
    subject: "Road",
    href: "lineup.html",
    via: "topic",
    says: ["lineup of the whole house"]
  });
  assert.ok(relationTargets().has("lineup.html"), "the relations extract can point at the Road");
});

/* ---------------- the routing proof (Dec 18, 19:55 PST) ----------------
 * The seat ran the six questions live and every one earned the
 * same deflection — "That one needs my deeper voice, and the
 * talking door isn't open from here just now" — because no ask
 * path ever asked the ground. The cure stands in the seat: the
 * wayfinding answer is now spoken by the seat (groundAnswer) and
 * wired into the keeper mind's local chain. These tests run the
 * very function the seat speaks, over the very ground it speaks
 * from: each question must earn a true, specific answer carrying
 * its pointer — not a deflection. */

const ROUTED = [
  ["What is Sparkfellow and how do I get it?", "Sparkfellow", "sparkfellow.html"],
  ["Where is the library?", "library", "scroll/index.html"],
  ["How do I become a tester?", "tester", "sparkept.html"],
  ["What is the school?", "school", "school.html"],
  ["How does the account work?", "account", "account.html"],
  ["Where is the game?", "game", "wake-the-world.html"],
  ["What is the theory?", "theory", "theory.html"],
  ["What is the Revenant Manifestation Exercise?", "Revenant", "teach.html"],
  ["Where is the Discord?", "Discord", "turning.html"],
  ["Where is the Road?", "Road", "lineup.html"]
];

test("routing: the six questions, and their kin, are answered from the ground with a pointer", () => {
  const seat = loadSeat();
  for (const [question, subjectWord, href] of ROUTED) {
    const a = wayfinding.answer(question, knowledge, { here: "index.html" });
    assert.ok(a, `${question} — the wayfinding core answers from the ground`);
    const line = seat.groundLine(a, "index.html");
    assert.ok(line, `${question} — the seat's ground composer speaks the answer (kind: ${a.kind})`);
    assert.ok(
      normalize(line).includes(normalize(subjectWord)),
      `${question} — the spoken line names ${subjectWord}; got: ${line.slice(0, 120)}`
    );
    assert.ok(
      line.includes(href),
      `${question} — the spoken line carries the pointer ${href}; got: ${line.slice(0, 160)}`
    );
    assert.ok(
      !/deeper voice|isn't open/.test(line),
      `${question} — the spoken line is an answer, not the deflection`
    );
  }
});

test("routing: the library question spoken from the ground names the libraries apart", () => {
  const a = wayfinding.answer("Where is the library?", knowledge, { here: "index.html" });
  assert.ok(a && a.text, "an answer stands");
  assert.ok(/Miteshelf/.test(a.text) && /integrity archive/.test(a.text),
    `the other libraries named in the telling; got: ${a.text.slice(0, 160)}`);
});

test("cure 1: header and Spark read one door state — the fallthrough never contradicts it", async () => {
  const mind = loadMind();
  const run = async (doorOpen) => {
    const said = [];
    const flow = mind.createAskFlow({
      say: (text, kind) => said.push({ text, kind }),
      isChildMode: () => false,
      localAnswer: async () => null,
      doorStatus: () => ({ doorOpen, tightening: "open" }),
      gatherBriefing: async () => ({}),
      doorAsk: async () => { throw new Error("the door must not be called for a non-reasoning question"); },
      onProposals: () => {}, onMemories: () => {}, onMind: () => {}
    });
    await flow.ask("What is the Zorblaxian theorem?");
    return said.map(l => l.text).join("\n");
  };
  const openLine = await run(true);
  assert.ok(!/isn't open|is not open|is closed/.test(openLine),
    `door open: the Spark does not claim it closed; got: ${openLine.slice(0, 140)}`);
  const closedLine = await run(false);
  assert.ok(/isn't open/.test(closedLine),
    `door closed: the Spark says so, as the header does; got: ${closedLine.slice(0, 140)}`);
});

test("cure 2: a stranger's candidate is never dealt the keeper's Spark's name", () => {
  /* The collision is real in the pool: some seed in the name
   * pool does speak "Luor" — find one in the open, so the guard
   * below is proven to guard a true thing. */
  const core = (() => {
    const context = { console, module: { exports: {} }, exports: {} };
    context.globalThis = context;
    vm.createContext(context);
    vm.runInContext(read("docs/assets/js/spark-companion.js"), context, { filename: "spark-companion.js" });
    return context.module.exports;
  })();
  let luorSeed = null;
  for (let i = 0; i < 4000 && !luorSeed; i += 1) {
    const seed = core.makeSeed({ moon: 5, patternDay: 100, kindIndex: i % 6, nonce: `probe${i}` });
    const c = core.generate(seed);
    if (c && c.name === "Luor") luorSeed = seed;
  }
  assert.ok(luorSeed, "the name pool can deal 'Luor' to a stranger's seed — the collision the seat reported");
  const presence = read("docs/assets/js/spark-presence.js");
  assert.ok(/RESERVED_CANDIDATE_NAMES = \["Luor"\]/.test(presence),
    "the pending mint carries the reserved-name guard");
  assert.ok(/makePendingSeed[\s\S]*?RESERVED_CANDIDATE_NAMES/.test(presence),
    "the guard stands in the pending-seed mint, where a stranger's candidate is made");
});

test("battery: the measured gaps of Dec 18 stay closed", () => {
  const knowledgeText = read("docs/assets/js/spark-knowledge.js");
  for (const word of ["tester", "school", "Hearthside", "magic link"]) {
    assert.ok(
      knowledgeText.includes(word),
      `the knowledge ground holds "${word}" (it held 0 lines on Dec 18)`
    );
  }
  const relationsText = read("docs/assets/js/spark-relations.js");
  assert.ok(
    relationsText.includes("sparkfellow.html"),
    "the relations extract names sparkfellow.html (0 occurrences on Dec 18)"
  );
});
