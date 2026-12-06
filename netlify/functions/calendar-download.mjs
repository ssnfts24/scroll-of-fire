/*
 * The Pattern Calendar's download seat — Nov 30, 2026.
 *
 * Served by Netlify at /.netlify/functions/calendar-download.
 * This is the address a bought calendar's delivery
 * email carries (the shop's webhook sends it through
 * the door's mailer; lib/shop-core.mjs, CALENDAR
 * DELIVERY). It serves the file the token names — the
 * Pattern Calendar 2027–2028 PDF, or the 2026–2027
 * PDF beside it (Dec 6, 2026) — and only to a request
 * whose `token` verifies under the shop's own secret.
 *
 * THE FILE STANDS NOWHERE PUBLIC. Its bytes ride in
 * the function bundle from lib/assets/ (carried by
 * netlify.toml's included_files, the rulebook's own
 * road); nothing under docs/ holds it, and no path on
 * the open site names it. A request with no token, a
 * tampered token, or a token signed under another
 * secret is refused plainly and learns nothing about
 * which part failed.
 *
 *   GET ?token=...  -> the PDF, as an attachment,
 *                      for a token that verifies;
 *                      403 otherwise. Not single-use:
 *                      the buyer's link is theirs, as
 *                      the listing promises.
 *   anything else   -> 405.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { verifyCalendarDownloadToken } from "./lib/shop-core.mjs";

/* The served files, by the item the token names. */
const PDF_BY_ITEM = {
  "pattern-calendar-2027-2028": "pattern-calendar-2027-2028.pdf",
  "pattern-calendar-2026-2027": "pattern-calendar-2026-2027.pdf",
};

const cachedBytes = {};

/* The bundled file's resting places, in the guide's
 * own candidate pattern: beside this function in the
 * bundle, and at its repo path when the function runs
 * from the tree. First readable candidate wins. */
function loadPdfBytes(item) {
  const name = PDF_BY_ITEM[item];
  if (!name) return null;
  if (cachedBytes[name]) return cachedBytes[name];
  const candidates = [];
  if (process.env.CALENDAR_PDF_PATH
      && item === "pattern-calendar-2027-2028") {
    candidates.push(process.env.CALENDAR_PDF_PATH);
  }
  const here = path.dirname(fileURLToPath(import.meta.url));
  candidates.push(path.join(here, "lib", "assets", name));
  candidates.push(path.join(
    here, "netlify", "functions", "lib", "assets", name));
  candidates.push(path.join(
    process.cwd(), "netlify", "functions", "lib", "assets", name));
  for (const candidate of candidates) {
    try {
      cachedBytes[name] = fs.readFileSync(candidate);
      return cachedBytes[name];
    } catch {
      /* try the next candidate */
    }
  }
  return null;
}

function plain(status, words) {
  return new Response(words, {
    status, headers: { "content-type": "text/plain; charset=utf-8" },
  });
}

export default async function handler(req) {
  if (req.method !== "GET") return plain(405, "This seat only answers to a link.\n");
  const token = new URL(req.url).searchParams.get("token");
  const verdict = verifyCalendarDownloadToken(process.env, token);
  if (!verdict.ok) {
    return plain(403,
      "This link does not open the calendar. A bought calendar's "
      + "link is in the email the shop sent its buyer — the whole "
      + "link, exactly as it arrived.\n");
  }
  const bytes = loadPdfBytes(verdict.item);
  if (!bytes) {
    return plain(500,
      "The calendar could not be reached on this side of the door. "
      + "Your link is still yours; write to the shop and it will "
      + "be made right by hand.\n");
  }
  return new Response(bytes, {
    status: 200,
    headers: {
      "content-type": "application/pdf",
      "content-disposition": `attachment; filename="${PDF_BY_ITEM[verdict.item]}"`,
      "content-length": String(bytes.length),
      "cache-control": "private, no-store",
    },
  });
}
