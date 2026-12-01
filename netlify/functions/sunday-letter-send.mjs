/* The Sunday Letter's weekly SEND — the scheduled
 * face (Dec 1, 2026).
 *
 * Served by Netlify at /.netlify/functions/sunday-letter-send
 * and run by the platform's own schedule: Sundays at
 * 16:00 UTC, which is Sunday morning in
 * America/Los_Angeles in both its seasons (8:00 PST,
 * 9:00 PDT — Netlify's clock is UTC and does not
 * follow daylight saving; the morning stands either
 * way). A scheduled function answers to the clock,
 * not to visitors.
 *
 * Each run reads the list at the door and the
 * approved-letter record (docs/data/sunday-letter-
 * current.json, carried into the bundle by
 * netlify.toml's included_files) and hands the work
 * to lib/sunday-letter-send-core.mjs: if the record
 * names this run's Sunday with Aaron's approved
 * words, each standing subscriber receives exactly
 * one letter through the door's mailer; if not, the
 * run sends nothing and its dry report stands in the
 * run ledger. The report is also this function's
 * answer, for any hand that runs it directly.
 *
 * This face composes nothing. The letter's words
 * enter the repo only by Aaron's approved commit —
 * see the send core's header.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { runSundayLetterSend } from "./lib/sunday-letter-send-core.mjs";

export const config = { schedule: "0 16 * * 0" };

/* The mailer's transport: the core reads only the
 * status — sent, or refused by name. */
async function mailerTransport(url, init) {
  const res = await fetch(url, init);
  return { status: res.status };
}

async function createStore() {
  if (process.env.ACCOUNTS_STORE === "double") {
    const { createSundayLetterDoubleStore } =
      await import("./lib/sunday-letter-store-double.mjs");
    return createSundayLetterDoubleStore();
  }
  const { createSundayLetterAtlasStore } =
    await import("./lib/sunday-letter-store-atlas.mjs");
  return createSundayLetterAtlasStore();
}

/* The approved-letter record, read from its resting
 * places in the calendar download's candidate
 * pattern: beside this function in the bundle (the
 * included_files road), and at its repo path when the
 * function runs from the tree. An unreadable or
 * unparseable record is no letter — fail-closed, and
 * the run reports dry. */
function readLetterRecord() {
  const candidates = [];
  if (process.env.SUNDAY_LETTER_RECORD_PATH) {
    candidates.push(process.env.SUNDAY_LETTER_RECORD_PATH);
  }
  const here = path.dirname(fileURLToPath(import.meta.url));
  candidates.push(path.join(
    here, "docs", "data", "sunday-letter-current.json"));
  candidates.push(path.join(
    here, "..", "..", "docs", "data", "sunday-letter-current.json"));
  candidates.push(path.join(
    process.cwd(), "docs", "data", "sunday-letter-current.json"));
  for (const candidate of candidates) {
    try {
      return JSON.parse(fs.readFileSync(candidate, "utf8"));
    } catch {
      /* try the next candidate */
    }
  }
  return null;
}

export default async function handler() {
  let store = null;
  try {
    store = await createStore();
  } catch {
    store = null; /* the core answers store-unconfigured */
  }
  const report = await runSundayLetterSend({
    env: process.env, store, transport: mailerTransport,
    letterRecord: readLetterRecord(), now: new Date(),
  });
  console.log("sunday-letter-send", JSON.stringify(report));
  return new Response(JSON.stringify(report), {
    status: 200, headers: { "content-type": "application/json" },
  });
}
