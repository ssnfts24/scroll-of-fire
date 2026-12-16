/*
 * The Discord link's core — the door end of the account
 * link (Dec 5, 2026, Aaron's direction; the checkpoint
 * is your_files/account-link-spark-room-checkpoint-
 * 2026-12-05.md, and the bot end has stood complete
 * against this contract since that day).
 *
 * What crosses this door is PRESENCE ONLY: the Spark's
 * name, its kind, its colour, and its page address. The
 * Whole Record itself never crosses: presence is derived
 * live, at every answer, from the account's standing
 * record by the site's own birth code (the engine
 * spark-record-core.mjs loads), so a re-seated Spark is
 * the Spark that stands, and nothing about the record
 * beyond those four facts is ever read out.
 *
 * The flow: a signed-in keeper asks the door for a
 * one-time code (issue); in Discord they speak it; the
 * bot calls verify with the code and their Discord id,
 * and the code — the proof, no session, no credential —
 * is spent for a grant: this Discord seat stands linked
 * to this account. The bot's hourly sweep asks standing
 * by Discord id and forgets a link the door no longer
 * holds; revoke (the keeper's own act at the door) and
 * the account's end both delete the grant and any
 * outstanding code.
 *
 * Codes: eight characters from an alphabet with no
 * look-alikes, ten minutes, one use, and only the
 * code's hash is ever stored. A new issue replaces the
 * account's outstanding code whole, the way a new reset
 * code replaces the old.
 *
 * Refusals, by the contract the bot speaks:
 *  - a wrong, spent, or expired code is one refusal,
 *    "link-code-refused";
 *  - a Discord seat already linked to a DIFFERENT
 *    account is refused "seat-linked", and the code is
 *    NOT spent, so the keeper can unlink the old seat
 *    or revoke at the door and speak the same code
 *    again inside its ten minutes;
 *  - an account holding no Spark is refused at issue,
 *    "no-spark-at-the-door": there is no presence to
 *    grant. A standing record whose seal reads damaged
 *    is refused whole at issue too, "spark-record-
 *    damaged", the same mercy-no: a damaged record is
 *    never read out in part, here or anywhere.
 * A keeper re-linking their own account to a new seat
 * moves the grant: the old seat's grant is deleted in
 * the same act, so one account stands at one seat.
 */

import { randomInt } from "node:crypto";
import { sha256Hex } from "./accounts-core.mjs";

export const LINK_CODE_TTL_MS = 10 * 60 * 1000;

/* No I, L, O, 0, or 1: a code read aloud or typed from
 * a phone cannot be misheard into a different code. */
export const LINK_CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

const SITE_BASE = "https://codexofreality.org";

function linkCodeHash(normalized) {
  return sha256Hex(`discord-link:${normalized}`);
}

/* A code as the keeper speaks it: any case, the dash
 * present or not, spaces forgiven. Anything that is
 * not eight alphabet characters is not a code. */
export function normalizeLinkCode(code) {
  if (typeof code !== "string") return null;
  const flat = code.toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (flat.length !== 8) return null;
  for (const ch of flat) {
    if (!LINK_CODE_ALPHABET.includes(ch)) return null;
  }
  return flat;
}

function freshLinkCode() {
  let flat = "";
  for (let i = 0; i < 8; i++) {
    flat += LINK_CODE_ALPHABET[randomInt(LINK_CODE_ALPHABET.length)];
  }
  return flat;
}

export function displayLinkCode(flat) {
  return `${flat.slice(0, 4)}-${flat.slice(4)}`;
}

/**
 * The four presence facts for an account's standing
 * record, or a refusal naming why none can be read:
 *  - { ok:false, reason:"no-spark-at-the-door" } when
 *    the account holds no record;
 *  - { ok:false, reason:"spark-record-damaged" } when
 *    the record will not parse or its seal is damaged
 *    (refused whole, never read out in part);
 *  - { ok:true, presence:{name, kind, color, page} }.
 * The engine is the site's own birth code, loaded by
 * spark-record-core.mjs ({ Core, Whole }); the record
 * text itself is read here and nowhere beyond.
 */
export function presenceForRecordText(engine, text) {
  if (typeof text !== "string" || !text) {
    return { ok: false, reason: "no-spark-at-the-door" };
  }
  if (!engine || !engine.Core || !engine.Whole) {
    return { ok: false, reason: "spark-record-unavailable" };
  }
  let rec = null;
  try {
    rec = engine.Whole.parse(text, engine.Core);
  } catch {
    return { ok: false, reason: "spark-record-damaged" };
  }
  if (!rec || !rec.passportCode) {
    return { ok: false, reason: "no-spark-at-the-door" };
  }
  if (rec.sealState === "damaged") {
    return { ok: false, reason: "spark-record-damaged" };
  }
  const parsed = engine.Core.parsePassportCode(rec.passportCode);
  if (!parsed || !parsed.companion) {
    return { ok: false, reason: "spark-record-damaged" };
  }
  const companion = parsed.companion;
  const name = parsed.name || companion.name;
  const seedParts = engine.Core.parseSeed(parsed.seed);
  const nonce = seedParts ? seedParts.nonce : "";
  const slug = `${String(name).toLowerCase().replace(/[^a-z0-9]/g, "")}-${nonce}`;
  return {
    ok: true,
    presence: {
      name,
      kind: companion.kindName,
      color: companion.palette.body,
      page: `${SITE_BASE}/spark/${slug}`,
    },
  };
}

/* Presence for the account as it stands NOW, read off
 * its stored record. The one derivation every answer
 * below shares, so issue, verify, standing, and status
 * can never drift into two ideas of who stands there. */
async function presenceForAccount(store, engine, accountId) {
  const held = await store.getSparkRecord(accountId);
  if (!held) return { ok: false, reason: "no-spark-at-the-door" };
  return presenceForRecordText(engine, held.text);
}

/**
 * Issue: the keeper, signed in, asks for a link code.
 * The account must hold a Spark (its presence is what
 * the link grants); the fresh code replaces any
 * outstanding one whole, and only its hash is stored.
 */
export async function issueLinkCode(store, account, engine, nowMs) {
  const presence = await presenceForAccount(store, engine, account.id);
  if (!presence.ok) return presence;
  const flat = freshLinkCode();
  await store.deleteLinkCodesForAccount(account.id);
  await store.putLinkCode({
    hash: linkCodeHash(flat),
    accountId: account.id,
    expiresAt: nowMs + LINK_CODE_TTL_MS,
    usedAt: null,
  });
  return {
    ok: true,
    code: displayLinkCode(flat),
    expiresAt: nowMs + LINK_CODE_TTL_MS,
  };
}

/**
 * Verify: the bot's call. The code is the proof; no
 * session rides this road. On success the code is
 * spent, the grant stands (moved, if the keeper's own
 * grant stood at another seat), and the answer is the
 * presence and nothing else.
 */
export async function verifyLinkCode(store, { code, discordId }, engine, nowMs) {
  const refused = { ok: false, reason: "link-code-refused" };
  const flat = normalizeLinkCode(code);
  if (!flat) return refused;
  if (typeof discordId !== "string" || !discordId) return refused;
  const record = await store.getLinkCode(linkCodeHash(flat));
  if (!record) return refused;
  if (record.usedAt !== null && record.usedAt !== undefined) return refused;
  if (nowMs > record.expiresAt) return refused;

  /* The seat fence, before anything is spent: a seat
   * held by a different account refuses, and the code
   * stays live for its keeper. */
  const seatGrant = await store.getLinkGrantBySeat(discordId);
  if (seatGrant && seatGrant.accountId !== record.accountId) {
    return { ok: false, reason: "seat-linked" };
  }

  const account = await store.getAccountById(record.accountId);
  if (!account) return refused;
  /* Presence is derived at this moment, from the
   * record as it stands: if the Spark no longer stands
   * at the door (or its record reads damaged), the
   * code cannot be honoured, and it is not spent; the
   * one refusal covers it, as the contract names one
   * refusal for a code that cannot be used. */
  const presence = await presenceForAccount(store, engine, account.id);
  if (!presence.ok) return refused;

  await store.markLinkCodeUsed(record.hash, nowMs);
  const own = await store.getLinkGrantByAccount(account.id);
  if (own && own.discordId !== discordId) {
    await store.deleteLinkGrantBySeat(own.discordId);
  }
  await store.putLinkGrant({
    discordId,
    accountId: account.id,
    createdAt: own ? own.createdAt : nowMs,
    updatedAt: nowMs,
  });
  return { ok: true, presence: presence.presence };
}

/**
 * Standing: the bot's hourly sweep, by Discord id. The
 * grant is the door's word; presence rides it when the
 * Spark's face can be derived. A grant whose account
 * or Spark no longer stands answers standing:false, so
 * the sweep forgets it; a damaged record keeps the
 * link standing (the Spark stands; its face cannot be
 * read out, and the sweep learns nothing false).
 */
export async function linkStanding(store, { discordId }, engine) {
  if (typeof discordId !== "string" || !discordId) {
    return { ok: true, standing: false };
  }
  const grant = await store.getLinkGrantBySeat(discordId);
  if (!grant) return { ok: true, standing: false };
  const account = await store.getAccountById(grant.accountId);
  if (!account) return { ok: true, standing: false };
  const presence = await presenceForAccount(store, engine, account.id);
  if (!presence.ok) {
    if (presence.reason === "no-spark-at-the-door") {
      return { ok: true, standing: false };
    }
    return { ok: true, standing: true };
  }
  return { ok: true, standing: true, presence: presence.presence };
}

/**
 * Status: the account page's own view of its link,
 * behind the keeper's session (the function gates it).
 */
export async function linkStatus(store, account, engine) {
  const grant = await store.getLinkGrantByAccount(account.id);
  if (!grant) return { ok: true, linked: false };
  const out = { ok: true, linked: true };
  const presence = await presenceForAccount(store, engine, account.id);
  if (presence.ok) out.presence = presence.presence;
  return out;
}

/**
 * Revoke: the keeper's act at the door. The grant and
 * any outstanding code are deleted; the bot learns it
 * on its next sweep and archives the room.
 */
export async function revokeLink(store, account) {
  await store.deleteLinkGrantsForAccount(account.id);
  await store.deleteLinkCodesForAccount(account.id);
  return { ok: true };
}
