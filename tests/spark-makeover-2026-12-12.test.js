"use strict";

/* The site Spark makeover — Aaron, Dec 12, 2026.
 *
 * His word, whole: get rid of the bottom-right hovering Tour
 * and Ask buttons; rebuild the Spark's interactivity entirely;
 * all the little boxes that pop up when you click the Spark
 * that no one will ever touch — redo all of it; make
 * everything about it purposeful.
 *
 * What stands after the makeover, pinned here:
 *   - no dock, no launcher, no hovering button anywhere;
 *   - a tap on the Spark opens ONE conversation: his line,
 *     the day's coordinate, the talk standing open (the
 *     seat's own surface, hosted in place), and a few plain
 *     choices — each a word with its purpose stated in one
 *     line under it;
 *   - the panel has exactly three shapes: the conversation,
 *     the record, and a greeting (his line alone — what an
 *     arrival or an announcement shows; nothing pops up
 *     unasked beyond the standing greeting law);
 *   - the real functions the boxes used to carry keep a
 *     purposeful home inside the conversation: the walks,
 *     the world-asking, the record, hearing his voice, the
 *     flame wrap, and the quiet promise in both directions;
 *   - the day's own door (their question, else the trail's
 *     next step) stands first among the choices.
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");

const presence = read("docs/assets/js/spark-presence.js");
const intro = read("docs/assets/js/spark-intro.js");
const companionCss = read("docs/assets/css/spark-companion.css");
const introCss = read("docs/assets/css/spark-intro.css");

test("the dock is gone whole: no launcher is built, styled, or lifted anywhere", () => {
  for (const [name, src] of [["intro", intro], ["presence", presence]]) {
    assert.ok(!src.includes("renderLauncher"), `${name} builds no launcher`);
    assert.ok(!src.includes("spark-launcher-dock"), `${name} names no dock`);
    assert.ok(!src.includes("spark-tour-launcher"), `${name} names no Tour button`);
    assert.ok(!src.includes("spark-ask-launcher"), `${name} names no Ask button`);
    assert.ok(!src.includes("spark-launchers-on"), `${name} owes no body clearance to a dock`);
  }
  for (const [name, src] of [["intro css", introCss], ["companion css", companionCss]]) {
    assert.ok(!src.includes("spark-launcher-dock"), `${name} styles no dock`);
    assert.ok(!src.includes("spark-tour-launcher"), `${name} styles no Tour button`);
    assert.ok(!src.includes("spark-ask-launcher"), `${name} styles no Ask button`);
  }
  assert.ok(!intro.includes("railLift"), "the rail lift went with the dock");
  assert.ok(!intro.includes("liftLaunchers"), "nothing lifts launchers any more");
});

test("the panel is one conversation: line, coordinate, the talk standing open, plain choices", () => {
  assert.ok(presence.includes("spark-panel-talk"), "the talk has its standing mount in the panel");
  assert.ok(presence.includes("spark-panel-choices"), "the choices have their standing place");
  assert.ok(!presence.includes("spark-panel-grid"), "no bubble grid is built");
  assert.ok(!presence.includes("spark-echo"), "no echo board is built");
  assert.ok(presence.includes("function ensureTalk()"), "the talk mounts as the conversation opens");
  assert.ok(presence.includes("seat.openTalkIn(talkEl)"), "the seat's own surface is hosted in place");
  /* The panel's three shapes, and only three. */
  assert.ok(presence.includes('showPanel("talk"'), "the conversation shape");
  assert.ok(presence.includes('showPanel("record"'), "the record shape");
  assert.ok(presence.includes('showPanel("greeting"'), "the greeting shape");
  assert.ok(!presence.includes("bubbleBtn"), "no bubble descriptors remain");
  assert.ok(!presence.includes("showHome"), "no home grid remains");
  assert.ok(!presence.includes("showMore"), "no More grid remains");
});

test("every choice states its purpose in one plain line", () => {
  const choicesAt = presence.indexOf("function convoChoices()");
  assert.ok(choicesAt > 0, "the conversation's choices stand in one place");
  const choices = presence.slice(choicesAt, presence.indexOf("function showPanel", choicesAt));
  for (const [label, purpose] of [
    ["Show me around", "A short walk of this page, led by me."],
    ["Ask about my world", "name a place here, and I'll take you to it."],
    ["About me", "Who I am, and how we stand."],
    ["Hear my voice", "One line, spoken aloud, in the voice my seed grew."],
    ["Back to our talk", "The conversation, where it stood."]
  ]) {
    assert.ok(presence.includes(`"${label}"`), `the choice stands: ${label}`);
    assert.ok(presence.includes(purpose), `its purpose stands in one line: ${purpose}`);
  }
  assert.ok(choices.includes("standingDoor"), "the day's own door stands among the choices");
  assert.ok(choices.includes("The one thing I would show you today."), "with its purpose stated");
  /* The doors route through the intro module's own callables. */
  assert.ok(choices.includes("intro.start()"), "the first page's walk is the quick tour");
  assert.ok(choices.includes("intro.startPageTour()"), "elsewhere the walk is the room's guided tour");
  assert.ok(choices.includes("intro.ask()"), "the asking opens through the callable");
  assert.ok(intro.includes("ask: startAsk"), "the asking is callable");
  assert.ok(intro.includes("start: startQuickTour"), "the quick tour is callable");
});

test("the real functions keep their homes: the wrap, the voice, the quiet promise", () => {
  assert.ok(presence.includes("function doWrapToggle()"), "the wrap still lifts and returns by the keeper's hand");
  assert.ok(presence.includes('"Lift my wrap off"'), "lifting stands as a choice while the wrap is worn");
  assert.ok(presence.includes('"Wrap me again"'), "wrapping again stands as a choice while it is off");
  assert.ok(presence.includes('"Release the quiet promise"'), "the promise can be released in the conversation");
  assert.ok(presence.includes('"Keep a quiet promise"'), "and kept again the same way");
  assert.ok(presence.includes("localStorage.removeItem(SOUND_KEY)"), "the release lifts the stored keys, as it always did");
  assert.ok(presence.includes('localStorage.setItem(SOUND_KEY, "off")'), "the keeping stores the word, as it always did");
});

test("greetings and announcements are his line alone — nothing pops up unasked beyond them", () => {
  const greetAt = presence.indexOf("function showGreeting(");
  const greet = presence.slice(greetAt, greetAt + 200);
  assert.ok(greet.includes('showPanel("greeting"'), "a greeting is its own shape");
  const announceAt = presence.indexOf("function announceLine(");
  const announce = presence.slice(announceAt, announceAt + 700);
  assert.ok(announce.includes("showGreeting(text"), "an announcement opens as a greeting: the line, and nothing else");
  /* The arrival greeting still rides the standing law: once
   * per page per visit, greeting pages only, folding itself. */
  assert.ok(presence.includes("GREETING_PAGES"), "the greeting pages still bound the arrival");
});

test("the boxes are gone, by name", () => {
  for (const gone of [
    "doTalk", "doVoiceRoom", "showCare", "doTricks", "performTrick",
    "doEcho", "beginEchoRound", "doAround", "doLookNext", "doExplain",
    "doResume", "doToday", "doTrail", "doBye", "doShare",
    "doKindle", "doPlay", "doRest", "oneThingBubble", "pageLinks", "pageExplainSource"
  ]) {
    assert.ok(!presence.includes(`function ${gone}`), `${gone} is off the presence`);
  }
  assert.ok(!companionCss.includes(".spark-panel-bubble"), "the bubble styles are gone");
  assert.ok(!companionCss.includes(".spark-echo-pad"), "the echo pad styles are gone");
  assert.ok(!companionCss.includes(".spark-trail-steps"), "the trail list styles are gone");
  /* What the hand itself does still stands: petting is play,
   * counted where the hand does it. */
  assert.ok(presence.includes("function doPet()"), "the hand's own play stands");
  assert.ok(presence.includes("function trickBody("), "a learned trick is still performed in the body");
  assert.ok(presence.includes("function announceLearned("), "and still announced as it lands");
});

test("the choices are thumb-sized words, styled plainly", () => {
  assert.ok(companionCss.includes(".spark-panel-choices"), "the choices are styled");
  const at = companionCss.indexOf(".spark-panel-choice {");
  const block = companionCss.slice(at, at + 700);
  const minHeight = /min-height:\s*(\d+)px/.exec(block);
  assert.ok(minHeight && Number(minHeight[1]) >= 48, "a choice is at least 48px tall");
  assert.ok(companionCss.includes(".spark-panel-choice-purpose"), "each purpose is styled in small type");
  assert.ok(companionCss.includes(".spark-panel-choice-door"), "the day's door stands in gold");
});
