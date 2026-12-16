/*
 * The Spark's tours (Aaron, Nov 26, 2026 — corrected in his
 * own words at 16:13, after the first build put a guide's
 * walk before the meeting and he could not follow the
 * report). The flow pinned here, in the order a visitor
 * meets it:
 *   1. First page, first time: the visitor is offered to
 *      ADOPT a Spark. The meeting is that offer. No tour —
 *      and no guide Spark — stands before it.
 *   2. After adopting, the keeper's OWN Spark arrives
 *      animated and OFFERS a tour; one tap gives a QUICK
 *      tour (six short stops, skippable).
 *   3. Each page has a guided tour by the Spark — the
 *      Sphere stage included, riding the overlay alone so
 *      no protected Sphere file is touched. The Spark
 *      offers; the keeper's tap starts; the Tour button
 *      calls any tour back.
 *   4. At different stops the Spark animates differently,
 *      demonstrating what it does: speaks, points, travels,
 *      delights, breathes, kindles, hums.
 * And then the deeper correction (17:04): "without all the
 * pop up windows… the actual spark to just come up in a
 * way and start with all that — or the spark moves around
 * the screen in certain ways and brings you to things…"
 * So there is no tour window at all, and the meeting
 * stands unboxed too: the Spark itself leaves its corner,
 * travels the page with its words beside it, the page
 * scrolls with it, a tap on the Spark goes on, and
 * wandering off ends the walk. The standing fences hold:
 * the tour never creates or alters a Spark record; what
 * is coming is labelled as coming, never as live; the
 * words are on screen; and the meeting's moment still
 * fits the visible screen (Aaron's A16, Nov 26, 2026).
 */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");

const intro = read("docs/assets/js/spark-intro.js");
const introCss = read("docs/assets/css/spark-intro.css");
const presence = read("docs/assets/js/spark-presence.js");

test("adoption comes first: there is no tour and no guide before the meeting", () => {
  assert.ok(!/guideCompanion/.test(intro), "no guide Spark is generated");
  assert.ok(!/guide Spark/.test(intro), "no guide walk stands in the module");
  assert.ok(!/Walk with the guide/.test(intro), "no invitation to walk with a guide");
  /* a visitor with no record gets nothing from this module
   * but the watch for the meeting completing */
  assert.match(intro, /if \(!record\) \{\s*\/\* A visitor: no tour/);
  assert.match(intro, /watchForAdoption/);
  /* the meeting itself is the adoption offer. It stands on
   * first arrival where a greeting belongs — the first page
   * and the Sphere page (Aaron's manners, Nov 30, 2026,
   * superseding the wherever-you-first-arrive meeting); a
   * first arrival anywhere else renders the quiet ember, and
   * the meeting comes by the visitor's own tap on it */
  assert.match(presence, /if \(!hadPending && greetingPage\(\)\) renderEncounter\(companion, seed, today\);/);
  assert.match(presence, /else renderEmber\(companion, seed, today\);/);
});

test("the Show me without a Spark leads back to the meeting, never to a tour", () => {
  assert.match(intro, /function bringMeeting/);
  assert.match(intro, /spark-ember/);
  assert.match(intro, /companions\.html#spark-meet/);
  assert.match(intro, /if \(!record\) \{ bringMeeting\(\); return; \}/);
});

test("after adopting, the keeper's own Spark offers the tour before it gives it", () => {
  assert.match(intro, /function offerIntroTour/);
  assert.match(intro, /Shall I show you what I can do\?/);
  /* the offer is animated: the roaming Spark's figure
   * wears the Spark's own gait */
  assert.match(intro, /data-gait="\$\{gait\}"/);
  assert.match(introCss, /spark-roam-figure\[data-gait="hop"\]/);
  /* the offer is shown once — offered is marked when shown */
  assert.match(intro, /writeIntroFlags\(\{ offered: true \}\)/);
  /* and it is the adoption watcher that owes it */
  assert.match(intro, /offerIntroTour\(record\)/);
});

test("the quick tour is quick: six stops, each a thing the Spark does, each animated its own way", () => {
  assert.match(intro, /This is my voice/);
  assert.match(intro, /You are standing in Moon/);
  assert.match(intro, /sphereSceneSVG/);
  assert.match(intro, /Cards are found by doing the work/);
  assert.match(intro, /I have a home — the Hearth —/);
  for (const anim of ["speak", "point", "travel", "delight", "breathe", "kindle"]) {
    assert.ok(intro.includes(`anim: "${anim}"`), `the quick tour has an ${anim} stop`);
    assert.match(introCss, new RegExp(`anim-${anim}`), `the ${anim} animation exists`);
  }
  /* no Skip button: the keeper wanders off, or lets the
   * Spark rest, and the walk is over */
  assert.match(intro, /wander off/);
  assert.match(intro, /aria-live="polite"/); // the words are on screen
});

test("the tour never writes the Spark record — the meeting is not its business", () => {
  assert.ok(!/setItem\(Core\.STORAGE_KEY/.test(intro), "no write to sof.spark.v1");
  assert.ok(!/newRecord|recordFromPassport/.test(intro), "no mint machinery");
});

test("the road ahead is labelled honestly: on its way, never live", () => {
  for (const name of ["Spark. Living Day", "SPARK! Wake the World", "PayBack"]) {
    assert.ok(intro.includes(name), name + " is named");
  }
  const roadScene = intro.slice(intro.indexOf("Down the road"));
  assert.match(roadScene, /on its way/);
  assert.ok(!/now live|is live|download now/i.test(roadScene));
});

test("every main room has its guided tour — the Sphere stage among them", () => {
  for (const page of [
    "companions.html", "living-time-sphere.html", "garden.html",
    "card-album.html", "episodes.html", "shop.html", "moons.html",
    "practices.html", "hub.html", "teach.html", "codex-atlas.html",
    "equinox-passage.html", "timeline.html"
  ]) {
    assert.ok(intro.includes(`"${page}"`), `a written tour stands for ${page}`);
  }
  /* rooms without a written tour get one from their own
   * headings — every room the Spark walks can be toured */
  assert.match(intro, /function fallbackStops/);
  /* one seen/rest mark per page, in the module's own store */
  assert.match(intro, /sof\.spark\.tours\.v1/);
  assert.match(intro, /function writeTourMark/);
  /* the Spark offers; the keeper's tap starts it; a "not
   * now" rests that room's offer */
  assert.match(intro, /function offerPageTour/);
  assert.match(intro, /PAGE_REST_MS/);
  /* and the conversation's "Show me around" choice calls
   * any tour back, at any time (the makeover, Dec 12, 2026 —
   * the Tour button that once did this is gone) */
  assert.match(intro, /startPageTour/);
  assert.match(intro, /function startPageTour/);
});

test("a room is introduced once: the offer is marked when shown (Aaron, Nov 28, 2026)", () => {
  assert.match(intro, /if \(marks\.offered\) return;/,
    "an already-introduced room is never re-introduced");
  assert.match(intro, /writeTourMark\(page, \{ offered: Date\.now\(\) \}\);[\s\S]{0,300}showOffer\(\{/,
    "the introduction is marked in the Spark's own marks as it is shown, before the offer stands");
});

test("the Tour and Ask doors stand in the Spark's conversation now (the makeover, Aaron, Dec 12, 2026)", () => {
  /* Nov 28, 2026 put the doors in one dock, clear of the
   * words; Dec 6, 2026 took its black space away. Dec 12,
   * 2026 takes the dock itself away, by Aaron's word: the
   * doors stand as plain choices inside the Spark's own
   * conversation, and nothing hovers at the corner at all. */
  assert.ok(!intro.includes("spark-launcher-dock"), "no dock is built");
  assert.ok(!intro.includes("spark-launchers-on"), "no body clearance is owed to a dock");
  assert.ok(!introCss.includes(".spark-launcher-dock"), "no dock styles stand");
  assert.ok(!introCss.includes(".spark-tour-launcher"), "the Tour door floats nowhere");
  assert.ok(!introCss.includes(".spark-ask-launcher"), "the Ask door floats nowhere");
  const presence = read("docs/assets/js/spark-presence.js");
  assert.ok(presence.includes('"Show me around"'), "the walk stands as a choice in the conversation");
  assert.ok(presence.includes('"Ask about my world"'), "the asking stands as a choice in the conversation");
  assert.ok(presence.includes("intro.startPageTour()"), "the choice calls the room's guided tour");
  assert.ok(presence.includes("intro.ask()"), "the choice opens the asking");
});

test("page tours point at the room itself: targets scroll into view and wear the ring of light", () => {
  assert.match(intro, /scrollIntoView/);
  assert.match(intro, /spark-tour-spot/);
  assert.match(introCss, /\.spark-tour-spot/);
});

test("the Sphere's tour rides the overlay alone — no protected file carries or is edited for it", () => {
  const spherePage = read("docs/living-time-sphere.html");
  assert.ok(!spherePage.includes("spark-intro"), "the protected Sphere page does not reference the tour");
  /* the presence — which the Sphere page already loads —
   * brings the tour to every page it walks, ungated */
  const loadIntroBody = presence.slice(presence.indexOf("function loadIntro"));
  assert.ok(!loadIntroBody.slice(0, 600).includes("spark-intro-show"),
    "the tour no longer waits for a Show me button to exist");
  /* Re-pinned at the #569 re-strike (Dec 13, 2026): the intro
   * changed (plainSpeech ported in), so every loader rides
   * the Dec 11 pass — the pins follow the file. */
  assert.ok(presence.includes("spark-intro.js?v=20261211-1"), "the presence loads the tour everywhere it walks (Part D version bump)");
  assert.ok(presence.includes("spark-intro.css?v=20261211-1"), "the tour styles ride with it");
  /* the album page, which carries no presence, loads its
   * tour the same lazy way from its own module */
  const album = read("docs/assets/js/codex-card-album.js");
  assert.ok(album.includes("spark-intro.js?v=20261211-1"), "the album loads its room's tour lazily");
  assert.ok(album.includes("spark-intro.css?v=20261211-1"), "the tour styles ride with it");
});

test("the homepage and companions keep their Show me — and their pinned stacks stay whole", () => {
  const index = read("docs/index.html");
  assert.ok(index.includes('id="spark-intro-show"'), "the homepage carries the Show me");
  assert.ok(!index.includes("spark-intro.js"), "the homepage's pinned script stack stays whole — the tour rides in lazily");
  const companions = read("docs/companions.html");
  assert.ok(companions.includes('id="spark-intro-show"'), "the companions page carries the Show me");
  assert.ok(!companions.includes("spark-intro.js"), "the companions page's first load stays lean");
  const pageJs = read("docs/assets/js/spark-companions-page.js");
  assert.ok(pageJs.includes("spark-intro.js?v=20261211-1"), "the tour rides in lazily behind the meeting (the diet)");
  assert.ok(pageJs.includes("spark-intro.css?v=20261211-1"), "the tour styles ride with it");
});

test("the tour reads the day in the calendar's own fields — and lights the Sphere's day", () => {
  /* PatternCalendar.fromCivilDate returns { moon, day,
   * dayOfPatternYear } — the first build read moonIndex /
   * dayOfMoon off it and the day scene said "Moon undefined"
   * while the Sphere scene lit nothing. */
  assert.ok(!/today\.moonIndex|today\.dayOfMoon/.test(intro), "no fields the calendar never returns");
  assert.match(intro, /Moon \$\{today\.moon\} · Day \$\{today\.day\}/);
  assert.match(intro, /sphereSceneSVG\(today && today\.day \? today\.day : 1\)/);
});

test("no tour ever stacks over the meeting", () => {
  /* The meeting owns the screen while it stands (Nov 19,
   * 2026): a manual start puts it aside by its own
   * "Not now" — the Spark waits as an ember — and waits out
   * a meeting that is mid-celebration. */
  assert.match(intro, /yieldToMeeting/);
  assert.match(intro, /spark-encounter-later/);
  assert.match(intro, /is-celebrating/);
  assert.match(intro, /spark-roam-open/);
  assert.match(introCss, /body\.spark-roam-open \.spark-presence/);
  assert.match(introCss, /body\.spark-roam-open \.spark-ember-host/);
  /* The makeover (Dec 12, 2026): the roam-open hide rule no
   * longer names a Tour launcher — there is no button left
   * standing at the seat while the Spark works. */
  assert.ok(!introCss.includes("spark-tour-launcher"), "no launcher hides, because none stands");
});

test("the attending: the demonstration's Spark beat is served by the keeper's own Spark, through this layer", () => {
  /* Aaron, Nov 27, 2026: the Sphere demonstration casts no
   * Spark of its own — when its last beat stands, the
   * keeper's actual Spark attends through the presence
   * layer. The door is this module's: attend reads the
   * record the same way every walk does, and answers false
   * when no Spark stands, so the beat stays narration. */
  assert.match(intro, /async function attend\(\)/);
  assert.match(intro, /function dismissAttend\(\)/);
  assert.match(intro, /attend, dismissAttend/);
  const attendBody = intro.slice(intro.indexOf("async function attend"), intro.indexOf("function dismissAttend"));
  assert.match(attendBody, /readRecord\(\)/, "the attending Spark is the record's own");
  assert.match(attendBody, /Core\.generate\(record\.seed\)/, "generated from the keeper's seed, never a demo seed");
  assert.match(attendBody, /Core\.displayName\(record, companion\)/, "it names itself by its real name");
  assert.match(attendBody, /speak\(companion, line\)/, "and speaks in its seed voice");
  assert.match(attendBody, /if \(!record\) return false/, "no record — no Spark presented");
  assert.doesNotMatch(attendBody, /localStorage\.setItem|writeRecord/,
    "attending writes nothing to any record");
});

test("the marks stay honest: an old single mark still reads as the keeper's walk seen", () => {
  assert.match(intro, /raw\.keeper \|\| raw\.seen/);
  assert.match(intro, /sof\.spark\.intro\.v1/);
  assert.match(intro, /writeIntroFlags\(\{ keeper: true \}\)/);
});

test("the Spark travels the page — movement is part of the demonstration", () => {
  assert.match(intro, /function placeRoam/);
  assert.match(intro, /cornerPoint/, "it rises from, and glides home to, its corner");
  assert.match(introCss, /transition: transform 0\.95s/);
  assert.match(introCss, /prefers-reduced-motion/);
});

test("no pop-up windows: the tour is the Spark itself, loose on the page", () => {
  /* Aaron, Nov 26, 2026, 17:04: "All that should be done
   * without all the pop up windows though. I wanted the
   * actual spark to just come up in a way and start with
   * all that — or the spark moves around the screen in
   * certain ways and brings you to things in a way where
   * it can even scroll through the pages…" */
  assert.ok(!intro.includes("spark-tour-card"), "no tour card stands");
  assert.ok(!intro.includes("spark-page-tour"), "no docked page-tour card stands");
  assert.ok(!intro.includes('role="dialog"'), "the walk is no modal dialog");
  assert.ok(!introCss.includes(".spark-tour {"), "no overlay window styles remain");
  assert.ok(!introCss.includes(".spark-page-tour"), "no docked card styles remain");
  /* the Spark itself, loose: fixed to the screen, gliding,
   * catching no taps but its own — the page stays live */
  assert.match(intro, /spark-roam/, "the Spark roams");
  assert.match(introCss, /\.spark-roam \{[^}]*position: fixed/);
  assert.match(introCss, /\.spark-roam \{[^}]*pointer-events: none/);
  /* its words travel beside it, in light and shadow */
  assert.match(introCss, /\.spark-roam-speech \{[^}]*text-shadow/);
  /* the pacing is the keeper's, without buttons: tap the
   * Spark to go on; the instruction travels with it */
  assert.match(intro, /figureBtn\.addEventListener\("click", advance\)/);
  assert.match(intro, /Tap me to go on/);
  assert.match(intro, /Tap me, and I'll go home\./);
  /* and the walk never traps: scrolling away ends it, a
   * touch elsewhere ends it, and letting it rest ends it */
  assert.match(intro, /addEventListener\("scroll"/);
  assert.match(intro, /scrolled away|turned back to the page/);
  assert.match(intro, /ROAM_REST_MS/);
  /* the page scrolls with the Spark to the thing it shows */
  assert.match(intro, /scrollIntoView/);
});

test("the meeting stands unboxed too — and its moment still fits the screen", () => {
  /* The first offer sheds the window with the rest (17:04):
   * the Spark comes up at the corner and speaks beside
   * itself, its choices as tappable words. The naming field
   * stays a field — a keeper has to type somewhere. The
   * screen-fit discipline of Aaron's A16 ruling holds: the
   * moment is capped in dvh, its words scroll within their
   * measure, and its choices stay pinned in reach. */
  const companionCss = read("docs/assets/css/spark-companion.css");
  assert.match(companionCss, /\.spark-encounter \{[^}]*background: transparent/, "no card behind the Spark");
  assert.match(companionCss, /\.spark-encounter \{[^}]*max-height: min\(calc\(100dvh - 96px\), 760px\)/);
  assert.match(companionCss, /\.spark-encounter-words \{[^}]*overflow-y: auto/);
  assert.match(companionCss, /\.spark-encounter-actions \{[^}]*position: sticky/);
  assert.match(companionCss, /\.spark-encounter-words p,[^}]*text-shadow/, "its words carry their legibility with them");
  assert.match(companionCss, /\.spark-encounter-adopt \{[^}]*background: none/, "the adopt is a word, not a pill");
  assert.match(companionCss, /\.spark-encounter-adopt \{[^}]*text-decoration: underline/);
});

test("the Spark rises from its own seat, and its words stand in a pool of shadow", () => {
  /* Aaron, Nov 26, 2026, 17:31, his phone in his hand: the
   * meeting's words ran straight over the hero — the name
   * over the TODAY panel, "Keep that name" over the Pattern
   * Day line — acting better, reading badly. His words:
   * "Need to make it more visible in some way in reading…
   * he should come up from wherever the spark is on the
   * page. Make the reading better somehow."
   * So: the rise is measured from the Spark's real figure
   * wherever it stands — the walker's button, the stage
   * figure, the ember — never from the presence host,
   * which is the whole screen and put the rise mid-air.
   * The offer comes up out of that seat, not at a generic
   * stage mark. At every stop the Spark weighs the page's
   * own words and settles on the calmest ground nearby.
   * And the words themselves stand in a pool of shadow —
   * radial, borderless, hugging the words only — on the
   * roam's speech and on the meeting's words alike. The
   * window he twice refused did not come back. */
  assert.match(intro, /\.spark-presence-art", "#spark-big-art", "\.spark-ember-art"/,
    "the seat is the Spark's own figure, wherever it stands on the page");
  assert.ok(!/querySelector\("\.spark-presence, \.spark-ember-host"\)/.test(intro),
    "the full-screen host is no longer mistaken for the seat");
  assert.ok(!intro.includes("stagePoint(0.3, 0.8)"),
    "the offer no longer comes up at a generic stage mark");
  assert.match(intro, /function busyRects/, "the page's own words are weighed");
  assert.match(intro, /function calmPoint/, "the Spark settles on the calmest ground nearby");
  assert.match(intro, /function calmScore/, "a stand is scored by the words it would cover");
  assert.match(intro, /kind: "text"/, "page text is named as its own kind of ground");
  assert.match(intro, /function figureGround/, "the figure's own ground is measured before a settle");
  assert.match(intro, /function figureTextScore/, "the figure is scored against the page's text lines");
  assert.match(intro, /function standScore/, "a stand is scored by its speech and its figure together");
  assert.match(intro, /function calmStand\(roam, point, opts, rects\) \{\s+const tpl = speechTemplate\(roam\);\s+const ground = figureGround\(roam\);/, "the near stand search weighs the figure too");
  assert.match(intro, /function wideStand\(roam, opts, rects\) \{\s+const tpl = speechTemplate\(roam\);\s+const ground = figureGround\(roam\);/, "the wide travel weighs the figure too");
  assert.doesNotMatch(intro, /figure itself, which may stand where it likes/, "the figure no longer stands exempt from the page's words");
  assert.match(intro, /parts\.figure === 0 && \(!bestClear/, "the wide travel remembers the calmest stand that keeps the figure clear of text");
  assert.match(intro, /chosen\.figureClear = bestClear/, "the wide travel hands its figure-clear stand to the settle");
  assert.match(intro, /stand\.figure > 0 && band\.figure === 0/, "a figure-clear band stand is taken over a stand that leaves the figure on prose");
  assert.match(intro, /wide\.figureClear\) stand = wide\.figureClear/, "the settle takes the figure-clear wide stand whenever the near stand leaves the figure on prose");
  assert.match(intro, /BUSY_CTRL_SEL = "button, a, input, select, textarea/, "controls are weighed as ground the speech must not cover (Nov 29, 2026)");
  assert.match(intro, /BUSY_MEDIA_SEL = "img, video, figure, canvas"/, "pictures are weighed too — the chapter tour once printed across the episode's image");
  assert.match(intro, /function settleCalm/, "the settle is enforced: ring search, page ease, clear band, wide travel — never straight over text");
  assert.match(intro, /function reweigh/, "the stand is weighed again once the page has finished moving");
  assert.match(intro, /function figureOffset/, "the figure is landed by measurement, not by a reckoning that sinks as its words arrive");
  assert.match(intro, /roam\.home = cornerPoint\(\)/, "the seat it left is remembered — home is where the keeper saw it leave from");
  assert.match(introCss, /\.spark-roam-speech::before \{[^}]*radial-gradient/,
    "the roam's words stand in a pool of shadow");
  assert.match(introCss, /\.spark-roam-speech::before \{[^}]*border-radius: 50%/,
    "the pool is soft-edged, with no border and no rectangle");
  assert.match(introCss, /\.spark-roam-visual::before \{[^}]*radial-gradient/,
    "what the Spark holds up stands in the same pool");
  const companionCss = read("docs/assets/css/spark-companion.css");
  assert.match(companionCss, /\.spark-encounter::before \{[^}]*radial-gradient/,
    "the meeting's words — the naming moment included — stand in the pool too");
  assert.match(companionCss, /\.spark-encounter::before \{[^}]*border-radius: 50%/,
    "the meeting's pool is soft-edged too — its fade completes beyond the words, so no edge shows");
  assert.match(companionCss, /@keyframes spark-pop \{\s*from \{[^}]*scale\(0\.55\)/,
    "the meeting swells up out of its corner seat, small and low");
});

test("the Spark's name is made to be read, and keeps calm ground", () => {
  /* Aaron, Nov 26, 2026, 18:06, a second screenshot from
   * his phone: the pass-five reading was better, but the
   * Spark's NAME — small, grey — sat half-buried across
   * the TODAY panel's big headline, "MIRROR" showing
   * through it. His ruling: "Its name needs to be more
   * visible also." So the name takes the pool treatment
   * too: stronger type, and a soft borderless pool of
   * shadow sized to the name under it, wherever the name
   * stands with its figure — the roaming presence on
   * every page, and the stage name on the Spark's home
   * page. And the name keeps calm ground of its own: the
   * presence weighs the page's words under the name's
   * stand and steps the name below or above its figure
   * when the beside-ground is busy — the name never sits
   * on page type, and never leaves its Spark. */
  const companionCss = read("docs/assets/css/spark-companion.css");
  assert.match(companionCss, /\.spark-presence-name \{[^}]*font-size: 1rem/,
    "the presence name stands larger");
  assert.match(companionCss, /\.spark-presence-name \{[^}]*font-weight: 700/,
    "the presence name stands weightier");
  assert.match(companionCss, /\.spark-presence-name \{[^}]*color: #fdfaf0/,
    "the presence name stands brighter");
  assert.match(companionCss, /--spark-name-pool: radial-gradient/,
    "the name's pool is a soft radial gradient of shadow");
  assert.match(companionCss, /\.spark-presence-name::before \{[^}]*background: var\(--spark-name-pool\)/,
    "a pool of shadow rides under the presence name");
  assert.match(companionCss, /\.spark-presence-name::before \{[^}]*border-radius: 50%/,
    "the name's pool is soft-edged — no box, no border, nothing rectangular");
  assert.match(companionCss, /#spark-big-name::before \{[^}]*background: var\(--spark-name-pool\)/,
    "the stage name on the Spark's home page stands in the same pool");
  assert.match(companionCss, /\.spark-presence-button\.name-below/,
    "the name can step below its figure");
  assert.match(companionCss, /\.spark-presence-button\.name-above \{[^}]*flex-direction: column-reverse/,
    "the name can step above its figure");
  const presence = read("docs/assets/js/spark-presence.js");
  assert.match(presence, /function calmName/, "the name's ground is weighed where the roam owns the stand");
  assert.match(presence, /function nameBusyLines/, "the page's own text lines are what the name avoids");
  assert.match(presence, /range\.getClientRects\(\)/, "lines are weighed, not element boxes — a stand between a headline's lines is calmer than one across its letters");
  assert.match(presence, /function nameCover/, "a stand for the name is scored by the words it would cover");
  assert.match(presence, /"name-below": \{ left: cx - nw \/ 2/,
    "the below-stand is centred on its figure — the name never leaves its Spark");
  assert.match(presence, /if \(calmName\(state !== "enter"\) === "nudged"\) return;/,
    "where every side is busy the stand itself nudges, and the walk goes on");
});

/* ── Part D: the Sphere walk (Dec 2, 2026) ─────────────────── */

test("the Sphere walk: a segment registry replaces the old four-stop tour", () => {
  assert.match(intro, /const SPHERE_SEGMENTS = \[/);
  for (const name of ["The Ring", "Today", "Turning It Yourself", "The Centre and the Hearth",
    "Opening a Day", "The Years and the Same Day", "The Doors and the Ask", "How It Grew"]) {
    assert.ok(intro.includes(`name: "${name}"`), `segment registered: ${name}`);
  }
  /* How It Grew is registered but NOT core — never in the
   * first-visit path */
  assert.match(intro, /id: "history", name: "How It Grew"[^}]*core: false/);
  assert.match(intro, /SPHERE_SEGMENTS\.filter\(\(s\) => s\.core\)/);
  /* segment 5 carries the Stage 1 answering beat */
  assert.match(intro, /asking the day/);
  assert.match(intro, /what happened here/);
});

test("the Sphere walk: one standing skip control, and the two-step rest", () => {
  assert.match(intro, /class="spark-roam-skip" hidden>Skip the walk</);
  assert.match(intro, /roam\.skipBtn\.addEventListener\("click", \(\) => end\("skip"\)\)/);
  assert.match(introCss, /\.spark-roam-skip \{[^}]*min-height: 44px/);
  assert.match(introCss, /\.spark-roam-skip \{[^}]*background: #f3c97a/);
  assert.match(intro, /WALK_REST_FIRST_MS = 45000/);
  assert.match(intro, /WALK_REST_SECOND_MS = 45000/);
  assert.match(intro, /Shall I wait here, or rest\?/);
  assert.match(intro, /I will rest\. What is left stands whenever you ask for it by name\./);
});

test("the Sphere walk: per-segment state in its own namespace, never the Whole Record", () => {
  assert.match(intro, /sof\.spark\.sphereWalk\.v1/);
  assert.match(intro, /function markSphereSegment/);
  assert.match(intro, /overviewSuggested/);
  assert.ok(!/setItem\(Core\.STORAGE_KEY/.test(intro), "the walk never writes the Spark record");
});

test("the Sphere walk: the closing beat suggests the overview once, in words only", () => {
  assert.match(intro, /That is the whole walk\. Any part of it comes back when you ask for it by name\./);
  assert.match(intro, /what can I do here/);
  /* suggested once: the mark is written as the line is shown */
  assert.match(intro, /writeSphereWalkState\(\{ overviewSuggested: true \}\)/);
});

test("the Sphere walk drives the Sphere only through the frozen public trips and camera faces", () => {
  assert.match(intro, /window\.SphereGuideTrips/);
  assert.match(intro, /sphereTrips\(\)\.goToday\(\)/);
  assert.match(intro, /openSelectedDay\(\)/);
  assert.match(intro, /goWholeYear\(\)/);
  assert.match(intro, /LivingTimeSphereCamera/);
  assert.match(intro, /LivingTimeSphereRenderer3d/);
  const companion = read("docs/assets/js/sphere-companion-layer.js");
  assert.match(companion, /window\.SphereGuideTrips = Object\.freeze\(\{/);
});
