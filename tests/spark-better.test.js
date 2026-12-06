const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const repoRoot = path.resolve(__dirname, "..");
const read = (rel) => fs.readFileSync(path.join(repoRoot, rel), "utf8");
global.window = {};
require(path.join(repoRoot, "docs/assets/js/spark-knowledge.js"));
const Knowledge = global.window.SparkKnowledge;
const Wayfinding = require(path.join(repoRoot, "docs/assets/js/spark-wayfinding.js"));

const HERE = { here: "index.html", today: { moon: 9, moonName: "Return Path" } };
const ask = (q, ctx) => Wayfinding.answer(q, Knowledge, ctx || HERE);

/* The Spark, better still (Aaron, Nov 30, 2026, 11:52 PST):
 * "do anything possible you can think about to make the
 * spark better… Also the typing needs to work better. It
 * should always appear in the screen." The typing proof is
 * in the browser (the deliverable carries it); this file
 * pins the better set's truthfulness at the core, and the
 * wiring at the source. */

/* ---- 1. visit memory: follow-ups chain within a visit ---- */

test("follow-up: 'and the game?' after the app inherits the what", () => {
  const first = ask("what is the app");
  assert.ok(first && first.topic && first.topic.id === "app");
  const second = ask("and the game?", {
    ...HERE,
    last: { subject: { type: "topic", id: "app" }, intent: "what" }
  });
  assert.ok(second, "the follow-up is answered");
  assert.equal(second.kind, "topic");
  assert.equal(second.topic.id, "game");
  assert.match(second.text, /not out yet/i, "with its availability honesty intact");
});

test("follow-up: 'and the circle?' after a led journey is led too", () => {
  const second = ask("and the circle?", {
    ...HERE,
    last: { subject: { type: "place", path: "shop.html" }, intent: "go" }
  });
  assert.ok(second);
  assert.equal(second.kind, "journey");
  assert.equal(second.href, "your-circle.html");
  assert.equal(second.lead, true);
});

test("follow-up: 'where is it?' speaks of the visit's last place", () => {
  const a = ask("where is it?", {
    ...HERE,
    last: { subject: { type: "place", path: "shop.html" }, intent: "what" }
  });
  assert.ok(a);
  assert.equal(a.href, "shop.html");
});

test("follow-up: 'take me there' leads to the visit's last place", () => {
  const a = ask("take me there", {
    here: "index.html",
    last: { subject: { type: "place", path: "garden.html" }, intent: "what" }
  });
  assert.ok(a);
  assert.equal(a.kind, "journey");
  assert.equal(a.href, "garden.html");
});

test("follow-up: 'what about X' keeps its own what-framing after a journey", () => {
  const a = ask("what about the game", {
    ...HERE,
    last: { subject: { type: "place", path: "shop.html" }, intent: "go" }
  });
  assert.ok(a);
  assert.equal(a.kind, "topic", "a what-framing is never turned into a journey");
});

test("follow-up: with no visit subject, the words stand on their own", () => {
  const framed = ask("and the game?");
  const bare = ask("the game?");
  assert.deepEqual(framed, bare,
    "with nothing remembered, 'and the game?' is answered exactly as 'the game?' — the framing invents no subject");
  const it = ask("where is it?");
  assert.ok(!it || it.kind === "unknown-place",
    "no subject is ever invented — at most the honest not-known, with the nearest doors");
  assert.ok(!it || !it.place, "and never a place named as if it were the 'it'");
});

/* ---- 3. true next questions: every offer is answerable ---- */

test("next questions: every offered question, for every place and topic, is one the core answers", () => {
  const subjects = [
    ...Knowledge.places.map((p) => ({ type: "place", path: p.path })),
    ...Knowledge.topics.map((t) => ({ type: "topic", id: t.id }))
  ];
  let offered = 0;
  for (const subject of subjects) {
    const next = Wayfinding.nextQuestions(Knowledge, subject);
    assert.ok(next.length <= 3, "at most three onward questions");
    for (const n of next) {
      offered += 1;
      const a = Wayfinding.answer(n.question, Knowledge, HERE);
      assert.ok(a, `offered but unanswerable: "${n.question}" (after ${JSON.stringify(subject)})`);
      assert.notEqual(a.kind, "unknown-place", `offered but unknown: "${n.question}"`);
    }
  }
  assert.ok(offered > 40, `the offers are real across the knowledge (saw ${offered})`);
});

test("next questions after the Stall offer its topic and a neighbour", () => {
  const next = Wayfinding.nextQuestions(Knowledge, { type: "place", path: "shop.html" });
  assert.ok(next.some((n) => /buying/i.test(n.question)), "the Stall's own topic stands among them");
});

/* ---- 5. page-aware first offers: true on every page ---- */

test("first offers: for every place in the knowledge, each offer is answerable from that page", () => {
  let offered = 0;
  for (const place of Knowledge.places) {
    const offers = Wayfinding.firstOffers(Knowledge, place.path);
    assert.ok(offers.length <= 3);
    for (const o of offers) {
      offered += 1;
      const a = Wayfinding.answer(o.question, Knowledge, { here: place.path, today: HERE.today });
      assert.ok(a, `offered on ${place.path} but unanswerable: "${o.question}"`);
      assert.notEqual(a.kind, "unknown-place", `offered on ${place.path} but unknown: "${o.question}"`);
    }
  }
  assert.ok(offered > 60, `first offers stand across the site (saw ${offered})`);
});

test("first offers on the Stall lead with how buying works", () => {
  const offers = Wayfinding.firstOffers(Knowledge, "shop.html");
  assert.ok(offers.length >= 2);
  assert.match(offers[0].question, /buying/i);
});

/* ---- 4. the whole place: the journey's stops are real ---- */

test("the whole-place journey walks only to real places, in its order", () => {
  const stops = Wayfinding.tourStops(Knowledge);
  assert.deepEqual(stops.map((s) => s.path), [
    "living-time-sphere.html", "companions.html", "shop.html", "your-circle.html"
  ]);
  for (const s of stops) {
    assert.ok(s.name && s.line.includes(s.name), "each stop speaks its one true line");
    assert.ok(Knowledge.places.some((p) => p.path === s.path), "and stands in the knowledge");
  }
});

/* ---- the wiring, at the source ---- */

const intro = read("docs/assets/js/spark-intro.js");

test("typing: the Ask tracks the visual viewport and pins itself inside it", () => {
  assert.match(intro, /window\.visualViewport/, "the visual viewport is the measure");
  assert.match(intro, /function pinToView\(\)/, "the pin stands in the Ask");
  assert.match(intro, /sof\.spark\.kbstand/, "the pre-keyboard stand is remembered for the settle back");
  const end = intro.indexOf("function end()", intro.indexOf("async function runAsk"));
  const pinAdd = intro.indexOf('vv.addEventListener("resize", onVvChange)');
  assert.ok(pinAdd > -1 && pinAdd < end, "the viewport listeners are armed inside the Ask and fall with it");
});

test("typing: the browser's focus-scroll never ends the Ask mid-typing", () => {
  const askStart = intro.indexOf("async function runAsk");
  const scrollAt = intro.indexOf("function onScroll()", askStart);
  const scrollFn = intro.slice(scrollAt, scrollAt + 260);
  assert.match(scrollFn, /document\.activeElement === input/, "while the keeper types, scroll is not a wandering-off");
});

test("speed: the Spark stands and greets before its cores finish loading", () => {
  const runAsk = intro.slice(intro.indexOf("async function runAsk"), intro.indexOf("/* ============ THE LAUNCHER DOCK"));
  const roamAt = runAsk.indexOf("createRoamer(");
  const answersAt = runAsk.indexOf("await ensureAnswers()");
  assert.ok(roamAt > -1 && (answersAt === -1 || roamAt < answersAt),
    "the roamer is created before any awaited core load — the greeting never waits on the network");
  assert.match(runAsk, /ensureVoice\(\);/, "the voice loads behind the greeting, and speak() rests until it lands");
});

test("visit memory, the road back, and the journey live in the session only", () => {
  for (const key of ["sof.spark.visit.v1", "sof.spark.roadback.v1", "sof.spark.tour.v1"]) {
    assert.ok(intro.includes(`"${key}"`), `${key} stands in the Ask`);
  }
  const askBody = intro.slice(intro.indexOf("async function askInner(question)"), intro.indexOf("send.addEventListener"));
  assert.match(askBody, /last: readVisit\(\)/, "typed questions carry the visit's last subject to the core");
  assert.ok(!/localStorage\.setItem\("sof\.spark\.(visit|roadback|tour)/.test(intro),
    "none of the three roads is kept past the visit");
});

test("the road back is offered on the far page, and the journey offers its next stop", () => {
  assert.match(intro, /Take me back to /, "the road back stands as a choice on the far page");
  assert.match(intro, /Show me the whole place/, "the whole-place journey is offered in the Ask");
  assert.match(intro, /Go on to /, "and walks on, one tap per stop");
  assert.match(intro, /End the journey here/, "and can be left at any stop");
});

test("kind failure: an unanswered question offers the words again", () => {
  assert.match(intro, /Ask in other words/, "the failure offers a rephrasing as a tap");
  assert.match(intro, /Try it in other words/, "and says so plainly in the hint");
});
