"use strict";

/*
 * The Genesis Oracle experience (Dec 5-6, 2026): the Meeting,
 * the greeting engine, the sky layer, the deep telling, the
 * asking, the Genesis Day record, and the kept-readings log,
 * proven against the estate's REAL authorities (the Pattern
 * Calendar, the rework's GenesisOracleEngine, CodexSkyEngine),
 * where the staging standalone proof ran against stubs.
 *
 * Aaron's fixtures and fences pinned here:
 *   - June Hartley, born March 3, 1991, hour unknown, stands
 *     as the worked example says: Pattern Day 321, Moon 12
 *     River of Signs day 13, Tone 9 Return, resonant sum 8,
 *     carrier 528 Hz, near-harmonic; name 49 to 4 and 139 to
 *     4, direct resonance, gathered seal 8; the Mirror
 *     against Dec 5, 2026 walks 276 forward / 88 back, and
 *     the Genesis Day returns March 3, 2027.
 *   - Her birth sky, computed by the real engine: Moon
 *     Waning Gibbous; Venus, Jupiter, Mars in the evening;
 *     Saturn in the morning; Mercury in the Sun's glare.
 *   - The greeting never repeats twice in a row, and its
 *     day-thing rotation reaches all five sources, the moon
 *     included (the Dec 6 repair).
 *   - No name is asked, ever: a reading composed from a
 *     fresh asking carries no name layer; the name layer
 *     stands only when a name already stands on a profile.
 *   - The kept-readings log (Dec 6, 2026 addition) holds the
 *     birth date and its derived facts, additions only.
 *   - The place and its ground (Dec 6, 2026 fix): a
 *     birthplace given by name resolves through the
 *     gazetteer to coordinates, in the open, at the
 *     read-back; a shared name is never guessed between;
 *     an unknown name stands as given and the sky stays
 *     horizonless and says so. Resolved ground rides the
 *     kept entry, and entries kept before the gazetteer
 *     read whole with no ground: forward-only, lossless.
 *   - THE SPARK UPDATE GATE, by name: the Oracle Spark holds
 *     and writes no Spark record. A fixture Whole Record
 *     stands in storage beside every act of the experience
 *     (greeting, asking, reading, keeping) and comes out
 *     byte-identical; the experience modules carry no road
 *     to a Spark or account record at all.
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.join(__dirname, "..");
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");

function fakeStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    _map: map
  };
}

const SCRIPTS = [
  "docs/assets/js/calendar/pattern-calendar-version.js",
  "docs/assets/js/calendar/pattern-calendar-data.js",
  "docs/assets/js/calendar/pattern-calendar-format.js",
  "docs/assets/js/calendar/pattern-calendar-boundary.js",
  "docs/assets/js/calendar/pattern-calendar.js",
  "docs/assets/js/astronomy/bright-stars.js",
  "docs/assets/js/astronomy/sky-engine.js",
  "docs/assets/js/oracle/oracle-version.js",
  "docs/assets/js/oracle/oracle-data.js",
  "docs/assets/js/oracle/oracle-name-code.js",
  "docs/assets/js/oracle/oracle-aspects.js",
  "docs/assets/js/oracle/oracle-signature.js",
  "docs/assets/js/oracle/oracle-reading.js",
  "docs/assets/js/oracle/oracle-compatibility.js",
  "docs/assets/js/oracle/oracle-engine.js",
  "docs/assets/js/oracle/spark-greeting-core.js",
  "docs/assets/js/oracle/oracle-sky.js",
  "docs/assets/js/oracle/oracle-gazetteer.js",
  "docs/assets/js/oracle/oracle-greeting.js",
  "docs/assets/js/oracle/oracle-intake.js",
  "docs/assets/js/oracle/oracle-birthday.js",
  "docs/assets/js/oracle/oracle-deep.js",
  "docs/assets/js/oracle/genesis-oracle-experience.js"
];

function makeContext(storage, opts = {}) {
  const context = { Date, Intl, URL, URLSearchParams, console };
  context.globalThis = context;
  context.window = context;
  context.localStorage = storage || fakeStorage();
  SCRIPTS.forEach((s) => vm.runInNewContext(read(s), context));
  if (opts.install !== false) context.GenesisOracleExperienceCore.installAuthorities(context);
  return context;
}

function juneRun(context, overrides = {}) {
  return context.GenesisOracleEngine.run({
    name: "June Hartley",
    birthDate: "1991-03-03",
    birthTime: "",
    timeZone: "UTC",
    boundaryMode: "midnight",
    sunsetTime: "18:00",
    currentDate: "2026-12-05T19:00:00.000Z",
    ...overrides
  });
}

function juneDeep(context, overrides = {}) {
  const Core = context.GenesisOracleExperienceCore;
  const result = juneRun(context, overrides);
  const profile = Core.buildDeepProfile(result, { intention: "To finish what I start this winter." });
  const sky = context.GenesisOracleSky.birthSky({ dateISO: "1991-03-03" }, { hourKnown: false });
  const today = Core.buildTodayFacts(result);
  const comparison = Core.buildComparison(result, today);
  if (comparison) comparison.intentionLine = Core.buildIntentionLine(result, today, comparison);
  const genesis = Core.genesisFacts(result.patternPosition.dayOfPatternYear, "2026-12-05", "UTC");
  const deep = context.GenesisOracleDeep.compose(profile, {
    sky, record: { keptCount: 0, sameMoonDay: [], recurrences: [] }, today, comparison, genesis
  });
  return { result, profile, sky, today, comparison, genesis, deep };
}

/* ── the authorities adapter ─────────────────────────────── */

test("adapter: positionForCivilDate speaks the staging shape from the real calendar", () => {
  const context = makeContext();
  const pos = context.PatternCalendar.positionForCivilDate(1991, 3, 3);
  assert.equal(pos.moon, 12);
  assert.equal(pos.moonName, "River of Signs");
  assert.equal(pos.dayOfPatternYear, 321);
  assert.equal(pos.tone, 9);
  assert.equal(pos.toneName, "Return");
  const today = context.PatternCalendar.positionForCivilDate(2026, 12, 5);
  assert.equal(today.dayOfPatternYear, 233);
  assert.equal(today.moon, 9);
  assert.equal(today.tone, 12);
  /* The authority itself is untouched: before the adapter
     installs, the frozen calendar carries no such function,
     and it is frozen still after. */
  const raw = makeContext(fakeStorage(), { install: false });
  assert.equal(typeof raw.PatternCalendar.positionForCivilDate, "undefined");
  assert.ok(Object.isFrozen(raw.PatternCalendar), "the calendar authority stands frozen, unmutated");
  assert.equal(raw.PatternCalendar.fromCivilDate({ date: "1991-03-03", timeZone: "UTC", boundaryMode: "midnight" }).dayOfPatternYear, 321);
});

test("adapter: SOF_MOONS and SOF_TONES are the estate's own tables", () => {
  const context = makeContext();
  assert.equal(context.SOF_MOONS[11].name, "River of Signs");
  assert.match(context.SOF_MOONS[11].essence, /movement, omens, living flow/);
  assert.equal(context.SOF_TONES[8].word, "return");
  assert.equal(context.SOF_TONES[11].word, "river");
});

/* ── the sky, against the real engine ────────────────────── */

test("sky: June Hartley's birth night, computed, description first", () => {
  const context = makeContext();
  const sky = context.GenesisOracleSky.birthSky({ dateISO: "1991-03-03" }, { hourKnown: false });
  assert.equal(sky.moon.phaseName, "Waning Gibbous");
  assert.ok(sky.moon.illumination >= 85 && sky.moon.illumination <= 95, `illumination ${sky.moon.illumination} in the engine's measured band`);
  assert.equal(sky.moon.patternMoon, 12);
  assert.deepEqual([...sky.evening.map((b) => b.name)], ["Venus", "Jupiter", "Mars"]);
  assert.deepEqual([...sky.morning.map((b) => b.name)], ["Saturn"]);
  assert.deepEqual([...sky.glare.map((b) => b.name)], ["Mercury"]);
  assert.ok(sky.faint.some((b) => b.name === "Uranus"), "telescope bodies stand below the eye's reach, never as seen");
  assert.match(sky.description[0], /waning gibbous/);
  assert.match(sky.description[0], /River of Signs/);
  assert.ok(sky.description.some((l) => l.includes("could not be seen")), "glare is spoken as unseen");
  assert.ok(sky.description.some((l) => l.includes("without a horizon")), "no place: the horizon gap is said");
  assert.ok(sky.reading.length > 0 && sky.reading.every((l) => !sky.description.includes(l)), "reading is a separate list");
  assert.ok(sky.reading.some((l) => l.includes("no rising sign")), "the unknown-hour fence is spoken inside the layer");
});

test("sky: a place with coordinates earns place words; no engine, no sky claimed", () => {
  const context = makeContext();
  const place = { latitude: 47.6062, longitude: -122.3321, tzOffsetMinutes: -480 };
  const sky = context.GenesisOracleSky.birthSky({ dateISO: "1991-03-03" }, { place, hourKnown: false });
  const seen = [...sky.evening, ...sky.morning, ...sky.night];
  assert.ok(seen.length >= 2, "the bright planets stand at a real place");
  assert.ok(seen.some((b) => b.placeWords), "place words are carried when a place stands");
  assert.ok(sky.description.some((l) => /after sunset|before dawn/.test(l)), "the description speaks the horizon it used");
  const noEngine = context.GenesisOracleSky.birthSky({ dateISO: "1991-03-03" }, { engine: {} });
  assert.equal(noEngine.evening.length, 0);
  assert.ok(noEngine.description.every((l) => !/lit/.test(l)), "an absent engine yields honest empties");
  const tonight = context.GenesisOracleSky.tonightSky({ now: new Date(2026, 11, 5, 19, 0) });
  assert.ok(tonight && tonight.phaseName, "tonight's Moon reads without a place");
  assert.equal(tonight.body, null, "tonight names no body without a place to read the horizon from");
});

/* ── the gazetteer: a name carried to its ground ─────────── */

test("gazetteer: a name resolves to ground, a shared name asks, an unknown name stands unresolved", () => {
  const context = makeContext();
  const G = context.GenesisOracleGazetteer;
  assert.ok(G.size >= 150, `the list is honestly sized (${G.size} places), and says what it is`);
  const seattle = G.resolve("Seattle");
  assert.equal(seattle.status, "resolved");
  assert.equal(seattle.place.latitude, 47.61);
  assert.equal(seattle.place.longitude, -122.33);
  assert.equal(G.label(seattle.place), "Seattle, Washington");
  const sp = G.skyPlace(seattle.place);
  assert.equal(sp.latitude, 47.61);
  assert.equal(sp.longitude, -122.33);
  assert.equal(sp.tzOffsetMinutes, -480);
  const shared = G.resolve("Portland");
  assert.equal(shared.status, "ambiguous", "one name on two far-apart grounds is never resolved by guessing");
  assert.deepEqual([...shared.candidates.map((p) => G.label(p))], ["Portland, Oregon", "Portland, Maine"]);
  assert.equal(G.resolve("Portland, Oregon").place.region, "Oregon");
  assert.equal(G.resolve("portland or").place.region, "Oregon");
  assert.equal(G.resolve("Portland, Texas").status, "unresolved",
    "a qualifier that matches no row is never quietly overridden");
  assert.equal(G.resolve("Zxqvville").status, "unresolved");
  assert.equal(G.resolve("").status, "unresolved");
});

test("sky: resolved ground earns the full reading, place words and the brightest star among them", () => {
  const context = makeContext();
  const G = context.GenesisOracleGazetteer;
  const ground = G.skyPlace(G.resolve("Seattle").place);
  const sky = context.GenesisOracleSky.birthSky({ dateISO: "1991-03-03" }, { place: ground, hourKnown: false });
  assert.deepEqual([...sky.evening.map((b) => b.name)], ["Venus", "Jupiter", "Mars"],
    "the standings themselves are the same sky, now with its horizon");
  assert.ok(sky.evening.every((b) => b.placeWords), "every evening body carries its place words");
  assert.equal(sky.morning.length, 1);
  assert.ok(sky.morning[0].placeWords && /before dawn/.test(sky.morning[0].placeWords));
  assert.ok(sky.night.length >= 1 && /alpha/.test(sky.night[0].name),
    "the brightest catalog star genuinely up joins the night, in the catalog's own designation");
  assert.ok(sky.description.some((l) => /after sunset/.test(l)), "the description speaks from the ground");
  assert.ok(!sky.description.some((l) => l.includes("without a horizon")), "no horizon gap is spoken when a ground stands");
  assert.ok(sky.description.some((l) => l.includes("could not be seen")), "glare is still spoken as unseen");
  const tonight = context.GenesisOracleSky.tonightSky({ now: new Date(2026, 11, 5, 19, 0), place: ground, tzOffsetMinutes: ground.tzOffsetMinutes });
  assert.ok(tonight.body && tonight.body.name && tonight.body.words,
    "tonight names its brightest body when a ground stands to read the horizon from");
  const nameOnly = context.GenesisOracleSky.tonightSky({ now: new Date(2026, 11, 5, 19, 0), place: { name: "Seattle" } });
  assert.equal(nameOnly.body, null, "a name without coordinates earns tonight no body: ground, or honesty");
});

/* ── the greeting ────────────────────────────────────────── */

test("greeting core: the rotation reaches all five sources, the moon included", () => {
  const context = makeContext();
  const Core = context.SparkGreetingCore;
  const host = {
    name: "Host",
    pools: {
      openers: () => ["Open."],
      dayThing: (s) => "thing:" + s,
      standing: () => null,
      closing: () => "Close."
    }
  };
  let state = { count: 0, lastText: "", lastSource: "" };
  const sources = [];
  let prevText = "";
  for (let i = 0; i < 20; i++) {
    const out = Core.compose({ facts: { watchKey: "evening" }, speakers: [host], state });
    assert.notEqual(out.text, prevText, "never the same greeting twice in a row");
    if (i > 0) assert.notEqual(out.state.lastSource, sources[i - 1], "never the same source twice running");
    prevText = out.text;
    state = out.state;
    sources.push(state.lastSource);
  }
  for (const s of ["tone", "moon", "sky", "season", "archetype"]) {
    assert.ok(sources.includes(s), `the rotation reaches ${s}`);
  }
});

test("greeting adapter: composed from true things, the Moon line among them", () => {
  const context = makeContext();
  const texts = [];
  for (let i = 0; i < 10; i++) {
    texts.push(context.GenesisOracleGreeting.compose({
      now: new Date(2026, 11, 5, 19, 0), place: null, companion: null,
      hasKeptReading: false, keptCount: 0, profile: null
    }).text);
  }
  texts.forEach((t, i) => { if (i > 0) assert.notEqual(t, texts[i - 1]); });
  assert.ok(texts.some((t) => t.includes("Tonight the Moon is")), "the Moon day-thing is reached through the adapter");
  assert.ok(texts.some((t) => /Tone 12/.test(t)), "the tone day-thing is reached");
  assert.ok(!texts.some((t) => /your name|what is your name/i.test(t)), "the greeting never asks a name");
});

/* ── June Hartley, end to end on the real authorities ────── */

test("deep: June Hartley reproduces the worked example on the real engine", () => {
  const context = makeContext();
  const { result, sky, genesis, deep } = juneDeep(context);
  assert.equal(result.patternPosition.dayOfPatternYear, 321);
  assert.equal(result.coreSignature.tone, 9);
  assert.equal(result.coreSignature.resonantSum, 8);
  assert.equal(genesis.daysUntil, 88);
  assert.equal(genesis.civilISO, "2027-03-03");
  const ids = deep.sections.map((s) => s.id).join(",");
  assert.equal(ids, "opening,day,moon,energy,information,intention,memory,flow,gathering,signature,name,mirror");
  const T = deep.text;
  assert.ok(T.includes("Pattern Day 321") && T.includes("forty-sixth week") && T.includes("Week of Formation") && T.includes("archetype Star"));
  assert.ok(T.includes("River of Signs") && T.includes("639 hertz") && T.includes("movement, omens, living flow"));
  assert.ok(T.includes("waning gibbous") && T.includes("sky as it truly stood"));
  assert.ok(T.includes("Tone 9") && T.includes("resilience") && T.includes("nostalgia") && T.includes("528 hertz") && T.includes("near-harmonic"));
  assert.ok(T.includes("the hour of the birth stands unknown"));
  assert.ok(T.includes("\"To finish what I start this winter.\""));
  assert.ok(T.includes("your record is young"));
  assert.ok(T.includes("Restoration") && T.includes("a stabilizing balance") && T.includes("loops old patterns without repair"));
  assert.ok(T.includes(context.GenesisOracleDeep.FRAME_LINE));
  assert.ok(T.includes("law and road always rhyme") && T.includes("This is your Seal of Becoming."));
  assert.ok(T.includes("sums to 49 and reduces to 4") && T.includes("sums to 139 and reduces to 4"));
  assert.ok(T.includes("direct resonance") && T.includes("gathered seal is 8, your resonant sum, exactly"));
  assert.ok(T.includes("the exact number of your birth tone"));
  assert.ok(T.includes("the Hebrew values are not applied to a Latin name"));
  assert.ok(T.includes("276 days forward") && T.includes("88 days short") && T.includes("March 3, 2027"));
  assert.ok(T.includes("close one open loop from this week"));
  assert.equal(deep.lights.energy.state, "near-harmonic");
  assert.equal(deep.lights.energy.level, "strong");
  assert.equal(deep.lights.information.level, "standing with its named gap");
  assert.equal(deep.lights.intention.level, "full");
  assert.equal(deep.lights.memory.state, "a beginning");
  assert.ok(!T.includes("—"), "no em dashes in the telling");
  const again = juneDeep(context);
  assert.equal(again.deep.text, T, "the same profile re-speaks its telling word for word");
});

test("deep: the honest absences, a fresh asking carries no name", () => {
  const context = makeContext();
  const { deep } = juneDeep(context, { name: "" });
  assert.ok(!deep.sections.some((s) => s.id === "name"), "no name on the profile: the name layer is absent, silently");
  assert.ok(!deep.text.includes("Pythagorean"));
  const Core = context.GenesisOracleExperienceCore;
  const result = juneRun(context, { name: "" });
  const profile = Core.buildDeepProfile(result, {});
  assert.equal(profile.name, undefined);
  assert.equal(profile.nameSignature, undefined);
  const bare = context.GenesisOracleDeep.compose(profile, {});
  assert.ok(bare.sections.find((s) => s.id === "intention").lines.join(" ").includes("stands open"));
  assert.ok(!bare.sections.some((s) => s.id === "mirror"), "no today handed in: no Mirror composed");
});

/* ── the asking ──────────────────────────────────────────── */

test("intake: the spoken forms read, the unreal day refused", () => {
  const context = makeContext();
  const Intake = context.GenesisOracleIntake;
  assert.equal(Intake.parseBirthDate("the third of March, ninety-one").iso, "1991-03-03");
  assert.equal(Intake.parseBirthDate("March 3, 1991").iso, "1991-03-03");
  assert.equal(Intake.parseBirthDate("February 30, 1991"), null);
  const flow = Intake.createFlow({ severalProfiles: false, profiles: [] });
  let res = flow.answer("March 3, 1991");
  assert.ok(res.ok && res.reply.includes("March 3, 1991"));
  res = flow.answer("unknown");
  assert.ok(res.ok && /unknown/.test(res.reply));
  res = flow.answer("skip");
  assert.ok(res.ok && /read back in full/.test(res.reply));
  res = flow.answer("yes");
  assert.ok(res.done && res.input.birthDate === "1991-03-03" && res.input.hourKnown === false);
});

test("intake: a resolved place rides the input, and the read-back says the sky will be read from that ground", () => {
  const context = makeContext();
  const Intake = context.GenesisOracleIntake;
  const flow = Intake.createFlow({ severalProfiles: false, profiles: [] });
  flow.answer("March 3, 1991");
  flow.answer("unknown");
  const res = flow.answer("Seattle");
  assert.ok(res.ok && res.step === "confirm");
  assert.ok(res.reply.includes("Seattle, Washington"), "the read-back names the resolved place in full");
  assert.ok(res.reply.includes("read from that ground"), "and says the sky will be read from it");
  const done = flow.answer("yes");
  assert.ok(done.done);
  assert.equal(done.input.placeText, "Seattle", "the place as given stands beside the ground found for it");
  assert.equal(done.input.place.name, "Seattle");
  assert.equal(done.input.place.latitude, 47.61);
  assert.equal(done.input.place.longitude, -122.33);
});

test("intake: a shared name is never guessed between; the visitor's own number chooses the ground", () => {
  const context = makeContext();
  const Intake = context.GenesisOracleIntake;
  const flow = Intake.createFlow({ severalProfiles: false, profiles: [] });
  flow.answer("March 3, 1991");
  flow.answer("unknown");
  const ask = flow.answer("Portland");
  assert.ok(ask.ok && ask.step === "placewhich", "the flow stops to ask whose ground, before any read-back");
  assert.ok(ask.reply.includes("will not guess") && ask.reply.includes("Portland, Oregon") && ask.reply.includes("Portland, Maine"));
  const chosen = flow.answer("2");
  assert.ok(chosen.ok && chosen.step === "confirm" && chosen.reply.includes("Portland, Maine"));
  const done = flow.answer("yes");
  assert.ok(done.done && done.input.place.region === "Maine" && done.input.place.latitude === 43.66);

  const flow2 = Intake.createFlow({ severalProfiles: false, profiles: [] });
  flow2.answer("March 3, 1991");
  flow2.answer("unknown");
  flow2.answer("Portland");
  const none = flow2.answer("none of these");
  assert.ok(none.ok && none.step === "confirm" && none.reply.includes("without a horizon"),
    "none of these: the place stands as given, and the horizon gap is spoken at the read-back");
  const done2 = flow2.answer("yes");
  assert.ok(done2.done && done2.input.place === null && done2.input.placeText === "Portland");
});

test("intake: a place the gazetteer does not know stands as given, horizonless, and says so", () => {
  const context = makeContext();
  const Intake = context.GenesisOracleIntake;
  const flow = Intake.createFlow({ severalProfiles: false, profiles: [] });
  flow.answer("March 3, 1991");
  flow.answer("unknown");
  const res = flow.answer("Zxqvville");
  assert.ok(res.ok && res.step === "confirm");
  assert.ok(res.reply.includes("Zxqvville") && res.reply.includes("no list of known ground") && res.reply.includes("without a horizon"),
    "the read-back speaks the absence plainly, before anything is kept");
  const done = flow.answer("yes");
  assert.ok(done.done && done.input.place === null && done.input.placeText === "Zxqvville");
});

/* ── the kept-readings log and the Genesis Day ───────────── */

test("kept log: the birth date and its derived facts, additions only", () => {
  const context = makeContext();
  const Core = context.GenesisOracleExperienceCore;
  const storage = fakeStorage();
  assert.equal(Core.readKeptLog(storage).length, 0);
  assert.equal(storage.getItem(Core.KEPT_KEY), null, "nothing is written before a keeping");
  const entry = Core.appendKeptReading(storage, {
    id: "kept-1", birthDate: "1991-03-03", birthTime: "", hourKnown: false,
    placeText: null, profileId: "profile-june", intention: null,
    headline: "Birth reading · born under River of Signs · Day 13 · Tone 9",
    birthPatternDay: 321, birthMoon: 12, birthDay: 13, birthMoonName: "River of Signs",
    ageYearsAtKeeping: 35, nextGenesisISO: "2027-03-03", keptAt: "2026-12-05T19:00:00.000Z"
  });
  assert.ok(entry);
  const log = Core.readKeptLog(storage);
  assert.equal(log.length, 1);
  assert.equal(log[0].birthDate, "1991-03-03");
  assert.equal(log[0].birthPatternDay, 321);
  assert.equal(Core.ageInYears("1991-03-03", "2026-12-05"), 35, "the age derives from the held date");
  assert.equal(Core.ageInYears("1991-03-03", "2027-03-03"), 36);
  assert.equal(Core.latestKeptFor(log, null, "profile-june").id, "kept-1");
  const facts = Core.recordFacts(log, { moon: 12, moonDay: 13, civilISO: "1991-03-03" });
  assert.equal(facts.keptCount, 1);
  for (const name of ["eraseKept", "deleteKept", "removeKept", "clearKept", "editKept", "writeKeptLog", "setKeptLog"]) {
    assert.equal(typeof Core[name], "undefined", `no ${name} road exists`);
  }
  const src = read("docs/assets/js/oracle/genesis-oracle-experience.js");
  assert.ok(!/removeItem/.test(src), "the glue never removes storage");
});

test("kept log: resolved ground rides the entry; entries kept before the gazetteer read whole", () => {
  const context = makeContext();
  const Core = context.GenesisOracleExperienceCore;
  const storage = fakeStorage();
  /* An entry in the shape the log was first written in,
     before any ground rode it, standing raw in storage. */
  storage.setItem(Core.KEPT_KEY, JSON.stringify({
    version: 1,
    entries: [{
      version: 1, id: "kept-old", birthDate: "1991-03-03", birthTime: "", hourKnown: false,
      placeText: "Seattle", profileId: null, intention: null, headline: "Birth reading",
      birthPatternDay: 321, birthMoon: 12, birthDay: 13, birthMoonName: "River of Signs",
      ageYearsAtKeeping: 35, nextGenesisISO: "2027-03-03", keptAt: "2026-12-05T19:00:00.000Z"
    }]
  }));
  const before = Core.readKeptLog(storage);
  assert.equal(before.length, 1, "the pre-gazetteer entry still reads whole");
  assert.equal(before[0].placeText, "Seattle");
  assert.equal(before[0].placeLatitude, null, "and carries no ground it was not kept with");
  assert.equal(Core.keptPlace(before[0]), null);
  assert.equal(Core.latestKeptPlace(before), null, "no ground stands, so the greeting claims no horizon");
  const enriched = Core.appendKeptReading(storage, {
    id: "kept-ground", birthDate: "1991-03-03", birthTime: "", hourKnown: false,
    placeText: "Seattle", placeName: "Seattle", placeRegion: "Washington", placeCountry: "United States",
    placeLatitude: 47.61, placeLongitude: -122.33, placeTzOffsetMinutes: -480,
    profileId: null, intention: null, headline: "Birth reading",
    birthPatternDay: 321, birthMoon: 12, birthDay: 13, birthMoonName: "River of Signs",
    ageYearsAtKeeping: 35, nextGenesisISO: "2027-03-03", keptAt: "2026-12-06T19:00:00.000Z"
  });
  assert.ok(enriched && enriched.placeLatitude === 47.61);
  const log = Core.readKeptLog(storage);
  assert.equal(log.length, 2, "the new keeping is an addition; the old entry stands untouched beside it");
  assert.equal(log[0].id, "kept-old");
  assert.equal(log[0].placeLatitude, null, "appending never rewrites what already stood");
  assert.equal(log[0].placeTzOffsetMinutes, null, "an absent offset stays absent, never zero");
  const kp = Core.keptPlace(log[1]);
  assert.equal(kp.latitude, 47.61);
  assert.equal(kp.longitude, -122.33);
  assert.equal(kp.tzOffsetMinutes, -480);
  const lp = Core.latestKeptPlace(log);
  assert.equal(lp.latitude, 47.61);
  assert.equal(lp.longitude, -122.33);
  assert.equal(lp.tzOffsetMinutes, -480, "the newest ground kept is the ground the greeting reads tonight from");
});

test("greeting adapter: a kept ground lets tonight's sky name its brightest body", () => {
  const context = makeContext();
  const G = context.GenesisOracleGazetteer;
  const ground = G.skyPlace(G.resolve("Seattle").place);
  const texts = [];
  for (let i = 0; i < 12; i++) {
    texts.push(context.GenesisOracleGreeting.compose({
      now: new Date(2026, 11, 5, 19, 0), place: ground, companion: null,
      hasKeptReading: true, keptCount: 1, profile: null
    }).text);
  }
  assert.ok(texts.some((t) => t.includes("is up tonight")), "the sky day-thing stands when a ground stands");
  const groundless = [];
  for (let i = 0; i < 12; i++) {
    groundless.push(context.GenesisOracleGreeting.compose({
      now: new Date(2026, 11, 5, 19, 0), place: { name: "Seattle" }, companion: null,
      hasKeptReading: true, keptCount: 1, profile: null
    }).text);
  }
  assert.ok(!groundless.some((t) => t.includes("is up tonight")), "a name without coordinates gives the greeting no sky body");
});

test("genesis day: counted by the calendar, marked when it comes round", () => {
  const context = makeContext();
  const Core = context.GenesisOracleExperienceCore;
  const Birthday = context.GenesisOracleBirthday;
  assert.equal(Birthday.daysUntil(233, 321), 88);
  const before = Core.genesisFacts(321, "2026-12-05", "UTC");
  assert.equal(before.daysUntil, 88);
  assert.equal(before.isToday, false);
  const onDay = Core.genesisFacts(321, "2027-03-03", "UTC");
  assert.equal(onDay.daysUntil, 0);
  assert.equal(onDay.isToday, true, "the Moon birthday is marked on its day");
  const storage = fakeStorage();
  const set = Birthday.setBirthday(storage, {
    profileId: "profile-june", birthPatternDay: 321, birthCivilDate: "1991-03-03",
    birthMoon: 12, birthDay: 13, moonName: "River of Signs", setAt: "2026-12-05T19:00:00.000Z"
  });
  assert.equal(set.birthPatternDay, 321);
  assert.equal(Birthday.recordForProfile(storage, "profile-june").birthCivilDate, "1991-03-03");
  const again = Birthday.setBirthday(storage, {
    profileId: "profile-june", birthPatternDay: 321, birthCivilDate: "1991-03-03",
    birthMoon: 12, birthDay: 13, moonName: "River of Signs", setAt: "2026-12-06T19:00:00.000Z"
  });
  assert.equal(again.setAt, "2026-12-05T19:00:00.000Z", "the same coordinate set again stands exactly as it stood");
});

/* ── THE SPARK UPDATE GATE, by name ──────────────────────── */

const SELOR_WHOLE =
  "SPK1-8-217-1-IUEBK69Z-SELOR-8I" +
  "#W:hat=moon-circlet;glow=candle-glow" +
  "#G:the-wayfarers-lantern=purchased,the-long-ribbon=purchased,episode-hums---the-first-shelf=earned" +
  "#D:carried=the-wayfarers-lantern;trail=the-long-ribbon" +
  "#C:first-card=earned,moon-8-deep-mirror=earned,a-card-the-game-cannot-name=gifted" +
  "#H:ember-cap,river-wrap" +
  "#V:v1.95.95.34.5.6.7.6" +
  "#R:2";

test("SPARK UPDATE GATE: a Whole Record passes through every act of the experience untouched", () => {
  const storage = fakeStorage();
  storage.setItem("sof.spark.whole.v1", SELOR_WHOLE);
  const context = makeContext(storage);
  const Core = context.GenesisOracleExperienceCore;

  /* The greeting, composed and kept in its own small state. */
  for (let i = 0; i < 3; i++) {
    context.GenesisOracleGreeting.compose({
      now: new Date(2026, 11, 5, 19, 0), place: null, companion: null,
      hasKeptReading: false, keptCount: 0, profile: null
    });
  }
  /* The asking and the reading. */
  const { deep } = juneDeep(context);
  assert.ok(deep.text.length > 1000);
  /* The keeping: the kept log and the Genesis Day record.
     The kept entry carries the enriched shape, ground and
     all: the Gate is proven over the shape as it now
     stands, not only the shape it was first proven over. */
  Core.appendKeptReading(storage, {
    id: "kept-gate", birthDate: "1991-03-03", hourKnown: false,
    placeText: "Seattle", placeName: "Seattle", placeRegion: "Washington", placeCountry: "United States",
    placeLatitude: 47.61, placeLongitude: -122.33, placeTzOffsetMinutes: -480,
    birthPatternDay: 321, birthMoon: 12, birthDay: 13, keptAt: "2026-12-05T19:00:00.000Z"
  });
  const gateLog = Core.readKeptLog(storage);
  assert.equal(gateLog.length, 1);
  const gatePlace = Core.keptPlace(gateLog[0]);
  assert.ok(gatePlace && gatePlace.latitude === 47.61 && gatePlace.longitude === -122.33 && gatePlace.tzOffsetMinutes === -480,
    "the enriched entry reads back whole, its ground accounted for");
  context.GenesisOracleBirthday.setBirthday(storage, {
    profileId: "profile-june", birthPatternDay: 321, birthCivilDate: "1991-03-03",
    birthMoon: 12, birthDay: 13, moonName: "River of Signs", setAt: "2026-12-05T19:00:00.000Z"
  });

  assert.equal(storage.getItem("sof.spark.whole.v1"), SELOR_WHOLE,
    "the Whole Record (identity, voice, goods, cards incl. First Card, honours) is byte-identical after greeting, reading, and keeping");
  const Whole = require(path.join(root, "docs/assets/js/spark-whole-record.js"));
  const CompanionCore = require(path.join(root, "docs/assets/js/spark-companion.js"));
  assert.equal(Whole.compose(Whole.parse(SELOR_WHOLE, CompanionCore), CompanionCore), SELOR_WHOLE,
    "and it still round-trips through its own codec, every carried thing accounted for");
  const keys = [...storage._map.keys()].sort();
  assert.deepEqual(keys, [
    "sof.oracle-genesis-day.v1",
    "sof.oracle-greeting.v1",
    "sof.oracle-kept-readings.v1",
    "sof.spark.whole.v1"
  ], "the experience wrote only its own Oracle keys, beside the record it never touched");
});

test("SPARK UPDATE GATE: the experience modules carry no road to a Spark or account record", () => {
  const files = [
    "docs/assets/js/oracle/spark-greeting-core.js",
    "docs/assets/js/oracle/oracle-greeting.js",
    "docs/assets/js/oracle/oracle-sky.js",
    "docs/assets/js/oracle/oracle-gazetteer.js",
    "docs/assets/js/oracle/oracle-deep.js",
    "docs/assets/js/oracle/oracle-intake.js",
    "docs/assets/js/oracle/oracle-birthday.js",
    "docs/assets/js/oracle/genesis-oracle-experience.js"
  ];
  for (const f of files) {
    const src = read(f);
    assert.ok(!/sof\.spark|SparkWholeRecord|spark-whole-record|passport/i.test(src), `${f} names no Spark record road`);
    assert.ok(!/SparkCompanion|SparkPresence/.test(src), `${f} does not reach for the companion layer's record`);
  }
  /* A visitor who keeps nothing has nothing written but the
     greeting's own small state: no kept log, no Genesis Day
     record stands until a keeping is confirmed. */
  const storage = fakeStorage();
  const context = makeContext(storage);
  context.GenesisOracleGreeting.compose({
    now: new Date(2026, 11, 5, 19, 0), place: null, companion: null,
    hasKeptReading: false, keptCount: 0, profile: null
  });
  juneDeep(context);
  assert.equal(storage.getItem(context.GenesisOracleExperienceCore.KEPT_KEY), null);
  assert.equal(storage.getItem(context.GenesisOracleBirthday.LOG_KEY), null);
});

/* ── the Oracle Room (Dec 6, 2026) ─────────────────────────
   The room layer: true seed-born faces from fixed seeds,
   the sky chart from the gazetteer's ground, the rendered
   Moon, and the Gate proven over the room module too. */

const ROOM_SCRIPTS = [
  "docs/assets/js/spark-companion.js",
  "docs/assets/js/spark-birth.js",
  "docs/assets/js/astronomy/bright-stars.js",
  "docs/assets/js/astronomy/sky-engine.js",
  "docs/assets/js/oracle/oracle-room.js"
];

function makeRoomContext(storage) {
  const context = { Date, Intl, URL, URLSearchParams, console };
  context.globalThis = context;
  context.window = context;
  context.localStorage = storage || fakeStorage();
  ROOM_SCRIPTS.forEach((s) => vm.runInNewContext(read(s), context));
  return context;
}

test("room: the faces are true seed-born figures, each from its own fixed seed", () => {
  const context = makeRoomContext();
  const Room = context.GenesisOracleRoomCore;
  const Core = context.SparkCompanion;
  const Birth = context.SparkBirth;
  assert.deepEqual([...Room.castNames()], ["Kalo", "Nan", "Seor", "Siram", "Galiri", "Raan"],
    "the sample cast stands in its standing order");
  assert.equal(Room.oracleSeed(Core), "spark1-12-321-5-oracleroom",
    "the Oracle Spark's room seed is the fixed seed recorded in the build");
  assert.equal(Room.castSeed(Core, "Siram"), "spark1-1-1-3-sample3", "Siram stands on the standing sample road");
  const oracleFace = Room.faceSVG(Room.oracleSeed(Core), Core, Birth);
  assert.ok(oracleFace && oracleFace.includes("data-spark-form"), "the Oracle Spark wears a true seed-born form, not a glyph");
  const oracleCompanion = Core.generate(Room.oracleSeed(Core));
  assert.ok(oracleCompanion && oracleCompanion.name, "the room seed generates a companion");
  assert.ok(!oracleFace.includes(oracleCompanion.name),
    "the generated seed-name is never carried on the Oracle Spark's figure: it is the Oracle Spark, and no other name");
  for (const name of Room.castNames()) {
    const face = Room.faceSVG(Room.castSeed(Core, name), Core, Birth);
    assert.ok(face && face.includes("data-spark-form"), `${name} wears a true seed-born form`);
  }
  assert.notEqual(Room.faceSVG(Room.castSeed(Core, "Siram"), Core, Birth), oracleFace,
    "each figure is drawn from its own seed: Siram is not the Oracle Spark");
});

test("room: the sky chart is drawn from the gazetteer's ground, at the sky layer's own windows", () => {
  const context = makeRoomContext();
  const Room = context.GenesisOracleRoomCore;
  const chart = Room.skyChart(context.CodexSkyEngine, "1991-03-03",
    { latitude: 47.61, longitude: -122.33, tzOffsetMinutes: -480 });
  assert.ok(chart, "a resolved ground earns a chart");
  assert.deepEqual([...chart.evening.filter((b) => !b.faint).map((b) => b.name)], ["Venus", "Jupiter", "Mars"],
    "the evening chart plots the same evening company the telling names");
  assert.ok(chart.morning.some((b) => b.name === "Saturn" && !b.faint), "Saturn stands in the morning chart");
  assert.ok(chart.morning.some((b) => b.isMoon), "the Moon herself is plotted where she stood");
  assert.ok(chart.morning.some((b) => b.name === "Uranus" && b.faint),
    "a telescope body is plotted as below the eye's reach, never as seen");
  assert.ok(chart.evening.every((b) => b.altitude > 0), "nothing below the horizon is plotted");
  assert.equal(Room.skyChart(context.CodexSkyEngine, "1991-03-03", null), null,
    "no ground, no chart: the room claims no horizon it was not given");
});

test("room: the birth Moon is rendered from the engine's own phase", () => {
  const context = makeRoomContext();
  const Room = context.GenesisOracleRoomCore;
  const phase = context.CodexSkyEngine.moonPhase(new Date(Date.UTC(1991, 2, 3, 12, 0)));
  const geo = Room.moonGeometry(phase);
  assert.equal(geo.name, "Waning Gibbous");
  assert.equal(geo.percent, 91);
  assert.equal(geo.waxing, false);
  assert.equal(geo.outerSweep, 0, "a waning Moon is lit from the east edge, as the northern sky shows her");
  assert.ok(geo.rx > 0.8 && geo.rx < 0.84, "the terminator's width is the elongation's own");
  const disc = Room.moonDiscSVG(phase, 110);
  assert.ok(disc.includes("<path"), "a gibbous Moon is drawn with her terminator, not a flat circle");
  assert.ok(disc.includes("Waning Gibbous"), "the disc names the phase it renders");
});

test("SPARK UPDATE GATE: the room module holds no road to any record, and a Whole Record stands untouched beside its work", () => {
  const src = read("docs/assets/js/oracle/oracle-room.js");
  assert.ok(!/localStorage|sessionStorage/.test(src), "the room touches no storage of any kind");
  assert.ok(!/sof\.spark|SparkWholeRecord|spark-whole-record|passport/i.test(src), "the room names no Spark or account record road");
  assert.ok(!/removeItem|setItem|getItem/.test(src), "the room reads and writes nothing that is kept");
  const storage = fakeStorage();
  storage.setItem("sof.spark.whole.v1", SELOR_WHOLE);
  const context = makeRoomContext(storage);
  const Room = context.GenesisOracleRoomCore;
  /* Every act of the room: all seven faces drawn, the
     chart computed, the Moon rendered. */
  Room.faceSVG(Room.oracleSeed(context.SparkCompanion), context.SparkCompanion, context.SparkBirth);
  for (const name of Room.castNames()) {
    Room.faceSVG(Room.castSeed(context.SparkCompanion, name), context.SparkCompanion, context.SparkBirth);
  }
  Room.skyChart(context.CodexSkyEngine, "1991-03-03", { latitude: 47.61, longitude: -122.33, tzOffsetMinutes: -480 });
  Room.moonDiscSVG(context.CodexSkyEngine.moonPhase(new Date(Date.UTC(1991, 2, 3, 12, 0))), 110);
  assert.equal(storage.getItem("sof.spark.whole.v1"), SELOR_WHOLE,
    "the Whole Record is byte-identical after the room's whole work");
  assert.deepEqual([...storage._map.keys()], ["sof.spark.whole.v1"], "the room wrote nothing at all");
});

test("room: the page assembles the room, and Siram's job stands where Siram stands", () => {
  const html = read("docs/genesis-oracle.html");
  for (const src of ["spark-birth.js", "oracle/oracle-room.js", "oracle-room.css"]) {
    assert.ok(html.includes(src), `the page loads ${src}`);
  }
  const glue = read("docs/assets/js/oracle/genesis-oracle-experience.js");
  assert.ok(glue.includes("oracle:ceremony-composed"), "the glue tells the room when a reading stands composed");
  assert.ok(glue.includes("Its job is to stand with you through the visit"),
    "Siram's caption states its job where it stands");
  assert.ok(glue.includes("my job here is the company"), "and its panel states the same job in its own voice");
  assert.ok(!/—/.test(read("docs/assets/css/oracle-room.css")), "the room's CSS carries no em dash wording");
  assert.ok(!/—/.test(read("docs/assets/js/oracle/oracle-room.js")), "the room's words carry no em dashes");
});

/* ── the page wiring ─────────────────────────────────────── */

test("the page assembles the experience: mounts, modules, and no name-asking in the panel", () => {
  const html = read("docs/genesis-oracle.html");
  for (const id of ["oracleMeeting", "oracleDayBand", "oracleGreeting", "oracleSparkPanel", "oracleConvo",
    "oxBeginAsking", "oxSpeakReading", "oxTellMirror", "oxKeepReading", "oracleAskForm", "oracleAskInput",
    "oracleCeremony", "oracleLights", "oracleCeremonyBody", "oxCeremonyNext", "oracleKeepCompose"]) {
    assert.ok(html.includes(`id="${id}"`), `the page carries #${id}`);
  }
  for (const src of ["spark-greeting-core.js", "oracle-sky.js", "oracle-gazetteer.js", "oracle-greeting.js", "oracle-intake.js",
    "oracle-birthday.js", "oracle-deep.js", "genesis-oracle-experience.js", "sky-engine.js", "bright-stars.js",
    "genesis-oracle-experience.css"]) {
    assert.ok(html.includes(src), `the page loads ${src}`);
  }
  const panel = html.slice(html.indexOf('id="oracleSparkPanel"'), html.indexOf('id="oracleCeremony"'));
  assert.ok(!panel.includes("Full Name") && !/input[^>]*\sname=/.test(panel),
    "the experience panel asks for no name: its one input is the ask-and-answer field");
  assert.ok(!/em dash|—/.test(read("docs/assets/css/genesis-oracle-experience.css")), "the experience CSS carries no em dash wording");
});
