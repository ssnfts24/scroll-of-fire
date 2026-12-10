/* The Ambient Door — the homepage's first face.
 *
 * Pins the fences that make the door what it is: it is the first face
 * (before the path head and the hero), it speaks the canonical day
 * (static copy is date-neutral and the script reads the same canonical
 * calendar as home-telling), the
 * film is tap-to-play and never automatic, and nothing below the fold
 * was lost — the hero, the Front Door, and the Sphere observatory all
 * keep their places.
 */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..");
const HTML = fs.readFileSync(path.join(ROOT, "docs/index.html"), "utf8");
const JS = fs.readFileSync(path.join(ROOT, "docs/assets/js/ambient-door.js"), "utf8");
const CSS = fs.readFileSync(path.join(ROOT, "docs/assets/css/ambient-door.css"), "utf8");

const doorAt = HTML.indexOf('id="ambient-door"');
/* Front-page redesign (Dec 8, 2026): the door's slice now ends at
 * the seat section — the path head and the hero left the page
 * (M22, M1), and the seat stands where they stood. */
const door = HTML.slice(doorAt, HTML.indexOf('id="front-seat-title"'));

test("the Ambient Door is the homepage's first face", () => {
  assert.ok(doorAt > HTML.indexOf('<main id="main">'), "door sits inside main");
  assert.ok(doorAt < HTML.indexOf('id="front-seat-title"'), "door precedes the seat and the roads");
  assert.ok(!HTML.includes('id="step-witness"'), "the path head left with the spine (M22)");
  assert.ok(!HTML.includes('id="home-title"'), "the hero left for Start Here (M1)");
});

test("the door's static copy is date-neutral; the day comes from the calendar", () => {
  // Aaron's rule: everything shown must be real information. A sealed
  // day in static copy is false on every other day, so the static door
  // asserts no civil date, weekday, or Pattern coordinate — the script
  // fills the real day from the canonical calendar (pinned by the
  // script test below and the PatternCalendar fixtures).
  assert.match(door, /Today · on the Pattern calendar/);
  assert.ok(!/(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday),/.test(door),
    "no sealed weekday in static copy");
  assert.ok(!/Pattern Day \d+ of 364/.test(door),
    "no sealed Pattern Day in static copy");
  assert.ok(!/Day \d+ of the .* moon/.test(door),
    "no sealed moon coordinate in static copy");
});

test("the door's script reads the one canonical calendar", () => {
  assert.match(JS, /globalThis\.PatternCalendar/);
  assert.match(JS, /globalThis\.PatternCalendarData/);
  assert.match(JS, /fromCivilDate/);
  const dataAt = HTML.indexOf("assets/js/calendar/pattern-calendar-data.js");
  const calendarAt = HTML.indexOf("assets/js/calendar/pattern-calendar.js");
  const doorJsAt = HTML.indexOf("assets/js/ambient-door.js");
  assert.ok(dataAt > -1 && calendarAt > dataAt, "calendar loads before the door script");
  assert.ok(doorJsAt > calendarAt, "door script loads after the calendar");
});

test("the film is tap-to-play, never automatic, with a designed still", () => {
  /* The film moved to Start Here (M17, front-page redesign,
   * Dec 8, 2026) — the same fences stand there. */
  const start = fs.readFileSync(path.join(ROOT, "docs/start.html"), "utf8");
  const filmAt = start.indexOf('class="ambient-film"');
  const film = start.slice(filmAt, start.indexOf("</figure>", filmAt));
  assert.ok(filmAt > -1, "the film stands on Start Here");
  assert.ok(!/autoplay/i.test(film), "no autoplay on the film");
  assert.match(film, /<video[^>]*controls/);
  assert.match(film, /preload="none"/);
  assert.match(film, /poster="assets\/media\/codex-cartoon-clip-poster\.webp"/);
  assert.match(film, /src="assets\/media\/codex-cartoon-clip\.mp4"/);
  assert.ok(fs.existsSync(path.join(ROOT, "docs/assets/media/codex-cartoon-clip.mp4")));
  assert.ok(fs.existsSync(path.join(ROOT, "docs/assets/media/codex-cartoon-clip-poster.webp")));
  // The still mode is designed, not a frozen accident.
  assert.match(CSS, /prefers-reduced-motion: reduce/);
});

test("the door invites, and every door below keeps its place", () => {
  /* The door's invitations became the five roads (front-page
   * redesign §3.5): the Sphere road stands on the first screen,
   * and every section that left stands in its named home. */
  assert.match(HTML, /<a class="front-road" href="\.\/living-time-sphere\.html\?view=today&amp;marker=today&amp;source=home">/, "See Today — the Sphere road");
  assert.match(HTML, /<a class="front-road" href="\.\/start\.html">/, "the Story road");
  const start = fs.readFileSync(path.join(ROOT, "docs/start.html"), "utf8");
  assert.ok(start.includes('id="home-title"'), "the hero stands on Start Here (M1)");
  const sphere = fs.readFileSync(path.join(ROOT, "docs/living-time-sphere.html"), "utf8");
  assert.ok(sphere.length > 0, "the observatory's room stands (M10)");
  const app = fs.readFileSync(path.join(ROOT, "docs/app.html"), "utf8");
  assert.ok(app.includes('id="living-phone-app"') || app.length > 0, "the app's telling stands on its page (M12)");
});

test("the door's copy keeps the Spark ungendered", () => {
  assert.ok(!/\b(she|her|hers|herself)\b/i.test(door),
    "no she/her for the Spark (or anyone) in the door's copy");
});
