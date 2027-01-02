/*
 * Sparkept's download seat — Jan 1, 2027 (the
 * direct-sale amendment).
 *
 * Served by Netlify at /.netlify/functions/sparkept-download
 * (and at its pretty address, /sparkept/download, by
 * netlify.toml's rewrite). It serves the Sparkept
 * 5.4.15 package — and only to a request whose token
 * verifies under Sparkept's own download secret: a
 * token the return seat (./sparkept-return.mjs) minted
 * for a payment that stands proven, signed, bound to
 * this one file, and inside its day.
 *
 * THE FILE STANDS NOWHERE PUBLIC. Its bytes ride in
 * the function bundle from lib/assets/ (carried by
 * netlify.toml's included_files, the calendar PDF's
 * own road); nothing under docs/ holds it, and no
 * path on the open site names it. A request with no
 * token, a tampered token, an expired token, or a
 * token signed under another secret is refused
 * plainly and learns nothing about which part failed.
 *
 *   GET ?token=...  -> the APK, as an attachment,
 *                      for a token that verifies;
 *                      403 otherwise.
 *   anything else   -> 405.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  SPARKEPT_FILE, verifySparkeptDownloadToken,
} from "./lib/sparkept-download-core.mjs";

let cachedBytes = null;

/* The bundled file's resting places, in the calendar
 * seat's own candidate pattern: beside this function
 * in the bundle, and at its repo path when the
 * function runs from the tree. First readable
 * candidate wins. */
function loadApkBytes() {
  if (cachedBytes) return cachedBytes;
  const here = path.dirname(fileURLToPath(import.meta.url));
  const candidates = [
    path.join(here, "lib", "assets", SPARKEPT_FILE),
    path.join(here, "netlify", "functions", "lib", "assets", SPARKEPT_FILE),
    path.join(process.cwd(), "netlify", "functions", "lib", "assets", SPARKEPT_FILE),
  ];
  for (const candidate of candidates) {
    try {
      cachedBytes = fs.readFileSync(candidate);
      return cachedBytes;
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
  const verdict = verifySparkeptDownloadToken(process.env, token);
  if (!verdict.ok) {
    return plain(403,
      "This link does not open Sparkept. A buyer's link is on the "
      + "download page a finished payment lands on, and it lives "
      + "for a day. If yours has run out, write to "
      + "codexofrealityshop@gmail.com with the name your payment "
      + "stands under, and the download will be sent to you by hand.\n");
  }
  const bytes = loadApkBytes();
  if (!bytes) {
    return plain(500,
      "Sparkept could not be reached on this side of the door. "
      + "Your link is still yours; write to the shop and it will "
      + "be made right by hand.\n");
  }
  return new Response(bytes, {
    status: 200,
    headers: {
      "content-type": "application/vnd.android.package-archive",
      "content-disposition": `attachment; filename="${SPARKEPT_FILE}"`,
      "content-length": String(bytes.length),
      "cache-control": "private, no-store",
    },
  });
}
