/* The Sunday Letter's function face (Nov 30, 2026;
 * the unsubscribe road added Dec 1, 2026).
 *
 * POST { email } subscribes one address to the Sunday
 * Letter: stored at the door (the Atlas store in
 * production; the double only when ACCOUNTS_STORE=
 * double, forbidden in production by the deployment
 * checklist) and confirmed by one letter through the
 * door's mailer. GET answers the seat's standing in
 * plain words — never the list: no address is ever
 * read back through this face.
 *
 * GET ?u=<token> is the one-click way off the list —
 * the link every letter carries. The token names one
 * address and opens no other road (lib/sunday-letter-
 * send-core.mjs); a token that does not verify is
 * refused plainly and takes nothing off.
 *
 * The weekly SEND is its own scheduled face
 * (sunday-letter-send.mjs); its copy reaches it only
 * as Aaron's approved words, committed to the letter
 * record — never composed by any function here.
 */

import { subscribeSundayLetter } from "./lib/sunday-letter-core.mjs";
import { unsubscribeSundayLetter } from "./lib/sunday-letter-send-core.mjs";

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status, headers: { "content-type": "application/json" },
  });
}

function plain(status, words) {
  return new Response(words, {
    status, headers: { "content-type": "text/plain; charset=utf-8" },
  });
}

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

export default async function handler(req) {
  if (req.method === "GET") {
    const token = new URL(req.url).searchParams.get("u");
    if (token) {
      let store = null;
      try {
        store = await createStore();
      } catch {
        store = null; /* the core answers store-unconfigured */
      }
      const result = await unsubscribeSundayLetter({
        env: process.env, store, token,
        atIso: new Date().toISOString(),
      });
      if (result.ok) {
        return plain(200,
          "You are off the list. This address will not receive "
          + "the Sunday Letter again.\n\nIf this was a mistake, "
          + "join again on the shop page at codexofreality.org "
          + "— or write to codexofrealityshop@gmail.com — and "
          + "the name stands on the list once more.\n");
      }
      if (result.reason === "not-on-list") {
        return plain(200,
          "This address does not stand on the Sunday Letter's "
          + "list — there is nothing to take off, and nothing "
          + "will be sent to it.\n");
      }
      return plain(403,
        "This link does not open the way off the list. The "
        + "whole link, exactly as it arrived in your letter, "
        + "is the one that works — or write to "
        + "codexofrealityshop@gmail.com and the address comes "
        + "off by hand.\n");
    }
    return json({
      ok: true,
      seat: "sunday-letter",
      words: "The Sunday Letter's list stands here. POST an "
        + "email address to stand on it; the list itself is "
        + "never read back through this door.",
    });
  }
  if (req.method !== "POST") return json({ ok: false }, 405);

  let body = null;
  try { body = JSON.parse(await req.text()); } catch { body = null; }
  if (!body || typeof body.email !== "string") {
    return json({ ok: false, reason: "email-shape",
      words: "That does not read as an email address — check "
        + "it and try again. Nothing was stored." }, 400);
  }

  let store = null;
  try {
    store = await createStore();
  } catch {
    store = null; /* the core answers store-unconfigured */
  }
  const result = await subscribeSundayLetter({
    env: process.env, store, transport: mailerTransport,
    email: body.email, atIso: new Date().toISOString(),
    source: "shop-page",
  });
  return json(result, result.ok ? 200 : 400);
}
