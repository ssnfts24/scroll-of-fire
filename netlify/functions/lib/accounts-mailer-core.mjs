/*
 * The sign-in mailer — the door's missing half (Gate G,
 * Phase 3 completion; commissioned Nov 24, 2026, built
 * Nov 25, 2026 under Aaron's "Start all").
 *
 * The accounts seat (../accounts.mjs) delivers a magic
 * link by POSTing {email, link, purpose} to the HTTPS
 * endpoint named by ACCOUNTS_EMAIL_WEBHOOK. Until now
 * that endpoint did not exist: the checklist named it
 * "Aaron's mailer" and no mailer stood anywhere. This
 * core is that endpoint's brain, and
 * ../accounts-mailer.mjs is the endpoint itself — the
 * webhook Aaron points at the door's OWN function:
 *   ACCOUNTS_EMAIL_WEBHOOK =
 *     https://codexofreality.org/.netlify/functions/accounts-mailer
 *
 * THE FENCES THIS FILE CARRIES
 * - NAMED PURPOSES ONLY. The mailer sends the door's
 *   account mail and nothing else. It accepts exactly
 *   the purposes its callers send — the sign-in
 *   link, and (since Nov 30, 2026) the password reset
 *   code from the accounts seat, and the Pattern
 *   Calendar's download link from the shop, and
 *   (since Dec 1, 2026) the Sunday Letter itself from
 *   the letter's own scheduled send, and (since
 *   Dec 8, 2026) a SPATT shop suggestion from the
 *   hosted-shop gate — and
 *   anything else is refused by name. It is
 *   not a general mail relay, and it cannot be borrowed
 *   for any other sending.
 * - THE SUGGESTION IS THE KEEPER'S OWN MAIL. A SPATT
 *   shop suggestion is composed by the shop's Spark
 *   from the shop's own record and sent only after the
 *   shop's keeper read it and pressed send in the app;
 *   the gate reads the destination from its own keeping
 *   of the shop's record, never from the request. What
 *   the mailer fences here: the shop's name is one
 *   bounded line (no header rides on it), and the
 *   suggestion text is bounded — the same discipline
 *   as the Sunday Letter's subject and text.
 * - THE LINK IS FENCED. A sign-in delivery is accepted
 *   only when its link is an https URL on the site's own
 *   origin, on the account page, carrying a sign-in
 *   token. A calendar delivery is fenced the same way
 *   to its own seat: the download function's address on
 *   the site's origin, carrying a download token. An
 *   endpoint that mails arbitrary links
 *   under the keeper's own mail account would be a
 *   phishing machine; this one cannot be made to
 *   carry a stranger's link.
 * - THE CODE IS BARE. A reset delivery carries exactly
 *   a six-digit code and the account's email — no link,
 *   no text of the caller's choosing, nothing else a
 *   stranger could ride on.
 * - ADULTS ONLY, UPSTREAM AND HERE. Accounts exist
 *   only for keepers who confirmed they are adults
 *   (accounts-core refuses otherwise before a token
 *   exists at all). This mailer adds no path around
 *   that: no token, no link, no mail.
 * - FAIL CLOSED. With no transport configured the
 *   mailer answers "unconfigured" and sends nothing —
 *   the same posture as every seat at this door. It
 *   never pretends a delivery happened.
 * - NO CREDENTIAL IN THIS REPO. The real transport
 *   reads its service endpoint, key, and From address
 *   from environment NAMES only (see
 *   accounts-mailer-transport-https.mjs and
 *   ACCOUNTS-SETUP.md). No email credential exists in
 *   this house yet; Aaron provides the email service
 *   with his own hands.
 * - TWO PURSES. Sign-in mail is accounts plumbing,
 *   not talk: nothing here spends against the public
 *   door's $20/month ceiling, and the Guide seat's
 *   rulebook is untouched by this file.
 */

import { timingSafeEqual } from "node:crypto";

/* The purposes the door sends (accounts.mjs,
 * deliverMagicLink / deliverResetCode) and the one
 * the shop sends (shop-core's calendar delivery).
 * Anything else is refused. */
export const SIGNIN_PURPOSE = "spark-living-day-signin";
export const RESET_PURPOSE = "codex-password-reset";
export const CALENDAR_PURPOSE = "codex-calendar-delivery";
export const SUNDAY_PURPOSE = "codex-sunday-letter-confirmation";
export const SUNDAY_SEND_PURPOSE = "codex-sunday-letter";
export const SUGGESTION_PURPOSE = "spatt-shop-suggestion";

/* The download seat's path — the one address a
 * calendar delivery's link may name. */
export const CALENDAR_DOWNLOAD_PATH = "/.netlify/functions/calendar-download";

/* The Sunday Letter's own seat — the one address a
 * letter delivery's unsubscribe link may name. */
export const SUNDAY_LETTER_PATH = "/.netlify/functions/sunday-letter";

/* The header the accounts seat uses to prove a delivery
 * came from the door itself, when the shared secret is
 * set (ACCOUNTS_EMAIL_WEBHOOK_SECRET — one name, read
 * by both functions; Netlify environment is site-wide). */
export const MAILER_SECRET_HEADER = "x-codex-mailer-secret";

const EMAIL_SHAPE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

/* Checks a webhook delivery against the contract and
 * the fences. Returns the normalised delivery or a
 * refusal with a named reason — nothing is silently
 * dropped, and a refusal sends nothing. */
export function validateDelivery(payload, { siteUrl } = {}) {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return { ok: false, reason: "payload-shape" };
  }
  if (payload.purpose === RESET_PURPOSE) {
    // The reset delivery: an email and a bare six-digit
    // code, nothing else. No link is accepted on this
    // purpose — a code cannot be ridden anywhere.
    if (typeof payload.email !== "string" || !EMAIL_SHAPE.test(payload.email)) {
      return { ok: false, reason: "email-shape" };
    }
    if (typeof payload.code !== "string" || !/^\d{6}$/.test(payload.code)) {
      return { ok: false, reason: "code-shape" };
    }
    return {
      ok: true,
      email: payload.email.toLowerCase(),
      code: payload.code,
      purpose: payload.purpose,
    };
  }
  if (payload.purpose === CALENDAR_PURPOSE) {
    // The calendar delivery: an email and a download
    // link fenced to the download seat on the site's
    // own origin, carrying its token — the same fence
    // discipline as the sign-in link, at its own door.
    if (typeof payload.email !== "string" || !EMAIL_SHAPE.test(payload.email)) {
      return { ok: false, reason: "email-shape" };
    }
    if (typeof payload.link !== "string" || payload.link.length === 0) {
      return { ok: false, reason: "link-shape" };
    }
    let link;
    let base;
    try {
      link = new URL(payload.link);
      base = new URL(siteUrl || "https://codexofreality.org");
    } catch {
      return { ok: false, reason: "link-shape" };
    }
    if (link.protocol !== "https:" || link.origin !== base.origin
        || link.pathname !== CALENDAR_DOWNLOAD_PATH
        || !link.searchParams.get("token")) {
      return { ok: false, reason: "link-refused" };
    }
    /* A gift delivery names its sender, so the letter
     * can say "sent to you by" plainly. The name is an
     * email address or it is refused — no free text
     * rides this field. */
    if (payload.giftFrom !== undefined
        && (typeof payload.giftFrom !== "string"
          || !EMAIL_SHAPE.test(payload.giftFrom))) {
      return { ok: false, reason: "email-shape" };
    }
    /* A delivery may name WHICH calendar it carries, so
     * the letter names the bought year. One bounded
     * line, no header riding on it, or it is refused. */
    if (payload.calendarTitle !== undefined
        && (typeof payload.calendarTitle !== "string"
          || payload.calendarTitle.length === 0
          || payload.calendarTitle.length > 80
          || /[\r\n]/.test(payload.calendarTitle))) {
      return { ok: false, reason: "title-shape" };
    }
    return {
      ok: true,
      email: payload.email.toLowerCase(),
      link: payload.link,
      purpose: payload.purpose,
      ...(payload.giftFrom
        ? { giftFrom: payload.giftFrom.toLowerCase() } : {}),
      ...(payload.calendarTitle
        ? { calendarTitle: payload.calendarTitle } : {}),
    };
  }
  if (payload.purpose === SUGGESTION_PURPOSE) {
    // A SPATT shop suggestion: an email (the shop's own,
    // read by the gate from its keeping of the shop's
    // record), the shop's name as one bounded line, and
    // the suggestion text the keeper approved in the
    // app. No link rides this purpose, and no field
    // here can name a destination other than the email
    // the gate itself supplied.
    const email = typeof payload.email === "string" ? payload.email.trim() : "";
    if (!EMAIL_SHAPE.test(email)) {
      return { ok: false, reason: "email-shape" };
    }
    if (typeof payload.shop !== "string"
        || payload.shop.trim().length === 0 || payload.shop.length > 80
        || /[\r\n]/.test(payload.shop)) {
      return { ok: false, reason: "shop-shape" };
    }
    if (typeof payload.text !== "string"
        || payload.text.trim().length < 10 || payload.text.length > 1200) {
      return { ok: false, reason: "text-shape" };
    }
    return {
      ok: true,
      email: email.toLowerCase(),
      shop: payload.shop.trim(),
      text: payload.text.trim(),
      purpose: payload.purpose,
    };
  }
  if (payload.purpose === SUNDAY_SEND_PURPOSE) {
    // The Sunday Letter itself: an email, the letter's
    // subject and text, and its unsubscribe link. The
    // text is the one thing this purpose exists to
    // carry — and the fence stands at the repo door:
    // the only caller is the letter's own scheduled
    // send, which reads its words from the committed
    // approved-letter record and nowhere else (letter
    // text enters this repo only by Aaron's approved
    // commit — see lib/sunday-letter-send-core.mjs).
    // What the mailer itself fences here: the subject
    // is one bounded line (no header can be ridden on
    // it), the text is bounded, and the unsubscribe
    // link is fenced exactly as the calendar's link
    // is — the letter's own seat on the site's origin,
    // carrying its token — so no letter can be sent
    // without its way off the list, and no foreign
    // link can ride in its place.
    if (typeof payload.email !== "string" || !EMAIL_SHAPE.test(payload.email)) {
      return { ok: false, reason: "email-shape" };
    }
    if (typeof payload.subject !== "string"
        || payload.subject.length === 0 || payload.subject.length > 200
        || /[\r\n]/.test(payload.subject)) {
      return { ok: false, reason: "subject-shape" };
    }
    if (typeof payload.text !== "string"
        || payload.text.length === 0 || payload.text.length > 20000) {
      return { ok: false, reason: "text-shape" };
    }
    if (typeof payload.unsubscribeLink !== "string"
        || payload.unsubscribeLink.length === 0) {
      return { ok: false, reason: "link-shape" };
    }
    let link;
    let base;
    try {
      link = new URL(payload.unsubscribeLink);
      base = new URL(siteUrl || "https://codexofreality.org");
    } catch {
      return { ok: false, reason: "link-shape" };
    }
    if (link.protocol !== "https:" || link.origin !== base.origin
        || link.pathname !== SUNDAY_LETTER_PATH
        || !link.searchParams.get("u")) {
      return { ok: false, reason: "link-refused" };
    }
    return {
      ok: true,
      email: payload.email.toLowerCase(),
      subject: payload.subject,
      text: payload.text,
      unsubscribeLink: payload.unsubscribeLink,
      purpose: payload.purpose,
    };
  }
  if (payload.purpose === SUNDAY_PURPOSE) {
    // The Sunday Letter's confirmation: an email and
    // nothing else — no link, no code. The letter says
    // the address stands on the list; it carries no key
    // and opens nothing.
    if (typeof payload.email !== "string" || !EMAIL_SHAPE.test(payload.email)) {
      return { ok: false, reason: "email-shape" };
    }
    return {
      ok: true,
      email: payload.email.toLowerCase(),
      purpose: payload.purpose,
    };
  }
  if (payload.purpose !== SIGNIN_PURPOSE) {
    return { ok: false, reason: "purpose-refused" };
  }
  if (typeof payload.email !== "string" || !EMAIL_SHAPE.test(payload.email)) {
    return { ok: false, reason: "email-shape" };
  }
  if (typeof payload.link !== "string" || payload.link.length === 0) {
    return { ok: false, reason: "link-shape" };
  }
  let link;
  let base;
  try {
    link = new URL(payload.link);
    base = new URL(siteUrl || "https://codexofreality.org");
  } catch {
    return { ok: false, reason: "link-shape" };
  }
  if (link.protocol !== "https:" || link.origin !== base.origin
      || link.pathname !== "/account.html"
      || !link.searchParams.get("signin")) {
    return { ok: false, reason: "link-refused" };
  }
  return {
    ok: true,
    email: payload.email.toLowerCase(),
    link: payload.link,
    purpose: payload.purpose,
  };
}

/* The message itself: plain words, the link, how long
 * it lives, and what to do if it was not you. No
 * tracking, no images, no marketing — a sign-in mail
 * is a key being carried, nothing more. */
export function composeSigninMessage(delivery, { from }) {
  return {
    from,
    to: delivery.email,
    subject: "Your sign-in link for the Codex of Reality",
    text: [
      "Here is your sign-in link for the Codex of Reality:",
      "",
      delivery.link,
      "",
      "It works once, and it stops working after 15 minutes.",
      "Tap it, and the page it opens signs you in. If you",
      "asked for this link from inside an app, that page",
      "also shows a short code: type the code into the app,",
      "and the app is signed in with the same account.",
      "",
      "If you did not ask for this link, do nothing: without the",
      "link, nothing can be signed in, and it expires on its own.",
    ].join("\n"),
  };
}

/* The reset message itself: plain words, the code, how
 * long it lives, and what to do if it was not you. The
 * code changes nothing by being mailed — the password
 * changes only when the code is used. */
export function composeResetMessage(delivery, { from }) {
  return {
    from,
    to: delivery.email,
    subject: "Your password reset code for the Codex of Reality",
    text: [
      `Your Codex of Reality password reset code is ${delivery.code}.`,
      "",
      "Type the code on the account page — or in Spark. Living",
      "Day — together with your new password. It works once,",
      "and it stops working after 15 minutes.",
      "",
      "If you did not ask for this code, do nothing: your",
      "password does not change unless the code is used.",
    ].join("\n"),
  };
}

/* The calendar message itself: plain words, the link,
 * and the listing's own promise — the file is the
 * buyer's, to print once or again. The link carries
 * no expiry because the token behind it carries none;
 * the message says so plainly, and says what to do if
 * the mail was not earned. */
export function composeCalendarMessage(delivery, { from }) {
  const title = delivery.calendarTitle || "Pattern Calendar 2027–2028";
  if (delivery.giftFrom) {
    return {
      from,
      to: delivery.email,
      subject: "A " + title + " — sent to you as a gift",
      text: [
        "A gift for you — the " + title + ".",
        "",
        "It was sent to you by " + delivery.giftFrom + ",",
        "bought at the Codex of Reality shop.",
        "",
        "Download the PDF here:",
        "",
        delivery.link,
        "",
        "Print it once, print it again for the shop or the",
        "kitchen — it's yours. The link does not expire; keep",
        "it somewhere safe, the way you would a key, and it",
        "will open your calendar whenever you ask it to.",
        "",
        "If this letter was not meant for you, do nothing:",
        "the link opens only for the person it was made for,",
        "and no one is charged twice by a letter.",
      ].join("\n"),
    };
  }
  return {
    from,
    to: delivery.email,
    subject: "Your " + title + " — its download link",
    text: [
      "Thank you — your " + title + " is yours.",
      "",
      "Download the PDF here:",
      "",
      delivery.link,
      "",
      "Print it once, print it again for the shop or the",
      "kitchen — it's yours. The link does not expire; keep",
      "it somewhere safe, the way you would a key, and it",
      "will open your calendar whenever you ask it to.",
      "",
      "If you did not buy the calendar, do nothing: the link",
      "opens only for the buyer it was made for, and no one",
      "is charged twice by a letter.",
    ].join("\n"),
  };
}

/* The Sunday Letter's confirmation: the address stands
 * on the list, the weekly send is being readied, and
 * the way off the list is a plain letter back. */
export function composeSundayLetterMessage(delivery, { from }) {
  return {
    from,
    to: delivery.email,
    subject: "You are on the list — the Sunday Letter",
    text: [
      "Thank you — this address now stands on the Sunday",
      "Letter's list.",
      "",
      "One true line a week: the week's days, and what's new",
      "on the shelf. The weekly send is being readied — every",
      "line of it passes Aaron's eye before it travels, like",
      "any post — so the first letter comes when it is ready,",
      "and not before.",
      "",
      "If this was not you, or you change your mind, write to",
      "codexofrealityshop@gmail.com and the address comes off",
      "the list. No hard feelings, and no further letters.",
    ].join("\n"),
  };
}

/* The Sunday Letter itself, as sent: Aaron's approved
 * words exactly as they stand in the letter record,
 * then the mailer's own footer — why this address
 * receives the letter, and the one-click way off the
 * list. The footer is composed here, not by the
 * caller, so every letter carries it by construction. */
export function composeSundaySendMessage(delivery, { from }) {
  return {
    from,
    to: delivery.email,
    subject: delivery.subject,
    text: [
      delivery.text,
      "",
      "—",
      "The Sunday Letter, from the Codex of Reality. This",
      "address stands on the letter's list, written on it",
      "at codexofreality.org.",
      "",
      "To come off the list, one click:",
      delivery.unsubscribeLink,
    ].join("\n"),
  };
}

/* A SPATT shop suggestion, as sent: the keeper's
 * approved words whole, under a subject that names the
 * shop, with the mailer's own framing — who wrote it,
 * on what ground, and by whose yes it travelled. The
 * framing is composed here, not by the caller, so every
 * suggestion carries it by construction. */
export function composeSuggestionMessage(delivery, { from }) {
  return {
    from,
    to: delivery.email,
    subject: "A suggestion for " + delivery.shop + ", from its Shop Spark",
    text: [
      "Hello — this is a suggestion for " + delivery.shop + ",",
      "written by its Shop Spark in SPATT and sent with its",
      "keeper's approval.",
      "",
      delivery.text,
      "",
      "—",
      "It was composed from the shop's own record in SPATT:",
      "its goods, its page, and its roads as they stand. The",
      "keeper read it and pressed send; nothing in SPATT",
      "sends without that yes.",
      "",
      "If this address should not receive the shop's mail,",
      "the keeper can change the shop's contact road in SPATT.",
    ].join("\n"),
  };
}

/* Constant-time comparison of the shared secret, when
 * one is set. An unset secret means the check is not
 * in force (the double transport's test posture); the
 * function refuses the REAL transport without one —
 * see accounts-mailer.mjs. */
export function secretMatches(provided, expected) {
  if (!expected) return true;
  if (typeof provided !== "string" || provided.length === 0) return false;
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

/* Hands a composed message to a transport and reports
 * the outcome in the door's own words. Never throws:
 * a transport's failure is a named result, not a crash
 * the webhook caller has to guess at. */
export async function deliverMail(transport, message) {
  if (!transport) return { ok: false, reason: "mailer-unconfigured" };
  try {
    const result = await transport.send(message);
    if (result && result.ok) return { ok: true, delivery: "sent" };
    return { ok: false, reason: (result && result.reason) || "transport-refused" };
  } catch {
    return { ok: false, reason: "transport-unreachable" };
  }
}
