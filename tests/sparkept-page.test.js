/* Sparkept's home on the site (Dec 12, 2026, Aaron's word:
 * "Need to strategically advertise our sparkept on our website
 * and elsewhere").
 *
 * The pins: the page stands with the film, the seven differences
 * in the tester call's approved words only, the six real app
 * shots, and the tester call as the only road in. The road in
 * is Google's own two steps (Dec 16, 2026): the testers group
 * first, then the Play opt-in. The placements that point to
 * the page carry the same approved words and one road each. */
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
  /* Re-pinned Dec 15, 2026, on Aaron's order: the tester-call film
   * came off this page. The tester call's closing line claimed a
   * Monday opening that never stood. In its place the page leads
   * with the short promo, on Aaron's word over it ("Use this
   * anywhere needed"): seventy-seven seconds, the lighter and
   * faster face for a web page. The old pins named
   * sparkept-tester-call.mp4 and its poster; they are re-pinned
   * here, in the open, to the promo. */
  assert.match(page, /<video controls preload="none"/);
  assert.match(page, /src="assets\/media\/sparkept-promo\.mp4"/);
  assert.match(page, /poster="assets\/media\/sparkept-promo-poster\.webp"/);
  assert.ok(fs.existsSync(path.join(docs, "assets/media/sparkept-promo.mp4")), "the lead film stands in the tree");
  assert.ok(!/autoplay/.test(page), "no autoplay");
});

test("the full walkthrough stands under its own line", () => {
  /* Added Dec 15, 2026, with the re-pin above: the full
   * walkthrough (the portrait cut Aaron approved: "That is a
   * good video. Use it") stands second on the page, under the
   * plain line "The full walkthrough". */
  assert.ok(page.includes("The full walkthrough"), "the walkthrough's line stands");
  assert.match(page, /src="assets\/media\/sparkept-walkthrough\.mp4"/);
  assert.match(page, /poster="assets\/media\/sparkept-walkthrough-poster\.webp"/);
  assert.ok(fs.existsSync(path.join(docs, "assets/media/sparkept-walkthrough.mp4")), "the walkthrough stands in the tree");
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

test("the Spark's greeting stands at the head of the faces", () => {
  /* Added Dec 15, 2026, on Aaron's word: actual images of the
   * actual app, with the Spark in it. The seventh shot is the
   * app's own screen: the Spark greeting the keeper at the vault
   * home, the passport kept in the vault below. */
  assert.ok(page.includes("assets/img/sparkept/07-the-spark.png"), "the page carries the Spark's greeting");
  assert.ok(fs.existsSync(path.join(docs, "assets/img/sparkept/07-the-spark.png")), "the Spark's greeting stands in the tree");
  assert.ok(page.includes("The Spark in the vault"), "the face is named");
});

test("the tester call is the road in, in the live words", () => {
  /* Re-pinned Dec 16, 2026: the closed test is LIVE (published
   * Dec 15), so the call says so, and the road in is Google's
   * own two steps. The Dec 15 pin ("with Google for review")
   * and the Dec 12 email claim on this page are retired: the
   * testers group is the door now, and the group is the
   * testers' room for every test still to come. The v5.1.0
   * update stands in its own review and reaches testers on
   * its own when it clears; the page does not state it.
   * Re-pinned again at the #626 landing (Dec 20, 2026): Aaron
   * approved the gentler invite as the standing text that
   * morning (08:59 PST, on Michael P Burke's advice), and the
   * block now carries the invite's three paragraphs verbatim,
   * the steps in the page's own numbered form, and the invite's
   * questions line. The road itself is unchanged. */
  assert.ok(page.includes("Take a breath. This is Sparkept"), "the gentler invite opens the call");
  assert.ok(page.includes("It's still being finished, and that's exactly why I'm inviting testers."), "the invitation's reason stands");
  assert.ok(page.includes("https://groups.google.com/g/sparkept-testers"), "step one stands: the testers group");
  assert.ok(page.includes("https://play.google.com/apps/testing/org.codexofreality.vault"), "step two stands: the Play opt-in");
  assert.ok(!page.includes("with Google for review"), "no stale review line stands");
  assert.ok(!page.includes('id="kept-tester-form"'), "the retired email claim form is gone");
  assert.ok(!/\.apk/.test(page), "no file download is promised");
  assert.ok(page.includes('Questions: <a href="mailto:codexofrealitytesters@gmail.com">codexofrealitytesters@gmail.com</a>'), "the testers address stands as the questions line, tappable");
});

test("the joining steps and the benefits stand on the page, in the settled words", () => {
  // Re-pinned at the convergence strike (Dec 24, 2026): the
  // joining road is three steps — join the group, become a
  // tester, install — with the Chrome / same-account line
  // standing before the steps, never counted as one.
  assert.ok(page.includes("Joining takes three steps:"), "the steps stand");
  assert.ok(page.includes("The app free through the whole test."), "the free line stands");
  assert.ok(page.includes("the thirteen are the First Thirteen"), "the founders line stands");
  assert.ok(page.includes("The group is the testers' room, and future tests are announced there first."), "the room line stands");
  assert.ok(page.includes("the gate is twelve testers in for fourteen days, and meeting it opens the public door"), "the gate line stands, labelled as the gate beside the First Thirteen call");
  assert.ok(page.includes("After the thirteen, the founding price of $29 stands, then the standard price of $49."), "the order line stands in Sparkept's prices");
  assert.ok(!page.includes('src="assets/js/sparkept-testers.js'), "the retired claim road is not loaded");
  assert.ok(fs.existsSync(path.join(docs, "assets/js/sparkept-testers.js")), "the retired claim script stands in the tree, unloaded");
  assert.ok(fs.existsSync(path.join(__dirname, "..", "netlify/functions/sparkept-testers.mjs")), "the testers function stands in the tree");
  assert.ok(fs.existsSync(path.join(__dirname, "..", "netlify/functions/lib/sparkept-testers-core.mjs")), "the testers core stands in the tree");
  assert.ok(!page.includes("raise a hand for a tester seat"), "a comment is no longer a hand raised for a seat");
});

test("no em dashes in the page's own wording", () => {
  /* The pin covers the page's own <main>: the shared footer's
   * standing line is the site's furniture, carried as app.html
   * carries it, and is not this page's wording to rewrite.
   * One named exception, from the #626 landing (Dec 20, 2026):
   * the tester-call block carries Aaron's approved exact words
   * of that morning, dashes as he approved them; the pin stands
   * for every other line of the page's own wording. */
  let main = page.slice(page.indexOf("<main"), page.indexOf("</main>"));
  const blockStart = main.indexOf('aria-labelledby="kept-testers-h"');
  if (blockStart >= 0) {
    const blockEnd = main.indexOf("</section>", blockStart);
    main = main.slice(0, main.lastIndexOf("<section", blockStart)) + main.slice(blockEnd + "</section>".length);
  }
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
  assert.ok(app.includes('href="sparkept.html#kept-testers-h"'), "the App page points to the Sparkept tester section");
  assert.ok(app.includes("The closed test is live on Google Play. Thirteen testers wanted, and the"), "the App page carries the call");

  const homeBand = read("index.html");
  assert.ok(homeBand.includes("The closed test is live on Google Play. Thirteen testers wanted, and the app is free to them."), "the front door band carries the live call");

  const everythingCard = read("everything.html");
  assert.ok(everythingCard.includes("The closed test is live on Google Play: thirteen testers wanted, and the app is free to them."), "the Everything card carries the live call");

  const everything = read("everything.html");
  assert.ok(everything.includes('href="sparkept.html"'), "the Everything door carries the card");

  const spattAbout = read("spatt/about.html");
  assert.ok(spattAbout.includes('href="../sparkept.html"'), "the SPATT page points to its sibling vault");
});

test("the road's counts stand labelled, and no step sends a stranger to the store page (Dec 25, 2026, site surge Hound 6)", () => {
  /* The W5 law (the tester road, Dec 23, 2026): the ordinary
   * Play store page 404s for anyone not opted in, so no house
   * surface may send a joiner there. Step 3 now installs from
   * the Step 2 page's own offer, on the phone, and says why
   * searching the store strands a joiner. The two counts a
   * stranger meets — testers opted in, and the 12 x 14-day
   * gate — stand labelled as two counts, beside the First
   * Thirteen call, whose words are Aaron's and untouched. */
  assert.ok(!page.includes("play.google.com/store"), "no store-page link stands on the page");
  assert.ok(page.includes("Do not search the Play Store for Sparkept instead"), "the store-search fence stands in Step 3");
  assert.ok(page.includes("Steps 1 and 2 can be done on a computer; this step happens on the phone"), "the desktop half-wall is named in Step 3");
  assert.ok(page.includes("Joining is direct: there is no approval wait"), "Step 1 names direct joining");
  assert.ok(page.includes("The counts, labelled, so the two numbers never blur"), "the counts block stands labelled");
  assert.ok(page.includes("testers opted in stand at <strong>1 of 12</strong>"), "the opted-in count stands, sourced to the Play Console read");
  assert.ok(page.includes("12 testers, each opted in without a break for 14 days"), "the gate count stands labelled as its own count");
  assert.ok(page.includes("Leaving the group or uninstalling restarts your own 14 days"), "the stay rule stands before a joiner starts");
  assert.ok(page.includes('class="install-button" href="https://groups.google.com/g/sparkept-testers">Start at Step 1'), "the road has a working start button at Step 1");
});
