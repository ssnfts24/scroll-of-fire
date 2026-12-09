# The Worker at the seam — SPATT hosted shops on sellers' own names

**What this is.** When a SPATT seller's page stands under their own
name (`www.mariasbakery.com` instead of
`codexofreality.org/spatt/marias-bakery`), Cloudflare for SaaS carries
the name, and this Worker is the fallback origin at the seam: it reads
the arriving name, looks the shop up in the `HOSTNAMES` keeping
(hostname → shop slug, written by the house's attach road), and fetches
the standing serve road by its house address, returning that page under
the seller's name. The design is Namesake's paper
(`~/workspace/your_files/spatt-own-name-domain-road-2026-12-09.md`,
Part Two §3); the code is `worker.mjs`, proven by the site suite
against a fake keeping and a fake fetch — **no live Cloudflare call is
claimed by this build**. The account, the token, and the first live
attach are Aaron's sitting: the same Cloudflare sitting the Commons
already waits on (setup walkthrough §G, steps 11–12).

**The honest shape of a name.** The served address is `www.<name>`:
apex proxying is an Enterprise-only road, so the bare name lives in
its own zone in the account and redirects to its www (the attach road
writes the redirect and the record that stands the bare name up).
Email forwarding lives in that same zone, free, forwarding only — a
reply goes out from the seller's real inbox under that inbox's
address, and the walk says so.

## The sitting (Aaron's hand, one value at a time)

1. The Cloudflare account stands on the shop email (walkthrough §G).
2. In the account: Workers & Pages → KV → create a namespace named
   `spatt-hostnames`. Note its id.
3. Copy `wrangler.toml.example` to `wrangler.toml`; fill the namespace
   id. Deploy this Worker (`wrangler deploy` from this folder, or the
   account's own upload road).
4. On the house zone (`codexofreality.org`): Cloudflare for SaaS →
   Custom Hostnames → set the fallback origin to this Worker,
   following Cloudflare's own "Workers as fallback origin" road for
   the SaaS product. Turn the product on (a payment method on the
   account is asked for here; the first 100 hostnames are included,
   each further one $0.10 a month as published).
5. In Netlify Production, by Aaron's hand, one value at a time:
   `CLOUDFLARE_API_TOKEN` (a token that can edit the house zone, the
   names' zones, and the KV namespace), `CLOUDFLARE_ACCOUNT_ID`,
   `CLOUDFLARE_ZONE_ID` (the house zone), and
   `CLOUDFLARE_KV_NAMESPACE_ID` (step 2's id). No value ever passes
   through chat or stands in a file.

From there the attach road (the `spatt-names` function's `attach`
action) does the rest per name: the custom hostname, the certificate
watch, the KV keeping, the bare name's zone, redirect, and forwarding.

## What the Worker never does

It never serves a name the keeping does not hold (a plain not-found),
never touches the house's own names (they are refused at the gate and
never enter the keeping), and never alters a byte of the page it
carries — the body served is the serve road's own, trust block and
all.
