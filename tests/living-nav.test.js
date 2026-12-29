/*
 * Living nav + homepage activity (part 2 of the living site update).
 *
 * The one travel bar: every content page carries one slim travel bar
 * (Home · Sphere · Companions · 13 Moons · Library · Shop · Witness) with
 * the current room marked, plus one external Support door last
 * (Aaron's Cash App, decided Nov 17, 2026 — never a local target,
 * never the current area), and Home resolves to the site homepage
 * from every page — the Scroll section used to trap the reader with
 * no persistent route home. The nav is inserted into hand-maintained pages
 * by scripts/apply-living-nav.mjs and emitted by the generators for the
 * pages they own (build-scroll-library.mjs for docs/scroll/,
 * r2_02_pages.py for docs/scripture/); these tests verify the result
 * uniformly, however each page got it.
 *
 * Excluded by design: docs/living-time-sphere.html (R1.7-protected —
 * the known exception), 404.html, offline.html, and the caravan.html
 * meta-refresh stub.
 *
 * The homepage witness line: teachings harvested verbatim from the
 * site's own pages (each line names its source), rotating calmly with
 * reduced-motion and no-JS visitors keeping the first line, statically.
 */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const docsDir = path.join(root, "docs");
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");

const EXCLUDED = new Set([
  // The front page (index.html) is NOT excluded. It carried
  // no travel bar under the Dec 8, 2026 front-page redesign,
  // but Aaron's word (Dec 13, 2026) retired that exclusion:
  // the front page carries the same menu opener as every
  // other page, so the census counts it as a content page.
  "living-time-sphere.html",
  "404.html",
  "offline.html",
  "caravan.html",
  // Aiyana's Story Door (Nov 26, 2026): a child's private story
  // panel — a utility page, as offline.html. It carries no nav
  // on purpose; her door is gated server-side.
  "aiyana-dashboard.html",
  // The Birthday Spark (Dec 2, 2026): the party maker and party
  // page — an unlisted utility page, as offline.html. It carries
  // no nav on purpose; its doors are the Companions seat and the
  // party link itself.
  "birthday.html",
  // Hadley's birthday gift page (Dec 2, 2026): a child's gift
  // page — a utility page, as aiyana-dashboard.html. It carries
  // no nav on purpose; it is unlisted and reached only by its link.
  "hadley/index.html",
  // The Farm Board (Dec 14, 2026): the farm household's private
  // board — a utility page, as aiyana-dashboard.html. It carries
  // no nav on purpose; it is unlisted and reached only through
  // the household's email door, which is gated server-side.
  "farm.html",
  // The Sparkept privacy page (Dec 14, 2026): the app's privacy
  // policy in plain words, written for the Play Console's
  // reviewers — a utility page, as offline.html. It carries no
  // nav on purpose; it is reached from the app's store listing,
  // not from the site's rooms.
  "sparkept-privacy.html",
  // The Delete Your Account page (Dec 15, 2026): the account
  // deletion address the Play Console's data-safety forms ask
  // for — a utility page, as sparkept-privacy.html. It carries
  // no nav on purpose; it is reached from the apps' store
  // listings, not from the site's rooms.
  "delete-account.html",
  // Page Evolution Batch E3 (Nov 25, 2026): the account page
  // joined the one-nav system — the plan's named step, reversing
  // the Gate G utility exclusion. It is a content page here now.
  // Page programme (Nov 24, 2026): the theory doorway merges folded
  // these four pages into their practical homes; they are now
  // meta-refresh redirect stubs, as caravan.html is.
  "theory/ethics.html",
  "theory/glossary.html",
  "theory/witness.html",
  "theory/frequency-governance.html",
  // Page programme (Nov 24, 2026): witness-world.html folded into
  // the Witness page; a redirect stub now. start.html stood in
  // this list until the front-page redesign (Dec 8, 2026, M1)
  // stood it up as its own page again — it is a content page
  // below, carrying the one nav like every content page.
  "witness-world.html",
  // Page programme (Nov 24, 2026): the Remnant Whitepaper folded into
  // the Codex White Paper as Part II; a redirect stub now.
  "scroll-of-fire-codex-of-reality-remnant-whitepaper.html",
  // Batch E4 (Nov 25, 2026): data fragments, not pages — the
  // downloads seal archive and the Scroll shelf lists ride behind
  // their doors and are fetched on open; they carry no nav.
  "assets/data/downloads-archive.html",
  "scroll/data/shelf-foundations.html",
  "scroll/data/shelf-scripture.html",
  "scroll/data/shelf-history.html",
  "scroll/data/shelf-evidence.html",
  "scroll/data/shelf-technology.html",
  "scroll/data/shelf-prophecy.html",
  "scroll/data/shelf-witness.html",
  "scroll/data/shelf-reference.html"
]);

const AREAS = [
  { id: "home", label: "Home", target: "index.html" },
  { id: "sphere", label: "Sphere", target: "living-time-sphere.html" },
  { id: "companions", label: "Companions", target: "companions.html" },
  { id: "moons", label: "13 Moons", target: "moons.html" },
  { id: "library", label: "Library", target: "downloads.html" },
  { id: "shop", label: "Shop", target: "shop.html" },
  { id: "tour", label: "Tour", target: "tour.html" },
  { id: "witness", label: "Witness", target: "witness.html" }
];

/* The one external door, always last in the bar.
 * Re-pinned Dec 12, 2026, on Aaron's word: the door was labelled "Support"
 * (which read as a help button) and pointed at Aaron's personal Cash App
 * ($AaronLaird7). It now reads "Support the Codex" and points at the
 * Codex's own Cash App ($CodexOfReality). */
const SUPPORT = { label: "Support the Codex", href: "https://cash.app/$CodexOfReality" };

function walk(dir, prefix = "") {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) out.push(...walk(path.join(dir, entry.name), rel));
    else if (entry.isFile() && entry.name.endsWith(".html")) out.push(rel);
  }
  return out;
}

const allPages = walk(docsDir).sort();
const contentPages = allPages.filter((rel) => !EXCLUDED.has(rel));

function normalizeJoin(dir, ref) {
  const parts = (dir ? dir.split("/") : []).concat(ref.split("/"));
  const out = [];
  for (const part of parts) {
    if (part === "" || part === ".") continue;
    if (part === "..") out.pop();
    else out.push(part);
  }
  return out.join("/");
}

/* Resolve an href the way a browser on this page would: against the
 * page's <base href> when present, else the page's own directory. */
function resolveHref(pageRel, html, href) {
  const pageDir = pageRel.includes("/") ? pageRel.slice(0, pageRel.lastIndexOf("/")) : "";
  const baseMatch = html.match(/<base\b[^>]*\bhref="([^"]*)"/i);
  const baseDir = baseMatch ? normalizeJoin(pageDir, baseMatch[1].replace(/\/$/, "")) : pageDir;
  const clean = href.split("#")[0].split("?")[0];
  if (!clean) return pageRel;
  if (clean.startsWith("/")) return clean.slice(1);
  return normalizeJoin(baseDir, clean);
}

function navBlock(html) {
  const match = html.match(/<div class="living-nav travel-bar" data-living-nav data-travel-bar>([\s\S]*?)<\/div>/);
  return match ? match[1] : null;
}

function navAnchors(block) {
  const anchors = [];
  const re = /<a\b([^>]*)>([\s\S]*?)<\/a>/g;
  let m;
  while ((m = re.exec(block)) !== null) {
    const attrs = m[1];
    const href = (attrs.match(/\bhref="([^"]*)"/) || [])[1];
    anchors.push({
      href,
      text: m[2]
        .replace(/<span[^>]*aria-hidden="true"[^>]*>[\s\S]*?<\/span>/g, "")
        .replace(/<[^>]+>/g, "")
        .trim(),
      current: /\baria-current="page"/.test(attrs),
      isCurrentClass: /\bclass="[^"]*\bis-current\b/.test(attrs),
      target: (attrs.match(/\btarget="([^"]*)"/) || [])[1] || null,
      rel: (attrs.match(/\brel="([^"]*)"/) || [])[1] || "",
      supportClass: /\bclass="[^"]*\bliving-nav-support\b/.test(attrs),
      accountClass: /\bclass="[^"]*\bliving-nav-account\b/.test(attrs)
    });
  }
  return anchors;
}

function areaOf(rel) {
  if (rel === "index.html") return "home";
  if (rel === "companions.html") return "companions";
  if (rel === "moons.html") return "moons";
  if (rel === "downloads.html") return "library";
  if (rel === "shop.html") return "shop";
  if (rel === "tour.html") return "tour";
  if (rel === "witness.html") return "witness";
  return null;
}

test("the census is the whole site, not a sample", () => {
  assert.ok(contentPages.length >= 160, `expected >=160 content pages, got ${contentPages.length}`);
  for (const rel of EXCLUDED) assert.ok(allPages.includes(rel), `${rel} should exist and be excluded`);
});

test("every content page carries exactly one unified living nav", () => {
  for (const rel of contentPages) {
    const html = read(`docs/${rel}`);
    assert.equal((html.match(/data-living-nav(?=[\s>])/g) || []).length, 1, `${rel}: nav count (bar marker only; toggle/list markers share the prefix)`);
    assert.equal((html.match(/data-travel-bar/g) || []).length, 1, `${rel}: travel bar count`);
    const block = navBlock(html);
    assert.ok(block, `${rel}: nav block present`);
    const anchors = navAnchors(block);
    assert.equal(anchors.length, AREAS.length + 3, `${rel}: brand + account + ${AREAS.length} area links + Support`);
    assert.equal(anchors[0].text, "Codex of Reality", `${rel}: brand label`);
    assert.equal(resolveHref(rel, html, anchors[0].href), "index.html", `${rel}: brand goes home`);
    assert.equal(anchors[1].text, "Your Account", `${rel}: account link label`);
    assert.ok(anchors[1].accountClass, `${rel}: account link carries its class`);
    assert.equal(resolveHref(rel, html, anchors[1].href), "account.html", `${rel}: account link resolves to account.html`);
    AREAS.forEach((area, i) => {
      const anchor = anchors[i + 2];
      assert.equal(anchor.text, area.label, `${rel}: link ${i + 1} label`);
      assert.equal(
        resolveHref(rel, html, anchor.href),
        area.target,
        `${rel}: ${area.label} link target`
      );
    });
    const support = anchors[AREAS.length + 2];
    assert.equal(support.text, SUPPORT.label, `${rel}: Support door is last`);
    assert.equal(support.href, SUPPORT.href, `${rel}: Support door target`);
    assert.equal(support.target, "_blank", `${rel}: Support door opens externally`);
    assert.match(support.rel, /\bnoopener\b/, `${rel}: Support door rel`);
    assert.ok(support.supportClass, `${rel}: Support door carries its gold-tint class`);
    assert.equal(support.current, false, `${rel}: Support door is never the current area`);
    assert.equal(
      anchors.filter((a) => a.text === SUPPORT.label).length,
      1,
      `${rel}: exactly one Support door`
    );
  }
});

test("the Support door and the travel rooms are emitted by all three nav emission paths", () => {
  /* The census above proves the pages; this proves a regeneration
   * cannot wipe the bar: every source that emits the nav carries it. */
  for (const source of [
    "scripts/apply-living-nav.mjs",
    "scripts/build-scroll-library.mjs",
    "scripts/r2_02_pages.py"
  ]) {
    const src = read(source);
    assert.ok(src.includes(SUPPORT.href), `${source} emits the Support door`);
    assert.ok(src.includes("data-travel-bar"), `${source} emits the travel bar`);
    assert.ok(src.includes("living-nav-account"), `${source} emits the account link`);
    assert.ok(src.includes("Your Account"), `${source} emits the account label`);
    assert.ok(src.includes("account.html"), `${source} links the account page`);
    assert.ok(src.includes("living-nav-toggle"), `${source} emits the toggle`);
    assert.ok(src.includes("data-living-nav-links"), `${source} emits the collapsible list marker`);
    assert.ok(src.includes("living-nav.js"), `${source} emits the living-nav script`);
    assert.ok(!src.includes("\"Witness World\""), `${source} does not emit the retired Witness World room`);
    assert.ok(!src.includes(">Witness World</a>"), `${source} does not link the retired Witness World room`);
    assert.ok(!src.includes("target: \"witness-world.html\""), `${source} carries no Witness World nav target`);
    assert.ok(src.includes("13 Moons"), `${source} emits the 13 Moons room`);
    assert.ok(read(source).includes("moons.html"), `${source} links the 13 Moons room`);
  }
  const css = read("docs/assets/css/living-ui.css");
  assert.match(css, /\.living-nav-links a\.living-nav-support\s*\{[^}]*color:\s*var\(--lnav-gold\)/,
    "Support door carries the gold tint at the same tap target");
});

test("Home is one tap away from every content page (the Scroll trap is closed)", () => {
  for (const rel of contentPages) {
    const html = read(`docs/${rel}`);
    const anchors = navAnchors(navBlock(html));
    const home = anchors.find((a) => a.text === "Home");
    assert.ok(home, `${rel}: Home link present`);
    assert.equal(resolveHref(rel, html, home.href), "index.html", `${rel}: Home resolves to the homepage`);
  }
});

test("every nav target exists on disk", () => {
  for (const area of AREAS) {
    assert.ok(fs.existsSync(path.join(docsDir, area.target)), `missing nav target ${area.target}`);
  }
});

test("the current area is marked exactly where the page belongs", () => {
  for (const rel of contentPages) {
    const html = read(`docs/${rel}`);
    const anchors = navAnchors(navBlock(html));
    const marked = anchors.filter((a) => a.current);
    const support = anchors.find((a) => a.text === SUPPORT.label);
    assert.ok(support && !support.current && !support.isCurrentClass,
      `${rel}: the Support door is never marked current`);
    const expected = areaOf(rel);
    if (!expected) {
      assert.equal(marked.length, 0, `${rel}: no area should be marked`);
    } else {
      assert.equal(marked.length, 1, `${rel}: exactly one current link`);
      const area = AREAS.find((a) => a.id === expected);
      assert.equal(marked[0].text, area.label, `${rel}: current link is ${area.label}`);
      assert.ok(marked[0].isCurrentClass, `${rel}: current link carries .is-current`);
    }
  }
});

test("the toggle, the collapsible list and the always-visible account link stand on every content page", () => {
  for (const rel of contentPages) {
    const html = read(`docs/${rel}`);
    const block = navBlock(html);
    assert.ok(block, `${rel}: nav block present`);
    assert.match(block, /<button[^>]*class="living-nav-toggle"[^>]*data-living-nav-toggle[^>]*aria-expanded="false"[^>]*aria-label="Open the menu"/, `${rel}: toggle button with aria-expanded=false`);
    assert.ok(block.includes("living-nav-toggle-mark"), `${rel}: toggle carries the House-Mark svg`);
    assert.match(block, /<ul class="living-nav-links" data-living-nav-links>/, `${rel}: list carries data-living-nav-links`);
    assert.ok(!block.includes("Witness World"), `${rel}: Witness World is off the top menu`);
    const ulStart = block.indexOf("<ul");
    const accountAt = block.indexOf("living-nav-account");
    assert.ok(accountAt !== -1 && accountAt < ulStart, `${rel}: account link stands outside the collapsible list`);
    const anchors = navAnchors(block);
    const account = anchors.find((a) => a.accountClass);
    assert.ok(account, `${rel}: account anchor present`);
    assert.equal(resolveHref(rel, html, account.href), "account.html", `${rel}: account resolves to account.html`);
    assert.equal((html.match(/living-nav\.js/g) || []).length, 1, `${rel}: living-nav.js exactly once`);
  }
  const js = read("docs/assets/js/living-nav.js");
  assert.match(js, /is-collapsible/, "living-nav.js arms the collapsible state");
  assert.match(js, /is-open/, "living-nav.js toggles the open state");
  assert.match(js, /aria-expanded/, "living-nav.js updates aria-expanded");
  const css = read("docs/assets/css/living-ui.css");
  assert.match(css, /\.living-nav\.is-collapsible \.living-nav-links\s*\{[^}]*display:\s*none/, "collapsed list hides only when JS-armed");
  assert.match(css, /\.living-nav\.is-collapsible\.is-open \.living-nav-links\s*\{[^}]*display:\s*flex/, "open list shows as flex");
  assert.match(css, /\.living-nav-account\s*\{/, "account link is styled");
  assert.match(css, /\.living-nav-toggle\s*\{/, "toggle is styled");
});

test("every content page loads the living layer stylesheet exactly once", () => {
  for (const rel of contentPages) {
    const html = read(`docs/${rel}`);
    assert.equal((html.match(/living-ui\.css/g) || []).length, 1, `${rel}: living-ui.css count`);
  }
});

test("excluded pages stay untouched by the nav", () => {
  for (const rel of EXCLUDED) {
    const html = read(`docs/${rel}`);
    assert.ok(!html.includes("data-living-nav"), `${rel} must not carry the nav`);
  }
  const sphere = read("docs/living-time-sphere.html");
  assert.ok(!sphere.includes("living-nav"), "the R1.7 sphere page carries no nav markup at all");
});

test("nav styles are standalone (subdirectory pages load the sheet for the nav alone)", () => {
  const css = read("docs/assets/css/living-ui.css");
  assert.match(css, /\.living-nav\s*\{[^}]*position:\s*sticky/, "nav bar is persistent (sticky)");
  assert.ok(!/body\.living-ui\s+\.living-nav/.test(css), "nav rules must not be gated on body.living-ui");
  assert.match(css, /\.living-nav-links a\.is-current/, "current-area styling present");
});

test("the lui-nav from PR #92 is extinct: exactly one nav system survives", () => {
  for (const rel of allPages) {
    const html = read(`docs/${rel}`);
    assert.ok(!html.includes("lui-nav"), `${rel}: lui-nav must not appear anywhere`);
  }
  const css = read("docs/assets/css/living-ui.css");
  assert.ok(!css.includes("lui-nav"), "living-ui.css carries no lui-nav rules");
  const js = read("docs/assets/js/living-ui.js");
  assert.ok(!js.includes("lui-nav"), "living-ui.js carries no lui-nav references");
});

test("the living layer PR #92 landed stays wired on every content page", () => {
  for (const rel of contentPages) {
    const html = read(`docs/${rel}`);
    assert.equal((html.match(/assets\/js\/living-ui\.js/g) || []).length, 1,
      `${rel}: living-ui.js exactly once`);
    const body = html.match(/<body\b[^>]*>/);
    assert.ok(body && /class="[^"]*\bliving-ui\b/.test(body[0]),
      `${rel}: body carries living-ui`);
    assert.ok(!html.includes("lui-reveal-pending"),
      `${rel}: hidden reveal state never in markup`);
  }
});

/* ------------------------- the witness line ------------------------- */

function renderedText(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(parseInt(d, 10)))
    .replace(/&rsquo;|&lsquo;/g, "'")
    .replace(/&ldquo;|&rdquo;/g, '"')
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
}

function witnessLines() {
  /* The hero — and its witness block — stands on Start Here
   * since the front-page redesign (M1, Dec 8, 2026). */
  const html = read("docs/start.html");
  const block = html.match(/<div class="living-witness" data-living-witness>([\s\S]*?)<\/div>\s*<\/div>/);
  assert.ok(block, "homepage carries the witness block");
  const lines = [];
  const re = /<p class="living-witness-line([^"]*)" data-source="([^"]+)">([\s\S]*?)<\/p>/g;
  let m;
  while ((m = re.exec(block[1])) !== null) {
    lines.push({ classes: m[1], source: m[2], text: m[3].replace(/<[^>]+>/g, "").trim() });
  }
  return lines;
}

test("the homepage witness block stands statically: first line active, nothing hidden", () => {
  const lines = witnessLines();
  assert.ok(lines.length >= 5, `expected at least 5 witness lines, got ${lines.length}`);
  assert.match(lines[0].classes, /\bis-active\b/, "the first line is active in the static markup");
  assert.equal(lines.filter((l) => /\bis-active\b/.test(l.classes)).length, 1, "exactly one active line");
  const html = read("docs/start.html");
  const lineTags = html.match(/<p class="living-witness-line[^>]*>/g) || [];
  assert.equal(lineTags.length, lines.length, "line tags found");
  for (const tag of lineTags) {
    assert.ok(!/\bhidden\b/.test(tag), "no line is hidden in the markup (no-JS visitors lose nothing)");
    assert.ok(!/style=/.test(tag), "no inline hiding styles in the markup");
  }
});

test("every witness line is verbatim from the site page it names", () => {
  for (const line of witnessLines()) {
    assert.ok(fs.existsSync(path.join(root, line.source)), `${line.source} exists`);
    const sourceText = renderedText(read(line.source));
    assert.ok(
      sourceText.includes(line.text),
      `line not found verbatim in ${line.source}: "${line.text}"`
    );
  }
});

test("the rotation script is calm, pausable, and reduced-motion safe", () => {
  const html = read("docs/start.html");
  assert.equal((html.match(/living-witness\.js/g) || []).length, 1, "witness script wired once, on Start Here");
  for (const rel of contentPages) {
    if (rel === "start.html") continue;
    assert.ok(!read(`docs/${rel}`).includes("living-witness.js"), `${rel} must not load the witness script`);
  }
  const js = read("docs/assets/js/living-witness.js");
  const interval = js.match(/ROTATE_MS\s*=\s*(\d+)/);
  assert.ok(interval, "rotation interval is a named constant");
  assert.ok(Number(interval[1]) >= 8000, `rotation is calm (>= 8000 ms), got ${interval[1]}`);
  assert.match(js, /prefers-reduced-motion/, "reduced-motion visitors keep the static first line");
  assert.match(js, /mouseenter/, "rotation pauses on hover");
  assert.match(js, /focusin/, "rotation pauses on focus");
  assert.match(js, /visibilitychange/, "rotation pauses in a hidden tab");
  assert.ok(!/le-reveal|lui-reveal/.test(js), "rotation never touches the guided-path reveals");
});

test("the witness stage cannot shift layout (all lines share one grid cell)", () => {
  const css = read("docs/assets/css/living-entry.css");
  assert.match(css, /\.living-witness-stage\s*\{[^}]*display:\s*grid/, "stage is a grid");
  assert.match(css, /\.living-witness-line\s*\{[^}]*grid-area:\s*1\s*\/\s*1/, "lines stack in one cell — height is fixed by the longest line");
  const reduced = css.slice(css.indexOf("@media (prefers-reduced-motion: reduce)"));
  assert.match(reduced, /\.living-witness-line\s*\{\s*transition:\s*none/, "crossfade is off under reduced motion");
});
