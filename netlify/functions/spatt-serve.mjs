"use strict";
/*
 * The serve road for hosted shops (Dec 6, 2026): /spatt/<name>
 * rewrites here (netlify.toml), and the shop is served as the
 * core shapes it — recomposed in the new template where the
 * shop's keeping stands (Dec 8, 2026), the stored page framed
 * where it does not, and the keeper's private preview clone
 * at /spatt/<name>/preview/<piece>. An unknown or unpublished
 * name returns a plain in-house not-found.
 *
 * The page is the seller's own HTML, so it is served under its
 * own Content-Security-Policy, set here in the response: the
 * sandbox directive puts the page in a unique opaque origin
 * (its scripts run, but they can never touch the Codex site's
 * own keeping on this origin), while its pay links may still
 * open. Function response headers stand over the site-wide
 * header rules for the same header name, so the site's own
 * CSP never reaches a shop page.
 */

import { getStore } from "@netlify/blobs";
import { serveShop, serveCard, servePreview, serveNameFromUrl, NOT_FOUND_HTML } from "./lib/spatt-host-core.mjs";

const SHOP_CSP = [
  "sandbox allow-scripts allow-popups allow-popups-to-escape-sandbox allow-top-navigation-by-user-activation",
  "img-src data: https: blob:",
  "style-src 'unsafe-inline' data:",
  "font-src data: https:",
  "connect-src https:",
  "base-uri 'none'",
  "form-action https:",
].join("; ");

export default async function handler(req) {
  const url = new URL(req.url);
  /* The name is read by the core's one reader: the rewrite
     that carries the public address here does not deliver
     the name its target query names (see serveNameFromUrl),
     so the name is taken from the query when it stands
     there and from the /spatt/ path when it does not. */
  const { slug: name, view, piece, token } = serveNameFromUrl(req.url);
  const store = getStore({ name: "spatt-hosted", consistency: "strong" });
  const wrap = {
    async getText(key) { return await store.get(key, { type: "text" }); },
    async setText(key, value) { await store.set(key, String(value)); },
    async getJSON(key) { return await store.get(key, { type: "json" }); },
    async setJSON(key, value) { await store.setJSON(key, value); },
  };
  try {
    if (view === "card") {
      const card = await serveCard(wrap, name);
      if (card.status === 200 && card.svg) {
        return new Response(card.svg, {
          status: 200,
          headers: {
            "Content-Type": "image/svg+xml; charset=utf-8",
            "Cache-Control": "public, max-age=300",
            "X-Content-Type-Options": "nosniff",
          },
        });
      }
      return new Response(NOT_FOUND_HTML, {
        status: 404,
        headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
      });
    }
    if (view === "preview") {
      /* the try-it-on clone: private, unindexed, never
         cached, and a refused token answers the plain
         not-found like any address with no shop */
      const prev = await servePreview(wrap, name, piece, token);
      if (prev.status === 200 && prev.html) {
        return new Response(prev.html, {
          status: 200,
          headers: {
            "Content-Type": "text/html; charset=utf-8",
            "Content-Security-Policy": SHOP_CSP,
            "Cache-Control": "no-store",
            "X-Robots-Tag": "noindex, nofollow",
            "X-Content-Type-Options": "nosniff",
          },
        });
      }
      return new Response(NOT_FOUND_HTML, {
        status: 404,
        headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
      });
    }
    const out = await serveShop(wrap, name, view === "showcase" ? { showcase: true } : undefined);
    if (out.status === 200 && out.html) {
      return new Response(out.html, {
        status: 200,
        headers: {
          "Content-Type": "text/html; charset=utf-8",
          "Content-Security-Policy": SHOP_CSP,
          "Cache-Control": "public, max-age=60",
          "X-Content-Type-Options": "nosniff",
        },
      });
    }
  } catch (err) {
    /* fall through to the not-found: a stumbled store never
       invents a shop */
  }
  return new Response(NOT_FOUND_HTML, {
    status: 404,
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
  });
}
