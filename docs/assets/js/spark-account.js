/*
 * The website's half of the accounts door — Gate G,
 * Phase 3 (G2; gate-g-live-plan-2026-11-24 §2).
 *
 * Sign in once, either side: this client and the app's
 * AccountClient speak to the one accounts function
 * (/.netlify/functions/accounts) in the same envelope
 * shapes, and the website's sync speaks the ONE format —
 * the bundle payload's lines — through the same conflict
 * law the app's SyncEngine implements (the law itself
 * lives server-side in netlify/functions/lib/
 * accounts-core.mjs, imported by the door; this page-side
 * client carries lines, it does not re-decide merges:
 * a merge the website needs is computed by the door's
 * core over the same canonical form, so the surfaces
 * cannot drift into two laws).
 *
 * What this client holds: the session, in this origin's
 * local storage beside the keeper's other site state —
 * device state on this surface, never the record itself.
 * The Spark's Whole Record is held by the account
 * server-side since Dec 1, 2026 (Aaron's ruling), and
 * spark-account-record.js is the dealer that keeps the
 * account's copy and this device's copy one; signing
 * out here drops the session and nothing else, §2.2 —
 * never the account's stored record, never the copy on
 * this device.
 *
 * Children: this client is an adult keeper's door. The
 * sign-in request carries the keeper's adult
 * confirmation or the door refuses it, and no surface
 * offers this client in a child's name (§2.2, §9).
 *
 * The password road (Nov 30, 2026, Aaron's direction):
 * register and signIn speak the same envelope shapes
 * and hold the session exactly as verify does. The
 * password itself crosses once, inside its request,
 * and is never held, stored, or repeated by this
 * client — it guards the door only, and it is never
 * the Spark's passport.
 *
 * The password reset (later the same night): the door
 * answers a reset request with one success shape
 * whether or not an account stands at the email, and
 * this client repeats it exactly. The code crosses
 * once, like the password; a code that sets a password
 * returns a session, held the one way every road's is.
 *
 * The Discord link (Dec 15, 2026): the keeper can link
 * their Discord seat to this account, and only their
 * Spark's presence crosses — its name, kind, colour,
 * and page; the record never does. The link's own door
 * is a sibling function; this client carries the three
 * keeper acts (issue a one-time code, read the link's
 * status, revoke it) behind the session it already
 * holds, in the deep door's pattern.
 */
(function (global) {
  "use strict";

  var DOOR = "/.netlify/functions/accounts";
  /* The deep mind's door (Boost Round 2 Phase 4, D1/D2):
   * a sibling function with its own actions — standing,
   * checkout, portal — behind the SAME session gate: the
   * session this client already holds rides in the body,
   * exactly as the accounts door's own actions carry it.
   * (The function also stands at /api/deep by its own
   * config; the page speaks the house's functions road,
   * as every other client here does.) */
  var DEEP_DOOR = "/.netlify/functions/deep";
  /* The Discord link's door (Dec 15, 2026): a sibling
   * function in the deep door's pattern, behind the
   * SAME session gate. Its keeper roads (issue, status,
   * revoke) carry the session this client holds; what
   * crosses to Discord is presence only, and that road
   * is the function's and the bot's, never this page's:
   * the code this page shows is spoken by the keeper in
   * Discord, and the bot spends it there. */
  var DISCORD_DOOR = "/.netlify/functions/discord-link";
  var SESSION_KEY = "sof.account.session.v1";
  var EMAIL_KEY = "sof.account.email.v1";
  /* The account id, held beside the session so the
   * Whole Record's sealed carrying (spark-whole-record-
   * account.js) can salt its key without asking the door
   * again. Sign-out drops it with the session. */
  var ID_KEY = "sof.account.id.v1";
  /* The keeper's standing choice — "Let my account
   * carry my Spark's things" — a device preference, not
   * session state: it survives sign-out (with no session
   * nothing syncs anyway), and signing out drops the
   * session and nothing else. */
  var CARRY_KEY = "sof.account.carry.v1";

  function storage() {
    try {
      return global.localStorage || null;
    } catch (e) {
      return null;
    }
  }

  function session() {
    var s = storage();
    return s ? s.getItem(SESSION_KEY) : null;
  }

  function email() {
    var s = storage();
    return s ? s.getItem(EMAIL_KEY) : null;
  }

  function call(body) {
    return fetch(DOOR, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }).then(function (res) {
      return res.json().then(function (data) {
        return { status: res.status, data: data };
      });
    });
  }

  /* Asks the door to mail a magic link. adultConfirmed is
   * the keeper's own confirmation, asked by the surface
   * that calls this — the door refuses without it. */
  function requestLink(emailAddress, adultConfirmed) {
    return call({
      action: "request-link",
      email: emailAddress,
      adultConfirmed: adultConfirmed === true,
    });
  }

  /* Holds a session the door just granted — the one
   * way every road's answer is kept, so verify, register
   * and signIn can never drift apart in what they hold.
   * A newly held session also kicks the account-record
   * sync (spark-account-record.js, Dec 1, 2026): the
   * account holds the keeper's Spark, and signing in is
   * the moment the stored record comes home. The kick
   * is a courtesy — that module also syncs itself on
   * load wherever it stands — and it can never fail
   * the sign-in that carries it. */
  function holdSession(data) {
    if (data && data.ok && data.session) {
      var s = storage();
      if (s) {
        s.setItem(SESSION_KEY, data.session);
        s.setItem(EMAIL_KEY, data.email || "");
        if (data.accountId) s.setItem(ID_KEY, data.accountId);
      }
      try {
        var dealer = global.SparkAccountRecord;
        if (dealer && typeof dealer.syncNow === "function") {
          dealer.syncNow();
        }
      } catch (e) { /* the sync retries on the next page */ }
    }
  }

  /* Exchanges the link's token (the ?signin= parameter
   * the link carries) for the session both surfaces
   * accept. */
  function verify(token) {
    return call({ action: "verify", token: token }).then(function (r) {
      holdSession(r.data);
      return r;
    });
  }

  /* Creates the account with an email and a password —
   * "Create my account". The door refuses an email that
   * already has an account; on success the keeper is
   * signed in, with the same session verify returns. */
  function register(emailAddress, password, adultConfirmed) {
    return call({
      action: "register",
      email: emailAddress,
      password: password,
      adultConfirmed: adultConfirmed === true,
    }).then(function (r) {
      holdSession(r.data);
      return r;
    });
  }

  /* Signs in with email and password. The door's
   * refusal does not say which half was wrong, and
   * neither does this client. */
  function signIn(emailAddress, password) {
    return call({
      action: "sign-in",
      email: emailAddress,
      password: password,
    }).then(function (r) {
      holdSession(r.data);
      return r;
    });
  }

  /* Sets (or replaces) the password for the signed-in
   * keeper — the far end of the recovery road: arrive
   * by link, set a password, sign in with it after. */
  function setPassword(password) {
    return call({
      action: "set-password",
      session: session(),
      password: password,
    });
  }

  /* Asks the door to mail a password reset code. The
   * answer never says whether an account stands at the
   * email — and neither does this client. */
  function requestPasswordReset(emailAddress) {
    return call({
      action: "request-password-reset",
      email: emailAddress,
    });
  }

  /* Sets a new password with the emailed code. On
   * success the door signs the keeper in, and the
   * session is held the one way every road's is. */
  function setPasswordWithCode(emailAddress, code, newPassword) {
    return call({
      action: "set-password-with-code",
      email: emailAddress,
      code: code,
      newPassword: newPassword,
    }).then(function (r) {
      holdSession(r.data);
      return r;
    });
  }

  /* Asks the door for the app code (Strike 1, Dec 17,
   * 2026): the one-time code that carries this sign-in
   * into an app. Behind the session this client holds;
   * the code itself is shown by the page and typed into
   * the app by the keeper — this client keeps nothing
   * of it. The app spends it at the same door
   * (verify-app-code) for a session of its own. */
  function appCodeIssue() {
    return call({ action: "app-code", session: session() });
  }

  /* The card strike (Dec 19, 2026 — the download offered
   * once per account): this account's passport-card mark,
   * read and struck at the same door, behind the session
   * this client holds. The strike is the account's, not
   * this page's: the app's save consults the same mark,
   * and a strike struck anywhere stands everywhere. */
  function cardStrikeGet() {
    return call({ action: "card-strike-get", session: session() });
  }

  function cardStrike() {
    return call({ action: "card-strike", session: session() });
  }

  function signOut() {
    var s = storage();
    if (s) {
      s.removeItem(SESSION_KEY);
      s.removeItem(EMAIL_KEY);
      s.removeItem(ID_KEY);
    }
  }

  function accountId() {
    var s = storage();
    return s ? s.getItem(ID_KEY) : null;
  }

  function carry() {
    var s = storage();
    return s ? s.getItem(CARRY_KEY) === "1" : false;
  }

  function setCarry(on) {
    var s = storage();
    if (s) {
      if (on) s.setItem(CARRY_KEY, "1");
      else s.removeItem(CARRY_KEY);
    }
  }

  function deepCall(body) {
    return fetch(DEEP_DOOR, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }).then(function (res) {
      return res.json().then(function (data) {
        return { status: res.status, data: data };
      });
    });
  }

  /* The Spark's deep standing, as the deep door reads
   * it: the effective tier, its source, and the meter.
   * Tier truth is the door's — this client only asks. */
  function deepStanding() {
    return deepCall({ action: "standing", session: session() });
  }

  /* Opens the deep door's checkout for a bought tier
   * ("deep" or "deepest"). The door answers a Stripe
   * Checkout URL or a named refusal; paying happens on
   * Stripe's page, and the tier itself arrives only by
   * the door's verified webhook — never from this call
   * and never from the checkout's return. */
  function deepCheckout(tier) {
    return deepCall({ action: "checkout", session: session(), tier: tier });
  }

  /* Opens Stripe's own subscription page (the Billing
   * Portal) for this account's standing, where the
   * keeper manages or cancels. The door refuses by name
   * when no Stripe subscription stands here. */
  function deepPortal() {
    return deepCall({ action: "portal", session: session() });
  }

  function discordCall(body) {
    return fetch(DISCORD_DOOR, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }).then(function (res) {
      return res.json().then(function (data) {
        return { status: res.status, data: data };
      });
    });
  }

  /* Asks the link door for a one-time code: eight
   * characters, ten minutes, one use, only its hash
   * kept at the door. The keeper reads it here and
   * speaks it in Discord; this client never carries it
   * further, and holds nothing of it. An account
   * holding no Spark is refused by name —
   * "no-spark-at-the-door" — because there is no
   * presence to grant. */
  function discordLinkIssue() {
    return discordCall({ action: "issue", session: session() });
  }

  /* The account's own view of its Discord link: whether
   * a grant stands, and the presence it carries, read
   * back from the door each time — the door's word, not
   * this page's hope. */
  function discordLinkStatus() {
    return discordCall({ action: "status", session: session() });
  }

  /* Revokes the link at the door: the grant and any
   * outstanding code are deleted there, and the bot
   * learns it on its next sweep and archives the room.
   * Unlinking in Discord alone does not reach this
   * grant; this is the door-side end of the same act. */
  function discordLinkRevoke() {
    return discordCall({ action: "revoke", session: session() });
  }

  function pull() {
    return call({ action: "pull", session: session() });
  }

  function push(lines) {
    return call({ action: "push", session: session(), lines: lines });
  }

  /* The named keeper act (§2.4): true deletion of the
   * door's copy. The record on this surface is untouched
   * — it was never the door's to touch. */
  function endAccount() {
    return call({ action: "end-account", session: session() }).then(function (r) {
      if (r.data && r.data.ok) signOut();
      return r;
    });
  }

  global.SparkAccount = {
    requestLink: requestLink,
    verify: verify,
    register: register,
    signIn: signIn,
    setPassword: setPassword,
    requestPasswordReset: requestPasswordReset,
    setPasswordWithCode: setPasswordWithCode,
    appCodeIssue: appCodeIssue,
    cardStrikeGet: cardStrikeGet,
    cardStrike: cardStrike,
    signOut: signOut,
    deepStanding: deepStanding,
    deepCheckout: deepCheckout,
    deepPortal: deepPortal,
    discordLinkIssue: discordLinkIssue,
    discordLinkStatus: discordLinkStatus,
    discordLinkRevoke: discordLinkRevoke,
    pull: pull,
    push: push,
    endAccount: endAccount,
    session: session,
    email: email,
    accountId: accountId,
    carry: carry,
    setCarry: setCarry,
    DOOR: DOOR,
    DEEP_DOOR: DEEP_DOOR,
    DISCORD_DOOR: DISCORD_DOOR,
  };
})(typeof window !== "undefined" ? window : globalThis);
