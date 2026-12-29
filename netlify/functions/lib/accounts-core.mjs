/*
 * The accounts side of the door — Gate G, Phase 3 (G2;
 * gate-g-live-plan-2026-11-24 §2).
 *
 * One account links the surfaces: a keeper signs in once,
 * on the website or in the app, and the other side accepts
 * the same sign-in. This core is the door's half of that
 * law; the app's half is AccountClient + SyncEngine in the
 * living-phone repo, and the two halves speak ONE format —
 * the bundle payload's lines (see SyncEngine.java: sync
 * invents no second record shape; the travelling payload
 * is the store's own export payload, decomposed into
 * content-addressed lines).
 *
 * Working defaults, adopted under Aaron's wrap ruling of
 * Nov 24, 2026 and flagged wherever they are used:
 * ASSISTANT-INFERRED, pending Aaron's ratification —
 *   - sync store: MongoDB Atlas (this core is written
 *     against a store interface; the Atlas implementation
 *     reads its connection from the environment, names
 *     only, never values — see ACCOUNTS-SETUP.md);
 *   - sign-in shape: email magic link first;
 *   - two purses (the public door's $20 is untouched by
 *     anything in this file; accounts spend nothing).
 *
 * THE ACCOUNT NEVER HOLDS THE SPARK'S IDENTITY (§2.2).
 * Identity is seed-derived and device-held. An account
 * record here is exactly {id, email, createdAt} — it says
 * these surfaces belong to one keeper, and nothing more.
 * Signing out, or ending the account, touches nothing
 * here but the account's own rows.
 *
 * ADULTS ONLY (§2.2). A sign-in request must carry the
 * keeper's own adult confirmation or it is refused.
 * There is no account in a child's name, and a child's
 * record never reaches this door at all — the surfaces
 * refuse it below their interfaces (SyncEngine), and this
 * core refuses child-marked lines again on the way in:
 * the fence stands on both sides of the door.
 *
 * THE SERVER IS A CARRIER (§2.4). The store behind this
 * core holds copies of lines for carrying. Push is
 * append-only (lines are content-addressed; a held line
 * is never edited or overwritten), pull returns the
 * account's whole line set, and merges happen on the
 * surfaces under the conflict law mirrored below — the
 * same law SyncEngine implements, so a merge computed
 * here and a merge computed on the phone agree.
 *
 * ACCOUNT END (§2.4) is a named keeper act performing
 * TRUE deletion of the door's copy: account, magic
 * tokens, sessions' validity, and every carried line.
 * The device record is not here and is untouched.
 */

import { createHash, createHmac, randomBytes, randomInt, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scryptAsync = promisify(scrypt);

/* ================= canonical form (the bundle's own) ================= */

/* Sorted keys, JS number spelling — the same canonical
 * form the bundle's integrity rule and the app's
 * Json.writeCanonical spell, so a lineId computed on any
 * surface names the same line on every surface. */
export function canonical(value) {
  if (value === null) return "null";
  if (typeof value === "string") return JSON.stringify(value);
  if (typeof value === "boolean") return value ? "true" : "false";
  if (typeof value === "number") {
    if (!Number.isFinite(value)) throw new Error("non-finite number");
    return String(value);
  }
  if (Array.isArray(value)) {
    return "[" + value.map(canonical).join(",") + "]";
  }
  if (typeof value === "object") {
    const keys = Object.keys(value).sort();
    return "{" + keys.map((k) => JSON.stringify(k) + ":" + canonical(value[k])).join(",") + "}";
  }
  throw new Error("uncanonical value");
}

export function sha256Hex(text) {
  return createHash("sha256").update(text, "utf8").digest("hex");
}

export function deepEquals(a, b) {
  if (a === null || b === null) return a === b;
  return canonical(a) === canonical(b);
}

/* ================= lines: one format, Aaron's order ================= */

export const SECTION_ORDER = ["genesis", "day", "memory", "standing"];

const CLASS_SECTION = {
  "G-01": "genesis",
  "I-01": "day",
  "S-06": "memory",
  "P-03": "memory",
  "S-07": "memory",
  "S-08": "memory",
};

export function sectionForClass(classId) {
  return CLASS_SECTION[classId] || "standing";
}

export function isChildMarked(value) {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    if (value.childMode === true || value.child === true) return true;
    if (value.keeperKind === "child") return true;
  }
  return false;
}

export function lineIdFor(address, value) {
  return sha256Hex(address + "\n" + canonical(value));
}

export function makeLine(section, address, value, atIso, surface) {
  return {
    lineId: lineIdFor(address, value),
    section,
    address,
    value: JSON.parse(canonical(value)),
    stamp: { at: atIso, surface },
  };
}

/* Deals a bundle payload into lines, in Aaron's order —
 * the mirror of SyncEngine.dealLines. Child-marked
 * records are refused a line and named in refusals. */
export function dealLines(payload, atIso, surface) {
  const deal = { lines: [], refusals: [] };
  const classes = payload && typeof payload.classes === "object" ? payload.classes : null;
  for (const section of SECTION_ORDER) {
    if (classes) {
      for (const classId of Object.keys(classes).sort()) {
        if (sectionForClass(classId) !== section) continue;
        const byKey = classes[classId];
        if (!byKey || typeof byKey !== "object") continue;
        for (const key of Object.keys(byKey).sort()) {
          const address = `record:${classId}:${key}`;
          if (isChildMarked(byKey[key])) {
            deal.refusals.push(address);
            continue;
          }
          deal.lines.push(makeLine(section, address, byKey[key], atIso, surface));
        }
      }
    }
    if (section === "day" && Array.isArray(payload?.plans)) {
      for (const plan of payload.plans) {
        if (plan && typeof plan === "object") {
          deal.lines.push(makeLine("day", `plan:${plan.id}`, plan, atIso, surface));
        }
      }
    }
    if (section === "standing" && payload?.watch && typeof payload.watch === "object") {
      for (const kind of ["positions", "completions"]) {
        const byKey = payload.watch[kind];
        if (!byKey || typeof byKey !== "object") continue;
        for (const key of Object.keys(byKey).sort()) {
          deal.lines.push(makeLine("standing", `watch:${kind}:${key}`, byKey[key], atIso, surface));
        }
      }
    }
  }
  return deal;
}

/* ================= the conflict law (SyncEngine's mirror) ================= */

const DESIGNATION_LEAVES = new Set(["myGenesis", "sparkAccess"]);

function stampOf(line) {
  const s = line?.stamp || {};
  return `${s.at || ""}|${s.surface || ""}`;
}

/* Merges two line sets under the conflict law: union by
 * lineId, interleaved under stamps; deep union where the
 * shapes allow; designations and hard disagreements
 * surfaced as conflicts with BOTH values held, the local
 * (first) side materialised until the keeper rules. No
 * last-writer-wins, over a correction or anything. */
export function mergeLines(localLines, remoteLines) {
  const byId = new Map();
  for (const line of [...localLines, ...remoteLines]) {
    if (!byId.has(line.lineId)) byId.set(line.lineId, line);
  }
  const lines = [...byId.values()].sort((a, b) => {
    const byStamp = stampOf(a) < stampOf(b) ? -1 : stampOf(a) > stampOf(b) ? 1 : 0;
    return byStamp !== 0 ? byStamp : a.lineId < b.lineId ? -1 : 1;
  });

  const localValues = new Map();
  for (const line of localLines) localValues.set(line.address, line.value);

  const byAddress = new Map();
  for (const line of lines) {
    if (!byAddress.has(line.address)) byAddress.set(line.address, []);
    byAddress.get(line.address).push(line);
  }

  const values = {};
  const conflicts = [];
  const refusals = [];
  for (const address of [...byAddress.keys()].sort()) {
    const distinct = [];
    for (const line of byAddress.get(address)) {
      if (isChildMarked(line.value)) {
        if (!refusals.includes(address)) refusals.push(address);
        continue;
      }
      if (!distinct.some((d) => deepEquals(d, line.value))) distinct.push(line.value);
    }
    if (distinct.length === 0) continue;
    if (distinct.length === 1) {
      values[address] = JSON.parse(canonical(distinct[0]));
      continue;
    }
    values[address] = materialise(address, distinct, localValues.get(address), conflicts);
  }
  return { lines, values, conflicts, refusals };
}

function materialise(address, distinct, local, conflicts) {
  const allLists = distinct.every((v) => Array.isArray(v));
  if (allLists) {
    // Append-only data: the union of the elements, in
    // line order — an appended correction is an element,
    // carried, never overwritten.
    const union = [];
    for (const v of distinct) {
      for (const element of v) {
        if (!union.some((kept) => deepEquals(kept, element))) {
          union.push(JSON.parse(canonical(element)));
        }
      }
    }
    return union;
  }
  const allMaps = distinct.every(
    (v) => v && typeof v === "object" && !Array.isArray(v));
  if (!allMaps) {
    conflicts.push({ address, path: "", heldValues: distinct });
    return JSON.parse(canonical(local !== undefined ? local : distinct[0]));
  }
  const out = {};
  const keys = new Set();
  for (const v of distinct) for (const k of Object.keys(v)) keys.add(k);
  const localMap = local && typeof local === "object" && !Array.isArray(local) ? local : null;
  for (const key of [...keys].sort()) {
    const leafValues = [];
    for (const v of distinct) {
      if (Object.prototype.hasOwnProperty.call(v, key)) {
        if (!leafValues.some((d) => deepEquals(d, v[key]))) leafValues.push(v[key]);
      }
    }
    if (DESIGNATION_LEAVES.has(key)) {
      // A designation's ABSENCE is a held state too:
      // designated on one surface and not on the other is
      // a disagreement, surfaced with both held (the
      // absent side held as null).
      const anyAbsent = distinct.some(
        (v) => !Object.prototype.hasOwnProperty.call(v, key));
      if (leafValues.length + (anyAbsent ? 1 : 0) > 1) {
        const held = [...leafValues];
        if (anyAbsent) held.push(null);
        conflicts.push({ address, path: key, heldValues: held });
      } else if (leafValues.length === 1) {
        out[key] = JSON.parse(canonical(leafValues[0]));
      }
      if (localMap && Object.prototype.hasOwnProperty.call(localMap, key)) {
        out[key] = JSON.parse(canonical(localMap[key]));
      }
      continue;
    }
    if (leafValues.length === 1) {
      out[key] = JSON.parse(canonical(leafValues[0]));
      continue;
    }
    out[key] = materialise(`${address}/${key}`, leafValues,
      localMap ? localMap[key] : undefined, conflicts);
  }
  return out;
}

/* Reassembles a bundle payload from materialised values —
 * the mirror of SyncEngine.payloadFromValues, in the
 * bundle payload's own shape. */
export function payloadFromValues(values) {
  const payload = {};
  const classes = {};
  const plans = [];
  const positions = {};
  const completions = {};
  for (const address of Object.keys(values).sort()) {
    const value = values[address];
    if (address.startsWith("record:")) {
      const rest = address.slice("record:".length);
      const cut = rest.indexOf(":");
      const classId = rest.slice(0, cut);
      const key = rest.slice(cut + 1);
      if (!classes[classId]) classes[classId] = {};
      classes[classId][key] = value;
    } else if (address.startsWith("plan:")) {
      plans.push(value);
    } else if (address.startsWith("watch:positions:")) {
      positions[address.slice("watch:positions:".length)] = value;
    } else if (address.startsWith("watch:completions:")) {
      completions[address.slice("watch:completions:".length)] = value;
    }
  }
  plans.sort((a, b) => String(a.id) < String(b.id) ? -1 : 1);
  payload.classes = classes;
  payload.plans = plans;
  payload.watch = { positions, completions };
  const single = (classId) => {
    const byKey = classes[classId];
    if (!byKey || Object.keys(byKey).length === 0) return null;
    return byKey[Object.keys(byKey)[0]];
  };
  const record = single("S-01");
  if (record !== null) {
    payload.spark = {
      record,
      pendingSeed: single("S-02"),
      sound: single("S-03"),
      voice: single("S-04"),
    };
  }
  const garden = [];
  const atlas = classes["I-01"] || {};
  for (const key of Object.keys(atlas).sort()) {
    const v = atlas[key];
    if (v && typeof v.subtype === "string" && v.subtype.startsWith("garden-")) {
      garden.push(v);
    }
  }
  payload.garden = garden;
  const pins = single("P-02");
  payload.pins = pins === null ? [] : pins;
  return payload;
}

/* ================= accounts: magic link + sessions ================= */

export const MAGIC_TTL_MS = 15 * 60 * 1000;
export const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

function tokenHash(token) {
  return sha256Hex(`magic:${token}`);
}

/* The link road's brake (security audit, Dec 24, 2026):
 * this road stood with NO rate limit — every request
 * mailed a sign-in letter to whatever address was named
 * and wrote a token row, so a stranger could mail-bomb
 * any inbox through the house's own mailer and fill the
 * store with token rows. The counters ride the reset
 * guard store under "link:" / "linksrc:" keys (a shape
 * no email can take): at most LINK_LIMIT letters per
 * email per hour and LINK_SOURCE_LIMIT per source per
 * hour. Past a limit the road answers exactly as a
 * served request answers, with token null — the limit
 * itself cannot be used to enumerate, and the function
 * mails nothing. */
export const LINK_LIMIT = 5;
export const LINK_SOURCE_LIMIT = 30;
export const LINK_WINDOW_MS = 60 * 60 * 1000;

async function linkCount(store, key, nowMs) {
  const guard = await store.getResetGuard(key);
  if (!guard || typeof guard.windowStart !== "number"
      || nowMs - guard.windowStart >= LINK_WINDOW_MS) {
    return { count: 0, windowStart: nowMs };
  }
  return { count: guard.count || 0, windowStart: guard.windowStart };
}

/* Issues a magic-link token for an email, under the
 * adults-only rule. The store keeps only the token's
 * hash; the raw token leaves with the caller (the
 * function mails it; it is never logged or stored). */
export async function requestMagicLink(store, { email, adultConfirmed, source }, nowMs) {
  if (adultConfirmed !== true) return { ok: false, reason: "adults-only" };
  if (typeof email !== "string" || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    return { ok: false, reason: "email-shape" };
  }
  const normalized = email.toLowerCase();
  const perEmail = await linkCount(store, `link:${normalized}`, nowMs);
  if (perEmail.count >= LINK_LIMIT) return { ok: true, token: null };
  const fromSource = typeof source === "string" && source.length > 0 ? source : null;
  let perSource = null;
  if (fromSource) {
    perSource = await linkCount(store, `linksrc:${fromSource}`, nowMs);
    if (perSource.count >= LINK_SOURCE_LIMIT) return { ok: true, token: null };
  }
  const token = randomBytes(32).toString("base64url");
  await store.putMagicToken({
    hash: tokenHash(token),
    email: normalized,
    expiresAt: nowMs + MAGIC_TTL_MS,
    usedAt: null,
  });
  await store.putResetGuard({
    email: `link:${normalized}`,
    count: perEmail.count + 1,
    windowStart: perEmail.windowStart,
  });
  if (fromSource && perSource) {
    await store.putResetGuard({
      email: `linksrc:${fromSource}`,
      count: perSource.count + 1,
      windowStart: perSource.windowStart,
    });
  }
  return { ok: true, token };
}

/* Exchanges a magic token — once, before its expiry —
 * for a signed session. Creates the account on first
 * verified sign-in: one account per email, either side. */
export async function verifyMagicLink(store, { token }, nowMs, sessionSecret) {
  if (!sessionSecret) return { ok: false, reason: "door-unconfigured" };
  if (typeof token !== "string" || token.length < 16) {
    return { ok: false, reason: "token-shape" };
  }
  const record = await store.getMagicToken(tokenHash(token));
  if (!record) return { ok: false, reason: "token-unknown" };
  if (record.usedAt !== null && record.usedAt !== undefined) {
    return { ok: false, reason: "token-used" };
  }
  if (nowMs > record.expiresAt) return { ok: false, reason: "token-expired" };
  await store.markMagicTokenUsed(record.hash, nowMs);

  let account = await store.getAccountByEmail(record.email);
  if (!account) {
    account = {
      id: `acct-${sha256Hex(record.email).slice(0, 24)}`,
      email: record.email,
      createdAt: new Date(nowMs).toISOString(),
    };
    await store.putAccount(account);
  }
  const session = mintSession(account, nowMs, sessionSecret);
  return { ok: true, account, session };
}

export function signSession(payload, secret) {
  const body = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = createHmac("sha256", secret).update(body).digest("base64url");
  return `${body}.${sig}`;
}

export function readSession(session, secret, nowMs) {
  if (typeof session !== "string" || !secret) return null;
  const cut = session.lastIndexOf(".");
  if (cut < 1) return null;
  const body = session.slice(0, cut);
  const sig = session.slice(cut + 1);
  const expected = createHmac("sha256", secret).update(body).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  let payload;
  try {
    payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
  } catch {
    return null;
  }
  if (!payload || typeof payload.accountId !== "string") return null;
  if (typeof payload.exp !== "number" || nowMs > payload.exp) return null;
  return payload;
}

/* ================= session epochs (security audit, Dec 24, 2026) ================= */

/* The audit's finding: sessions were stateless 30-day
 * bearer tokens, so a stolen session survived a password
 * reset for up to thirty days — changing the password
 * locked the door but not the copies of the key already
 * out. The cure is an epoch: every account carries a
 * sessionEpoch (absent reads as 0); every minted session
 * carries it as `sv`; setting or resetting the password
 * bumps the epoch, and every session minted before the
 * bump is dead on its next checked use.
 *
 * readSession above stays the pure shape/signature/expiry
 * check the other doors use. readSessionChecked adds the
 * epoch: the payload's sv must equal the account's
 * standing epoch. Sessions minted before this cure carry
 * no sv and read as epoch 0 — they live until the
 * account's first password set/reset bumps it, and die
 * then, exactly like any epoch-0 session. */
export function sessionEpochOf(account) {
  return account && typeof account.sessionEpoch === "number"
    ? account.sessionEpoch : 0;
}

function mintSession(account, nowMs, sessionSecret) {
  return signSession(
    {
      accountId: account.id,
      email: account.email,
      exp: nowMs + SESSION_TTL_MS,
      sv: sessionEpochOf(account),
    },
    sessionSecret);
}

export async function readSessionChecked(store, session, secret, nowMs) {
  const payload = readSession(session, secret, nowMs);
  if (!payload) return null;
  const account = await store.getAccountById(payload.accountId);
  if (!account) return null;
  const sv = typeof payload.sv === "number" ? payload.sv : 0;
  if (sv !== sessionEpochOf(account)) return null;
  return payload;
}

/* Bump the epoch and persist the account; returns the
 * account as it now stands, so the caller mints the
 * keeper's fresh session against the new epoch. */
async function bumpSessionEpoch(store, account) {
  const next = { ...account, sessionEpoch: sessionEpochOf(account) + 1 };
  await store.putAccount(next);
  return next;
}

/* ================= accounts: the password road ================= */

/* Aaron's direction, Nov 30, 2026: "the standard password
 * protected account is fine. I don't understand how to
 * sign in or get my account. The passport should still
 * be an option." So the door gains the familiar road —
 * an email and a password — beside the link road, and
 * neither road moves the other.
 *
 * The password guards the DOOR only. It is not the
 * Spark's passport, it never replaces it, and it is
 * never the Spark's identity (which stays seed-derived
 * and device-held, §2.2). What is stored is a salted
 * scrypt hash in a record of its own, keyed by the
 * account id — the account record itself stays exactly
 * {id, email, createdAt}, and no hash material is ever
 * returned by any road.
 *
 * The identity law holds untouched: the account id is
 * the same pure function of the email on every road
 * (see verifyMagicLink), so a keeper who arrives by
 * password and a keeper who arrives by link at the same
 * email are the same account, and the sealed lines'
 * key — salted from that id with the Spark's seed —
 * comes out identical either way.
 *
 * The link road is the recovery road: a keeper signed
 * in by link can set a password (setPassword below), so
 * a forgotten password never strands an account.
 *
 * Aaron's ruling, Dec 19, 2026, stands over this road
 * and names its final shape: "Password accounts —
 * password at the door, magic link kept for recovery."
 * The password is a first-class road in (not a fallback),
 * the magic link stands as the recovery road, and the
 * app code stands as the apps' road. This supersedes
 * the magic-link-only shape Fork 1 was ruled in on
 * Dec 17, 2026; accounts stay optional, and no road
 * here is ever a gate to an app's own use. The ruling
 * also names the brake's second half: failures are
 * counted per SOURCE as well as per email (below), so
 * a door tried from one place against many emails
 * cools as surely as one email tried many times. */

export const PASSWORD_MIN_LENGTH = 8;
export const SIGNIN_BRAKE_THRESHOLD = 5;
export const SIGNIN_BRAKE_MS = 15 * 60 * 1000;
export const SOURCE_BRAKE_THRESHOLD = 20;
export const SOURCE_BRAKE_MS = 15 * 60 * 1000;
const SCRYPT_KEYLEN = 64;

async function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const derived = await scryptAsync(password, salt, SCRYPT_KEYLEN);
  return { salt, hash: derived.toString("hex") };
}

async function passwordMatches(password, auth) {
  const derived = await scryptAsync(password, auth.salt, SCRYPT_KEYLEN);
  const held = Buffer.from(auth.hash, "hex");
  return held.length === derived.length && timingSafeEqual(held, derived);
}

/* Creates an account with a password — the familiar
 * "Create my account". Refuses plainly: no adult
 * confirmation (accounts stay adults-only), a malformed
 * email, a password under the minimum, or an email that
 * already has an account (that keeper signs in, or
 * emails themselves a link). On success the keeper is
 * signed in, with the same session shape the link road
 * returns. */
/* The register road's brake (security audit, Dec 24,
 * 2026): account creation stood with no brake and no bot
 * check, so one source could mint accounts (and account
 * rows) without limit. At most REGISTER_SOURCE_LIMIT
 * creations per source per hour; the counter rides the
 * reset guard store under a "regsrc:" key. A bot check
 * (a challenge at the page) stays a named follow-up —
 * this brake bounds the flood either way. */
export const REGISTER_SOURCE_LIMIT = 10;

export async function registerWithPassword(store, { email, password, adultConfirmed, source }, nowMs, sessionSecret) {
  if (!sessionSecret) return { ok: false, reason: "door-unconfigured" };
  if (adultConfirmed !== true) return { ok: false, reason: "adults-only" };
  const fromSource = typeof source === "string" && source.length > 0 ? source : null;
  let regCount = null;
  if (fromSource) {
    regCount = await linkCount(store, `regsrc:${fromSource}`, nowMs);
    if (regCount.count >= REGISTER_SOURCE_LIMIT) {
      return { ok: false, reason: "register-wait", retryAfterMs: LINK_WINDOW_MS };
    }
  }
  if (typeof email !== "string" || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    return { ok: false, reason: "email-shape" };
  }
  if (typeof password !== "string" || password.length < PASSWORD_MIN_LENGTH) {
    return { ok: false, reason: "password-short" };
  }
  const normalized = email.toLowerCase();
  if (await store.getAccountByEmail(normalized)) {
    return { ok: false, reason: "account-exists" };
  }
  const account = {
    id: `acct-${sha256Hex(normalized).slice(0, 24)}`,
    email: normalized,
    createdAt: new Date(nowMs).toISOString(),
  };
  await store.putAccount(account);
  const { salt, hash } = await hashPassword(password);
  await store.putPasswordAuth({ accountId: account.id, salt, hash, updatedAt: nowMs });
  if (fromSource && regCount) {
    await store.putResetGuard({
      email: `regsrc:${fromSource}`,
      count: regCount.count + 1,
      windowStart: regCount.windowStart,
    });
  }
  const session = mintSession(account, nowMs, sessionSecret);
  return { ok: true, account, session };
}

/* One failed sign-in, counted. At the threshold the
 * email cools for SIGNIN_BRAKE_MS; attempts inside the
 * window are refused without the password being checked
 * and without the window growing. The count is held in
 * the store, per email, whether or not an account
 * stands at that email — the brake guards the door,
 * not the account. */
async function noteSigninFailure(store, email, nowMs) {
  const guard = (await store.getSigninGuard(email))
    || { email, fails: 0, lockedUntil: null };
  const fails = (guard.fails || 0) + 1;
  if (fails >= SIGNIN_BRAKE_THRESHOLD) {
    await store.putSigninGuard({ email, fails: 0, lockedUntil: nowMs + SIGNIN_BRAKE_MS });
  } else {
    await store.putSigninGuard({ email, fails, lockedUntil: null });
  }
}

/* The brake's second half (Dec 19, 2026): failures are
 * also counted per SOURCE — the network place the door
 * is being tried from, named by the function and held
 * under a "src:" key in the same guard store (no email
 * can take that shape, so the two counts never mix).
 * Twenty failures from one source cool the whole source
 * for SOURCE_BRAKE_MS, whichever emails were tried;
 * attempts inside the window are refused without the
 * password being checked, exactly as on the email side,
 * and a success from a source starts its count clean. */
function sourceGuardKey(source) {
  return `src:${source}`;
}

async function noteSourceFailure(store, source, nowMs) {
  const key = sourceGuardKey(source);
  const guard = (await store.getSigninGuard(key))
    || { email: key, fails: 0, lockedUntil: null };
  const fails = (guard.fails || 0) + 1;
  if (fails >= SOURCE_BRAKE_THRESHOLD) {
    await store.putSigninGuard({ email: key, fails: 0, lockedUntil: nowMs + SOURCE_BRAKE_MS });
  } else {
    await store.putSigninGuard({ email: key, fails, lockedUntil: null });
  }
}

/* Signs in with email + password. Every failure answers
 * one plain refusal that does not say which half was
 * wrong — and the same scrypt work is spent when there
 * is no account to match, so the door's timing does not
 * say it either. Success clears the brake count and
 * returns the same session shape verify returns. When
 * the caller names the attempt's source, the source
 * brake (noteSourceFailure) stands beside the email
 * brake: a cooled source waits, whichever email it
 * asks for, and its failures count across emails. */
export async function signInWithPassword(store, { email, password, source }, nowMs, sessionSecret) {
  if (!sessionSecret) return { ok: false, reason: "door-unconfigured" };
  if (typeof email !== "string" || typeof password !== "string") {
    return { ok: false, reason: "sign-in-failed" };
  }
  const normalized = email.toLowerCase();
  const guard = await store.getSigninGuard(normalized);
  if (guard && typeof guard.lockedUntil === "number" && nowMs < guard.lockedUntil) {
    return { ok: false, reason: "sign-in-wait", retryAfterMs: guard.lockedUntil - nowMs };
  }
  const fromSource = typeof source === "string" && source.length > 0 ? source : null;
  if (fromSource) {
    const key = sourceGuardKey(fromSource);
    const sourceGuard = await store.getSigninGuard(key);
    if (sourceGuard && typeof sourceGuard.lockedUntil === "number"
        && nowMs < sourceGuard.lockedUntil) {
      return { ok: false, reason: "sign-in-wait", retryAfterMs: sourceGuard.lockedUntil - nowMs };
    }
  }
  const account = await store.getAccountByEmail(normalized);
  const auth = account ? await store.getPasswordAuth(account.id) : null;
  let matched = false;
  if (auth) {
    matched = await passwordMatches(password, auth);
  } else {
    await scryptAsync(password, "no-account-at-this-email", SCRYPT_KEYLEN);
  }
  if (!account || !auth || !matched) {
    await noteSigninFailure(store, normalized, nowMs);
    if (fromSource) await noteSourceFailure(store, fromSource, nowMs);
    return { ok: false, reason: "sign-in-failed" };
  }
  await store.putSigninGuard({ email: normalized, fails: 0, lockedUntil: null });
  if (fromSource) {
    await store.putSigninGuard({ email: sourceGuardKey(fromSource), fails: 0, lockedUntil: null });
  }
  const session = mintSession(account, nowMs, sessionSecret);
  return { ok: true, account, session };
}

/* Sets (or replaces) the password for a signed-in
 * keeper — the recovery road's far end: arrive by link,
 * set a password, sign in with it afterwards. A keeper
 * who has just proven the account is theirs starts the
 * sign-in brake clean. */
export async function setPassword(store, account, { password }, nowMs) {
  if (typeof password !== "string" || password.length < PASSWORD_MIN_LENGTH) {
    return { ok: false, reason: "password-short" };
  }
  const { salt, hash } = await hashPassword(password);
  await store.putPasswordAuth({ accountId: account.id, salt, hash, updatedAt: nowMs });
  await store.putSigninGuard({ email: account.email, fails: 0, lockedUntil: null });
  /* A password set is a security act: every session
   * minted before it dies (session epochs, above). The
   * keeper signs in again with the new password — the
   * plain price of knowing no old copy of the key
   * still opens the door. */
  await bumpSessionEpoch(store, account);
  return { ok: true };
}

/* ================= the password reset (Nov 30, 2026) ================= */

/* Aaron, over his own screenshot of the account screen
 * failing him: "There should be a way to get your
 * password etc. Or to reset your password." He was
 * right — the password road shipped with no reset at
 * all. This is the reset, in the shape every other site
 * uses: ask for a code, the code comes by email, the
 * code sets a new password.
 *
 * The shape, held to exactly:
 *   requestPasswordReset {email}
 *     — the function's answer is ALWAYS success-shaped,
 *       whether or not an account stands at the email
 *       (no account enumeration). A code is issued only
 *       when an account does stand there, and only under
 *       the rate limit below; the raw code leaves with
 *       the caller (the function mails it through the
 *       existing mailer) and only its hash is stored.
 *   setPasswordWithCode {email, code, newPassword}
 *     — one refusal ("reset-refused") covers a wrong,
 *       expired, used, or unissued code and an unknown
 *       email alike, so the answer never says which.
 *       On success the code is burned, the password is
 *       set by the same hashing the whole road uses, and
 *       the answer is the same success shape a password
 *       sign-in returns: the keeper is signed in.
 *
 * The code: six digits, fifteen minutes, one use. Five
 * wrong tries burn it (a fresh one can be asked for,
 * under the same rate limit). Rate limit on asking:
 * at most RESET_LIMIT codes per email per
 * RESET_WINDOW_MS — past the limit the request still
 * answers success-shaped and simply issues nothing, so
 * the limit itself cannot be used to enumerate either.
 * A new code replaces the old one whole: asking again
 * kills the code before it.
 *
 * The identity law is untouched — the account is found
 * by the same email, the id is the same pure function —
 * and the link road, the passport, and the carrying
 * dealer are byte-compatible with before. */

export const RESET_TTL_MS = 15 * 60 * 1000;
export const RESET_WINDOW_MS = 60 * 60 * 1000;
export const RESET_LIMIT = 3;
export const RESET_ATTEMPT_LIMIT = 5;

function resetCodeHash(email, code) {
  return sha256Hex(`reset:${email}:${code}`);
}

/* Asks for a reset code. Total over string emails: the
 * answer is {ok:true} whether or not a code was issued;
 * `issued` and `code` are for the function (mailing, and
 * Aaron's test deployments) and never reach the HTTP
 * answer in production. */
export async function requestPasswordReset(store, { email }, nowMs) {
  if (typeof email !== "string"
      || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    return { ok: true, issued: false };
  }
  const normalized = email.toLowerCase();
  const account = await store.getAccountByEmail(normalized);
  if (!account) return { ok: true, issued: false };

  const guard = (await store.getResetGuard(normalized))
    || { email: normalized, count: 0, windowStart: nowMs };
  const inWindow = nowMs - guard.windowStart < RESET_WINDOW_MS;
  const count = inWindow ? (guard.count || 0) : 0;
  const windowStart = inWindow ? guard.windowStart : nowMs;
  if (count >= RESET_LIMIT) return { ok: true, issued: false };

  const code = String(randomInt(0, 1000000)).padStart(6, "0");
  await store.putResetCode({
    email: normalized,
    hash: resetCodeHash(normalized, code),
    expiresAt: nowMs + RESET_TTL_MS,
    usedAt: null,
    attempts: 0,
  });
  await store.putResetGuard({ email: normalized, count: count + 1, windowStart });
  return { ok: true, issued: true, code };
}

/* Sets a new password with a reset code, and signs the
 * keeper in — the same success shape signInWithPassword
 * returns. The password is set by exactly the road
 * setPassword uses: same hashing, same store record,
 * same clean start for the sign-in brake. */
export async function setPasswordWithCode(store, { email, code, newPassword }, nowMs, sessionSecret) {
  if (!sessionSecret) return { ok: false, reason: "door-unconfigured" };
  if (typeof newPassword !== "string" || newPassword.length < PASSWORD_MIN_LENGTH) {
    return { ok: false, reason: "password-short" };
  }
  const refused = { ok: false, reason: "reset-refused" };
  if (typeof email !== "string" || typeof code !== "string" || !/^\d{6}$/.test(code)) {
    return refused;
  }
  const normalized = email.toLowerCase();
  const account = await store.getAccountByEmail(normalized);
  if (!account) return refused;
  const record = await store.getResetCode(normalized);
  if (!record) return refused;
  if (record.usedAt !== null && record.usedAt !== undefined) return refused;
  if (nowMs > record.expiresAt) return refused;
  if (resetCodeHash(normalized, code) !== record.hash) {
    // A wrong code against a live record counts; enough
    // wrong tries burn the code, so a code cannot be
    // ground through inside its fifteen minutes.
    const attempts = (record.attempts || 0) + 1;
    if (attempts >= RESET_ATTEMPT_LIMIT) {
      await store.markResetCodeUsed(normalized, nowMs);
    } else {
      await store.putResetCode({ ...record, attempts });
    }
    return refused;
  }
  await store.markResetCodeUsed(normalized, nowMs);
  const { salt, hash } = await hashPassword(newPassword);
  await store.putPasswordAuth({ accountId: account.id, salt, hash, updatedAt: nowMs });
  await store.putSigninGuard({ email: account.email, fails: 0, lockedUntil: null });
  /* The reset is the compromise road: if a session was
   * stolen, this is the act that must kill it. Bump the
   * epoch first, then mint the keeper's fresh session
   * against the new epoch (session epochs, above). */
  const bumped = await bumpSessionEpoch(store, account);
  const session = mintSession(bumped, nowMs, sessionSecret);
  return { ok: true, account: bumped, session };
}

/* ================= the app code (Strike 1, Dec 17, 2026) ================= */

/* THE APP CODE — the magic link's hand-back (Strike 1,
 * passport plan; Fork 1 ruled by Aaron Dec 17, 2026:
 * the sign-in shape is the MAGIC LINK, in the apps as
 * on the website — no password is asked or stored by
 * any app, ever).
 *
 * The flow, whole: a keeper asks for a sign-in link
 * from inside an app (request-link, unchanged); the
 * link lands on the account page, which verifies it
 * and holds the session there; the keeper then asks
 * THIS door for an app code — a signed-in act — and
 * types the code into the app; the app exchanges the
 * code here for a session of its own. Same account,
 * same session shape, same seat: the app is signed in
 * with the account the link proved, and the record
 * roads (spark-get / spark-save) answer it exactly as
 * they answer the website.
 *
 * The code's discipline is the Discord link code's
 * (lib/discord-link-core.mjs), mirrored: eight
 * characters from an alphabet with no look-alikes,
 * shown as XXXX-XXXX, ten minutes, one use, and only
 * its hash is ever stored. Two differences, both
 * fences for a code that mints a session:
 *  - the seat is keyed by the ACCOUNT (one outstanding
 *    code per account; a new issue replaces the old
 *    whole), so a wrong code against a live seat can
 *    be counted — five wrong tries burn the code, as
 *    on the reset road;
 *  - the exchange names the account's EMAIL beside the
 *    code, the way the reset road does, so a code is
 *    only ever spent at its own account's door.
 * Every failure answers ONE refusal — "app-code-
 * refused" — for a wrong, spent, expired, burned, or
 * unissued code and an unknown email alike, so the
 * answer never says which. The raw code is never
 * logged, never stored, and never returned by any
 * road but the issue that mints it. */

export const APP_CODE_TTL_MS = 10 * 60 * 1000;
export const APP_CODE_ATTEMPT_LIMIT = 5;

/* No I, L, O, 0, or 1 — the link code's alphabet,
 * mirrored exactly: a code read off one screen and
 * typed on another cannot be misread into a different
 * code. */
export const APP_CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

function appCodeHash(accountId, flat) {
  return sha256Hex(`app-code:${accountId}:${flat}`);
}

/* A code as the keeper types it: any case, the dash
 * present or not, spaces forgiven. Anything that is
 * not eight alphabet characters is not a code. */
export function normalizeAppCode(code) {
  if (typeof code !== "string") return null;
  const flat = code.toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (flat.length !== 8) return null;
  for (const ch of flat) {
    if (!APP_CODE_ALPHABET.includes(ch)) return null;
  }
  return flat;
}

export function displayAppCode(flat) {
  return `${flat.slice(0, 4)}-${flat.slice(4)}`;
}

function freshAppCode() {
  let flat = "";
  for (let i = 0; i < 8; i++) {
    flat += APP_CODE_ALPHABET[randomInt(APP_CODE_ALPHABET.length)];
  }
  return flat;
}

/* Issue: the keeper, signed in (the function gates
 * this road behind the verified session), asks for a
 * code to carry the sign-in into an app. The fresh
 * code replaces any outstanding one whole; only its
 * hash is stored. No Spark need stand at the account:
 * the code grants the account's own session, and an
 * account holding no Spark yet is exactly the
 * new-device case this road exists for. */
export async function issueAppCode(store, account, nowMs) {
  const flat = freshAppCode();
  await store.putAppCode({
    accountId: account.id,
    hash: appCodeHash(account.id, flat),
    expiresAt: nowMs + APP_CODE_TTL_MS,
    usedAt: null,
    attempts: 0,
  });
  return { ok: true, code: displayAppCode(flat), expiresAt: nowMs + APP_CODE_TTL_MS };
}

/* Exchange: the app's call. The code is the proof; no
 * session rides this road. On success the code is
 * spent and the answer is the same session shape the
 * link road returns — the app holds what the website
 * holds, for the same account, keyed from the same
 * verified identity. */
export async function verifyAppCode(store, { email, code }, nowMs, sessionSecret) {
  if (!sessionSecret) return { ok: false, reason: "door-unconfigured" };
  const refused = { ok: false, reason: "app-code-refused" };
  if (typeof email !== "string"
      || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    return refused;
  }
  const flat = normalizeAppCode(code);
  if (!flat) return refused;
  const account = await store.getAccountByEmail(email.toLowerCase());
  if (!account) return refused;
  const record = await store.getAppCode(account.id);
  if (!record) return refused;
  if (record.usedAt !== null && record.usedAt !== undefined) return refused;
  if (nowMs > record.expiresAt) return refused;
  if (appCodeHash(account.id, flat) !== record.hash) {
    // A wrong code against a live seat counts; enough
    // wrong tries burn the code, so a code cannot be
    // ground through inside its ten minutes.
    const attempts = (record.attempts || 0) + 1;
    if (attempts >= APP_CODE_ATTEMPT_LIMIT) {
      await store.markAppCodeUsed(account.id, nowMs);
    } else {
      await store.putAppCode({ ...record, attempts });
    }
    return refused;
  }
  await store.markAppCodeUsed(account.id, nowMs);
  const session = mintSession(account, nowMs, sessionSecret);
  return { ok: true, account, session };
}

/* ================= the crossing hand-off (Dec 21, 2026) ================= */

/* THE HAND-OFF TOKEN — the app-to-app crossing's core
 * (spark-across-the-apps-2026-12-21 §2.3; Fork 1 RULED
 * by Aaron, Dec 21, 2026, 06:03 PST: "Yes — the Spark
 * may offer crossings"). The app code's sibling:
 * purpose-named, one use, ten minutes of life, hash
 * only at rest. A crossing names where it starts
 * (fromApp), where it lands (toApp), and the room it
 * aims at (room). The token carries the CROSSING and
 * the account it was minted under — never the record
 * itself: what travels at the receiving door is the
 * session the redeem mints, and the record moves by
 * the standing roads behind that session, additions
 * only, as the Whole Record law governs.
 *
 * FENCES, in code, not in prose:
 *  - Sparkept is never a crossing target and never a
 *    crossing source: the vault receives nothing, ever.
 *  - The mint stands behind the verified session (the
 *    function gates it); the account is the session's
 *    own, never the body's.
 *  - Every redeem failure answers ONE refusal —
 *    "handoff-refused" — for a wrong, spent, expired,
 *    or unissued token alike.
 *  - One outstanding token per account per crossing
 *    (from→to): a fresh mint replaces the old whole,
 *    as the app code replaces. */

export const HANDOFF_TTL_MS = 10 * 60 * 1000;

/* The house's crossing surfaces, by their road names.
 * Sparkept is absent by law. */
export const CROSSING_APPS = [
  "sparkfellow", "living-day", "number-witness", "payback",
  "miteshelf", "starspark", "spatt", "story-witness", "wake", "website",
];

function crossingNameOk(name) {
  return typeof name === "string" && CROSSING_APPS.includes(name);
}

/* A room name: one plain word-string the receiving app
 * maps to its own face. Short, lowercase, dashes. */
function crossingRoomOk(room) {
  return typeof room === "string" && /^[a-z0-9][a-z0-9-]{0,39}$/.test(room);
}

function handoffHash(flat) {
  return sha256Hex(`handoff:${flat}`);
}

function freshHandoffToken() {
  let flat = "";
  for (let i = 0; i < 12; i++) {
    flat += APP_CODE_ALPHABET[randomInt(APP_CODE_ALPHABET.length)];
  }
  return flat;
}

export function displayHandoffToken(flat) {
  return `${flat.slice(0, 4)}-${flat.slice(4, 8)}-${flat.slice(8)}`;
}

/* Mint: the signed-in keeper's Spark offers a crossing;
 * the offering app asks the door for the token. The raw
 * token leaves in this answer and nowhere else; the
 * door keeps only its hash, the crossing, and the
 * account it was minted under. */
export async function issueHandoff(store, account, { fromApp, toApp, room }, nowMs) {
  if (!crossingNameOk(fromApp) || !crossingNameOk(toApp) || fromApp === toApp) {
    return { ok: false, reason: "crossing-refused" };
  }
  if (!crossingRoomOk(room)) {
    return { ok: false, reason: "crossing-refused" };
  }
  const flat = freshHandoffToken();
  await store.putHandoff({
    hash: handoffHash(flat),
    accountId: account.id,
    fromApp, toApp, room,
    expiresAt: nowMs + HANDOFF_TTL_MS,
    usedAt: null,
  });
  return { ok: true, token: displayHandoffToken(flat), expiresAt: nowMs + HANDOFF_TTL_MS };
}

/* Redeem: the receiving app's call. The token is the
 * proof; no session rides this road. On success the
 * token is spent and the answer is the session the
 * link road mints, plus the crossing it carried — so
 * the receiving app seats the same Spark and lands the
 * keeper at the named room. */
/* The redeem brake (security audit, Dec 24, 2026): the
 * token itself is a ~59-bit secret, so guessing was
 * already infeasible; this brake is defense in depth,
 * mirroring the by-code road's shape — HANDOFF limits
 * failed redeems per source, then the source cools and
 * even a true token waits (the keeper re-mints in ten
 * minutes; the token's own life is ten minutes). Misses
 * ride the sign-in guard store under a "handoff:" key. */
export const HANDOFF_SOURCE_LIMIT = 20;

export async function redeemHandoff(store, { token, source }, nowMs, sessionSecret) {
  if (!sessionSecret) return { ok: false, reason: "door-unconfigured" };
  const refused = { ok: false, reason: "handoff-refused" };
  const fromSource = typeof source === "string" && source.length > 0 ? source : null;
  if (fromSource) {
    const guard = await store.getSigninGuard(sourceGuardKey(`handoff:${fromSource}`));
    if (guard && typeof guard.lockedUntil === "number" && nowMs < guard.lockedUntil) {
      return { ok: false, reason: "handoff-wait", retryAfterMs: guard.lockedUntil - nowMs };
    }
  }
  const miss = async () => {
    if (fromSource) {
      const key = sourceGuardKey(`handoff:${fromSource}`);
      const guard = (await store.getSigninGuard(key))
        || { email: key, fails: 0, lockedUntil: null };
      const fails = (guard.fails || 0) + 1;
      if (fails >= HANDOFF_SOURCE_LIMIT) {
        await store.putSigninGuard({ email: key, fails: 0, lockedUntil: nowMs + SIGNIN_BRAKE_MS });
      } else {
        await store.putSigninGuard({ email: key, fails, lockedUntil: null });
      }
    }
    return refused;
  };
  const flat = typeof token === "string"
    ? token.toUpperCase().replace(/[^A-Z0-9]/g, "") : "";
  if (flat.length !== 12) return miss();
  for (const ch of flat) {
    if (!APP_CODE_ALPHABET.includes(ch)) return miss();
  }
  const record = await store.getHandoffByHash(handoffHash(flat));
  if (!record) return miss();
  if (record.usedAt !== null && record.usedAt !== undefined) return refused;
  if (nowMs > record.expiresAt) return refused;
  const account = await store.getAccountById(record.accountId);
  if (!account) return refused;
  await store.markHandoffUsed(record.hash, nowMs);
  const session = mintSession(account, nowMs, sessionSecret);
  return {
    ok: true, account, session,
    crossing: { fromApp: record.fromApp, toApp: record.toApp, room: record.room },
  };
}

/* ================= the by-code road (One Link, Dec 20, 2026) ================= */

/* THE ONE LINK — Aaron's ruling, Dec 20, 2026: "Someone
 * should be able to simply paste their full passport
 * code and link their spark in that way." Until this
 * road, every Spark road at the door stood behind a
 * session: the code could only CONFIRM a seat the
 * session carried. This road makes the code the link
 * itself — session-less, standing beside verify-app-
 * code before the session gate.
 *
 * The shape, held to exactly (one-link-design-2026-12-20
 * §2):
 *  - the code is normalized (trim, uppercase), judged
 *    by its shape, then by the record engine's own
 *    parse (Core.parsePassportCode, through the
 *    handler's engine adapter — the same adapter the
 *    save and seat roads take). A string that is not a
 *    true passport is refused before any lookup.
 *  - the brake, per SOURCE, in the password brake's
 *    shape (one counter where the password road has
 *    two, since no email stands here): TEN failed
 *    tries cool the source for fifteen minutes. Inside
 *    the cooling the code is not even looked up, and
 *    the window does not grow. A success clears the
 *    source's count. The source is named by the
 *    function from the request's connection headers
 *    and used ONLY as the brake's key — never logged,
 *    never returned, never stored anywhere else. Its
 *    guard rows ride the sign-in guard store under a
 *    "bycode:" key, a shape no email can take, so the
 *    two brakes never mix.
 *  - the lookup is the store's standing primitive,
 *    getSparkRecordByPassport — GOVERNING records
 *    only. A displaced Spark RESTING under an account
 *    is not fetched by this road: re-seating a resting
 *    Spark stays the door's deliberate act behind a
 *    session (seatSparkRecord), as the passport-
 *    governs law stands.
 *  - the answer carries the record and its passport,
 *    and nothing else: NO session is minted (seating
 *    is not signing in), no account id, no email, no
 *    updated-at — nothing that names the account
 *    behind the code. The record travels verbatim, as
 *    readSparkRecord carries it.
 *
 * THE REFUSAL IS ONE REFUSAL. Malformed, unparseable,
 * unknown, and cooling all answer "code-refused" — the
 * door never says which, exactly as "app-code-refused"
 * never says which half failed. A cooling answer may
 * carry retryAfterMs: it names a wait, never a
 * which-half — the sign-in road's standing precedent.
 * Every failed try counts toward the brake, malformed
 * ones included: a try at this road is a try.
 *
 * The code itself is never logged and never stored by
 * this road: it is a lookup key, held for the lookup
 * only. (The record it names carries the passport
 * inside it, as every record does — that is the seat's
 * own standing shape, not this road's doing.) */

export const PASSPORT_SHAPE = /^SPK1-[A-Z0-9-]{4,64}$/;
export const CODE_BRAKE_THRESHOLD = 10;
export const CODE_BRAKE_MS = 15 * 60 * 1000;

/* The by-code brake's key in the sign-in guard store.
 * No email can take this shape (it holds no "@"), so
 * the by-code count and the sign-in counts never mix. */
function codeSourceGuardKey(source) {
  return `bycode:${source}`;
}

/* One failed by-code try, counted — noteSourceFailure's
 * twin at this road's threshold: at ten the source
 * cools for CODE_BRAKE_MS and the count starts over
 * behind the window; attempts inside the window are
 * refused before this is ever reached, so the window
 * never grows. */
async function noteCodeFailure(store, source, nowMs) {
  const key = codeSourceGuardKey(source);
  const guard = (await store.getSigninGuard(key))
    || { email: key, fails: 0, lockedUntil: null };
  const fails = (guard.fails || 0) + 1;
  if (fails >= CODE_BRAKE_THRESHOLD) {
    await store.putSigninGuard({ email: key, fails: 0, lockedUntil: nowMs + CODE_BRAKE_MS });
  } else {
    await store.putSigninGuard({ email: key, fails, lockedUntil: null });
  }
}

/* Fetches the governing Whole Record a passport code
 * names — the One Link's core. The engine adapter is
 * the handler's standing adapter (the save/seat roads'
 * shape), here carrying the passport parse beside
 * validate and union. When the engine cannot stand,
 * the road fails closed the way the save road does
 * ("spark-record-unavailable") and nothing is looked
 * up; every failure OF THE CODE is the one refusal. */
export async function fetchSparkRecordByPassport(store, { passport }, engine, nowMs, source) {
  if (!engine || typeof engine.parsePassport !== "function") {
    return { ok: false, reason: "spark-record-unavailable" };
  }
  const refused = { ok: false, reason: "code-refused" };
  const fromSource = typeof source === "string" && source.length > 0 ? source : null;

  /* The brake stands first: inside the cooling the
   * code is not even looked up — not parsed, not
   * sought — and the attempt does not count, so the
   * window never grows. */
  if (fromSource) {
    const guard = await store.getSigninGuard(codeSourceGuardKey(fromSource));
    if (guard && typeof guard.lockedUntil === "number" && nowMs < guard.lockedUntil) {
      return { ok: false, reason: "code-refused", retryAfterMs: guard.lockedUntil - nowMs };
    }
  }
  const fail = async () => {
    if (fromSource) await noteCodeFailure(store, fromSource, nowMs);
    return refused;
  };

  /* Judge the code: shape first, then the engine's own
   * parse. A string that is not a true passport is
   * refused before any lookup. */
  if (typeof passport !== "string") return fail();
  const normalized = passport.trim().toUpperCase();
  if (!PASSPORT_SHAPE.test(normalized)) return fail();
  let parsed = null;
  try {
    parsed = engine.parsePassport(normalized);
  } catch {
    parsed = null;
  }
  if (!parsed) return fail();

  /* The lookup: governing records only — a resting
   * Spark's code finds nothing here, by the law above. */
  const held = await store.getSparkRecordByPassport(normalized);
  if (!held) return fail();

  /* A success clears the source's count, as a sign-in
   * success clears its brake. */
  if (fromSource) {
    await store.putSigninGuard({
      email: codeSourceGuardKey(fromSource), fails: 0, lockedUntil: null,
    });
  }
  return { ok: true, record: held.text, passport: held.passport };
}

/* ================= the carrier: push / pull / end ================= */

/* Append-only push: lines the store does not hold by id
 * are added; a held line is never edited. Child-marked
 * lines are refused and named. Returns what was accepted
 * and what was refused — nothing is silently dropped. */
export async function pushLines(store, accountId, lines) {
  if (!Array.isArray(lines)) return { ok: false, reason: "lines-shape" };
  const accepted = [];
  const refused = [];
  for (const line of lines) {
    if (!line || typeof line.lineId !== "string"
        || typeof line.address !== "string" || !("value" in line)) {
      refused.push({ address: String(line?.address || "?"), reason: "line-shape" });
      continue;
    }
    if (line.lineId !== lineIdFor(line.address, line.value)) {
      refused.push({ address: line.address, reason: "line-id-mismatch" });
      continue;
    }
    /* Sealed lines (Account-Carried Travel, design §3.2):
     * the value is an envelope this door cannot open, so
     * the value-shape child check cannot read it — for
     * sealed lines the fence stands on the surfaces, where
     * the data is visible and child-marked records are
     * refused before dealing. The lineId check above still
     * binds the envelope whole: a tampered seal fails it,
     * exactly as a tampered value does. */
    const sealed = line.value && typeof line.value === "object"
      && !Array.isArray(line.value)
      && line.value.sealed === "v1" && typeof line.value.ct === "string";
    if (!sealed && isChildMarked(line.value)) {
      refused.push({ address: line.address, reason: "child-record-never-syncs" });
      continue;
    }
    if (await store.hasLine(accountId, line.lineId)) continue;
    await store.putLine(accountId, line);
    accepted.push(line.lineId);
  }
  return { ok: true, accepted, refused };
}

export async function pullLines(store, accountId) {
  const lines = await store.getLines(accountId);
  return { ok: true, lines };
}

/* ------------------------------------------------------------------ */
/* The account holds the Spark (Dec 1, 2026 — Aaron's ruling after    */
/* the record-362 phone proof failed: "The account needs to be        */
/* updated with the spark you already have. Or update when you get    */
/* a new spark with your passport. Or update automatically when       */
/* items are bought etc.")                                            */
/*                                                                    */
/* The signed-in account stores the keeper's Whole Record text        */
/* server-side, VERBATIM, in one seat keyed by the account id. The    */
/* two actions below are the only roads to that seat, and both take   */
/* the account id from the function's verified session — never from   */
/* anything the client supplies (Safety §1). The record engine is     */
/* injected (lib/spark-record-core.mjs loads the site's own Whole     */
/* Record module), so the validation law is the record's own law:     */
/* a record must parse and carry a verified passport, and a sealed    */
/* record whose seal does not check out is refused whole (§3).        */
/*                                                                    */
/* One keeper, one Spark: a save whose passport differs from the      */
/* passport already standing in the seat is refused by name — an      */
/* account never silently trades one Spark for another. Switching     */
/* Sparks is the passport door's deliberate act, and since Dec 3,     */
/* 2026 (Aaron's ruling: the passport governs) that act has its own   */
/* road — seatSparkRecord below: the seated Spark takes the seat,     */
/* the displaced Spark's record rests whole, and nothing a keeper     */
/* carries is lost in the trade. Nothing here overwrites in silence.  */
/* ------------------------------------------------------------------ */

/* The plain record a presented text carries (Dec 29,
 * 2026 — the door cure): through the injected engine's
 * opening when the adapter carries one; the presented
 * text itself when it does not. A plain text opens to
 * itself either way; a packed text the validation has
 * already proven opens whole — and an opening that
 * somehow failed falls back to the presented text
 * rather than storing nothing. The seat only ever
 * holds plain records: an envelope is a travelling
 * form, never a standing one. */
function openedSeatText(engine, text) {
  if (engine && typeof engine.open === "function") {
    const opened = engine.open(text);
    if (typeof opened === "string" && opened) return opened;
  }
  return text;
}

export async function saveSparkRecord(store, accountId, text, engine, nowMs) {
  if (!engine || typeof engine.validate !== "function") {
    return { ok: false, reason: "spark-record-unavailable" };
  }
  const verdict = engine.validate(text);
  if (!verdict.ok) return { ok: false, reason: verdict.reason };
  const standing = await store.getSparkRecord(accountId);
  if (standing && standing.passport !== verdict.passport) {
    return { ok: false, reason: "spark-record-other-spark" };
  }
  /* The sync ruling (Aaron, Dec 3, 2026): sync is a
   * union in both directions, and the passport comes
   * away whole. A same-Spark save therefore never
   * overwrites the standing record with a thinner one:
   * what is stored is the union of what the account
   * held and what was presented — additions-only, the
   * honester origin standing — so nothing the account
   * holds can be lost by a sync from a device that
   * carries less. (Where the standing copy will not
   * read, the presented record stands alone: a damaged
   * copy is refused whole, and the valid record is the
   * heal, as it has always been.) A save into an empty
   * seat is stored as the record it presents — for a
   * plain save, verbatim, the Update Gate's
   * byte-identical road untouched; for a save that
   * travelled packed, as the plain record it opens to
   * (Dec 29, 2026 — the door cure): the seat holds
   * records, never envelopes. */
  let seatText = openedSeatText(engine, text);
  if (standing && typeof engine.union === "function") {
    const union = engine.union(standing.text, text);
    if (union.ok) seatText = union.text;
  }
  await store.putSparkRecord({
    accountId,
    passport: verdict.passport,
    text: seatText,
    updatedAt: typeof nowMs === "number" ? nowMs : Date.now(),
  });
  return { ok: true, passport: verdict.passport };
}

export async function readSparkRecord(store, accountId) {
  const held = await store.getSparkRecord(accountId);
  return { ok: true, record: held ? held.text : null };
}

/* ------------------------------------------------------------------ */
/* THE CARD STRIKE (Dec 19, 2026 — Aaron's ruling of the   */
/* morning: "Go — offer the download once per account").   */
/*                                                                    */
/* The passport card's picture is offered ONCE per         */
/* account. The account carries the mark: struck once,     */
/* with its date, in a small keeping beside the Spark's    */
/* seat — never inside the Whole Record, which this road   */
/* never reads or writes. Before the strike, the save      */
/* stands open on the surfaces where the card lives (the   */
/* account's card download, the app's save-its-picture);   */
/* once struck, every surface's save reads the strike      */
/* and its date and serves the download no more.           */
/*                                                                    */
/* The strike is idempotent and first-date-true: a strike  */
/* asked over a standing strike answers with the standing  */
/* strike's own date and alreadyStruck, and never moves    */
/* the mark. The clearing (clearCardStrike) is the         */
/* re-issue: it runs on the support road alone, on the     */
/* keeper's word — no keeper-facing surface clears it —    */
/* and restores the offer exactly once more. A lost phone  */
/* never means a lost card forever.                        */
/*                                                                    */
/* The honesty fence stands in the words every surface     */
/* speaks: the saved picture can be copied, like any       */
/* picture. The once is the ceremony and the record of     */
/* the striking, never a lock — and nothing here claims   */
/* otherwise.                                              */
/* ------------------------------------------------------------------ */

export async function readCardStrike(store, accountId) {
  const held = await store.getCardStrike(accountId);
  return { ok: true, struck: !!held, struckAt: held ? held.struckAt : null };
}

export async function strikeCard(store, accountId, nowMs) {
  const standing = await store.getCardStrike(accountId);
  if (standing) {
    return { ok: true, struck: true, struckAt: standing.struckAt, alreadyStruck: true };
  }
  const at = typeof nowMs === "number" ? nowMs : Date.now();
  const struckAt = new Date(at).toISOString().slice(0, 10);
  await store.putCardStrike({ accountId, struckAt, struckAtMs: at });
  return { ok: true, struck: true, struckAt, alreadyStruck: false };
}

/** The re-issue clearing — the support road's act, on the
 *  keeper's word alone. Not wired to any keeper-facing
 *  surface: the function reaches it only behind the
 *  support secret. */
export async function clearCardStrike(store, accountId) {
  await store.deleteCardStrike(accountId);
  return { ok: true, struck: false };
}

/* The passport seating (Dec 3, 2026 — Aaron's ruling
 * after meeting the resurrection himself: an account
 * never holds two Sparks at a time; when a keeper
 * brings a Spark in by passport, THAT Spark governs
 * the entire account from then on, and sign-in returns
 * it ever after. The game took this seat in v0.29.0;
 * this is the same law on the site.)
 *
 * What a seating does, in order:
 *  - the presented record is validated by the same law
 *    as every save (parses, carries a verified passport,
 *    a damaged seal refused whole);
 *  - a DIFFERENT Spark standing in the seat is displaced
 *    gently: its record is preserved WHOLE in the
 *    resting seat under its own passport — never
 *    deleted, never merged away — before the new
 *    governing record is written;
 *  - if the incoming Spark governed here before, its
 *    resting record unions back into what is presented
 *    (additions-only), so its carries come home with
 *    it; a resting copy that will not read is refused
 *    whole — left resting, unapplied — and the
 *    presented record seats alone;
 *  - the SAME Spark re-seated takes the union of the
 *    standing record and the presented one, so a
 *    thinner presentation (a passport carries identity
 *    only — Aaron's items clause, Dec 3, 2026) can
 *    never thin what the account holds: every good,
 *    card, honour, Ember movement, worn item and team
 *    member standing in the account still stands after
 *    the re-seat.
 * The account's other holdings — its carried lines, its
 * purchases — are not this seat's business and are
 * never touched here.
 *
 * Two doors reach this act, both behind the verified
 * session: the spark-seat action (the record itself
 * presents its passport, seal-checked) and the
 * confirmed save (spark-save with reseat:true and the
 * incoming passport presented outright — the road the
 * app's governed round speaks). An ordinary save
 * without the confirmation still meets the plain
 * fence: refused by name, nothing changed. */
export async function seatSparkRecord(store, accountId, text, engine, nowMs, presentedPassport) {
  if (!engine || typeof engine.validate !== "function"
      || typeof engine.union !== "function") {
    return { ok: false, reason: "spark-record-unavailable" };
  }
  const verdict = engine.validate(text);
  if (!verdict.ok) return { ok: false, reason: verdict.reason };
  /* Where the road asks the keeper to present the
   * incoming Spark's passport outright (the confirmed
   * save road), the presented passport must be the
   * record's own — a re-seat attempted without it, or
   * with another Spark's, is refused and changes
   * nothing. */
  if (typeof presentedPassport === "string"
      && presentedPassport !== verdict.passport) {
    return { ok: false, reason: "spark-record-passport-mismatch" };
  }
  const at = typeof nowMs === "number" ? nowMs : Date.now();
  const standing = await store.getSparkRecord(accountId);

  if (standing && standing.passport !== verdict.passport) {
    /* A seat change: work out the incoming Spark's full
     * record BEFORE anything is written, so a refusal
     * leaves every seat exactly as it stood. The seat
     * takes the PLAIN record (Dec 29, 2026 — the door
     * cure): a Spark seated from its packed travelling
     * form is seated as the record it opens to. */
    let seatText = openedSeatText(engine, text);
    let restingRefused = false;
    const resting = await store.getRestingSparkRecord(accountId, verdict.passport);
    if (resting && resting.text) {
      const union = engine.union(resting.text, text);
      if (union.ok) seatText = union.text;
      else restingRefused = true;
    }
    await store.putRestingSparkRecord({
      accountId,
      passport: standing.passport,
      text: standing.text,
      updatedAt: at,
    });
    await store.putSparkRecord({
      accountId,
      passport: verdict.passport,
      text: seatText,
      updatedAt: at,
    });
    return {
      ok: true, passport: verdict.passport,
      reseated: true, displaced: standing.passport, restingRefused,
    };
  }

  if (standing) {
    /* The same Spark, re-seated: the account keeps the
     * union. If the standing copy will not read (a
     * damaged copy is refused whole — nothing of it is
     * applied), the presented record seats alone, which
     * is the heal the plain save has always offered. */
    const union = engine.union(standing.text, text);
    await store.putSparkRecord({
      accountId,
      passport: verdict.passport,
      text: union.ok ? union.text : openedSeatText(engine, text),
      updatedAt: at,
    });
    return { ok: true, passport: verdict.passport, merged: union.ok };
  }

  await store.putSparkRecord({
    accountId,
    passport: verdict.passport,
    text: openedSeatText(engine, text),
    updatedAt: at,
  });
  return { ok: true, passport: verdict.passport, seated: true };
}

/* Account end: TRUE deletion of the door's copy — the
 * account, its magic tokens, its password hash, its
 * reset codes and guards, its app code, and its sign-in
 * guard, every carried line, and every Spark record
 * the account holds, the governing seat and the resting
 * seats alike.
 * The account page names that Spark consequence in
 * plain words before the act (Dec 1, 2026, Safety §5).
 * Sessions are stateless signatures over the account id;
 * with the account gone, readSession's account check in
 * the function refuses them. The device record is not
 * here and is untouched. */
export async function endAccount(store, account) {
  const counts = await store.deleteAccountData(account.id, account.email);
  return { ok: true, deleted: counts };
}
