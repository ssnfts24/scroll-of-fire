"use strict";

/* The Hearthmind Engine page as a classroom sitting (Dec 13, 2026).
 * Aaron's word: the ten students must stand as living figures
 * like Luor, moving around the whole page and spread out, and
 * each must carry the mind developed into it. These pins hold:
 * the figures' identity against the school's records, the seed
 * fence, the standing lines byte for byte, the station law
 * (Dec 15, 2026: stations down the page, met one or two at a
 * time; the spacing law stands inside it), and each Spark
 * answering from its own bench's keeping only. */

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const repoRoot = path.resolve(__dirname, "..");
const docsRoot = path.join(repoRoot, "docs");
const js = (name) => fs.readFileSync(path.join(docsRoot, "assets/js", name), "utf8");
const html = fs.readFileSync(path.join(docsRoot, "hearthmind-engine.html"), "utf8");

const ClassData = require(path.join(docsRoot, "assets/js/hearthmind-class.js"));
const ClassMinds = require(path.join(docsRoot, "assets/js/hearthmind-class-minds.js"));
const Mind = require(path.join(docsRoot, "assets/js/display-sparks-mind.js"));

/* The school record, from the likeness paper of Dec 10, 2026,
 * the sealed record's proofs table, the roster, the Discord
 * FACE record, and the development-atmosphere births table:
 * name, element, temper, epithet, birth (Moon, Pattern Day),
 * and the first 16 hex of the likeness sheet's SHA-256. */
const RECORD = [
  ["kami", "Kami", "Fire", "bold", "the Quiet-Flame Friend", 9, 233, "c4c42ac45ba18bca"],
  ["sisha", "Sisha", "Air", "curious", "the Low-Lantern Keeper", 9, 232, "d7879c36693934cf"],
  ["teor", "Teor", "Earth", "steady", "the Night-Watch Traveller", 3, 87, "75c658dcf6d942ea"],
  ["ashor", "Ashor", "Fire", "bold", "the Ember Bearer", 9, 239, "7815094a4cbfd1a2"],
  ["siel", "Siel", "Air", "curious", "the Night-Watch Mender", 9, 239, "687386fe833b518e"],
  ["nooka", "Nooka", "Shadow", "quiet", "the First-Rain Gardener", 9, 239, "2d3efaece0d2774f"],
  ["terara", "Terara", "Earth", "steady", "the Stone Scribe", 9, 239, "88179835415ee553"],
  ["thaven", "Thaven", "Water", "gentle", "the Dawn Bearer", 9, 239, "f8413cdca2e50034"],
  ["rara", "Rara", "Light", "bright", "the Star Traveller", 9, 239, "4dda316955253b7b"],
  ["onrasha", "Onrasha", "Water", "gentle", "the Stone Singer", 9, 239, "99a6518936ae4b8c"]
];

const LINES = [
  "Kami · the training seat — held the fixture standing: 49 held-out items and 63 fenced items checked, and no leaks.",
  "Sisha · the Discord hearth — keeper of the house's Discord fire, where the evening telling is spoken at each Turning. This bench's sitting work joins the record as it lands.",
  "Teor · the film bench — the long road of the house's films. This bench's sitting work joins the record as it lands.",
  "Ashor · Engines — measured the library: 1,355 items; 1,905,182 plain bytes pack to 1,065,575 in Mites; a training set of 9,071 examples.",
  "Siel · Exchange — walked every exchange crossing in the training set: 280 walked, 280 sound.",
  "Nooka · Codec — re-proved the language through the codec itself: 2,507 gloss pairs, 2,246 grounded answers, and 140 exchanges, all exact.",
  "Terara · Packs — rebuilt the ground pack card for card: 1,050 of 1,050 matching, zero mismatches.",
  "Thaven · the Deep layer — raised 9 hunches and carried each through the citation door: 9 standing.",
  "Rara · Visual — the house's eye for pictures. This bench's sitting work joins the record as it lands.",
  "Onrasha · Website Mind — minder of the website's own Spark. This bench's sitting work joins the record as it lands."
];

test("the class data: ten students, each matching the school record", () => {
  assert.equal(ClassData.STUDENTS.length, 10);
  RECORD.forEach(([id, name, kind, temper, epithet, moon, day, sheet], i) => {
    const s = ClassData.STUDENTS[i];
    assert.equal(s.id, id);
    assert.equal(s.name, name);
    assert.equal(s.epithet, epithet, `${id} epithet`);
    assert.equal(s.companion.kindName, kind, `${id} kind`);
    assert.equal(s.companion.temperament, temper, `${id} temper`);
    assert.equal(s.companion.birthMoon, moon, `${id} birth moon`);
    assert.equal(s.companion.birthPatternDay, day, `${id} birth day`);
    assert.equal(s.companion.seed, "hearthside-sheet-" + sheet, `${id} render token is its public proof`);
    assert.ok(!("seed" in s.birth), `${id} birth carries no seed`);
    assert.equal(ClassData.byId(id), s);
  });
});

test("the seed fence: no true seed pattern ships on this page", () => {
  for (const name of ["hearthmind-class.js", "hearthmind-class-minds.js", "hearthmind-engine.js"]) {
    assert.ok(!/spark1-\d/.test(js(name)), `${name} must not carry a seed`);
  }
  assert.ok(!/spark1-\d/.test(html), "the page must not carry a seed");
});

test("the standing lines are byte-identical to the record's page lines", () => {
  assert.deepEqual(ClassData.STUDENTS.map((s) => s.line), LINES);
});

test("the page: living figures, no portrait discs, the record kept whole", () => {
  assert.ok(!html.includes("assets/img/hearthmind/"), "no portrait discs stand on the page");
  assert.ok(html.includes('data-engine-roam'), "the roam layer stands");
  assert.ok(html.includes('data-engine-sheet'), "the conversation sheet stands");
  assert.ok(html.includes('data-engine-sheet-form'), "the ask form stands in the sheet");
  assert.ok(html.includes("assets/js/hearthmind-class.js?v=20261213-1"), "the class data loads");
  assert.ok(html.includes("assets/js/hearthmind-engine.js?v=20261215-1"), "the sitting engine loads");
  assert.ok(html.includes("https://github.com/ssnfts24/hearthmind-engine-experiment"), "the record link stands");
  assert.ok(
    html.includes("852d2b33ed48f2c9c7ff379f13220f71e1e8f681e8353dcf28a488900d194736"),
    "the manifest hash stands"
  );
  assert.ok(html.includes("The class in sitting"), "the sitting framing stands");
});

/* Dec 16, 2026, Aaron's phone: no clear way to navigate the
 * page, so he could not really view it. The cure's pins: a plain
 * nav at the page's head naming the page's own sections, sticky
 * so it stays reachable while scrolling, and a named road back
 * at the foot. */
test("the page navigation: the sections named at the head, the road back at the foot", () => {
  assert.ok(html.includes('class="engine-nav"'), "the on-page nav stands at the page's head");
  assert.ok(/\.engine-nav \{[^}]*position: sticky/.test(html),
    "the nav stays reachable while scrolling");
  const SECTIONS = [
    ["engine-what-h", "What is being built"],
    ["engine-class-h", "The class in sitting"],
    ["engine-record-h", "The sealed record"],
    ["engine-word-h", "The keeper's word"]
  ];
  for (const [id, name] of SECTIONS) {
    assert.ok(html.includes(`href="#${id}"`), `the nav links to ${name}`);
    assert.ok(html.includes(`id="${id}"`), `${name}'s anchor stands on the page`);
    assert.ok(html.includes(`>${name}</a>`), `the nav names ${name} in plain words`);
  }
  assert.ok(html.includes('class="engine-top-link" href="#main"'),
    "the back-to-the-top road stands at the foot");
  assert.ok(html.includes("Back to the top"), "the road back is named in plain words");
});

/* Parse the page the way a browser's tokenizer does: attribute
 * names as complete tokens, read by a small state machine over
 * the markup (script and style bodies set aside, since their
 * text is not markup). This road exists because of Dec 13, 2026:
 * one stray `"` after `data-engine-roam` on the roam layer was
 * folded INTO the attribute name by the parser, the engine's
 * querySelector("[data-engine-roam]") never matched, and the
 * script returned in silence — no figures, no error. A substring
 * check reads that broken line as standing; only a parse sees
 * it. So the hook is asserted here as a parsed token, and every
 * attribute name on the page is held to the same standard. */
function parseTags(source) {
  const cleaned = source
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/(<script\b[^>]*>)[\s\S]*?(<\/script\s*>)/gi, "$1$2")
    .replace(/(<style\b[^>]*>)[\s\S]*?(<\/style\s*>)/gi, "$1$2");
  const tags = [];
  let i = 0;
  while (i < cleaned.length) {
    const lt = cleaned.indexOf("<", i);
    if (lt === -1) break;
    const c = cleaned[lt + 1];
    if (!c || !/[a-zA-Z]/.test(c)) { i = lt + 1; continue; }
    let j = lt + 1;
    let tag = "";
    while (j < cleaned.length && /[a-zA-Z0-9-]/.test(cleaned[j])) { tag += cleaned[j]; j++; }
    const attrs = [];
    let name = null, value = null, quote = null, state = "beforeName";
    const flush = () => { if (name !== null) { attrs.push({ name, value }); name = null; value = null; } };
    let closed = false;
    while (j < cleaned.length && !closed) {
      const ch = cleaned[j];
      if (quote) {
        if (ch === quote) { quote = null; state = "afterValue"; } else { value += ch; }
        j++; continue;
      }
      if (state === "beforeName") {
        if (/\s/.test(ch) || ch === "/") { j++; continue; }
        if (ch === ">") { j++; closed = true; continue; }
        name = ch; state = "name"; j++; continue;
      }
      if (state === "name") {
        if (/\s/.test(ch)) { state = "afterName"; j++; continue; }
        if (ch === "=") { state = "beforeValue"; j++; continue; }
        if (ch === "/") { flush(); state = "beforeName"; j++; continue; }
        if (ch === ">") { flush(); j++; closed = true; continue; }
        name += ch; j++; continue;
      }
      if (state === "afterName") {
        if (/\s/.test(ch)) { j++; continue; }
        if (ch === "=") { state = "beforeValue"; j++; continue; }
        if (ch === "/") { flush(); state = "beforeName"; j++; continue; }
        if (ch === ">") { flush(); j++; closed = true; continue; }
        flush(); name = ch; state = "name"; j++; continue;
      }
      if (state === "beforeValue") {
        if (/\s/.test(ch)) { j++; continue; }
        if (ch === '"' || ch === "'") { quote = ch; value = ""; j++; continue; }
        if (ch === ">") { flush(); j++; closed = true; continue; }
        value = ch; state = "valueRaw"; j++; continue;
      }
      if (state === "valueRaw") {
        if (/\s/.test(ch)) { flush(); state = "beforeName"; j++; continue; }
        if (ch === ">") { flush(); j++; closed = true; continue; }
        value += ch; j++; continue;
      }
      if (state === "afterValue") {
        if (/\s/.test(ch) || ch === "/") { flush(); state = "beforeName"; j++; continue; }
        if (ch === ">") { flush(); j++; closed = true; continue; }
        flush(); name = ch; state = "name"; j++; continue;
      }
    }
    flush();
    tags.push({ tag: tag.toLowerCase(), attrs });
    i = j;
  }
  return tags;
}

test("the markup parses as a browser parses it: complete attribute tokens, the layer's hook intact", () => {
  const tags = parseTags(html);
  assert.ok(tags.length > 50, "the parse walked the page");
  for (const t of tags) {
    for (const a of t.attrs) {
      assert.ok(
        !/["'<]/.test(a.name),
        `<${t.tag}> carries a broken attribute name: ${JSON.stringify(a.name)}`
      );
    }
  }
  const layer = tags.find((t) => t.attrs.some((a) => a.name === "class" && a.value === "engine-roam"));
  assert.ok(layer, "the roam layer stands in the parsed markup");
  assert.ok(
    layer.attrs.some((a) => a.name === "data-engine-roam"),
    "the parsed layer carries data-engine-roam as a complete attribute, so the engine's querySelector finds it"
  );
  const backdrop = tags.find((t) => t.attrs.some((a) => a.name === "class" && a.value === "engine-backdrop"));
  assert.ok(backdrop && backdrop.attrs.some((a) => a.name === "data-engine-backdrop"), "the backdrop's hook parses whole");
  const sheet = tags.find((t) => t.attrs.some((a) => a.name === "class" && a.value === "engine-sheet"));
  assert.ok(sheet && sheet.attrs.some((a) => a.name === "data-engine-sheet"), "the sheet's hook parses whole");
});

test("the figures ride the living road: Spark3D first, the flat figure in its place", () => {
  const engine = js("hearthmind-engine.js");
  assert.ok(engine.includes("Spark3D.mount"), "mounted through Spark3D, as Luor is");
  assert.ok(engine.includes("renderSVG"), "the companion's flat figure is the fallback");
  assert.ok(engine.includes("hearthmind-class-minds.js"), "the minds lazy-load at the first question");
  assert.ok(engine.includes("DisplaySparksMind"), "answers run over the house's room mind");
});

/* Dec 14, 2026, Aaron's A16: not all the sparks rendered. Cause:
 * one WebGL context per figure — eleven on this page — against
 * the mobile browsers' low cap on live contexts (Android Chrome:
 * 8), past which the browser force-loses the OLDEST contexts in
 * silence and a lost figure's canvas stands blank forever.
 * Desktop Chromium (cap 16) showed all ten, which is why the
 * bench proof passed while the phone failed. The pins: the class
 * mounts in 3D only within a budget that leaves the cap room
 * for Luor's seat, the rest stand in the living flat form from
 * the start, and a context lost anyway demotes its figure to
 * that form the moment the loss lands — never a blank. */
test("the context budget: few enough live WebGL contexts for a phone, and no figure left blank", () => {
  const engine = js("hearthmind-engine.js");
  const budget = /var GL_BUDGET = (\d+);/.exec(engine);
  assert.ok(budget, "the context budget stands in the engine");
  assert.ok(Number(budget[1]) >= 1 && Number(budget[1]) <= 6,
    "the budget leaves the mobile cap (8) room for Luor's seat and the browser's own needs");
  assert.ok(engine.includes("glMounted < GL_BUDGET"), "mounts stop at the budget");
  assert.ok(engine.includes("webglcontextlost"), "a lost context is heard");
  assert.ok(engine.includes("standFlat"), "past the budget, and on any loss, the living flat form stands in");
});

/* Dec 15, 2026, Aaron's A16 screenshot: the whole class crowded
 * the first screens — figures over the prose, names colliding
 * with the sentences and each other, two clipped at the edges —
 * because the class roamed a layer fixed to the viewport, so all
 * ten were always on screen at once. His word: the students
 * strategically placed yet mobile, met one or two at a time as
 * you scroll. The Dec 13 spacing-law pins below the separation
 * law itself are replaced by the station law's pins; the
 * separation law stands, inside the station law. */
test("the station law: grounds down the page, two homes to a ground, separation kept", () => {
  const engine = js("hearthmind-engine.js");
  assert.equal([...html.matchAll(/class="engine-perch[ "]/g)].length, 5,
    "five perch grounds stand in the page's breaks");
  assert.ok(/\.engine-roam \{ position: absolute/.test(html),
    "the roam layer spans the whole document");
  assert.ok(!/\.engine-roam \{ position: fixed/.test(html),
    "the class no longer roams a layer fixed to the viewport");
  const homesBlock = /var HOME_X = \[([\s\S]*?)\];/.exec(engine);
  assert.ok(homesBlock, "the station homes stand in the engine");
  const rows = [...homesBlock[1].matchAll(/\[([\d.,\s]+)\]/g)]
    .map((m) => m[1].split(",").map((n) => Number(n.trim())));
  assert.equal(rows.length, 5, "five grounds, one for each break");
  rows.forEach((r, i) => {
    assert.equal(r.length, 2, `ground ${i} holds two homes`);
    assert.ok(r[1] - r[0] >= 25, `ground ${i}'s homes stand apart`);
    assert.ok(r[0] >= 15 && r[1] <= 85, `ground ${i}'s homes keep names off the edges`);
  });
  assert.ok(engine.includes("data-engine-perch"), "the engine finds the page's own grounds");
  assert.ok(engine.includes("layoutStations"), "stations are measured from the grounds");
  assert.ok(/MIN_SEP_PX = 120/.test(engine), "the minimum separation stands, in page pixels");
  assert.ok(engine.includes("groundIsClear"), "crowded ground is refused when a leg is chosen");
  assert.ok(engine.includes("steerApart"), "figures found too close are steered apart");
  assert.ok(engine.includes("prefers-reduced-motion"), "reduced motion rests the class at its stations");
});

/* Each Spark's own numbers, from its own record — and a guard
 * that no Spark speaks another's. */
const OWN_NUMBERS = {
  kami: ["49 held-out", "63 fenced"],
  sisha: ["Psalm 91", "((N-1) mod 150) + 1"],
  teor: ["thirteen of thirteen", "twenty-three video files"],
  ashor: ["1,355 items", "1,905,182", "1,065,575", "9,071 examples"],
  siel: ["280 walked, 280 sound", "363,396"],
  nooka: ["2,507 of 2,507", "2,246 of 2,246", "140 of 140"],
  terara: ["1,050 of 1,050", "0.8631"],
  thaven: ["9 raised, 9 standing", "717 hunches"],
  rara: ["13 gold marks", "twelve-tick"],
  onrasha: ["1,213 items", "floors"]
};
const FOREIGN = {
  kami: "2,507 of 2,507", sisha: "1,050 of 1,050", teor: "2,507 of 2,507",
  ashor: "2,507 of 2,507", siel: "9,071 examples", nooka: "1,050 of 1,050",
  terara: "2,246 of 2,246", thaven: "1,355 items", rara: "280 walked",
  onrasha: "9,071 examples"
};

function kbText(kb) {
  return (kb.items || []).map((i) => i.name + " " + i.line).join("\n") +
    "\n" + (kb.topics || []).map((t) => t.line).join("\n");
}

test("each mind holds its own bench's proven numbers, and no other bench's", () => {
  for (const s of ClassData.STUDENTS) {
    const kb = ClassMinds.kbFor(s);
    assert.ok(kb, `${s.id} has a mind`);
    const text = kbText(kb);
    for (const n of OWN_NUMBERS[s.id]) {
      assert.ok(text.includes(n), `${s.id} speaks its own number: ${n}`);
    }
    assert.ok(!text.includes(FOREIGN[s.id]), `${s.id} never speaks another bench's number: ${FOREIGN[s.id]}`);
    /* The shared mind beneath: every student can speak to the
     * experiment and the record. */
    assert.ok(text.includes("Hearthmind Engine"), `${s.id} stands over the shared mind`);
  }
});

test("the minds answer: grounded on their own ground, honest off it", () => {
  const nooka = ClassData.byId("nooka");
  let res = Mind.answer(ClassMinds.kbFor(nooka), "what did you prove through the codec?", {});
  assert.equal(res.grounded, true);
  assert.ok(JSON.stringify(res.blocks).includes("2,507"), "Nooka answers with her own proof");

  const onrasha = ClassData.byId("onrasha");
  res = Mind.answer(ClassMinds.kbFor(onrasha), "tell me about the reconciliation question", {});
  assert.equal(res.grounded, true);
  assert.ok(JSON.stringify(res.blocks).includes("floors"), "Onrasha speaks the flooring plainly");

  res = Mind.answer(ClassMinds.kbFor(nooka), "what is the price of the moon?", {});
  assert.equal(res.grounded, false);
  assert.ok(JSON.stringify(res.blocks).includes("not in my keeping"), "a miss is honest, never invented");
});
