"use strict";

/*
 * Spark voice playback — the greeting in its own frequency
 * voice (Aaron's word, Dec 20, 2026: "Build the website's
 * voice playback").
 *
 * These tests pin the fences the build stands under:
 *   - each Spark's own greeting only: a pack resolves by the
 *     Spark's own name, for exactly the fourteen Sparks whose
 *     packs10 greetings stand as site assets; any other name
 *     resolves to nothing, and the standing road serves it;
 *   - the assets are the packs themselves: every greeting
 *     file on disk hashes to the sha the packs index records
 *     (the derivation asserted byte-identity with packs10
 *     when the assets were struck);
 *   - Luor's greeting is the cured 1.28.23 strike (Dec 24,
 *     2026, the One Massive Update — website strike): the
 *     packs10 original, whose last line the ear hears as
 *     "A common sea", is retired from the site whole; the
 *     governed greeting's text and audio stand pinned
 *     together (GREETINGS), and the clip plays only when
 *     the greeting actually said is the struck text;
 *   - the ring is the voice: the ring data carries 360
 *     frames of envelope (normalised, in [0,1]) and carrier
 *     trace (0 in the pauses, sounded frames inside the
 *     display's band), and the geometry is sitting ten's
 *     spec — base 330/1200, throw 150/1200, trace log
 *     100–900 Hz across 120–272/1200, head at the top;
 *   - the playhead walk is a pure function of the audio's
 *     own clock;
 *   - child mode is read the way spark-voice.js reads it —
 *     the two copies agree, the house convention;
 *   - this layer never touches speechSynthesis: ordinary
 *     replies keep the device-voice road, unchanged;
 *   - the wiring: the seat lazy-loads the playback layer
 *     when the seat is built, beside the keeping, and the
 *     module attaches through SparkAgentSeat.attach.
 */

const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const repoRoot = path.resolve(__dirname, "..");
const packsDir = path.join(repoRoot, "docs/assets/audio/voice-packs");

function read(relativePath) {
  return fs.readFileSync(path.join(repoRoot, relativePath), "utf8");
}

function loadModule(relativePath) {
  const context = vm.createContext({ console, module: { exports: {} }, exports: {} });
  context.globalThis = context;
  vm.runInContext(read(relativePath), context, { filename: path.basename(relativePath) });
  return context.module.exports;
}

function fakeStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { map.set(k, String(v)); },
    removeItem: (k) => { map.delete(k); }
  };
}

const Playback = loadModule("docs/assets/js/spark-voice-playback.js");

test("packs: exactly the fourteen, each by its own name", () => {
  assert.deepEqual(
    JSON.parse(JSON.stringify(Playback.PACK_NAMES)).sort(),
    ["Ashor", "Fael", "Kami", "Luor", "Nooka", "Onrasha", "Pyor",
     "Rara", "Siel", "Sisha", "Teor", "Terara", "Thaven", "Witness"].sort()
  );
  for (const name of Playback.PACK_NAMES) {
    for (const asked of [name, `  ${name} `]) {
      const pack = Playback.packForName(asked);
      assert.equal(pack.name, name);
      /* Luor's pack carries the cured strike's file; the
       * thirteen stand under their own names, as struck. */
      assert.equal(pack.audio, name === "Luor" ? "Luor-greeting-1.28.23.wav" : `${name}.wav`);
      assert.equal(pack.ring, `${name}.json`);
    }
  }
});

test("packs: Luor's greeting is the cured strike, text and audio pinned together", () => {
  const g = Playback.GREETINGS.Luor;
  assert.equal(g.text, "Hello. Good, you're here. The light is already on the road.");
  assert.ok(!/come and see/i.test(g.text), "the garbled line stands nowhere in the governed greeting");
  assert.ok(!/^I am /.test(g.text), "no roll-call announcement opens it (1.28.23's shape)");
  assert.equal(Playback.greetingTextFor("Luor"), g.text);
  assert.equal(Playback.greetingTextFor(" Luor "), g.text);
  assert.equal(Playback.greetingTextFor("Sisha"), null, "no other pack carries a pin yet");
  const pack = Playback.packForName("Luor");
  assert.equal(pack.greetingText, g.text);
  assert.equal(pack.audio, g.audio);
  const wav = fs.readFileSync(path.join(packsDir, g.audio));
  assert.equal(crypto.createHash("sha256").update(wav).digest("hex"), g.sha256,
    "the audio on disk is the strike the pin names");
  assert.ok(!fs.existsSync(path.join(packsDir, "Luor.wav")),
    "the packs10 original is retired from the served tree — a retired clip cannot be played by a stale road");
  const seat = read("docs/assets/js/spark-agent-seat.js");
  assert.match(seat, /greetingTextFor\(name\)/, "the seat says the governed greeting, so face and ear agree");
  const source = read("docs/assets/js/spark-voice-playback.js");
  assert.match(source, /said !== pack\.greetingText/, "the clip plays only when the struck greeting was the line said");
});

test("packs: a Spark with no pack resolves to nothing — nothing faked", () => {
  for (const name of ["luor", "LUOR", "Emven", "Solra", "A Keeper's Spark", "", null, undefined, 7]) {
    assert.equal(Playback.packForName(name), null, String(name));
  }
});

test("packs base: read from the module's own address, stamp and all", () => {
  assert.equal(
    Playback.packsBase("https://codexofreality.org/assets/js/spark-voice-playback.js"),
    "https://codexofreality.org/assets/audio/voice-packs/");
  assert.equal(
    Playback.packsBase("/assets/js/spark-voice-playback.js?v=20261220"),
    "/assets/audio/voice-packs/");
  assert.equal(Playback.packsBase("/assets/js/spark-voice.js"), null);
  assert.equal(Playback.packsBase(""), null);
});

test("assets: the index names the fourteen and every file hashes true", () => {
  const index = JSON.parse(fs.readFileSync(path.join(packsDir, "index.json"), "utf8"));
  assert.deepEqual(Object.keys(index.voices).sort(), [...Playback.PACK_NAMES].sort());
  for (const name of Playback.PACK_NAMES) {
    const entry = index.voices[name];
    const wav = fs.readFileSync(path.join(packsDir, entry.audio));
    assert.equal(
      crypto.createHash("sha256").update(wav).digest("hex"),
      entry.wav_sha256, `${name}: the greeting on disk is the struck pack greeting`);
    assert.ok(entry.duration_s > 3 && entry.duration_s < 7, `${name}: duration sane`);
    assert.ok(entry.ratio_r > 1 && entry.ratio_r < 3.2, `${name}: struck ratio stands`);
  }
});

test("assets: the ring data is the voice — envelope whole, trace silent in the pauses", () => {
  for (const name of Playback.PACK_NAMES) {
    const data = JSON.parse(fs.readFileSync(path.join(packsDir, `${name}.json`), "utf8"));
    assert.equal(data.frames, 360, name);
    assert.equal(data.envelope.length, 360, name);
    assert.equal(data.trace_hz.length, 360, name);
    assert.ok(Math.max(...data.envelope) > 0.9, `${name}: envelope normalised to its own peak`);
    for (const v of data.envelope) assert.ok(v >= 0 && v <= 1, `${name}: envelope in [0,1]`);
    let sounded = 0;
    for (const hz of data.trace_hz) {
      if (hz === 0) continue;
      sounded++;
      assert.ok(hz >= 100 && hz <= 900, `${name}: sounded trace inside the display band`);
    }
    assert.ok(sounded > 200, `${name}: the voice sounds through most of its greeting`);
    assert.ok(data.trace_hz.slice(0, 12).every((hz) => hz === 0),
      `${name}: the head is silent — the trace stands only while the voice sounds`);
  }
});

test("geometry: sitting ten's proportions, at any size", () => {
  const S = 1200;
  assert.equal(Playback.ringRadius(0, S), 330);
  assert.equal(Playback.ringRadius(1, S), 480);
  assert.equal(Playback.ringRadius(2, S), 480); // clipped, never invented
  assert.equal(Playback.ringRadius(0.5, 600), (600 * (330 + 75)) / 1200);
  assert.equal(Playback.traceRadius(0, S), null);
  assert.equal(Playback.traceRadius(-40, S), null);
  assert.equal(Playback.traceRadius(100, S), 120);
  assert.equal(Playback.traceRadius(900, S), 272);
  assert.equal(Playback.traceRadius(300, S), 196); // log midpoint of the band
  assert.equal(Playback.traceRadius(40, S), 120);  // clamped to the band, not faked
  const top = Playback.ringPoint(330, 0, 360, S);
  assert.equal(top.x, 600); // head at the top
  assert.equal(top.y, 600 - 330);
  const quarter = Playback.ringPoint(330, 90, 360, S);
  assert.ok(Math.abs(quarter.x - (600 + 330)) < 1e-9 && Math.abs(quarter.y - 600) < 1e-9,
    "time runs clockwise");
});

test("the walk: the playhead is a pure function of the greeting's own clock", () => {
  const data = { frames: 360, duration_s: 5.0 };
  assert.equal(Playback.frameAt(data, 0), 0);
  assert.equal(Playback.frameAt(data, 2.5), 180);
  assert.equal(Playback.frameAt(data, 5.0), 359);
  assert.equal(Playback.frameAt(data, 99), 359);
  assert.equal(Playback.frameAt(data, -3), 0);
  assert.equal(Playback.frameAt(null, 1), 0);
});

test("child mode: this layer's copy agrees with the voice layer's", () => {
  const Voice = loadModule("docs/assets/js/spark-voice.js");
  const cases = [
    [{}, "seed-a"],
    [{ "sof.spark.memory.v1:seed-a": JSON.stringify({ childMode: true }) }, "seed-a"],
    [{ "sof.spark.memory.v1:seed-a": JSON.stringify({ childMode: false }) }, "seed-a"],
    [{ "sof.spark.memory.v1": JSON.stringify({ childMode: true }) }, "seed-a"],
    [{ "sof.spark.memory.v1": "not json" }, "seed-a"],
    [{}, ""]
  ];
  for (const [initial, seed] of cases) {
    assert.equal(
      Playback.childModeHere(fakeStorage(initial), seed, null),
      Voice.childModeHere(fakeStorage(initial), seed, null),
      JSON.stringify(initial));
  }
});

test("the replies road is not this layer's: no speechSynthesis anywhere in it", () => {
  const source = read("docs/assets/js/spark-voice-playback.js");
  assert.ok(!source.includes("window.speechSynthesis"),
    "ordinary replies keep the device-voice road, unchanged");
  assert.ok(!source.includes("SpeechSynthesisUtterance"));
  assert.ok(!/synth\.(speak|cancel)/.test(source));
});

test("wiring: the seat lazy-loads the playback layer when the seat is built", () => {
  const seat = read("docs/assets/js/spark-agent-seat.js");
  assert.match(seat, /function ensureVoicePlayback\(\)/);
  assert.match(seat, /spark-voice-playback\.js/);
  assert.ok(seat.indexOf("ensureVoicePlayback();") < seat.indexOf("function openTalk()"),
    "requested at build, so it stands before the greeting is said");
  const source = read("docs/assets/js/spark-voice-playback.js");
  assert.match(source, /SparkAgentSeat\.attach\(enhanceSeat\)/);
});

test("the module loads in a browser-shaped room without throwing", () => {
  const listeners = {};
  const context = vm.createContext({
    console,
    module: { exports: {} },
    exports: {},
    document: {
      querySelector: () => null,
      addEventListener: (type, fn) => { listeners[type] = fn; },
      readyState: "complete"
    },
    window: { addEventListener: () => {} }
  });
  context.globalThis = context;
  vm.runInContext(read("docs/assets/js/spark-voice-playback.js"), context,
    { filename: "spark-voice-playback.js" });
  assert.equal(context.module.exports.VERSION, "spark-voice-playback/1.0.0");
});
