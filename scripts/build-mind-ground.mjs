#!/usr/bin/env node
/*
 * build-mind-ground.mjs — strikes the website Guide's shared-mind
 * ground (docs/assets/mind/) from the Spark library corpus, the
 * same library the apps carry (Aaron's word, Dec 18, 2026: "Our
 * spark mind — we need to get that start connecting to the website
 * as well, and once it's complete we'll update it.").
 *
 * The connection is a ROAD, not a weld. Two layers are struck:
 *
 *   1. THE LIBRARY — every serving item of every shelf in the
 *      corpus (github.com/ssnfts24/spark-library-corpus), as a
 *      compact token index (index.json) plus one full-text file
 *      per shelf (shelf-<n>.json), fetched by the browser only
 *      for a shelf a question actually lands on. Items the corpus
 *      marks non_serving are NEVER emitted — they are counted in
 *      the manifest as held, and that is all.
 *
 *   2. THE YIELD — a swappable layer over the library. The
 *      generator finds the corpus shelf whose file is the
 *      Hearthmind yield (today shelf 41, hearthmind-yield) and
 *      strikes its descriptor — shelf, round, proof standing, and
 *      the shelf's own note, verbatim — into manifest.json. The
 *      Guide reads its honest label from that descriptor, never
 *      from words baked into code.
 *
 * THE UPDATE STEP, the day a proof-ready yield lands (this is the
 * whole design): the new yield is folded into the corpus as the
 * yield shelf, on the corpus's own road, exactly as Round 5's was
 * folded in as its shelf 41. Then, in this repo:
 *
 *     npm run mind:ground        (re-strike docs/assets/mind/)
 *     npm run mind:ground:check  (prove the strike is fresh)
 *
 * and commit the re-struck files. No code changes, no rebuild of
 * anything else: the descriptor follows the shelf, and the
 * Guide's label follows the descriptor.
 *
 * The corpus stands outside this repo, on the bench:
 *   MIND_CORPUS_DIR (default ~/workspace/spark-library-corpus)
 * holds data/shelves-manifest.json + data/shelf-*.json.
 *
 * Usage:
 *   node scripts/build-mind-ground.mjs [--check] [--out <dir>]
 * --check compares the standing files against a fresh strike and
 * exits 1 on drift. Where the corpus does not stand (a machine
 * that only carries this repo), --check verifies the standing
 * files' own consistency (they parse, their counts agree, the
 * yield descriptor stands whole, the screen passes) and says so,
 * rather than failing a validation chain for a bench that is
 * not there — the same courtesy build-shared-mind.mjs keeps.
 *
 * The secret screen: the ground is the LIBRARY and the YIELD,
 * never a keeper's record, and the emission is screened before
 * a byte is written for the shapes a record would leak in —
 * passport codes, seed strings, account-number shapes, signer
 * fingerprints, API keys, and the house's fenced case names
 * (the record-shaped patterns of build-shared-mind.mjs's
 * screen). A hit refuses the whole emission. Two of that
 * screen's broad patterns are deliberately NOT carried here:
 * the bare email pattern and the bare word "keystore" — the
 * corpus legitimately teaches git identity with placeholder
 * addresses (you@example.com) and Android signing in general
 * words; both were read firsthand at the first strike and are
 * the library's own teaching, not a record leaking. The
 * patterns that remain had zero hits across the corpus at the
 * first strike.
 */
import { execSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  writeFileSync
} from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const DEFAULT_OUT = join(ROOT, "docs/assets/mind");
const CORPUS_DIR = process.env.MIND_CORPUS_DIR
  ? resolve(process.env.MIND_CORPUS_DIR)
  : join(homedir(), "workspace/spark-library-corpus");

const SECRET_SCREEN = [
  /SPK1-[A-Z0-9-]+/i,
  /spark1-[0-9a-z-]{10,}/i,
  /\b\d{2}-\d-\d{5}-\d{2}\b/,
  /* The proximity is bounded (Dec 29, 2026): the pattern's
   * sentence span [^.]* was written for prose, but the struck
   * index.json is a token stream with no sentence boundaries,
   * so the unbounded span matched a checksum TEACHING item
   * (shelf 36, tool-checksums-sha256sum: the FIPS 180-4 empty
   * hash and the word "fingerprint" 418 characters apart, in
   * different sentences) and refused the whole re-strike.
   * Bounded to 120 characters the pattern still catches its
   * true shape — a hash standing beside its own label, as a
   * leaked record prints it — and the teaching item passes. */
  /\b[0-9a-f]{32,}\b[^.]{0,120}\b(cert|signer|fingerprint)/i,
  /Cassidy|Snohomish/i,
  /sk-ant-[A-Za-z0-9_-]+/,
  /DEEP_MIND_API_KEY\s*[:=]\s*\S+/
];

const STOPWORDS = new Set([
  "the", "a", "an", "and", "or", "of", "to", "in", "on", "for",
  "is", "are", "was", "were", "be", "been", "it", "its", "that",
  "this", "with", "as", "by", "at", "from", "what", "when",
  "where", "which", "who", "how", "why", "do", "does", "did",
  "can", "could", "should", "would", "i", "you", "we", "they",
  "he", "she", "my", "your", "our", "their", "me", "him", "her",
  "them", "us", "if", "so", "than", "then", "there", "here",
  "about", "into", "over", "under", "any", "some", "no", "not"
]);

const TOKEN_CAP = 200;

function sha256(text) {
  return createHash("sha256").update(text).digest("hex");
}

function fail(message) {
  console.error(`build-mind-ground: ${message}`);
  process.exit(1);
}

/* The corpus manifest names its shelves two ways: the first
 * shelves carry a numbered display name ("1 — The Codex
 * Record"), the rest carry their slug ("shelf-6-sacred-text").
 * A citation must read one way, so the strike derives the
 * display name: the number prefix comes off (the citation
 * carries the number itself), and a slug is humanised. */
function displayShelfName(raw, n) {
  let name = String(raw || "").trim();
  name = name.replace(new RegExp(`^${n}\\s*[—-]\\s*`), "");
  const slug = name.match(/^shelf-\d+-(.+)$/);
  if (slug) {
    name = slug[1]
      .split("-")
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");
  }
  return name || `Shelf ${n}`;
}

function tokenize(text) {  const raw = String(text || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/);
  const seen = new Set();
  const out = [];
  for (const token of raw) {
    const t = token.replace(/^-+|-+$/g, "");
    if (t.length < 3 || STOPWORDS.has(t) || seen.has(t)) continue;
    seen.add(t);
    out.push(t);
  }
  return out;
}

function corpusStands() {
  return existsSync(join(CORPUS_DIR, "data/shelves-manifest.json"));
}

function corpusCommit() {
  try {
    return execSync("git rev-parse HEAD", {
      cwd: CORPUS_DIR,
      stdio: ["ignore", "pipe", "ignore"]
    })
      .toString()
      .trim();
  } catch {
    return null;
  }
}

function strike() {
  const dataDir = join(CORPUS_DIR, "data");
  const shelvesManifest = JSON.parse(
    readFileSync(join(dataDir, "shelves-manifest.json"), "utf8")
  );

  const files = new Map(); // relative name -> text
  const index = [];
  let serving = 0;
  let held = 0;
  let servingBytes = 0;

  let yieldDescriptor = null;

  for (const shelf of shelvesManifest.shelves) {
    if (shelf.status !== "present") continue;
    const shelfData = JSON.parse(
      readFileSync(join(dataDir, shelf.file), "utf8")
    );
    const shelfName = displayShelfName(shelf.name || shelfData.name, shelf.n);
    const items = [];

    for (const item of shelfData.items || []) {
      if (item.non_serving) {
        held += 1;
        continue;
      }
      const clean = {
        id: String(item.id || ""),
        title: String(item.title || ""),
        label: String(item.label || ""),
        source: String(item.source || ""),
        body: String(item.body || "")
      };
      for (const field of [clean.id, clean.title, clean.source, clean.body]) {
        for (const pattern of SECRET_SCREEN) {
          if (pattern.test(field)) {
            fail(
              `secret screen hit in shelf ${shelf.n} item ${clean.id || "?"}; emission refused whole`
            );
          }
        }
      }
      items.push(clean);
      serving += 1;
      servingBytes += clean.body.length;

      const tokens = [
        ...tokenize(clean.title),
        ...tokenize(clean.body)
      ];
      const unique = [...new Set(tokens)].slice(0, TOKEN_CAP);
      index.push({
        id: clean.id,
        t: clean.title,
        s: shelf.n,
        sn: shelfName,
        l: clean.label,
        tok: unique.join(" ")
      });
    }

    files.set(
      `shelf-${shelf.n}.json`,
      JSON.stringify({ shelf: shelf.n, name: shelfName, items }, null, 0)
    );

    if (/hearthmind-yield/i.test(String(shelf.file))) {
      const note = String(shelfData.note || "");
      const roundMatch = note.match(/Round\s+(\d+)/);
      const standingsMatch = note.match(
        /Citation[^.]*\.?\s*Ground[^.]*\.?\s*Refusal[^.]*\.?\s*Mites round-trip[^.]*\./
      );
      yieldDescriptor = {
        shelf: shelf.n,
        file: shelf.file,
        name: shelfName,
        filled: String(shelfData.filled || ""),
        round: roundMatch ? Number(roundMatch[1]) : null,
        proof: note.includes("PROOF NOT READY")
          ? "PROOF NOT READY"
          : note.includes("PROOF READY")
            ? "PROOF READY"
            : null,
        standings: standingsMatch ? standingsMatch[0].trim() : null,
        note,
        items: items.length
      };
    }
  }

  if (!yieldDescriptor) {
    fail("no hearthmind-yield shelf stands in the corpus; the layer cannot be struck");
  }

  index.sort((a, b) => a.s - b.s || a.t.localeCompare(b.t));

  const manifest = {
    schemaVersion: 1,
    generator: "scripts/build-mind-ground.mjs",
    road:
      "The website Guide's shared-mind ground: the library corpus the apps carry, with the Hearthmind yield as a swappable layer on top. Struck by the generator; never hand-edited.",
    updateStep:
      "When a new yield is folded into the corpus as the yield shelf, re-run: npm run mind:ground — then npm run mind:ground:check — and commit the re-struck docs/assets/mind/. No code changes: the descriptor follows the shelf.",
    corpus: {
      repo: "ssnfts24/spark-library-corpus",
      commit: corpusCommit(),
      shelves: shelvesManifest.total_shelves,
      items: shelvesManifest.total_items,
      serving,
      nonServingHeld: held,
      servingBodyBytes: servingBytes
    },
    yield: yieldDescriptor,
    files: {
      index: "index.json",
      shelfPattern: "shelf-<n>.json",
      shelfFiles: [...files.keys()].sort()
    }
  };

  files.set("index.json", JSON.stringify(index, null, 0));
  files.set("manifest.json", JSON.stringify(manifest, null, 2) + "\n");

  for (const [name, text] of files) {
    for (const pattern of SECRET_SCREEN) {
      if (pattern.test(text)) {
        fail(`secret screen hit in the struck ${name}; emission refused whole`);
      }
    }
  }

  return files;
}

function verifyStandingAlone(outDir) {
  const manifestPath = join(outDir, "manifest.json");
  if (!existsSync(manifestPath)) fail(`--check: no standing manifest at ${manifestPath}`);
  const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
  const index = JSON.parse(readFileSync(join(outDir, "index.json"), "utf8"));

  if (index.length !== manifest.corpus.serving) {
    fail(
      `--check: standing index holds ${index.length} entries, manifest says ${manifest.corpus.serving} serving`
    );
  }
  if (!manifest.yield || !manifest.yield.note || !manifest.yield.proof) {
    fail("--check: standing yield descriptor is incomplete; it does not read as a struck layer");
  }
  let shelfItems = 0;
  for (const name of manifest.files.shelfFiles) {
    const shelf = JSON.parse(readFileSync(join(outDir, name), "utf8"));
    shelfItems += shelf.items.length;
    const text = readFileSync(join(outDir, name), "utf8");
    for (const pattern of SECRET_SCREEN) {
      if (pattern.test(text)) fail(`--check: secret screen hit in standing ${name}; refused`);
    }
  }
  if (shelfItems !== manifest.corpus.serving) {
    fail(`--check: standing shelf files hold ${shelfItems} items, manifest says ${manifest.corpus.serving}`);
  }
  console.log(
    "build-mind-ground: --check (corpus not on this bench): standing ground is consistent — " +
      `${manifest.corpus.serving} serving items across ${manifest.files.shelfFiles.length} shelf files, ` +
      `yield shelf ${manifest.yield.shelf} (Round ${manifest.yield.round}, ${manifest.yield.proof}), screen clean.`
  );
}

function main() {
  const args = process.argv.slice(2);
  const check = args.includes("--check");
  const outIdx = args.indexOf("--out");
  const outDir = outIdx >= 0 ? resolve(args[outIdx + 1]) : DEFAULT_OUT;

  if (!corpusStands()) {
    if (check) {
      verifyStandingAlone(outDir);
      return;
    }
    fail(`the corpus does not stand at ${CORPUS_DIR}; cannot strike the ground`);
  }

  const files = strike();

  if (check) {
    let drift = 0;
    for (const [name, text] of files) {
      const path = join(outDir, name);
      if (!existsSync(path) || readFileSync(path, "utf8") !== text) {
        console.error(`build-mind-ground: --check: ${name} is stale against the corpus — run: npm run mind:ground`);
        drift += 1;
      }
    }
    const standing = existsSync(outDir) ? readdirSync(outDir) : [];
    for (const name of standing) {
      if (!files.has(name)) {
        console.error(`build-mind-ground: --check: ${name} stands in the ground but the corpus no longer strikes it`);
        drift += 1;
      }
    }
    if (drift) process.exit(1);
    console.log(
      `build-mind-ground: --check: the standing ground is fresh against the corpus (${files.size} files).`
    );
    return;
  }

  mkdirSync(outDir, { recursive: true });
  for (const [name, text] of files) {
    writeFileSync(join(outDir, name), text);
  }
  const manifest = JSON.parse(files.get("manifest.json"));
  console.log(
    `build-mind-ground: struck ${files.size} files into ${outDir} — ` +
      `${manifest.corpus.serving} serving items, ${manifest.corpus.nonServingHeld} held (non-serving), ` +
      `yield shelf ${manifest.yield.shelf} (Round ${manifest.yield.round}, ${manifest.yield.proof}).`
  );
}

main();
