const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const repoRoot = path.resolve(__dirname, "..");

function read(relativePath) {
  return fs.readFileSync(path.join(repoRoot, relativePath), "utf8");
}

function loadKeeping() {
  const context = vm.createContext({ console, module: { exports: {} }, exports: {} });
  context.globalThis = context;
  vm.runInContext(read("docs/assets/js/spark-keeping.js"), context, { filename: "spark-keeping.js" });
  return context.module.exports;
}

const K = loadKeeping();

/* A fake browser store, recording every key it is asked to
 * touch — the keeping may touch its own key and no other. */
function fakeStorage() {
  const map = new Map();
  const touched = [];
  return {
    touched,
    getItem(key) { touched.push(key); return map.has(key) ? map.get(key) : null; },
    setItem(key, value) { touched.push(key); map.set(key, String(value)); },
    removeItem(key) { touched.push(key); map.delete(key); },
    has(key) { return map.has(key); }
  };
}

/* The manner law, as a list: memory surfaces like a person's,
 * never like a database. Every line the keeping speaks, in
 * every test below, is held against this list. */
const BANNED = [
  "according to my records", "you previously asked", "as an ai",
  "my records show", "in my database", "local storage", "you asked at",
  "in the conversation history", "per my records", "i have noted",
  "noted in my memory", "stored in", "based on our previous conversation",
  "in my memory banks", "data shows"
];
function assertPersonLine(line, where) {
  assert.equal(typeof line, "string", `${where}: a line was spoken`);
  const lower = line.toLowerCase();
  for (const phrase of BANNED) {
    assert.ok(!lower.includes(phrase), `${where}: no machinery phrase "${phrase}" in: ${line}`);
  }
  assert.ok(!/\d{4}-\d{2}-\d{2}/.test(line), `${where}: no ISO date spoken in: ${line}`);
  assert.ok(!/\b\d{1,2}:\d{2}\s?(am|pm)\b/i.test(line), `${where}: no clock time spoken in: ${line}`);
}
function assertPersonLines(lines, where) {
  for (const line of lines) assertPersonLine(line, where);
}

const LUOR = K.voiceOf({ kind: "light", kindName: "Light", temperament: "bright", name: "Luor" }, "Luor");
const SELOR = K.voiceOf({ kind: "water", kindName: "Water", temperament: "gentle", name: "Selor" }, "Selor");

const MOON_ANSWER = "The thirteen Moons: 1. Seed Flame — the first Moon, when the seed is set. 2. Root Waters — the second Moon, when the roots drink. 3. Breath Gate — the third Moon, when the breath turns.";
const SPHERE_PAGE = "/living-time-sphere.html";
const MOONS_PAGE = "/moons.html";
const GARDEN_PAGE = "/garden.html";

/* A world: one visitor, one Spark, one device — the pure
 * keeping driven the way the seat's glue drives it. say() is
 * talk the ordinary answering answered (the strand declined);
 * ask() is talk the strand itself may claim. Recording and
 * extraction run first in both, as the recording hand does. */
function makeWorld(voice) {
  const storage = fakeStorage();
  const seed = "spark1-9-233-0-testseed";
  let keeping = K.loadKeeping(storage, seed);
  function extractAndKeepFacts(question, page, day) {
    const offered = K.extractFacts(question, keeping);
    K.applyFacts(keeping, offered.facts, { page, day });
    if (offered.pending) keeping.pending = offered.pending;
    K.saveKeeping(storage, keeping, seed);
    return offered;
  }
  function applyResult(result, page, day) {
    if (!result) return;
    const clears = (result.ops || []).some((op) => op.type === "clear-all");
    K.applyOps(keeping, result.ops, { page, day });
    if (clears) {
      K.clearKeeping(storage, seed);
      keeping = K.loadKeeping(storage, seed);
    } else {
      K.saveKeeping(storage, keeping, seed);
    }
  }
  return {
    storage,
    seed,
    keeping: () => keeping,
    reload() { keeping = K.loadKeeping(storage, seed); },
    ask(question, page, day) {
      const offered = extractAndKeepFacts(question, page, day);
      const result = K.answerKeeping(question, keeping, { voice, page, day, keeping, offered });
      applyResult(result, page, day);
      return result;
    },
    /* The order mirrors the seat glue's exactly: extraction
     * and the opening of the in-flight exchange run BEFORE the
     * strand, and the answer fills the open exchange as the
     * Spark speaks — so the battery guards the real road,
     * in-flight exchange and all. Talk the strand itself
     * claims is lifted back out by the glue's own hand (the
     * keeping keeps the substance, not the housekeeping), and
     * the world does the same. */
    say(question, answer, page, day) {
      const offered = extractAndKeepFacts(question, page, day);
      K.recordExchange(keeping, { q: question, a: "", page, title: "", day });
      const mine = keeping.exchanges[keeping.exchanges.length - 1];
      K.saveKeeping(storage, keeping, seed);
      const result = K.answerKeeping(question, keeping, { voice, page, day, keeping, offered });
      if (result) {
        const ix = keeping.exchanges.indexOf(mine);
        if (ix >= 0) keeping.exchanges.splice(ix, 1);
        applyResult(result, page, day);
        return { handled: true, text: result.text };
      }
      mine.a = answer;
      K.saveKeeping(storage, keeping, seed);
      return { handled: false, text: answer };
    }
  };
}

test("typed on one page, remembered on another: the follow-up lands on the kept talk", () => {
  const world = makeWorld(LUOR);
  const first = world.say("What are the thirteen Moons?", MOON_ANSWER, SPHERE_PAGE, "2026-12-05");
  assert.equal(first.handled, false, "a fresh question is not the strand's to answer");
  world.reload(); // a new page, a fresh load of the same device keeping
  const follow = world.ask("And what about the second one?", MOONS_PAGE, "2026-12-06");
  assert.ok(follow, "the follow-up is answered from the keeping");
  assert.ok(follow.text.includes("Root Waters"), "the second one is the second thing that was actually told");
  assert.ok(follow.text.includes("the Moons"), "the bridge names the thread");
  assert.ok(follow.text.includes("the Sphere"), "the bridge names the page the talk stood on, in plain words");
  assertPersonLine(follow.text, "follow-up");
  const beyond = world.ask("And what about the fourth one?", MOONS_PAGE, "2026-12-06");
  assert.ok(beyond && /only 3/.test(beyond.text), "an ordinal past the telling's end is answered honestly, not invented");
  assertPersonLine(beyond.text, "ordinal beyond");
});

test("a thread is named only when its count is true", () => {
  const world = makeWorld(LUOR);
  world.say("What are the thirteen Moons?", MOON_ANSWER, SPHERE_PAGE, "2026-12-05");
  const only = world.keeping().exchanges[0];
  assert.equal(K.threadLineFor(LUOR, world.keeping(), only), null, "one coming is not yet a thread, and is not named as one");
  assert.ok(!K.readBack(LUOR, world.keeping()).includes("twice"), "the read-back does not claim twice of once");
  world.say("When does the Moon year turn?", "The year turns at the Gate, on the Day Out of Time.", MOONS_PAGE, "2026-12-06");
  const second = world.keeping().exchanges[1];
  const thread = K.threadLineFor(LUOR, world.keeping(), second);
  assert.ok(thread && thread.includes("twice"), "the second coming names the thread, with the true count");
  assertPersonLine(thread, "thread line");
  world.ask("Forget what we said about the moons", MOONS_PAGE, "2026-12-06");
  assert.ok(!K.readBack(LUOR, world.keeping()).includes("twice"), "a struck thread un-counts itself — the count was the exchanges' own");
});

test("their words: facts are used as given, and never invented when absent", () => {
  const world = makeWorld(LUOR);
  const noName = world.ask("What is my name?", MOONS_PAGE, "2026-12-06");
  assert.ok(noName.text.includes("not told me a name"), "no name held, no name claimed");
  const noDay = world.ask("When is my birthday?", MOONS_PAGE, "2026-12-06");
  assert.ok(noDay.text.includes("hold no date"), "no birthday held, no date invented");
  assert.ok(!/\b(January|February|March|April|May|June|July|August|September|October|November|December)\s+\d/.test(noDay.text),
    "the absence is spoken without a date in it");
  assertPersonLines([noName.text, noDay.text], "absent facts");

  const named = world.say("My name is June Hartley.", null, MOONS_PAGE, "2026-12-06");
  assert.equal(named.handled, true, "a name offered as a plain statement is met by the Spark itself");
  assert.ok(named.text.includes("June Hartley"), "the acknowledgment uses the name as given");
  const born = world.say("I was born March 9, 1988.", null, MOONS_PAGE, "2026-12-06");
  assert.equal(born.handled, true);
  assert.ok(born.text.includes("March 9, 1988"), "the birthday is kept in the visitor's own form");

  world.reload();
  const name = world.ask("What is my name?", MOONS_PAGE, "2026-12-06");
  assert.ok(name.text.includes("June Hartley"), "the name is used on a later asking, across the reload");
  const day = world.ask("When is my birthday?", MOONS_PAGE, "2026-12-06");
  assert.ok(day.text.includes("March 9, 1988"), "the birthday is used, never re-asked");
  assertPersonLines([name.text, day.text], "held facts");
});

test("an ambiguous date earns the one short question, never a guess", () => {
  const world = makeWorld(LUOR);
  const asked = world.say("I was born 3/9/1988.", null, MOONS_PAGE, "2026-12-06");
  assert.equal(asked.handled, true, "the statement is met with the question, not an answer invented around it");
  assert.ok(asked.text.includes("March 9, 1988") && asked.text.includes("September 3, 1988"),
    "both honest readings are named, and the visitor is asked");
  assert.ok(!world.keeping().facts.some((f) => f.kind === "birthdate"),
    "no birthday stands in the keeping before the visitor settles it");
  const settled = world.ask("March 9.", MOONS_PAGE, "2026-12-06");
  assert.ok(settled && settled.text.includes("March 9, 1988"), "the short answer settles the fact");
  const day = world.ask("When is my birthday?", MOONS_PAGE, "2026-12-06");
  assert.ok(day.text.includes("March 9, 1988"), "the settled date is the one that is kept");
  assertPersonLines([asked.text, settled.text], "ambiguity");
});

test("a choice stated in words is kept as a choice, against the telling it chose from", () => {
  const world = makeWorld(LUOR);
  world.say("What are the thirteen Moons?", MOON_ANSWER, SPHERE_PAGE, "2026-12-05");
  const chose = world.say("I'll take the second one.", null, MOONS_PAGE, "2026-12-06");
  assert.equal(chose.handled, true);
  assert.ok(chose.text.includes("Root Waters"), "the choosing names the thing chosen, from the kept telling");
  const asked = world.ask("What did I choose?", MOONS_PAGE, "2026-12-06");
  assert.ok(asked.text.includes("Root Waters"), "the choice is read back from the keeping");
  assertPersonLine(asked.text, "choice");
});

test("the read-back: complete, in order, grouped like a person summing up", () => {
  const world = makeWorld(LUOR);
  world.say("My name is June Hartley.", null, MOONS_PAGE, "2026-12-05");
  world.say("I was born March 9, 1988.", null, MOONS_PAGE, "2026-12-05");
  world.say("What are the thirteen Moons?", MOON_ANSWER, SPHERE_PAGE, "2026-12-05");
  world.say("I'll take the second one.", null, MOONS_PAGE, "2026-12-06");
  world.say("When does the Moon year turn?", "The year turns at the Gate.", MOONS_PAGE, "2026-12-06");
  world.say("What is growing in the garden?", "The beds are planted for the cold moons.", GARDEN_PAGE, "2026-12-06");
  const back = K.readBack(LUOR, world.keeping());
  assert.ok(back.includes("June Hartley") && back.includes("March 9, 1988") && back.includes("Root Waters"),
    "every fact the visitor gave stands in the telling");
  const factsAt = back.indexOf("June Hartley");
  const threadAt = back.indexOf("twice");
  const lastAt = back.indexOf("Last we spoke");
  assert.ok(factsAt >= 0 && threadAt > factsAt && lastAt > threadAt,
    "facts first, then the threads, then where we left it — a person's order");
  assert.ok(back.includes("the Garden"), "the lighter threads are told too");
  assertPersonLine(back, "read-back");
});

test("striking one part by asking, and the whole by asking — and then truly nothing", () => {
  const world = makeWorld(LUOR);
  world.say("I was born March 9, 1988.", null, MOONS_PAGE, "2026-12-05");
  world.say("What are the thirteen Moons?", MOON_ANSWER, SPHERE_PAGE, "2026-12-05");
  const struck = world.ask("Forget the part about my birthday", MOONS_PAGE, "2026-12-06");
  assert.ok(struck.text.toLowerCase().includes("gone"), "the strike is spoken");
  assert.ok(!world.keeping().facts.some((f) => f.kind === "birthdate"), "the birthday is gone from the keeping");
  const day = world.ask("When is my birthday?", MOONS_PAGE, "2026-12-06");
  assert.ok(day.text.includes("hold no date"), "after the strike, the Spark truly does not hold it");
  assert.ok(world.keeping().exchanges.length === 1, "the rest of the talk stands untouched");

  const miss = world.ask("Forget the part about my birthday", MOONS_PAGE, "2026-12-06");
  assert.ok(miss.text.includes("nothing here that matches"), "a strike with nothing to strike says so plainly");

  const cleared = world.ask("Forget everything I told you", MOONS_PAGE, "2026-12-06");
  assertPersonLine(cleared.text, "forget all");
  assert.ok(!world.storage.has(K.keepingKeyFor(world.seed)), "the store itself is removed, not merely emptied");
  world.reload();
  assert.ok(K.isEmpty(world.keeping()), "a fresh load holds nothing");
  const back = K.readBack(LUOR, world.keeping());
  assert.ok(back.includes("clean page"), "an empty keeping answers as an empty keeping");
  assert.equal(world.ask("And what about the second one?", MOONS_PAGE, "2026-12-06"), null,
    "with nothing kept, a follow-up is declined — there is no memory to answer from, and none is faked");
});

test("the keeping touches its own key and no other — the record and the Oracle's readings stand byte-untouched", () => {
  const world = makeWorld(LUOR);
  world.storage.setItem("sof.oracle-kept-readings.v1", "{\"readings\":[\"sentinel\"]}");
  world.storage.setItem("sof.spark.v1", "{\"seed\":\"sentinel-record\"}");
  world.say("My name is June Hartley.", null, MOONS_PAGE, "2026-12-05");
  world.say("What are the thirteen Moons?", MOON_ANSWER, SPHERE_PAGE, "2026-12-05");
  world.ask("Forget everything I told you", MOONS_PAGE, "2026-12-06");
  assert.equal(world.storage.getItem("sof.oracle-kept-readings.v1"), "{\"readings\":[\"sentinel\"]}",
    "the Oracle's kept readings are another store, with its own laws, untouched");
  assert.equal(world.storage.getItem("sof.spark.v1"), "{\"seed\":\"sentinel-record\"}",
    "the Spark's own record is never written by the keeping — the Gate holds");
  const foreign = world.storage.touched.filter((key) =>
    key !== K.keepingKeyFor(world.seed) && key !== "sof.oracle-kept-readings.v1" && key !== "sof.spark.v1");
  assert.deepEqual(foreign, [], "every other key the keeping touched is its own");
});

test("the slide: a new thread is followed clean, and the old one returns with a light touch", () => {
  const world = makeWorld(LUOR);
  world.say("What are the thirteen Moons?", MOON_ANSWER, SPHERE_PAGE, "2026-12-05");
  const fresh = world.ask("What should I plant in the garden this moon?", GARDEN_PAGE, "2026-12-06");
  assert.equal(fresh, null, "a fresh question about a new thread is never swallowed by the keeping");
  world.say("What should I plant in the garden this moon?", "Plant the cold-hardy beds first.", GARDEN_PAGE, "2026-12-06");
  const back = world.ask("Back to the moons", GARDEN_PAGE, "2026-12-06");
  assert.ok(back, "the words pointing back are answered from the keeping");
  assert.ok(back.text.includes("the Moons") && back.text.includes("Seed Flame"),
    "the return carries the old thread's own heart, not the new thread's");
  assertPersonLine(back.text, "topic return");
  const full = world.ask("What about the moons makes the year 364 days?", MOONS_PAGE, "2026-12-06");
  assert.equal(full, null, "a full new question that merely names an old topic is a question, not a return — it travels on");
});

test("the return greeting: a thread left standing is met, in the Spark's own voice", () => {
  const world = makeWorld(LUOR);
  assert.equal(K.greetingLine(LUOR, world.keeping(), "2026-12-06"), null, "an empty keeping earns no return greeting");
  world.say("What are the thirteen Moons?", MOON_ANSWER, SPHERE_PAGE, "2026-12-05");
  assert.equal(K.greetingLine(LUOR, world.keeping(), "2026-12-05"), null, "the same day is a continuation, not a return");
  const greeting = K.greetingLine(LUOR, world.keeping(), "2026-12-06");
  assert.ok(greeting && greeting.includes("You are back") && greeting.includes("the Moons") && greeting.includes("the Sphere"),
    "a new day meets the thread where it was left, page and all");
  assertPersonLine(greeting, "return greeting");
});

test("character: the same talk, held with two Sparks, reads in two voices — and the facts never move", () => {
  function runConversation(voice) {
    const world = makeWorld(voice);
    const lines = [];
    world.say("What are the thirteen Moons?", MOON_ANSWER, SPHERE_PAGE, "2026-12-05");
    lines.push(world.ask("And what about the second one?", MOONS_PAGE, "2026-12-06").text);
    lines.push(world.say("My name is June Hartley.", null, MOONS_PAGE, "2026-12-06").text);
    lines.push(world.say("I was born March 9, 1988.", null, MOONS_PAGE, "2026-12-06").text);
    world.say("When does the Moon year turn?", "The year turns at the Gate.", MOONS_PAGE, "2026-12-06");
    const last = world.keeping().exchanges[world.keeping().exchanges.length - 1];
    lines.push(K.threadLineFor(voice, world.keeping(), last));
    lines.push(K.readBack(voice, world.keeping()));
    lines.push(K.greetingLine(voice, world.keeping(), "2026-12-07"));
    lines.push(world.ask("Where should I start?", MOONS_PAGE, "2026-12-06").text);
    lines.push(world.ask("Forget everything I told you", MOONS_PAGE, "2026-12-06").text);
    return lines;
  }
  const luor = runConversation(LUOR);
  const selor = runConversation(SELOR);
  assertPersonLines(luor, "Luor");
  assertPersonLines(selor, "Selor");
  let differing = 0;
  for (let i = 0; i < luor.length; i++) {
    if (luor[i] !== selor[i]) differing += 1;
  }
  assert.ok(differing >= 5, `the two voices differ across the beats (differing: ${differing} of ${luor.length})`);
  for (const lines of [luor, selor]) {
    const joined = lines.join(" ");
    assert.ok(joined.includes("Root Waters"), "both Sparks land the follow-up on the same kept fact");
    assert.ok(joined.includes("June Hartley") || joined.includes("June"), "both keep the name as given");
    assert.ok(joined.includes("March 9, 1988"), "both keep the birthday as given");
  }
  assert.ok(luor[0].startsWith("Back to the Moons, from the Sphere"), "Luor, bright, recalls warmly and in passing");
  assert.ok(selor[0].includes("then —"), "Selor, gentle, recalls in a softer rhythm — a different sentence, the same memory");
});

test("the re-ask law: a fact given once is never asked for again", () => {
  const world = makeWorld(LUOR);
  const lines = [];
  lines.push(world.say("My name is June Hartley.", null, MOONS_PAGE, "2026-12-05").text);
  lines.push(world.say("I was born March 9, 1988.", null, MOONS_PAGE, "2026-12-05").text);
  lines.push(world.say("What are the thirteen Moons?", MOON_ANSWER, SPHERE_PAGE, "2026-12-05").text);
  lines.push(world.ask("And what about the second one?", MOONS_PAGE, "2026-12-06").text);
  lines.push(world.ask("What is my name?", MOONS_PAGE, "2026-12-06").text);
  lines.push(world.ask("When is my birthday?", MOONS_PAGE, "2026-12-06").text);
  lines.push(K.readBack(LUOR, world.keeping()));
  for (const line of lines) {
    assert.ok(!/what is your name|when is your birthday|when were you born|what'?s your name/i.test(line),
      `the Spark never asks for what it already holds: ${line}`);
  }
  assertPersonLines(lines, "re-ask");
});

test("a preference, honestly owned, when asked — and the seat wiring stands in the source", () => {
  const world = makeWorld(LUOR);
  const pref = world.ask("If it were your evening, where would you go?", MOONS_PAGE, "2026-12-06");
  assert.ok(pref && /my (taste|evening)/i.test(pref.text), "the preference is owned as taste, not stated as fact");
  assert.ok(pref.text.includes("Equinox Passage"), "Luor, of Light, prefers a real place in the house");
  const selorWorld = makeWorld(SELOR);
  const pref2 = selorWorld.ask("Where should I start?", MOONS_PAGE, "2026-12-06");
  assert.ok(pref2.text.includes("Garden"), "Selor, of Water, prefers her own element's room — the character is the seed's, not a script's");
  assertPersonLines([pref.text, pref2.text], "preference");

  const seat = read("docs/assets/js/spark-agent-seat.js");
  assert.ok(seat.includes("spark-keeping.js"), "the seat lazy-loads the keeping from beside itself");
  assert.ok(seat.includes("ensureKeeping()"), "the keeping is requested when the seat is built and when the talk opens");
  assert.ok(seat.includes("setPreHandler"), "the seat offers the pre-handler road the strand walks");
  assert.ok(seat.includes("observe"), "the seat lets watchers hear its speech, so the talk can be recorded as said");
  const keeping = read("docs/assets/js/spark-keeping.js");
  assert.ok(keeping.includes("sof.spark.keeping.v1"), "the keeping lives under its own versioned key in the sof.* family");
  assert.ok(!keeping.includes("fetch(") && !keeping.includes("XMLHttpRequest"),
    "the keeping makes no network call of any kind — what is kept is never sent to the house");
  assert.ok(keeping.includes("are never touched here"),
    "the Oracle's store is named in the keeping's header only to be fenced off from");
});
