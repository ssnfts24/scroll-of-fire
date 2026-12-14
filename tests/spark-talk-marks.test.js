"use strict";

/*
 * The Messenger shape on the site's one conversation
 * (Dec 13, 2026, the site half of the round whose app half
 * is Sparkfellow 1.25.0). These tests pin the pure core of
 * spark-talk-marks.js and the shape's standing promises:
 *   - one reaction stands per line; the latest stands;
 *     choosing the standing one again lifts it;
 *   - every dislike placement AND lift enters the ledger,
 *     and the tech-email hook stands named and EMPTY
 *     (NO_SINK; every placement an unsent notice);
 *   - pin, edit, unsend, and reply links round-trip the
 *     store; a damaged store is refused whole;
 *   - day dividers name the Pattern day, with no em dash
 *     in any line this module speaks (Aaron's rule);
 *   - the seat loads the module the keeping's way, and the
 *     module registers through SparkAgentSeat.attach.
 */

const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const Marks = require("../docs/assets/js/spark-talk-marks.js");
const root = path.join(__dirname, "..");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");

test("one reaction stands per line; re-choosing lifts it", () => {
  const s = Marks.createStore();
  const id = Marks.allocLineId(s);
  let r = Marks.setReaction(s, id, "like", { at: 1 });
  assert.equal(r.standing, "like");
  r = Marks.setReaction(s, id, "heart", { at: 2 });
  assert.equal(r.standing, "heart");
  assert.equal(s.reactions[id], "heart");
  r = Marks.setReaction(s, id, "heart", { at: 3 });
  assert.equal(r.standing, null);
  assert.equal(s.reactions[id], undefined);
});

test("the dislike ledger keeps placements and lifts, and the hook stands empty", () => {
  const s = Marks.createStore();
  const id = Marks.allocLineId(s);
  const placed = Marks.setReaction(s, id, "dislike", { who: "spark", text: "a line", at: 10, day: "Pattern Day 241" });
  assert.equal(placed.events.length, 1);
  assert.equal(placed.events[0].type, "placed");
  assert.equal(placed.events[0].text, "a line");
  // The hook: NO_SINK stands wired, fires nowhere, and
  // every placement is an unsent notice a future sink
  // answers for.
  assert.equal(Marks.TechNoticeSink.sink, Marks.NO_SINK);
  Marks.TechNoticeSink.fire(placed.events[0]); // must not throw, must not send
  assert.equal(Marks.unsentNotices(s).length, 1);
  const lifted = Marks.setReaction(s, id, "like", { at: 11 });
  assert.equal(lifted.events[0].type, "lift");
  assert.equal(s.ledger.filter((e) => e.type === "placed").length, 1);
  assert.equal(s.ledger.filter((e) => e.type === "lift").length, 1);
  // A dislike changed away and later re-placed is a
  // second placement, kept as its own.
  Marks.setReaction(s, id, "dislike", { who: "spark", text: "a line", at: 12 });
  assert.equal(Marks.unsentNotices(s).length, 2);
});

test("pin, edit, unsend, and reply links round-trip the store", () => {
  const s = Marks.createStore();
  const a = Marks.allocLineId(s);
  const b = Marks.allocLineId(s);
  Marks.applyPin(s, { lineId: a, who: "spark", text: "keep this", at: 5 });
  Marks.applyEdit(s, b, "the new words", 6);
  Marks.recordReply(s, { ask: b, target: a, quoted: "keep this", at: 7 });
  const raw = Marks.serializeStore(s);
  const back = Marks.parseStore(raw);
  assert.equal(back.pin.lineId, a);
  assert.equal(back.edits[b].text, "the new words");
  assert.equal(back.edits[b].unsent, false);
  assert.equal(back.replies[0].target, a);
  Marks.applyUnsend(back, b, 8);
  assert.equal(back.edits[b].unsent, true);
  assert.equal(back.edits[b].text, "the new words", "the unsend keeps the words in the marks; the rendering hides them");
  Marks.applyPin(back, null);
  assert.equal(back.pin, null);
});

test("a damaged store is refused whole", () => {
  assert.equal(Marks.parseStore("not json"), null);
  assert.equal(Marks.parseStore('{"v":2}'), null);
  assert.equal(Marks.parseStore('{"v":1,"next":"x","reactions":{},"ledger":[]}'), null);
  assert.equal(Marks.parseStore(null), null);
  const ok = Marks.parseStore(Marks.serializeStore(Marks.createStore()));
  assert.ok(ok && ok.v === 1);
});

test("day dividers name the Pattern day, plainly, with no em dash", () => {
  const stamp = { patternDay: 241, moon: 9, moonName: "Return Path", moonDay: 17, civilDate: "Dec 13, 2026" };
  const text = Marks.dividerText(stamp);
  assert.match(text, /Pattern Day 241/);
  assert.match(text, /Moon 9 \(Return Path\)/);
  assert.match(text, /Day 17/);
  assert.ok(!text.includes("—"), "no em dash in a divider line");
  assert.equal(Marks.dayKey(stamp), "pd241");
  assert.match(Marks.dividerText({ patternDay: null, civilDate: "Apr 17, 2027" }), /Day Out of Time/);
  assert.notEqual(Marks.dayKey({ patternDay: 1, civilDate: "x" }), Marks.dayKey({ patternDay: 2, civilDate: "x" }));
});

test("the seat loads the marks the keeping's way, and the module registers on the seat", () => {
  const seat = read("docs/assets/js/spark-agent-seat.js");
  assert.match(seat, /ensureTalkMarks/, "the seat carries the marks loader");
  assert.match(seat, /spark-talk-marks\.js/, "the loader names the marks module");
  assert.match(seat, /ensureTalkMarks\(\);/, "the loader runs when a seat is built");
  const marks = read("docs/assets/js/spark-talk-marks.js");
  assert.match(marks, /SparkAgentSeat\.attach/, "the module registers through the seat's attach");
  assert.match(marks, /TechNoticeSink/, "the tech-email hook stands named in the site build too");
  assert.match(marks, /NO_SINK/, "the hook stands wired to nothing");
  assert.ok(!marks.includes("fetch(") || marks.includes("manifest.json"), "the only fetch is the signary manifest; nothing is sent anywhere");
});

test("decoration rides the seat's observers, the one road that hears every line", () => {
  // The seat's internal calls never pass through api.say, so
  // wrapping that property misses the keeper's own lines (the
  // rendered proof of Dec 14, 2026 caught exactly that). The
  // seat's say() fires its observers for every line instead.
  const marks = read("docs/assets/js/spark-talk-marks.js");
  assert.match(marks, /Seat\.observe\(\(\{ who, text \}\) => decorateLine\(who, text\)\)/, "the marks hear lines through the seat's observers");
  assert.ok(!marks.includes("api.say ="), "api.say is never wrapped");
  const seat = read("docs/assets/js/spark-agent-seat.js");
  assert.match(seat, /for \(const fn of observers\)/, "the seat's say() fires its observers for every line");
});

test("the shape's furniture is dressed, and nothing in it pops up unasked", () => {
  const css = read("docs/assets/css/spark-agent-seat.css");
  for (const cls of [".tm-menu", ".tm-card-reactions", ".tm-card-sign", ".tm-tray", ".tm-pinbar", ".tm-replybar", ".tm-record", ".tm-divider", ".tm-writing"]) {
    assert.ok(css.includes(cls), cls + " is dressed");
  }
  const marks = read("docs/assets/js/spark-talk-marks.js");
  assert.match(marks, /contextmenu/, "right-click opens the actions");
  assert.equal(Marks.HOLD_MS, 250, "the hold is the app's one quicker constant, by Aaron's ruling");
  assert.ok(!/setTimeout\(\(\) => openMenu/.test(marks.replace(/holdTimer = window\.setTimeout\(\(\) => openMenu\(el\), HOLD_MS\)/, "")), "the menu opens only from the visitor's hold or right-click");
});

test("the reactions are the house's own marks, never emoji faces (Aaron's ruling, Dec 13, 2026, 23:43)", () => {
  // The three are the Sparkfellow 1.25.1 round's own
  // choices, matched by name so the surfaces read as one:
  // Like is Well Done, Heart is the Hearth-heart, Dislike
  // is Shadow.
  assert.equal(Marks.REACTIONS.like.signFile, "signals/well-done.svg");
  assert.equal(Marks.REACTIONS.heart.signFile, "emoji/ember-heart.svg");
  assert.equal(Marks.REACTIONS.dislike.signFile, "signs/element-shadow.svg");
  for (const kind of ["like", "heart", "dislike"]) {
    assert.ok(fs.existsSync(path.join(root, "docs/assets/signary", Marks.REACTIONS[kind].signFile)), kind + "'s mark is a drawn signary entry");
    assert.ok(!Marks.REACTIONS[kind].glyph, kind + " carries no emoji glyph");
  }
  const marks = read("docs/assets/js/spark-talk-marks.js");
  assert.match(marks, /tm-card-reactions/, "the floating card carries the three marks across its top");
  assert.match(marks, /tm-reaction-sign/, "a reaction stands on its line as the house mark");
});
