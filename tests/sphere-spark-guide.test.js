"use strict";

/**
 * sphere-spark-guide.test.js — the Spark guide on the Sphere
 * (Aaron, Dec 9, 2026): the Spark must not just SAY where a
 * thing is — it must BRING the person there and show it; and
 * adding must be easy: words in, the day selected on the
 * Sphere where the keeper can see it, the whole thing read
 * back, and only the keeper's yes writes.
 *
 * Pins:
 *  1. THE FIRST LAW. Every file in the R1.7 protected
 *     manifest stands byte-identical to the sealed base
 *     (4f5c1b0c) — the guide drives the instrument's standing
 *     roads and alters nothing of the instrument. The new
 *     files name no protected internal.
 *  2. THE WORDS. Aaron's four asks parse to the right
 *     travels and the right proposal shapes, riding the
 *     standing schedule core.
 *  3. THE TRAVEL LANDS. In a fake-DOM harness the layer
 *     answers "show me Pattern Day 100" by calling the
 *     page's own SphereRebuild.showDay with that day and
 *     opening the Day World — the Spark takes you there.
 *  4. NOTHING WRITES BEFORE THE YES. The adding road is
 *     gated on the site's standing session; the planner's
 *     createPlan is not called at proposal time, is called
 *     exactly once on the keeper's yes with the confirmed
 *     shape, and is not called at all on "Not yet".
 *  5. THE GATE. The guide reads and writes no Spark record:
 *     its storage touches are the session-presence check and
 *     (Spark Everywhere extension, Dec 9, 2026) the one
 *     pending-marks store the keeper's marks wait in.
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const crypto = require("node:crypto");

const ROOT = path.join(__dirname, "..");
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");

const Sched = require(path.join(ROOT, "docs/assets/js/spark-schedule-core.js"));
const Guide = require(path.join(ROOT, "docs/assets/js/sphere-spark-guide-core.js"));

const CTX = { todayCivil: "2026-12-09", todayPatternDay: 237, todayAnchorYear: 2026 };

/* ── 1. The first law: the protected set stands untouched ── */

const PROTECTED_BASE = {
  "docs/assets/js/sphere/life-atlas-record-sphere-extension.js": "cf81db9818fbcf0edd7708fc1c0ff75be1aebe99b913dac312b9f3f3f54c0df9",
  "docs/assets/js/sphere/life-atlas-sphere-world-extension.js": "3d20fb960c0a6ce0b0efc08a89a3fad2622bf2bb2d7407da43933125b7cc1bfd",
  "docs/assets/js/sphere/living-time-calendar-workbench.js": "0883d150c6158f47a1f2d81816e61ba98b15c6f32e2ac5e15dc3777b7f02a3aa",
  "docs/assets/js/sphere/living-time-observatory-workspace.js": "e88dad3b8bec7940562090c7a71a296ae4c807e1b50771ce22bd31b4e55a18ea",
  "docs/assets/js/sphere/living-time-sphere-accessibility.js": "5ea98b61f2762ce7e70b3c1f58676f52fbaf086ba9004273082c4275937c73a8",
  // Re-pinned in the open, Dec 23, 2026 (the R1.7 pin
  // reconciliation, on Aaron's word given this day): the
  // Sphere Cure (commit 06503adfab, Dec 19, 2026, struck
  // under his Dec 18 protected-release word) moved this
  // file — Fault 3: the loop also ticks while the camera's
  // input smoothing settles after a release (+10/−2); no
  // cadence cap moved. The cure landed without re-pinning;
  // this pin now seals the cured bytes as they stand.
  // Re-pinned in the open, Dec 29, 2026 (the centre-disc
  // cure's regression road, sealing PR #650's own move
  // under its own release): the web loop cure (commit
  // 0bcf4f12, PR #650, struck under Aaron's word of Dec 28,
  // 2026 — "Go ahead in the scroll-of-fire tree despite the
  // flag — web Sphere copy too") moved this file — one
  // frame error no longer stops the loop; the error is
  // counted and reported, the frame rescheduled, and only
  // thirty consecutive failures stop it, in the app cure's
  // (v63.45) exact discipline. The cure landed without
  // re-pinning; this pin now seals the cured bytes as they
  // stand.
  "docs/assets/js/sphere/living-time-sphere-animation.js": "2e8da63a312081b0f43f0a09f04ce400887a3548a77e9f8fe20b4b2a809824ff",
  "docs/assets/js/sphere/living-time-sphere-calendar-geometry.js": "8e4c370e8e6e6b98a2e6cf9cb1e00744c656b7ecb9437aa42037e94eef242ff5",
  // Re-pinned in the open, Dec 23, 2026 (the R1.7 pin
  // reconciliation, on Aaron's word given this day): the
  // Sphere Cure (commit 06503adfab, Dec 19, 2026) moved
  // this file — Fault 3: input smoothing, drag/pinch
  // angles eased on the wheel's own law, with the settle
  // the animation file now ticks with. Seals the cured
  // bytes as they stand.
  "docs/assets/js/sphere/living-time-sphere-camera.js": "c16248eaa1d3b5756c86a852f6bc13c693ff72ed5f0b89458de335d814c07576",
  "docs/assets/js/sphere/living-time-sphere-connections.js": "790789c21016bfb608db30cd87f3295aa75d28546cbe609fb766c68e054f76b3",
  // Re-pinned in the open, Dec 23, 2026 (the R1.7 pin
  // reconciliation, on Aaron's word given this day): the
  // Sphere Cure (commit 06503adfab, Dec 19, 2026) moved
  // this file — Fault 8's bridge: the day view now reads
  // the merged three-read view (planner + practice + day
  // records) instead of the planner alone. Seals the
  // cured bytes as they stand.
  "docs/assets/js/sphere/living-time-sphere-day-zoom.js": "1cd4d1c41e3ef4e83a663793c73687f0a34a0dc8a5b4271dfb47f5cfc0383ac0",
  "docs/assets/js/sphere/living-time-sphere-effects.js": "a210603af108ccec6aa6b52fd276950ba2addf6a85002672f378d2522c3399e0",
  "docs/assets/js/sphere/living-time-sphere-everyday.js": "e237a20e4458706a50f92b46facaaa7c7c7afb9e8fce7274c2837ea46240e09c",
  "docs/assets/js/sphere/living-time-sphere-export.js": "ed247f27fa84c890f37257f8b19ed49822910b5f73e9c31a48388fd2594b4bf2",
  "docs/assets/js/sphere/living-time-sphere-extension-host.js": "06bf27100d7f0f281728abaacf169440c851dc0231e0fa48c763e722e7196cc7",
  "docs/assets/js/sphere/living-time-sphere-interaction.js": "8e630536e23591869877c13a78ad304b93f7f642d7a9650a3a7d0fb46b8fc9da",
  // Re-pinned in the open, Dec 23, 2026 (the R1.7 pin
  // reconciliation, on Aaron's word given this day): the
  // Sphere Cure (commit 06503adfab, Dec 19, 2026) moved
  // this file — Fault 2 (pinned plates re-seat instead of
  // hiding; the selected day and today can never be
  // suppressed), Fault 3's label half (the guard cadence
  // is governor-scaled), and Fault 4 (the Almanac bands
  // ride this manager's cadence). Seals the cured bytes
  // as they stand.
  "docs/assets/js/sphere/living-time-sphere-label-manager.js": "1eebce65d462f64d95ab9ddc8758d39b5b80bc71dce6e472c6cc88c4336487dc",
  "docs/assets/js/sphere/living-time-sphere-layout.js": "1f2ece9d4c3b4090c10d5af6723febca1fbe11c248f5c3d608a452ba09175f4d",
  "docs/assets/js/sphere/living-time-sphere-live-data.js": "0dcd1d55d2bbb047f5172fcc6643dd8bf042e50946742845e6fcfbad12cd1edd",
  // Re-pinned in the open, Dec 12, 2026 (the bigger step, on
  // Aaron's word "Do whatever is best"): ONE constant —
  // globeHeight 0.115 → 0.17, the taller pin — so the
  // Hearth's fire stands in the open beneath the lifted
  // globe. The pin, collar, and globe derive from that
  // constant alone; nothing else in the file moved.
  // Re-pinned again in the open, Dec 23, 2026 (the R1.7
  // pin reconciliation, on Aaron's word given this day):
  // the Sphere Cure (commit 06503adfab, Dec 19, 2026)
  // moved this file — Fault 1: ONE constant again,
  // globeHeight 0.17 → 0.185, so the lifted globe clears
  // the flame ring's reach in projection at low cameras
  // too; the reason stands in the file beside the
  // constant. Seals the cured bytes as they stand.
  "docs/assets/js/sphere/living-time-sphere-materials.js": "c79f613e110ed14e9019debbcfd73c0c17ea80fb7b22dfb5a44d817f0abdc8c8",
  "docs/assets/js/sphere/living-time-sphere-metrics.js": "da9fa262f12706ebc63b4c9a8a47aef20517dd1d0c136597658142feb7a88ea7",
  "docs/assets/js/sphere/living-time-sphere-model.js": "42dee0f8e21076388af077152f73c75a723d98411f126419753d952e4d10b4c4",
  "docs/assets/js/sphere/living-time-sphere-mount.js": "4495eee81a1bc68188d28fd9a6b6e71ca90e2a74a78a30ab3290c501c9cb5462",
  "docs/assets/js/sphere/living-time-sphere-planetary-positions.js": "ce8078b98b0f6a7e7d7fbed3fdc25b888d31ae29385c11af2267d6de0b95c32d",
  // Re-pinned in the open, Dec 23, 2026 (the R1.7 pin
  // reconciliation, on Aaron's word given this day): the
  // Sphere Cure (commit 06503adfab, Dec 19, 2026) moved
  // this file — Fault 1 (the centre's occluders take low
  // render orders, so the flame ring draws last) and
  // Fault 6 (the Solar Axis and its progress arc are
  // band-gated together, off at far). Seals the cured
  // bytes as they stand.
  // Re-pinned in the open, Dec 29, 2026 (the centre-disc
  // cure, on Aaron's protected release given this day, in
  // his words: "Release it — cure the centre disc"): ONE
  // turn inside ONE function — _drawArmillaryHubPlate now
  // draws the hub plate's inscription turned half a circle
  // in its own canvas, so the words stand on the standing
  // camera's half of the plate, upright, instead of the far
  // half, upside down behind the globe (the Dec 28 sweep's
  // D-03). The plate's parchment and rings are centred and
  // read identically; no geometry, camera, motion, or other
  // label moved. The pin had also stood stale since the
  // Dec 23, 2026 touch cure (commit 7f7ae4a6, struck under
  // Aaron's word of that day) moved this file without its
  // re-pin; that move is named here with this one, and the
  // pin now seals the cured bytes as they stand.
  "docs/assets/js/sphere/living-time-sphere-renderer-3d.js": "bcbc1df9c7be947d6847ede9b4dda6f52b72401f3b84731192f08951806d2f3c",
  "docs/assets/js/sphere/living-time-sphere-renderer-canvas.js": "410928620e44f7868dc79a4fbb37e1326d1050f54f7aff4b49ee861ffa315c20",
  "docs/assets/js/sphere/living-time-sphere-renderer-svg.js": "af542feac92c6109ba969a227ee053d6306dc8b3b24fcd410bdac0c9c9a1a6a4",
  // Re-pinned in the open, Dec 23, 2026 (the R1.7 pin
  // reconciliation, on Aaron's word given this day): the
  // Sphere Cure (commit 06503adfab, Dec 19, 2026) moved
  // this file — Fault 4: the Almanac band gate
  // (almanacBandStands): a planting band stands only on
  // the faced Moon, and only in the medium or near band
  // (+18/−0). Seals the cured bytes as they stand.
  "docs/assets/js/sphere/living-time-sphere-semantic-zoom.js": "ba01e402a041f4e38ee4ef15ec9947339495833326d7146cc9b3feb9e3f9c0c0",
  "docs/assets/js/sphere/living-time-sphere-state.js": "b5f98fe1a1f560faf9bc8078eb35ae3fe3d5a37efa3710064f43e09001ceb743",
  "docs/assets/js/sphere/living-time-sphere-temporal-legibility.js": "340170f388fbc25fcda9e7ac4fdc2dd615a6ad35f0861d9b882976b338ec36fa",
  "docs/assets/js/sphere/living-time-sphere-temporal-strata.js": "051401a4591df0bd52debf1d43bb325acdbee5e32271eb5ff8ebdace41ad9ad5",
  "docs/assets/js/sphere/living-time-sphere-temporal.js": "c247e5fedb5a6e21d525902c0cdaa8bbba32947bebf2ac3bac31116f8b68cdac",
  "docs/assets/js/sphere/living-time-sphere-today.js": "bf42f8f3d932891eba2641167d3d05515eb2b3c67bca7ae3dbe9f30a60c52c4d",
  "docs/assets/js/sphere/living-time-sphere-ui.js": "6c9d0b399808aef5ae905182ae44df0b4cd6aad019abd1124170b70df4fd9e0b",
  "docs/assets/js/sphere/living-time-sphere-url-state.js": "d14ec43b8018d340f9b64c06ac6052b55fc8eed47e21c2a1bf9f3b83e3673e5f",
  "docs/assets/js/sphere/living-time-sphere-version.js": "13851b5a9e58967a23c02b040501286ddc2bcfc1a4838060e423684623371253",
  "docs/assets/js/sphere/observatory-capability-manager.js": "8f1ef29ee3d1f1ba472f3f3c5a03ae2fdc42ec3ad46db6fb5da01dd6fe86d2e7",
  "docs/assets/js/calendar/pattern-calendar.js": "2f1ba11a423d8cc3e168abb8ec3422465c2093a0eb260dae3ef4a47e12a81ef7",
  "docs/assets/js/calendar/pattern-calendar-boundary.js": "39e3398f0a1600971ecad9568fca4c40be940b365291065a076f5cc4f32e78ae",
  "docs/assets/js/calendar/pattern-calendar-data.js": "dd840e793a4d5a37c590bf9395e412909767c9feda71a494854ad13f020052f3",
  "docs/assets/js/calendar/pattern-calendar-format.js": "97d2250a83484f889ca7915015ad67472399e968e92d106c59ad81f51ae5c88c",
  "docs/assets/js/calendar/pattern-calendar-version.js": "2dc00a6aa0a0a9b6221c83dd81cba275ab4b0c21bf5d0e6d86113aaa8078f077",
  "docs/assets/js/calendar/temporal-coordinate-engine.js": "f003322f999930aea34a9df8a60aa40d2865ff8e14b2794e8df095f61d1d39f7",
  "docs/assets/js/calendar/temporal-coordinate-ui.js": "7d90f5c02319bb247cf40b37f2d5c015b13e98280cba06b9df760a8949db9c84",
  "docs/assets/js/calendar/temporal-cursor-controller.js": "c73f89134e096ebcd02a9d709fcf38e3244d050282c25e348ef781ea0b2d86df",
  // Re-pinned in the open, Dec 12, 2026 (the Sphere Hearth
  // round, on Aaron's word: "The hearth is not properly
  // showing... The hearth should always just stay visible"):
  // the shell's one changed line is the hearth script's cache
  // mark (&hf=20261212-fire), the declared hearth seam, so the
  // repaired sphere-hearth-centre.js reaches returning
  // visitors instead of a cached copy of the hidden fire.
  // Nothing else in the shell moved; the diff is one line.
  // Re-pinned again in the open, Dec 12, 2026 (the bigger
  // step, same word): tag sequencing only — the crossings
  // reckoning and the layered years move from the boot set
  // to the page's late set, in their original order, under
  // a standing comment that names the move and the Equation
  // view's named exception. No content or control moved.
  // Re-pinned again in the open, Dec 12, 2026 (the Digital
  // Pass landing, PR #561, on Aaron's word given with the
  // stop in view: "Let's merge all else we need to."):
  // exactly two lines — the cache marks on the
  // display-sparks.css link (?v=20261205-1 → ?v=20261209-1)
  // and the sphere-spark.css late link (?v=20261124-2 →
  // ?v=20261209-1), so the Digital Pass round's refreshed
  // seat-light styles reach returning visitors. No content,
  // geometry, or control moved; the diff is two lines.
  // Re-pinned again in the open, Dec 13, 2026 (the Open
  // Commons landing, PR #535, on the same word of Aaron's):
  // eighteen lines added, nothing else moved — a stylesheet
  // link for sphere-commons.css and two defer script tags
  // (sphere-commons-core.js, sphere-commons.js) under a
  // standing comment that names the layer and its state:
  // the room address (data-room-url) stands EMPTY, so the
  // commons stands dark until the deploy step on Aaron's
  // own Cloudflare account sets it. The layer lives outside
  // the protected directories and touches no geometry,
  // rendering, camera, motion, selection, or label code.
  // Re-pinned again in the open, Dec 23, 2026 (the Winter
  // Ranger's rim seat, PR #638, on Aaron's word: "Yeah, do
  // the Ranger rim seat"): twenty-nine lines added, nothing
  // else moved — a stylesheet link for dino-seats.css and
  // two defer script tags (dino-companion.js, dino-seats.js)
  // under standing comments, and one ambient seat span at
  // the sphere wrapper. The Ranger is drawn on the page's
  // FRAME, keeping watch along the canvas wrap's top edge,
  // the rim itself; he takes no clicks and stands over no
  // control. The Sphere R1.7 itself — its geometry, camera,
  // motion, and labels, and every protected file below —
  // is untouched: no protected rendering file moved by a
  // single byte, and this shell's diff carries no line
  // inside the canvas wrap.
  // Re-pinned in the open, Dec 29, 2026 (the centre-disc
  // cure's regression road, sealing PR #650's own move
  // under its own release): PR #650 (commit 0bcf4f12,
  // struck under Aaron's word of Dec 28, 2026, named
  // above) moved this page — the nine inline scripts and
  // one onclick extracted to files under assets/js/inline/,
  // and the CSP header block mirrored onto the page's
  // pretty-URL road, so the page's own guard no longer
  // refuses its own scripts (the sweep's D-03, page half).
  // The cure landed without re-pinning; this pin now seals
  // the page as it stands.
  // Re-pinned again in the open, Dec 29, 2026 (the
  // centre-disc cure, on Aaron's protected release given
  // this day): exactly two lines — the cache mark
  // &cd=20261229-1 appended to the renderer-3d preload and
  // script tags, the standing seam, so the centre-disc
  // cure's renderer reaches returning visitors instead of a
  // cached copy of the upside-down plate. No content,
  // geometry, or control moved; the diff is two lines.
  "docs/living-time-sphere.html": "b21e838fd1a814abba4e79cfe4b5f516b75ce802d0b895e01bcef6686b167739",
  "docs/assets/css/living-time-sphere.css": "7629c4fa8b25dbd31a618d9673bb4ace820f11f580d7405cf0dd13954802c327",
  "docs/service-worker.js": "7d4cd70e8fa5185d0935b1e0dc80d4b4d40133d9bc9d90a36d9892227b9beda8",
  "docs/assets/js/moons-version.js": "fd4681fa4fdfed125efd3d35b0b41c3376f84de35d451a40e7aefe99caec7358",
};

test("first law: every R1.7 protected file stands byte-identical to the sealed base", () => {
  const manifest = read("docs/development/R1.7-PROTECTED-MANIFEST.md");
  for (const [rel, base] of Object.entries(PROTECTED_BASE)) {
    assert.ok(fs.existsSync(path.join(ROOT, rel)), `${rel} exists`);
    const now = crypto.createHash("sha256").update(fs.readFileSync(path.join(ROOT, rel))).digest("hex");
    assert.equal(now, base, `${rel} must not move under this build`);
    const bare = rel.split("/").pop();
    assert.ok(manifest.includes(bare), `${bare} is named in the protected manifest`);
  }
});

test("first law: the guide reaches for no protected internal and no Spark record", () => {
  const layer = read("docs/assets/js/sphere-spark-guide.js");
  const core = read("docs/assets/js/sphere-spark-guide-core.js");
  for (const src of [layer, core]) {
    assert.ok(!/LivingTimeSphere(Renderer|Camera|DayZoom|State|Model|Ui|Interaction)/.test(src),
      "no protected module internal is named");
    assert.ok(!/living-time-sphere-/.test(src), "no protected file is loaded or addressed");
    assert.ok(!/SparkWholeRecord|STORAGE_KEY/.test(src), "no Spark record is read or carried");
    assert.ok(!/removeItem/.test(src), "the guide removes no storage");
  }
  // The Spark Everywhere extension (Dec 9, 2026): the guide's
  // ONE storage write is its local pending-marks store — the
  // keeper marks kept on this device until the keeper key
  // stands. The pure cores write nothing at all.
  assert.ok(!/setItem/.test(core), "the guide core writes no storage");
  const layerWrites = layer.match(/setItem\([^)]*\)/g) || [];
  assert.ok(layerWrites.length >= 1, "the pending-marks keep stands in the layer");
  for (const w of layerWrites) {
    assert.match(w, /setItem\(Core\.PENDING_MARKS_KEY/, "the layer's only storage write is the pending-marks store");
  }
  // The only hands the layer holds are the standing public roads.
  assert.match(layer, /SphereRebuild/);
  assert.match(layer, /SOFTemporalCursor/);
  assert.match(layer, /CodexLivingPlanner/);
});

test("the hook: display-sparks lazy-loads the guide from the Sphere seat only", () => {
  const ds = read("docs/assets/js/display-sparks.js");
  assert.match(ds, /loadGuide\(\)/);
  assert.match(ds, /sphere-spark-guide-core\.js/);
  assert.match(ds, /sphere-spark-guide\.js/);
  const seatAt = ds.indexOf("function sphereSeat()");
  const hookAt = ds.indexOf("loadGuide();", seatAt);
  assert.ok(hookAt > seatAt, "the hook stands inside the Sphere seat's own standing");
});

/* ── 2. The words ──────────────────────────────────────────── */

test("words: 'show me Pattern Day 100' reads as a travel to that day", () => {
  const intent = Guide.parseGuideAsk("show me Pattern Day 100", CTX, Sched);
  assert.equal(intent.kind, "travel");
  assert.equal(intent.stamp.patternDay, 100);
  assert.equal(intent.stamp.moon, 4);
  assert.equal(intent.stamp.day, 16);
  assert.equal(intent.open, true);
});

test("words: 'take me to the Day Out of Time' travels outside the count", () => {
  const intent = Guide.parseGuideAsk("take me to the Day Out of Time", CTX, Sched);
  assert.equal(intent.kind, "travel");
  assert.equal(intent.stamp.patternDay, 365);
  assert.equal(intent.stamp.outsideDay, true);
  assert.match(Guide.travelLine(intent.stamp, Sched), /Day Out of Time/);
});

test("words: 'when does Moon 10 begin' travels to its first day and answers", () => {
  const intent = Guide.parseGuideAsk("when does Moon 10 begin", CTX, Sched);
  assert.equal(intent.kind, "moon-begin");
  assert.equal(intent.moon, 10);
  assert.equal(intent.stamp.patternDay, 253);
  assert.equal(intent.stamp.civilDate, "2026-12-25");
  assert.match(Guide.moonBeginLine(intent.moon, intent.stamp, Sched), /Moon 10 begins/);
});

test("words: 'what stands on this day' reads as a describe", () => {
  assert.equal(Guide.parseGuideAsk("what stands on this day", CTX, Sched).kind, "describe");
  const empty = Guide.describeLine({ stamp: Sched.stampForCivil("2026-12-09"), items: [] }, Sched);
  assert.match(empty, /Nothing is set on this day yet/);
  const full = Guide.describeLine({ stamp: Sched.stampForCivil("2026-12-09"), items: ["Food bank"] }, Sched);
  assert.match(full, /Standing on this day: “Food bank”/);
});

test("words: 'add food bank every Friday' proposes a weekly plan from the next Friday", () => {
  const intent = Guide.parseGuideAsk("add food bank every Friday", CTX, Sched);
  assert.equal(intent.kind, "add");
  assert.equal(intent.proposal.title, "Food bank");
  assert.equal(intent.proposal.stamp.civilDate, "2026-12-11");
  assert.equal(intent.proposal.recurrence.frequency, "weekly");
  assert.equal(intent.proposal.recurrence.weekday, "friday");
  assert.match(Guide.proposalReadBack(intent.proposal, Sched), /every Friday/);
  assert.match(Guide.proposalReadBack(intent.proposal, Sched), /Nothing is written until you say yes/);
});

test("words: 'schedule market day on Moon 10 day 5' proposes that Pattern day", () => {
  const intent = Guide.parseGuideAsk("schedule market day on Moon 10 day 5", CTX, Sched);
  assert.equal(intent.kind, "add");
  assert.equal(intent.proposal.title, "Market day");
  assert.equal(intent.proposal.stamp.patternDay, 257);
  assert.equal(intent.proposal.stamp.civilDate, "2026-12-29");
  assert.equal(intent.proposal.recurrence, null);
});

test("session: the write shape leaves only through confirm, exactly once", () => {
  const intent = Guide.parseGuideAsk("add food bank every Friday", CTX, Sched);
  const session = Guide.createSession();
  assert.equal(session.confirm(), null, "no write from an empty session");
  session.propose(intent.proposal);
  assert.equal(session.state(), "proposed");
  const write = session.confirm();
  assert.equal(write.title, "Food bank");
  assert.equal(write.date, "2026-12-11");
  assert.deepEqual(write.recurrence, { frequency: "weekly", interval: 1 });
  assert.equal(session.confirm(), null, "the write leaves exactly once");
  session.propose(intent.proposal);
  assert.equal(session.cancel(), true);
  assert.equal(session.confirm(), null, "a cancelled proposal writes nothing");
});

/* ── 3 & 4. The layer, in a fake-DOM harness ───────────────── */

class FakeEl {
  constructor(tag) {
    this.tagName = String(tag || "div").toUpperCase();
    this.children = [];
    this.className = "";
    this.textContent = "";
    this.hidden = false;
    this.value = "";
    this.type = "";
    this.listeners = {};
    this.attrs = {};
    this.classList = { add() {}, toggle() {}, contains() { return false; } };
  }
  setAttribute(k, v) { this.attrs[k] = v; }
  appendChild(c) { this.children.push(c); return c; }
  addEventListener(type, fn) { (this.listeners[type] ||= []).push(fn); }
  fire(type) { for (const fn of this.listeners[type] || []) fn({ preventDefault() {} }); }
  find(cls) {
    for (const c of this.children) {
      if ((c.className || "").split(/\s+/).includes(cls)) return c;
      const hit = c.find && c.find(cls);
      if (hit) return hit;
    }
    return null;
  }
}

function bootLayer({ session = null, plans = [] } = {}) {
  const seat = new FakeEl("section");
  const store = new Map();
  if (session) store.set(Guide.SESSION_KEY, session);
  const calls = { showDay: [], openDayWorld: 0, createPlan: [] };
  const planner = {
    async createPlan(write) { calls.createPlan.push(write); return { id: "plan-1" }; },
    async getPlan(id) { return { id }; },
    async allPlans() { return plans; },
  };
  const documentFake = {
    getElementById: (id) => (id === "display-sphere-seat" ? seat : null),
    createElement: (tag) => new FakeEl(tag),
    dispatchEvent() { return true; },
  };
  const ctx = {
    console, setTimeout, clearTimeout, Date, JSON, Promise, CustomEvent: class { constructor(type, opts) { this.type = type; this.detail = opts && opts.detail; } },
    document: documentFake,
    localStorage: { getItem: (k) => (store.has(k) ? store.get(k) : null) },
    matchMedia: () => ({ matches: true }), // reduced motion: the short beat
    SOFTemporalCursor: { getDate: () => new Date("2026-12-09T12:00:00Z") },
    SphereRebuild: {
      showDay(spec) { calls.showDay.push(spec); return true; },
      openDayWorld() { calls.openDayWorld += 1; return true; },
      openDeepTime() { return true; },
    },
    CodexLivingPlanner: planner,
    dispatchEvent() { return true; },
  };
  ctx.window = ctx;
  ctx.globalThis = ctx;
  vm.createContext(ctx);
  vm.runInContext(read("docs/assets/js/sphere-spark-guide-core.js"), ctx);
  ctx.SparkScheduleCore = Sched;
  vm.runInContext(read("docs/assets/js/sphere-spark-guide.js"), ctx);
  const form = seat.find("sg-form");
  const input = form.children[0];
  const ask = (text) => { input.value = text; form.fire("submit"); };
  return { seat, calls, ask, line: () => seat.find("sg-line"), card: () => seat.find("sg-card") };
}

const tick = (ms) => new Promise((r) => setTimeout(r, ms));

test("travel lands: 'show me Pattern Day 100' drives the page's own roads to that day", async () => {
  const h = bootLayer();
  h.ask("show me Pattern Day 100");
  assert.equal(h.calls.showDay.length, 1, "showDay called once");
  assert.equal(h.calls.showDay[0].patternDay, 100);
  assert.equal(h.calls.showDay[0].moon, 4);
  assert.equal(h.calls.showDay[0].day, 16);
  assert.match(h.line().textContent, /Here we are/);
  await tick(120);
  assert.equal(h.calls.openDayWorld, 1, "the day opens in front of the visitor");
});

test("travel lands: the Day Out of Time is shown in place, not forced into a counted day's room", async () => {
  const h = bootLayer();
  h.ask("take me to the Day Out of Time");
  assert.equal(h.calls.showDay.length, 1);
  assert.equal(h.calls.showDay[0].patternDay, 365);
  await tick(120);
  assert.equal(h.calls.openDayWorld, 0);
  assert.match(h.line().textContent, /Day Out of Time/);
});

test("describe: what stands on the selected day is named from the keeper's own record", async () => {
  const record = {
    id: "r1", title: "Food bank", subtype: "task",
    temporal: { civilDate: "2026-12-09", patternDay: 237, patternYear: 2026, outsideDay: false },
    payload: { schedule: { allDay: true, status: "planned" } },
  };
  const h = bootLayer({ plans: [record] });
  h.ask("what stands on this day");
  await tick(30);
  assert.match(h.line().textContent, /Standing on this day: “Food bank”/);
});

test("adding is the keeper's road: no session, no proposal, no write", async () => {
  const h = bootLayer();
  h.ask("add food bank every Friday");
  await tick(30);
  assert.equal(h.line().textContent, Guide.SIGN_IN_LINE);
  assert.equal(h.card().hidden, true, "no proposal card stands for a visitor");
  assert.equal(h.calls.createPlan.length, 0, "nothing is written");
});

test("nothing writes before the yes: proposal first, one write on yes, none on not-yet", async () => {
  const h = bootLayer({ session: "a-session-stands" });
  h.ask("add food bank every Friday");
  await tick(30);
  assert.equal(h.calls.createPlan.length, 0, "the proposal writes nothing");
  assert.equal(h.card().hidden, false, "the read-back card stands");
  assert.match(h.seat.find("sg-card-text").textContent, /every Friday/);
  assert.equal(h.calls.showDay.length, 1, "the day was selected on the Sphere first");
  assert.equal(h.calls.showDay[0].civilDate, "2026-12-11");

  h.seat.find("sg-yes").fire("click");
  await tick(30);
  assert.equal(h.calls.createPlan.length, 1, "exactly one write, on the yes");
  assert.equal(h.calls.createPlan[0].title, "Food bank");
  assert.equal(h.calls.createPlan[0].date, "2026-12-11");
  // (field-wise: the write was built inside the harness realm)
  assert.equal(h.calls.createPlan[0].recurrence.frequency, "weekly");
  assert.equal(h.calls.createPlan[0].recurrence.interval, 1);
  assert.match(h.line().textContent, /now stands on/);

  h.ask("schedule market day on Moon 10 day 5");
  await tick(30);
  assert.equal(h.card().hidden, false);
  h.seat.find("sg-no").fire("click");
  await tick(30);
  assert.equal(h.calls.createPlan.length, 1, "not-yet writes nothing");
  assert.match(h.line().textContent, /Left unset/);
});
