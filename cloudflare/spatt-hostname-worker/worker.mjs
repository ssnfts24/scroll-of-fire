"use strict";
/*
 * The Worker at the seam (Dec 9, 2026 — the own-name
 * road, stage two): Cloudflare for SaaS delivers each
 * seller's name to this Worker as the fallback origin
 * (the setup stands in the README; the account is
 * Aaron's sitting, the same one the Commons waits on).
 * A request arrives carrying the seller's own name as
 * its address. The Worker reads the name, looks the
 * shop up in the HOSTNAMES keeping (hostname -> slug,
 * written by the house's attach road on the Netlify
 * side), and fetches the standing serve road by its
 * house address — codexofreality.org/spatt/<slug> —
 * returning that page under the seller's name.
 *
 * Why this shape (Namesake's paper, Part Two §3): the
 * serve function never learns a new trick and never
 * reads a Host header; Netlify only ever sees its own
 * name; the alias ceiling is never approached; the
 * page's CSP sandbox and trust block ride through
 * untouched, because the body served is the serve
 * road's own bytes.
 *
 * An unknown name answers a plain not-found: no shop
 * stands at a name the keeping does not hold, and the
 * Worker invents nothing. The house's own names are
 * never in the keeping (the gate refuses them), so this
 * road can never shadow the house's own pages.
 *
 * The handler is a factory so the site suite can prove
 * it with a fake keeping and a fake fetch — no live
 * Cloudflare call is claimed by this build.
 */

export const ORIGIN_BASE = "https://codexofreality.org";

export const NOT_FOUND_HTML = [
  "<!DOCTYPE html>",
  '<html lang="en"><head><meta charset="utf-8">',
  '<meta name="viewport" content="width=device-width, initial-scale=1">',
  "<title>No shop stands here</title>",
  "<style>body{margin:0;background:#0d0f14;color:#e8e2d0;font-family:Georgia,serif;display:flex;min-height:100vh;align-items:center;justify-content:center}main{max-width:32rem;padding:2rem;text-align:center}h1{color:#c9a24b;font-weight:400}</style></head>",
  "<body><main><h1>No shop stands here</h1>",
  "<p>No hosted shop stands at this name.</p>",
  "</main></body></html>",
].join("\n");

export function createSpattHostnameWorker({ fetchImpl, originBase } = {}) {
  const doFetch = fetchImpl || ((...args) => fetch(...args));
  const base = String(originBase || ORIGIN_BASE).replace(/\/+$/, "");
  return {
    async fetch(request, env) {
      const url = new URL(request.url);
      const host = url.hostname.toLowerCase();
      /* the house's own name is never the Worker's
         business: pass it to the origin untouched */
      if (host === new URL(base).hostname) return doFetch(request);
      const slug = env && env.HOSTNAMES ? await env.HOSTNAMES.get(host) : null;
      if (!slug) {
        return new Response(NOT_FOUND_HTML, {
          status: 404,
          headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" },
        });
      }
      /* the page's own roads ride the same mapping:
         / is the front, /story /gallery /days are the
         Longer Table, /card.svg is the share card —
         each is a path under the shop's house address */
      const path = url.pathname === "/" ? "" : url.pathname;
      const target = base + "/spatt/" + slug + path + url.search;
      const init = { method: request.method, redirect: "manual" };
      if (request.method !== "GET" && request.method !== "HEAD") {
        init.body = request.body;
        init.headers = { "content-type": request.headers.get("content-type") || "application/octet-stream" };
      }
      const res = await doFetch(target, init);
      const headers = new Headers(res.headers);
      headers.set("x-spatt-name", host);
      return new Response(res.body, { status: res.status, headers });
    },
  };
}

export default createSpattHostnameWorker();
