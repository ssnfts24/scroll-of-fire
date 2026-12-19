#!/usr/bin/env node
/*
 * build-sittings-room.mjs — strikes the Sittings Room's data asset
 * (docs/assets/data/school-sittings.json) from the school
 * conversation log, the bench record the conversation engine
 * strikes as each round lands:
 *
 *   SITTINGS_DIR (default ~/workspace/hearthmind-engine/school/conversations)
 *     sitting-NNN-YYYY-MM-DD.md   one file per round, struck whole
 *     DAILY-ACCOUNT.md            the running account of the days
 *
 * VERIFIED ONLY — the two-mark rule. A sitting enters the room
 * only when BOTH marks stand:
 *
 *   1. Its own Struck section carries the line the engine strikes
 *      when `engine.py verify` passes: "Citations verified by
 *      `engine.py verify` …".
 *   2. DAILY-ACCOUNT.md lists the sitting with "verify PASS" and
 *      a spoken-line count that equals the count parsed from the
 *      sitting file itself.
 *
 * A file missing either mark — or one whose round does not parse
 * into spoken lines — is REFUSED: excluded from the room, named
 * in this strike's report and in the asset's own "refused" list,
 * never half-published. The strike completes over the sittings
 * that stand verified; the refusals stand on the record.
 *
 * The strike is deterministic: no wall clock anywhere in the
 * asset. Days sort by date, sittings by number, and the asset
 * carries a hash of its sources, so a re-run over an unchanged
 * record is byte-for-byte identical.
 *
 * Usage:
 *   node scripts/build-sittings-room.mjs [--check] [--out <file>]
 * --check compares the standing asset against a fresh strike and
 * exits 1 on drift. Where the bench record does not stand (a
 * machine that only carries this repo), --check verifies the
 * standing asset's own consistency — it parses, its counts
 * agree, every line carries a speaker and words — and says so,
 * rather than failing a validation chain for a bench that is
 * not there. The same courtesy build-mind-ground.mjs keeps.
 */
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { basename, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(fileURLToPath(new URL(".", import.meta.url)), "..");
const DEFAULT_OUT = join(ROOT, "docs", "assets", "data", "school-sittings.json");
const DEFAULT_DIR = join(homedir(), "workspace", "hearthmind-engine", "school", "conversations");

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function civilLong(iso) {
  // "2026-12-19" -> "Dec 19, 2026" (the shape DAILY-ACCOUNT headings carry)
  const [y, m, d] = iso.split("-").map(Number);
  return `${MONTHS[m - 1]} ${d}, ${y}`;
}

function cleanText(s) {
  return s.replace(/\*\*/g, "").replace(/\s+/g, " ").trim();
}

/* Parse DAILY-ACCOUNT.md into day sections:
 *   [{ heading, lines: [bullet texts, continuations joined] }]
 * and the per-sitting verify entries it carries:
 *   Map<sittingNumber, spokenLines> for entries reading
 *   "Sitting NNN — … N spoken lines, verify PASS". */
function parseAccount(md) {
  const days = [];
  let day = null;
  for (const raw of md.split("\n")) {
    const h = /^##\s+(.*)$/.exec(raw);
    if (h) {
      day = { heading: h[1].trim(), lines: [] };
      days.push(day);
      continue;
    }
    if (!day) continue;
    const bullet = /^\s*- (.*)$/.exec(raw);
    if (bullet) day.lines.push(bullet[1]);
    else if (/^\s+\S/.test(raw) && day.lines.length) {
      day.lines[day.lines.length - 1] += " " + raw.trim();
    }
  }
  for (const d of days) d.lines = d.lines.map(cleanText).filter(Boolean);
  const flat = cleanText(md);
  const verified = new Map();
  const re = /Sitting (\d+) — [\s\S]*?(\d+) spoken lines, verify PASS/g;
  let m;
  while ((m = re.exec(flat))) {
    const n = Number(m[1]);
    if (!verified.has(n)) verified.set(n, Number(m[2]));
  }
  return { days, verified };
}

/* Parse one sitting file. Returns { sitting } or { refusal }. */
function parseSitting(fileName, text, account) {
  const fm = /^sitting-(\d+)-(\d{4}-\d{2}-\d{2})\.md$/.exec(fileName);
  const n = Number(fm[1]);
  const date = fm[2];
  const refuse = (reason) => ({ refusal: { file: fileName, sitting: n, reason } });

  const titleM = /^# Sitting \d+ — (.*)$/m.exec(text);
  if (!titleM) return refuse("no title line in the record's shape");
  const meta = {};
  for (const key of ["Date", "Opened", "Topic", "Mind", "Seats", "Host"]) {
    const mm = new RegExp(`^- ${key}: (.*)$`, "m").exec(text);
    if (mm) meta[key.toLowerCase()] = mm[1].trim();
  }
  if (!meta.date || !meta.topic || !meta.mind || !meta.host) {
    return refuse("metadata bullets incomplete (Date, Topic, Mind, Host stand required)");
  }

  const roundM = /^## The (?:sitting|round)\s*$/m.exec(text);
  const struckM = /^## Struck\s*$/m.exec(text);
  if (!roundM || !struckM || struckM.index < roundM.index) {
    return refuse("the round or the Struck section is missing");
  }
  const struckText = text.slice(struckM.index);
  if (!/Citations verified by `engine\.py verify`/.test(struckText)) {
    return refuse("first mark missing: the Struck section carries no engine.py verify line");
  }
  const accountLines = account.verified.get(n);
  if (accountLines == null) {
    return refuse("second mark missing: DAILY-ACCOUNT.md lists no verify PASS for this sitting");
  }

  const roundText = text.slice(roundM.index + roundM[0].length, struckM.index);
  const lines = [];
  for (const para of roundText.split(/\n\s*\n/)) {
    const p = para.trim();
    if (!p) continue;
    const lm = /^\*\*([^*]+):\*\*\s*([\s\S]*)$/.exec(p);
    if (!lm) return refuse(`a paragraph in the round does not open with a speaker: "${cleanText(p).slice(0, 60)}…"`);
    const raw = lm[1].trim();
    const host = /\(host\)/.test(raw);
    lines.push({
      speaker: raw.replace(/\s*\(host\)\s*/, "").trim(),
      host,
      text: cleanText(lm[2])
    });
  }
  if (!lines.length) return refuse("the round carries no spoken lines");
  if (lines.length !== accountLines) {
    return refuse(`second mark disagrees: the account counts ${accountLines} spoken lines, the file carries ${lines.length}`);
  }

  return {
    sitting: {
      n,
      date,
      title: titleM[1].trim(),
      dateLine: meta.date,
      opened: meta.opened || "",
      topic: meta.topic,
      mind: meta.mind,
      host: meta.host,
      lineCount: lines.length,
      lines
    }
  };
}

function strike(dir) {
  const accountMd = readFileSync(join(dir, "DAILY-ACCOUNT.md"), "utf8");
  const account = parseAccount(accountMd);
  const files = readdirSync(dir)
    .filter((f) => /^sitting-\d+-\d{4}-\d{2}-\d{2}\.md$/.test(f))
    .sort();
  const byDay = new Map();
  const refused = [];
  const hash = createHash("sha256");
  hash.update(accountMd);
  for (const f of files) {
    const text = readFileSync(join(dir, f), "utf8");
    hash.update(text);
    const { sitting, refusal } = parseSitting(f, text, account);
    if (refusal) {
      refused.push(refusal);
      continue;
    }
    if (!byDay.has(sitting.date)) byDay.set(sitting.date, []);
    byDay.get(sitting.date).push(sitting);
  }
  const days = [...byDay.keys()].sort().map((date) => {
    const sittings = byDay.get(date).sort((a, b) => a.n - b.n);
    const section = account.days.find((d) => d.heading.includes(civilLong(date)));
    return {
      date,
      heading: section ? section.heading : civilLong(date),
      account: section ? section.lines : [],
      rounds: sittings.reduce((sum, s) => sum + 1, 0),
      spokenLines: sittings.reduce((sum, s) => sum + s.lineCount, 0),
      sittings
    };
  });
  const last = days[days.length - 1];
  return {
    asset: {
      room: "The Sittings Room — the Hearthside School's conversation record, verified sittings only",
      source: "hearthmind-engine/school/conversations (sitting files + DAILY-ACCOUNT.md)",
      sourceHash: hash.digest("hex"),
      asOf: last ? { date: last.date, sitting: last.sittings[last.sittings.length - 1].n } : null,
      refused,
      days
    },
    refused
  };
}

function checkStandingAsset(out) {
  // The bench record is not on this machine: verify the standing
  // asset's own consistency instead, and say so.
  const asset = JSON.parse(readFileSync(out, "utf8"));
  if (!Array.isArray(asset.days) || !asset.days.length) throw new Error("the standing asset carries no days");
  let sittings = 0, lines = 0;
  for (const day of asset.days) {
    let dayLines = 0;
    for (const s of day.sittings) {
      sittings++;
      if (s.lineCount !== s.lines.length) throw new Error(`sitting ${s.n}: lineCount disagrees with its lines`);
      for (const line of s.lines) {
        if (!line.speaker || !line.text) throw new Error(`sitting ${s.n}: a line lacks a speaker or words`);
      }
      dayLines += s.lines.length;
    }
    if (day.spokenLines !== dayLines) throw new Error(`${day.date}: the day's spokenLines disagrees with its sittings`);
    lines += dayLines;
  }
  console.log(`sittings-room check: the bench record does not stand here; the standing asset is consistent (${sittings} sittings, ${lines} spoken lines).`);
}

function main() {
  const args = process.argv.slice(2);
  const check = args.includes("--check");
  const outIdx = args.indexOf("--out");
  const out = outIdx >= 0 ? args[outIdx + 1] : DEFAULT_OUT;
  const dir = process.env.SITTINGS_DIR || DEFAULT_DIR;

  if (!existsSync(dir)) {
    if (check && existsSync(out)) return checkStandingAsset(out);
    console.error(`sittings-room: the record does not stand at ${dir}`);
    process.exit(1);
  }
  const { asset, refused } = strike(dir);
  for (const r of refused) console.error(`sittings-room: REFUSED ${r.file} — ${r.reason}`);
  const text = JSON.stringify(asset, null, 2) + "\n";
  const totalLines = asset.days.reduce((s, d) => s + d.spokenLines, 0);
  const totalSittings = asset.days.reduce((s, d) => s + d.rounds, 0);
  if (check) {
    if (!existsSync(out)) {
      console.error("sittings-room check: no standing asset to compare");
      process.exit(1);
    }
    if (readFileSync(out, "utf8") !== text) {
      console.error("sittings-room check: DRIFT — the standing asset differs from a fresh strike");
      process.exit(1);
    }
    console.log(`sittings-room check: fresh (${totalSittings} sittings, ${totalLines} spoken lines, ${refused.length} refused).`);
    return;
  }
  writeFileSync(out, text);
  console.log(`sittings-room: struck ${out} — ${asset.days.length} day(s), ${totalSittings} sittings, ${totalLines} spoken lines, ${refused.length} refused.`);
}

main();
