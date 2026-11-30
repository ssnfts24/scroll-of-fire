/*
 * The Circle's record core — pinned (Build A, Stage 1).
 *
 * The discipline is the Whole Record's, carried to the
 * Circle's shared record (design:
 * circle-farm-app-design-2026-11-29): a canonical text,
 * a seal at the head, additions-only merges, unknown
 * sections preserved verbatim, damaged records refused
 * whole, and derived state folded from facts so two
 * surfaces holding the same record hold the same Circle.
 * The rich fixture below is pinned byte for byte — the
 * same string a Java port (Build B) must reproduce from
 * the same entries, entry for entry.
 */
const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const Circle = require(path.join(root, "docs/assets/js/circle-record.js"));

const AARON = "acct-aaaaaaaaaaaaaaaaaaaaaaaa";
const IRENE = "acct-bbbbbbbbbbbbbbbbbbbbbbbb";
const TANYA = "acct-cccccccccccccccccccccccc";

function fixtureRecord() {
  let n = 0;
  const rng = () => ("u" + (++n).toString(16).padStart(3, "0"));
  let rec = Circle.foundCircle({
    id: "cir-0123456789abcdef0123", name: "The Farm Circle",
    keeperId: AARON, keeperName: "Aaron",
    at: "2026-11-29T21:50:00.000Z", rng,
  });
  const add = (section, fields, by, at) => {
    const e = Circle.makeEntry(section, fields, by, at, rng);
    assert.ok(e, "entry stands: " + section);
    rec = Circle.addEntry(rec, section, e);
    assert.ok(rec, "entry added: " + section);
    return e;
  };
  add("M", { member: IRENE, name: "Irene", role: "member", state: "in" }, AARON, "2026-11-29T21:52:00.000Z");
  add("M", { member: TANYA, name: "Tanya", role: "member", state: "in" }, AARON, "2026-11-29T21:53:00.000Z");
  add("D", { pd: 228, moon: 9, day: 4, title: "Bring in the hay", note: "Before the rain." }, AARON, "2026-11-29T21:54:00.000Z");
  const dropped = add("D", { pd: 229, moon: 9, day: 5, title: "Old plan" }, AARON, "2026-11-29T21:54:30.000Z");
  add("D", { kind: "drop", re: dropped.id }, AARON, "2026-11-29T21:55:00.000Z");
  add("T", { kind: "message", text: "The goats got out again — back now." }, IRENE, "2026-11-29T21:56:00.000Z");
  add("T", { kind: "nudge", text: "", to: IRENE }, AARON, "2026-11-29T21:57:00.000Z");
  const ask = add("T", { kind: "ask", text: "Who can feed on Friday?", to: null, needBy: "Friday" }, AARON, "2026-11-29T21:58:00.000Z");
  add("T", { kind: "answer", text: "I can.", re: ask.id }, TANYA, "2026-11-29T21:59:00.000Z");
  add("T", { kind: "announce", text: "Irene joined the circle." }, AARON, "2026-11-29T21:52:30.000Z");
  const item1 = add("L", { text: "Chicken feed" }, IRENE, "2026-11-29T22:00:00.000Z");
  add("L", { text: "Fence staples" }, AARON, "2026-11-29T22:01:00.000Z");
  add("L", { kind: "done", re: item1.id }, AARON, "2026-11-29T22:02:00.000Z");
  add("A", { subject: "Pearl the goat", text: "Bred on Pattern Day 220.", data: { bredPd: 220, kind: "goat" } }, IRENE, "2026-11-29T22:03:00.000Z");
  add("G", { subject: "North bed", text: "Kale is in." }, TANYA, "2026-11-29T22:04:00.000Z");
  add("F", { subject: "Contribution", text: "Aaron put in $40 for feed.", data: { kind: "ordinary", amount: 40 } }, AARON, "2026-11-29T22:05:00.000Z");
  add("Q", { subject: "Feed store", text: "We're low on layer pellets." }, IRENE, "2026-11-29T22:06:00.000Z");
  rec = { ...rec, preserved: ['#X:{"future":true}'] };
  return Circle.withSeal(rec);
}

/* The pinned rich fixture — produced by the builder above
 * and frozen here, so any drift in the canonical form
 * (field order, entry ids, the seal) fails loudly. */
const FIXTURE_TEXT = [
  "CIR1-cir-0123456789abcdef0123",
  "#S:019b8286481e45cd6cbbc8374fcb2625cc345bcec6a72e6d971204b5289142e8",
  '#N:{"at":"2026-11-29T21:50:00.000Z","by":"acct-aaaaaaaaaaaaaaaaaaaaaaaa","id":"5a613452265e158e","name":"The Farm Circle","u":"u001"}',
  '#K:{"at":"2026-11-29T21:50:00.000Z","by":"acct-aaaaaaaaaaaaaaaaaaaaaaaa","id":"fe1fba6e4fa70807","keeper":"acct-aaaaaaaaaaaaaaaaaaaaaaaa","u":"u002"}',
  '#M:{"at":"2026-11-29T21:50:00.000Z","by":"acct-aaaaaaaaaaaaaaaaaaaaaaaa","id":"0aedb577972d7570","member":"acct-aaaaaaaaaaaaaaaaaaaaaaaa","name":"Aaron","role":"keeper","state":"in","u":"u003"}',
  '#M:{"at":"2026-11-29T21:52:00.000Z","by":"acct-aaaaaaaaaaaaaaaaaaaaaaaa","id":"8cff88abd60a678c","member":"acct-bbbbbbbbbbbbbbbbbbbbbbbb","name":"Irene","role":"member","state":"in","u":"u004"}',
  '#M:{"at":"2026-11-29T21:53:00.000Z","by":"acct-aaaaaaaaaaaaaaaaaaaaaaaa","id":"d46967ec3f40b48d","member":"acct-cccccccccccccccccccccccc","name":"Tanya","role":"member","state":"in","u":"u005"}',
  '#D:{"at":"2026-11-29T21:54:00.000Z","by":"acct-aaaaaaaaaaaaaaaaaaaaaaaa","day":4,"id":"1c93be437ece8bef","moon":9,"note":"Before the rain.","pd":228,"title":"Bring in the hay","u":"u006"}',
  '#D:{"at":"2026-11-29T21:54:30.000Z","by":"acct-aaaaaaaaaaaaaaaaaaaaaaaa","day":5,"id":"9004393dce81e3ab","moon":9,"pd":229,"title":"Old plan","u":"u007"}',
  '#D:{"at":"2026-11-29T21:55:00.000Z","by":"acct-aaaaaaaaaaaaaaaaaaaaaaaa","id":"cdca450e6b85d98e","kind":"drop","re":"9004393dce81e3ab","u":"u008"}',
  '#T:{"at":"2026-11-29T21:58:00.000Z","by":"acct-aaaaaaaaaaaaaaaaaaaaaaaa","id":"109a50f19050c9f9","kind":"ask","needBy":"Friday","text":"Who can feed on Friday?","to":null,"u":"u00b"}',
  '#T:{"at":"2026-11-29T21:57:00.000Z","by":"acct-aaaaaaaaaaaaaaaaaaaaaaaa","id":"32a52b3a127cd47f","kind":"nudge","text":"","to":"acct-bbbbbbbbbbbbbbbbbbbbbbbb","u":"u00a"}',
  '#T:{"at":"2026-11-29T21:52:30.000Z","by":"acct-aaaaaaaaaaaaaaaaaaaaaaaa","id":"9a916d0225c02bd4","kind":"announce","text":"Irene joined the circle.","u":"u00d"}',
  '#T:{"at":"2026-11-29T21:59:00.000Z","by":"acct-cccccccccccccccccccccccc","id":"da81e4666c24a27d","kind":"answer","re":"109a50f19050c9f9","text":"I can.","u":"u00c"}',
  '#T:{"at":"2026-11-29T21:56:00.000Z","by":"acct-bbbbbbbbbbbbbbbbbbbbbbbb","id":"fdc02602377b4b23","kind":"message","text":"The goats got out again — back now.","u":"u009"}',
  '#L:{"at":"2026-11-29T22:00:00.000Z","by":"acct-bbbbbbbbbbbbbbbbbbbbbbbb","id":"0c2ffb233fd438b3","text":"Chicken feed","u":"u00e"}',
  '#L:{"at":"2026-11-29T22:02:00.000Z","by":"acct-aaaaaaaaaaaaaaaaaaaaaaaa","id":"2b2e12cb71f21189","kind":"done","re":"0c2ffb233fd438b3","u":"u010"}',
  '#L:{"at":"2026-11-29T22:01:00.000Z","by":"acct-aaaaaaaaaaaaaaaaaaaaaaaa","id":"5bca93445551068d","text":"Fence staples","u":"u00f"}',
  '#A:{"at":"2026-11-29T22:03:00.000Z","by":"acct-bbbbbbbbbbbbbbbbbbbbbbbb","data":{"bredPd":220,"kind":"goat"},"id":"71ea37abad1951d4","subject":"Pearl the goat","text":"Bred on Pattern Day 220.","u":"u011"}',
  '#G:{"at":"2026-11-29T22:04:00.000Z","by":"acct-cccccccccccccccccccccccc","id":"66e07805ac93bb94","subject":"North bed","text":"Kale is in.","u":"u012"}',
  '#F:{"at":"2026-11-29T22:05:00.000Z","by":"acct-aaaaaaaaaaaaaaaaaaaaaaaa","data":{"amount":40,"kind":"ordinary"},"id":"aa09dead1b3cfee7","subject":"Contribution","text":"Aaron put in $40 for feed.","u":"u013"}',
  '#Q:{"at":"2026-11-29T22:06:00.000Z","by":"acct-bbbbbbbbbbbbbbbbbbbbbbbb","id":"487c1c777ba6aee2","subject":"Feed store","text":"We\'re low on layer pellets.","u":"u014"}',
  "#R:1",
  '#X:{"future":true}',
].join("\n");

test("the digest is SHA-256 — standard vectors and Node's crypto agree", () => {
  assert.equal(Circle.sha256Hex(""),
    "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855");
  assert.equal(Circle.sha256Hex("abc"),
    "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
  for (const s of ["The Farm Circle", "goats — back now", "x".repeat(5000)]) {
    assert.equal(Circle.sha256Hex(s),
      crypto.createHash("sha256").update(s, "utf8").digest("hex"));
  }
});

test("the rich fixture composes byte-identically and round-trips whole", () => {
  const built = fixtureRecord();
  assert.equal(Circle.compose(built), FIXTURE_TEXT);
  const parsed = Circle.parse(FIXTURE_TEXT);
  assert.equal(parsed.id, "cir-0123456789abcdef0123");
  assert.equal(parsed.sealState, "verified");
  assert.equal(Circle.compose(parsed), FIXTURE_TEXT,
    "compose(parse(x)) is byte-identical to x, seal included");
});

test("a shortened or altered copy reads damaged — refused whole, never partial", () => {
  const half = FIXTURE_TEXT.split("\n").slice(0, 8).join("\n");
  assert.equal(Circle.parse(half).sealState, "damaged",
    "the seal stands at the head, so a cut copy still carries the seal it fails");
  const flipped = FIXTURE_TEXT.replace("Bring in the hay", "Bring in the hey");
  assert.equal(Circle.parse(flipped).sealState, "damaged");
  const sealGone = FIXTURE_TEXT.split("\n")
    .filter((l) => !l.startsWith("#S:")).join("\n");
  const legacy = Circle.parse(sealGone);
  assert.equal(legacy.sealState, "legacy",
    "no seal at all is a legacy record — never refused, named plainly");
  assert.equal(Circle.withSeal(legacy).sealState, "verified",
    "and it gains its seal at the next write");
});

test("an entry that does not verify against its own id drops; the seal still speaks", () => {
  const forged = FIXTURE_TEXT.replace('"Chicken feed"', '"Forged feed"');
  const parsed = Circle.parse(forged);
  assert.equal(parsed.sealState, "damaged");
  const listIds = parsed.sections.L.map((e) => e.id);
  assert.ok(!listIds.includes("0c2ffb233fd438b3"),
    "the altered entry's id no longer verifies, so the entry itself drops");
});

test("derived state folds the facts — same record, same Circle", () => {
  const state = Circle.deriveState(Circle.parse(FIXTURE_TEXT));
  assert.equal(state.name, "The Farm Circle");
  assert.equal(state.keeper, AARON);
  assert.deepEqual(state.members.map((m) => m.name), ["Aaron", "Irene", "Tanya"]);
  assert.deepEqual(state.days.map((d) => d.title), ["Bring in the hay"],
    "the dropped plan does not stand");
  const ask = state.talk.find((e) => e.kind === "ask");
  assert.equal(ask.answered, true);
  assert.deepEqual(state.listOpen.map((i) => i.text), ["Fence staples"]);
  assert.deepEqual(state.listDone.map((i) => i.text), ["Chicken feed"]);
  assert.equal(state.places.A[0].subject, "Pearl the goat");
  assert.equal(state.places.A[0].data.bredPd, 220);
  assert.match(Circle.circleSummary(Circle.parse(FIXTURE_TEXT)),
    /The Farm Circle — 3 members/);
});

test("merges are additions only — divergent copies union, nothing is lost", () => {
  let n = 100;
  const rng = () => ("v" + (++n).toString(16).padStart(3, "0"));
  const base = Circle.parse(FIXTURE_TEXT);
  let a = base;
  let b = base;
  const ea = Circle.makeEntry("T",
    { kind: "message", text: "From Aaron's phone." }, AARON,
    "2026-11-29T22:10:00.000Z", rng);
  const eb = Circle.makeEntry("T",
    { kind: "message", text: "From Irene's phone." }, IRENE,
    "2026-11-29T22:11:00.000Z", rng);
  a = Circle.addEntry(a, "T", ea);
  b = Circle.addEntry(b, "T", eb);
  const ab = Circle.mergedWith(a, b);
  const ba = Circle.mergedWith(b, a);
  assert.equal(Circle.compose(ab), Circle.compose(ba),
    "the merge is the same Circle from either side");
  const state = Circle.deriveState(ab);
  assert.equal(state.talk.length, 7, "both new entries stand, none lost");
  assert.equal(ab.sealState, "verified", "a merge is a write door: it seals");
  assert.equal(Circle.compose(Circle.parse(Circle.compose(ab))),
    Circle.compose(ab), "the merged record round-trips");
  const other = Circle.foundCircle({
    id: "cir-ffffffffffffffffffff", name: "Another",
    keeperId: IRENE, keeperName: "Irene",
    at: "2026-11-29T22:12:00.000Z", rng,
  });
  assert.equal(Circle.mergedWith(ab, other), ab,
    "two different circles never merge");
});

test("unknown sections survive a parse, a compose, and a merge — verbatim", () => {
  const parsed = Circle.parse(FIXTURE_TEXT);
  assert.deepEqual(parsed.preserved, ['#X:{"future":true}']);
  const merged = Circle.mergedWith(parsed, Circle.parse(FIXTURE_TEXT));
  assert.ok(Circle.compose(merged).endsWith('#X:{"future":true}'));
});

test("membership folds by fact: a leaving is a later entry, not an edit", () => {
  let n = 200;
  const rng = () => ("w" + (++n).toString(16).padStart(3, "0"));
  let rec = Circle.parse(FIXTURE_TEXT);
  const left = Circle.makeEntry("M",
    { member: TANYA, name: "Tanya", role: "member", state: "left" },
    TANYA, "2026-11-30T09:00:00.000Z", rng);
  rec = Circle.addEntry(rec, "M", left);
  const state = Circle.deriveState(rec);
  assert.deepEqual(state.members.map((m) => m.name), ["Aaron", "Irene"]);
});

test("pending is computed from the record and the keeper's own watermark", () => {
  const rec = Circle.parse(FIXTURE_TEXT);
  const forIrene = Circle.pendingFor(rec, { me: IRENE, seen: [], todayPd: 228 });
  assert.ok(forIrene.freshTalk.some((e) => e.kind === "nudge"),
    "the nudge addressed to Irene stands pending for her");
  assert.ok(!forIrene.freshTalk.some((e) => e.by === IRENE),
    "her own words never come back to her as news");
  assert.equal(forIrene.asksAwaiting.length, 0,
    "the answered ask does not stand awaiting");
  assert.deepEqual(forIrene.dueDays.map((d) => d.title), ["Bring in the hay"]);
  const seen = Circle.markSeen([], forIrene.freshTalk);
  const again = Circle.pendingFor(rec, { me: IRENE, seen, todayPd: 228 });
  assert.equal(again.freshTalk.length, 0, "nothing is delivered twice");
  const forAaron = Circle.pendingFor(rec, { me: AARON, seen: [], todayPd: 227 });
  assert.equal(forAaron.dueDays.length, 0, "not yet due is not due");
});

test("entry shapes are honest: a nudge may be wordless, a message may not", () => {
  const rng = () => "zz";
  assert.ok(Circle.makeEntry("T", { kind: "nudge", text: "", to: IRENE },
    AARON, "2026-11-29T22:20:00.000Z", rng));
  assert.equal(Circle.makeEntry("T", { kind: "message", text: "" },
    AARON, "2026-11-29T22:20:00.000Z", rng), null);
  assert.equal(Circle.makeEntry("D", { pd: 999, title: "No such day" },
    AARON, "2026-11-29T22:20:00.000Z", rng), null);
  assert.equal(Circle.makeEntry("M",
    { member: IRENE, name: "Irene", role: "boss", state: "in" },
    AARON, "2026-11-29T22:20:00.000Z", rng), null,
    "there is no boss role in a circle");
  assert.equal(Circle.parse("not a circle record").id, null);
  assert.equal(Circle.parse("CIR1-x").id, null, "a bad head is refused whole");
});

test("a founded circle stands honestly empty but for its founding facts", () => {
  const rng = () => "ff00";
  const rec = Circle.foundCircle({
    id: Circle.newCircleId(() => "0123456789abcdef0123"),
    name: "First Circle", keeperId: AARON, keeperName: "Aaron",
    at: "2026-11-29T22:30:00.000Z", rng,
  });
  assert.equal(rec.id, "cir-0123456789abcdef0123");
  const state = Circle.deriveState(rec);
  assert.equal(state.name, "First Circle");
  assert.equal(state.members.length, 1);
  assert.equal(state.talk.length, 0);
  assert.equal(state.days.length, 0);
});
