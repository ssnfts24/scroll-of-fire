/* The Sunday Letter's function face (Nov 30, 2026).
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
 * Signup + storage + confirmation only. The weekly
 * send does not exist; when it is built, its copy
 * passes Aaron's exact-text approval like any post.
 */

import { subscribeSundayLetter } from "./lib/sunday-letter-core.mjs";

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status, headers: { "content-type": "application/json" },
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
