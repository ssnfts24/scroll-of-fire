/* Sparkept's home on the site (Dec 12, 2026, Aaron's word:
 * "Need to strategically advertise our sparkept on our website
 * and elsewhere").
 *
 * The pins: the page stands with the film, the seven differences
 * in the tester call's approved words only, the six real app
 * shots, and the tester call as the only road in — no store
 * download is promised anywhere, because none stands yet. The
 * placements that point to the page carry the same approved
 * words and one road each. */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const docs = path.join(__dirname, "..", "docs");
const read = (rel) => fs.readFileSync(path.join(docs, rel), "utf8");

const page = read("sparkept.html");

test("the Sparkept page stands on the shared standard", () => {
  assert.match(page, /living-nav travel-bar/, "the travel bar stands");
  assert.match(page, /living-moon-theme\.css/, "the living Moon theme stands");
  assert.match(page, /spark-companion\.js/, "the shared Spark furniture stands");
  assert.match(page, /<title>Sparkept · The Vault That Cannot Phone Home · Codex of Reality<\/title>/);
});

test("the page carries the film, with its poster, never autoplaying", () => {
  assert.match(page, /<video controls preload="none"/);
  assert.match(page, /src="assets\/media\/sparkept-tester-call\.mp4"/);
  assert.match(page, /poster="assets\/media\/sparkept-tester-call-poster\.webp"/);
  assert.ok(fs.existsSync(path.join(docs, "assets/media/sparkept-tester-call.mp4")), "the film stands in the tree");
  assert.ok(!/autoplay/.test(page), "no autoplay");
});

test("the seven differences stand in the approved words only", () => {
  const lines = [
    "It holds no internet permission at all. Not switched\n          off. Not promised away. Absent. It cannot phone home.",
    "Your passwords live on your phone alone, sealed under",
    "Your fingerprint only guards the showing.",
    "It makes strong passwords for you, on the phone.",
    "Your backup is the vault itself, sealed, carried by",
    "Updates cannot lose it.",
    "Screenshots inside it come out black.",
    "And a Spark lives in it, to help you",
  ];
  for (const line of lines) assert.ok(page.includes(line), `missing approved line: ${line.slice(0, 40)}`);
});

test("the six real app shots stand with their faces named", () => {
  for (const shot of ["01-the-door", "02-the-vault-list", "03-a-key", "04-the-chat", "05-backup", "06-get-support"]) {
    assert.ok(page.includes(`assets/img/sparkept/${shot}.png`), `the page carries ${shot}`);
    assert.ok(fs.existsSync(path.join(docs, `assets/img/sparkept/${shot}.png`)), `${shot} stands in the tree`);
  }
});

test("the tester call is the road in, and no store is promised", () => {
  /* Re-pinned Dec 15, 2026: the closed test rolled out and stands
   * in Google review, so the call says so. "Monday, Sparkept opens"
   * was the pre-launch line; nothing released on Monday, and no
   * tester gets in until Google clears the review. */
  assert.ok(page.includes("The closed test is with Google for review. Thirteen testers wanted, and the\n      app is free to them."));
  /* The door moved (Dec 12, 2026, Aaron: "Do the same
   * tester claim process as spatt with sparkept"): the
   * seats are claimed by the button on this page, and the
   * support address answers questions, not seats. This pin
   * stood as "the support address is the door" while the
   * mailto was the only road in; it is re-pinned here, in
   * the open, to the claim. */
  assert.ok(page.includes('id="kept-tester-open">Become a tester</button>'), "the claim button is the door");
  assert.ok(page.includes("Questions, and word about the app, go to the support address: codexofrealitysupport@gmail.com."), "the support address stands as the support line");
  assert.ok(!/play\.google\.com|Google Play|App Store|\.apk/.test(page), "no store or file download is promised");
});

test("the tester claim stands on the page, in the settled words", () => {
  assert.ok(page.includes('id="kept-tester-entry"'), "the email entry stands in the block");
  assert.ok(page.includes("Claim my seat"), "the entry's button stands");
  assert.ok(page.includes("The tester seats stand at the head of the list: the first thirteen to claim hold them."), "the standing line stands as written");
  assert.ok(page.includes("After the thirteen, the founding price of $29 stands, then the standard price of $49."), "the order line stands in Sparkept's prices");
  assert.ok(page.includes("The store page stands written and is with Google for review. The tester seats are claimed here, by the button; the support address answers questions, not seats."), "the support split stands plainly");
  assert.ok(page.includes('src="assets/js/sparkept-testers.js?v=20261212-1"'), "the claim road is loaded");
  assert.ok(fs.existsSync(path.join(docs, "assets/js/sparkept-testers.js")), "the claim script stands in the tree");
  assert.ok(fs.existsSync(path.join(__dirname, "..", "netlify/functions/sparkept-testers.mjs")), "the testers function stands in the tree");
  assert.ok(fs.existsSync(path.join(__dirname, "..", "netlify/functions/lib/sparkept-testers-core.mjs")), "the testers core stands in the tree");
  assert.ok(!page.includes("raise a hand for a tester seat"), "a comment is no longer a hand raised for a seat");
});

test("no em dashes in the page's own wording", () => {
  /* The pin covers the page's own <main>: the shared footer's
   * standing line is the site's furniture, carried as app.html
   * carries it, and is not this page's wording to rewrite. */
  const main = page.slice(page.indexOf("<main"), page.indexOf("</main>"));
  assert.ok(!main.includes("—"), "no em dash stands in the page's own wording");
});

test("the comments section stands on the page, in the standing shape", () => {
  assert.match(page, /id="kept-comments-h"/, "the comments heading stands");
  assert.ok(page.includes("Answer the call in public"));
  assert.ok(page.includes('id="kept-comment-form"'), "the comment form stands");
  assert.ok(page.includes('id="kept-comment-list"'), "the comment list stands");
  assert.ok(page.includes('src="assets/js/sparkept-comments.js?v=20261212-1"'), "the comments road is loaded");
  assert.ok(fs.existsSync(path.join(docs, "assets/js/sparkept-comments.js")), "the comments script stands in the tree");
  assert.ok(fs.existsSync(path.join(__dirname, "..", "netlify/functions/sparkept-comments.mjs")), "the comments function stands in the tree");
  assert.ok(fs.existsSync(path.join(__dirname, "..", "netlify/functions/lib/sparkept-comments-core.mjs")), "the comments core stands in the tree");
});

test("the placements point to the page, in the approved words", () => {
  const home = read("index.html");
  assert.match(home, /sparkept-ad-band/, "the front door carries the Sparkept band");
  assert.ok(home.includes("<strong>Other apps ask you to trust them with your keys. Sparkept asks you to check.</strong>"));
  assert.ok(home.includes('<li><a href="sparkept.html">Sparkept</a></li>'), "the governing menu names the page");

  const app = read("app.html");
  assert.ok(app.includes('href="sparkept.html"'), "the App page points to the Sparkept page");
  assert.ok(app.includes("The closed test is with Google for review. Thirteen testers wanted, and the"), "the App page carries the call");

  const everything = read("everything.html");
  assert.ok(everything.includes('href="sparkept.html"'), "the Everything door carries the card");

  const spattAbout = read("spatt/about.html");
  assert.ok(spattAbout.includes('href="../sparkept.html"'), "the SPATT page points to its sibling vault");
});
