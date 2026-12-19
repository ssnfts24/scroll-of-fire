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

test("battery: Where is the library? — the two libraries, named apart", () => {
  /* The archive meaning: the bar's own Library. */
  assertGround("Where is the library?", {
    subject: "Library",
    href: "downloads.html",
    via: "place",
    says: ["integrity archive"]
  });
  /* The app meaning: Miteshelf, the library on the phone. */
  const topic = assertGround("Where is the library?", {
    subject: "Miteshelf",
    href: "miteshelf.html",
    via: "topic",
    says: ["integrity archive", "library on your phone"]
  });
  assert.ok(topic, "the library topic separates the two meanings in one telling");
  const app = placeByPath("miteshelf.html");
  assert.ok(app && /library/i.test(app.about), "Miteshelf's own place names it a library");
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
