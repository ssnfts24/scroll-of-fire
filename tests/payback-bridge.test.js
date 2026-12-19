"use strict";

/*
 * THE PAYBACK BRIDGE (Dec 19, 2026) — the home learns
 * PayBack's envelope, proven against fixtures the
 * PayBack Java core itself struck (the Gen bench driver
 * over WholeRecord.bornInPayBack + SyncEnvelope.build —
 * never hand-written):
 *
 *  - the derivation port proves the fixtures' records
 *    whole: seal, identity, and birth papers all agree
 *    with the seed, draw for draw with the Java core;
 *  - a tampered fixture is refused whole;
 *  - the first round stores the envelope as it stands;
 *  - the union runs home-side, additions-only, the
 *    report naming each side, and the union record
 *    re-proves through the Gate (parsePaybackRecord);
 *  - another Spark is refused 409-shaped, and what
 *    stands is untouched; a damaged standing envelope
 *    is refused and never overwritten;
 *  - the carriage is the session alone: no session, a
 *    forged session, and a session for a gone account
 *    are all refused; the account id comes from the
 *    session, never the body;
 *  - the seat is deleted with the account.
 */
const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");

const root = path.join(__dirname, "..");

let bridge, accountsCore, doubleStoreFactory;
test.before(async () => {
  bridge = await import(path.join(root, "netlify/functions/lib/payback-home-core.mjs"));
  accountsCore = await import(path.join(root, "netlify/functions/lib/accounts-core.mjs"));
  ({ createDoubleStore: doubleStoreFactory } = await import(
    path.join(root, "netlify/functions/lib/accounts-store-double.mjs")));
});

const SECRET = "bench-session-secret";
const NOW = 1790000000000;

const DEVICE = "{\"format\":\"payback-home-sync\",\"formatVersion\":1,\"rules\":\"{\\\"format\\\":\\\"payback-profile\\\",\\\"formatVersion\\\":1,\\\"profile\\\":{\\\"id\\\":\\\"crew-device\\\",\\\"name\\\":\\\"Crew scale\\\",\\\"version\\\":\\\"2026 scale\\\",\\\"classifications\\\":[{\\\"name\\\":\\\"Flooring Installer\\\",\\\"rateCents\\\":3200,\\\"prevailingWage\\\":false},{\\\"name\\\":\\\"Device Only Classification\\\",\\\"rateCents\\\":3200,\\\"prevailingWage\\\":false}],\\\"dailyOtAfterMin\\\":480,\\\"weeklyOtAfterMin\\\":2400,\\\"otPremiumPct\\\":50,\\\"dailyDtAfterMin\\\":null,\\\"dtPremiumPct\\\":100,\\\"seventhDayRule\\\":false,\\\"differentials\\\":[{\\\"name\\\":\\\"Night\\\",\\\"kind\\\":\\\"CENTS_PER_HOUR\\\",\\\"value\\\":125,\\\"appliesTo\\\":\\\"\\\"}],\\\"perDiem\\\":null,\\\"payPeriodDays\\\":7,\\\"weekStartDay\\\":1}}\",\"record\":\"{\\\"record\\\":\\\"spark-whole-record\\\",\\\"version\\\":1,\\\"seed\\\":\\\"spark1-8-211-1-i1s5fj5w\\\",\\\"name\\\":\\\"Onth\\\",\\\"purpose\\\":\\\"I keep your pay book and check your stubs.\\\",\\\"bornAt\\\":1700000000000,\\\"bornIn\\\":\\\"PayBack\\\",\\\"identity\\\":{\\\"seed\\\":\\\"spark1-8-211-1-i1s5fj5w\\\",\\\"kind\\\":\\\"water\\\",\\\"kindName\\\":\\\"Water\\\",\\\"kindLine\\\":\\\"Calm on the surface, deep underneath.\\\",\\\"temperament\\\":\\\"gentle\\\",\\\"hue\\\":206,\\\"trait\\\":\\\"asks one more question\\\",\\\"form\\\":\\\"sprout\\\",\\\"markings\\\":{\\\"style\\\":\\\"rings\\\",\\\"count\\\":5},\\\"eye\\\":\\\"half\\\",\\\"crest\\\":\\\"halo\\\",\\\"palette\\\":{\\\"body\\\":\\\"hsl(206 71% 63%)\\\",\\\"glow\\\":\\\"hsl(206 85% 74%)\\\",\\\"accent\\\":\\\"hsl(259 72% 60%)\\\"},\\\"birthMoon\\\":8,\\\"birthPatternDay\\\":211,\\\"name\\\":\\\"Onth\\\",\\\"shape\\\":{\\\"size\\\":1.14,\\\"glow\\\":\\\"bright\\\",\\\"gait\\\":\\\"stroll\\\",\\\"pace\\\":1.08},\\\"details\\\":{\\\"crestStyle\\\":\\\"tuft\\\",\\\"ears\\\":\\\"fins\\\",\\\"trail\\\":\\\"none\\\",\\\"cheeks\\\":\\\"blush\\\",\\\"pattern\\\":\\\"none\\\",\\\"density\\\":0.95,\\\"eyeVariant\\\":\\\"sparkle\\\"}},\\\"birth\\\":{\\\"seed\\\":\\\"spark1-8-211-1-i1s5fj5w\\\",\\\"bearing\\\":{\\\"width\\\":0.97,\\\"height\\\":1.11,\\\"stance\\\":\\\"leaning\\\",\\\"eyeSize\\\":0.85,\\\"eyeGap\\\":0.96,\\\"markingReach\\\":\\\"close\\\"},\\\"harmony\\\":{\\\"rule\\\":\\\"analogous\\\",\\\"accent2\\\":\\\"hsl(293 78% 60%)\\\",\\\"valueKey\\\":\\\"deep\\\",\\\"valueShift\\\":8,\\\"glowShape\\\":\\\"shimmer\\\"},\\\"temper\\\":{\\\"expression\\\":\\\"open\\\",\\\"energy\\\":\\\"slow-burning\\\",\\\"idleMotion\\\":\\\"pulse\\\"},\\\"quirk\\\":\\\"follows the keeper's shadow\\\",\\\"habit\\\":\\\"a night watch\\\",\\\"growth\\\":{\\\"path\\\":\\\"deep root\\\",\\\"seasonLean\\\":\\\"spring\\\"},\\\"epithet\\\":\\\"the Stone Kindler\\\"},\\\"voice\\\":{\\\"pitch\\\":\\\"low\\\",\\\"pace\\\":\\\"brisk\\\",\\\"timbre\\\":\\\"soft\\\"},\\\"personality\\\":{\\\"humour\\\":\\\"gentle\\\",\\\"leaning\\\":\\\"asks first\\\",\\\"curiosity\\\":\\\"figures\\\",\\\"speechRhythm\\\":\\\"quick lines\\\",\\\"firstReach\\\":\\\"the stub\\\"},\\\"goods\\\":[{\\\"name\\\":\\\"device-good\\\",\\\"origin\\\":\\\"gifted\\\"}],\\\"cards\\\":[],\\\"honours\\\":[],\\\"seal\\\":\\\"1O48CX0\\\"}\"}";
const HOME = "{\"format\":\"payback-home-sync\",\"formatVersion\":1,\"rules\":\"{\\\"format\\\":\\\"payback-profile\\\",\\\"formatVersion\\\":1,\\\"profile\\\":{\\\"id\\\":\\\"crew-home\\\",\\\"name\\\":\\\"Crew scale\\\",\\\"version\\\":\\\"2026 scale\\\",\\\"classifications\\\":[{\\\"name\\\":\\\"Flooring Installer\\\",\\\"rateCents\\\":3200,\\\"prevailingWage\\\":false},{\\\"name\\\":\\\"Home Only Classification\\\",\\\"rateCents\\\":3200,\\\"prevailingWage\\\":false}],\\\"dailyOtAfterMin\\\":480,\\\"weeklyOtAfterMin\\\":2400,\\\"otPremiumPct\\\":50,\\\"dailyDtAfterMin\\\":null,\\\"dtPremiumPct\\\":100,\\\"seventhDayRule\\\":false,\\\"differentials\\\":[{\\\"name\\\":\\\"Night\\\",\\\"kind\\\":\\\"CENTS_PER_HOUR\\\",\\\"value\\\":125,\\\"appliesTo\\\":\\\"\\\"}],\\\"perDiem\\\":null,\\\"payPeriodDays\\\":7,\\\"weekStartDay\\\":1}}\",\"record\":\"{\\\"record\\\":\\\"spark-whole-record\\\",\\\"version\\\":1,\\\"seed\\\":\\\"spark1-8-211-1-i1s5fj5w\\\",\\\"name\\\":\\\"Onth\\\",\\\"purpose\\\":\\\"I keep your pay book and check your stubs.\\\",\\\"bornAt\\\":1700000000000,\\\"bornIn\\\":\\\"PayBack\\\",\\\"identity\\\":{\\\"seed\\\":\\\"spark1-8-211-1-i1s5fj5w\\\",\\\"kind\\\":\\\"water\\\",\\\"kindName\\\":\\\"Water\\\",\\\"kindLine\\\":\\\"Calm on the surface, deep underneath.\\\",\\\"temperament\\\":\\\"gentle\\\",\\\"hue\\\":206,\\\"trait\\\":\\\"asks one more question\\\",\\\"form\\\":\\\"sprout\\\",\\\"markings\\\":{\\\"style\\\":\\\"rings\\\",\\\"count\\\":5},\\\"eye\\\":\\\"half\\\",\\\"crest\\\":\\\"halo\\\",\\\"palette\\\":{\\\"body\\\":\\\"hsl(206 71% 63%)\\\",\\\"glow\\\":\\\"hsl(206 85% 74%)\\\",\\\"accent\\\":\\\"hsl(259 72% 60%)\\\"},\\\"birthMoon\\\":8,\\\"birthPatternDay\\\":211,\\\"name\\\":\\\"Onth\\\",\\\"shape\\\":{\\\"size\\\":1.14,\\\"glow\\\":\\\"bright\\\",\\\"gait\\\":\\\"stroll\\\",\\\"pace\\\":1.08},\\\"details\\\":{\\\"crestStyle\\\":\\\"tuft\\\",\\\"ears\\\":\\\"fins\\\",\\\"trail\\\":\\\"none\\\",\\\"cheeks\\\":\\\"blush\\\",\\\"pattern\\\":\\\"none\\\",\\\"density\\\":0.95,\\\"eyeVariant\\\":\\\"sparkle\\\"}},\\\"birth\\\":{\\\"seed\\\":\\\"spark1-8-211-1-i1s5fj5w\\\",\\\"bearing\\\":{\\\"width\\\":0.97,\\\"height\\\":1.11,\\\"stance\\\":\\\"leaning\\\",\\\"eyeSize\\\":0.85,\\\"eyeGap\\\":0.96,\\\"markingReach\\\":\\\"close\\\"},\\\"harmony\\\":{\\\"rule\\\":\\\"analogous\\\",\\\"accent2\\\":\\\"hsl(293 78% 60%)\\\",\\\"valueKey\\\":\\\"deep\\\",\\\"valueShift\\\":8,\\\"glowShape\\\":\\\"shimmer\\\"},\\\"temper\\\":{\\\"expression\\\":\\\"open\\\",\\\"energy\\\":\\\"slow-burning\\\",\\\"idleMotion\\\":\\\"pulse\\\"},\\\"quirk\\\":\\\"follows the keeper's shadow\\\",\\\"habit\\\":\\\"a night watch\\\",\\\"growth\\\":{\\\"path\\\":\\\"deep root\\\",\\\"seasonLean\\\":\\\"spring\\\"},\\\"epithet\\\":\\\"the Stone Kindler\\\"},\\\"voice\\\":{\\\"pitch\\\":\\\"low\\\",\\\"pace\\\":\\\"brisk\\\",\\\"timbre\\\":\\\"soft\\\"},\\\"personality\\\":{\\\"humour\\\":\\\"gentle\\\",\\\"leaning\\\":\\\"asks first\\\",\\\"curiosity\\\":\\\"figures\\\",\\\"speechRhythm\\\":\\\"quick lines\\\",\\\"firstReach\\\":\\\"the stub\\\"},\\\"goods\\\":[{\\\"name\\\":\\\"home-good\\\",\\\"origin\\\":\\\"earned\\\"}],\\\"cards\\\":[{\\\"name\\\":\\\"home-card\\\",\\\"origin\\\":\\\"earned\\\"}],\\\"honours\\\":[],\\\"seal\\\":\\\"PJO4CD\\\"}\"}";
const OTHER = "{\"format\":\"payback-home-sync\",\"formatVersion\":1,\"rules\":\"{\\\"format\\\":\\\"payback-profile\\\",\\\"formatVersion\\\":1,\\\"profile\\\":{\\\"id\\\":\\\"crew-other\\\",\\\"name\\\":\\\"Crew scale\\\",\\\"version\\\":\\\"2026 scale\\\",\\\"classifications\\\":[{\\\"name\\\":\\\"Flooring Installer\\\",\\\"rateCents\\\":3200,\\\"prevailingWage\\\":false}],\\\"dailyOtAfterMin\\\":480,\\\"weeklyOtAfterMin\\\":2400,\\\"otPremiumPct\\\":50,\\\"dailyDtAfterMin\\\":null,\\\"dtPremiumPct\\\":100,\\\"seventhDayRule\\\":false,\\\"differentials\\\":[{\\\"name\\\":\\\"Night\\\",\\\"kind\\\":\\\"CENTS_PER_HOUR\\\",\\\"value\\\":125,\\\"appliesTo\\\":\\\"\\\"}],\\\"perDiem\\\":null,\\\"payPeriodDays\\\":7,\\\"weekStartDay\\\":1}}\",\"record\":\"{\\\"record\\\":\\\"spark-whole-record\\\",\\\"version\\\":1,\\\"seed\\\":\\\"spark1-6-149-3-usl2u26w\\\",\\\"name\\\":\\\"Orlo\\\",\\\"purpose\\\":\\\"I keep your pay book and check your stubs.\\\",\\\"bornAt\\\":1600000000000,\\\"bornIn\\\":\\\"PayBack\\\",\\\"identity\\\":{\\\"seed\\\":\\\"spark1-6-149-3-usl2u26w\\\",\\\"kind\\\":\\\"air\\\",\\\"kindName\\\":\\\"Air\\\",\\\"kindLine\\\":\\\"Always halfway to the next question.\\\",\\\"temperament\\\":\\\"curious\\\",\\\"hue\\\":181,\\\"trait\\\":\\\"collects small stones\\\",\\\"form\\\":\\\"comet\\\",\\\"markings\\\":{\\\"style\\\":\\\"rings\\\",\\\"count\\\":4},\\\"eye\\\":\\\"half\\\",\\\"crest\\\":\\\"none\\\",\\\"palette\\\":{\\\"body\\\":\\\"hsl(181 77% 54%)\\\",\\\"glow\\\":\\\"hsl(181 85% 76%)\\\",\\\"accent\\\":\\\"hsl(221 72% 69%)\\\"},\\\"birthMoon\\\":6,\\\"birthPatternDay\\\":149,\\\"name\\\":\\\"Orlo\\\",\\\"shape\\\":{\\\"size\\\":0.97,\\\"glow\\\":\\\"soft\\\",\\\"gait\\\":\\\"hop\\\",\\\"pace\\\":0.95},\\\"details\\\":{\\\"crestStyle\\\":\\\"plain\\\",\\\"ears\\\":\\\"fins\\\",\\\"trail\\\":\\\"none\\\",\\\"cheeks\\\":\\\"freckles\\\",\\\"pattern\\\":\\\"bands\\\",\\\"density\\\":0.73,\\\"eyeVariant\\\":\\\"lash\\\"}},\\\"birth\\\":{\\\"seed\\\":\\\"spark1-6-149-3-usl2u26w\\\",\\\"bearing\\\":{\\\"width\\\":0.87,\\\"height\\\":1.13,\\\"stance\\\":\\\"leaning\\\",\\\"eyeSize\\\":1.05,\\\"eyeGap\\\":0.94,\\\"markingReach\\\":\\\"close\\\"},\\\"harmony\\\":{\\\"rule\\\":\\\"triad\\\",\\\"accent2\\\":\\\"hsl(295 69% 63%)\\\",\\\"valueKey\\\":\\\"bright\\\",\\\"valueShift\\\":4,\\\"glowShape\\\":\\\"halo\\\"},\\\"temper\\\":{\\\"expression\\\":\\\"calm\\\",\\\"energy\\\":\\\"even\\\",\\\"idleMotion\\\":\\\"twirl\\\"},\\\"quirk\\\":\\\"remembers the birthdays of stones\\\",\\\"habit\\\":\\\"a noon stretch\\\",\\\"growth\\\":{\\\"path\\\":\\\"long ember\\\",\\\"seasonLean\\\":\\\"summer\\\"},\\\"epithet\\\":\\\"the Long-Echo Kindler\\\"},\\\"voice\\\":{\\\"pitch\\\":\\\"middle\\\",\\\"pace\\\":\\\"even\\\",\\\"timbre\\\":\\\"warm\\\"},\\\"personality\\\":{\\\"humour\\\":\\\"wry\\\",\\\"leaning\\\":\\\"counts first\\\",\\\"curiosity\\\":\\\"people\\\",\\\"speechRhythm\\\":\\\"quick lines\\\",\\\"firstReach\\\":\\\"the stub\\\"},\\\"goods\\\":[{\\\"name\\\":\\\"other-good\\\",\\\"origin\\\":\\\"earned\\\"}],\\\"cards\\\":[],\\\"honours\\\":[],\\\"seal\\\":\\\"U8CE6\\\"}\"}";

async function accountAndSession(store, email) {
  const reg = await accountsCore.registerWithPassword(store, {
    email, password: "bench-password-1", adultConfirmed: true,
  }, NOW, SECRET);
  assert.equal(reg.ok, true);
  return reg;
}

test("the derivation port proves the Java-struck fixtures whole at the Gate", () => {
  for (const env of [DEVICE, HOME, OTHER]) {
    const payload = bridge.parsePaybackEnvelope(env);
    assert.ok(payload, "the fixture envelope parses and Gate-proves");
    assert.equal(bridge.buildPaybackEnvelope(payload), env,
      "the home rebuilds the envelope byte for byte as the app struck it");
  }
  const device = bridge.parsePaybackEnvelope(DEVICE);
  const home = bridge.parsePaybackEnvelope(HOME);
  assert.equal(device.record.seed, home.record.seed, "device and home fixtures are one Spark");
  const other = bridge.parsePaybackEnvelope(OTHER);
  assert.notEqual(other.record.seed, device.record.seed);
});

test("a tampered envelope is refused whole", () => {
  const tampered = DEVICE.replace("device-good", "device-goox");
  assert.equal(bridge.parsePaybackEnvelope(tampered), null);
  assert.equal(bridge.parsePaybackEnvelope("not json"), null);
  assert.equal(bridge.parsePaybackEnvelope('{"format":"payback-home-sync"}'), null);
});

test("the first round stores the envelope as it stands; the second unions home-side", async () => {
  const store = doubleStoreFactory();
  const { account } = await accountAndSession(store, "bridge-one@example.com");

  const first = await bridge.syncPaybackHome(store, account.id, HOME, NOW);
  assert.equal(first.ok, true);
  assert.equal(first.merged, false);
  assert.equal(first.record, HOME, "stored as it stands, byte for byte");
  assert.ok(first.report.fromDevice.includes("good:home-good"));

  const second = await bridge.syncPaybackHome(store, account.id, DEVICE, NOW + 1000);
  assert.equal(second.ok, true);
  assert.equal(second.merged, true);
  assert.ok(second.report.fromHome.includes("good:home-good"));
  assert.ok(second.report.fromHome.includes("rule:Home Only Classification"));
  assert.ok(second.report.fromDevice.includes("good:device-good"));
  assert.ok(second.report.fromDevice.includes("rule:Device Only Classification"));

  const union = bridge.parsePaybackEnvelope(second.record);
  assert.ok(union, "THE SPARK UPDATE GATE: the union record re-proves whole");
  const accounting = bridge.recordAccountFor(union.record);
  assert.ok(accounting.some((l) => l.includes("home-good")));
  assert.ok(accounting.some((l) => l.includes("device-good")));
  assert.ok(accounting.some((l) => l.includes("home-card")));
  assert.ok(union.rules.classifications.some((c) => c.name === "Home Only Classification"));
  assert.ok(union.rules.classifications.some((c) => c.name === "Device Only Classification"));

  const held = await store.getPaybackHome(account.id);
  assert.equal(held.text, second.record, "the home holds the union it answered");
});

test("another Spark is refused, and what stands is untouched", async () => {
  const store = doubleStoreFactory();
  const { account } = await accountAndSession(store, "bridge-two@example.com");
  await bridge.syncPaybackHome(store, account.id, DEVICE, NOW);
  const out = await bridge.syncPaybackHome(store, account.id, OTHER, NOW + 1000);
  assert.equal(out.ok, false);
  assert.equal(out.reason, "spark-record-other-spark");
  const held = await store.getPaybackHome(account.id);
  assert.equal(held.text, DEVICE, "the standing envelope stands exactly as it was");
});

test("a damaged standing envelope is refused and never overwritten", async () => {
  const store = doubleStoreFactory();
  const { account } = await accountAndSession(store, "bridge-three@example.com");
  await store.putPaybackHome({ accountId: account.id, seed: "x", text: HOME.replace("home-good", "home-goox"), updatedAt: NOW });
  const out = await bridge.syncPaybackHome(store, account.id, DEVICE, NOW + 1000);
  assert.equal(out.ok, false);
  assert.equal(out.reason, "payback-standing-damaged");
  const held = await store.getPaybackHome(account.id);
  assert.ok(held.text.includes("home-goox"), "the damaged standing envelope was not overwritten");
});

test("the carriage is the session alone: refusals, then a full round through the handler", async () => {
  const store = doubleStoreFactory();
  const reg = await accountAndSession(store, "bridge-four@example.com");

  const noSession = await bridge.handlePaybackSync(store,
    { session: null, record: DEVICE }, { sessionSecret: SECRET, nowMs: NOW });
  assert.equal(noSession.status, 401);
  const forged = await bridge.handlePaybackSync(store,
    { session: reg.session.slice(0, -2) + "xx", record: DEVICE }, { sessionSecret: SECRET, nowMs: NOW });
  assert.equal(forged.status, 401);

  const round = await bridge.handlePaybackSync(store,
    { session: reg.session, record: DEVICE }, { sessionSecret: SECRET, nowMs: NOW });
  assert.equal(round.status, 200);
  assert.equal(round.json.ok, true);
  assert.equal(round.json.merged, false);
  assert.equal(round.json.record, DEVICE);

  const other = await bridge.handlePaybackSync(store,
    { session: reg.session, record: OTHER }, { sessionSecret: SECRET, nowMs: NOW });
  assert.equal(other.status, 409);
  assert.equal(other.json.error, "spark-record-other-spark");

  const bad = await bridge.handlePaybackSync(store,
    { session: reg.session, record: DEVICE.replace("device-good", "device-goox") },
    { sessionSecret: SECRET, nowMs: NOW });
  assert.equal(bad.status, 400);
});

test("the PayBack seat is deleted with the account", async () => {
  const store = doubleStoreFactory();
  const reg = await accountAndSession(store, "bridge-five@example.com");
  await bridge.syncPaybackHome(store, reg.account.id, DEVICE, NOW);
  assert.ok(await store.getPaybackHome(reg.account.id));
  await accountsCore.endAccount(store, reg.account);
  assert.equal(await store.getPaybackHome(reg.account.id), null);
});
