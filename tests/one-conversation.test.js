"use strict";

/*
 * One conversation everywhere + the house signary
 * (Dec 13, 2026 — Aaron: "It seems we have 2 different types
 * of chats that are conflicting with each other. And the new
 * one needs to fit better for the phone and look nicer. Make
 * it the main one all through and use symbols where needs
 * and ever emoji etc. Create our own emoji that goes with
 * our whole project. Give him lots of emoji and things to
 * use to liven up the chat. Same thing for emoji on
 * everywhere else applicable. Emoji. Signs symbols. Signals
 * etc. We need a lot.")
 *
 * These tests pin the round's promises:
 *   - exactly ONE conversation shape serves every seat: the
 *     display seats open the sheet (dimmed page, foot of the
 *     screen), and the old standing-open ds-panel is gone
 *     from code and dress alike;
 *   - the keeper's conversation is phone-fit: a bottom sheet
 *     on a phone, a scrim while it stands open, a solid panel
 *     (no page words bleed through);
 *   - the house signary stands whole: a large set in four
 *     families, every entry drawn, named, and carrying its
 *     meaning in the manifest, no stock artwork;
 *   - the conversation's choices carry signary marks, and
 *     every purpose line in both conversations states its
 *     purpose in one plain line;
 *   - no em dash stands in a Spark line of either
 *     conversation (Aaron's rule, Dec 11, 2026).
 */

const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");

const presence = read("docs/assets/js/spark-presence.js");
const presenceCss = read("docs/assets/css/spark-companion.css");
const display = read("docs/assets/js/display-sparks.js");
const displayCss = read("docs/assets/css/display-sparks.css");

test("one conversation: the display seats open the sheet, the old panel is retired whole", () => {
  assert.ok(!display.includes("ds-panel"), "display-sparks.js builds no ds-panel");
  assert.ok(!displayCss.includes(".ds-panel"), "display-sparks.css dresses no ds-panel");
  assert.match(display, /ds-conversation-sheet/, "the display seat builds the conversation sheet");
  assert.match(display, /ds-conversation-backdrop/, "the display seat dims the page behind its sheet");
  assert.match(display, /function openConversation\(\)/, "the sheet opens from the seat");
  assert.match(display, /head\.addEventListener\("click"/, "a tap on the Spark opens it, nothing else does");
  assert.match(display, /sheet\.hidden = true/, "the sheet stands closed until the tap");
  assert.match(displayCss, /\.ds-conversation-sheet \{[^}]*position: fixed/, "the sheet is anchored to the screen");
  assert.match(displayCss, /\.ds-conversation-sheet \{[^}]*bottom: 12px/, "the sheet's foot stands on the screen's foot");
  assert.match(displayCss, /\.ds-conversation-sheet \{[^}]*max-height: 78dvh/, "the sheet's height is capped on a phone");
  assert.match(displayCss, /\.ds-conversation-sheet \{[^}]*rgba\(10, 15, 28, 0\.97\)/, "the sheet stands solid, no bleed-through");
  assert.match(displayCss, /\.ds-conversation-backdrop \{[^}]*rgba\(3, 6, 12, 0\.55\)/, "the page rests dimmed behind the sheet");
});

test("one conversation: the keeper's panel is phone-fit, dimmed, and solid", () => {
  assert.match(presence, /is-phone-sheet/, "the presence builds the phone sheet");
  assert.match(presence, /matchMedia\("\(max-width: 700px\)"\)/, "the sheet shape is chosen by the phone's width");
  assert.match(presence, /is-conversation/, "the host marks the standing conversation");
  assert.match(presenceCss, /\.spark-presence\.is-conversation::before \{[^}]*background: rgba\(3, 6, 12, 0\.52\)/, "the page rests dimmed while the conversation stands");
  assert.match(presenceCss, /\.spark-presence\.is-conversation \.spark-presence-bubble \{[^}]*rgba\(10, 15, 28, 0\.97\)/, "the panel stands solid while the conversation stands");
  assert.match(presenceCss, /\.spark-presence-bubble\.is-phone-sheet \{[^}]*max-height: 78dvh/, "the phone sheet's height is capped");
  assert.match(presenceCss, /\.spark-presence-bubble\.is-phone-sheet \{[^}]*overflow-y: auto/, "the phone sheet scrolls inside itself");
  assert.match(presenceCss, /\.spark-presence-bubble\.is-phone-sheet \{[^}]*width: calc\(100vw - 24px\)/, "the phone sheet is sized to the phone");
});

test("one conversation: only the two named instruments stand apart, and they are named as such", () => {
  const guide = read("docs/assets/js/sphere-spark-guide.js");
  const guideTalk = read("docs/assets/js/codex-guide-talk.js");
  assert.ok(guide.length > 0 && guideTalk.length > 0, "both instruments stand, audited and named in the round's paper");
  // Neither is a seat conversation: the guide is the Sphere
  // seat's walking hand (R1.7-adjacent) and the Guide page's
  // panel is a plainly labelled program on one page.
  assert.ok(!guide.includes("ds-conversation-sheet") || guide.includes("display-sphere-seat"),
    "the Sphere guide rides its own seat, as audited");
});

const manifest = JSON.parse(read("docs/assets/signary/manifest.json"));

test("the house signary: a large set in four families, every entry drawn and named with its meaning", () => {
  assert.ok(manifest.entries.length >= 60, "the set is large (" + manifest.entries.length + " entries)");
  const fams = {};
  for (const e of manifest.entries) {
    fams[e.family] = (fams[e.family] || 0) + 1;
    assert.ok(e.name && e.meaning, e.id + " is named with its meaning");
    const svg = read("docs/assets/signary/" + e.file);
    assert.match(svg, /<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 128 128"/, e.id + " is a drawn SVG");
    assert.ok(svg.includes("<title>" + e.name + "</title>"), e.id + " carries its name in the drawing");
  }
  for (const fam of ["emoji", "signs", "symbols", "signals"]) {
    assert.ok(fams[fam] >= 10, "the " + fam + " family stands large (" + (fams[fam] || 0) + ")");
  }
  const txt = read("docs/assets/signary/manifest.txt");
  for (const e of manifest.entries) assert.ok(txt.includes(e.id), e.id + " stands in the plain manifest");
});

test("the house signary: the families Aaron named stand in it", () => {
  const ids = new Set(manifest.entries.map((e) => e.id));
  for (const id of ["moon-new", "moon-crescent", "moon-half", "moon-gibbous", "moon-full",
    "turn-day", "turn-lunar", "turn-elder", "grand-thirteen",
    "element-fire", "element-water", "element-earth", "element-air", "element-light", "element-shadow",
    "the-hearth", "the-wheel", "the-seed", "the-scroll", "the-stone", "the-eye",
    "pattern-day", "moon-day", "day-out-of-time", "year-gate",
    "factor-energy", "factor-information", "factor-intention", "factor-memory", "factor-flow", "factor-consciousness",
    "go", "rest", "sealed", "waiting", "look-here", "well-done", "careful"]) {
    assert.ok(ids.has(id), id + " stands in the signary");
  }
});

test("the conversation's choices carry the signary, in both conversations", () => {
  for (const sign of ["symbols/pattern-day.svg", "signals/look-here.svg", "symbols/place-road.svg",
    "signs/the-wheel.svg", "signs/the-eye.svg", "signals/listen.svg", "signals/go.svg"]) {
    assert.ok(presence.includes('"' + sign + '"'), "the keeper's conversation carries " + sign);
    assert.ok(fs.existsSync(path.join(root, "docs/assets/signary", sign)), sign + " is a drawn entry");
  }
  for (const sign of ["signals/question.svg", "symbols/pattern-day.svg", "signals/look-here.svg"]) {
    assert.ok(display.includes('"' + sign + '"'), "the display conversation carries " + sign);
  }
  assert.match(presenceCss, /\.spark-panel-choice-sign \{/, "the choice mark is dressed in the keeper's conversation");
  assert.match(displayCss, /\.ds-choice \.spark-panel-choice-sign/, "the choice mark is dressed in the display conversation");
});

test("every choice in both conversations states its purpose in one plain line", () => {
  const purposes = [];
  for (const m of presence.matchAll(/choiceBtn\("[^"]+", "([^"]+)"/g)) purposes.push(m[1]);
  for (const m of display.matchAll(/choice\("[^"]+", "([^"]+)"/g)) purposes.push(m[1]);
  assert.ok(purposes.length >= 10, "the choices stand counted (" + purposes.length + ")");
  for (const p of purposes) {
    assert.ok(p.length > 10 && p.endsWith("."), "a purpose in one plain line: " + p);
    assert.ok(!p.includes("—"), "no em dash in a Spark line: " + p);
  }
});
