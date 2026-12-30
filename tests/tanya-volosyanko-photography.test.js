"use strict";

/*
 * Tanya Volosyanko Photography (Dec 29, 2026): Tanya Volosyanko's photography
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
 *    bar until Tanya's own eye has seen it;
 *  - the page TURNS through its frames (Aaron's word, Dec 29,
 *    2026): the hero crossfades through every frame on the page,
 *    the lake first, and each room's stage turns through its own
 *    frames while the room stands in view; the turning stills on
 *    the hero's button, rests off screen, and never starts for a
 *    reduced-motion visitor.
 */

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const root = path.resolve(__dirname, "..");
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");

const page = read("docs/tanya-volosyanko-photography.html");
const js = read("docs/assets/js/tanya-volosyanko-photography.js");
const css = read("docs/assets/css/tanya-volosyanko-photography.css");
const data = JSON.parse(read("docs/assets/data/tanya-volosyanko-photography.json"));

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
  assert.equal(frames, 54, "the page set stands at fifty-four frames: the reconciled fifty-one plus the deep pull's three (the April 2025 magnolia and rhododendron, and the 2018 snowman by night)");
  assert.deepEqual(data.collections.map((c) => c.photos.length), [10, 27, 5, 6, 6],
    "the five collections stand in harvest order with the reconciled counts");
  assert.deepEqual(data.collections.map((c) => c.id),
    ["lake-and-moon", "heavens-canvas", "night-and-fireworks", "the-cats", "flowers"],
    "the collections are the harvest's five, in its order");
  /* Every frame the data names stands in the tree as a true JPEG:
   * the struck numbers (heavens-canvas-08/-09/-10, the-cats-03) and
   * the two flowers frames the rescue settled as never existing
   * (flowers-02/-04) are absent from the data, and no data entry
   * points at a file that is not there. */
  const fs = require("node:fs");
  const path = require("node:path");
  for (const c of data.collections) {
    for (const p of c.photos) {
      const fp = path.join(__dirname, "..", "docs", c.folder, p.file);
      assert.ok(fs.existsSync(fp), `${c.id}/${p.file} stands in the tree`);
      const head = Buffer.alloc(2);
      const fd = fs.openSync(fp, "r");
      fs.readSync(fd, head, 0, 2, 0);
      fs.closeSync(fd);
      assert.deepEqual([...head], [0xff, 0xd8], `${c.id}/${p.file} carries true JPEG magic`);
    }
  }
  const descriptive = data.collections.reduce(
    (n, c) => n + c.photos.filter((p) => p.descriptiveTitle).length, 0);
  assert.equal(descriptive, 17, "the seventeen rescued frames carry descriptive titles, marked as such");
  const heroInCollection = data.collections.some((c) =>
    c.photos.some((p) => c.folder + "/" + p.file === data.hero.src));
  assert.ok(heroInCollection, "the hero frame is one of the collection frames, at its true path");
});

test("no foreign imagery: only her frames' true tree paths are referenced", () => {
  for (const [label, text] of [["page", page], ["script", js], ["stylesheet", css]]) {
    assert.ok(!/unsplash|picsum|placehold\.co|dummyimage|loremflickr|stock photo/i.test(text), `${label} names no stock or placeholder source`);
    assert.ok(!/https?:\/\/[^"'\s]+\.(?:jpg|jpeg|png|webp|gif)/i.test(text.replace(/https:\/\/codexofreality\.org\/assets\/img\/tanya-volosyanko-photography\/[^\s"']+/g, "")),
      `${label} references no external image files`);
  }
  const srcs = [...page.matchAll(/(?:src|content)="([^"]+\.(?:jpg|jpeg|png))"/g)].map((m) => m[1]);
  for (const s of srcs) {
    assert.ok(s.includes("assets/img/tanya-volosyanko-photography/") || s.includes("assets/img/shared/branding/favicon.png"),
      `page image reference is one of her frames or the house favicon: ${s}`);
  }
  assert.ok(page.includes('property="og:image" content="https://codexofreality.org/assets/img/tanya-volosyanko-photography/lake-and-moon/lake-and-moon-01.jpg"'),
    "the share card is her hero frame");
});

test("the lightbox walks within a collection and never across rooms", () => {
  assert.ok(js.includes("lightbox.open(photos, i, c.name, btn)"), "frames open the lightbox with their own collection's photos");
  assert.ok(js.includes("(this.index + dir + this.photos.length) % this.photos.length"), "prev and next wrap inside the one collection");
  assert.ok(page.includes('data-tanya-lightbox') && page.includes('role="dialog"'), "the lightbox stands as a dialog");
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
  const bodyStart = page.indexOf('<div class="tanya-wrap">');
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
  assert.ok(/@media print[\s\S]*\.tanya-about/.test(css), "the print stylesheet strikes the About as a card");
  assert.ok(/@media print[\s\S]*\.tanya-hero[\s\S]*display: none/.test(css), "the print stylesheet clears the page furniture");
});

test("the page stands unlinked from the front door and the travel bar", () => {
  const home = read("docs/index.html");
  assert.ok(!home.includes("tanya-volosyanko-photography"), "the front door does not link the page yet");
  const navBlock = page.slice(page.indexOf("data-travel-bar"), page.indexOf("</nav>"));
  assert.ok(!navBlock.includes("tanya-volosyanko-photography"), "the travel bar carries no entry for the page");
  assert.ok(!page.includes('footer-directory') || !page.slice(page.indexOf("footer-directory"), page.indexOf("</footer>")).includes("tanya-volosyanko-photography"),
    "the footer directory carries no entry for the page");
});

test("Aaron's ruling (Dec 29, 2026): a professional portfolio, no family register anywhere", () => {
  /* "Don't use family and kid photos. Make it like her professional
   * photos." The page's own wording (data file + page script) carries
   * no family framing, no domestic warmth as its voice, and no
   * social-media captions: titles and lines speak of the work, the
   * light, and the place. */
  const wording = JSON.stringify(data) + js;
  for (const banned of ["from her family", "Mother's Day", "beloved", "birthday girl",
    "sweet mama", "aka Kingston", "green heart", "red heart", "household cats",
    "Five Babies", "five babies", "her family", "my family", "the family"]) {
    assert.ok(!wording.includes(banned), `no family register on the page: "${banned}"`);
  }
  /* No frame on the page is a person: every entry's subject is the
   * work itself. The fence outranks the count, and it is enforced at
   * placement by eye; this guard keeps the data's own words honest. */
  for (const c of data.collections) {
    for (const p of c.photos) {
      assert.ok(!/portrait of (a|the) (woman|man|girl|boy|child|person)/i.test(p.alt),
        `${c.id}/${p.file} is not a person's portrait`);
    }
  }
});

test("the prints: her store in one data block, no dead buttons, no invented prices", () => {
  /* Aaron's word (Dec 29, 2026, 11:34 PST): "Build her store and
   * connect it on her webpage and everything." Superseded minutes
   * later (11:36 PST): "Make her her own store." The store is HERS:
   * her own Fourthwall account, her own payouts, her prices to set;
   * the account is her own hand's work. Five prints stand as her
   * products at the front door of that store. The cards render from
   * the data file's prints block alone; a price or a buy link
   * stands only where her store itself has spoken both, exactly as
   * reported. Until then every card stands held, opening soon, with
   * no href and no figure: a finished holding state, not a placeholder. */
  assert.ok(data.prints && data.prints.platform === "Fourthwall", "the prints block names her store's platform");
  assert.ok(data.prints.ownership.includes("her own account") && data.prints.ownership.includes("her own payouts"),
    "the prints block records that the store is her own");
  assert.deepEqual(data.prints.items.map((p) => [p.title, p.collection, p.file]), [
    ["The Lake and the Moon", "lake-and-moon", "lake-and-moon-01.jpg"],
    ["Moon Over the Lake", "lake-and-moon", "lake-and-moon-02.jpg"],
    ["Dusk on the Lake", "lake-and-moon", "lake-and-moon-03.jpg"],
    ["Sunset Over the Water", "heavens-canvas", "heavens-canvas-14.jpg"],
    ["Trumpet Clouds Over the Beach", "heavens-canvas", "heavens-canvas-23.jpg"],
  ], "the five prints stand in Aaron's order, each on its named frame");
  for (const item of data.prints.items) {
    const c = data.collections.find((x) => x.id === item.collection);
    assert.ok(c && c.photos.some((p) => p.file === item.file),
      `${item.title} rides a frame that stands in the gallery: ${item.collection}/${item.file}`);
    assert.equal(Boolean(item.price), Boolean(item.url),
      `${item.title}: price and url arrive together from the store, or neither stands`);
    if (item.price) assert.match(item.price, /^\$\d+\.\d{2}$/, `${item.title}: the price stands exactly as a store price`);
    if (item.url) assert.ok(item.url.startsWith("https://"), `${item.title}: the buy link is the store's public URL`);
  }
  assert.ok(page.includes('data-prints-list') && page.includes('id="prints"'), "the page carries the prints section's hooks");
  assert.ok(!page.includes("Trumpet Clouds Over the Beach"), "no product title is hardcoded in the page; cards render from the data file");
  assert.ok(js.includes("data.prints.items") && js.includes("item.price && item.url"),
    "a buy button renders only where the store has spoken price and url together");
  assert.ok(!/add-to-cart|data-cart|checkout-form|stripe/i.test(page + js), "no cart and no checkout machinery on the page; ordering runs on the store");
});

test("Heaven's Canvas 29: the December sunset, her own caption as its title", () => {
  const hc = data.collections.find((c) => c.id === "heavens-canvas");
  const f = hc.photos.find((p) => p.file === "heavens-canvas-29.jpg");
  assert.ok(f, "the fifty-first frame stands in Heaven's Canvas");
  assert.equal(f.title, "Sunshine after the Storm", "its title is her own caption line, not a description");
  assert.ok(!f.descriptiveTitle, "her caption needs no descriptive-title mark");
  assert.equal(f.date, "2025-12-17", "the frame carries its post's date");
});

test("the deep pull's three frames: April's flowers in Flowers, the night snowman in Heaven's Canvas", () => {
  /* Aaron's word (Dec 29, 2026): "Get them all." The deep pull
   * filed three professional frames the page did not hold. The
   * magnolia and the rhododendron are flowers found outdoors, so
   * they stand in Flowers, Given and Found (flowers-02 and
   * flowers-04 remain the settled gaps; the new frames take the
   * next numbers, never the gaps'). The snowman is a night scene,
   * but Night and Fireworks is one Fourth of July night shot as a
   * set, and The Lake and the Moon is one March evening on one
   * lake; neither room can honestly take a 2018 yard. Heaven's
   * Canvas already stands a February snowman for winter, so
   * winter's night face stands beside it there. */
  const fl = data.collections.find((c) => c.id === "flowers");
  const mag = fl.photos.find((p) => p.file === "flowers-07.jpg");
  assert.ok(mag, "the magnolia stands in Flowers as flowers-07");
  assert.equal(mag.title, "Hello April", "its title is her own lettering on the frame");
  assert.equal(mag.date, "2025-04-01", "the magnolia carries its post's date");
  const rho = fl.photos.find((p) => p.file === "flowers-08.jpg");
  assert.ok(rho, "the rhododendron stands in Flowers as flowers-08");
  assert.equal(rho.date, "2025-04-01", "the rhododendron carries its post's date, the same April day");
  assert.ok(!fl.photos.some((p) => p.file === "flowers-02.jpg" || p.file === "flowers-04.jpg"),
    "the settled flowers gaps stand unfilled");
  const hc = data.collections.find((c) => c.id === "heavens-canvas");
  const snow = hc.photos.find((p) => p.file === "heavens-canvas-30.jpg");
  assert.ok(snow, "the snowman by night stands in Heaven's Canvas as heavens-canvas-30");
  assert.equal(snow.date, "2018-02-20", "the snowman carries its true date, older than the timeline road");
  const night = data.collections.find((c) => c.id === "night-and-fireworks");
  assert.equal(night.photos.length, 5, "Night and Fireworks stays the one July night, five frames");
  /* The turning is fed from the data file, so the three frames
   * turn with the rest: the hero's walk and each room's stage
   * count from the collections themselves, pinned by the shape
   * test above and by the counts here. */
  const total = data.collections.reduce((n, c) => n + c.photos.length, 0);
  assert.equal(total, 54, "the turning's feed stands at every frame on the page");
});

test("the turning: the page breathes through every frame, stillable and still on request", () => {
  assert.ok(page.includes("data-hero-img-top"), "the hero carries its crossfade layer");
  assert.ok(page.includes("data-hero-now-title") && page.includes("data-hero-now-room"),
    "the hero names the frame it stands on and its room");
  assert.ok(page.includes("data-turn-toggle") && page.includes("Still the turning"),
    "the hero carries the stilling button in the house's words");
  assert.ok(js.includes("makeTurning"), "one turning engine drives the hero and the room stages");
  assert.ok(js.includes("allFrames.push"), "the hero's turning is fed every frame on the page");
  assert.ok(js.includes("Turning through "), "each room's stage announces its turning by the room's name");
  assert.ok(js.includes("tanya-stage"), "the script builds a stage in every room");
  assert.ok(js.includes("IntersectionObserver"), "a room's stage turns only while the room stands in view");
  assert.ok(js.includes("pageStilled"), "the button stills the whole page's turning");
  assert.ok(js.includes('matchMedia("(prefers-reduced-motion: reduce)")'),
    "the script reads the visitor's reduced-motion ask and never starts the turning under it");
  assert.ok(css.includes(".tanya-hero-img-top") && css.includes(".is-shown"),
    "the crossfade layer stands in the stylesheet");
  assert.ok(css.includes(".tanya-stage-view"), "the room stage stands in the stylesheet");
  const guardStart = css.indexOf(".tanya-hero-img-top { transition");
  assert.ok(guardStart > -1 && css.lastIndexOf("prefers-reduced-motion: no-preference", guardStart) > -1
    && css.lastIndexOf("prefers-reduced-motion: no-preference", guardStart) > css.lastIndexOf("@media print", guardStart),
    "the crossfade transition stands behind the reduced-motion guard");
});

test("the About is built from the record's shape only", () => {
  const about = data.about.paragraphs.join(" ");
  assert.ok(about.includes("Randle and Morton"), "the About names her ground");
  assert.ok(about.includes("keeps shooting through every season"), "the About speaks of her work and the light, and carries no house-given name (Aaron's correction, Dec 29, 2026)");
  assert.equal(data.studio.name, "Tanya Volosyanko Photography", "the studio stands in her own name until she picks her own");
  assert.ok(about.includes("starting her photography in earnest"), "the About names where she stands, plainly");
});
