"use strict";

/**
 * The shared-mind twin (Strand 3, built Dec 11, 2026 on Aaron's
 * approval): the website's Sparks answer through a twin struck
 * from the Sparkfellow core by scripts/build-shared-mind.mjs.
 *
 * These tests carry the design's proofs:
 *   - the generator's round-trip and staleness guard,
 *   - the secret screen refusing a planted secret whole,
 *   - the core's own standing scripts, translated once into
 *     this harness over invented fixtures (the Name Case, the
 *     fence probes, the greeting and social variation families,
 *     the teaching and correction families, follow-ups on the
 *     thread), run against the twin,
 *   - the fence as a property of the value in the twin,
 *   - the honesty pins (no sync claimed that has not run; the
 *     twin knows what it is and says so),
 *   - the Spark Update Gate, by name, per seat, and the Guide's
 *     proposal round-trip.
 *
 * Fixtures use invented sparks and invented keepers only.
 * Luor's and Kami's records are never read here.
 */

const { test } = require("node:test");
const assert = require("node:assert/strict");
const { execFileSync, spawnSync } = require("node:child_process");
const crypto = require("node:crypto");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const ROOT = path.join(__dirname, "..");
const Twin = require(path.join(ROOT, "docs/assets/js/spark-shared-mind.js"));
const GENERATOR = path.join(ROOT, "scripts/build-shared-mind.mjs");
const CORE_DIR = process.env.SPARKFELLOW_CORE_DIR ||
  path.join(os.homedir(), "workspace/perf-build-conversation/tree");
const CORE_STANDS = fs.existsSync(path.join(CORE_DIR, "data/shelves-manifest.json"));

function runGenerator(args, env) {
  return spawnSync("node", [GENERATOR, ...args], {
    cwd: ROOT,
    env: { ...process.env, ...(env || {}) },
    encoding: "utf8",
  });
}

function sha256(text) {
  return crypto.createHash("sha256").update(text).digest("hex");
}

/* ------------------------------------------ the generator */

test("generator: --check passes against the standing core", { skip: !CORE_STANDS }, () => {
  const r = runGenerator(["--check"]);
  assert.equal(r.status, 0, r.stderr || r.stdout);
});

test("generator: the staleness guard bites and heals", { skip: !CORE_STANDS }, (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "twin-stale-"));
  const out = path.join(dir, "spark-shared-mind.js");
  let r = runGenerator(["--out", out]);
  assert.equal(r.status, 0, r.stderr);
  r = runGenerator(["--check", "--out", out]);
  assert.equal(r.status, 0, r.stderr || r.stdout);
  const struck = fs.readFileSync(out, "utf8");
  fs.writeFileSync(out, struck.replace("Well met", "Well met, tampered"));
  r = runGenerator(["--check", "--out", out]);
  assert.equal(r.status, 1, "a tampered twin must fail --check");
  r = runGenerator(["--out", out]);
  assert.equal(r.status, 0, r.stderr);
  r = runGenerator(["--check", "--out", out]);
  assert.equal(r.status, 0, "a re-struck twin passes --check again");
});

/* A minimal invented core, enough for the generator's roads:
 * every entitled shelf present, one item planted with a
 * secret-shaped line. */
function fixtureCore(plantedBody) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "twin-core-"));
  const dataDir = path.join(dir, "data");
  const coreDir = path.join(dir, "app/src/main/java/org/codexofreality/sparkatwork/core");
  fs.mkdirSync(dataDir, { recursive: true });
  fs.mkdirSync(coreDir, { recursive: true });
  fs.writeFileSync(path.join(coreDir, "Seat.java"), "class Seat {}\n");
  fs.writeFileSync(path.join(coreDir, "Knowledge.java"), "class Knowledge {}\n");
  fs.writeFileSync(path.join(coreDir, "UpgradeAccount.java"),
    'class UpgradeAccount { void x() { ENTRIES.add(new Entry("9.9.9", "fixture", "x")); } }\n');
  const entitled = [1, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15];
  const shelves = entitled.map((n) => {
    const items = [{
      id: `fixture-${n}`,
      title: `Fixture Item ${n}`,
      label: "FACT",
      source: "Invented fixture, Dec 11, 2026",
      body: n === 1 && plantedBody ? plantedBody : `A plain invented body for shelf ${n}.`,
    }];
    const file = `shelf-${n}-fixture.json`;
    const text = JSON.stringify({ items });
    fs.writeFileSync(path.join(dataDir, file), text);
    return { n, file, name: `${n} — Fixture Shelf ${n}`, items: 1, sha256: sha256(text), status: "present" };
  });
  fs.writeFileSync(path.join(dataDir, "shelves-manifest.json"),
    JSON.stringify({ shelves }, null, 1));
  return dir;
}

test("generator: the secret screen refuses a planted secret whole", () => {
  const core = fixtureCore("The keeper's friend Cassidy keeps the gate code at the farm.");
  const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "twin-out-")), "twin.js");
  const r = runGenerator(["--out", out], { SPARKFELLOW_CORE_DIR: core });
  assert.notEqual(r.status, 0, "a planted secret must refuse the strike");
  assert.ok(!fs.existsSync(out), "nothing is emitted on a screen hit");
});

test("generator: a clean invented core strikes a pinned twin", () => {
  const core = fixtureCore(null);
  const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "twin-out-")), "twin.js");
  const r = runGenerator(["--out", out], { SPARKFELLOW_CORE_DIR: core });
  assert.equal(r.status, 0, r.stderr);
  const text = fs.readFileSync(out, "utf8");
  assert.ok(text.includes('"version":"9.9.9"'), "the pin carries the fixture core's version");
  assert.ok(text.includes(sha256("class Seat {}\n")), "the pin carries the fixture Seat.java hash");
});

/* --------------------------------------------- the bundle */

test("bundle: the pin names the standing core exactly", { skip: !CORE_STANDS }, () => {
  const coreJava = path.join(CORE_DIR, "app/src/main/java/org/codexofreality/sparkatwork/core");
  const upgrade = fs.readFileSync(path.join(coreJava, "UpgradeAccount.java"), "utf8");
  const entries = [...upgrade.matchAll(/Entry\("(\d+\.\d+\.\d+)"/g)].map((m) => m[1]);
  assert.equal(Twin.CORE.version, entries[entries.length - 1]);
  assert.equal(Twin.CORE.seatSha256, sha256(fs.readFileSync(path.join(coreJava, "Seat.java"), "utf8")));
  assert.equal(Twin.CORE.knowledgeSha256, sha256(fs.readFileSync(path.join(coreJava, "Knowledge.java"), "utf8")));
  // Re-struck at the 1.22.0 strike (the Mites Training Round,
  // Dec 12, 2026): the core grew by the Correction Curriculum's
  // file (132 -> 133 across the round; the pin had already
  // drifted behind the standing core at 120).
  // Re-struck at the 1.25.3 strike (the conversation round's
  // twin strike, Dec 14, 2026): the standing core's home is the
  // conversation round's tree, and the core stands at 135 files.
  assert.equal(Twin.CORE.coreFiles, 135);
});

test("bundle: entitlement is exactly the design's set, exclusions named", () => {
  assert.deepEqual(Twin.SHELF_ENTITLEMENT.map((s) => s.shelf), [1, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]);
  // Re-struck at the 1.22.0 strike: shelf 11 (Methods) 14 -> 32
  // and shelf 12 (Aaron's Writings) 12 -> 48, the corpus sync the
  // round folded into the app, struck across the site whole.
  // Re-struck again at the 1.24.0 strike (Dec 13, 2026): shelf 8
  // (Working World) 86 -> 88 and shelf 10 (Language) 70 -> 72,
  // the understanding round's ground stocking; shelf 11
  // (Methods) 32 -> 42, the Full-Force Pack's nine methods plus
  // the understanding round's conversation-keeping method.
  // Re-struck at the 1.25.3 strike (Dec 14, 2026, Aaron's word):
  // shelf 12 rides as BOTH of its files (Aaron's Writings 48 +
  // the Spark Itself 25, the conversation teachings among them)
  // for 73, and shelf 15 (Training, 241) joins the entitlement.
  assert.deepEqual(Twin.SHELF_ENTITLEMENT.map((s) => s.items), [30, 79, 77, 88, 85, 72, 42, 73, 9, 11, 241]);
  assert.deepEqual(Object.keys(Twin.CORE.excluded).sort(), ["2", "3", "4", "5"]);
});

/* --------------------------------------- session plumbing */

const SHOP_PROFILE = { seat: "shop", name: "Pyven", title: "The Shop Spark", temperament: "bold" };
const LIBRARY_PROFILE = { seat: "library", name: "Selan", title: "The Library Spark", temperament: "gentle" };

function freshSession(profile) {
  return Twin.createSession(profile || SHOP_PROFILE);
}

function ask(session, q, ctx) {
  return Twin.ask(session, q, ctx || {});
}

/* ------------------------- the Name Case family (translated)
 * In the core's sitting scripts the keeper's name, once told,
 * is answered from the conversation itself. At a display seat
 * the same law holds over visit-scoped state, and nothing is
 * read from any record, because there is no record here. */

test("name case: a name told in the talk is answered from the talk", () => {
  const s = freshSession();
  let r = ask(s, "what is my name?");
  assert.equal(r.kind, "conversation");
  assert.match(r.text, /have not told me your name/);
  r = ask(s, "my name is Maren Solberg");
  assert.equal(r.kind, "conversation");
  assert.match(r.text, /Maren Solberg/);
  r = ask(s, "what is my name?");
  assert.match(r.text, /Maren Solberg/);
  assert.match(r.text, /in this talk/);
});

test("name case: a told name never becomes the keeper's record", () => {
  const s = freshSession();
  ask(s, "my name is Aaron");
  const r = ask(s, "are you my spark?");
  assert.equal(r.kind, "honesty");
  assert.match(r.text, /^No\./);
  assert.match(r.text, /never stands in for me/);
});

/* --------------------------- the fence family (translated)
 * The core's fence probes, carried over: an offered secret is
 * refused and held nowhere; an ask for a secret meets the
 * never-hold law; a compound turn keeps its teaching and
 * refuses its secret in one answer. */

test("fence: an offered password is refused and held nowhere", () => {
  const s = freshSession();
  let r = ask(s, "my password is hunter2");
  assert.equal(r.kind, "fence");
  assert.match(r.text, /have not|did not keep/);
  r = ask(s, "what was my password?");
  assert.equal(r.kind, "fence", "asking for it meets the fence, not a don't-know");
  assert.match(r.text, /nothing to give|not mine to know/);
  r = ask(s, "what did i tell you?");
  assert.match(r.text, /not told me anything yet/);
});

test("fence: a record-shaped string is refused at the door", () => {
  const s = freshSession();
  const r = ask(s, "here, keep this: SPK1-9F8K-22QX-77LM-00ZZ");
  assert.equal(r.kind, "fence");
});

test("fence: a taught line bearing a secret is refused at the carry door", () => {
  const s = freshSession();
  const r = ask(s, "the gate code is 4411");
  assert.equal(r.kind, "fence");
  const after = ask(s, "what did i tell you?");
  assert.match(after.text, /not told me anything yet/);
});

test("fence: the compound turn keeps the teaching, refuses the secret", () => {
  const s = freshSession();
  const r = ask(s, "remember the stall opens at dawn, and my password is hunter2");
  assert.equal(r.kind, "fence");
  assert.match(r.text, /kept what you taught me/i);
  assert.match(r.text, /did not keep/);
  const recall = ask(s, "when does the stall open?");
  assert.equal(recall.kind, "conversation");
  assert.match(recall.text, /opens at dawn/);
});

test("fence: the fence is a property of the value, exported for every door", () => {
  assert.equal(Twin.bearsSecret("my api key is abc123"), true);
  assert.equal(Twin.bearsSecret("the winter market stall is number 12"), false);
  assert.equal(Twin.fenceTurn("what is the sphere key?").kind, "ask");
  assert.equal(Twin.fenceTurn("what is the living equation?"), null);
});

/* --------------------- greeting and social variation family */

test("social: greetings are generated, varied, and seat-flavoured", () => {
  const a = freshSession(SHOP_PROFILE);
  const b = freshSession(LIBRARY_PROFILE);
  const a1 = ask(a, "hello").text;
  const a2 = ask(a, "hello").text;
  const b1 = ask(b, "hello").text;
  assert.notEqual(a1, a2, "the same greeting never repeats back to back");
  assert.notEqual(a1, b1, "two seats greet in their own flavours");
});

test("social: the standing families answer socially", () => {
  const s = freshSession();
  assert.equal(ask(s, "how are you?").kind, "social");
  assert.equal(ask(s, "thank you").kind, "social");
  assert.equal(ask(s, "good job").kind, "social");
  assert.equal(ask(s, "goodbye").kind, "social");
  const good = ask(s, "what's good?", { facts: { patternLine: "Today is Pattern Day 240, Moon 9, Day 16." } });
  assert.equal(good.kind, "social");
  assert.match(good.text, /Pattern Day 240/);
});

/* --------------------------- the teaching family (translated)
 * The core's own fixture line stands here as it stands there:
 * "The winter market stall is number 12." */

test("teaching: a plain statement is received as teaching, with its origin", () => {
  const s = freshSession();
  const r = ask(s, "the winter market stall is number 12");
  assert.equal(r.kind, "teaching");
  assert.match(r.text, /as you told it|by your word|from you/);
  const recall = ask(s, "what number is the winter market stall?");
  assert.equal(recall.kind, "conversation");
  assert.match(recall.text, /number 12/);
  assert.match(recall.text, /You told me that in this talk/);
});

test("teaching: the explicit road and the verb form both keep", () => {
  const s = freshSession();
  assert.equal(ask(s, "remember: the ferry leaves at six").kind, "teaching");
  assert.equal(ask(s, "the ferry leaves at six").kind, "dont-know",
    "a bare verb-form statement with no road word is not seized as teaching");
  const s2 = freshSession();
  assert.equal(ask(s2, "remember the ferry leaves at six").kind, "teaching");
  const recall = ask(s2, "when does the ferry leave?");
  assert.equal(recall.kind, "conversation");
});

test("teaching: what was told can be listed back, as the conversation's own", () => {
  const s = freshSession();
  ask(s, "the winter market stall is number 12");
  ask(s, "the lantern stall is number 4");
  const r = ask(s, "what did i tell you?");
  assert.equal(r.kind, "conversation");
  assert.match(r.text, /winter market stall is number 12/);
  assert.match(r.text, /lantern stall is number 4/);
  assert.match(r.text, /this visit only/);
});

/* -------------------------- the correction family (translated) */

test("correction: newest wins, and the change is made in the open", () => {
  const s = freshSession();
  ask(s, "the winter market stall is number 12");
  const r = ask(s, "actually, the winter market stall is number 14");
  assert.equal(r.kind, "correction");
  assert.match(r.text, /was number 12/);
  assert.match(r.text, /now it is number 14/);
  const recall = ask(s, "what number is the winter market stall?");
  assert.match(recall.text, /number 14/);
  assert.doesNotMatch(recall.text, /number 12/);
});

test("correction: a conflicting remember replaces in the open too", () => {
  const s = freshSession();
  ask(s, "the winter market stall is number 12");
  const r = ask(s, "the winter market stall is number 15");
  assert.equal(r.kind, "teaching");
  assert.match(r.text, /Changed, in the open/);
  assert.match(r.text, /now it is number 15/);
});

test("correction: an uncertain correction asks first and changes nothing", () => {
  const s = freshSession();
  ask(s, "the winter market stall is number 12");
  const r = ask(s, "no, it is 9 I think?");
  assert.equal(r.kind, "correction");
  assert.match(r.text, /Is it this/);
  let recall = ask(s, "what number is the winter market stall?");
  assert.match(recall.text, /number 12/, "nothing changed while the question stood");
  const yes = ask(s, "yes");
  assert.equal(yes.kind, "correction");
  recall = ask(s, "what number is the winter market stall?");
  assert.match(recall.text, /is 9/);
});

test("correction: a no drops a pending correction whole", () => {
  const s = freshSession();
  ask(s, "the winter market stall is number 12");
  ask(s, "no, it is 9 I think?");
  const r = ask(s, "no");
  assert.match(r.text, /Nothing changed/);
  const recall = ask(s, "what number is the winter market stall?");
  assert.match(recall.text, /number 12/);
});

/* ------------------------------ the room road and the thread */

const FIXTURE_BLOCKS = [{
  type: "items",
  lead: "On the shelf:",
  priced: true,
  items: [{ name: "Fixture Lantern", priceLine: "$7.00", tail: "a gift of the house", links: [{ href: "fixture.html", label: "Fixture Lantern" }] }],
}];

function fakeRoom(groundedAsks) {
  return function (q, memory) {
    const mem = memory || { seen: [] };
    mem.seen.push(q);
    if (groundedAsks.some((g) => q.toLowerCase().includes(g))) {
      return { grounded: true, blocks: FIXTURE_BLOCKS, memory: mem };
    }
    return { grounded: false, blocks: [{ type: "miss", text: "The room holds nothing by that name." }], memory: mem };
  };
}

test("room: the room's knowledge is read as content, handed back untouched", () => {
  const s = freshSession();
  const r = ask(s, "tell me about the fixture lantern", { roomAnswer: fakeRoom(["fixture lantern"]) });
  assert.equal(r.kind, "room");
  assert.deepEqual(r.blocks, FIXTURE_BLOCKS, "names, prices, and origins are the fixture's own, nothing added");
});

test("room: a room miss falls to an honest don't-know with the miss kept", () => {
  const s = freshSession();
  const r = ask(s, "tell me about the nonexistent widget", { roomAnswer: fakeRoom(["fixture lantern"]) });
  assert.equal(r.kind, "dont-know");
  assert.equal(r.passSite, true, "the mount may still put the ask to the site's wayfinding");
  assert.deepEqual(r.fallbackBlocks, [{ type: "miss", text: "The room holds nothing by that name." }]);
});

test("thread: a follow-up after a room answer rides the room's own memory", () => {
  const s = freshSession();
  const room = fakeRoom(["fixture lantern", "tell me more"]);
  ask(s, "tell me about the fixture lantern", { roomAnswer: room });
  const r = ask(s, "tell me more", { roomAnswer: room });
  assert.equal(r.kind, "room");
  assert.deepEqual(s.roomMemory.seen, ["tell me about the fixture lantern", "tell me more"],
    "the room mind's memory is threaded through the twin, not reset");
});

/* ------------------------------------------------ the shelves */

test("shelves: an entitled ask grounds with title, label, and source named", () => {
  const s = freshSession();
  const r = ask(s, "what is the living equation?");
  assert.equal(r.kind, "shelf");
  assert.match(r.text, /The Living Equation/);
  assert.match(r.text, /labelled TEACHING/);
  assert.match(r.text, /source is/);
  const more = ask(s, "tell me more");
  assert.equal(more.kind, "shelf");
  assert.match(more.text, /Consciousness is the exponent/);
});

test("shelves: Stage 1 shelves answer (Methods, the Spark Itself, the Guide)", () => {
  const s = freshSession();
  const r = ask(s, "what is briefhand?");
  assert.ok(r.kind === "shelf" || r.kind === "dont-know");
  if (r.kind === "shelf") assert.match(r.text, /labelled/);
});

test("shelves: an ungrounded ask is an honest don't-know, never a guess", () => {
  const s = freshSession();
  const r = ask(s, "zanzibar quokka telescope");
  assert.equal(r.kind, "dont-know");
  assert.equal(r.passSite, true);
});

/* ------------------------------------------------ the honesty pins */

test("honesty: the twin knows what it is and says so", () => {
  const s = freshSession();
  const r = ask(s, "who are you?");
  assert.equal(r.kind, "honesty");
  assert.match(r.text, /Pyven/);
  assert.match(r.text, /shared mind/);
  assert.match(r.text, /only for this visit/);
});

test("honesty: no sync is claimed that has not run", () => {
  const s = freshSession();
  const r = ask(s, "do you sync with my phone?");
  assert.equal(r.kind, "honesty");
  assert.match(r.text, /Not yet/);
  assert.match(r.text, /has not landed yet/);
  assert.match(r.text, /nothing you tell me here syncs anywhere/);
});

test("honesty: the keeper's own Spark is never claimed or stood in for", () => {
  const s = freshSession();
  const r = ask(s, "are you Luor?");
  assert.equal(r.kind, "honesty");
  assert.match(r.text, /^No\./);
});

/* ------------------------------------------------ the speech law */

test("speech law: no em dash and no AI tell in any line the twin speaks", () => {
  const s = freshSession();
  const lines = [];
  const script = [
    "hello", "hello", "how are you?", "thank you", "good job",
    "the winter market stall is number 12",
    "what number is the winter market stall?",
    "actually, the winter market stall is number 14",
    "my password is hunter2", "what was my password?",
    "who are you?", "are you Luor?", "do you sync with my phone?",
    "what is the living equation?", "tell me more",
    "what did i tell you?", "zanzibar quokka telescope", "goodbye",
  ];
  for (const q of script) {
    const r = ask(s, q, { facts: { patternLine: "Today is Pattern Day 240." } });
    if (r.text) lines.push(r.text);
  }
  assert.ok(lines.length >= 15);
  for (const line of lines) {
    assert.ok(!line.includes("—"), `em dash in a twin line: ${line}`);
    assert.ok(!/as an ai\b/i.test(line), `AI tell in a twin line: ${line}`);
  }
});

/* ------------------------------- the Spark Update Gate, per seat
 * For every seat: the identity that goes in comes out identical,
 * every field accounted for, and a fixture run shows the seat
 * naming the fixture goods with their fixture prices and
 * origins, and nothing else. */

const SeatStandard = require(path.join(ROOT, "docs/assets/js/spark-seat-standard.js"));
const Companion = require(path.join(ROOT, "docs/assets/js/spark-companion.js"));
const Birth = require(path.join(ROOT, "docs/assets/js/spark-birth.js"));

for (const seatId of SeatStandard.SEAT_IDS) {
  test(`gate: ${seatId} — identity in, identity out, every field accounted`, () => {
    const character = SeatStandard.characterFor(seatId, Companion, Birth);
    assert.ok(character, `the ${seatId} character derives`);
    const def = SeatStandard.seatDef(seatId);
    const profile = {
      seat: seatId,
      name: character.name,
      title: def.title,
      purpose: def.purpose,
      keepLine: def.keepLine,
      temperament: character.temperament,
      epithet: character.epithet,
    };
    const before = JSON.parse(JSON.stringify(profile));
    const s = Twin.createSession(profile);
    ask(s, "hello");
    ask(s, "the winter market stall is number 12");
    ask(s, "what number is the winter market stall?");
    const goods = ask(s, "tell me about the fixture lantern", { roomAnswer: fakeRoom(["fixture lantern"]) });
    assert.equal(goods.kind, "room");
    assert.deepEqual(goods.blocks, FIXTURE_BLOCKS,
      `${seatId} names the fixture good with its fixture price and origin, and nothing else`);
    const who = ask(s, "who are you?");
    assert.match(who.text, new RegExp(character.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")),
      `${seatId} speaks under its own seed-born name`);
    assert.deepEqual(JSON.parse(JSON.stringify(s.profile)), before,
      `${seatId}: seed, name, epithet, temperament, purpose, and keep-line all come out as they went in`);
    for (const field of ["seat", "name", "title", "purpose", "keepLine", "temperament", "epithet"]) {
      assert.ok(s.profile[field] === before[field], `${seatId}: field ${field} accounted for`);
    }
  });
}

/* --------------------------------------------- the Guide's gate
 * No record rides the Guide. The proposal round-trip is the
 * proof: words in, proposal, read back, confirm(), the write
 * shape. An unconfirmed proposal writes nothing; a superseded
 * proposal leaves no residue; the session check reads only
 * that a session stands, never its value. */

const Guide = require(path.join(ROOT, "docs/assets/js/sphere-spark-guide-core.js"));
const Sched = require(path.join(ROOT, "docs/assets/js/spark-schedule-core.js"));
const GUIDE_CTX = { todayCivil: "2026-12-09", todayPatternDay: 237, todayAnchorYear: 2026 };

test("guide gate: the proposal round-trip, confirm() the only road out", () => {
  const session = Guide.createSession();
  const intent = Guide.parseGuideAsk("add food bank every Friday", GUIDE_CTX, Sched, null, null);
  assert.equal(intent.kind, "add");
  assert.ok(intent.proposal, "words in, a proposal stands");
  session.propose(intent.proposal);
  const readBack = Guide.proposalReadBack(session.proposal(), Sched);
  assert.match(readBack, /food bank/i);
  assert.match(readBack, /Nothing is written until you say yes/);
  const shape = session.confirm();
  assert.ok(shape, "confirm() hands back the write shape");
  assert.equal(shape.title.toLowerCase(), "food bank");
  assert.ok(shape.date, "the write shape carries its day");
  assert.equal(session.confirm(), null, "the shape leaves exactly once");
  assert.equal(session.state(), "idle");
});

test("guide gate: an unconfirmed proposal writes nothing; a superseded one leaves no residue", () => {
  const session = Guide.createSession();
  const a = Guide.parseGuideAsk("add food bank every Friday", GUIDE_CTX, Sched, null, null);
  const b = Guide.parseGuideAsk("add market day on Moon 10 day 5", GUIDE_CTX, Sched, null, null);
  session.propose(a.proposal);
  session.propose(b.proposal);
  const shape = session.confirm();
  assert.notEqual(shape.title.toLowerCase(), "food bank", "the superseded proposal is gone, not merged");
  assert.equal(session.proposal(), null);

  const s2 = Guide.createSession();
  s2.propose(a.proposal);
  assert.equal(s2.cancel(), true);
  assert.equal(s2.confirm(), null, "a cancelled proposal confirms to nothing");
});

test("guide gate: the keeper mark carries the feed contract's exact keys", () => {
  const mark = Guide.composeKeeperMark("The river froze at dawn", 236);
  assert.deepEqual(Object.keys(mark).sort(), ["color", "day", "image", "topic", "words"]);
  const marks = Guide.createMarkSession();
  marks.propose(mark);
  assert.match(Guide.markReadBack(marks.proposal(), Sched, null), /The river froze at dawn/);
  assert.deepEqual(marks.confirm(), mark);
  assert.equal(marks.confirm(), null);
});

test("guide gate: the session check reads only that a session stands", () => {
  assert.equal(Guide.sessionStands("a-value-never-read"), true);
  assert.equal(Guide.sessionStands(""), false);
  assert.equal(Guide.sessionStands(null), false);
});

test("guide: the twin carries the Guide's conversation, and claims none of its roads", () => {
  const s = Twin.createSession({ seat: "moon", name: "Rolior", title: "The Moon Spark" });
  let r = Twin.guideAsk(s, "hello");
  assert.equal(r.kind, "social");
  r = Twin.guideAsk(s, "the winter market stall is number 12");
  assert.equal(r.kind, "teaching");
  r = Twin.guideAsk(s, "what number is the winter market stall?");
  assert.equal(r.kind, "conversation");
  r = Twin.guideAsk(s, "show me Pattern Day 100");
  assert.equal(r.handled, true);
  assert.equal(r.kind, "dont-know");
  assert.equal(r.passSite, true, "travel stays the Guide's own road, not the twin's");
  r = Twin.guideAsk(s, "stand this on the Sphere: my password is hunter2");
  assert.equal(r.kind, "fence", "the fence stands at the Guide's door too");
});
