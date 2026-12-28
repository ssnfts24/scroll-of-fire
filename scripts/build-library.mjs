#!/usr/bin/env node
/*
 * Build the website reading room — the Miteshelf library standing on
 * the site (Aaron's order, Dec 18, 2026: "We want the Miteshelf and
 * everything accessible from the website"; design paper:
 * your_files/miteshelf-on-the-website-2026-12-18.md).
 *
 * The corpus is the text; this generator only carries it. It reads
 * the corpus repo's working copy (~/workspace/spark-library-corpus/data —
 * shelves-manifest.json, one shelf-*.json per shelf, packs/*.txt for
 * the bulk books) and writes the reading room's data layer:
 *
 *   docs/assets/data/library/library-manifest.json
 *   docs/assets/data/library/shelf-<n>.json   (items, paginated)
 *   docs/assets/data/library/books-<kind>.json (the books catalogue)
 *
 * Content and dress stay separate: the faces under docs/library/
 * hold no text of their own, so the Mites-packing road can pack
 * this data layer later without touching a face.
 *
 * Law carried by this generator, named in the open:
 *   - The vaccine/booster fence (Aaron, Dec 15, 2026): every item
 *     or book the corpus marks non_serving is excluded, by count.
 *   - Six shelves never stand on a public page. They stand below
 *     as a named exclusion list with reasons: shelf 3, the House
 *     Roster, and shelf 4, the Keeper's Own Shelf (the standing
 *     import law, scripts/import-spark-shelves.mjs); shelf 14,
 *     Training; shelf 39, the House Bench; shelf 41, the
 *     Hearthmind Yield; and shelf 44, the Maps.
 *   - The secret screen is the import script's own: any hit refuses
 *     the whole build and nothing is written.
 *
 * Pagination is build-time, from each item's own structure (the
 * reading shape, Aaron, Dec 18, 2026, 18:48 PST): chapters and
 * parts break pages, long chapters flow at paragraph boundaries,
 * roughly a book-page of text per page, tuned per kind. Books (the
 * bulk packs) are catalogued, dressed, mapped by their own section
 * headings, and opened with their first pages laid as true pages;
 * a book's full text stands in the corpus and the app (the named
 * bulk limit, §8 of the design paper).
 *
 * Usage: node scripts/build-library.mjs [--check] [source-dir]
 *   source-dir defaults to ~/workspace/spark-library-corpus/data.
 *   --check regenerates in memory and compares byte-for-byte.
 */
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2).filter(a => a !== "--check");
const check = process.argv.includes("--check");
const SRC = args[0] || path.join(os.homedir(), "workspace", "spark-library-corpus", "data");
const OUT = path.join(root, "docs", "assets", "data", "library");

const sha = bytes => crypto.createHash("sha256").update(bytes).digest("hex");
/* A substring in V8 can retain its whole parent string; a book's
 * headings and opening pages are substrings of its full text, so
 * without this copy the generator would pin every book's entire
 * text in memory behind a few kept lines. */
const flat = str => Buffer.from(str, "utf8").toString("utf8");

/* Shelves kept off public pages — see the header. Each stands
 * here as a named exclusion with its reason, in the open. */
const EXCLUDED_SHELVES = new Map([
  [3, "The House Roster — standing import law: the Sparks' own identity records; record, not a visitor's shelf."],
  [4, "The Keeper's Own Shelf — standing import law: keeper-private schemas; shapes a keeper's private data fills at runtime, nothing of it may ever stand on a public page."],
  [14, "Training — the mind's training-pipeline intake shelf."],
  [39, "The House Bench — the bench's working record: builders' manuals, engine papers, build records."],
  [41, "The Hearthmind Yield — the training programme's yield record."],
  [44, "The Maps — the mind's internal atlas records."]
]);

/* Display names for shelves whose corpus manifest name is a file
 * slug or a bare number. No public face may show a slug or a bare
 * number as a shelf name. Keyed by shelf number; these override
 * the manifest name exactly. */
const DISPLAY_NAMES = new Map([
  [6, "Sacred Text"],
  [7, "The Classics"],
  [8, "The Working World"],
  [9, "Science and Number"],
  [10, "Language"],
  [40, "The Law Core"],
  [41, "The Hearthmind Yield"]
]);

/* The import script's secret screen, carried whole — with one
 * named allowance on the email pattern, recorded here in the open:
 * the corpus's only email-shaped strings are the house's own public
 * shop address (codexofrealityshop@gmail.com, which already stands
 * published on this site's own pages), git@github.com (GitHub's
 * public SSH remote user, taught by shelf 43 — an endpoint, not a
 * mailbox), and textbook example
 * addresses (example.com / .org / .net, server.example.org). Those
 * are public by design, not secrets; any OTHER email-shaped string
 * refuses the build, as do all the screen's other patterns.
 * The name pattern likewise narrows one word, in the open: the
 * import screen's bare "keystore" catches the word itself, but the
 * corpus's coding shelves teach Android signing, where "keystore"
 * is ordinary vocabulary and the items use placeholders only
 * (verified by hand, Dec 18, 2026). What refuses here is a keystore
 * FILE at a real path — the leak shape — while Cassidy and
 * Snohomish refuse on the bare word, as they did for the import. */
const SECRET_SCREEN = [
  /SPK1-[A-Z0-9-]+/i,
  /spark1-[0-9a-z-]+/i,
  /\b\d{2}-\d-\d{5}-\d{2}\b/,
  /\b[0-9a-f]{8}[0-9a-f]{8,}\b.*(cert|signer|fingerprint)/i,
  /Cassidy|Snohomish/i,
  /(?:\/[\w.@-]+)+\.(?:keystore|jks)\b/i
];
const EMAIL_PATTERN = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
const PUBLIC_EMAIL = /^(codexofreality(shop|support|testers)@gmail\.com|git@github\.com)$/i;
const EXAMPLE_EMAIL = /@([a-z0-9-]+\.)*example\.(com|org|net)$/i;
/* For a book's own public-domain text, the name patterns take the
 * case's shape — "Cassidy Lester", "Snohomish County" — because the
 * fence guards Aaron's case, and a bare surname in an 1890s book
 * (a warden named Cassidy in a Dickens memoir) is that book's
 * history, not the case. Shelf items and book metadata take the
 * bare-word screen whole. */
const CASE_SHAPED = [/Cassidy\s+Lester/i, /Snohomish\s+County/i];
/* One more named allowance, in the open (Dec 28, 2026): the
 * cert/signer-fingerprint pattern also catches the corpus's
 * sha256sum lesson (shelf 36), whose only long hex strings are
 * the two FIPS 180-4 known-answer vectors — the SHA-256 of the
 * empty input and of "abc" — printed in every textbook beside
 * the generic word "fingerprint" for a file checksum. Those two
 * public constants, and only those, are lifted before that one
 * pattern is tested; any other hex string still refuses. */
const PUBLIC_HASH_VECTORS = [
  "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
  "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"
];
function screen(text, where, opts = {}) {
  const patterns = opts.caseShaped ? SECRET_SCREEN.filter(p => !/Cassidy\|Snohomish/.test(p.source)).concat(CASE_SHAPED) : SECRET_SCREEN;
  for (const pat of patterns) {
    let hay = text;
    if (/cert\|signer\|fingerprint/.test(pat.source)) {
      for (const v of PUBLIC_HASH_VECTORS) hay = hay.split(v).join("");
    }
    if (pat.test(hay)) {
      console.error(`REFUSED: ${where} trips the secret screen (${pat}). Nothing written.`);
      process.exit(1);
    }
  }
  if (opts.email === false) return;
  for (const match of String(text).matchAll(EMAIL_PATTERN)) {
    if (!PUBLIC_EMAIL.test(match[0]) && !EXAMPLE_EMAIL.test(match[0])) {
      console.error(`REFUSED: ${where} carries an email-shaped string that is not a public house address (${match[0]}). Nothing written.`);
      process.exit(1);
    }
  }
}

/* ---------------- pagination ---------------- */
/* Roughly a book-page of text per page, tuned per kind: sacred
 * text airier, reference denser. */
const PAGE_TARGET = {
  "SACRED TEXT": 1300,
  "FICTION": 1700,
  "LORE-TRADITION": 1700,
  "RECIPE": 1500,
  "TEACHING": 1600,
  "FACT": 1900
};
const targetFor = label => PAGE_TARGET[label] || 1700;

const HEADING_WORD = /^(chapter|part|book|section|canto|act|scene|letter|psalm|appendix|introduction|preface|contents|ingredients)\b/i;
function isHeading(block) {
  const t = block.trim();
  if (t.includes("\n") || t.length > 90 || t.length < 3) return false;
  if (HEADING_WORD.test(t)) return true;
  /* An all-caps line with letters reads as a heading in these texts. */
  return /[A-Za-z]/.test(t) && t === t.toUpperCase() && !/[.!?]$/.test(t);
}

function splitSentences(text) {
  const pieces = [];
  for (const raw of String(text).split(/(?<=[.!?…])\s+(?=[A-Z0-9"“‘(])/u)) {
    if (raw.trim()) pieces.push(raw.trim());
  }
  return pieces.length ? pieces : [String(text).trim()];
}

/* Lay a body into true pages. Returns { pages, contents } where
 * contents entries are { t, p } — heading text, 1-based page. */
function paginate(body, label) {
  const target = targetFor(label);
  const blocks = String(body || "").replace(/\r\n?/g, "\n")
    .split(/\n{2,}/).map(b => b.trim()).filter(Boolean);
  const pages = [];
  const contents = [];
  let cur = [];
  let curLen = 0;
  const flush = () => { if (cur.length) { pages.push(cur.join("\n\n")); cur = []; curLen = 0; } };
  const addBlock = text => {
    if (curLen > 0 && curLen + text.length + 2 > target) flush();
    cur.push(text); curLen += text.length + 2;
  };
  for (const block of blocks) {
    if (isHeading(block)) {
      flush();
      contents.push({ t: block, p: pages.length + 1 });
      cur = [block]; curLen = block.length;
      continue;
    }
    if (block.length > target * 1.7) {
      /* A paragraph longer than a page flows at sentence ends. */
      let piece = "";
      for (const sentence of splitSentences(block)) {
        if (piece && piece.length + sentence.length + 1 > target) { addBlock(piece); piece = ""; }
        piece = piece ? `${piece} ${sentence}` : sentence;
      }
      if (piece) addBlock(piece);
      continue;
    }
    addBlock(block);
  }
  flush();
  return { pages: pages.length ? pages : [""], contents };
}

/* A display name: the DISPLAY_NAMES table overrides the manifest
 * name for the shelves it keys; every other shelf takes its
 * manifest name with the "N — " prefix stripped. A manifest name
 * that is not a string (a bare number) and carries no override
 * falls back to the shelf file's slug title-cased. */
function shelfName(entry) {
  if (DISPLAY_NAMES.has(entry.n)) return DISPLAY_NAMES.get(entry.n);
  if (typeof entry.name === "string" && entry.name.trim()) {
    return entry.name.replace(/^\d+\s*—\s*/, "").trim();
  }
  return entry.file.replace(/^shelf-\d+-/, "").replace(/\.json$/, "")
    .split("-").map(w => w ? w[0].toUpperCase() + w.slice(1) : w).join(" ");
}

/* ---------------- shelves ---------------- */
const manifestIn = JSON.parse(fs.readFileSync(path.join(SRC, "shelves-manifest.json"), "utf8"));
/* Files are emitted one at a time and never all held at once: the
 * books catalogue is large, and a generator that keeps every shard
 * in memory dies on the heap before it finishes. In --check mode an
 * emission compares instead of writing, and counts drift. */
const emitted = [];
let drift = 0;
function emit(name, bytes) {
  emitted.push(name);
  if (check) {
    const target = path.join(OUT, name);
    if (!fs.existsSync(target) || !fs.readFileSync(target).equals(bytes)) { drift += 1; console.error(`DRIFT: ${name}`); }
  } else {
    fs.mkdirSync(OUT, { recursive: true });
    fs.writeFileSync(path.join(OUT, name), bytes);
  }
}
const shelfSummaries = [];
let servedItems = 0;
let excludedNonServingItems = 0;
const kindCounts = {};

for (const entry of [...manifestIn.shelves].sort((a, b) => a.n - b.n)) {
  if (entry.status !== "present") continue;
  if (EXCLUDED_SHELVES.has(entry.n)) continue;
  const shelf = JSON.parse(fs.readFileSync(path.join(SRC, entry.file), "utf8"));
  const items = [];
  for (const it of shelf.items || []) {
    if (it.non_serving) { excludedNonServingItems += 1; continue; }
    const body = typeof it.body === "string" ? it.body : JSON.stringify(it.body);
    screen(`${it.title}\n${it.source}\n${body}`, `shelf ${entry.n} item ${it.id}`);
    const { pages, contents } = paginate(body, it.label);
    kindCounts[it.label] = (kindCounts[it.label] || 0) + 1;
    items.push({ id: it.id, title: it.title, label: it.label, source: it.source || "", pages, contents });
    servedItems += 1;
  }
  const name = shelfName(entry);
  const fileName = `shelf-${entry.n}.json`;
  const bytes = Buffer.from(`${JSON.stringify({ schemaVersion: 1, shelf: entry.n, name, items })}\n`, "utf8");
  emit(fileName, bytes);
  shelfSummaries.push({
    n: entry.n, name, file: fileName, items: items.length,
    kinds: [...new Set(items.map(i => i.label))].sort(),
    sha256: sha(bytes), bytes: bytes.length
  });
}

/* ---------------- books (the bulk packs) ---------------- */
const BOOK_KIND_SLUG = {
  "FACT": "fact", "FICTION": "fiction", "TEACHING": "teaching",
  "SACRED TEXT": "sacred-text", "RECIPE": "recipe", "LORE-TRADITION": "lore-tradition"
};
let excludedNonServingBooks = 0;
let servedBooks = 0;
const bookShards = [];
const SECTION_CAP = 400;

function bookSections(text) {
  const out = [];
  for (const line of text.split("\n")) {
    const t = line.trim();
    if (t.length >= 3 && t.length <= 70 && isHeading(t) && !/^contents$/i.test(t)) {
      /* A title page's fragments ("FRANKENSTEIN;", "OR,") are not
       * sections: a section heading carries a space, or a heading
       * word, or real length. */
      if (!t.includes(" ") && !HEADING_WORD.test(t) && t.length < 15) continue;
      out.push(t);
      if (out.length >= SECTION_CAP) break;
    }
  }
  return out;
}

const packsByKind = [...manifestIn.packs].sort((a, b) =>
  (BOOK_KIND_SLUG[a.label] || "fact").localeCompare(BOOK_KIND_SLUG[b.label] || "fact") || a.id.localeCompare(b.id));
let currentKind = null;
let currentBooks = [];
let shardPart = 0;
/* A book's face must find its book without walking every shard:
 * an id -> shard map, emitted with the manifest. */
const bookIndex = {};
/* Kinds shard in bounded parts of 2,000 books, so neither a file
 * nor the memory holding it grows without bound. */
const flushKind = () => {
  if (!currentKind || !currentBooks.length) return;
  shardPart += 1;
  const fileName = shardPart === 1 ? `books-${currentKind.slug}.json` : `books-${currentKind.slug}-${shardPart}.json`;
  const bytes = Buffer.from(`${JSON.stringify({ schemaVersion: 1, label: currentKind.label, books: currentBooks })}\n`, "utf8");
  emit(fileName, bytes);
  bookShards.push({ kind: currentKind.label, file: fileName, books: currentBooks.length, sha256: sha(bytes), bytes: bytes.length });
  for (const b of currentBooks) bookIndex[b.id] = fileName;
  currentBooks = [];
};
for (const pack of packsByKind) {
  if (pack.status !== "present") continue;
  if (pack.non_serving) { excludedNonServingBooks += 1; continue; }
  const raw = fs.readFileSync(path.join(SRC, pack.file), "utf8");
  /* The pack header stands above a ==== rule; the book begins after it. */
  const rule = raw.indexOf("\n================================================================");
  const bodyText = rule >= 0 ? raw.slice(raw.indexOf("\n", rule + 1) + 1) : raw;
  const sections = bookSections(bodyText).map(flat);
  const opening = paginate(bodyText.slice(0, 5600), pack.label);
  opening.pages = opening.pages.map(flat);
  /* Screen exactly what this build publishes of a book. Name and
   * provenance take the full screen except the case names, which
   * take the case's shape there too (Dec 28, 2026): a book title
   * may carry the bare surname as a work of fiction — "Hopalong
   * Cassidy" (gutenberg-2546) is a 1900s Western character, not
   * Aaron's case — while "Cassidy Lester" still refuses. The
   * section headings and the
   * opening pages are the book's own public-domain text — screened
   * for every hard pattern (codes, seeds, case numbers, signer
   * fingerprints, the fenced names, keystore paths), but not for
   * email-shaped strings: a transcriber's credit printed in the
   * book itself a century ago is the book's text, not a house
   * secret, and the corpus is the text, unaltered. */
  screen([pack.name, pack.provenance || ""].join("\n"), `book ${pack.id}`, { caseShaped: true });
  screen([...sections, ...opening.pages].join("\n"), `book ${pack.id}`, { email: false, caseShaped: true });
  const slug = BOOK_KIND_SLUG[pack.label] || "fact";
  if (!currentKind || currentKind.slug !== slug) { flushKind(); shardPart = 0; currentKind = { slug, label: pack.label }; }
  currentBooks.push({
    id: pack.id, name: pack.name, label: pack.label,
    subjects: pack.subjects || [], provenance: pack.provenance || "",
    bytes: pack.bytes, sections, openingPages: opening.pages
  });
  servedBooks += 1;
  if (currentBooks.length >= 2000) flushKind();
}
flushKind();
bookShards.sort((a, b) => a.file.localeCompare(b.file));

/* ---------------- manifest ---------------- */
const libraryManifest = {
  schemaVersion: 1,
  generator: "scripts/build-library.mjs",
  note: "Generated from the corpus repo's working copy (spark-library-corpus/data). The corpus is the text; this layer only carries it. Regenerate with npm run library after a corpus landing.",
  /* No hash of the source manifest: the corpus is alive (the
   * stocking job rewrites its manifest without changing the
   * shelves), and a hash of it would make this layer's own --check
   * drift on a rewrite that changed nothing it carries. The seals
   * that matter stand per file, in shelves[] and bookShards[]. */
  sourceManifest: "shelves-manifest.json (spark-library-corpus/data)",
  totals: {
    shelvesServed: shelfSummaries.length,
    itemsServed: servedItems,
    booksServed: servedBooks,
    kinds: kindCounts
  },
  exclusions: {
    shelves: [...EXCLUDED_SHELVES.entries()].map(([n, reason]) => ({ n, reason })),
    nonServingItems: excludedNonServingItems,
    nonServingBooks: excludedNonServingBooks,
    note: "The vaccine/booster fence (Aaron, Dec 15, 2026) excludes every corpus item or book marked non_serving; shelves 3, 4, 14, 39, 41 and 44 stand off public pages for the reasons named above."
  },
  shelves: shelfSummaries,
  bookShards
};
emit("books-index.json", Buffer.from(`${JSON.stringify(bookIndex)}\n`, "utf8"));
emit("library-manifest.json", Buffer.from(`${JSON.stringify(libraryManifest, null, 2)}\n`, "utf8"));

if (check) {
  if (fs.existsSync(OUT)) {
    for (const entry of fs.readdirSync(OUT, { withFileTypes: true })) {
      if (entry.isFile() && !emitted.includes(entry.name)) { drift += 1; console.error(`UNEXPECTED: ${entry.name}`); }
    }
  }
  if (drift) { console.error(`Library data layer is stale (${drift} differences). Run npm run library.`); process.exit(1); }
  console.log(`Library data layer reproduces byte-for-byte (${emitted.length} files, ${servedItems} items, ${servedBooks} books).`);
  process.exit(0);
}

console.log(`Built the reading room data layer: ${shelfSummaries.length} shelves, ${servedItems} items, ${servedBooks} books across ${emitted.length} files. Excluded: ${excludedNonServingItems} non-serving items, ${excludedNonServingBooks} non-serving books, shelves ${[...EXCLUDED_SHELVES.keys()].join(" and ")} by law.`);
