/*
 * The Circle's side of the door — the pure law (Build A,
 * Stage 2; design: circle-farm-app-design-2026-11-29).
 *
 * WHY A SIBLING, NOT A SECOND FAMILY IN accounts-core:
 * the accounts store is per-account by construction —
 * sync_lines rows are keyed accountId:lineId and
 * pullLines returns only the caller's own lines. A Circle
 * is the opposite shape: ONE line space shared by several
 * accounts, gated by membership. Carrying it inside the
 * accounts function would mean changing that function's
 * isolation contract — and risking the live Whole Record
 * road — so the Circle rides its own function (circles.mjs)
 * over the same Atlas database and the same door session,
 * with the same append-only, content-addressed discipline:
 *
 *   · a circle's lines are SEALED on the member's surface
 *     (circle-door.js: HKDF-SHA256 from the circle's own
 *     secret, salted by the circle id, AES-256-GCM) — the
 *     door stores ciphertext it cannot read, exactly as
 *     the Whole Record dealer deals. An UNSEALED circle
 *     line is refused outright: there is no honest reason
 *     for one to exist.
 *   · every line's id is the content address of its
 *     (opaque) address + envelope — a tampered line fails
 *     its own id and is refused by name (the accounts
 *     pushLines law, carried whole);
 *   · append-only: a held line is never edited; a line
 *     already held is a held line, not an error;
 *   · membership is the roster: account ids held by the
 *     store (metadata, like an account's existence at the
 *     accounts door — the door can see THAT a circle
 *     stands and who belongs; it cannot read a word of
 *     what the circle holds);
 *   · joining takes an invite: the inviter's surface asks
 *     the door to hold the invite CODE'S HASH (the magic
 *     token's discipline — hashes only, single use,
 *     expiring); the code itself, which carries the
 *     circle's secret, never touches the door.
 *
 * Sessions are the door's own (accounts-core readSession,
 * ACCOUNTS_SESSION_SECRET): one sign-in opens both doors.
 */

import { canonical, lineIdFor, sha256Hex } from "./accounts-core.mjs";

export { canonical, lineIdFor, sha256Hex };

export const CIRCLE_ID_SHAPE = /^[a-z0-9-]{8,64}$/;
export const INVITE_TTL_MS = 14 * 24 * 60 * 60 * 1000; // a fortnight to come home

function isCircleId(id) {
  return typeof id === "string" && CIRCLE_ID_SHAPE.test(id);
}

/* A sealed circle line, standing up: the envelope the
 * door may hold — opaque address, sealed value, and the
 * content address that must check out over both. */
function lineShapeOk(line) {
  return Boolean(line) && typeof line === "object" &&
    typeof line.address === "string" && line.address.startsWith("s1:") &&
    line.value && typeof line.value === "object" &&
    line.value.sealed === "v1" &&
    typeof line.value.n === "string" && typeof line.value.ct === "string" &&
    typeof line.lineId === "string" && /^[0-9a-f]{64}$/.test(line.lineId);
}

/* Create a circle: the session account becomes its
 * founding keeper and first roster member. The id is the
 * creator's surface's own (generated with the secret);
 * a standing id is never taken over. */
export async function createCircle(store, account, { circleId } = {}, nowMs) {
  if (!isCircleId(circleId)) return { ok: false, reason: "circle-id-shape" };
  const standing = await store.getCircle(circleId);
  if (standing) return { ok: false, reason: "circle-stands" };
  const circle = {
    id: circleId,
    keeperId: account.id,
    members: [account.id],
    createdAt: new Date(nowMs || Date.now()).toISOString(),
  };
  await store.putCircle(circle);
  return { ok: true, circle: { id: circle.id, keeperId: circle.keeperId, members: [...circle.members] } };
}

/* Hold an invite's hash for a circle. Roster members
 * only — an invite is a member's act. The hash is the
 * whole of what the door learns: the code (and the
 * secret inside it) stays between the inviter's hand and
 * the invitee's. */
export async function mintInvite(store, account, { circleId, inviteHash, expiresAt } = {}, nowMs) {
  if (!isCircleId(circleId)) return { ok: false, reason: "circle-id-shape" };
  if (typeof inviteHash !== "string" || !/^[0-9a-f]{64}$/.test(inviteHash)) {
    return { ok: false, reason: "invite-hash-shape" };
  }
  const circle = await store.getCircle(circleId);
  if (!circle) return { ok: false, reason: "no-such-circle" };
  if (!circle.members.includes(account.id)) return { ok: false, reason: "not-a-member" };
  const now = nowMs || Date.now();
  const exp = Number.isFinite(expiresAt) ? expiresAt : now + INVITE_TTL_MS;
  if (exp <= now) return { ok: false, reason: "invite-expired" };
  if (exp > now + INVITE_TTL_MS) return { ok: false, reason: "invite-too-far" };
  const standing = await store.getInvite(inviteHash);
  if (standing && standing.circleId !== circleId) {
    return { ok: false, reason: "invite-stands-elsewhere" };
  }
  if (!standing) {
    await store.putInvite({
      hash: inviteHash, circleId, expiresAt: exp,
      usedAt: null, createdBy: account.id,
    });
  }
  return { ok: true, expiresAt: exp };
}

/* Join by invite code hash: a valid, unexpired, unused
 * invite adds the session account to the roster. A
 * keeper already in the circle joining again is answered
 * plainly and the invite is not spent. */
export async function joinCircle(store, account, { inviteHash } = {}, nowMs) {
  if (typeof inviteHash !== "string" || !/^[0-9a-f]{64}$/.test(inviteHash)) {
    return { ok: false, reason: "invite-hash-shape" };
  }
  const invite = await store.getInvite(inviteHash);
  if (!invite) return { ok: false, reason: "invite-unknown" };
  const now = nowMs || Date.now();
  if (invite.expiresAt <= now) return { ok: false, reason: "invite-expired" };
  const circle = await store.getCircle(invite.circleId);
  if (!circle) return { ok: false, reason: "no-such-circle" };
  if (circle.members.includes(account.id)) {
    return { ok: true, circleId: circle.id, alreadyMember: true };
  }
  if (invite.usedAt) return { ok: false, reason: "invite-used" };
  await store.markInviteUsed(inviteHash, now);
  const members = [...circle.members, account.id];
  await store.setMembers(circle.id, members);
  return { ok: true, circleId: circle.id, alreadyMember: false };
}

/* Append lines to a circle. Roster members only. Each
 * line must stand up sealed and true to its content
 * address; a line that does not is refused BY NAME and
 * the rest still land — the accounts pushLines shape,
 * with the seal demanded, not merely allowed. */
export async function pushCircleLines(store, account, circleId, lines) {
  if (!isCircleId(circleId)) return { ok: false, reason: "circle-id-shape" };
  const circle = await store.getCircle(circleId);
  if (!circle) return { ok: false, reason: "no-such-circle" };
  if (!circle.members.includes(account.id)) return { ok: false, reason: "not-a-member" };
  if (!Array.isArray(lines)) return { ok: false, reason: "lines-shape" };
  const accepted = [];
  const held = [];
  const refused = [];
  for (const line of lines) {
    if (!lineShapeOk(line)) {
      refused.push({ lineId: line?.lineId || null, reason: "line-shape" });
      continue;
    }
    if (line.lineId !== lineIdFor(line.address, line.value)) {
      refused.push({ lineId: line.lineId, reason: "line-id-mismatch" });
      continue;
    }
    if (await store.hasLine(circleId, line.lineId)) {
      held.push(line.lineId);
      continue;
    }
    await store.putLine(circleId, line);
    accepted.push(line.lineId);
  }
  return { ok: true, accepted, held, refused };
}

/* Read a circle's lines back. Roster members only — a
 * non-member account reads NOTHING: no lines, no count,
 * no roster. */
export async function pullCircleLines(store, account, circleId) {
  if (!isCircleId(circleId)) return { ok: false, reason: "circle-id-shape" };
  const circle = await store.getCircle(circleId);
  if (!circle) return { ok: false, reason: "no-such-circle" };
  if (!circle.members.includes(account.id)) return { ok: false, reason: "not-a-member" };
  const lines = await store.getLines(circleId);
  return {
    ok: true,
    lines,
    roster: {
      keeperId: circle.keeperId,
      members: [...circle.members],
    },
  };
}

/* The circles a keeper belongs to — ids and founding
 * keepers only; the names live inside the sealed records,
 * where the door cannot read them. */
export async function myCircles(store, account) {
  const found = await store.circlesForAccount(account.id);
  return {
    ok: true,
    circles: found.map((c) => ({ id: c.id, keeperId: c.keeperId, members: [...c.members] })),
  };
}

/* Leave: a member takes their own account off the
 * roster. What they already hold of the record stays
 * theirs to keep (the record's law, paper §5.1); the
 * door simply stops carrying new lines to them. */
export async function leaveCircle(store, account, circleId) {
  if (!isCircleId(circleId)) return { ok: false, reason: "circle-id-shape" };
  const circle = await store.getCircle(circleId);
  if (!circle) return { ok: false, reason: "no-such-circle" };
  if (!circle.members.includes(account.id)) return { ok: false, reason: "not-a-member" };
  await store.setMembers(circleId, circle.members.filter((m) => m !== account.id));
  return { ok: true };
}

/* Remove a member: the FOUNDING keeper's act on this
 * road in v1 (a named limit, written down in the build
 * record: the record-level keeper role can pass inside
 * the record per paper §6.3, but the door road recognizes
 * the founding keeper until a later stage teaches it
 * otherwise; and a removed member keeps the secret they
 * already hold — rotation is a named later stage). */
export async function removeMember(store, account, circleId, memberId) {
  if (!isCircleId(circleId)) return { ok: false, reason: "circle-id-shape" };
  const circle = await store.getCircle(circleId);
  if (!circle) return { ok: false, reason: "no-such-circle" };
  if (circle.keeperId !== account.id) return { ok: false, reason: "not-the-keeper" };
  if (!circle.members.includes(memberId)) return { ok: false, reason: "not-a-member" };
  await store.setMembers(circleId, circle.members.filter((m) => m !== memberId));
  return { ok: true };
}
