import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { buildReaderSegments } from "./lib/reader-segments.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const editionRoot = path.join(root, "archive", "Full_Scroll_Unsealed", "1.0.0");
const outputRoot = path.join(root, "docs", "scroll");
const map = JSON.parse(fs.readFileSync(path.join(editionRoot, "paragraph-map.json"), "utf8"));
const audit = JSON.parse(fs.readFileSync(path.join(editionRoot, "content-audit.json"), "utf8"));
const edition = JSON.parse(fs.readFileSync(path.join(editionRoot, "edition.json"), "utf8"));
const sourcePath = path.join(editionRoot, "Full_Scroll_Unsealed");
const sourceBytes = fs.readFileSync(sourcePath);
const sourceText = sourceBytes.toString("utf8");
const sourceLines = sourceText.split(/\r\n|\n|\r/);
if (/(?:\r\n|\n|\r)$/.test(sourceText)) sourceLines.pop();
const shelves = [
  { id: "foundations", title: "Foundations", note: "Opening declarations, purpose, and the manuscript’s first movements.", icon: "01" },
  { id: "scripture", title: "Scripture", note: "Genesis and other scripture-rooted passages in the original sequence.", icon: "02" },
  { id: "history", title: "History", note: "Historical subjects and chronology as presented in the manuscript.", icon: "03" },
  { id: "evidence", title: "Evidence", note: "Evidence archives and testimony; claims remain the author’s unless separately verified.", icon: "04" },
  { id: "technology", title: "Technology", note: "Digital systems, artificial intelligence, and technology-related passages.", icon: "05" },
  { id: "prophecy", title: "Prophecy", note: "Prophetic readings, symbolism, and future-facing interpretation.", icon: "06" },
  { id: "witness", title: "Witness", note: "Personal testimony, declarations, prayer, and remnant identity.", icon: "07" },
  { id: "reference", title: "Reference", note: "Appendices, indices, glossary passages, and remaining source sections.", icon: "08" }
];

// Shelf-end plate motifs, one per shelf kind (Dec 6, 2026 placement of the
// Library's drawn shelf plates). Builder-only: this map is deliberately NOT
// part of the shelf objects above, which are serialized into
// docs/scroll/data/library.json — a file the search-phase guard holds
// unchanged. The plates themselves live in docs/assets/img/library/.
const shelfPlates = {
  foundations: "a cut stone block",
  scripture: "an open book",
  history: "an hourglass",
  evidence: "a balance scale",
  technology: "a gear around a small flame",
  prophecy: "an open eye over a horizon line",
  witness: "a ringed sphere with an open eye",
  reference: "a compass rose"
};
function hash(bytes) {
  return crypto.createHash("sha256").update(bytes).digest("hex");
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"
  })[character]);
}

/* BreadcrumbList structured data (metadata pass, Dec 1, 2026):
 * every Library page names its place — Home, the Library, itself. */
function breadcrumbLd(crumbs) {
  const itemListElement = crumbs.map(([name, url], i) => ({
    "@type": "ListItem",
    position: i + 1,
    item: { "@type": "WebPage", "@id": url, name }
  }));
  const json = JSON.stringify({ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement }, null, 2);
  return `  <script type="application/ld+json">\n${json.split("\n").map(line => "  " + line).join("\n")}\n  </script>\n`;
}

function classify(section) {
  const title = section.title.toLocaleLowerCase("en");
  if (section.type === "genesis-chapter" || /\b(genesis|exodus|scripture|psalm|bible|hebrew|covenant)\b/.test(title)) return "scripture";
  if (/\b(history|histor|empire|fire|orphan|century|timeline|world.?s fair)\b/.test(title)) return "history";
  if (/\b(evidence|proof|testimony|archive|confirm|claim|witness report)\b/.test(title)) return "evidence";
  if (/\b(technology|digital|artificial intelligence|ai doctrine|machine|network|surveillance|code|system|frequency|science|quantum)\b/.test(title)) return "technology";
  if (/\b(prophe|revelation|end.?time|babylon|enoch|beast|war|cosmic|hidden|watchman)\b/.test(title)) return "prophecy";
  if (/\b(witness|prayer|remnant|blessing|testimony|declaration|identity|activation)\b/.test(title)) return "witness";
  if (section.line < 595) return "foundations";
  if (section.type === "appendix" || /\b(index|glossary|reference|contents|appendix)\b/.test(title)) return "reference";
  return "reference";
}

const segmented = buildReaderSegments({
  lines: sourceLines,
  sections: map.sections,
  paragraphs: map.paragraphs,
  sourceCommit: edition.sourceCommit
});
const sections = segmented.sections.map(section => ({
  ...section,
  shelf: classify(section),
  originalUrl: section.sourceUrl
}));
const segments = segmented.segments;
const sectionById = new Map(sections.map(section => [section.id, section]));
const shelfSections = Object.fromEntries(shelves.map(shelf => [shelf.id, sections.filter(section => section.shelf === shelf.id)]));
function sectionReaderHref(section) {
  return `reader.html?section=${encodeURIComponent(section.id)}#reading`;
}
const groupedDuplicateSections = new Map();
for (const group of audit.duplicateHeadings) {
  const ids = group.sectionIds.filter(id => sectionById.has(id));
  if (ids.length > 1) groupedDuplicateSections.set(`${group.type}:${group.title}`, ids);
}
const duplicateBySection = new Map();
for (const [key, ids] of groupedDuplicateSections) {
  for (const id of ids) duplicateBySection.set(id, { key, sectionIds: ids });
}
const data = {
  schemaVersion: 2,
  edition: {
    title: edition.title,
    version: edition.editionVersion,
    sourceCommit: edition.sourceCommit,
    sourceSha256: edition.sha256,
    byteLength: edition.byteLength,
    sourceLines: edition.lineCount,
    sourceUrl: audit.sourceUrl,
    archiveUrl: "archive/Full_Scroll_Unsealed.txt",
    archiveMetadataUrl: "archive/edition.json"
  },
  shelves,
  sections,
  paragraphs: map.paragraphs.map(paragraph => ({
    id: paragraph.id,
    lineStart: paragraph.lineStart,
    lineEnd: paragraph.lineEnd,
    lineCount: paragraph.lineCount,
    sectionId: paragraph.sectionId ?? "section-opening-matter",
    kind: paragraph.kind,
    text: paragraph.text,
    sourceUrl: paragraph.sourceUrl
  })),
  duplicateGroups: [...groupedDuplicateSections.entries()].map(([key, sectionIds]) => ({
    key,
    sectionIds,
    title: sectionById.get(sectionIds[0]).title
  })),
  coverage: {
    paragraphCount: map.paragraphCount,
    sectionCount: sections.length,
    contentBearingSections: segmented.coverage.contentBearingSections,
    sectionsWithoutDirectBody: segmented.coverage.sectionsWithoutDirectBody,
    trueEmptyStructuralHeadings: segmented.coverage.trueEmptyStructuralHeadings,
    chapterContextSections: segmented.coverage.chapterContextSections,
    segmentCount: segmented.coverage.segmentCount,
    sourceLineCount: segmented.coverage.sourceLineCount,
    sourceNonblankLineCount: segmented.coverage.sourceNonblankLineCount,
    maximumRenderedSegmentLength: segmented.coverage.maximumRenderedSegmentLength,
    maximumSegmentLineCount: segmented.coverage.maximumSegmentLineCount,
    genesisChapters: segmented.genesisChapters,
    duplicateSectionCount: [...duplicateBySection.keys()].length,
    allSourceParagraphsIncluded: map.paragraphs.length === audit.summary.paragraphs
  }
};
const segmentData = {
  schemaVersion: 1,
  editionVersion: edition.editionVersion,
  sourceCommit: edition.sourceCommit,
  sourceSha256: edition.sha256,
  sourceUrl: audit.sourceUrl,
  sections: sections.map(section => ({
    sectionId: section.id,
    lineStart: section.lineStart,
    lineEnd: section.lineEnd,
    readerTargetId: section.readerTargetId,
    contentBearing: section.contentBearing,
    genesisChapter: section.genesisChapter,
    segmentIds: section.segmentIds
  })),
  segments,
  coverage: segmented.coverage
};

const dataBytes = Buffer.from(`${JSON.stringify(data)}\n`, "utf8");
const segmentBytes = Buffer.from(`${JSON.stringify(segmentData)}\n`, "utf8");
if (hash(sourceBytes) !== edition.sha256) {
  throw new Error("The frozen source does not match the edition SHA-256.");
}
if (data.paragraphs.length !== map.paragraphs.length || !data.coverage.allSourceParagraphsIncluded) {
  throw new Error("Reader data does not include every original paragraph.");
}
if (data.coverage.genesisChapters.length !== 50 || data.coverage.genesisChapters.some(chapter => !chapter.sectionIds.length)) {
  throw new Error("Reader data does not include every Genesis chapter.");
}
if (data.coverage.genesisChapters.some(chapter => !chapter.segmentCount)) {
  throw new Error("A Genesis chapter has no line-based reading segments.");
}

fs.mkdirSync(path.join(outputRoot, "data"), { recursive: true });
fs.mkdirSync(path.join(outputRoot, "archive"), { recursive: true });
fs.writeFileSync(path.join(outputRoot, "data", "library.json"), dataBytes);
fs.writeFileSync(path.join(outputRoot, "data", "reader-segments.json"), segmentBytes);
fs.copyFileSync(sourcePath, path.join(outputRoot, "archive", "Full_Scroll_Unsealed.txt"));
fs.copyFileSync(path.join(editionRoot, "edition.json"), path.join(outputRoot, "archive", "edition.json"));

const shelfCards = shelves.map(shelf => {
  const count = shelfSections[shelf.id].length;
  const first = shelfSections[shelf.id][0];
  return `<a class="shelf-card" href="${sectionReaderHref(first ?? sections[0])}"><span class="shelf-number">${shelf.icon}</span><span class="shelf-card-copy"><strong>${escapeHtml(shelf.title)}</strong><small>${escapeHtml(shelf.note)}</small></span><span class="shelf-count">${count} ${count === 1 ? "passage" : "passages"} <span aria-hidden="true">↗</span></span></a>`;
}).join("\n");
const genesisLinks = data.coverage.genesisChapters.map(chapter => {
  const section = sectionById.get(chapter.sectionIds[0]);
  return `<a class="chapter-link" href="${sectionReaderHref(section)}"><span>Genesis</span><strong>${String(chapter.chapter).padStart(2, "0")}</strong><span aria-hidden="true">↗</span></a>`;
}).join("\n");
/* Batch E4 (Nov 25, 2026): the shelf lists no longer ride inside
 * the index page — at 1,989 links they were most of its 303 KB,
 * shipped to every visitor for shelves most never open. Each
 * shelf's list is emitted as its own fragment under data/, and
 * the index carries the shelves alone; assets/shelf-loader.js
 * fetches a shelf's list the first time it opens. Without
 * JavaScript the shelf's own link still opens the fragment, so
 * nothing becomes unreachable — it is the plan's redirect-stub
 * honesty applied to weight: one job per file. */
const shelfIndex = shelves.map(shelf => {
  const links = shelfSections[shelf.id].map(section => {
    const duplicate = duplicateBySection.get(section.id);
    const duplicateLinks = duplicate && duplicate.sectionIds.length > 1
      ? `<span class="occurrence-links">All ${duplicate.sectionIds.length} occurrences: ${duplicate.sectionIds.map((id, index) => {
        const occurrence = sectionById.get(id);
        return `<a href="${sectionReaderHref(occurrence)}" aria-label="Occurrence ${index + 1}, original line ${occurrence.line}">#${index + 1}</a>`;
      }).join(" ")}</span>`
      : "";
    const structuralNote = section.contentBearing ? "" : `<small>Structural heading · opens in its reading context</small>`;
    return `<li><a href="${sectionReaderHref(section)}"><span>${escapeHtml(section.title)}</span><small>Original line ${section.line}</small>${structuralNote}</a>${duplicateLinks}</li>`;
  }).join("\n");
  const fragment = `<!doctype html>\n<html lang="en" data-data-fragment>\n<head>\n<meta charset="utf-8">\n<meta name="theme-color" content="#05070d">\n<base href="../">\n<title>${escapeHtml(shelf.title)} · shelf list | Scroll of Fire Library</title>\n<meta name="description" content="The ${escapeHtml(shelf.title)} shelf list of the Scroll of Fire Library, fetched by the Library on open.">\n<link rel="icon" type="image/png" href="/assets/img/shared/branding/favicon.png">\n<link rel="apple-touch-icon" href="/assets/img/shared/branding/favicon.png">\n<link rel="canonical" href="https://codexofreality.org/scroll/data/shelf-${shelf.id}.html">\n<meta property="og:type" content="website">\n<meta property="og:site_name" content="Codex of Reality">\n<meta property="og:title" content="${escapeHtml(shelf.title)} · shelf list">\n<meta property="og:description" content="The ${escapeHtml(shelf.title)} shelf list of the Scroll of Fire Library, fetched by the Library on open.">\n<meta property="og:url" content="https://codexofreality.org/scroll/data/shelf-${shelf.id}.html">\n<meta property="og:image" content="https://codexofreality.org/assets/img/shared/social/og-library-1200x630.jpg">\n<meta property="og:image:width" content="1200">\n<meta property="og:image:height" content="630">\n<meta property="og:image:alt" content="The Library · Codex of Reality">\n<meta name="twitter:card" content="summary_large_image">\n<meta name="twitter:title" content="${escapeHtml(shelf.title)} · shelf list">\n<meta name="twitter:description" content="The ${escapeHtml(shelf.title)} shelf list of the Scroll of Fire Library, fetched by the Library on open.">\n<meta name="twitter:image" content="https://codexofreality.org/assets/img/shared/social/og-library-1200x630.jpg">\n</head>\n<body>\n<img class="shelf-plate" src="../assets/img/library/shelf-${shelf.id}.webp" alt="The ${escapeHtml(shelf.title)} shelf's end plate: ${shelfPlates[shelf.id]}, in gold on black." width="504" height="497" loading="lazy" decoding="async" style="width:120px;height:auto;display:block;margin:0 0 1rem;border-radius:8px;">\n<ol class="shelf-list" data-shelf-list="${shelf.id}">\n${links}\n</ol>\n</body>\n</html>\n`;
  fs.writeFileSync(path.join(outputRoot, "data", `shelf-${shelf.id}.html`), fragment);
  return `<details class="index-shelf" id="shelf-${shelf.id}" data-shelf-src="data/shelf-${shelf.id}.html"><summary><span class="shelf-number">${shelf.icon}</span><span><strong>${escapeHtml(shelf.title)}</strong><small>${shelfSections[shelf.id].length} original sections</small></span></summary><img class="shelf-plate" src="../assets/img/library/shelf-${shelf.id}.webp" alt="The ${escapeHtml(shelf.title)} shelf's end plate: ${shelfPlates[shelf.id]}, in gold on black." width="504" height="497" loading="lazy" decoding="async" style="width:132px;height:auto;display:block;margin:.8rem 0;border-radius:8px;"><p class="shelf-fallback"><a href="data/shelf-${shelf.id}.html">Open the full ${escapeHtml(shelf.title)} shelf list</a> (${shelfSections[shelf.id].length} sections).</p><ol data-shelf-mount></ol></details>`;
}).join("\n");

// The one travel bar — the same markup scripts/apply-living-nav.mjs
// inserts into the hand-maintained pages and scripts/r2_02_pages.py emits for
// the Scripture reader. It is emitted here because these library pages are
// generated (the reader test suite rebuilds them), so hand edits would be
// wiped. Home is one tap away from every library page. The library pages
// are deep shelves, not one of the main rooms, so no room is marked
// current here (the `area` argument is kept for call-site compatibility).
function livingNav(area) {
  const link = (href, label, key) =>
    `<a${key === area ? ' class="is-current" aria-current="page"' : ""} href="${href}">${label}</a>`;
  return `<div class="living-nav travel-bar" data-living-nav data-travel-bar><nav class="living-nav-inner" aria-label="Travel bar — main rooms"><a class="living-nav-brand" href="../index.html"><span class="living-nav-mark" aria-hidden="true">☲</span> Codex of Reality</a><a class="living-nav-account" href="../account.html">Your Account</a><button type="button" class="living-nav-toggle" data-living-nav-toggle aria-expanded="false" aria-label="Open the menu"><svg class="living-nav-toggle-mark" viewBox="0 0 32 32" width="28" height="28" aria-hidden="true" focusable="false" fill="none" stroke="#f3c97a" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="16" cy="16" r="13"/><circle cx="16" cy="16" r="3.4"/><path d="M16 3v6.5M16 22.5V29M3 16h6.5M22.5 16H29"/><path d="M16 19.2c-1.9-2.1-1.9-4.4 0-6.5 1.9 2.1 1.9 4.4 0 6.5Z"/></svg></button><ul class="living-nav-links" data-living-nav-links><li>${link("../index.html", "Home", "home")}</li><li>${link("../living-time-sphere.html", "Sphere", "sphere")}</li><li>${link("../companions.html", "Companions", "companions")}</li><li>${link("../moons.html", "13 Moons", "moons")}</li><li>${link("../downloads.html", "Library", "library")}</li><li>${link("../shop.html", "Shop", "shop")}</li><li>${link("../tour.html", "Tour", "tour")}</li><li>${link("../witness.html", "Witness", "witness")}</li><li><a class="living-nav-support" href="https://cash.app/$CodexOfReality" target="_blank" rel="noopener">Support the Codex</a></li></ul></nav></div>`;
}

const homepage = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="Read the preserved Scroll of Fire manuscript in an organized, source-linked library.">
  <meta name="theme-color" content="#05070d">
  <title>Scroll of Fire · Unsealed Library</title>
  <link rel="canonical" href="https://codexofreality.org/scroll/index.html">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="Codex of Reality">
  <meta property="og:title" content="Scroll of Fire · Unsealed Library">
  <meta property="og:description" content="Read the preserved Scroll of Fire manuscript in an organized, source-linked library.">
  <meta property="og:url" content="https://codexofreality.org/scroll/index.html">
<meta property="og:image" content="https://codexofreality.org/assets/img/shared/social/og-library-1200x630.jpg">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="Scroll of Fire · Unsealed Library">
  <meta name="twitter:description" content="Read the preserved Scroll of Fire manuscript in an organized, source-linked library.">
  <meta name="twitter:image" content="https://codexofreality.org/assets/img/shared/social/og-library-1200x630.jpg">
  <link rel="icon" type="image/png" href="../assets/img/shared/branding/favicon.png">
  <link rel="apple-touch-icon" href="../assets/img/shared/branding/favicon.png">
  <link rel="manifest" href="../manifest.webmanifest">
  <link rel="stylesheet" href="assets/library.css">
  <link rel="stylesheet" href="../assets/css/codex.css">
  <link rel="stylesheet" href="../assets/css/living-ui.css?v=20261129-navfit">
  <script defer src="../assets/js/site.js"></script>
  <script defer src="assets/library.js"></script>
  <script defer src="assets/shelf-loader.js"></script>
  <link rel="stylesheet" href="../assets/css/spark-companion.css?v=20261126-5">
  <script defer src="../assets/js/spark-companion.js?v=20261126-8"></script>
  <script defer src="../assets/js/spark-relations.js?v=20261122-1"></script>
  <script defer src="../assets/js/spark-presence.js?v=20261126-8"></script>
  <!-- Guidance at the library's opening (Q-03): the canonical
       calendar, the Life Atlas record layer, and the shared
       guidance module — the same stack the 13 Moons page carries.
       Records stay on the visitor's device. -->
  <link rel="stylesheet" href="../assets/css/presence.css?v=20261118-lw1">
  <script defer src="../assets/js/calendar/pattern-calendar-version.js?v=20260722-4"></script>
  <script defer src="../assets/js/calendar/pattern-calendar-data.js?v=20260722-4"></script>
  <script defer src="../assets/js/calendar/pattern-calendar-format.js?v=20260722-4"></script>
  <script defer src="../assets/js/calendar/pattern-calendar-boundary.js?v=20260722-4"></script>
  <script defer src="../assets/js/calendar/pattern-calendar.js?v=20260722-4"></script>
  <script defer src="../assets/js/codex-cards.js?v=20261201-cards2"></script>
  <script defer src="../assets/js/codex-cards-layer.js?v=20261201-cards2"></script>
  <script defer src="../assets/js/life-atlas/life-atlas-schema.js?v=20260817-1"></script>
  <script defer src="../assets/js/life-atlas/life-atlas-repository.js?v=20260819-b750"></script>
  <script defer src="../assets/js/life-atlas/life-atlas-indexeddb.js?v=20260819-b750"></script>
  <script defer src="../assets/js/life-atlas/record-helpers.js?v=20261119-1"></script>
  <script defer src="../assets/js/day-notes.js?v=20261118-lw1"></script>
  <script defer src="../assets/js/presence-guidance.js?v=20261118-lw1"></script>
  <!-- Garden of Paths, first slice (Q-04): the trails panel. -->
  <link rel="stylesheet" href="../assets/css/paths.css?v=20261122-1">
  <script defer src="../assets/js/paths-from-here.js?v=20261122-1"></script>
  <link rel="stylesheet" href="../assets/css/site-mobile.css?v=20261124-1">
  <!-- Living Look (preview): the Moon's tint sheet and the Library
       room's own layer, worn over the one token sheet (codex.css). -->
  <link rel="stylesheet" href="../assets/css/living-moon-theme.css?v=20261119-1">
  <link rel="stylesheet" href="assets/living-look-library.css">
${breadcrumbLd([["Codex of Reality", "https://codexofreality.org/"], ["Scroll of Fire · Unsealed Library", "https://codexofreality.org/scroll/index.html"]])}</head>
<body class="library-home living-ui">
  <a class="skip-link" href="#main">Skip to library</a>
  ${livingNav("scroll")}
  <header class="masthead">
    <a class="wordmark" href="./" aria-label="Scroll of Fire Unsealed Library home"><span class="wordmark-mark" aria-hidden="true">✦</span><span><strong>SCROLL OF FIRE</strong><small>UNSEALED LIBRARY</small></span></a>
    <nav class="masthead-links" aria-label="Library navigation"><a href="#shelves">The shelves</a><a href="#genesis">Genesis 1–50</a><a href="search.html">Search</a><a href="lexicon.html">Hebrew lexicon</a><a href="atlas.html">Atlas</a><a href="editorial.html">Editorial edition</a><a href="../codex-atlas.html">Codex Atlas</a><a href="../index.html">Codex home</a><a href="#full-index">Full index</a></nav>
    <details class="mobile-menu"><summary>Browse</summary><nav aria-label="Library navigation"><a href="search.html">Search</a><a href="lexicon.html">Hebrew lexicon</a><a href="atlas.html">Reference atlas</a><a href="editorial.html">Editorial edition &amp; evidence</a><a href="../codex-atlas.html">Codex Atlas</a><a href="../index.html">Codex home</a><a href="#shelves">The shelves</a><a href="#genesis">Genesis 1–50</a><a href="#full-index">Full index</a><a href="archive/Full_Scroll_Unsealed.txt">Original edition</a></nav></details>
    <a class="archive-link" href="archive/Full_Scroll_Unsealed.txt">Original edition <span aria-hidden="true">↗</span></a>
  </header>
  <main id="main">
    <section class="library-hero">
      <div class="hero-copy">
        <p class="eyebrow"><span aria-hidden="true">✦</span> Preserved manuscript · Edition ${escapeHtml(edition.editionVersion)}</p>
        <p class="ll-day-line" role="note"><span data-ll-day-text>Today in the Library</span></p>
        <h1>A scroll kept<br><em>whole.</em></h1>
        <p class="hero-description">Enter the author’s complete manuscript through a quieter reading room. Every passage remains in its original words, with a path back to the source.</p>
        <figure class="world-art" style="max-width:500px;margin:1.5rem auto;">
          <img src="../assets/img/library/library-door.webp" alt="The Library's door: a high library with tall shelves rising into warm shadow, a lamp-lit reading table, and a red thread running along one shelf." width="1280" height="1920" loading="lazy" decoding="async" style="width:100%;height:auto;display:block;border-radius:12px;">
        </figure>
        <div class="ll-today">
          <span class="ll-spark" aria-hidden="true"><i></i><i></i><i></i></span>
          <div>
            <p class="ll-today-label">Today’s reading</p>
            <a class="primary-link" href="${sectionReaderHref(sections[0])}">Begin reading <span aria-hidden="true">→</span></a>
            <p class="ll-resume" data-ll-resume hidden>I kept your place — <a data-ll-resume-link href="reader.html">continue: <span data-ll-resume-title></span></a></p>
          </div>
        </div>
        <form class="hero-search" role="search" action="search.html" method="get"><label for="hero-q">Search the whole manuscript</label><div><input id="hero-q" type="search" name="q" autocomplete="off" placeholder="A word, phrase, Hebrew term, or Genesis 24"><button type="submit">Search</button></div></form>
        <p class="hero-caption">Written by Aaron Paul Laird · A spiritual and prophetic work</p>
      </div>
      <div class="hero-art" role="img" aria-label="A gold-ink illuminated scroll motif">
        <div class="orbit orbit-one"></div><div class="orbit orbit-two"></div>
        <div class="scroll-seal" aria-hidden="true"><span>א</span><i>✦</i></div>
        <span class="art-caption">WORDS KEPT<br>IN THE FIRE</span>
      </div>
    </section>
    <!-- The site's memory, speaking at the library's opening
         (Q-03): the same counted guidance lines as the 13 Moons
         Day Notes panel, from the visitor's own on-device record.
         The offers name their doors from this side of the library. -->
    <div class="presence-guidance presence-guidance--card" data-presence-guidance data-guidance-practice-href="../teach.html" data-guidance-note-href="../moons.html#day-notes" hidden style="max-width:880px;margin:1.5rem auto 0;"></div>
    <section class="preservation-note" aria-label="Preservation note">
      <span class="note-mark" aria-hidden="true">✧</span>
      <p><strong>A reading edition, not a replacement.</strong> The archival text is unchanged. Headings and shelves organize the source; repeated passages remain discoverable, and each reading passage links to its original manuscript line.</p>
      <a href="archive/edition.json">Edition record <span aria-hidden="true">↗</span></a>
    </section>
    <section id="scroll-library-explainer" style="max-width:880px;margin:2rem auto;">
      <div class="section-heading"><div><p class="eyebrow">Watch · The Explainer</p><h2>The Scroll of Fire, kept whole.</h2></div><p>A short spoken tour of the Unsealed Library: the complete manuscript in the author’s original words, its eight shelves, the research tools that trace every result back to the source line, and the evidence edition that keeps claims graded. Press play and let the page explain itself.</p></div>
      <video controls preload="none" width="1280" height="720"
        style="width:100%;height:auto;display:block"
        src="../assets/media/scroll-library-explainer.mp4" poster="../assets/media/scroll-library-explainer-poster.webp"
        aria-label="Video: the Scroll of Fire Unsealed Library, explained in plain words">
        Your browser does not support the video element. The same tour is
        written out across this page.
      </video>
    </section>
    <section class="shelves-section" id="shelves">
      <div class="section-heading"><div><p class="eyebrow">A library in eight movements</p><h2>Choose a shelf</h2></div><p>These are reading paths through the source, not a new order imposed on the manuscript.</p></div>
      <div class="shelf-grid">${shelfCards}</div>
    </section>
    <section class="genesis-section" id="genesis">
      <div class="section-heading"><div><p class="eyebrow">Scripture · 50 chapters represented</p><h2>Walk through Genesis</h2></div><a class="text-link" href="${sectionReaderHref(sectionById.get(data.coverage.genesisChapters[0].sectionIds[0]))}">Open the reader <span aria-hidden="true">→</span></a></div>
      <div class="chapter-grid">${genesisLinks}</div>
    </section>
    <section class="research-section" id="research">
      <div class="section-heading"><div><p class="eyebrow">Research tools · every result traces to the original</p><h2>Search, lexicon, and connections</h2></div><p>All tools run locally from this site. Each result links to its reading passage and to the exact original manuscript line.</p></div>
      <div class="research-grid">
        <a class="research-card" href="search.html"><b aria-hidden="true">⌕</b><strong>Full-text search</strong><span>Find any phrase across all ${segments.length.toLocaleString("en-US")} reading segments, filtered by shelf.</span></a>
        <a class="research-card" href="lexicon.html"><b aria-hidden="true">א</b><strong>Hebrew lexicon</strong><span>${audit.hebrewTerms.length} Hebrew forms, with and without vowel marks, linked to every occurrence.</span></a>
        <a class="research-card" href="atlas.html"><b aria-hidden="true">◈</b><strong>Reference atlas</strong><span>Scripture citations, repeated passages, people, places, and subjects, each labelled by relationship.</span></a>
        <a class="research-card" href="editorial.html"><b aria-hidden="true">§</b><strong>Editorial reading &amp; evidence</strong><span>A separately revised political reading with source-linked claims, original comparisons, and transparent limits.</span></a>
        <a class="research-card" href="../glossary.html"><b aria-hidden="true">✧</b><strong>Codex glossary</strong><span>The existing Codex glossary of symbols and terms.</span></a>
      </div>
      <p class="future-note">The editorial reading is a separate layer; the frozen manuscript and archival reader remain unchanged.</p>
    </section>
    <section class="full-index" id="full-index">
      <div class="section-heading"><div><p class="eyebrow">Nothing left behind</p><h2>Browse every source section</h2></div><p>${sections.length} indexed section entries · repeated headings link to every occurrence</p></div>
      ${shelfIndex}
    </section>
    <!-- Garden of Paths, first slice (Q-04): this page's own
         trails and who points here, counted at build time from
         the pages' own words (assets/data/link-graph.json). -->
    <section class="paths" data-paths-from-here data-paths-page="scroll/index.html" data-paths-src="../assets/data/link-graph.json" hidden aria-label="Paths from here"></section>
  </main>
  <footer class="library-footer"><a class="wordmark" href="./"><span class="wordmark-mark" aria-hidden="true">✦</span><span><strong>SCROLL OF FIRE</strong><small>UNSEALED LIBRARY</small></span></a><p>Original words · Clear provenance · Whole archive</p><a href="archive/Full_Scroll_Unsealed.txt">Read the preserved source ↗</a></footer>
  <script defer src="../assets/js/living-ui.js?v=20261117-1"></script>
  <script defer src="../assets/js/living-nav.js?v=20261211-1"></script>
  <!-- Living Look: runs last, after the canonical calendar and the
       reader's own library.js have had their say. -->
  <script defer src="assets/living-look-library.js"></script>
</body>
</html>
`;

const reader = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="Read a source-linked passage from the preserved Scroll of Fire manuscript.">
  <meta name="theme-color" content="#05070d">
  <title>Reading the Scroll · Unsealed Library</title>
  <link rel="canonical" href="https://codexofreality.org/scroll/reader.html">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="Codex of Reality">
  <meta property="og:title" content="Reading the Scroll · Unsealed Library">
  <meta property="og:description" content="Read a source-linked passage from the preserved Scroll of Fire manuscript.">
  <meta property="og:url" content="https://codexofreality.org/scroll/reader.html">
<meta property="og:image" content="https://codexofreality.org/assets/img/shared/social/og-library-1200x630.jpg">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="Reading the Scroll · Unsealed Library">
  <meta name="twitter:description" content="Read a source-linked passage from the preserved Scroll of Fire manuscript.">
  <meta name="twitter:image" content="https://codexofreality.org/assets/img/shared/social/og-library-1200x630.jpg">
  <link rel="icon" type="image/png" href="../assets/img/shared/branding/favicon.png">
  <link rel="apple-touch-icon" href="../assets/img/shared/branding/favicon.png">
  <link rel="manifest" href="../manifest.webmanifest">
  <link rel="stylesheet" href="assets/library.css">
  <link rel="stylesheet" href="../assets/css/living-ui.css?v=20261129-navfit">
  <script defer src="../assets/js/site.js"></script>
  <script defer src="assets/search-normalize.js"></script>
  <script defer src="assets/reader.js"></script>
  <link rel="stylesheet" href="../assets/css/spark-companion.css?v=20261126-5">
  <script defer src="../assets/js/spark-companion.js?v=20261126-8"></script>
  <script defer src="../assets/js/spark-relations.js?v=20261122-1"></script>
  <script defer src="../assets/js/spark-presence.js?v=20261126-8"></script>
  <link rel="stylesheet" href="../assets/css/site-mobile.css?v=20261124-1">
${breadcrumbLd([["Codex of Reality", "https://codexofreality.org/"], ["Unsealed Library", "https://codexofreality.org/scroll/index.html"], ["Reading the Scroll", "https://codexofreality.org/scroll/reader.html"]])}</head>
<body class="reader-page living-ui">
  <a class="skip-link" href="#reading">Skip to passage</a>
  ${livingNav("scroll")}
  <header class="reader-masthead">
    <a class="wordmark" href="./"><span class="wordmark-mark" aria-hidden="true">✦</span><span><strong>SCROLL OF FIRE</strong><small>UNSEALED LIBRARY</small></span></a>
    <div class="reader-actions" aria-label="Reading settings">
      <a class="search-link" href="search.html" aria-label="Search the manuscript">⌕ <span>Search</span></a><a class="search-link" href="editorial.html" aria-label="Editorial reading and evidence">§ <span>Evidence</span></a>
      <a class="search-link" href="../codex-atlas.html" aria-label="Explore the Codex Atlas">⌂ <span>Codex Atlas</span></a>
      <a class="search-link" href="../index.html" aria-label="Return to the Codex home">⌂ <span>Codex home</span></a>
      <button type="button" data-font="smaller" aria-label="Decrease reading text size">A−</button><button type="button" data-font="larger" aria-label="Increase reading text size">A+</button>
      <button type="button" data-theme-toggle aria-label="Switch reading theme">Light theme</button>
      <a class="archive-link" href="archive/Full_Scroll_Unsealed.txt">Original edition <span aria-hidden="true">↗</span></a>
    </div>
  </header>
  <div class="reader-crumbs"><a href="./">Library</a><span aria-hidden="true">/</span><a data-shelf-link href="./#shelves">Shelf</a><span aria-hidden="true">/</span><span data-current-title>Loading passage</span></div>
  <main class="reader-layout" data-read-aloud>
    <details class="toc-panel" data-toc>
      <summary><span>Contents</span><span class="toc-count" data-toc-count></span></summary>
      <nav data-toc-nav aria-label="Reading table of contents"><p>Preparing table of contents…</p></nav>
    </details>
    <article class="reading-column" id="reading" data-reading aria-live="polite">
      <p class="eyebrow">The preserved source</p><h1 class="reader-title">Loading passage…</h1>
      <p class="reader-lede">The reader is opening this passage from the archival manuscript.</p>
    <figure class="world-art" style="max-width:130px;margin:1rem auto;">
      <img src="../assets/img/library/shelf-end-plate.webp" alt="The Library's shelf-end plate: a circular seal with radiating shelf spokes, in gold on dark wood, the shared emblem of the Library's rooms." width="1920" height="1280" loading="lazy" decoding="async" style="width:100%;height:auto;display:block;border-radius:12px;">
    </figure>
      <div data-passage></div>
      <aside class="related-panel" data-related hidden aria-labelledby="related-title"></aside>
    </article>
    <h2>Where to Next</h2>
    <p><a href="index.html">Scroll Library →</a></p>
  </main>
  <div class="reader-bottom">
    <a data-previous href="./">← Previous passage</a>
    <a href="./">Return to the library</a>
    <a href="search.html">Search</a>
    <a href="editorial.html">Editorial reading &amp; evidence</a>
    <a data-next href="./">Next passage →</a>
  </div>
  <footer class="reader-footer"><p>Words are presented as preserved. Contextual grouping does not independently verify historical or scientific claims.</p><a href="archive/edition.json">Edition ${escapeHtml(edition.editionVersion)} provenance ↗</a></footer>
  <script defer src="../assets/js/read-aloud.js"></script>
  <script defer src="../assets/js/living-ui.js?v=20261117-1"></script>
  <script defer src="../assets/js/living-nav.js?v=20261211-1"></script>
</body>
</html>
`;


function toolPage({ file, title, description, bodyClass, current, intro, body, scripts }) {
  const metaTitle = title.replace(/ — /g, " · ").replace(/—/g, " · ");
  const metaDesc = description.replace(/ — /g, ", ").replace(/—/g, ", ");
  const tab = (href, label, id) => `<a href="${href}"${current === id ? ' aria-current="page"' : ""}>${label}</a>`;
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="${escapeHtml(metaDesc)}">
  <meta name="theme-color" content="#05070d">
  <title>${escapeHtml(metaTitle)} · Scroll of Fire Library</title>
  <link rel="canonical" href="https://codexofreality.org/scroll/${file}">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="Codex of Reality">
  <meta property="og:title" content="${escapeHtml(metaTitle)} · Scroll of Fire Library">
  <meta property="og:description" content="${escapeHtml(metaDesc)}">
  <meta property="og:url" content="https://codexofreality.org/scroll/${file}">
<meta property="og:image" content="https://codexofreality.org/assets/img/shared/social/og-library-1200x630.jpg">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escapeHtml(metaTitle)} · Scroll of Fire Library">
  <meta name="twitter:description" content="${escapeHtml(metaDesc)}">
  <meta name="twitter:image" content="https://codexofreality.org/assets/img/shared/social/og-library-1200x630.jpg">
  <link rel="icon" type="image/png" href="../assets/img/shared/branding/favicon.png">
  <link rel="apple-touch-icon" href="../assets/img/shared/branding/favicon.png">
  <link rel="manifest" href="../manifest.webmanifest">
  <link rel="stylesheet" href="assets/library.css">
  <link rel="stylesheet" href="../assets/css/living-ui.css?v=20261129-navfit">
  <script defer src="../assets/js/site.js"></script>
  <script defer src="assets/search-normalize.js"></script>
  <script defer src="assets/scroll-common.js"></script>
${scripts.map(script => `  <script defer src="assets/${script}"></script>`).join("\n")}
  <link rel="stylesheet" href="../assets/css/spark-companion.css?v=20261126-5">
  <script defer src="../assets/js/spark-companion.js?v=20261126-8"></script>
  <script defer src="../assets/js/spark-relations.js?v=20261122-1"></script>
  <script defer src="../assets/js/spark-presence.js?v=20261126-8"></script>
  <link rel="stylesheet" href="../assets/css/site-mobile.css?v=20261124-1">
${breadcrumbLd([["Codex of Reality", "https://codexofreality.org/"], ["Unsealed Library", "https://codexofreality.org/scroll/index.html"], [title, `https://codexofreality.org/scroll/${file}`]])}</head>
<body class="tool-body ${bodyClass} living-ui">
  <a class="skip-link" href="#main">Skip to content</a>
  ${livingNav(current === "lexicon" ? "lexicon" : "scroll")}
  <header class="reader-masthead">
    <a class="wordmark" href="./"><span class="wordmark-mark" aria-hidden="true">✦</span><span><strong>SCROLL OF FIRE</strong><small>UNSEALED LIBRARY</small></span></a>
    <div class="reader-actions" aria-label="Reading settings">
      <a class="search-link" href="../codex-atlas.html" aria-label="Explore the Codex Atlas">⌂ <span>Codex Atlas</span></a>
      <a class="search-link" href="../index.html" aria-label="Return to the Codex home">⌂ <span>Codex home</span></a>
      <button type="button" data-theme-toggle aria-label="Switch reading theme">Light theme</button>
      <a class="archive-link" href="archive/Full_Scroll_Unsealed.txt">Original edition <span aria-hidden="true">↗</span></a>
    </div>
  </header>
  <nav class="library-tabs" aria-label="Library sections">${tab("./", "Library", "library")}${tab("search.html", "Search", "search")}${tab("lexicon.html", "Hebrew lexicon", "lexicon")}${tab("atlas.html", "Reference atlas", "atlas")}${tab("editorial.html", "Editorial edition", "editorial")}${tab("../glossary.html", "Codex glossary", "glossary")}</nav>
  <main id="main" class="tool-main">
    <section class="tool-intro">${intro}</section>
${body}
  </main>
  <footer class="reader-footer"><p>Search and references are generated from the frozen manuscript, edition ${escapeHtml(edition.editionVersion)}. Matches show where words appear; they do not verify claims.</p><a href="archive/edition.json">Edition provenance ↗</a></footer>
  <script defer src="../assets/js/living-ui.js?v=20261117-1"></script>
  <script defer src="../assets/js/living-nav.js?v=20261211-1"></script>
</body>
</html>
`;
}

const shelfChips = shelves.map(shelf => `<button type="button" class="chip" data-shelf="${shelf.id}" aria-pressed="false">${escapeHtml(shelf.title)}</button>`).join("");
const searchPage = toolPage({
  file: "search.html",
  title: "Search the Scroll",
  description: "Search every reading segment of the preserved Scroll of Fire manuscript, including Hebrew, with results linked to the original lines.",
  bodyClass: "search-page",
  current: "search",
  scripts: ["search.js"],
  intro: `<p class="eyebrow">Full-text search · local to this site</p><h1>Search the preserved manuscript</h1>
    <p>Searches the actual text of all ${segments.length.toLocaleString("en-US")} reading segments, not only headings. Hebrew matches with or without vowel marks. Quote a phrase to require it exactly.</p>`,
  body: `    <section class="search-panel" aria-label="Search">
      <form class="search-form" role="search" data-search-form>
        <label for="search-input">Search the manuscript</label>
        <div class="search-row">
          <input id="search-input" type="search" name="q" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Try Nachash, בראשית, Genesis 24, orphan train" data-search-input>
          <button type="submit" class="primary-button">Search</button>
          <button type="button" class="ghost-button" data-lot>Open a passage by lot</button>
          <button type="button" class="ghost-button" data-search-clear hidden>Clear</button>
        </div>
      </form>
      <fieldset class="shelf-filters"><legend>Filter by shelf</legend><button type="button" class="chip" data-shelf="" aria-pressed="true">All shelves</button>${shelfChips}</fieldset>
      <p class="scope-note" data-scope hidden></p>
      <p class="search-status" role="status" aria-live="polite" data-status>Enter a word or phrase to search. Press / to focus the search box.</p>
    </section>
    <section class="quick-results" data-quick aria-label="Related matches" hidden></section>
    <ol class="search-results" data-results></ol>
    <p class="more-row"><button type="button" class="ghost-button" data-more hidden>Show more results</button></p>
    <noscript><p class="notice">Search needs JavaScript. You can still <a href="./#full-index">browse every source section</a>.</p></noscript>
    <section class="search-help" aria-label="Search tips"><h2>Search tips</h2>
      <ul><li><strong>Phrases:</strong> put words in quotation marks to require them together.</li>
      <li><strong>Hebrew:</strong> vowel marks are optional; final letters and prefixes such as ו ה ב ל are matched.</li>
      <li><strong>English spellings:</strong> Hebrew lexicon matches also follow documented transliteration variants (for example Nachash, Nahash).</li>
      <li><strong>Genesis:</strong> type “Genesis 24” to open that chapter directly.</li></ul>
      <p>Try: <a href="search.html?q=Nachash">Nachash</a> · <a href="search.html?q=%D7%91%D7%A8%D7%90%D7%A9%D7%99%D7%AA">בראשית</a> · <a href="search.html?q=Genesis+24">Genesis 24</a> · <a href="search.html?q=orphan+train">orphan train</a> · <a href="search.html?q=Revelation+18%3A23">Revelation 18:23</a></p></section>
    <h2>Where to Next</h2>
    <p><a href="index.html">Scroll Library →</a></p>`
});

const lexiconPage = toolPage({
  file: "lexicon.html",
  title: "Hebrew lexicon",
  description: "Browse every Hebrew form in the Scroll of Fire manuscript, with spelling, the author's notes, and links to each original occurrence.",
  bodyClass: "lexicon-page",
  current: "lexicon",
  scripts: ["lexicon.js"],
  intro: `<p class="eyebrow">Hebrew reference · ${audit.hebrewTerms.length} forms indexed</p><h1>Hebrew lexicon of the manuscript</h1>
    <p>Every Hebrew form that appears in the original, searchable with or without vowel marks. Each entry separates the literal spelling, the author’s own transliteration, the author’s stated root or gloss, and where the form occurs. No definitions have been added beyond what the manuscript itself says.</p>
    <figure class="world-art" style="max-width:150px;margin:1rem auto;">
      <img src="../assets/img/library/shelf-end-plate.webp" alt="The Library's shelf-end plate: a circular seal with radiating shelf spokes, in gold on dark wood, the shared emblem of the Library's rooms." width="1920" height="1280" loading="lazy" decoding="async" style="width:100%;height:auto;display:block;border-radius:12px;">
    </figure>`,
  body: `    <section class="search-panel" aria-label="Lexicon search">
      <form class="search-form" role="search" data-lex-form>
        <label for="lex-input">Find a Hebrew form</label>
        <div class="search-row"><input id="lex-input" type="search" autocomplete="off" spellcheck="false" placeholder="Hebrew letters (with or without vowels) or an English spelling" data-lex-input><button type="submit" class="primary-button">Find</button><button type="button" class="ghost-button" data-lex-clear hidden>Clear</button></div>
      </form>
      <fieldset class="shelf-filters" data-letters><legend>First letter</legend></fieldset>
      <p class="scope-note" data-lex-scope hidden></p>
      <p class="search-status" role="status" aria-live="polite" data-lex-status></p>
    </section>
    <div class="lexicon-layout">
      <ol class="lexicon-list" data-lex-list aria-label="Hebrew forms"></ol>
      <article class="lexicon-detail" data-lex-detail aria-live="polite" tabindex="-1"><p class="empty-passage">Choose a Hebrew form to see its spelling, the author’s notes, and every occurrence.</p></article>
    </div>
    <p class="more-row"><button type="button" class="ghost-button" data-lex-more hidden>Show more forms</button></p>
    <section id="lexicon-explainer" style="max-width:880px;margin:2rem auto;">
      <div class="section-heading"><div><p class="eyebrow">Watch · The Explainer</p><h2>Every Hebrew form, exactly as written.</h2></div><p>A short spoken tour of the Hebrew lexicon: the nine hundred eleven forms of the manuscript, what each entry shows, what this lexicon deliberately does not add, and the limits printed on its face. Press play and let the page explain itself.</p></div>
      <video controls preload="none" width="1280" height="720"
        style="width:100%;height:auto;display:block"
        src="../assets/media/hebrew-lexicon-explainer.mp4" poster="../assets/media/hebrew-lexicon-explainer-poster.webp"
        aria-label="Video: the Hebrew lexicon of the manuscript, explained in plain words">
        Your browser does not support the video element. The same tour is
        written out across this page.
      </video>
    </section>
    <section class="search-help" aria-label="Method"><h2>Method and limits</h2>
      <ul><li><strong>Literal spelling</strong> is the pointed form exactly as written in the manuscript; the consonantal skeleton removes vowel marks and folds final letters.</li>
      <li><strong>Transliteration</strong> is shown as the author wrote it where the manuscript gives one. The vowel-less romanization is automatic and is not a pronunciation guide.</li>
      <li><strong>Grammatical root</strong> and <strong>definition</strong> are shown only where the manuscript states them, quoted verbatim and labelled as the author’s. This phase adds no independent morphology or definitions.</li>
      <li><strong>Interpretation</strong> in the manuscript is the author’s theological reading, not a lexicon ruling. Repeated boilerplate root notes are not attached to individual entries.</li>
      <li>Related: the existing <a href="../glossary.html">Codex glossary</a>.</li></ul></section>`
});

const atlasPage = toolPage({
  file: "atlas.html",
  title: "Reference atlas",
  description: "Connected references in the Scroll of Fire manuscript: scripture citations, repeated passages, people, places, subjects and years, each labelled by relationship.",
  bodyClass: "atlas-page",
  current: "atlas",
  scripts: ["atlas.js"],
  intro: `<p class="eyebrow">Connected references</p><h1>Reference atlas</h1>
    <p>Follow scriptures, repeated passages, names, places, subjects, and years across the manuscript. Every link states <em>how</em> two things are related. A shared subject is a navigation aid, not proof of a historical or causal connection.</p>
    <figure class="world-art" style="max-width:150px;margin:1rem auto;">
      <img src="../assets/img/library/shelf-end-plate.webp" alt="The Library's shelf-end plate: a circular seal with radiating shelf spokes, in gold on dark wood, the shared emblem of the Library's rooms." width="1920" height="1280" loading="lazy" decoding="async" style="width:100%;height:auto;display:block;border-radius:12px;">
    </figure>`,
  body: `    <section id="scroll-atlas-explainer" style="max-width:880px;margin:2rem auto;">
      <div class="section-heading"><div><p class="eyebrow">Watch · The Explainer</p><h2>Follow the connections, labelled by kind.</h2></div><p>A short spoken tour of the Reference Atlas: scriptures, repeated passages, names, places, subjects, and years traced across the manuscript — with every link stating how the two things are related. Press play and let the page explain itself.</p></div>
      <video controls preload="none" width="1280" height="720"
        style="width:100%;height:auto;display:block"
        src="../assets/media/scroll-atlas-explainer.mp4" poster="../assets/media/scroll-atlas-explainer-poster.webp"
        aria-label="Video: the Scroll Library Reference Atlas, explained in plain words">
        Your browser does not support the video element. The same tour is
        written out across this page.
      </video>
    </section>
    <section class="relationship-legend" aria-label="Relationship types"><h2>Relationship types</h2><dl>
      <div><dt><span class="badge badge-citation">Direct citation</span></dt><dd>The manuscript names a scripture reference.</dd></div>
      <div><dt><span class="badge badge-subject">Shared subject</span></dt><dd>A name, place, subject or year is mentioned. Not evidence of a causal link.</dd></div>
      <div><dt><span class="badge badge-lexical">Lexical connection</span></dt><dd>The same Hebrew form appears. See the <a href="lexicon.html">lexicon</a>.</dd></div>
      <div><dt><span class="badge badge-repeat">Repeated passage</span></dt><dd>The original repeats the same heading or text. Every occurrence is kept.</dd></div>
      <div><dt><span class="badge badge-author">Author interpretation</span></dt><dd>The author’s own gloss or root note, quoted in the lexicon.</dd></div></dl></section>
    <div class="atlas-tabs" role="tablist" aria-label="Atlas views">
      <button type="button" role="tab" id="tab-scriptures" aria-controls="panel-scriptures" data-tab="scriptures" aria-selected="true">Scripture</button>
      <button type="button" role="tab" id="tab-entities" aria-controls="panel-entities" data-tab="entities" aria-selected="false" tabindex="-1">People, places &amp; subjects</button>
      <button type="button" role="tab" id="tab-repeated" aria-controls="panel-repeated" data-tab="repeated" aria-selected="false" tabindex="-1">Repeated passages</button>
      <button type="button" role="tab" id="tab-years" aria-controls="panel-years" data-tab="years" aria-selected="false" tabindex="-1">Years</button>
    </div>
    <p class="search-status" role="status" aria-live="polite" data-atlas-status></p>
    <section role="tabpanel" id="panel-scriptures" aria-labelledby="tab-scriptures" data-panel="scriptures"></section>
    <section role="tabpanel" id="panel-entities" aria-labelledby="tab-entities" data-panel="entities" hidden></section>
    <section role="tabpanel" id="panel-repeated" aria-labelledby="tab-repeated" data-panel="repeated" hidden></section>
    <section role="tabpanel" id="panel-years" aria-labelledby="tab-years" data-panel="years" hidden></section>
    <noscript><p class="notice">The atlas needs JavaScript. You can still <a href="./#full-index">browse every source section</a>.</p></noscript>
    <h2>Where to Next</h2>
    <p><a href="index.html">Scroll Library →</a></p>`
});

const editorialPage = toolPage({
  file: "editorial.html",
  title: "Editorial reading and evidence",
  description: "A distinct, source-linked editorial reading of prioritized political claims, preserving the original Scroll of Fire manuscript and its spiritual voice.",
  bodyClass: "editorial-page",
  current: "editorial",
  scripts: ["editorial-navigation.js", "editorial.js"],
  intro: `<p class="eyebrow">A separate reading edition · evidence linked</p><h1>Politics under equal scrutiny</h1>
    <p>This expanded reading preserves the author’s spiritual warning and investigative concerns while distinguishing documented events, allegations, forecasts, scripture, and interpretation. It does not replace the frozen original.</p>
    <figure class="world-art" style="max-width:150px;margin:1rem auto;">
      <img src="../assets/img/library/shelf-end-plate.webp" alt="The Library's shelf-end plate: a circular seal with radiating shelf spokes, in gold on dark wood, the shared emblem of the Library's rooms." width="1920" height="1280" loading="lazy" decoding="async" style="width:100%;height:auto;display:block;border-radius:12px;">
    </figure>`,
  body: `      <p class="notice editorial-notice">The original political sequences repeat. This edition presents one canonical revision and links both complete original occurrences. No archival passage, prayer, or source wording is deleted. Citation links could not be inspected from this environment; source-review status is shown for every claim.</p>
    <p class="editorial-links"><a href="evidence/register.md">Read the complete evidence register (Markdown)</a> · <a href="evidence/claim-register.json">Machine-readable claim register (JSON)</a> · <a href="archive/Full_Scroll_Unsealed.txt">Frozen original</a></p>
    <section id="evidence-explainer" style="max-width:880px;margin:2rem auto;">
      <div class="section-heading"><div><p class="eyebrow">Watch · The Explainer</p><h2>The author’s words, with their grades attached.</h2></div><p>A short spoken tour of the Editorial Edition: the expanded reading that preserves the author’s words in full while separating documented events, allegations, forecasts, and interpretation, claim by claim. Press play and let the page explain itself.</p></div>
      <video controls preload="none" width="1280" height="720"
        style="width:100%;height:auto;display:block"
        src="../assets/media/evidence-edition-explainer.mp4" poster="../assets/media/evidence-edition-explainer-poster.webp"
        aria-label="Video: the Editorial reading and evidence edition, explained in plain words">
        Your browser does not support the video element. The same tour is
        written out across this page.
      </video>
    </section>
    <section class="editorial-originals" data-editorial-originals aria-labelledby="editorial-originals-title"><h2 id="editorial-originals-title">Original occurrences</h2></section>
    <section class="editorial-coverage" data-editorial-coverage aria-labelledby="coverage-title"><h2 id="coverage-title">What this edition covers</h2></section>
    <article class="editorial-reading" data-editorial-reading aria-live="polite"></article>
    <section class="editorial-claims" aria-labelledby="claims-title"><h2 id="claims-title">Claim register</h2><p>Each record quotes the exact original wording and separates the claim’s evidence status from whether its cited sources could be inspected in this session.</p><div data-claim-list></div></section>
    <noscript><p class="notice">The interactive register needs JavaScript. The complete register is available in <a href="evidence/register.md">EVIDENCE_REGISTER.md</a> and <a href="evidence/claim-register.json">JSON</a>.</p></noscript>
    <h2>Where to Next</h2>
    <p><a href="index.html">Scroll Library →</a></p>`
});

fs.writeFileSync(path.join(outputRoot, "index.html"), homepage);
fs.writeFileSync(path.join(outputRoot, "search.html"), searchPage);
fs.writeFileSync(path.join(outputRoot, "lexicon.html"), lexiconPage);
fs.writeFileSync(path.join(outputRoot, "atlas.html"), atlasPage);
fs.writeFileSync(path.join(outputRoot, "editorial.html"), editorialPage);
fs.writeFileSync(path.join(outputRoot, "reader.html"), reader);
console.log(`Built Scroll of Fire Library: ${sections.length} sections, ${map.paragraphCount} paragraphs, 50 Genesis chapters.`);
