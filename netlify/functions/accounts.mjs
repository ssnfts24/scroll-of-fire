/*
 * The accounts side of the door — Gate G, Phase 3 (G2;
 * gate-g-live-plan-2026-11-24 §2).
 *
 * Served by Netlify at /.netlify/functions/accounts on
 * codexofreality.org only. This is the door's THIRD seat,
 * and it is not a talking seat: it links surfaces to one
 * account (sign in once, either side) and carries copies
 * of the record's lines between them (sync). The Guide
 * seat and the Spark seat are untouched by this file, and
 * nothing here spends against the public door's ceiling —
 * accounts are not talk (two purses, plan §3.3 working
 * default, ASSISTANT-INFERRED).
 *
 *   GET   -> public state: whether the accounts side is
 *            configured, the sign-in shape, the store kind.
 *   POST  -> one JSON envelope, {action, ...}:
 *            request-link {email, adultConfirmed}
 *            verify       {token}            -> {session, email}
 *            verify-app-code {email, code}   -> {session, email}
 *                                          (Strike 1, Dec 17,
 *                                          2026: the app
 *                                          exchanges the
 *                                          account page's
 *                                          one-time code for
 *                                          a session of its
 *                                          own)
 *            spark-by-code {passport}      -> {record, passport}
 *                                          (One Link, Dec 20,
 *                                          2026: the passport
 *                                          code alone is the
 *                                          link — session-less,
 *                                          no sign-in before
 *                                          the paste; every
 *                                          failure the one
 *                                          refusal)
 *            app-code     {session}          -> {code}
 *                                          (the signed-in
 *                                          keeper asks the
 *                                          page for the code
 *                                          the app will
 *                                          spend)
 *            register     {email, password, adultConfirmed}
 *                                          -> {session, email}
 *            sign-in      {email, password}  -> {session, email}
 *            request-password-reset {email}  -> always {ok:true}
 *            set-password-with-code {email, code, newPassword}
 *                                          -> {session, email}
 *            set-password {session, password}
 *            push         {session, lines}   -> append-only
 *            pull         {session}          -> the line set
 *            spark-save   {session, record}  -> the account
 *                                          holds the keeper's
 *                                          Whole Record (Dec 1,
 *                                          2026: the account
 *                                          holds the Spark)
 *            spark-get    {session}          -> that record,
 *                                          the keeper's own only
 *            card-strike-get {session}       -> the account's
 *                                          passport-card mark:
 *                                          struck, and its date
 *                                          (Dec 19, 2026: the
 *                                          card's picture is
 *                                          offered once per
 *                                          account)
 *            card-strike  {session}          -> strike the
 *                                          mark (idempotent;
 *                                          a standing strike
 *                                          answers with its
 *                                          own date)
 *            card-strike-clear {accountId} + the support
 *                                          secret header
 *                                          (x-codex-support-secret,
 *                                          ACCOUNTS_SUPPORT_SECRET)
 *                                          -> the re-issue: the
 *                                          mark cleared on the
 *                                          keeper's word alone,
 *                                          on the support road;
 *                                          fail-closed while
 *                                          the secret is unset
 *            end-account  {session}          -> true deletion
 *
 * The password road (Nov 30, 2026, Aaron's direction)
 * stands beside the link road and moves nothing on it:
 * the link stays a road in, and the passport — the
 * Spark's own code — is untouched by either. The
 * password reset (later the same night, Aaron's word
 * over his own screenshot) stands beside both: a
 * six-digit code by email sets a new password, in the
 * shape fixed with the app side, and the request for a
 * code always answers the same success shape so it can
 * never be used to ask whether an account exists.
 *
 * Aaron's ruling, Dec 19, 2026, names the door's final
 * shape: password at the door (a first-class road in),
 * the magic link kept for recovery, the app code
 * standing as the apps' road — superseding Fork 1's
 * magic-link-only shape. The sign-in brake counts per
 * source as well as per email from this build.
 *
 * Fail-closed, as every seat at this door: an unconfigured
 * store (Aaron's Atlas environment not yet set — see
 * lib/ACCOUNTS-SETUP.md) answers "unconfigured" and does
 * nothing. No credential is ever logged, returned, or
 * stored in this repo; the store connection and the
 * session secret are read from the environment by name.
 *
 * The magic link's delivery: when ACCOUNTS_EMAIL_WEBHOOK
 * is set, the link is POSTed there for Aaron's mailer to
 * send. ACCOUNTS_DEV_EXPOSE_TOKEN exists for Aaron's own
 * test deployments only — it returns the token in the
 * response — and the deployment checklist forbids it in
 * production, in those words.
 */

import {
  clearCardStrike,
  endAccount,
  fetchSparkRecordByPassport,
  issueAppCode,
  issueHandoff,
  redeemHandoff,
  pullLines,
  pushLines,
  readCardStrike,
  readSessionChecked,
  readSparkRecord,
  registerWithPassword,
  requestMagicLink,
  requestPasswordReset,
  saveSparkRecord,
  seatSparkRecord,
  strikeCard,
  setPassword,
  setPasswordWithCode,
  signInWithPassword,
  verifyAppCode,
  verifyMagicLink,
} from "./lib/accounts-core.mjs";
import { timingSafeEqual } from "node:crypto";
import {
  loadSparkEngine, openRecordText, unionSparkRecordTexts,
  validateSparkRecordText,
} from "./lib/spark-record-core.mjs";

/* The record engine behind spark-save's validation —
 * the site's own Whole Record module, loaded lazily.
 * When it cannot be read, spark-save fails closed with
 * "spark-record-unavailable" and nothing is stored;
 * spark-get needs no engine (the seat is verbatim). */
let sparkEngineAdapter = null;
function getSparkEngineAdapter() {
  if (sparkEngineAdapter) return sparkEngineAdapter;
  try {
    const engine = loadSparkEngine();
    sparkEngineAdapter = {
      validate: (text) => validateSparkRecordText(engine, text),
      union: (standing, incoming) => unionSparkRecordTexts(engine, standing, incoming),
      /* The seat holds the PLAIN record (Dec 29, 2026 —
       * the door cure): the save and seat roads store a
       * travelled-packed record as the plain record it
       * opens to, through this one opening. A plain text
       * opens to itself. */
      open: (text) => openRecordText(text),
      /* The One Link (Dec 20, 2026): the engine's own
       * judgement of a bare passport code — the parse
       * the by-code road judges a pasted code by, the
       * same Core.parsePassportCode the purchase merge
       * trusts in spark-record-core. */
      parsePassport: (text) => {
        try {
          return engine.Core.parsePassportCode(text);
        } catch {
          return null;
        }
      },
    };
  } catch {
    sparkEngineAdapter = null;
  }
  return sparkEngineAdapter;
}

let storePromise = null;

async function getStore() {
  if (!storePromise) {
    storePromise = (async () => {
      if (process.env.ACCOUNTS_STORE === "double") {
        const { createDoubleStore } = await import("./lib/accounts-store-double.mjs");
        return createDoubleStore();
      }
      const { createAtlasStore } = await import("./lib/accounts-store-atlas.mjs");
      return createAtlasStore();
    })();
  }
  return storePromise;
}

/* The brake's name for an attempt: the network place
 * the request came from, as Netlify reports it (the
 * forwarded-for chain's first hop when the direct
 * header is absent). It is used only as a brake's
 * key — never logged, never returned, never stored
 * anywhere else. The password road named it first
 * (Dec 19, 2026); the by-code road names it the
 * same way, exactly. */
function sourceOf(request) {
  return request.headers.get("x-nf-client-connection-ip")
    || (request.headers.get("x-forwarded-for") || "").split(",")[0].trim()
    || null;
}

function json(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

async function deliverMagicLink(email, token) {
  const webhook = process.env.ACCOUNTS_EMAIL_WEBHOOK;
  const base = process.env.SITE_URL || "https://codexofreality.org";
  const link = `${base}/account.html?signin=${encodeURIComponent(token)}`;
  if (!webhook) return "no-mailer";
  const headers = { "Content-Type": "application/json" };
  // When the shared webhook secret is set, the door
  // proves itself to its mailer with it (the mailer's
  // real transport refuses to stand without one).
  const webhookSecret = process.env.ACCOUNTS_EMAIL_WEBHOOK_SECRET;
  if (webhookSecret) headers["x-codex-mailer-secret"] = webhookSecret;
  try {
    const res = await fetch(webhook, {
      method: "POST",
      headers,
      body: JSON.stringify({ email, link, purpose: "spark-living-day-signin" }),
    });
    return res.ok ? "sent" : "mailer-refused";
  } catch {
    return "mailer-unreachable";
  }
}

async function deliverResetCode(email, code) {
  const webhook = process.env.ACCOUNTS_EMAIL_WEBHOOK;
  if (!webhook) return "no-mailer";
  const headers = { "Content-Type": "application/json" };
  // The same proof deliverMagicLink makes: the door
  // proves itself to its mailer with the shared secret.
  const webhookSecret = process.env.ACCOUNTS_EMAIL_WEBHOOK_SECRET;
  if (webhookSecret) headers["x-codex-mailer-secret"] = webhookSecret;
  try {
    const res = await fetch(webhook, {
      method: "POST",
      headers,
      body: JSON.stringify({ email, code, purpose: "codex-password-reset" }),
    });
    return res.ok ? "sent" : "mailer-refused";
  } catch {
    return "mailer-unreachable";
  }
}

export default async function handler(request) {
  if (request.method === "GET") {
    let storeKind = "unconfigured";
    try {
      storeKind = (await getStore()).kind;
    } catch {
      storeKind = "unconfigured";
    }
    return json(200, {
      ok: true,
      accounts: storeKind !== "unconfigured",
      store: storeKind,
      signIn: "password-or-magic-link",
      note: "One account links the website and the app. Signed in, "
        + "your account holds your Spark's record, so your Spark is "
        + "there when you sign in — and signing out never deletes it.",
    });
  }
  if (request.method !== "POST") return json(405, { ok: false, reason: "method" });

  let body;
  try {
    body = await request.json();
  } catch {
    return json(400, { ok: false, reason: "json-shape" });
  }
  const action = body?.action;
  const nowMs = Date.now();
  const sessionSecret = process.env.ACCOUNTS_SESSION_SECRET || null;

  let store;
  try {
    store = await getStore();
  } catch {
    return json(503, { ok: false, reason: "door-unconfigured" });
  }

  if (action === "request-link") {
    const result = await requestMagicLink(store, {
      email: body.email,
      adultConfirmed: body.adultConfirmed === true,
      source: sourceOf(request),
    }, nowMs);
    if (!result.ok) return json(400, result);
    /* Over the brake's limit the core serves no token;
     * nothing is mailed and the answer is the same shape
     * as a served request (security audit, Dec 24, 2026). */
    const delivery = result.token
      ? await deliverMagicLink(body.email, result.token)
      : "resting";
    const out = { ok: true, delivery };
    // Aaron's own test deployments only — forbidden in
    // production by the deployment checklist.
    if (process.env.ACCOUNTS_DEV_EXPOSE_TOKEN === "1") out.token = result.token;
    return json(200, out);
  }

  if (action === "verify") {
    const result = await verifyMagicLink(store, { token: body.token }, nowMs, sessionSecret);
    if (!result.ok) return json(400, { ok: false, reason: result.reason });
    return json(200, {
      ok: true,
      session: result.session,
      email: result.account.email,
      accountId: result.account.id,
    });
  }

  if (action === "verify-app-code") {
    /* Strike 1 (Dec 17, 2026): the app's half of the
     * magic-link road. The keeper tapped the link on
     * the account page, asked the page for an app code,
     * and typed it into the app; the app spends it here
     * for a session of its own. The code is the proof —
     * no session rides this road — and every failure is
     * the core's one refusal. */
    const result = await verifyAppCode(
      store, { email: body.email, code: body.code }, nowMs, sessionSecret);
    if (!result.ok) return json(400, { ok: false, reason: result.reason });
    return json(200, {
      ok: true,
      session: result.session,
      email: result.account.email,
      accountId: result.account.id,
    });
  }

  if (action === "handoff-redeem") {
    /* The crossing's receiving door (Dec 21, 2026):
     * the receiving app spends the hand-off token the
     * offering app minted. Session-less, standing
     * beside verify-app-code — the token is the proof.
     * The answer carries the session and the crossing
     * (from, to, room) and nothing else. Every failure
     * is the core's one refusal. */
    const result = await redeemHandoff(
      store, { token: body.token, source: sourceOf(request) }, nowMs, sessionSecret);
    if (!result.ok) {
      const out = { ok: false, reason: result.reason };
      if (typeof result.retryAfterMs === "number") out.retryAfterMs = result.retryAfterMs;
      return json(400, out);
    }
    return json(200, {
      ok: true,
      session: result.session,
      email: result.account.email,
      accountId: result.account.id,
      crossing: result.crossing,
    });
  }

  if (action === "spark-by-code") {
    /* The One Link (Dec 20, 2026 — Aaron's ruling:
     * "simply paste their full passport code and link
     * their spark in that way"): the code IS the link.
     * Session-less, standing beside verify-app-code
     * before the session gate — no sign-in stands
     * before the paste. The answer carries the record
     * and its passport and nothing else: no session is
     * minted (seating is not signing in), no account
     * id, no email. Every failure is the core's one
     * refusal; a cooling answer may carry the wait.
     * The source is named exactly as the password road
     * names it, and serves only as the brake's key. */
    const result = await fetchSparkRecordByPassport(
      store, { passport: body.passport }, getSparkEngineAdapter(), nowMs, sourceOf(request));
    if (!result.ok) {
      const out = { ok: false, reason: result.reason };
      if (typeof result.retryAfterMs === "number") out.retryAfterMs = result.retryAfterMs;
      return json(400, out);
    }
    return json(200, { ok: true, record: result.record, passport: result.passport });
  }

  if (action === "register") {
    const result = await registerWithPassword(store, {
      email: body.email,
      password: body.password,
      adultConfirmed: body.adultConfirmed === true,
      source: sourceOf(request),
    }, nowMs, sessionSecret);
    if (!result.ok) {
      const out = { ok: false, reason: result.reason };
      if (typeof result.retryAfterMs === "number") out.retryAfterMs = result.retryAfterMs;
      return json(400, out);
    }
    return json(200, {
      ok: true,
      session: result.session,
      email: result.account.email,
      accountId: result.account.id,
    });
  }

  if (action === "sign-in") {
    const source = sourceOf(request);
    const result = await signInWithPassword(store, {
      email: body.email,
      password: body.password,
      source,
    }, nowMs, sessionSecret);
    if (!result.ok) {
      const out = { ok: false, reason: result.reason };
      if (typeof result.retryAfterMs === "number") out.retryAfterMs = result.retryAfterMs;
      return json(400, out);
    }
    return json(200, {
      ok: true,
      session: result.session,
      email: result.account.email,
      accountId: result.account.id,
    });
  }

  if (action === "request-password-reset") {
    // ALWAYS success-shaped: the answer is {ok:true}
    // whether or not an account stands at the email, so
    // this road can never be used to ask whether one
    // does. A code is issued and mailed only when an
    // account stands there, under the core's rate limit;
    // the delivery outcome is not part of the answer.
    if (typeof body.email !== "string") {
      return json(400, { ok: false, reason: "json-shape" });
    }
    const result = await requestPasswordReset(store, { email: body.email }, nowMs);
    if (result.ok && result.issued) {
      await deliverResetCode(body.email, result.code);
    }
    const out = { ok: true };
    // Aaron's own test deployments only — forbidden in
    // production by the deployment checklist, exactly as
    // the link token's exposure above.
    if (process.env.ACCOUNTS_DEV_EXPOSE_TOKEN === "1" && result.code) {
      out.resetCode = result.code;
    }
    return json(200, out);
  }

  if (action === "set-password-with-code") {
    const result = await setPasswordWithCode(store, {
      email: body.email,
      code: body.code,
      newPassword: body.newPassword,
    }, nowMs, sessionSecret);
    if (!result.ok) return json(400, { ok: false, reason: result.reason });
    return json(200, {
      ok: true,
      session: result.session,
      email: result.account.email,
      accountId: result.account.id,
    });
  }

  if (action === "card-strike-clear") {
    /* THE RE-ISSUE (Dec 19, 2026): the card strike's
     * clearing, on the support road alone. Support acts on
     * the keeper's word — a lost phone must never mean a
     * lost card forever — and proves itself with the
     * support secret, never with the keeper's session (the
     * keeper may have no session left to hold). The road
     * fails closed while ACCOUNTS_SUPPORT_SECRET is unset,
     * and no keeper-facing surface carries this action. */
    const supportSecret = process.env.ACCOUNTS_SUPPORT_SECRET || null;
    if (!supportSecret) {
      return json(503, { ok: false, reason: "support-road-unset" });
    }
    /* The audit's hardening (Dec 24, 2026): this road's
     * only fence is the support secret, and the account
     * id it acts on is a deterministic function of the
     * email — so the secret must not be grindable. The
     * compare is constant-time, and wrong guesses count
     * against the source in the sign-in guard store
     * under a "support:" key: ten misses cool the source
     * for fifteen minutes. The true secret, presented
     * once by support, is never slowed by this — only
     * guessing is. */
    const supportKey = `support:${sourceOf(request)}`;
    const supportGuard = await store.getSigninGuard(supportKey);
    if (supportGuard && typeof supportGuard.lockedUntil === "number"
        && nowMs < supportGuard.lockedUntil) {
      return json(429, { ok: false, reason: "support-wait" });
    }
    const offered = Buffer.from(request.headers.get("x-codex-support-secret") || "");
    const expected = Buffer.from(supportSecret);
    const matched = offered.length === expected.length
      && timingSafeEqual(offered, expected);
    if (!matched) {
      const fails = ((supportGuard && supportGuard.fails) || 0) + 1;
      if (fails >= 10) {
        await store.putSigninGuard({
          email: supportKey, fails: 0, lockedUntil: nowMs + 15 * 60 * 1000,
        });
      } else {
        await store.putSigninGuard({ email: supportKey, fails, lockedUntil: null });
      }
      return json(403, { ok: false, reason: "support-secret" });
    }
    if (typeof body.accountId !== "string" || !body.accountId) {
      return json(400, { ok: false, reason: "json-shape" });
    }
    const target = await store.getAccountById(body.accountId);
    if (!target) return json(404, { ok: false, reason: "account-unknown" });
    const result = await clearCardStrike(store, target.id);
    return json(200, result);
  }

  // Everything past here needs a live session over a
  // standing account. The checked read (security audit,
  // Dec 24, 2026) also demands the session's epoch
  // stand with the account's — a session minted before
  // the keeper's last password set/reset is dead here,
  // where the Whole Record itself moves.
  const session = await readSessionChecked(store, body?.session, sessionSecret, nowMs);
  if (!session) return json(401, { ok: false, reason: "session" });
  const account = await store.getAccountById(session.accountId);
  if (!account) return json(401, { ok: false, reason: "session" });

  if (action === "app-code") {
    /* Strike 1 (Dec 17, 2026): the signed-in keeper
     * asks for the one-time code that carries this
     * sign-in into an app. Behind the verified session,
     * like every road past this gate — the account the
     * code will sign in is THIS session's account, taken
     * from the session alone. The raw code leaves in
     * this answer and nowhere else; the door keeps only
     * its hash. */
    const result = await issueAppCode(store, account, nowMs);
    return json(200, result);
  }
  if (action === "handoff-mint") {
    /* The crossing's offering door (Dec 21, 2026):
     * behind the verified session, like the app code —
     * the account the token will sign in is THIS
     * session's account, taken from the session alone.
     * The body names only the crossing (fromApp, toApp,
     * room); the core refuses any crossing the house
     * does not run, and Sparkept is never among them. */
    const result = await issueHandoff(store, account, {
      fromApp: body.fromApp, toApp: body.toApp, room: body.room,
    }, nowMs);
    return json(result.ok ? 200 : 400, result);
  }
  if (action === "whoami") {
    /* SPEC S0 (Dec 8, 2026): the caller's own identity
     * answer — which account am I, from the verified
     * session alone (the account id never comes from
     * the body, Safety §1), so a client holding only a
     * session can name the account it is signed into
     * before it asks the deep door anything. */
    return json(200, { ok: true, accountId: account.id, email: account.email });
  }
  if (action === "set-password") {
    const result = await setPassword(store, account, { password: body.password }, nowMs);
    return json(result.ok ? 200 : 400, result);
  }
  if (action === "push") {
    const result = await pushLines(store, account.id, body.lines);
    return json(result.ok ? 200 : 400, result);
  }
  if (action === "pull") {
    const result = await pullLines(store, account.id);
    return json(200, result);
  }
  if (action === "spark-save") {
    /* The account holds the Spark (Dec 1, 2026): the
     * keeper's Whole Record, stored verbatim against
     * THIS session's account — the account id comes
     * from the verified session above, never from the
     * body (Safety §1).
     *
     * The keeper-confirmed re-seat also travels this
     * road (Dec 3, 2026): a save that names another
     * Spark than the seat holds is refused by the plain
     * save's fence — UNLESS the keeper confirms the act
     * outright, with reseat:true and the incoming
     * Spark's passport presented in the body and
     * matching the record's own. Then the one seating
     * act (seatSparkRecord) runs: the incoming Spark
     * governs, the displaced record rests whole, the
     * union keeps every carried thing. This is the road
     * the app's governed round speaks — it offers its
     * governing record through the save it already
     * knows, and reads "reseated" off the answer. */
    if (body.reseat === true) {
      const presented = typeof body.passport === "string" && body.passport
        ? body.passport : "";
      if (!presented) {
        return json(400, { ok: false, reason: "spark-record-passport-mismatch" });
      }
      const result = await seatSparkRecord(
        store, account.id, body.record, getSparkEngineAdapter(), nowMs, presented);
      return json(result.ok ? 200 : 400, result);
    }
    const result = await saveSparkRecord(
      store, account.id, body.record, getSparkEngineAdapter(), nowMs);
    return json(result.ok ? 200 : 400, result);
  }
  if (action === "spark-get") {
    const result = await readSparkRecord(store, account.id);
    return json(200, result);
  }
  if (action === "card-strike-get") {
    /* The card strike's standing (Dec 19, 2026): this
     * session's account's mark, and nothing else's — the
     * account id comes from the verified session, as on
     * every road past this gate. */
    const result = await readCardStrike(store, account.id);
    return json(200, result);
  }
  if (action === "card-strike") {
    /* Strike the mark (Dec 19, 2026): the save that asks
     * is the striking. Idempotent at the core — a standing
     * strike answers with its own date and alreadyStruck,
     * and the mark never moves. */
    const result = await strikeCard(store, account.id, nowMs);
    return json(200, result);
  }
  if (action === "spark-seat") {
    /* The passport seating (Dec 3, 2026): the keeper's
     * deliberate act at the passport door, carried to
     * the account. The seated Spark governs the account
     * from here on; the displaced Spark's record rests
     * whole; a thinner presentation never thins what
     * the account holds. The account id is this
     * session's, as on every road past this gate. */
    const result = await seatSparkRecord(
      store, account.id, body.record, getSparkEngineAdapter(), nowMs);
    return json(result.ok ? 200 : 400, result);
  }
  if (action === "end-account") {
    const result = await endAccount(store, account);
    return json(200, result);
  }
  return json(400, { ok: false, reason: "action-unknown" });
}
