/*
 * The Sunday Letter's core — signup only (Nov 30, 2026).
 *
 * "One true line a week — the week's days, and what's
 * new on the shelf." This core keeps the LIST: an email
 * address, the day it stood, and where it signed up.
 * Subscribing stores the address at the door (the
 * store implementations beside this file — Atlas for
 * production, the double for proofs) and sends ONE
 * confirmation letter through the door's mailer, under
 * its own named purpose (the mailer core's
 * SUNDAY_PURPOSE, "codex-sunday-letter-confirmation").
 *
 * THE WEEKLY SEND DOES NOT EXIST HERE. There is no
 * send road in this file and no list-reading road at
 * all: the letter's copy needs Aaron's approval like
 * any post, and when the send is built it will be its
 * own piece, with its own proof. What stands here is
 * signup + storage + confirmation, and nothing else.
 *
 * An address already standing is answered plainly —
 * already on the list — and is NOT written twice and
 * NOT sent a second confirmation. A confirmation that
 * fails to send leaves the subscription standing and
 * says so: the list holds the name; the letter is owed.
 */

const EMAIL_SHAPE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export const SUNDAY_LETTER_PURPOSE = "codex-sunday-letter-confirmation";

const MAILER_ENV = {
  webhook: "ACCOUNTS_EMAIL_WEBHOOK",
  webhookSecret: "ACCOUNTS_EMAIL_WEBHOOK_SECRET",
};

export function normaliseSubscriberEmail(raw) {
  if (typeof raw !== "string") return null;
  const email = raw.trim().toLowerCase();
  return EMAIL_SHAPE.test(email) ? email : null;
}

/**
 * Hands the confirmation letter to the door's mailer,
 * through the injected transport — the shop core's
 * delivery pattern, at the letter's own purpose.
 */
export async function sendSundayConfirmation({ env, transport, email }) {
  const webhook = env[MAILER_ENV.webhook];
  if (typeof webhook !== "string" || webhook.length === 0) {
    return { ok: false, confirmation: "owed", reason: "no-mailer" };
  }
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
      body: JSON.stringify({ email, purpose: SUNDAY_LETTER_PURPOSE }),
    });
  } catch {
    return { ok: false, confirmation: "owed", reason: "mailer-unreachable" };
  }
  if (!res || res.status !== 200) {
    return { ok: false, confirmation: "owed", reason: "mailer-refused" };
  }
  return { ok: true, confirmation: "sent" };
}

/**
 * Subscribes one address. The store is injected
 * ({ get(email), put(record) }); the transport is
 * injected; every outcome is a named result with the
 * words the page shows.
 */
export async function subscribeSundayLetter({
  env, store, transport, email, atIso, source,
}) {
  const address = normaliseSubscriberEmail(email);
  if (!address) {
    return { ok: false, reason: "email-shape",
      words: "That does not read as an email address — check "
        + "it and try again. Nothing was stored." };
  }
  if (!store) {
    return { ok: false, reason: "store-unconfigured",
      words: "The letter's list is not standing yet — nothing "
        + "was stored. Write to the forge instead, and ask to "
        + "be put on the list by hand." };
  }
  const standing = await store.get(address);
  if (standing) {
    return { ok: true, already: true, confirmation: "already-sent",
      words: "That address already stands on the list — the "
        + "letter will find you. Nothing was written twice." };
  }
  await store.put({
    email: address,
    subscribedAt: atIso || "",
    source: source || "shop-page",
  });
  const sent = await sendSundayConfirmation({
    env, transport, email: address,
  });
  if (!sent.ok) {
    return { ok: true, already: false, confirmation: "owed",
      reason: sent.reason,
      words: "You are on the list. The confirmation letter "
        + "did not go out just now — the list holds your name "
        + "either way, and the letter is owed, not lost." };
  }
  return { ok: true, already: false, confirmation: "sent",
    words: "You are on the list — the confirmation letter is "
      + "on its way. One true line a week, when the send is "
      + "ready and Aaron has read it." };
}
