"use strict";

// The Observatory verdict (Aaron, Nov 30, 2026, over his screenshot
// of the section: "This needs to be changed. Rethought or redone
// entirely. Or just taken out if proven not useful.").
//
// The evidence and the verdict stand in
// your_files/site-consolidated-pr-2026-11-30.md: the Archive
// console duplicated the day room's work on the Sphere page; its
// one irreplaceable kernel is the visitor's own saved records and
// the road out of them. The console comes off the page; the Local
// Archive's tools fold into the Selected day room, small; the
// store is preserved untouched and its export path stays
// reachable there. This suite fences that shape, and it is the
// signature file of the verdict's R1.7 guard declaration in
// tests/homepage-sphere.test.js.

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const root = path.resolve(__dirname, "..");
const read = relative => fs.readFileSync(path.join(root, relative), "utf8");
// The Sphere page's inline scripts were extracted to assets/js/inline/
// under the house CSP road (Dec 28, 2026); assertions about what the
// page loads must read the page as the browser assembles it — each
// extracted file's content standing where its script tag stands.
const readPageWithInline = relative => {
  const html = read(relative);
  return html.replace(/<script src="(assets\/js\/inline\/[0-9a-f]+\.js)"><\/script>/g,
    (tag, src) => `<script src="${src}"></script><script>\n${read(`docs/${src}`)}\n</script>`);
};

test("the Archive console section is off the Sphere page", () => {
  const page = read("docs/living-time-sphere.html");
  assert.equal(page.includes('id="observatory-console"'), false, "the console section is gone");
  assert.equal(page.includes('id="observatory-witness-form"'), false, "the witness form went with it");
  assert.equal(page.includes('id="obs-record-list"'), false, "the record list went with it");
  assert.equal(page.includes('id="obs-century-map"'), false, "the century map went with it");
  assert.equal(page.includes('id="obs-recurrence-results"'), false, "the recurrence lens went with it");
  assert.equal(page.includes('id="obs-quest-list"'), false, "the quests went with it");
});

test("the archive kernel stands in the day room, under its existing ids", () => {
  const page = readPageWithInline("docs/living-time-sphere.html");
  assert.ok(page.includes('id="sphere-day-archive"'), "the day-room archive block stands");
  for (const id of ["obs-record-count", "obs-export", "obs-import", "obs-import-file"]) {
    assert.ok(page.includes(`id="${id}"`), `the archive tool keeps its id: ${id}`);
  }
  const door = page.indexOf('id="sphere-day-desk-archive-door"');
  const block = page.indexOf('id="sphere-day-archive"');
  assert.ok(door >= 0 && block > door, "the block stands under the desk's archive door");
  assert.ok(page.includes('getElementById("sphere-day-archive")'), "the door scrolls to the block");
});

test("the store is preserved: keys untouched, module whole, export road wired", () => {
  const code = read("docs/assets/js/sphere/living-time-observatory-workspace.js");
  for (const key of [
    "sof.observatory.records.v2",
    "sof.question-quests.v1",
    "sof.observatory.questions.v1",
    "sof.observatory.draft.v1",
  ]) {
    assert.ok(code.includes(key), `the store key stands: ${key}`);
  }
  assert.ok(code.includes("function exportRecords("), "the export road stands");
  assert.ok(code.includes("function importRecords("), "the import road stands");
  assert.ok(code.includes('byId("obs-export")?.addEventListener'), "export stays wired by its id");
  assert.ok(code.includes('getElementById("sphere-day-archive")'), "init wakes on the day-room block");
  assert.equal(code.includes('getElementById("observatory-console")'), false, "the console gate is gone");
  const renderRecords = code.slice(code.indexOf("function renderRecords()"), code.indexOf("function renderTopTags()"));
  assert.ok(
    renderRecords.indexOf('setText("obs-record-count"') < renderRecords.indexOf('if (!list) return'),
    "the count is set before the list's early return, so it stays true with no list standing"
  );
});

test("nothing still points at the dead anchor", () => {
  const home = read("docs/index.html");
  assert.equal(home.includes("#observatory-console"), false, "the homepage no longer links to the console");
  assert.equal(home.includes("living-time-sphere.html#sphere-day-archive"), false, "the slim door carries no observatory deep link — its road opens the Sphere on Today");
  assert.match(home, /living-time-sphere\.html\?view=today&amp;marker=today&amp;source=home/, "the homepage's Sphere road opens the day room on Today");
  const sphere = read("docs/living-time-sphere.html");
  assert.ok(sphere.includes('id="sphere-day-archive"'), "the day-room block stands on the Sphere page");
  const homeInterface = read("docs/assets/js/home-living-interface.js");
  assert.equal(homeInterface.includes('"observatory-console"'), false, "the home projections no longer target the console");
});
