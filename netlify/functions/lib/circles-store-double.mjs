/*
 * The TEST DOUBLE for the circles store (Build A, Stage 2).
 *
 * An in-process, in-memory implementation of the exact
 * store interface the Atlas implementation speaks
 * (circles-store-atlas.mjs), so the Circle road's proofs
 * can run end to end — create, invite, join, push, pull,
 * leave — without the live Atlas account. Labelled
 * DOUBLE-PROVEN wherever the proofs are reported; the
 * live-Atlas proof rides on the accounts door's standing
 * environment (the same database), and this double is
 * never the production store: the function selects it
 * only when ACCOUNTS_STORE=double, which the deployment
 * checklist forbids in production.
 */

export function createCirclesDoubleStore() {
  const circles = new Map(); // id -> circle record
  const invites = new Map(); // hash -> invite record
  const lines = new Map(); // circleId -> Map(lineId -> line)

  return {
    kind: "double",

    async getCircle(id) {
      const c = circles.get(id);
      return c ? { ...c, members: [...c.members] } : null;
    },
    async putCircle(circle) {
      circles.set(circle.id, { ...circle, members: [...circle.members] });
    },
    async setMembers(id, members) {
      const c = circles.get(id);
      if (c) c.members = [...members];
    },
    async circlesForAccount(accountId) {
      return [...circles.values()]
        .filter((c) => c.members.includes(accountId))
        .map((c) => ({ ...c, members: [...c.members] }));
    },
    async putInvite(record) {
      invites.set(record.hash, { ...record });
    },
    async getInvite(hash) {
      const inv = invites.get(hash);
      return inv ? { ...inv } : null;
    },
    async markInviteUsed(hash, atMs) {
      const inv = invites.get(hash);
      if (inv) inv.usedAt = atMs;
    },
    async hasLine(circleId, lineId) {
      return lines.get(circleId)?.has(lineId) || false;
    },
    async putLine(circleId, line) {
      if (!lines.has(circleId)) lines.set(circleId, new Map());
      lines.get(circleId).set(line.lineId, line);
    },
    async getLines(circleId) {
      const held = lines.get(circleId);
      return held ? [...held.values()] : [];
    },
    /* Test-only introspection. */
    async countAll() {
      let lineCount = 0;
      for (const held of lines.values()) lineCount += held.size;
      return { circles: circles.size, invites: invites.size, lines: lineCount };
    },
  };
}
