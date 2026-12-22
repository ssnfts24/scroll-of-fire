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
  const appCodes = new Map(); // accountId -> {hash, expiresAt, usedAt, attempts}
  const handoffs = new Map(); // tokenHash -> {accountId, fromApp, toApp, room, expiresAt, usedAt}
  const resetGuards = new Map(); // email -> {count, windowStart}
  const lines = new Map(); // accountId -> Map(lineId -> line)
  const sparkRecords = new Map(); // accountId -> {accountId, passport, text, updatedAt}
  const cardStrikes = new Map(); // accountId -> {accountId, struckAt, struckAtMs}
  const paybackHomes = new Map(); // accountId -> {accountId, seed, text, updatedAt}
  const restingSparkRecords = new Map(); // accountId\npassport -> {accountId, passport, text, updatedAt}
  const agentGrants = new Map(); // tokenId -> grant
  const agentTrail = new Map(); // accountId -> [line]
  const linkCodes = new Map(); // hash -> link code record
  const linkGrants = new Map(); // discordId -> link grant
  /* ---- SPEC S0 (Dec 8, 2026): the deep mind's and the
   * media foundation's collections — same shapes as the
   * Atlas store, per account, deleted with the account. */
  const deepStanding = new Map(); // accountId -> standing doc
  const deepMeter = new Map(); // accountId -> meter doc (two ledgers)
  const mediaJobs = new Map(); // jobId -> job doc
  const keepings = new Map(); // accountId|keepingId -> keeping doc
  const makerJobs = new Map(); // jobId -> Maker bench job doc (Line G)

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
    /* ---- the app code (Strike 1, Dec 17, 2026) ----
     * One outstanding code per account, keyed by the
     * account id, hash only — the magic link's
     * hand-back into the apps. */
    async putAppCode(record) {
      appCodes.set(record.accountId, { ...record });
    },
    async getAppCode(accountId) {
      const record = appCodes.get(accountId);
      return record ? { ...record } : null;
    },
    async markAppCodeUsed(accountId, atMs) {
      const record = appCodes.get(accountId);
      if (record) record.usedAt = atMs;
    },
    async deleteAppCodesForAccount(accountId) {
      return appCodes.delete(accountId) ? 1 : 0;
    },
    /* ---- the crossing hand-off (Dec 21, 2026) ----
     * Keyed by the token's hash — the redeem names no
     * account, so the hash is the lookup. One
     * outstanding token per account per crossing: a
     * fresh put replaces the same crossing's old row. */
    async putHandoff(record) {
      for (const [hash, row] of handoffs) {
        if (row.accountId === record.accountId
            && row.fromApp === record.fromApp && row.toApp === record.toApp) {
          handoffs.delete(hash);
        }
      }
      handoffs.set(record.hash, { ...record });
    },
    async getHandoffByHash(hash) {
      const record = handoffs.get(hash);
      return record ? { ...record } : null;
    },
    async markHandoffUsed(hash, atMs) {
      const record = handoffs.get(hash);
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
    /* ---- the PayBack bridge seat (Dec 19, 2026):
     * the standing payback-home-sync envelope for the
     * account, verbatim as the bridge struck it. One
     * seat per account; deleted with the account. */
    async getPaybackHome(accountId) {
      const held = paybackHomes.get(accountId);
      return held ? { ...held } : null;
    },
    async putPaybackHome(record) {
      paybackHomes.set(record.accountId, { ...record });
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
    /* ---- the card strike (Dec 19, 2026): the account's
     * mark for its passport card — struck once, with its
     * date, beside the Spark's seat and never inside the
     * record. One mark per account. */
    async getCardStrike(accountId) {
      const held = cardStrikes.get(accountId);
      return held ? { ...held } : null;
    },
    async putCardStrike(record) {
      cardStrikes.set(record.accountId, { ...record });
    },
    async deleteCardStrike(accountId) {
      cardStrikes.delete(accountId);
    },
    /* ---- the Discord link (Dec 15, 2026): one-time
     * link codes, stored by hash only, and the grants
     * they spend into — one grant per Discord seat, one
     * seat per account. The grant holds ids and times
     * only; the presence the bot carries is derived at
     * the door at every answer, never stored here. */
    async putLinkCode(record) {
      linkCodes.set(record.hash, { ...record });
    },
    async getLinkCode(hash) {
      const held = linkCodes.get(hash);
      return held ? { ...held } : null;
    },
    async markLinkCodeUsed(hash, atMs) {
      const held = linkCodes.get(hash);
      if (held) held.usedAt = atMs;
    },
    async deleteLinkCodesForAccount(accountId) {
      let count = 0;
      for (const [hash, record] of linkCodes) {
        if (record.accountId === accountId) {
          linkCodes.delete(hash);
          count++;
        }
      }
      return count;
    },
    async putLinkGrant(grant) {
      linkGrants.set(grant.discordId, { ...grant });
    },
    async getLinkGrantBySeat(discordId) {
      const held = linkGrants.get(discordId);
      return held ? { ...held } : null;
    },
    async getLinkGrantByAccount(accountId) {
      for (const held of linkGrants.values()) {
        if (held.accountId === accountId) return { ...held };
      }
      return null;
    },
    async deleteLinkGrantBySeat(discordId) {
      linkGrants.delete(discordId);
    },
    async deleteLinkGrantsForAccount(accountId) {
      let count = 0;
      for (const [seat, grant] of linkGrants) {
        if (grant.accountId === accountId) {
          linkGrants.delete(seat);
          count++;
        }
      }
      return count;
    },
    /* ---- SPEC S0: the deep standing (one document per
     * account, rewritten whole from Stripe's facts or the
     * keeper's own declaration — spec §1.2) ---- */
    async getDeepStanding(accountId) {
      const held = deepStanding.get(accountId);
      return held ? { ...held } : null;
    },
    async putDeepStanding(doc) {
      deepStanding.set(doc.accountId, { ...doc });
    },
    async getDeepStandingBySubscription(subscriptionId) {
      for (const held of deepStanding.values()) {
        if (held.stripeSubscriptionId === subscriptionId) return { ...held };
      }
      return null;
    },
    async getDeepStandingByCustomer(customerId) {
      for (const held of deepStanding.values()) {
        if (held.stripeCustomerId === customerId) return { ...held };
      }
      return null;
    },
    /* ---- SPEC S0: the meter — one document per account
     * holding both ledgers, rewritten whole (§1.4) ---- */
    async getDeepMeter(accountId) {
      const held = deepMeter.get(accountId);
      return held ? structuredClone(held) : null;
    },
    async putDeepMeter(doc) {
      deepMeter.set(doc.accountId, structuredClone(doc));
    },
    /* ---- SPEC S0: the media job table and the keepings
     * (§3) — jobs rewritten whole at every state change;
     * keepings are metadata beside the Spark's record,
     * never inside it ---- */
    async putMediaJob(job) {
      mediaJobs.set(job._id, { ...job });
    },
    async getMediaJob(jobId) {
      const held = mediaJobs.get(jobId);
      return held ? { ...held } : null;
    },
    async listMediaJobs() {
      return [...mediaJobs.values()].map((j) => ({ ...j }));
    },
    /* ---- LINE G: the Maker bench's job table — jobs
     * rewritten whole at every state change, ledger and
     * all, beside the record, never inside it ---- */
    async putMakerJob(job) {
      makerJobs.set(job._id, structuredClone(job));
    },
    async getMakerJob(jobId) {
      const held = makerJobs.get(jobId);
      return held ? structuredClone(held) : null;
    },
    async listMakerJobs(accountId) {
      return [...makerJobs.values()]
        .filter((j) => accountId === undefined || j.accountId === accountId)
        .map((j) => structuredClone(j));
    },
    async putKeeping(keeping) {
      keepings.set(keeping.accountId + "|" + keeping.keepingId, { ...keeping });
    },
    async getKeeping(accountId, keepingId) {
      const held = keepings.get(accountId + "|" + keepingId);
      return held ? { ...held } : null;
    },
    async listKeepings(accountId) {
      return [...keepings.values()]
        .filter((k) => k.accountId === accountId)
        .map((k) => ({ ...k }));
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
      cardStrikes.delete(accountId);
      paybackHomes.delete(accountId);
      for (const key of restingSparkRecords.keys()) {
        if (key.startsWith(accountId + "\n")) restingSparkRecords.delete(key);
      }
      passwordAuth.delete(accountId);
      signinGuards.delete(email);
      resetCodes.delete(email);
      resetGuards.delete(email);
      appCodes.delete(accountId);
      for (const [tokenId, grant] of agentGrants) {
        if (grant.accountId === accountId) agentGrants.delete(tokenId);
      }
      agentTrail.delete(accountId);
      for (const [hash, record] of linkCodes) {
        if (record.accountId === accountId) linkCodes.delete(hash);
      }
      for (const [seat, grant] of linkGrants) {
        if (grant.accountId === accountId) linkGrants.delete(seat);
      }
      deepStanding.delete(accountId);
      deepMeter.delete(accountId);
      for (const [jobId, job] of mediaJobs) {
        if (job.accountId === accountId) mediaJobs.delete(jobId);
      }
      for (const key of keepings.keys()) {
        if (key.startsWith(accountId + "|")) keepings.delete(key);
      }
      for (const [jobId, job] of makerJobs) {
        if (job.accountId === accountId) makerJobs.delete(jobId);
      }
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
