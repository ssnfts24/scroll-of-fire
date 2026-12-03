/*
 * The TEST DOUBLE for the accounts store — Gate G,
 * Phase 3 (G2).
 *
 * An in-process, in-memory implementation of the exact
 * store interface the Atlas implementation speaks
 * (accounts-store-atlas.mjs). It exists so the phase's
 * proofs can run end to end — sign-in, push, pull, merge,
 * account end with true deletion — without Aaron's Atlas
 * account, which only his hands may create (§2.1).
 *
 * Every proof that ran against this double is labelled
 * DOUBLE-PROVEN in the phase evidence. The live-Atlas
 * proof stays OWED until Aaron creates the account and
 * sets the environment (ACCOUNTS-SETUP.md). This double
 * is never the production store: the function selects it
 * only when ACCOUNTS_STORE=double, which the deployment
 * checklist forbids in production.
 */

export function createDoubleStore() {
  const accounts = new Map(); // id -> account
  const byEmail = new Map(); // email -> account
  const magic = new Map(); // hash -> token record
  const passwordAuth = new Map(); // accountId -> {salt, hash, updatedAt}
  const signinGuards = new Map(); // email -> {fails, lockedUntil}
  const resetCodes = new Map(); // email -> {hash, expiresAt, usedAt, attempts}
  const resetGuards = new Map(); // email -> {count, windowStart}
  const lines = new Map(); // accountId -> Map(lineId -> line)
  const sparkRecords = new Map(); // accountId -> {accountId, passport, text, updatedAt}
  const restingSparkRecords = new Map(); // accountId\npassport -> {accountId, passport, text, updatedAt}
  const agentGrants = new Map(); // tokenId -> grant
  const agentTrail = new Map(); // accountId -> [line]

  return {
    kind: "double",

    async getAccountByEmail(email) {
      return byEmail.get(email) || null;
    },
    async getAccountById(id) {
      return accounts.get(id) || null;
    },
    async putAccount(account) {
      accounts.set(account.id, account);
      byEmail.set(account.email, account);
    },
    async putMagicToken(record) {
      magic.set(record.hash, { ...record });
    },
    async getMagicToken(hash) {
      return magic.get(hash) || null;
    },
    async markMagicTokenUsed(hash, atMs) {
      const record = magic.get(hash);
      if (record) record.usedAt = atMs;
    },
    /* ---- the password road (Nov 30, 2026) ---- */
    async getPasswordAuth(accountId) {
      const auth = passwordAuth.get(accountId);
      return auth ? { ...auth } : null;
    },
    async putPasswordAuth(record) {
      passwordAuth.set(record.accountId, { ...record });
    },
    async getSigninGuard(email) {
      const guard = signinGuards.get(email);
      return guard ? { ...guard } : null;
    },
    async putSigninGuard(record) {
      signinGuards.set(record.email, { ...record });
    },
    /* ---- the password reset (Nov 30, 2026) ---- */
    async putResetCode(record) {
      resetCodes.set(record.email, { ...record });
    },
    async getResetCode(email) {
      const record = resetCodes.get(email);
      return record ? { ...record } : null;
    },
    async markResetCodeUsed(email, atMs) {
      const record = resetCodes.get(email);
      if (record) record.usedAt = atMs;
    },
    async getResetGuard(email) {
      const guard = resetGuards.get(email);
      return guard ? { ...guard } : null;
    },
    async putResetGuard(record) {
      resetGuards.set(record.email, { ...record });
    },
    async hasLine(accountId, lineId) {
      return lines.get(accountId)?.has(lineId) || false;
    },
    async putLine(accountId, line) {
      if (!lines.has(accountId)) lines.set(accountId, new Map());
      lines.get(accountId).set(line.lineId, line);
    },
    async getLines(accountId) {
      const held = lines.get(accountId);
      return held ? [...held.values()] : [];
    },
    /* ---- the account holds the Spark (Dec 1, 2026) ----
     * The keeper's Whole Record, stored verbatim against
     * their account id: one seat per account, written and
     * read only through the session-gated accounts core. */
    async getSparkRecord(accountId) {
      const held = sparkRecords.get(accountId);
      return held ? { ...held } : null;
    },
    async putSparkRecord(record) {
      sparkRecords.set(record.accountId, { ...record });
    },
    async getSparkRecordByPassport(passport) {
      for (const held of sparkRecords.values()) {
        if (held.passport === passport) return { ...held };
      }
      return null;
    },
    /* ---- the resting seat (Dec 3, 2026 — passport
     * governs): a Spark displaced by a passport seating
     * rests here WHOLE, under its own passport, inside
     * the same account. Nothing deletes a resting
     * record but the account's own end. */
    async getRestingSparkRecord(accountId, passport) {
      const held = restingSparkRecords.get(accountId + "\n" + passport);
      return held ? { ...held } : null;
    },
    async putRestingSparkRecord(record) {
      restingSparkRecords.set(record.accountId + "\n" + record.passport, { ...record });
    },
    /* True deletion: every row this account ever made. */
    async deleteAccountData(accountId, email) {
      const account = accounts.get(accountId);
      let magicCount = 0;
      for (const [hash, record] of magic) {
        if (record.email === email) {
          magic.delete(hash);
          magicCount++;
        }
      }
      const lineCount = lines.get(accountId)?.size || 0;
      lines.delete(accountId);
      sparkRecords.delete(accountId);
      for (const key of restingSparkRecords.keys()) {
        if (key.startsWith(accountId + "\n")) restingSparkRecords.delete(key);
      }
      passwordAuth.delete(accountId);
      signinGuards.delete(email);
      resetCodes.delete(email);
      resetGuards.delete(email);
      for (const [tokenId, grant] of agentGrants) {
        if (grant.accountId === accountId) agentGrants.delete(tokenId);
      }
      agentTrail.delete(accountId);
      if (account) {
        accounts.delete(accountId);
        byEmail.delete(account.email);
      }
      return { accounts: account ? 1 : 0, magicTokens: magicCount, lines: lineCount };
    },
    /* ---- the agent door (Gate G, Phase 4) ---- */
    async putAgentGrant(grant) {
      agentGrants.set(grant.tokenId, { ...grant });
    },
    async getAgentGrant(tokenId) {
      const grant = agentGrants.get(tokenId);
      return grant ? { ...grant } : null;
    },
    async listAgentGrants(accountId) {
      return [...agentGrants.values()]
        .filter((g) => g.accountId === accountId)
        .map((g) => ({ ...g }));
    },
    async revokeAgentGrant(tokenId, atMs) {
      const grant = agentGrants.get(tokenId);
      if (grant) grant.revokedAt = atMs;
    },
    async appendAgentLine(accountId, line) {
      if (!agentTrail.has(accountId)) agentTrail.set(accountId, []);
      agentTrail.get(accountId).push({ ...line });
    },
    async getAgentLines(accountId) {
      return (agentTrail.get(accountId) || []).map((l) => ({ ...l }));
    },
    /* Test-only introspection: total rows held, so a
     * deletion proof can count what remains (zero). */
    async countAll() {
      let lineCount = 0;
      for (const held of lines.values()) lineCount += held.size;
      return {
        accounts: accounts.size,
        magicTokens: magic.size,
        lines: lineCount,
      };
    },
  };
}
