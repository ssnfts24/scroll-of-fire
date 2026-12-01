/*
 * The Sunday Letter's signup road — Nov 30, 2026
 * (Amendment 1, item 6).
 *
 * Signup + storage + confirmation ONLY — the weekly
 * send does not exist, and nothing here builds it.
 * Proven with the double store and the real mailer
 * face standing on its double transport:
 *  - a new address is stored once, with its day and
 *    its source, and exactly one confirmation letter
 *    goes out under the letter's own mailer purpose;
 *  - an address already standing is answered plainly
 *    and is neither rewritten nor re-sent;
 *  - a misshapen address stores nothing and sends
 *    nothing;
 *  - a mailer that cannot send leaves the subscription
 *    standing, with the confirmation named as owed;
 *  - the mailer's fence takes the Sunday purpose as an
 *    email and nothing else — a link on it is refused
 *    by the shape of the branch itself.
 */

import { test } from "node:test";
import assert from "node:assert/strict";

import {
  subscribeSundayLetter,
} from "../netlify/functions/lib/sunday-letter-core.mjs";
import {
  createSundayLetterDoubleStore,
} from "../netlify/functions/lib/sunday-letter-store-double.mjs";
import {
  SUNDAY_PURPOSE, composeSundayLetterMessage, validateDelivery,
} from "../netlify/functions/lib/accounts-mailer-core.mjs";
import {
  clearDoubleOutbox, doubleOutbox,
} from "../netlify/functions/lib/accounts-mailer-transport-double.mjs";
import mailerHandler from "../netlify/functions/accounts-mailer.mjs";

const ENV = {
  ACCOUNTS_EMAIL_WEBHOOK:
    "https://codexofreality.org/.netlify/functions/accounts-mailer",
  ACCOUNTS_EMAIL_WEBHOOK_SECRET: "mailer-secret-double",
};

async function withMailerFace(fn) {
  const names = [
    "ACCOUNTS_MAILER_TRANSPORT", "ACCOUNTS_EMAIL_WEBHOOK_SECRET",
    "ACCOUNTS_EMAIL_WEBHOOK", "SITE_URL",
  ];
  const saved = {};
  for (const name of names) saved[name] = process.env[name];
  process.env.ACCOUNTS_MAILER_TRANSPORT = "double";
  process.env.ACCOUNTS_EMAIL_WEBHOOK_SECRET =
    ENV.ACCOUNTS_EMAIL_WEBHOOK_SECRET;
  process.env.ACCOUNTS_EMAIL_WEBHOOK = ENV.ACCOUNTS_EMAIL_WEBHOOK;
  delete process.env.SITE_URL;
  clearDoubleOutbox();
  try {
    return await fn();
  } finally {
    for (const name of names) {
      if (saved[name] === undefined) delete process.env[name];
      else process.env[name] = saved[name];
    }
  }
}

async function mailerFaceTransport(url, init) {
  const res = await mailerHandler(new Request(url, init));
  return { status: res.status };
}

test("a new address is stored once and confirmed once", async () => {
  await withMailerFace(async () => {
    const store = createSundayLetterDoubleStore();
    const result = await subscribeSundayLetter({
      env: ENV, store, transport: mailerFaceTransport,
      email: "  Reader@Example.com ",
      atIso: "2026-11-30T00:00:00.000Z", source: "shop-page",
    });
    assert.equal(result.ok, true);
    assert.equal(result.confirmation, "sent");
    const held = await store.get("reader@example.com");
    assert.deepEqual(held, {
      email: "reader@example.com",
      subscribedAt: "2026-11-30T00:00:00.000Z",
      source: "shop-page",
    });
    const out = doubleOutbox();
    assert.equal(out.length, 1);
    assert.equal(out[0].to, "reader@example.com");
    assert.match(out[0].subject, /Sunday Letter/);

    const again = await subscribeSundayLetter({
      env: ENV, store, transport: mailerFaceTransport,
      email: "reader@example.com",
      atIso: "2026-12-01T00:00:00.000Z", source: "shop-page",
    });
    assert.equal(again.ok, true);
    assert.equal(again.already, true);
    assert.equal(doubleOutbox().length, 1, "no second confirmation");
    assert.equal((await store.get("reader@example.com")).subscribedAt,
      "2026-11-30T00:00:00.000Z", "the first standing is kept");
  });
});

test("a misshapen address stores nothing and sends nothing", async () => {
  await withMailerFace(async () => {
    const store = createSundayLetterDoubleStore();
    const result = await subscribeSundayLetter({
      env: ENV, store, transport: mailerFaceTransport,
      email: "not-an-address", atIso: "2026-11-30T00:00:00.000Z",
    });
    assert.equal(result.ok, false);
    assert.equal(result.reason, "email-shape");
    assert.equal(await store.get("not-an-address"), null);
    assert.equal(doubleOutbox().length, 0);
  });
});

test("an unsendable confirmation leaves the name standing, owed and named", async () => {
  const store = createSundayLetterDoubleStore();
  const result = await subscribeSundayLetter({
    env: {}, store,
    transport: async () => ({ status: 502 }),
    email: "owed@example.com", atIso: "2026-11-30T00:00:00.000Z",
  });
  assert.equal(result.ok, true);
  assert.equal(result.confirmation, "owed");
  assert.ok(await store.get("owed@example.com"));
});

test("the mailer fence takes the Sunday purpose as an email, nothing else", () => {
  const good = validateDelivery({
    email: "Reader@Example.com", purpose: SUNDAY_PURPOSE,
  });
  assert.equal(good.ok, true);
  assert.equal(good.email, "reader@example.com");
  const letter = composeSundayLetterMessage(good, { from: "door@example.com" });
  assert.match(letter.subject, /Sunday Letter/);
  assert.ok(letter.text.includes("codexofrealityshop@gmail.com"),
    "the way off the list is named in the letter");
});
