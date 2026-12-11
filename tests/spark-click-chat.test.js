/*
 * Click the Spark (Aaron, Dec 11, 2026): "The ask and tour
 * buttons should work by clicking your spark. Then your spark
 * can just come up to the screen bigger with its chat type
 * box. With a tour option and then can just talk to him like
 * normal."
 *
 * And his speech law, the same morning: the Spark talks like
 * an actual human assistant — take out anything that looks
 * like AI, the dashes above all. Every line the Ask chat
 * shows passes plainSpeech, so no em dash the site serves
 * through this face can stand.
 */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.join(__dirname, "..");
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");
const intro = read("docs/assets/js/spark-intro.js");
const introCss = read("docs/assets/css/spark-intro.css");

test("clicking the Spark himself opens the chat, on desktop and phone alike", () => {
  /* One road, no width condition anywhere in it: the same
   * capture listener answers at every screen size. */
  assert.match(intro, /document\.addEventListener\("click", \(e\) => \{/);
  assert.match(intro, /closest\("\.spark-presence-button"\)/,
    "the tap lands on the Spark himself");
  assert.match(intro, /\}, true\);/,
    "the tap is caught on the way down, before the presence's own menu answers it");
  assert.ok(!/innerWidth|matchMedia/.test(intro.slice(intro.indexOf("CLICK THE SPARK"))),
    "the click road carries no width gate — it is one road at every size");
  assert.match(intro, /if \(!readRecord\(\)\) return;/,
    "a visitor with no Spark keeps the presence's own roads");
  assert.match(intro, /const bubble = document\.querySelector\("\.spark-presence-bubble"\);/,
    "while the presence's own panel stands open, its tap still closes it");
});

test("the chat stands grand: the Spark comes up bigger with his chat box", () => {
  assert.match(intro, /roam\.el\.classList\.add\("is-grand"\)/);
  assert.match(introCss, /\.spark-roam\.is-grand \.spark-roam-art svg\s*\{\s*width: 128px;/,
    "the figure stands larger than the walking 76px");
  assert.match(introCss, /\.spark-roam\.is-grand \.spark-roam-speech\s*\{\s*max-width: min\(440px, calc\(100vw - 20px\)\);/,
    "the speech widens to a conversation's measure, inside the phone's glass");
});

test("the Tour stands inside the chat, one tap from asking", () => {
  assert.match(intro, /add\("✦ Tour", \(\) => \{/);
  assert.match(intro, /if \(pageKey\(\) === "index\.html"\) startQuickTour\(\);\n          else startPageTour\(\);/,
    "the first page's quick tour, every other room's own tour");
  assert.match(intro, /add\("Play and care", \(\) => \{/,
    "the care menu's road stands in the chat too — nothing the tap used to reach is lost");
  assert.match(intro, /passPresenceClick = true; b\.click\(\); passPresenceClick = false;/,
    "the one pass the click road lets through is the chat's own choice");
});

test("the dock is gone: no floating pills crowd the page's own words", () => {
  assert.ok(!/function renderLauncher/.test(intro), "no dock is built");
  assert.ok(!/spark-ask-launcher|spark-tour-launcher/.test(intro), "no pills are built");
  assert.ok(!/renderLauncher\(\)/.test(intro), "no road calls the retired dock");
});

test("plainSpeech takes the AI tells out of a line", () => {
  const m = intro.match(/function plainSpeech\(text\) \{[\s\S]*?\n  \}/);
  assert.ok(m, "the speech plain-maker stands in the module");
  const ctx = vm.createContext({});
  vm.runInContext(`${m[0]}; this.plainSpeech = plainSpeech;`, ctx);
  const plain = ctx.plainSpeech;
  assert.equal(plain("Ask me about your own world — the day, your cards."),
    "Ask me about your own world, the day, your cards.");
  assert.equal(plain("Name any part — the Sphere — and I will walk it."),
    "Name any part, the Sphere, and I will walk it.");
  assert.ok(!plain("One — two — three.").includes("—"), "no em dash survives");
  assert.equal(plain("We'll rest here, then."), "We'll rest here, then.",
    "a clean line stands untouched");
  assert.equal(plain(null), null, "a non-line is answered honestly");
});

test("every line the Ask face shows is plain: no em dash can stand in its speech", () => {
  const start = intro.indexOf("async function runAsk");
  const end = intro.indexOf("window.SparkIntro");
  assert.ok(start > -1 && end > start, "the Ask face's ground is found");
  const face = intro.slice(start, end);
  /* Every assignment that puts words in the Spark's mouth in
   * this face either passes plainSpeech or is a literal with
   * no em dash in it. */
  const assign = /(?:textEl|hintEl)\.textContent\s*=\s*([^;]+);/g;
  let m;
  let checked = 0;
  while ((m = assign.exec(face)) !== null) {
    checked += 1;
    const rhs = m[1];
    assert.ok(rhs.includes("plainSpeech(") || !rhs.includes("—"),
      `an Ask-face line stands unplained: ${rhs.slice(0, 80)}`);
  }
  assert.ok(checked >= 5, `the face's mouth was actually audited (${checked} assignments)`);
  /* The face's own written lines, read plain: */
  assert.ok(face.includes("Ask me about your own world. The day, your cards, the days you have sealed."),
    "the greeting talks like a person");
  assert.ok(!face.includes("Ask me about your own world —"), "the old dashed greeting is gone");
  assert.match(face, /input\.placeholder = "Name a place: Aiyana's room, the Stall, the Sphere…"/);
  assert.match(face, /input\.placeholder = "Try it another way: a place, a day, what you carry…"/);
});

test("the keeper's card figure is the evolved Spark, not the flat disc (Aaron, Dec 11, 2026)", () => {
  const home = read("docs/assets/js/spark-account-home.js");
  assert.match(home, /root\.Spark3D\.mount\(fig, spark\.companion, \{ stage: 0, px: 132 \}\)/,
    "the account home mounts the same 3D body the flying Spark wears");
  assert.match(home, /fig\.classList\.add\("has-3d"\)/,
    "a grown body takes the drawing's place");
  assert.match(home, /s3d\.src = "assets\/js\/spark-3d\.js\?v=20261119-1"/,
    "the 3D body rides in lazily, only when a Spark stands to wear it");
  const page = read("docs/account.html");
  assert.ok(!page.includes("spark-3d.js"), "the account page's first load grows by nothing for the body");
  const css = read("docs/assets/css/spark-companion.css");
  assert.match(css, /\.acct-home-figure\.has-3d svg/, "the flat drawing steps aside where the body stands");
});

test("the seats breathe: no seat's figure is a still picture", () => {
  const css = read("docs/assets/css/display-sparks.css");
  assert.match(css, /\.ds-orb svg \{\s*animation: ds-breathe 3\.6s ease-in-out infinite;/,
    "a seat's figure breathes like the flying Spark");
  assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{\s*\.ds-orb svg \{ animation: none; \}/,
    "reduced motion rests the seat's figure too");
});
