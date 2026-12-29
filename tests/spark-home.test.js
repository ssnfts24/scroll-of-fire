"use strict";

/*
 * The account home (Dec 9, 2026) — the gate home where a
 * keeper's apps meet, bench-proven against a double of
 * its store, the contract unmoved from the account-sync
 * design:
 *
 *  - THE KEY ROADS: no host key set → 503
 *    spark-home-unset; a wrong or absent offered key →
 *    403 spark-home-key; the right key answers. (The
 *    host value is SPARK_HOME_KEY, set by Aaron's hand;
 *    the bench runs on a test key in this file alone.)
 *  - THE FIRST POST stores the validated record as it
 *    stands; GET reads it back byte-identical — the
 *    restore road: plant a device copy, wipe the home,
 *    re-offer the copy, and the home stands whole again.
 *  - THE UNION: additions-only both directions, the
 *    honester origin standing, and the report naming
 *    what came from each side (fromHome / fromDevice /
 *    originRaised) — conflicts surfaced, never silent.
 *  - THE REFUSALS: another Spark → 409, nothing stored;
 *    a damaged standing record → 500, never overwritten;
 *    a damaged incoming record → 400 with the engine's
 *    reason, nothing stored; shape, size, and passport
 *    refusals at 400 with their own names.
 *  - THE SPARK UPDATE GATE, by name: a memory-carrying
 *    record (the Whole Record incl. its #M memory
 *    section) round-trips through the home identical —
 *    in, unioned, out, the carried sections standing and
 *    the memory section verbatim, the seal standing.
 *  - THE ACCOUNT PAGE RAISE: the door first, the
 *    newcomer's sentence named, the passport a road at
 *    the door, the current names, the sealed wording
 *    scoped true, and the two keys untangled in the
 *    page's own words.
 */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");
const Core = require(path.join(root, "docs/assets/js/spark-companion.js"));
const Whole = require(path.join(root, "docs/assets/js/spark-whole-record.js"));

const TEST_KEY = "bench-home-phrase";
const AT = "2026-12-09T20:00:00.000Z";

let handleSparkHome = null;
test.before(async () => {
  ({ handleSparkHome } = await import(
    path.join(root, "netlify/functions/lib/spark-home-core.mjs")));
});

/* ------------------------- fixtures ------------------------- */

const LUOR_SEED = Core.makeSeed({ moon: 8, patternDay: 223, kindIndex: 5, nonce: "lu0r223x" });
const LUOR_CODE = Core.passportCodeFor(
  Core.recordFromPassport({ seed: LUOR_SEED, name: "Luor" }, "2026-11-24"));

function sealedText(over) {
  const rec = Whole.withSeal({
    passportCode: LUOR_CODE,
    wardrobe: {}, goods: {}, dress: {}, cards: {}, honours: [],
    team: [], embers: [], voice: null, voiceProfile: null,
    versionMark: "2", preserved: [], seal: null, sealState: "legacy",
    ...over,
  }, Core);
  return Whole.compose(rec, Core);
}

/* The rich device copy: wardrobe, goods, dress, cards,
 * honours, a friend aboard, an Ember purse, and the #M
 * memory section riding as the record's own tail. */
const MEMORY_SECTION = "#M:the rain on pattern day 230, kept whole";
const RICH = sealedText({
  wardrobe: { hat: "ember-cap", glow: "candle-glow" },
  goods: { "the-wayfarers-lantern": "earned", "petal-drift": "gifted" },
  dress: { carried: "the-wayfarers-lantern" },
  cards: { "first-card": "earned", "moon-08": "earned" },
  honours: ["ember-cap", "candle-glow"],
  team: [{ role: "ember", world: 25 }],
  embers: ["w229", "c229"],
  preserved: [MEMORY_SECTION],
});

/* A second copy of the same Spark, thinner and different:
 * one good the rich copy lacks, the lantern under a
 * lesser origin, one Ember movement the rich copy lacks. */
const THIN = sealedText({
  goods: { "the-wayfarers-lantern": "gifted", "the-whistle-call": "purchased" },
  embers: ["w230"],
  preserved: [MEMORY_SECTION],
});

/* Another Spark entirely (a different seed, a different
 * passport). */
const OTHER_SEED = Core.makeSeed({ moon: 8, patternDay: 217, kindIndex: 1, nonce: "iuebk69z" });
const OTHER_CODE = Core.passportCodeFor(
  Core.recordFromPassport({ seed: OTHER_SEED, name: "Selor" }, "2026-11-20"));
const OTHER = (() => {
  const rec = Whole.withSeal({
    passportCode: OTHER_CODE,
    wardrobe: {}, goods: { "the-seed-pouch": "gifted" }, dress: {},
    cards: {}, honours: [], team: [], embers: [], voice: null,
    voiceProfile: null, versionMark: "2", preserved: [],
    seal: null, sealState: "legacy",
  }, Core);
  return Whole.compose(rec, Core);
})();

/* A damaged copy: the rich record with one carried word
 * changed after the seal was struck — the seal no longer
 * matches what stands. */
const DAMAGED = RICH.replace("petal-drift=gifted", "petal-drift=earned");

/* ------------------------- the double ------------------------- */

function doubleStore() {
  const map = new Map();
  return {
    async getJSON(key) {
      return map.has(key) ? JSON.parse(map.get(key)) : null;
    },
    async setJSON(key, value) { map.set(key, JSON.stringify(value)); },
    async getText(key) { return map.has(key) ? map.get(key) : null; },
    async setText(key, value) { map.set(key, String(value)); },
    _map: map,
  };
}

const call = (store, method, key, body, env) =>
  handleSparkHome(store, { method, key, body }, { env: env || { SPARK_HOME_KEY: TEST_KEY }, at: AT });

/* ------------------------- the key roads ------------------------- */

test("no host key set: the home answers 503 spark-home-unset, both roads", async () => {
  const store = doubleStore();
  const get = await call(store, "GET", TEST_KEY, null, {});
  assert.equal(get.status, 503);
  assert.equal(get.json.error, "spark-home-unset");
  const post = await call(store, "POST", TEST_KEY, { record: RICH }, {});
  assert.equal(post.status, 503);
  assert.equal(post.json.error, "spark-home-unset");
});

test("the wrong key and no key are refused 403 spark-home-key; nothing is stored or read", async () => {
  const store = doubleStore();
  const wrong = await call(store, "POST", "not-the-phrase", { record: RICH });
  assert.equal(wrong.status, 403);
  assert.equal(wrong.json.error, "spark-home-key");
  const absent = await call(store, "GET", null, null);
  assert.equal(absent.status, 403);
  assert.equal(absent.json.error, "spark-home-key");
  const empty = await call(store, "GET", "", null);
  assert.equal(empty.status, 403);
  const after = await call(store, "GET", TEST_KEY, null);
  assert.equal(after.json.standing, false, "the refused post stored nothing");
});

test("a method the home does not carry is refused", async () => {
  const store = doubleStore();
  const out = await call(store, "DELETE", TEST_KEY, null);
  assert.equal(out.status, 405);
  assert.equal(out.json.error, "spark-home-method");
});

/* ------------------------- the first post and the restore road ------------------------- */

test("an empty home reads standing:false, and the first post stores the record as it stands", async () => {
  const store = doubleStore();
  const before = await call(store, "GET", TEST_KEY, null);
  assert.deepEqual(before.json, { ok: true, standing: false, record: null });

  const post = await call(store, "POST", TEST_KEY, { record: RICH });
  assert.equal(post.status, 200);
  assert.equal(post.json.ok, true);
  assert.equal(post.json.merged, false);
  assert.equal(post.json.record, RICH, "stored as it stands, byte for byte");
  assert.deepEqual(post.json.report.fromHome, [], "the home side is empty when nothing stood");
  assert.deepEqual(post.json.report.originRaised, []);
  for (const id of ["the-wayfarers-lantern", "petal-drift", "first-card", "w229", "c229"]) {
    assert.ok(post.json.report.fromDevice.includes(id), `the report names what the device brought: ${id}`);
  }

  const after = await call(store, "GET", TEST_KEY, null);
  assert.equal(after.json.standing, true);
  assert.equal(after.json.record, RICH);
  assert.equal(after.json.updatedAt, AT);
});

test("THE RESTORE ROAD: a wiped home is rebuilt whole from the keeper's device copy", async () => {
  const store = doubleStore();
  await call(store, "POST", TEST_KEY, { record: RICH });
  store._map.clear(); /* the home vanishes */
  const gone = await call(store, "GET", TEST_KEY, null);
  assert.equal(gone.json.standing, false);
  const rebuilt = await call(store, "POST", TEST_KEY, { record: RICH });
  assert.equal(rebuilt.json.merged, false);
  const after = await call(store, "GET", TEST_KEY, null);
  assert.equal(after.json.record, RICH, "the home stands again, byte-identical to the device copy");
});

/* ------------------------- the union ------------------------- */

test("the union: additions-only both directions, the honester origin standing, the report naming each side", async () => {
  const store = doubleStore();
  await call(store, "POST", TEST_KEY, { record: RICH });
  const post = await call(store, "POST", TEST_KEY, { record: THIN });
  assert.equal(post.status, 200);
  assert.equal(post.json.merged, true);

  const rec = Whole.parse(post.json.record, Core);
  assert.equal(rec.goods["the-wayfarers-lantern"], "earned",
    "the home's honester origin (earned) stands over the device's lesser one (gifted)");
  assert.equal(rec.goods["petal-drift"], "gifted", "what stood at home stands");
  assert.equal(rec.goods["the-whistle-call"], "purchased", "what the device brought is added");
  assert.deepEqual([...rec.embers].sort(), ["c229", "w229", "w230"],
    "the Ember ledger unions on event identity");
  assert.equal(rec.wardrobe.hat, "ember-cap", "the wardrobe stands");
  assert.equal(rec.sealState, "verified", "the union is sealed by the engine's own write door");

  const report = post.json.report;
  assert.ok(report.fromHome.includes("petal-drift"), "fromHome names what only the home held");
  assert.ok(report.fromHome.includes("first-card"));
  assert.ok(report.fromHome.includes("w229"));
  assert.ok(report.fromDevice.includes("the-whistle-call"), "fromDevice names what only the device held");
  assert.ok(report.fromDevice.includes("w230"));
  assert.ok(!report.fromHome.includes("the-wayfarers-lantern")
    && !report.fromDevice.includes("the-wayfarers-lantern"),
    "what both sides held is named on neither side");
  assert.deepEqual(report.originRaised, ["the-wayfarers-lantern"],
    "originRaised names the good whose union origin is honester than the device copy's");

  const after = await call(store, "GET", TEST_KEY, null);
  assert.equal(after.json.record, post.json.record, "the union is what stands at home");
});

test("a second identical post changes nothing: the union is idempotent", async () => {
  const store = doubleStore();
  await call(store, "POST", TEST_KEY, { record: RICH });
  const again = await call(store, "POST", TEST_KEY, { record: RICH });
  assert.equal(again.json.merged, true);
  assert.equal(again.json.record, RICH, "the same record unioned with itself is itself");
  assert.deepEqual(again.json.report, { fromHome: [], fromDevice: [], originRaised: [] });
});

/* ------------------------- the refusals ------------------------- */

test("another Spark's record is refused 409 spark-record-other-spark, and nothing is stored", async () => {
  const store = doubleStore();
  await call(store, "POST", TEST_KEY, { record: RICH });
  const out = await call(store, "POST", TEST_KEY, { record: OTHER });
  assert.equal(out.status, 409);
  assert.equal(out.json.error, "spark-record-other-spark");
  const after = await call(store, "GET", TEST_KEY, null);
  assert.equal(after.json.record, RICH, "the standing record is untouched");
});

test("a damaged incoming record is refused 400 spark-record-damaged, and nothing is stored", async () => {
  const store = doubleStore();
  const out = await call(store, "POST", TEST_KEY, { record: DAMAGED });
  assert.equal(out.status, 400);
  assert.equal(out.json.error, "spark-record-damaged");
  const after = await call(store, "GET", TEST_KEY, null);
  assert.equal(after.json.standing, false);
});

test("a damaged standing record is refused 500 spark-record-damaged-standing, and never overwritten", async () => {
  const store = doubleStore();
  await store.setJSON("record", { text: DAMAGED, updatedAt: AT });
  const out = await call(store, "POST", TEST_KEY, { record: THIN });
  assert.equal(out.status, 500);
  assert.equal(out.json.error, "spark-record-damaged-standing");
  const env = await store.getJSON("record");
  assert.equal(env.text, DAMAGED, "the damaged standing record stands exactly as it was");
});

test("shape, passport, and size refusals carry their own names at 400", async () => {
  const store = doubleStore();
  const shape = await call(store, "POST", TEST_KEY, { record: 42 });
  assert.equal(shape.status, 400);
  assert.equal(shape.json.error, "spark-record-shape");
  const noPassport = await call(store, "POST", TEST_KEY, { record: "a plain sentence, no spark in it" });
  assert.equal(noPassport.status, 400);
  assert.equal(noPassport.json.error, "spark-record-no-passport");
  const tooLarge = await call(store, "POST", TEST_KEY, { record: "x".repeat(256 * 1024 + 1) });
  assert.equal(tooLarge.status, 400);
  assert.equal(tooLarge.json.error, "spark-record-too-large");
  const after = await call(store, "GET", TEST_KEY, null);
  assert.equal(after.json.standing, false, "no refusal stored anything");
});

/* ------------------------- THE SPARK UPDATE GATE ------------------------- */

test("THE SPARK UPDATE GATE: a memory-carrying record round-trips through the home identical", async () => {
  const store = doubleStore();
  /* in */
  const post = await call(store, "POST", TEST_KEY, { record: RICH });
  assert.equal(post.status, 200);
  /* out, byte for byte */
  const got = await call(store, "GET", TEST_KEY, null);
  assert.equal(got.json.record, RICH, "in and out are the same text, byte for byte");
  const parsed = Whole.parse(got.json.record, Core);
  assert.equal(parsed.sealState, "verified", "the seal stands");
  assert.deepEqual(parsed.preserved, [MEMORY_SECTION],
    "the #M memory section rides verbatim, accounted for");
  /* unioned: a second copy of the same Spark arrives, and
   * every carried thing is still accounted for after */
  const unioned = await call(store, "POST", TEST_KEY, { record: THIN });
  assert.equal(unioned.status, 200);
  const outRec = Whole.parse(unioned.json.record, Core);
  assert.equal(outRec.passportCode, LUOR_CODE, "the same Spark governs");
  assert.equal(outRec.sealState, "verified");
  assert.deepEqual(outRec.preserved, [MEMORY_SECTION],
    "the memory section survives the union verbatim");
  for (const id of ["the-wayfarers-lantern", "petal-drift", "the-whistle-call"]) {
    assert.ok(id in outRec.goods, `the good stands after the round trip: ${id}`);
  }
  for (const id of ["first-card", "moon-08"]) {
    assert.ok(id in outRec.cards, `the card stands after the round trip: ${id}`);
  }
  for (const h of ["ember-cap", "candle-glow"]) {
    assert.ok(outRec.honours.includes(h), `the honour stands after the round trip: ${h}`);
  }
  for (const e of ["w229", "c229", "w230"]) {
    assert.ok(outRec.embers.includes(e), `the Ember event stands after the round trip: ${e}`);
  }
  const finalGet = await call(store, "GET", TEST_KEY, null);
  assert.equal(finalGet.json.record, unioned.json.record,
    "what the union answered is what the home holds");
});

/* ------------------------- the account page raise ------------------------- */

test("the account page raise: the door first, the explanation below it", () => {
  const page = read("docs/account.html");
  const door = page.indexOf('id="signed-out"');
  const explanation = page.indexOf('class="status"');
  assert.ok(door > -1 && explanation > door,
    "the form stands before the explanation paragraphs");
  const homeGuide = page.indexOf('id="acct-home-guide"');
  assert.ok(homeGuide > door, "the guided home section stands with the door's furniture");
});

test("the account page raise: the newcomer's sentence, the welcome line, and the passport at the door", () => {
  const page = read("docs/account.html");
  assert.ok(page.includes("Don’t have an account?"),
    "the create road is named by the newcomer's own sentence");
  assert.ok(page.includes("New here? An account is optional."),
    "the welcome line names the arrival: accounts optional, in the first breath (the settled door, Dec 18, 2026)");
  assert.ok(page.includes("your email, and a password you choose."),
    "the welcome line leads with the password road — the Dec 19, 2026 password ruling (email + password at the door) supersedes the Dec 18 settled door's link-first line, re-struck in the open in the Dec 20, 2026 site session");
  assert.ok(page.includes("sign-in link stands as the recovery road"),
    "the link road stands named as what the ruling kept it for: recovery");
  assert.ok(page.includes("Already have a Spark? Bring it by its passport."),
    "the passport stands as a road at the door");
});

test("the account page raise: current names, and the sealed wording scoped true", () => {
  const page = read("docs/account.html");
  assert.ok(!page.includes("Spark. Living Day"),
    "the retired name stands nowhere on the page");
  assert.ok(page.includes("Sparkfellow"), "the family is named as it stands");
  assert.ok(page.includes("the Number Witness"), "the family is named whole");
  assert.ok(!page.includes("sealed means it cannot read it"),
    "the unscoped sealed claim is gone from the meta description");
  assert.ok(page.includes("held for your signed-in account alone"),
    "the record's own line stands in its place");
});

test("the account page raise: the guided home section untangles the two keys and holds no key", () => {
  const page = read("docs/account.html");
  const start = page.indexOf('id="acct-home-guide"');
  assert.ok(start > -1, "the guided home section stands");
  const section = page.slice(start, page.indexOf("</section>", start)).replace(/\s+/g, " ");
  assert.ok(section.includes("keeping place"),
    "step 1's telling stands: what a home is, before any field");
  assert.ok(section.includes("Your passport stays the ground"),
    "the passport is named the ground");
  assert.ok(section.includes("long phrase beats a clever one"),
    "step 2's strength guidance stands in plain words");
  assert.ok(section.includes("no one can recover it"),
    "the guidance says plainly that the phrase cannot be recovered");
  assert.ok(section.includes("Account home key"),
    "the home field is named by its own name");
  assert.ok(section.includes("Keeper key"),
    "the marks field is named by its own name");
  assert.ok(section.includes(
    "Your home phrase is yours, chosen by you, and locks your home. " +
    "Your marks key was made for you, and only carries your marks. " +
    "They are not the same key, and neither one opens the other’s door."),
    "the one untangling sentence stands where both keys are named");
  assert.ok(!section.includes("<input"),
    "the guided section holds no field and no key: the keeper types the phrase only in the apps' own fields");
});
