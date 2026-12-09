const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

/*
 * The Episode Library (docs/episodes.html) and the spine
 * extension it stands on — Unified Story Expansion steps (a)
 * and (b), built to the audit of November 23, 2026.
 *
 * What is pinned here:
 *   - the extended spine is the single source: every chapter
 *     carries its series, synopsis, relations and distinguisher
 *     fields (mark / hum / skill) folded in from the watch
 *     machinery's table;
 *   - the F5/C13 gap is closed: spark-activities derives its
 *     episode table from the spine (deriveEpisodes), adopts it
 *     through useStoryData, and the frozen fallback is pinned
 *     identical to the derivation so the two cannot drift;
 *   - chapter 1's home film is represented as the seventeenth
 *     film (openingFilm) WITHOUT becoming a spine episode (F1);
 *   - planned and scripted episodes live in their own register,
 *     outside the episode contract, and carry no film paths;
 *   - the Library page: three doors, direct links, the captions
 *     honesty line, the vision trailer as headline FEATURE —
 *     never an episode, never in the spine, never wired to the
 *     watch machinery (F4) — and progress that rides
 *     spark-activities.js only (no second tracker, no local
 *     watched store in the library module);
 *   - the parked game is never named in any file this build
 *     touched.
 */

const repoRoot = path.resolve(__dirname, "..");
const docsRoot = path.join(repoRoot, "docs");
const read = rel => fs.readFileSync(path.join(repoRoot, rel), "utf8");
const story = JSON.parse(read("docs/assets/data/codex-story.json"));

function freshActivities() {
  const modulePath = require.resolve("../docs/assets/js/spark-activities.js");
  delete require.cache[modulePath];
  return require(modulePath);
}

/* ------------------------- the spine ------------------------- */

test("every chapter carries its series, synopsis, marks, hum, skill and relations", () => {
  const seriesIds = new Set(story.series.map(s => s.id));
  for (const ch of story.chapters) {
    assert.ok(seriesIds.has(ch.series), `${ch.id} names a registered series`);
    assert.ok(ch.synopsis && ch.synopsis.length > 10, `${ch.id} carries a synopsis`);
    assert.ok(ch.mark && ch.mark.land && ch.mark.moonName && ch.mark.token,
      `${ch.id} carries its distinguisher mark (land, Moon, token)`);
    assert.ok(ch.hum && ch.hum.rootHz > 0 && ch.hum.scale && Array.isArray(ch.hum.motifHz),
      `${ch.id} carries its hum`);
    assert.ok("skill" in ch, `${ch.id} carries a skill field (null where the curriculum names none)`);
    assert.ok(Array.isArray(ch.relations), `${ch.id} carries relations`);
    for (const rel of ch.relations) {
      assert.ok(story.chapters.some(c => c.id === rel.id), `${ch.id} relates to a real chapter: ${rel.id}`);
      assert.ok(["same-land", "thread", "crosses"].includes(rel.kind), `${ch.id} relation kind is known: ${rel.kind}`);
    }
    /* The distinguisher stays nested: the Sphere's story marks
     * read top-level patternDay/moon, and a chapter must never
     * grow those (the armillary pin). */
    assert.ok(!("patternDay" in ch) && !("moon" in ch), `${ch.id} carries no top-level patternDay/moon`);
  }
});

test("the series register names the Living Circuit, registered by the bible amendment", () => {
  const lc = story.series.find(s => s.id === "the-living-circuit");
  assert.ok(lc, "the Living Circuit is registered");
  assert.equal(lc.status, "planned");
  const nr = story.series.find(s => s.id === "the-night-road");
  assert.equal(nr.status, "scripted");
  const ids = story.series.map(s => s.id);
  assert.equal(new Set(ids).size, ids.length, "series ids are unique");
});

test("the planned register: no film paths, Night Road scripted, Living Circuit five and planned", () => {
  const seriesIds = new Set(story.series.map(s => s.id));
  for (const entry of story.planned) {
    assert.ok(seriesIds.has(entry.series), `${entry.id} names a registered series`);
    assert.ok(!("film" in entry) && !("poster" in entry) && !("episode" in entry),
      `${entry.id} stands outside the episode contract — no film, no poster, no episode object`);
    assert.ok(fs.existsSync(path.join(docsRoot, entry.page)), `${entry.id} names a real destination page: ${entry.page}`);
  }
  const nightRoad = story.planned.filter(p => p.series === "the-night-road");
  assert.equal(nightRoad.length, 6, "the Night Road's six episodes are registered");
  assert.ok(nightRoad.every(p => p.status === "scripted"), "the Night Road stands as scripted, not filmed");
  const circuit = story.planned.filter(p => p.series === "the-living-circuit");
  assert.equal(circuit.length, 5, "the Living Circuit has its five episodes");
  assert.ok(circuit.every(p => p.status === "planned"), "the Living Circuit stands as planned, not filmed");
  const byTitle = Object.fromEntries(circuit.map(p => [p.title, p.page]));
  assert.equal(byTitle["The Conduit in the Hand"], "systems/t-7.html");
  assert.equal(byTitle["Sixteen Locks"], "lab.html");
  assert.equal(byTitle["The Earth's Heartbeat"], "systems/frequencies.html");
  assert.equal(byTitle["The Lattice Under the Land"], "map.html");
  assert.equal(byTitle["The Ladder of Scales"], "living-time-sphere.html");
});

test("chapter 1's home film is the seventeenth film — represented, never a spine episode (F1)", () => {
  const ch1 = story.chapters.find(c => c.n === 1);
  assert.ok(!("episode" in ch1), "chapter 1 still carries no episode object");
  const opening = story.openingFilm;
  assert.ok(opening, "the opening film is represented at the spine's top level");
  assert.equal(opening.chapterId, ch1.id);
  assert.ok(fs.existsSync(path.join(docsRoot, opening.film)), "the opening film exists");
  assert.ok(fs.existsSync(path.join(docsRoot, opening.poster)), "the opening poster exists");
  const episodeFilms = story.chapters.filter(c => c.episode).map(c => c.episode.film);
  assert.equal(episodeFilms.length, 16, "sixteen chapters carry episodes");
  assert.ok(!episodeFilms.includes(opening.film), "the home film is no chapter's episode");
  assert.equal(new Set([...episodeFilms, opening.film]).size, 17, "seventeen distinct films in one place");
});

test("every claimed film and poster exists, and no story film is orphaned", () => {
  const referenced = new Set([story.openingFilm.film]);
  for (const ch of story.chapters) {
    if (!ch.episode) continue;
    referenced.add(ch.episode.film);
    assert.ok(fs.existsSync(path.join(docsRoot, ch.episode.film)), `${ch.id} film exists`);
    assert.ok(fs.existsSync(path.join(docsRoot, ch.episode.poster)), `${ch.id} poster exists`);
  }
  const mediaDir = path.join(docsRoot, "assets/media");
  for (const name of fs.readdirSync(mediaDir)) {
    if (/^story-episode-\d+.*\.mp4$/.test(name) || name === "codex-cartoon-clip.mp4") {
      assert.ok(referenced.has(`assets/media/${name}`), `no orphan story film: ${name}`);
    }
  }
});

/* --------------------- the F5/C13 closure --------------------- */

test("deriveEpisodes folds the spine into exactly the frozen fallback table", () => {
  const Activities = freshActivities();
  const derived = Activities.deriveEpisodes(story);
  assert.ok(Array.isArray(derived), "the spine derives");
  assert.deepEqual(derived, Activities.EPISODES,
    "the spine now carries everything the frozen table held — the two cannot drift");
});

test("useStoryData adopts the spine's table; a malformed spine leaves the fallback standing", () => {
  const Activities = freshActivities();
  const altered = JSON.parse(JSON.stringify(story));
  altered.chapters[0].mark.token = "a corrected token";
  assert.equal(Activities.useStoryData(altered), true, "a well-formed spine is adopted");
  assert.equal(Activities.episodeByChapterId(altered.chapters[0].id).token, "a corrected token",
    "the watch machinery reads the spine's values, not a second copy");
  assert.equal(Activities.useStoryData(null), false);
  assert.equal(Activities.useStoryData({ chapters: [{ id: "x" }] }), false);
  assert.equal(Activities.episodeByChapterId(altered.chapters[0].id).token, "a corrected token",
    "a refused spine changes nothing");
});

test("the story layer hands its loaded spine to the watch machinery", () => {
  const layer = read("docs/assets/js/story-layer.js");
  assert.ok(layer.includes("useStoryData"), "the layer hands the story over (F5/C13)");
  assert.ok(layer.includes("assets/js/spark-activities.js"), "the lazy-load stands");
});

/* ------------------------- the Library ------------------------- */

const page = read("docs/episodes.html");
const libraryJs = read("docs/assets/js/episode-library.js");

test("the Library page stands with its three doors as equals", () => {
  for (const door of ["#watch", "#explore", "#continue"]) {
    assert.ok(page.includes(`href="${door}"`), `the ${door} door stands`);
  }
  assert.ok(page.includes('id="watch"') && page.includes('id="explore"') && page.includes('id="continue"'),
    "all three door targets stand");
  assert.ok(page.includes('id="ep-' ) === false, "cards are rendered from the spine, not hand-written");
  assert.ok(page.includes("episode-library.js"), "the library module is loaded");
  assert.ok(!page.includes("story-layer.js"), "the library renders its own cards — the story layer is not loaded here");
  assert.ok(!/<script[^>]+spark-activities\.js/.test(page),
    "the watch machinery is lazy-loaded by the module, never carried statically");
});

test("the Library says plainly that captions are not yet available", () => {
  assert.ok(page.includes("Captions are not yet available"), "the captions honesty line stands");
  assert.ok(page.includes("reading companion"), "the written chapter is named as the reading companion");
});

test("the vision trailer headlines as a FEATURE — never an episode, never in the spine (F4)", () => {
  assert.ok(page.includes("codex-vision-trailer-v3.mp4"), "the trailer film is placed");
  assert.ok(page.includes('poster="assets/media/codex-vision-trailer-v3-poster.webp"'), "poster-first");
  assert.ok(page.includes('preload="none"'), "lazy by the house pattern");
  assert.ok(fs.existsSync(path.join(docsRoot, "assets/media/codex-vision-trailer-v3.mp4")), "the film file stands in the repo");
  assert.ok(fs.existsSync(path.join(docsRoot, "assets/media/codex-vision-trailer-v3-poster.webp")), "the poster stands in the repo");
  assert.ok(!JSON.stringify(story).includes("codex-vision-trailer"), "the trailer is nowhere in the spine");
  const feature = page.slice(page.indexOf("library-feature"), page.indexOf('id="continue"'));
  assert.ok(!feature.includes("data-story-slot"), "the feature is never wired as an episode");
  assert.ok(feature.includes("Feature presentation"), "it is presented as a feature");
});

test("cards ride the watch machinery's own figure contract; progress is read, never re-tracked", () => {
  assert.ok(libraryJs.includes('"story-episode"') || libraryJs.includes("'story-episode'") || libraryJs.includes("story-episode"),
    "the figures carry the story-episode class the machinery observes");
  assert.ok(libraryJs.includes("data-story-slot") && libraryJs.includes("data-story-chapter"),
    "each card stands in a named story slot, by chapter id");
  assert.ok(libraryJs.includes("useStoryData"), "the module hands the spine to the watch machinery");
  assert.ok(libraryJs.includes("foldWatches") && libraryJs.includes("createRepositoryResolver"),
    "Continue reads the keeper's place through the same fold and resolver");
  assert.ok(!libraryJs.includes("localStorage"), "the library keeps no watched store of its own");
  assert.ok(!libraryJs.includes("createWatchTracker"), "the coverage tracker is never rebuilt here");
});

test("planned and scripted episodes render apart, with no player", () => {
  assert.ok(page.includes('id="planned"'), "the planned shelf stands apart on the page");
  assert.ok(libraryJs.includes("planned"), "the shelf renders from the spine's planned register");
  const plannedRender = libraryJs.slice(libraryJs.indexOf("renderPlanned"));
  assert.ok(!plannedRender.includes("episodeFigure("), "no planned entry is ever given a player");
});

test("the white paper no longer describes the trailer as awaiting approval", () => {
  const paper = read("docs/codex-white-paper.html");
  assert.ok(!paper.includes("first six clips generated"), "the six-clips line is gone");
  assert.ok(!paper.includes("gated on the author's approval of the script"), "the approval gate line is gone");
  assert.ok(paper.includes("Episode Library"), "the paper names the trailer's placed home");
});

test("the growth record carries the Library at index 130, under the account entry, the purchases entry, the one-door entry, the calendar-edition entry, the acting-Spark entry, the storefront entry, the calendar entry, the second-lock entry, the till-fix entry, the site-living entry, the polish-and-reset entry, the Spark-knows-the-way entry, the consolidated entry, the Hearth-always entry, the layered-years entry, the hidden-days entry, the Nov 30 Witness tending entry, the password entry, the Circle entry, the story-panel entry, the closer-look entry, the Sphere-reorganization entry, the Hearth-centre entry, the speech-readability entry, the site-wide-Spark entry, the Sphere-online entry, the preview-truth entry, the Stall-store entry, the Aiyana-Spark entry, the crew-roster entry, the front-rooms-remade entry, the account-carry entry, the Nov 29 Witness tending entry, the Their Home entry, the Whistle entry, the Whole Record entry, the Stall-clarity entry, the stage-lights entry, the unified-goods entry, the tills entry, the Nov 28 Witness tending entry, the equation entry, the house-day entry, the stage-fit entry, the stall-detail entry, the sphere-experience entry, the stall-road entry, the Nov 27 Witness tending entry, the markers entry, the living-build entry, the Story Door entry, the lag-pass entry, the poster entry, the Remake-swap entry, the panel-dock entry, the One Word entry, the Hebrew-chapters entry, the Moons entry, the doorway entry, the Library-room entry, the one-Spark entry, the card-faces entry, the card-album entry, the frequency entry, the Sphere-paints entry, the Stall entry, the Hearth entry, the Spark-character entry, the Echo entry, the menu entry, the seed-voices entry, the own-day entry, the Long Line entry, the Witness Method entry, the davar entry, the episodes-door entry, the Garden-tending entry, the registry entry, the film-swap entry, the Spark-film entry, the teach entry, the Hebrew-voice entry, the Spark-speaks entry, the story-web entry, the school-paths entry, the hidden-weight entry, the one-navigation entry, the scripture entry, the install-card entry, the label entry, the root-refashions entry, the mint entry, the one-statement entry, the Nov 25 Witness tending entry, the app-bridge entry and the pinned head", () => {
  const updates = JSON.parse(read("docs/assets/data/codex-updates.json"));
  assert.equal(updates[81].title, "The story films, made clean", "the film-swap entry stands at the head");
  assert.equal(updates[82].title, "The Spark leads the way in", "the Spark-film entry stands under the film-swap entry");
  assert.equal(updates[83].title, "The Spark leads the Manifest Practice", "the teach entry stands at the head");
  assert.equal(updates[84].title, "The word studies gain their Hebrew voice: the pronunciation layer", "the Hebrew-voice entry stands at the head");
  assert.equal(updates[85].title, "The Spark speaks: spoken conversation where the companion and the Guide live", "the Spark-speaks entry stands at the head");
  assert.equal(updates[86].title, "The story web is finished weaving", "the story-web entry stands at the head");
  assert.equal(updates[87].title, "The school has paths: the Practices room is its root", "the school-paths entry stands at the head");
  assert.equal(updates[88].title, "The hidden weight is shed: doors now carry what is behind them", "the hidden-weight entry stands at the head");
  assert.equal(updates[89].title, "One navigation: the second menu is folded away", "the one-navigation entry stands at the head");
  assert.equal(updates[90].title, "Scripture learns to be heard: a Listen control on all ninety chapters", "the scripture entry stands at the head");
  assert.equal(updates[91].title, "One install card for the whole site", "the install-card entry (PR #338, landed Nov 25 without an entry) stands under the scripture entry");
  assert.equal(updates[92].title, "The Sphere's day labels stopped sticking", "the label entry (PR #330, landed Nov 25 without an entry) stands under the install-card entry");
  assert.equal(updates[93].title, "The front rooms refashioned: two install doors, a buy-today shop, a top-shelf library, and one flow for the day", "the root-refashions entry stands under the label entry");
  assert.equal(updates[94].title, "A Spark is minted once", "the mint entry stands under it");
  assert.equal(updates[95].title, "The Sphere says each thing once", "the one-statement entry stands under the mint entry");
  assert.equal(updates[96].title, "Witness tended its page on the day the front rooms were refashioned", "the Nov 25 Witness tending entry stands under the one-statement entry");
  assert.equal(updates[97].title, "The site learned to ask before it reaches for the app", "the app-bridge entry stands under the tending entry");
  assert.equal(updates[131].url, "./episodes.html", "the Library entry stands at index 131 (the account entry above that, the purchases entry above that, the one-door entry above that, the calendar-edition entry above that, the acting-Spark entry above that, the storefront entry above that, the calendar entry above that, the second-lock entry above that, the till-fix entry above that, the site-living entry above that, the polish-and-reset entry above that, the Spark-knows-the-way entry above that, the consolidated entry above that, the Hearth-always entry above that, the layered-years entry above that, the hidden-days entry above that, the Nov 30 Witness tending entry above that, the password entry above that, the Circle entry above that, the story-panel entry above that, the closer-look entry above that, the Sphere-reorganization entry above that, the Hearth-centre entry above that, the speech-readability entry above that, the Nov 29 Witness tending entry above that, the Their Home entry above that, the Whistle entry above that, the Whole Record entry above that, the Stall-clarity entry above that, the stage-lights entry above that, the unified-goods entry above that, the tills entry above that, the Nov 28 Witness tending entry above that, the equation entry above that, the house-day entry above that, the stage-fit entry above that, the stall-detail entry above that, the sphere-experience entry above that, the stall-road entry above that, the Nov 27 Witness tending entry above that, the markers entry above that, the living-build entry above that, the Story Door entry above that, the lag-pass entry above that, the poster entry above that, the Remake-swap entry above that, the panel-dock entry above that, the One Word entry above that, the Hebrew-chapters entry above that, the Moons entry above that, the doorway entry above that, the Library-room entry above that, the one-Spark entry above that, the card-faces entry above that, the card-album entry above that, the frequency entry above that, the Sphere-paints entry above that, the Stall entry above that, the Hearth entry above that, the Spark-character entry above that, the Echo entry above that, the menu entry above that, the seed-voices entry above that, the own-day entry above that, the Long Line entry above that, the Witness Method entry above that, the davar entry above that, the episodes-door entry above that, the Garden-tending entry above that, the registry entry above that, the film-swap entry above that, the Spark-film entry above that, the teach entry above that, the Hebrew-voice entry above that, the Spark-speaks entry above that, the story-web entry above that, the school-paths entry above that, the hidden-weight entry above that, the one-navigation entry above that, the scripture entry above that, the install-card entry above that, the label entry above that, the root-refashions entry above that, the mint entry above that, the one-statement entry above that, the Nov 25 Witness tending entry above that, the app-bridge entry above that, the Sphere's breathing entry landed above it in PR #267, the one-story entry above that in PR #270, the Sphere details entry above that in PR #272, the Free the Spark rename entry above that, the site-wide metadata entry above that, the Genesis profile entry above that, the Spark fence entry above that, the Spark inhabitant entry above that, the Spark keeper's-ways entry above that, the Spark tricks entry above that, the Spark home entry above that, the Spark seasons entry above that, the Spark road entry above that, the Sphere app-mode entry above that, the Witness tending entry above that, the sky rule entry above that, the stale-lines entry above that, the mobile-shape entry above that, the accounts entry above that, the stage entry above that, the arrival entry above that, and the one-redesign entry above that, and the shop-shelf entry above that, and the Spark scheduling entry above that, and the sphere-performance entry above that, and the honesty entry above that, and the theory-doorway-merges entry above that, and the ease entry above that, and the home-merges entry above that, and the sphere-upgrade entry above that)");
  assert.equal(updates[131].date, "2026-11-23");
  /* M14 (front-page redesign, Dec 8, 2026): the homepage growth
   * panel retired with the old front page; the Timeline's growth
   * lane is the record's standing mirror now. */
  const timeline = read("docs/timeline.html");
  assert.match(timeline, /data-timeline-growth-count/, "the Timeline names the growth record's count");
  assert.match(timeline, /data-timeline-growth/, "the Timeline carries the growth lane");
  const timelineJs = read("docs/assets/js/timeline.js");
  assert.ok(timelineJs.includes('fetchJson("assets/data/codex-updates.json")'), "the Timeline lane loads the growth record itself");
  assert.ok(timelineJs.includes("const entries = [...updates].sort"), "the Timeline lane orders the whole record before rendering it");
  assert.ok(updates.some((entry) => entry.title === "The Pattern Calendar's third edition"), "the calendar-edition entry stands in the record the Timeline renders");
  const index = read("docs/index.html");
  assert.ok(!index.includes("data-le-growth"), "the slim front door carries no second growth mirror");
});

test("the parked game is never named in anything this build touched", () => {
  const touched = [
    "docs/episodes.html",
    "docs/assets/js/episode-library.js",
    "docs/assets/css/episode-library.css",
    "docs/assets/data/codex-story.json",
    "docs/assets/js/spark-activities.js",
    "docs/assets/js/story-layer.js"
  ];
  for (const rel of touched) {
    assert.ok(!/noods/i.test(read(rel)), `${rel} never names the parked game`);
  }
});
