/*
 * The Sunday Letter's SEND — Dec 1, 2026.
 *
 * The weekly half, proven with the double store and
 * the real mailer face standing on its double
 * transport, end to end:
 *  - no approved letter for the week (none standing,
 *    an empty record, a letter naming another week)
 *    sends NOTHING and leaves a dry report in the run
 *    ledger — subscriber count, week key, reason;
 *  - an approved letter reaches every standing
 *    subscriber exactly once, each with their own
 *    one-click unsubscribe link, and marks them with
 *    the week key;
 *  - a duplicate run sends nothing more, and a run
 *    after a failure retries only the failed address;
 *  - an unsubscribed address is excluded, the token
 *    that took it off verifies, a forged one does not;
 *  - the mailer's fence takes the send purpose only
 *    with its fenced unsubscribe link;
 *  - an address that left and joins again is welcomed
 *    back and receives the letter.
 *
 * The letter in these proofs is placeholder text,
 * labelled as such — never plausible letter copy.
 * Aaron's letters enter only as his approved words,
 * committed to docs/data/sunday-letter-current.json.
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
  runSundayLetterSend, unsubscribeSundayLetter,
  createUnsubscribeToken, verifyUnsubscribeToken,
  pacificWeekKey,
} from "../netlify/functions/lib/sunday-letter-send-core.mjs";
import {
  SUNDAY_SEND_PURPOSE, validateDelivery, composeSundaySendMessage,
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

/* Sunday Dec 6, 2026, 16:00 UTC — 8:00 that morning
 * in America/Los_Angeles. The run's week key is the
 * Pacific date: 2026-12-06. */
const RUN_AT = new Date("2026-12-06T16:00:00.000Z");
const WEEK = "2026-12-06";

const LETTER = {
  week: WEEK,
  subject: "TEST LETTER SUBJECT — NOT A REAL LETTER",
  text: "Test letter body. These are placeholder words "
    + "for the send proof, not a real Sunday Letter.",
  approvedAt: "2026-12-01T00:00:00.000Z",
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

async function seed(store, email, extra) {
  await store.put({
    email, subscribedAt: "2026-11-30T00:00:00.000Z", source: "shop-page",
  });
  if (extra) await store.patch(email, extra);
}

test("the week key is the run's Pacific Sunday date", () => {
  assert.equal(pacificWeekKey(RUN_AT), WEEK);
  assert.equal(pacificWeekKey(new Date("2026-07-05T16:00:00.000Z")),
    "2026-07-05", "summer: 16:00 UTC is 9:00 PDT, the same date");
  assert.equal(pacificWeekKey(new Date("2026-12-06T07:30:00.000Z")),
    "2026-12-05", "before Pacific midnight it is still Saturday there");
});

test("no approved letter: nothing is sent, the dry report stands", async () => {
  await withMailerFace(async () => {
    const store = createSundayLetterDoubleStore();
    await seed(store, "one@example.com");
    await seed(store, "gone@example.com",
      { unsubscribedAt: "2026-12-02T00:00:00.000Z" });

    for (const [letterRecord, reason] of [
      [null, "no-approved-letter"],
      [{ week: null, subject: null, text: null, approvedAt: null },
        "no-approved-letter"],
      [{ ...LETTER, week: "2026-12-13" }, "letter-week-mismatch"],
    ]) {
      const report = await runSundayLetterSend({
        env: ENV, store, transport: mailerFaceTransport,
        letterRecord, now: RUN_AT,
      });
      assert.equal(report.outcome, "no-letter");
      assert.equal(report.reason, reason);
      assert.equal(report.weekKey, WEEK);
      assert.equal(report.subscribers, 2);
      assert.equal(report.sent, 0);
      assert.equal(doubleOutbox().length, 0, "nothing travelled");
      const held = await store.getRun(WEEK);
      assert.equal(held.outcome, "no-letter");
      assert.equal(held.reason, reason);
    }
  });
});

test("an approved letter reaches each standing subscriber exactly once", async () => {
  await withMailerFace(async () => {
    const store = createSundayLetterDoubleStore();
    await seed(store, "ana@example.com");
    await seed(store, "bo@example.com");
    await seed(store, "gone@example.com",
      { unsubscribedAt: "2026-12-02T00:00:00.000Z" });

    const report = await runSundayLetterSend({
      env: ENV, store, transport: mailerFaceTransport,
      letterRecord: LETTER, now: RUN_AT,
    });
    assert.equal(report.outcome, "sent");
    assert.equal(report.sent, 2);
    assert.equal(report.failed, 0);
    assert.equal(report.skippedUnsubscribed, 1);

    const out = doubleOutbox();
    assert.equal(out.length, 2);
    assert.deepEqual(out.map((m) => m.to).sort(),
      ["ana@example.com", "bo@example.com"]);
    for (const message of out) {
      assert.equal(message.subject, LETTER.subject);
      assert.ok(message.text.startsWith(LETTER.text),
        "the letter's words travel exactly as approved");
      const link = message.text.match(
        /https:\/\/codexofreality\.org\/\.netlify\/functions\/sunday-letter\?u=(\S+)/);
      assert.ok(link, "every letter carries its unsubscribe link");
      const verdict = verifyUnsubscribeToken(ENV, link[1]);
      assert.equal(verdict.ok, true);
      assert.equal(verdict.email, message.to,
        "the link in a letter opens only its own address's way off");
    }
    assert.equal((await store.get("ana@example.com")).lastLetterWeek, WEEK);
    assert.equal((await store.get("bo@example.com")).lastLetterWeek, WEEK);
    assert.equal((await store.get("gone@example.com")).lastLetterWeek,
      undefined, "the unsubscribed are never marked sent");
  });
});

test("a duplicate run sends nothing more; a failure alone is retried", async () => {
  await withMailerFace(async () => {
    const store = createSundayLetterDoubleStore();
    await seed(store, "ana@example.com");
    await seed(store, "bad@example.com");

    const flaky = async (url, init) => {
      const body = JSON.parse(init.body);
      if (body.email === "bad@example.com") return { status: 502 };
      return mailerFaceTransport(url, init);
    };
    const first = await runSundayLetterSend({
      env: ENV, store, transport: flaky,
      letterRecord: LETTER, now: RUN_AT,
    });
    assert.equal(first.sent, 1);
    assert.equal(first.failed, 1);
    assert.deepEqual(first.failures,
      [{ email: "bad@example.com", reason: "mailer-refused" }]);
    assert.equal(doubleOutbox().length, 1);

    const second = await runSundayLetterSend({
      env: ENV, store, transport: mailerFaceTransport,
      letterRecord: LETTER, now: RUN_AT,
    });
    assert.equal(second.sent, 1, "only the failed address is retried");
    assert.equal(second.skippedAlreadySent, 1);
    assert.equal(doubleOutbox().length, 2);

    const third = await runSundayLetterSend({
      env: ENV, store, transport: mailerFaceTransport,
      letterRecord: LETTER, now: RUN_AT,
    });
    assert.equal(third.sent, 0, "a duplicate run sends nothing");
    assert.equal(third.skippedAlreadySent, 2);
    assert.equal(doubleOutbox().length, 2);
  });
});

test("the token verifies, a forged one does not, the leaving is honoured", async () => {
  await withMailerFace(async () => {
    const store = createSundayLetterDoubleStore();
    await seed(store, "leaver@example.com");

    const minted = createUnsubscribeToken(ENV,
      { email: "Leaver@Example.com" });
    assert.equal(minted.ok, true);
    assert.equal(verifyUnsubscribeToken(ENV, minted.token).email,
      "leaver@example.com");

    const forged = minted.token.slice(0, -1)
      + (minted.token.endsWith("A") ? "B" : "A");
    assert.equal(verifyUnsubscribeToken(ENV, forged).ok, false);
    const refused = await unsubscribeSundayLetter({
      env: ENV, store, token: forged,
      atIso: "2026-12-03T00:00:00.000Z",
    });
    assert.equal(refused.ok, false);
    assert.equal((await store.get("leaver@example.com")).unsubscribedAt,
      undefined, "a forged token takes nothing off the list");

    const left = await unsubscribeSundayLetter({
      env: ENV, store, token: minted.token,
      atIso: "2026-12-03T00:00:00.000Z",
    });
    assert.equal(left.ok, true);
    assert.equal(left.already, false);
    assert.equal((await store.get("leaver@example.com")).unsubscribedAt,
      "2026-12-03T00:00:00.000Z");
    const again = await unsubscribeSundayLetter({
      env: ENV, store, token: minted.token,
      atIso: "2026-12-04T00:00:00.000Z",
    });
    assert.equal(again.ok, true);
    assert.equal(again.already, true, "leaving twice is answered plainly");

    const report = await runSundayLetterSend({
      env: ENV, store, transport: mailerFaceTransport,
      letterRecord: LETTER, now: RUN_AT,
    });
    assert.equal(report.sent, 0);
    assert.equal(report.skippedUnsubscribed, 1);
    assert.equal(doubleOutbox().length, 0);
  });
});

test("the mailer fence takes the send purpose only with its fenced link", () => {
  const good = {
    email: "Reader@Example.com", purpose: SUNDAY_SEND_PURPOSE,
    subject: "TEST LETTER SUBJECT — NOT A REAL LETTER",
    text: "Test letter body.",
    unsubscribeLink: "https://codexofreality.org/.netlify/functions/"
      + "sunday-letter?u=sun1.test.test",
  };
  const accepted = validateDelivery(good);
  assert.equal(accepted.ok, true);
  assert.equal(accepted.email, "reader@example.com");
  const message = composeSundaySendMessage(accepted,
    { from: "door@example.com" });
  assert.ok(message.text.startsWith("Test letter body."));
  assert.ok(message.text.includes(good.unsubscribeLink),
    "the composed letter carries the way off the list");

  assert.equal(validateDelivery({
    ...good, unsubscribeLink: "https://example.com/.netlify/functions/sunday-letter?u=x",
  }).reason, "link-refused", "a foreign origin is refused");
  assert.equal(validateDelivery({
    ...good, unsubscribeLink: "https://codexofreality.org/.netlify/functions/sunday-letter",
  }).reason, "link-refused", "no token, no letter");
  assert.equal(validateDelivery({
    ...good, subject: "Two\nlines",
  }).reason, "subject-shape", "a subject is one line");
  assert.equal(validateDelivery({
    ...good, text: "",
  }).reason, "text-shape", "an empty letter is no letter");
});

test("a return: an address that left and joins again receives the letter", async () => {
  await withMailerFace(async () => {
    const store = createSundayLetterDoubleStore();
    const joined = await subscribeSundayLetter({
      env: ENV, store, transport: mailerFaceTransport,
      email: "returner@example.com",
      atIso: "2026-11-30T00:00:00.000Z", source: "shop-page",
    });
    assert.equal(joined.ok, true);

    const minted = createUnsubscribeToken(ENV,
      { email: "returner@example.com" });
    await unsubscribeSundayLetter({
      env: ENV, store, token: minted.token,
      atIso: "2026-12-02T00:00:00.000Z",
    });
    assert.ok((await store.get("returner@example.com")).unsubscribedAt);

    const back = await subscribeSundayLetter({
      env: ENV, store, transport: mailerFaceTransport,
      email: "returner@example.com",
      atIso: "2026-12-03T00:00:00.000Z", source: "shop-page",
    });
    assert.equal(back.ok, true);
    assert.equal(back.returned, true);
    assert.ok(!(await store.get("returner@example.com")).unsubscribedAt,
      "the leaving is cleared by the return");

    clearDoubleOutbox();
    const report = await runSundayLetterSend({
      env: ENV, store, transport: mailerFaceTransport,
      letterRecord: LETTER, now: RUN_AT,
    });
    assert.equal(report.sent, 1);
    assert.equal(doubleOutbox()[0].to, "returner@example.com");
  });
});
