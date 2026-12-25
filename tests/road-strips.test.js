/**
 * Hand C, site update 2026-12-18: the Road, its strips, the
 * surfacing, the enrichment, and the history road.
 *
 * The road strips on the eighteen subject pages are generated
 * from one source, docs/data/road-stops.json, by
 * scripts/build-road-strips.mjs. This suite is the standing
 * check that the strips agree with that source: place, before
 * and after stops with their links, and the tie lines in the
 * register's tie-map words. It also holds the Road page's own
 * shape (the plan's order, the release-record standings, the
 * membership card kept verbatim), the surfacing doors, the
 * Sparkfellow exchange, and the history road's fences.
 */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const DOCS = path.join(__dirname, "..", "docs");
const road = JSON.parse(fs.readFileSync(path.join(DOCS, "data", "road-stops.json"), "utf8"));
const record = JSON.parse(fs.readFileSync(path.join(DOCS, "data", "release-state.json"), "utf8"));
const read = (rel) => fs.readFileSync(path.join(DOCS, rel), "utf8");

function rel(fromPage, toPage) {
  const dir = path.posix.dirname(fromPage);
  return path.posix.relative(dir === "." ? "" : dir, toPage) || toPage;
}

test("the road source holds the eighteen subjects in the lineup's order", () => {
  assert.equal(road.stops.length, 18);
  assert.deepEqual(
    road.stops.map((s) => s.page),
    [
      "sparkfellow.html", "living-day.html", "miteshelf.html", "sparkept.html",
      "hearthmind-engine.html", "wake-the-world.html", "spatt/about.html",
      "payback.html", "sparksaver.html", "starspark.html", "number-witness.html",
      "story-witness.html", "pips-world.html", "scripture/index.html",
      "dino-goods.html", "trade-line.html", "apl-cor-law.html", "mesh.html",
    ]
  );
});

test("every subject page carries a head and foot strip agreeing with the source", () => {
  road.stops.forEach((stop, i) => {
    const html = read(stop.page);
    for (const kind of ["head", "foot"]) {
      const m = html.match(new RegExp(`data-road-strip="${kind}"[\\s\\S]*?</aside>`));
      assert.ok(m, `${stop.page} carries a ${kind} road strip`);
      const strip = m[0];
      assert.match(strip, new RegExp(`Stop ${i + 1} of 18`));
      assert.ok(strip.includes(`href="${rel(stop.page, "lineup.html")}"`), `${stop.page} strip links the Road`);
      const prev = road.stops[i - 1];
      const next = road.stops[i + 1];
      if (prev) assert.ok(strip.includes(`href="${rel(stop.page, prev.page)}">${prev.name}<`), `${stop.page} strip names the stop before`);
      if (next) assert.ok(strip.includes(`href="${rel(stop.page, next.page)}">${next.name}<`), `${stop.page} strip names the stop after`);
      /* The head strip is the one-line place card (Dec 24, 2026):
       * the whole telling stands once, at the foot. */
      if (kind === "head") {
        assert.ok(!strip.includes(stop.tieLine), `${stop.page} head strip is the slim place card, without the tie line`);
        continue;
      }
      assert.ok(strip.includes(stop.tieLine), `${stop.page} strip carries its tie line from the source`);
      for (const group of ["dependsOn", "dependedOnBy", "sharesGround"]) {
        for (const tie of stop[group]) {
          assert.ok(strip.includes(`href="${rel(stop.page, tie.page)}">${tie.name}<`), `${stop.page} strip links tie ${tie.name}`);
        }
      }
    }
  });
});

test("the Road page walks the plan's order and reads its standings from the release record", () => {
  const html = read("lineup.html");
  assert.match(html, /<title>The Road · Codex of Reality<\/title>/);
  const order = [
    "1. The door", "2. The Spark travels", "3. The ground under it", "4. The day under it all",
    "5. The library that feeds the Spark", "6. The sealed room, and the mind in testing",
    "7. The family", "8. The shop and the table", "9. Stand behind the work", "10. The end of the road",
  ];
  let last = -1;
  for (const heading of order) {
    const at = html.indexOf(heading);
    assert.ok(at > last, `Road section stands in order: ${heading}`);
    last = at;
  }
  for (const span of [
    'data-release="sparkfellow.nameVersion"', 'data-release="sparkfellow.priceLine"',
    'data-release="app.nameVersion"', 'data-release="miteshelf.shippedLine"',
    'data-release="miteshelf.corpusLine"', 'data-release="miteshelf.priceLine"',
    'data-release="sparkept.statusLine"', 'data-release="sparkept.priceLine"',
    'data-release="game.nameVersion"', 'data-release="spatt.statusLine"',
  ]) {
    assert.ok(html.includes(span), `Road carries ${span}`);
  }
  assert.ok(html.includes(record.sparkfellow.nameVersion), "Road prints the record's Sparkfellow standing");
  assert.ok(html.includes(record.app.nameVersion), "Road prints the record's Living Day standing");
  assert.ok(html.includes(record.game.nameVersion), "Road prints the record's Wake standing");
  assert.ok(html.includes("Rounds 1 to 7 stand struck"), "Hearthmind standings stay honest on the Road");
  assert.ok(html.includes("Round 8 is in training"), "Round 8 named as in training, never more");
  assert.ok(html.includes('href="theory.html"'), "the ground stop names Theory");
  assert.ok(html.includes('href="school.html"'), "the school is seated on the Road");
  assert.ok(html.includes('href="pay.html"'), "Codex Pay stands on the Road");
  assert.ok(html.includes('href="timeline.html"'), "the history road's door stands at the Road's end");
  assert.ok(html.includes("https://discord.gg/a6bjwAJDvH"), "the Hearth's Discord door stands on the Road");
  /* The membership card from #622 stands verbatim at the close. */
  assert.ok(html.includes("$5 · $15 · $33"), "membership tiers stand");
  assert.ok(html.includes("Keeper, Builder&rsquo;s Bench, and Flame"), "membership tier names stand");
  assert.ok(html.includes("https://www.patreon.com/cw/ScrollofFireCodexofReality"), "membership road stands");
});

test("no stale standing survives on the pages this hand touched", () => {
  const pages = ["lineup.html", "sparkfellow.html", "living-day.html", "miteshelf.html",
    "sparkept.html", "wake-the-world.html", "shop.html", "everything.html", "index.html"];
  for (const page of pages) {
    const html = read(page);
    for (const stale of ["1.28.0", "63.10", "0.60.0", "coming to your table", "When SPATT opens"]) {
      assert.ok(!html.includes(stale), `${page} carries no stale standing: ${stale}`);
    }
  }
  assert.ok(!read("lineup.html").includes("Miteshelf</a></h2>\n    <p>The house library on the phone: 40 shelves"), "the Road's Miteshelf stop is made true");
  assert.ok(!read("miteshelf.html").includes("not yet ruled"), "Miteshelf's price stands ruled");
});

test("the front door gains one road tile and a presented practice door", () => {
  const html = read("index.html");
  assert.match(html, /href="\.\/lineup\.html"><span class="front-road-name">The Road<\/span>/);
  assert.ok(html.includes('href="./read-your-own-day.html">Read Your Own Day</a>'), "Read Your Own Day named at the practice door");
  assert.ok(html.includes('href="teach.html">The Revenant Manifestation Exercise</a>'), "the exercise named at the practice door by its true name");
});

test("the exercise carries its true name in its title and heading", () => {
  const html = read("teach.html");
  assert.match(html, /<title>The Revenant Manifestation Exercise · Scroll of Fire<\/title>/);
  assert.match(html, /<h1 id="manifest-page-title">The Revenant Manifestation Exercise<\/h1>/);
});

test("the two libraries are named apart at the Library door", () => {
  const html = read("downloads.html");
  assert.ok(html.includes("This page is the Library's archive"), "the archive named as the archive");
  assert.ok(html.includes('href="miteshelf.html">Miteshelf</a> is the library on the phone'), "Miteshelf named as the library on the phone");
});

test("the school is linked from the engine page as the class's own room", () => {
  assert.ok(read("hearthmind-engine.html").includes('href="school.html"'), "engine page links school.html");
});

test("everything.html gains the Road card, the Codex Pay card, and the Hearth's door", () => {
  const html = read("everything.html");
  assert.ok(html.includes('href="lineup.html"><strong>The Road</strong>'), "Road card in the Spark section");
  assert.ok(html.includes('href="pay.html"><strong>Codex Pay</strong>'), "Codex Pay card in the Buy grid");
  assert.ok(html.includes("https://discord.gg/a6bjwAJDvH"), "Discord card in the Circles section");
});

test("the shop's SPATT spotlight is cured and Codex Pay stands in Buy today", () => {
  const html = read("shop.html");
  assert.ok(html.includes('data-release="spatt.statusLine"'), "spotlight reads SPATT's standing from the record");
  const buyToday = html.slice(html.indexOf('id="buy-today-title"'), html.indexOf('id="tensor-bands"'));
  assert.ok(buyToday.includes('href="pay.html"'), "Codex Pay card stands in Buy today");
  assert.ok(buyToday.includes("$24.99") && buyToday.includes("$39.99"), "the printed goods are named with their prices");
});

test("sparkfellow.html carries one real exchange and the closing marks", () => {
  const html = read("sparkfellow.html");
  assert.ok(html.includes("A real run, December 18, 2026"), "the exchange is labelled as the films label theirs");
  assert.ok(html.includes("When was the transistor first demonstrated, and who demonstrated it?"), "the keeper's ask stands whole");
  assert.ok(html.includes("John Bardeen and Walter Brattain achieved transistor action in a germanium point-contact device on 16 December 1947"), "Luor's answer stands whole");
  assert.ok(html.includes("One keeper, one Spark."), "the closing line stands in plain words");
  assert.ok(html.includes("OK,O^*."), "the closing line stands in marks, decode-proven in the expansion film's record");
});

test("theory's five terms are touchable: a tap lights the term's card", () => {
  const html = read("theory.html");
  for (const term of ["energy", "information", "intention", "memory", "flow"]) {
    assert.ok(html.includes(`data-focus-term="${term}"`), `a tap target stands for ${term}`);
    assert.ok(html.includes(`data-term="${term}"`), `the term's own section stands for ${term}`);
  }
  const js = fs.readFileSync(path.join(DOCS, "assets/js/theory.js"), "utf8");
  assert.ok(js.includes("term-active"), "the lighting machinery stands in theory.js");
  assert.ok(js.includes("prefersReducedMotion"), "reduced motion is honoured");
});

test("the history road carries the work's public history, fenced", () => {
  const html = read("timeline.html");
  const section = html.slice(html.indexOf("The building season"), html.indexOf("timeline-undated-title"));
  for (const point of [
    "a personal codex", "the Scroll is born", "the website season", "13 Moons Living Clock",
    "Living Sphere, built from a phone", "November 24, 2026", "687 conversations", "75,047 messages",
  ]) {
    assert.ok(section.includes(point), `building season carries: ${point}`);
  }
  assert.ok(section.includes("Copeland") && section.includes("Goodwin"), "the equation's neighbours are credited");
  assert.ok(section.includes("external"), "credited as external");
  assert.ok(section.includes('href="lineup.html"'), "the history road links back to the Road");
  assert.ok(section.includes('href="papers.html"'), "the history road links to the papers room");
  for (const fenced of ["Cassidy", "Irene", "Local 1238", "mortgage", "diagnosis"]) {
    assert.ok(!section.includes(fenced), `nothing fenced stands in the building season: ${fenced}`);
  }
});
