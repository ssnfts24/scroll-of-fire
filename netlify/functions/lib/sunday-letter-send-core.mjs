/*
 * The Sunday Letter's SEND — the weekly half (Dec 1, 2026).
 *
 * The signup core (sunday-letter-core.mjs) keeps the
 * list; this core sends to it, once a week, and only
 * ever words Aaron has approved. The design is lawful
 * by construction:
 *
 * - THE FUNCTION NEVER COMPOSES. The letter it sends
 *   is read from the approved-letter record — a data
 *   file in this repo (docs/data/sunday-letter-
 *   current.json) whose subject and text enter ONLY
 *   by a commit made after Aaron approves the exact
 *   words in chat, the way he approves any post. This
 *   file holds no letter copy, drafts nothing, and
 *   improvises nothing.
 * - NO LETTER FOR THIS WEEK, NO SEND. The record
 *   names the Sunday it is approved for (its Pacific
 *   date). A run whose week the record does not name
 *   — or with no complete record standing — sends
 *   NOTHING and writes a dry report to the run ledger:
 *   the subscriber count, the week key, the reason.
 * - ONE SEND PER WEEK, PER ADDRESS. A subscriber the
 *   letter reaches is marked with the week key
 *   (lastLetterWeek) in the letter's own store. A
 *   re-run skips every marked address — it can only
 *   ever retry the ones a failure left unmarked.
 * - THE WAY OFF RIDES EVERY LETTER. Each letter
 *   carries the subscriber's own one-click
 *   unsubscribe link: the letter's own seat on the
 *   site's origin, carrying an HMAC token in the
 *   calendar token's pattern (prefix sun1), signed
 *   under ACCOUNTS_EMAIL_WEBHOOK_SECRET — a secret
 *   already standing for the door's mail; NO new
 *   environment variable. Unsubscribes are recorded
 *   on the subscriber's own document (unsubscribedAt)
 *   and honoured before every send.
 * - FAILURES STAND ALONE. One address's failure is a
 *   named count in the run's report; it neither stops
 *   the run nor marks the address sent.
 *
 * Sends go through the door's mailer under its named
 * purpose "codex-sunday-letter" (the mailer core's
 * SUNDAY_SEND_PURPOSE), whose fence requires the
 * unsubscribe link this core builds.
 */

import { createHmac, timingSafeEqual } from "node:crypto";

import { normaliseSubscriberEmail } from "./sunday-letter-core.mjs";

export const SUNDAY_SEND_PURPOSE = "codex-sunday-letter";

const MAILER_ENV = {
  webhook: "ACCOUNTS_EMAIL_WEBHOOK",
  webhookSecret: "ACCOUNTS_EMAIL_WEBHOOK_SECRET",
};

const SITE_ORIGIN_DEFAULT = "https://codexofreality.org";
const LETTER_PATH = "/.netlify/functions/sunday-letter";

/* ============================================================
 * THE UNSUBSCRIBE TOKEN — the calendar token's pattern
 * (lib/shop-core.mjs), at the letter's own prefix and
 * the door's mailer secret. It names one address and
 * opens exactly one road: that address off the list.
 * It carries no expiry — the way off a list a person
 * joined should not rot — and what ends it is the
 * secret turning, never a clock.
 * ============================================================ */

const TOKEN_PREFIX = "sun1";

function tokenSignature(secret, body) {
  return createHmac("sha256", secret)
    .update(`${TOKEN_PREFIX}.${body}`).digest("base64url");
}

/** Mints one address's unsubscribe token. Fails
 *  closed: with the secret unset there is nothing
 *  honest to sign with, and no token is made. */
export function createUnsubscribeToken(env, { email }) {
  const secret = env[MAILER_ENV.webhookSecret];
  if (typeof secret !== "string" || secret.length === 0) {
    return { ok: false, reason: "unsubscribe-signing-not-set" };
  }
  const address = normaliseSubscriberEmail(email);
  if (!address) return { ok: false, reason: "token-shape" };
  const body = Buffer.from(
    JSON.stringify({ v: 1, email: address }), "utf8",
  ).toString("base64url");
  return { ok: true, token: `${TOKEN_PREFIX}.${body}.${tokenSignature(secret, body)}` };
}

/** Reads an unsubscribe token back. Every failure —
 *  bad shape, a turned secret, one altered character —
 *  is the same plain refusal; the seat learns nothing
 *  about which part failed. */
export function verifyUnsubscribeToken(env, token) {
  const secret = env[MAILER_ENV.webhookSecret];
  if (typeof secret !== "string" || secret.length === 0) {
    return { ok: false, reason: "unsubscribe-signing-not-set" };
  }
  if (typeof token !== "string") return { ok: false, reason: "token-refused" };
  const parts = token.split(".");
  if (parts.length !== 3 || parts[0] !== TOKEN_PREFIX) {
    return { ok: false, reason: "token-refused" };
  }
  const expected = Buffer.from(tokenSignature(secret, parts[1]));
  const given = Buffer.from(parts[2]);
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) {
    return { ok: false, reason: "token-refused" };
  }
  let payload = null;
  try {
    payload = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8"));
  } catch { payload = null; }
  const address = payload && payload.v === 1
    ? normaliseSubscriberEmail(payload.email) : null;
  if (!address) return { ok: false, reason: "token-refused" };
  return { ok: true, email: address };
}

/** The link one address's letter carries: the
 *  letter's own seat on the site's origin, the token
 *  its only key. */
export function buildUnsubscribeLink({ env, token }) {
  const origin = (env && env.SITE_URL) || SITE_ORIGIN_DEFAULT;
  return `${origin}${LETTER_PATH}?u=${token}`;
}

/* ============================================================
 * THE WEEK KEY — the run's Sunday, by Pacific date.
 * The schedule fires Sunday 16:00 UTC, which is Sunday
 * morning in America/Los_Angeles in both its seasons
 * (8:00 PST, 9:00 PDT); the Pacific date of the run is
 * the Sunday the letter must name.
 * ============================================================ */

export function pacificWeekKey(now) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Los_Angeles",
    year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(now);
  const byType = {};
  for (const part of parts) byType[part.type] = part.value;
  return `${byType.year}-${byType.month}-${byType.day}`;
}

/* ============================================================
 * THE APPROVED-LETTER RECORD — read, never written,
 * here. The record stands at docs/data/sunday-letter-
 * current.json and enters the tree only by commit.
 * A complete record: { week, subject, text,
 * approvedAt }. Anything less is no letter.
 * ============================================================ */

export function readApprovedLetter(record, weekKey) {
  if (!record || typeof record !== "object" || Array.isArray(record)) {
    return { ok: false, reason: "no-approved-letter" };
  }
  const { week, subject, text } = record;
  if (typeof subject !== "string" || subject.length === 0
      || subject.length > 200 || /[\r\n]/.test(subject)
      || typeof text !== "string" || text.length === 0
      || text.length > 20000
      || typeof week !== "string" || week.length === 0) {
    return { ok: false, reason: "no-approved-letter" };
  }
  if (week !== weekKey) {
    return { ok: false, reason: "letter-week-mismatch", letterWeek: week };
  }
  return {
    ok: true, week, subject, text,
    approvedAt: typeof record.approvedAt === "string"
      ? record.approvedAt : null,
  };
}

/* ============================================================
 * THE SEND
 * ============================================================ */

/** Hands one letter to the door's mailer, through the
 *  injected transport — the signup core's delivery
 *  pattern, at the send's own purpose. */
async function sendOneLetter({ env, transport, email, letter }) {
  const webhook = env[MAILER_ENV.webhook];
  if (typeof webhook !== "string" || webhook.length === 0) {
    return { ok: false, reason: "no-mailer" };
  }
  const minted = createUnsubscribeToken(env, { email });
  if (!minted.ok) return { ok: false, reason: minted.reason };
  const headers = { "content-type": "application/json" };
  const webhookSecret = env[MAILER_ENV.webhookSecret];
  if (typeof webhookSecret === "string" && webhookSecret.length > 0) {
    headers["x-codex-mailer-secret"] = webhookSecret;
  }
  let res = null;
  try {
    res = await transport(webhook, {
      method: "POST",
      headers,
      body: JSON.stringify({
        email,
        purpose: SUNDAY_SEND_PURPOSE,
        subject: letter.subject,
        text: letter.text,
        unsubscribeLink: buildUnsubscribeLink({ env, token: minted.token }),
      }),
    });
  } catch {
    return { ok: false, reason: "mailer-unreachable" };
  }
  if (!res || res.status !== 200) {
    return { ok: false, reason: "mailer-refused" };
  }
  return { ok: true };
}

/**
 * Runs one weekly send. The store, transport, letter
 * record, and clock are injected; the outcome is a
 * named report, also written to the run ledger
 * (store.putRun) whenever a store stands. A run with
 * no approved letter for its week sends nothing and
 * reports dry — by design, not by failure.
 */
export async function runSundayLetterSend({
  env, store, transport, letterRecord, now,
}) {
  const at = now instanceof Date ? now : new Date();
  const weekKey = pacificWeekKey(at);
  const base = {
    weekKey, at: at.toISOString(),
    subscribers: 0, sent: 0, failed: 0,
    skippedUnsubscribed: 0, skippedAlreadySent: 0,
    failures: [],
  };
  if (!store) {
    return { ...base, outcome: "store-unconfigured",
      reason: "store-unconfigured" };
  }
  const list = await store.list();
  base.subscribers = list.length;
  base.skippedUnsubscribed =
    list.filter((r) => r && r.unsubscribedAt).length;

  const letter = readApprovedLetter(letterRecord, weekKey);
  if (!letter.ok) {
    const report = { ...base, outcome: "no-letter", reason: letter.reason,
      ...(letter.letterWeek ? { letterWeek: letter.letterWeek } : {}) };
    await store.putRun(report);
    return report;
  }

  const ordered = [...list].sort((a, b) =>
    String(a.email).localeCompare(String(b.email)));
  for (const record of ordered) {
    if (!record || typeof record.email !== "string") continue;
    if (record.unsubscribedAt) continue; /* counted above */
    if (record.lastLetterWeek === weekKey) {
      base.skippedAlreadySent += 1;
      continue;
    }
    const sent = await sendOneLetter({
      env, transport, email: record.email, letter,
    });
    if (sent.ok) {
      await store.patch(record.email, {
        lastLetterWeek: weekKey, lastLetterAt: at.toISOString(),
      });
      base.sent += 1;
    } else {
      base.failed += 1;
      base.failures.push({ email: record.email, reason: sent.reason });
    }
  }
  const report = { ...base, outcome: "sent", reason: null,
    subject: letter.subject, approvedAt: letter.approvedAt };
  await store.putRun(report);
  return report;
}

/**
 * Takes one address off the list, by its token. The
 * leaving is recorded on the address's own document;
 * the document stands (a return is a fresh signup's
 * business, answered by the signup road as it
 * answers). Idempotent: an address already off the
 * list is answered as off the list.
 */
export async function unsubscribeSundayLetter({ env, store, token, atIso }) {
  const verdict = verifyUnsubscribeToken(env, token);
  if (!verdict.ok) return { ok: false, reason: verdict.reason };
  if (!store) return { ok: false, reason: "store-unconfigured" };
  const standing = await store.get(verdict.email);
  if (!standing) return { ok: false, reason: "not-on-list" };
  if (standing.unsubscribedAt) {
    return { ok: true, already: true, email: verdict.email };
  }
  await store.patch(verdict.email, {
    unsubscribedAt: atIso || new Date().toISOString(),
  });
  return { ok: true, already: false, email: verdict.email };
}
