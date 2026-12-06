"use strict";

/**
 * The Birthday Spark (Aaron, Dec 2, 2026): a little birthday Spark
 * on the Companions page brings out the party host, who asks how a
 * party will travel, the kid's name, and their age, then puts a
 * whole party together from a seed — a different party every time.
 * The party travels in its link: name, age, and seed in one code.
 * No record of any kid is stored anywhere, and no Spark record is
 * read or written by any of it.
 *
 * These tests hold the core first (the code, the seed, the spec),
 * then the page. The door's place moved on Aaron's word (Dec 5,
 * 2026): out of the Companions About room, where it sat under a
 * long explanation, and onto the home page as a scroll moment —
 * the Spark comes out partying beside one line, and goes away as
 * the visitor keeps scrolling.
 */

const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const Core = require(path.join(root, "docs/assets/js/spark-companion.js"));
const Bday = require(path.join(root, "docs/assets/js/spark-birthday-core.js"));

function makeParty(name, age, nonce) {
  const seed = Bday.makePartySeed(Core, { name, age, nonce });
  assert.ok(seed, "a party seed is made");
  const code = Bday.encodeParty(Core, { name, age, seed });
  assert.ok(code, "a party code is made");
  return { seed, code };
}

/* ---- the code: the party travels in its link ---- */

test("the party code round-trips name, age, and seed exactly", () => {
  const { seed, code } = makeParty("Hadley", 10, "abc123");
  const back = Bday.decodeParty(Core, code);
  assert.deepEqual(back, { name: "Hadley", age: 10, seed });
});

test("names with spaces, dots, and accents ride the code whole", () => {
  for (const name of ["Mary Jane", "J.R.", "Zoë", "Anne-Marie O"]) {
    const { seed, code } = makeParty(name, 7, "n0nce9");
    assert.deepEqual(Bday.decodeParty(Core, code), { name, age: 7, seed }, name);
  }
});

test("a damaged or foreign code is refused, never half-read", () => {
  assert.equal(Bday.decodeParty(Core, ""), null);
  assert.equal(Bday.decodeParty(Core, "not-a-party"), null);
  assert.equal(Bday.decodeParty(Core, null), null);
  const { code } = makeParty("Hadley", 10, "abc123");
  assert.equal(Bday.decodeParty(Core, code.slice(0, -3) + "zzz"), null);
  const badAge = Bday.encodeParty(Core, { name: "Hadley", age: 10, seed: makeParty("Hadley", 10, "abc123").seed });
  assert.ok(badAge, "the honest code still encodes");
});

test("ages outside a kid's party years cannot ride the code", () => {
  const seed = Bday.makePartySeed(Core, { name: "Hadley", age: 10, nonce: "abc123" });
  assert.equal(Bday.encodeParty(Core, { name: "Hadley", age: 0, seed }), null);
  assert.equal(Bday.encodeParty(Core, { name: "Hadley", age: 19, seed }), null);
  assert.equal(Bday.encodeParty(Core, { name: "Hadley", age: 7.5, seed }), null);
  assert.equal(Bday.encodeParty(Core, { name: "   ", age: 7, seed }), null);
  assert.equal(Bday.encodeParty(Core, { name: "Hadley", age: 7, seed: "not-a-seed" }), null);
});

/* ---- the seed: a true site seed, rooted in the party ---- */

test("a party seed is a true seed the site's own road accepts", () => {
  const seed = Bday.makePartySeed(Core, { name: "Hadley", age: 10, nonce: "abc123" });
  const parsed = Core.parseSeed(seed);
  assert.ok(parsed, "parseSeed accepts it");
  assert.equal(parsed.moon, null, "no Moon is claimed — the party is not rooted in the calendar");
  assert.equal(parsed.patternDay, 365, "the seed's own no-day value");
  assert.ok(Core.generate(seed), "generate grows a host from it");
});

test("the same making makes the same seed; a new nonce makes a new party", () => {
  const a = Bday.makePartySeed(Core, { name: "Hadley", age: 10, nonce: "abc123" });
  const b = Bday.makePartySeed(Core, { name: "Hadley", age: 10, nonce: "abc123" });
  const c = Bday.makePartySeed(Core, { name: "Hadley", age: 10, nonce: "xyz789" });
  assert.equal(a, b);
  assert.notEqual(a, c);
});

test("the seat seed grows the door's greeter, a Light kind in a hat", () => {
  const greeter = Core.generate(Bday.SEAT_SEED);
  assert.ok(greeter, "the seat seed generates");
  assert.equal(greeter.kind, "light");
  const fig = Bday.hostFigure(Core, greeter, "#e2543e", "#e8e2d0");
  assert.ok(fig.includes("bday-hat"), "the greeter wears the party hat");
  assert.ok(fig.includes("<svg"), "the figure stands");
});

/* ---- the spec: same code, same party; new code, new party ---- */

test("the party spec is a pure function of the party", () => {
  const { code } = makeParty("Hadley", 10, "abc123");
  const party = Bday.decodeParty(Core, code);
  const one = Bday.partySpecFor(Core, party);
  const two = Bday.partySpecFor(Core, party);
  assert.equal(JSON.stringify(one), JSON.stringify(two), "same code, same party, byte for byte");
});

test("no two parties come out alike: the visible draws vary by seed", () => {
  const specs = [];
  for (let i = 0; i < 12; i++) {
    const { code } = makeParty("Hadley", 10, `nonce${i}zz`);
    specs.push(Bday.partySpecFor(Core, Bday.decodeParty(Core, code)));
  }
  const themes = new Set(specs.map((s) => s.theme.id));
  assert.ok(themes.size >= 3, `themes vary across parties (saw ${themes.size})`);
  const gameSets = new Set(specs.map((s) => s.games.join("+")));
  assert.ok(gameSets.size >= 2, "the games drawn vary across parties");
  const hosts = new Set(specs.map((s) => `${s.host.kind}/${s.host.form}/${s.host.hue}`));
  assert.ok(hosts.size >= 6, "the hosts themselves vary across parties");
  const palettes = new Set(specs.map((s) => s.palette.join("|")));
  assert.equal(palettes.size, 12, "every party's palette is its own");
});

test("every party runs exactly two games, both from the pool", () => {
  for (let i = 0; i < 8; i++) {
    const { code } = makeParty("Sam", 6, `g${i}nonce`);
    const spec = Bday.partySpecFor(Core, Bday.decodeParty(Core, code));
    assert.equal(spec.games.length, 2);
    assert.equal(new Set(spec.games).size, 2, "never the same game twice");
    for (const g of spec.games) assert.ok(Bday.GAME_POOL.includes(g), g);
    assert.ok(spec.gameParams.balloonCount >= 10 && spec.gameParams.balloonCount <= 16);
    assert.ok(spec.gameParams.starPaceMs >= 900 && spec.gameParams.starPaceMs <= 1500);
  }
});

test("candle colours are drawn for every age a party can hold", () => {
  const { code } = makeParty("Hadley", 10, "abc123");
  const spec = Bday.partySpecFor(Core, Bday.decodeParty(Core, code));
  assert.equal(spec.candleColours.length, Bday.AGE_MAX);
  for (const c of spec.candleColours) assert.ok(spec.palette.includes(c));
});

/* ---- the wording standard, held in the core's own lines ---- */

test("no em dash or en dash stands in any line the Spark speaks", () => {
  const texts = [
    ...Object.values(Bday.LINES),
    ...Object.values(Bday.GAME_NAMES),
    ...Bday.THEMES.map((t) => t.name)
  ];
  for (const line of texts) {
    assert.ok(!line.includes("—"), `em dash in: ${line}`);
    assert.ok(!line.includes("–"), `en dash in: ${line}`);
  }
});

test("the framing law: the host is always named the Birthday Spark", () => {
  assert.ok(Bday.LINES.makerGreeting.includes("I am the Birthday Spark"));
  assert.ok(Bday.LINES.greeting.includes("I am the Birthday Spark"));
});

/* ---- cleaning: names and ages are held to their fences ---- */

test("names are trimmed, spaced, and capped", () => {
  assert.equal(Bday.cleanName("  Mary   Jane  "), "Mary Jane");
  assert.equal(Bday.cleanName("x".repeat(40)).length, Bday.NAME_MAX);
  assert.equal(Bday.cleanName(null), "");
  assert.equal(Bday.ageOrNull("10"), 10);
  assert.equal(Bday.ageOrNull(0), null);
  assert.equal(Bday.ageOrNull(19), null);
  assert.equal(Bday.clampAge(99), 18);
  assert.equal(Bday.clampAge(-2), 1);
});

/* ---- the door's place: out of the About room, onto the home page ---- */

const companionsHtml = fs.readFileSync(path.join(root, "docs/companions.html"), "utf8");
const indexHtml = fs.readFileSync(path.join(root, "docs/index.html"), "utf8");
const birthdayHtml = fs.readFileSync(path.join(root, "docs/birthday.html"), "utf8");
const glue = fs.readFileSync(path.join(root, "docs/assets/js/spark-birthday.js"), "utf8");
const coreSrc = fs.readFileSync(path.join(root, "docs/assets/js/spark-birthday-core.js"), "utf8");
const scrollSrc = fs.readFileSync(path.join(root, "docs/assets/js/spark-birthday-scroll.js"), "utf8");
const scrollCss = fs.readFileSync(path.join(root, "docs/assets/css/spark-birthday-scroll.css"), "utf8");

test("the About room no longer carries the birthday block", () => {
  const about = companionsHtml.slice(companionsHtml.indexOf('data-room-panel="about"'));
  assert.ok(!about.includes("A party door"), "the long explanation is gone from the About room");
  assert.ok(!about.includes("birthdaySeatFigure"), "the old seat's figure is gone");
  assert.ok(!about.includes("birthday.html"), "no birthday link is left standing in the About room");
  assert.ok(!companionsHtml.includes("spark-birthday-core.js"),
    "the Companions page no longer loads the hat road for a seat that is not there");
});

test("the home page carries the scroll moment: one line, the party road", () => {
  assert.ok(indexHtml.includes('id="birthdaySparkMoment"'), "the moment's seat stands on the home page");
  assert.ok(indexHtml.includes('class="bday-scroll-offer" href="./birthday.html"'),
    "one link carries the whole moment to the party page");
  assert.ok(indexHtml.includes('<span class="bday-scroll-line">Send a birthday party</span>'),
    "the one line stands inside the link, in plain words");
  const moment = indexHtml.slice(indexHtml.indexOf('id="birthdaySparkMoment"'), indexHtml.indexOf('id="birthdaySparkMoment"') + 700);
  const offerAt = moment.indexOf("bday-scroll-offer");
  const figureAt = moment.indexOf("birthdaySparkFigure");
  const lineAt = moment.indexOf("bday-scroll-line");
  assert.ok(offerAt > -1 && figureAt > offerAt && lineAt > figureAt,
    "the figure and the line both stand inside the one link, so a tap on the Spark itself arrives too");
  assert.ok(indexHtml.includes("spark-birthday-scroll.js"), "the home page loads the moment");
  assert.ok(indexHtml.includes("spark-birthday-core.js"), "the home page loads the one hat road");
  assert.ok(indexHtml.includes("spark-birthday-scroll.css"), "the home page loads the moment's dress");
});

test("the moment keeps its shape: out a little way down, gone as the scroll goes on, once per load", () => {
  assert.ok(scrollSrc.includes("SHOW_AT"), "the coming-out mark stands named in the script");
  assert.ok(scrollSrc.includes("GONE_AT"), "the going-away mark stands named in the script");
  assert.ok(scrollSrc.includes("SEAT_SEED") && scrollSrc.includes("hostFigure"),
    "the greeter is grown from the seat seed by the one hat road");
  assert.ok(scrollSrc.includes("le-rail"), "the moment lifts clear of the home page's bottom path rail, measured from the rail itself");
  assert.ok(scrollSrc.includes("spark-ember-host"),
    "the moment also lifts clear of the visitor's own Spark ember in the same corner, so its seat never covers the line's last word");
  assert.ok(scrollSrc.includes("spark-encounter"), "the moment waits while the first-visit meeting stands over the page");
  assert.ok(scrollSrc.includes("removeEventListener"), "once it has gone, the moment stops listening");
});

test("the whole moment is the link, and a failed drawing never kills the offering", () => {
  const offerRule = scrollCss.slice(scrollCss.indexOf(".bday-scroll-offer {"), scrollCss.indexOf("}", scrollCss.indexOf(".bday-scroll-offer {")));
  assert.ok(offerRule.includes("pointer-events: auto"),
    "the one link takes the tap anywhere on the moment, the figure included");
  assert.ok(!scrollSrc.includes("if (!Core || !Bday || !root || !figure) return;"),
    "a missing hat road no longer returns the whole moment into silence");
  assert.ok(scrollSrc.includes("if (!root) return;"),
    "only a missing seat itself stops the moment; the drawing is best-effort around the standing line");
});

/* ---- the page: the maker asks three things, the party stands ---- */

test("the maker asks how it travels, the name, and the age — and nothing more", () => {
  for (const travel of ["here", "email", "text"]) {
    assert.ok(birthdayHtml.includes(`data-travel="${travel}"`), `the ${travel} road stands`);
  }
  assert.ok(birthdayHtml.includes('id="kidName"'), "the name field stands");
  assert.ok(birthdayHtml.includes('id="ageValue"'), "the age stepper stands");
  assert.ok(birthdayHtml.includes('id="makeParty"'), "the making button stands");
});

test("the party page carries the whole party: host, candles, games, wish, send", () => {
  for (const id of ["partyHost", "cakeSvg", "candleCounter", "soundToggle", "games",
    "wishPanel", "wishButton", "relightButton", "partyLinkText", "copyLink", "mailLink", "textLink"]) {
    assert.ok(birthdayHtml.includes(`id="${id}"`), `#${id} stands`);
  }
  assert.ok(birthdayHtml.includes("Sound: off"), "sound stands off until touched");
  assert.ok(birthdayHtml.includes('content="noindex, nofollow"'), "the page is unlisted");
  assert.ok(glue.includes("sms:?&body="), "text sending opens the sender's own messages");
  assert.ok(glue.includes("mailto:?subject="), "email sending opens the sender's own mail");
});

test("the name only ever lands as text, never as markup", () => {
  assert.ok(glue.includes('$("partyName").textContent = party.name'), "the headline takes the name as text");
  assert.ok(!glue.includes("partyName\").innerHTML"), "the name is never poured in as markup");
  assert.ok(!glue.includes("document.write"), "nothing is written as markup anywhere");
});

/* ---- the Update Gate: no Spark record is read or written ---- */

test("the Gate: the birthday scripts touch no storage and no Spark record", () => {
  for (const [name, src] of [["glue", glue], ["core", coreSrc], ["scroll", scrollSrc]]) {
    for (const token of ["localStorage", "sessionStorage", "indexedDB", "document.cookie",
      "sof.spark", "SparkWholeRecord", "SparkPassport", "recordFromPassport"]) {
      assert.ok(!src.includes(token), `${name} never touches ${token}`);
    }
  }
  assert.ok(!birthdayHtml.includes("sof.spark"), "the page itself names no record key");
});

test("no em dash stands in the new pages' public wording", () => {
  assert.ok(!birthdayHtml.includes("—"), "birthday.html is dash-free");
  const momentStart = indexHtml.indexOf('id="birthdaySparkMoment"');
  const momentBlock = indexHtml.slice(indexHtml.lastIndexOf("<!--", momentStart), indexHtml.indexOf("</div>", momentStart));
  assert.ok(!momentBlock.includes("—"), "the moment's own copy on the home page is dash-free");
  assert.ok(!scrollSrc.includes("—"), "the moment's script is dash-free");
  assert.ok(!scrollCss.includes("—"), "the moment's dress is dash-free");
});
