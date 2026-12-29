"use strict";

/*
 * Aviva Photography (Dec 29, 2026): Tanya Volosyanko's photography
 * page. The pins:
 *  - the whole gallery renders from ONE data file; the studio name
 *    stands in exactly one place in the tree (studio.name there)
 *    and is rendered from it everywhere on the page;
 *  - every frame entry names a file under its collection's folder,
 *    and the page, its script and its stylesheet carry no stock,
 *    placeholder, or generated imagery, only her frames' true paths;
 *  - the lightbox walks WITHIN a collection, never across rooms;
 *  - the seat is the page's Spark presence: it carries the honest
 *    line (never Tanya's personal Spark, no invented Spark name,
 *    her own Spark's passport road named as hers), answers from the
 *    page's ground, and refuses plainly off it;
 *  - no prices, no booking, no personal email of Tanya's anywhere;
 *  - no em dashes in the page's own wording (site law);
 *  - every animation stands behind a reduced-motion guard, and the
 *    About carries its print stylesheet (gallery card);
 *  - the page stands UNLINKED from the front door and the travel
 *    bar until Tanya's own eye has seen it.
 */

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const root = path.resolve(__dirname, "..");
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");

const page = read("docs/aviva-photography.html");
const js = read("docs/assets/js/aviva.js");
const css = read("docs/assets/css/aviva.css");
const data = JSON.parse(read("docs/assets/data/aviva-photography.json"));

test("the studio name stands in exactly one place and renders from it", () => {
  const name = data.studio.name;
  assert.ok(name && name.length > 3, "studio.name is set in the data file");
  for (const [label, text] of [["page", page], ["script", js], ["stylesheet", css]]) {
    assert.ok(!text.includes(name), `${label} must not hardcode the studio name; it renders from the data file`);
  }
  assert.ok(page.includes("data-studio-name"), "the page carries a studio-name rendering hook");
  assert.ok(js.includes("data.studio.name"), "the script renders the name from the data file");
  assert.ok(js.includes("document.title"), "the document title is rendered from the data file");
});

test("the data file is the gallery: collections of photo entries", () => {
  assert.ok(Array.isArray(data.collections) && data.collections.length >= 4, "named collections stand");
  const ids = new Set();
  let frames = 0;
  for (const c of data.collections) {
    assert.ok(c.id && c.name && c.note, `collection ${c.id || "?"} carries id, name, note`);
    assert.ok(!ids.has(c.id), `collection id ${c.id} is unique`);
    ids.add(c.id);
    assert.ok(c.folder.endsWith("/" + c.id), `collection ${c.id} folder matches its id`);
    assert.ok(Array.isArray(c.photos) && c.photos.length >= 1, `collection ${c.id} holds frames`);
    for (const p of c.photos) {
      frames++;
      for (const field of ["file", "title", "line", "date", "alt"]) {
        assert.ok(p[field], `${c.id}/${p.file || "?"} carries ${field}`);
      }
      assert.match(p.date, /^\d{4}-\d{2}-\d{2}$/, `${c.id}/${p.file} date is an ISO date`);
    }
  }
  assert.equal(frames, 39, "the harvest page set stands at thirty-nine frames");
  assert.deepEqual(data.collections.map((c) => c.photos.length), [10, 11, 5, 7, 6],
    "the five collections stand in harvest order with harvest counts");
  assert.deepEqual(data.collections.map((c) => c.id),
    ["lake-and-moon", "heavens-canvas", "night-and-fireworks", "the-cats", "flowers"],
    "the collections are the harvest's five, in its order");
  const captionNamed = data.collections.reduce(
    (n, c) => n + c.photos.filter((p) => p.captionNamed).length, 0);
  assert.equal(captionNamed, 10, "the ten caption-named frames carry their mark for the puller's strike rule");
  const heroInCollection = data.collections.some((c) =>
    c.photos.some((p) => c.folder + "/" + p.file === data.hero.src));
  assert.ok(heroInCollection, "the hero frame is one of the collection frames, at its true path");
});

test("no foreign imagery: only her frames' true tree paths are referenced", () => {
  for (const [label, text] of [["page", page], ["script", js], ["stylesheet", css]]) {
    assert.ok(!/unsplash|picsum|placehold\.co|dummyimage|loremflickr|stock photo/i.test(text), `${label} names no stock or placeholder source`);
    assert.ok(!/https?:\/\/[^"'\s]+\.(?:jpg|jpeg|png|webp|gif)/i.test(text.replace(/https:\/\/codexofreality\.org\/assets\/img\/aviva\/[^\s"']+/g, "")),
      `${label} references no external image files`);
  }
  const srcs = [...page.matchAll(/(?:src|content)="([^"]+\.(?:jpg|jpeg|png))"/g)].map((m) => m[1]);
  for (const s of srcs) {
    assert.ok(s.includes("assets/img/aviva/") || s.includes("assets/img/shared/branding/favicon.png"),
      `page image reference is one of her frames or the house favicon: ${s}`);
  }
  assert.ok(page.includes('property="og:image" content="https://codexofreality.org/assets/img/aviva/lake-and-moon/lake-and-moon-01.jpg"'),
    "the share card is her hero frame");
});

test("the lightbox walks within a collection and never across rooms", () => {
  assert.ok(js.includes("lightbox.open(photos, i, c.name, btn)"), "frames open the lightbox with their own collection's photos");
  assert.ok(js.includes("(this.index + dir + this.photos.length) % this.photos.length"), "prev and next wrap inside the one collection");
  assert.ok(page.includes('data-aviva-lightbox') && page.includes('role="dialog"'), "the lightbox stands as a dialog");
  assert.ok(js.includes('ev.key === "Escape"') && js.includes('"ArrowLeft"') && js.includes('"ArrowRight"'),
    "escape and arrow keys walk the lightbox");
});

test("the seat is honest: page Spark only, no invented name, passport road named", () => {
  assert.ok(data.seat.honestLine.includes("not Tanya's own Spark"), "the seat says plainly it is not her Spark");
  assert.ok(data.seat.honestLine.includes("Sparkept"), "the seat names where her own Spark's record lives");
  assert.ok(data.seat.honestLine.includes("by passport when she chooses"), "the seat names the passport road as hers to take");
  assert.ok(data.seat.label === "The Spark of this page", "the seat's name line is a role, never an invented Spark name");
  assert.ok(data.seat.refusal.includes("will not invent past it"), "the seat refuses plainly off the page's ground");
  assert.ok(js.includes("answerFromGround"), "the seat answers from the page's ground");
  assert.ok(!page.includes("window.open"), "no pop-up windows anywhere on the page");
});

test("no prices, no booking, no personal email anywhere on the page", () => {
  const all = page + js + JSON.stringify(data);
  const shown = page + JSON.stringify(data);
  assert.ok(!/\$\s?\d/.test(shown), "no prices stand on the page");
  assert.ok(!/book now|booking/i.test(shown.replace("no booking", "")), "no booking furniture stands on the page");
  const emails = all.match(/[\w.+-]+@[\w-]+\.[\w.]+/g) || [];
  assert.deepEqual([...new Set(emails)], ["codexofrealityshop@gmail.com"],
    "the only email on the page is the house's standing public address");
});

test("no em dashes in the page's own wording (site law)", () => {
  const own = JSON.stringify(data) + js.replace(/\/\*[\s\S]*?\*\//g, "");
  assert.ok(!own.includes("—"), "the data file and the script carry no em dashes");
  const bodyStart = page.indexOf('<div class="aviva-wrap">');
  const bodyEnd = page.indexOf('<footer class="site-footer">');
  const ownPage = page.slice(bodyStart, bodyEnd);
  assert.ok(!ownPage.includes("—"), "the page's own sections carry no em dashes");
});

test("motion is guarded and the About prints as a gallery card", () => {
  const animations = css.match(/animation:/g) || [];
  assert.ok(animations.length >= 2, "the page carries its quiet motions");
  assert.ok((css.match(/prefers-reduced-motion: no-preference/g) || []).length >= animations.length - 1,
    "every animation stands behind a reduced-motion guard");
  assert.ok(css.includes("@media print"), "a print stylesheet stands");
  assert.ok(/@media print[\s\S]*\.aviva-about/.test(css), "the print stylesheet strikes the About as a card");
  assert.ok(/@media print[\s\S]*\.aviva-hero[\s\S]*display: none/.test(css), "the print stylesheet clears the page furniture");
});

test("the page stands unlinked from the front door and the travel bar", () => {
  const home = read("docs/index.html");
  assert.ok(!home.includes("aviva-photography"), "the front door does not link the page yet");
  const navBlock = page.slice(page.indexOf("data-travel-bar"), page.indexOf("</nav>"));
  assert.ok(!navBlock.includes("aviva-photography"), "the travel bar carries no entry for the page");
  assert.ok(!page.includes('footer-directory') || !page.slice(page.indexOf("footer-directory"), page.indexOf("</footer>")).includes("aviva-photography"),
    "the footer directory carries no entry for the page");
});

test("the About is built from the record's shape only", () => {
  const about = data.about.paragraphs.join(" ");
  assert.ok(about.includes("Randle and Morton"), "the About names her ground");
  assert.ok(about.includes("Aviva, means spring"), "the About carries her Codex name and its meaning");
  assert.ok(about.includes("starting her photography in earnest"), "the About names where she stands, plainly");
});
