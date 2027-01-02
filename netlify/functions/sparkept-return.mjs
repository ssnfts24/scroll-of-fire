/*
 * Sparkept's return seat — the download page a
 * finished payment lands on (Jan 1, 2027, the
 * direct-sale amendment).
 *
 * Served by Netlify at /.netlify/functions/sparkept-return
 * (and at its pretty address, /sparkept/thanks, by
 * netlify.toml's rewrite). This is the address the
 * processors send a buyer back to:
 *
 *   card, by Stripe — the $29 payment link Aaron
 *   makes carries this after-payment redirect, with
 *   Stripe's own session placeholder in it:
 *     /sparkept/thanks?road=stripe&session_id={CHECKOUT_SESSION_ID}
 *   PayPal — the checkout's return address, to which
 *   PayPal adds its own order token:
 *     /sparkept/thanks?road=paypal
 *
 * A landing here is a CLAIM, not a proof. The seat
 * reads the payment back from the processor's own
 * record (lib/sparkept-download-core.mjs) and only a
 * payment standing paid at Sparkept's price earns the
 * download page, with its signed, day-long token. Any
 * other landing — an unproven payment, a road not yet
 * connected, a hand-typed address — is refused with
 * the same plain page, which names the by-hand road
 * the sale has always promised. Cash App never lands
 * here: it has no checkout and no return, and its
 * buyers are served by email, as the page says.
 *
 *   GET, proven payment  -> the download page (200).
 *   GET, anything else    -> the plain refusal (403).
 *   anything else         -> 405.
 */

import {
  buildSparkeptDownloadLink, createSparkeptDownloadToken,
  verifyPaypalPaymentReturn, verifyStripePaymentReturn,
} from "./lib/sparkept-download-core.mjs";

/* The function's real transport: fetch, in the shape
 * the cores take (the shop core's own shape — proofs
 * drive the cores through a double of this). */
async function fetchTransport(url, options) {
  const res = await fetch(url, options);
  let json = null;
  try { json = await res.json(); } catch { json = null; }
  return { status: res.status, json };
}

function page(status, title, body) {
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title} — Sparkept</title>
<style>
  body { font-family: Georgia, 'Times New Roman', serif; background: #14100c;
    color: #f0e6d6; margin: 0; padding: 2.5rem 1.25rem; line-height: 1.55; }
  main { max-width: 34rem; margin: 0 auto; }
  h1 { font-size: 1.6rem; line-height: 1.25; }
  a.button { display: inline-block; background: #c9a227; color: #14100c;
    font-weight: bold; padding: 0.8rem 1.4rem; border-radius: 0.4rem;
    text-decoration: none; margin: 0.75rem 0; }
  a { color: #c9a227; }
</style>
</head>
<body>
<main>
${body}
</main>
</body>
</html>
`;
  return new Response(html, {
    status, headers: { "content-type": "text/html; charset=utf-8" },
  });
}

function refusal() {
  return page(403, "This page cannot open your download", `
<h1>This page cannot open your download</h1>
<p>This page is reached from a finished payment, and it opens only
for a payment that stands proven. If you have paid and landed here,
nothing is lost: write to
<a href="mailto:codexofrealityshop@gmail.com">codexofrealityshop@gmail.com</a>
with the name your payment stands under, and the download will be
sent to you by hand, as the sale promises.</p>
`);
}

export default async function handler(req) {
  if (req.method !== "GET") {
    return new Response("This seat only answers to a link.\n", {
      status: 405,
      headers: { "content-type": "text/plain; charset=utf-8" },
    });
  }
  const url = new URL(req.url);
  const road = url.searchParams.get("road");
  let proof = null;
  if (road === "stripe") {
    proof = await verifyStripePaymentReturn({
      env: process.env,
      transport: fetchTransport,
      sessionId: url.searchParams.get("session_id"),
    });
  } else if (road === "paypal") {
    proof = await verifyPaypalPaymentReturn({
      env: process.env,
      transport: fetchTransport,
      orderId: url.searchParams.get("token"),
    });
  } else {
    return refusal();
  }
  if (!proof.ok) return refusal();
  const minted = createSparkeptDownloadToken(process.env, {
    road: proof.road, ref: proof.ref,
  });
  if (!minted.ok) return refusal();
  const link = buildSparkeptDownloadLink({
    siteOrigin: url.origin, token: minted.token,
  });
  return page(200, "Your Sparkept download", `
<h1>Thank you. Your Sparkept is ready.</h1>
<p>Your payment stands, and the vault is yours. This button carries
the newest build, Sparkept 5.4.15, signed with the house key. The
download is small, under a megabyte.</p>
<p><a class="button" href="${link}">Download Sparkept 5.4.15</a></p>
<p>Open the file on your Android phone and install it. Android asks
once to allow installs from your browser. That ask is normal for a
download got outside a store; allowing it is the door you are
choosing. Then set your master password, three or more words as the
app teaches, and the vault is yours.</p>
<p>This link is yours for a day. If it runs out, or anything on this
road fails, write to
<a href="mailto:codexofrealityshop@gmail.com">codexofrealityshop@gmail.com</a>
with the name your payment stands under, and the download will be
sent to you by hand.</p>
`);
}
