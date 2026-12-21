/*
 * The Atlas implementation of the accounts store —
 * Gate G, Phase 3 (G2; plan §2.1: Netlify Functions for
 * talking, MongoDB Atlas for accounts — the Nov 19 shape,
 * followed; store choice ASSISTANT-INFERRED as a working
 * default under the wrap ruling, pending Aaron's
 * ratification).
 *
 * The connection is read from the ENVIRONMENT, by name
 * only (ACCOUNTS-SETUP.md lists every name): the value of
 * MONGODB_URI is Aaron's, created by his hands in his own
 * Atlas account, set by his hands in this host's settings.
 * No credential passes through chat, a file, or this code,
 * and none is stored anywhere in this repo. Until the
 * environment stands, this module's factory refuses —
 * fail-closed, like every seat at this door — and the
 * function reports the accounts side as unconfigured
 * rather than pretending.
 *
 * Collections (database MONGODB_DB, default "codex-door"):
 *   accounts     {_id: accountId, email, createdAt}
 *   magic_tokens {_id: tokenHash, email, expiresAt, usedAt}
 *   sync_lines   {_id: accountId + ":" + lineId, accountId,
 *                 line} — append-only: inserts only, never
 *                 an update; account end deletes the
 *                 account's rows whole.
 *   agent_grants {_id: tokenId, accountId, grant} — the
 *                 agent door's grants (Gate G, Phase 4):
 *                 the token's HASH only, never its secret.
 *   agent_trail  {_id: lineId, accountId, line} — one line
 *                 per agent act or refusal (§4.3), append-
 *                 only like the sync lines.
 *   password_auth {_id: accountId, salt, hash, updatedAt}
 *                 — the password road (Nov 30, 2026): a
 *                 salted scrypt hash in a record of its
 *                 own, never on the account row, never
 *                 returned by any road.
 *   signin_guards {_id: email, fails, lockedUntil} — the
 *                 failed-sign-in brake's count, held per
 *                 email whether or not an account stands
 *                 there.
 *   reset_codes  {_id: email, hash, expiresAt, usedAt,
 *                 attempts} — the password reset (Nov 30,
 *                 2026): only the code's hash, one live
 *                 record per email; a new code replaces
 *                 the old whole.
 *   reset_guards {_id: email, count, windowStart} — the
 *                 reset rate limit's count, per email.
 *   app_codes    {_id: accountId, hash, expiresAt,
 *                 usedAt, attempts} — the app code
 *                 (Strike 1, Dec 17, 2026): only the
 *                 code's hash, one live record per
 *                 account; a new code replaces the old
 *                 whole.
 *   discord_link_codes {_id: codeHash, accountId,
 *                 expiresAt, usedAt} — the Discord link
 *                 (Dec 15, 2026): only the code's hash,
 *                 ten minutes, one use; a fresh issue
 *                 deletes the account's old codes whole.
 *   discord_link_grants {_id: discordId, accountId,
 *                 createdAt, updatedAt} — the link
 *                 grant a spent code makes: ids and
 *                 times only. The presence the bot
 *                 carries is derived at the door at
 *                 every answer, never stored.
 */

let clientPromise = null;

async function getDb() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error("accounts-store-unconfigured: MONGODB_URI is not set");
  }
  if (!clientPromise) {
    // The driver arrives with the deployment (package.json
    // names it); it is imported lazily so the rest of the
    // door — and every harness that runs the double —
    // never needs it present.
    const { MongoClient } = await import("mongodb");
    clientPromise = new MongoClient(uri, {
      maxPoolSize: 4,
      serverSelectionTimeoutMS: 4000,
    }).connect();
  }
  const client = await clientPromise;
  return client.db(process.env.MONGODB_DB || "codex-door");
}

export async function createAtlasStore() {
  const db = await getDb();
  const accounts = db.collection("accounts");
  const magic = db.collection("magic_tokens");
  const lines = db.collection("sync_lines");
  const agentGrants = db.collection("agent_grants");
  const agentTrail = db.collection("agent_trail");
  const passwordAuth = db.collection("password_auth");
  const signinGuards = db.collection("signin_guards");
  const resetCodes = db.collection("reset_codes");
  const appCodes = db.collection("app_codes");
  const handoffs = db.collection("handoffs");
  const resetGuards = db.collection("reset_guards");
  const sparkRecords = db.collection("spark_records");
  const paybackHomes = db.collection("payback_homes");
  const restingSparkRecords = db.collection("spark_records_resting");
  const cardStrikes = db.collection("card_strikes");
  const linkCodes = db.collection("discord_link_codes");
  const linkGrants = db.collection("discord_link_grants");
  /* SPEC S0 (Dec 8, 2026): the deep mind's standing and
   * meter, and the media foundation's job table and
   * keepings — same shapes as the double store, per
   * account, deleted with the account. */
  const deepStanding = db.collection("deep_standing");
  const deepMeter = db.collection("deep_meter");
  const mediaJobs = db.collection("media_jobs");
  const keepings = db.collection("keepings");
  const makerJobs = db.collection("maker_jobs");

  return {
    kind: "atlas",

    async getAccountByEmail(email) {
      const doc = await accounts.findOne({ email });
      return doc ? { id: doc._id, email: doc.email, createdAt: doc.createdAt } : null;
    },
    async getAccountById(id) {
      const doc = await accounts.findOne({ _id: id });
      return doc ? { id: doc._id, email: doc.email, createdAt: doc.createdAt } : null;
    },
    async putAccount(account) {
      await accounts.updateOne(
        { _id: account.id },
        { $setOnInsert: { email: account.email, createdAt: account.createdAt } },
        { upsert: true });
    },
    async putMagicToken(record) {
      await magic.insertOne({
        _id: record.hash,
        email: record.email,
        expiresAt: record.expiresAt,
        usedAt: record.usedAt,
      });
    },
    async getMagicToken(hash) {
      const doc = await magic.findOne({ _id: hash });
      return doc
        ? { hash: doc._id, email: doc.email, expiresAt: doc.expiresAt, usedAt: doc.usedAt }
        : null;
    },
    async markMagicTokenUsed(hash, atMs) {
      await magic.updateOne({ _id: hash }, { $set: { usedAt: atMs } });
    },
    /* ---- the password road (Nov 30, 2026) ---- */
    async getPasswordAuth(accountId) {
      const doc = await passwordAuth.findOne({ _id: accountId });
      return doc
        ? { accountId: doc._id, salt: doc.salt, hash: doc.hash, updatedAt: doc.updatedAt }
        : null;
    },
    async putPasswordAuth(record) {
      await passwordAuth.updateOne(
        { _id: record.accountId },
        { $set: { salt: record.salt, hash: record.hash, updatedAt: record.updatedAt } },
        { upsert: true });
    },
    async getSigninGuard(email) {
      const doc = await signinGuards.findOne({ _id: email });
      return doc
        ? { email: doc._id, fails: doc.fails, lockedUntil: doc.lockedUntil }
        : null;
    },
    async putSigninGuard(record) {
      await signinGuards.updateOne(
        { _id: record.email },
        { $set: { fails: record.fails, lockedUntil: record.lockedUntil } },
        { upsert: true });
    },
    /* ---- the password reset (Nov 30, 2026) ---- */
    async putResetCode(record) {
      await resetCodes.updateOne(
        { _id: record.email },
        { $set: {
          hash: record.hash,
          expiresAt: record.expiresAt,
          usedAt: record.usedAt,
          attempts: record.attempts,
        } },
        { upsert: true });
    },
    async getResetCode(email) {
      const doc = await resetCodes.findOne({ _id: email });
      return doc
        ? { email: doc._id, hash: doc.hash, expiresAt: doc.expiresAt,
            usedAt: doc.usedAt, attempts: doc.attempts }
        : null;
    },
    async markResetCodeUsed(email, atMs) {
      await resetCodes.updateOne({ _id: email }, { $set: { usedAt: atMs } });
    },
    /* ---- the app code (Strike 1, Dec 17, 2026) ---- */
    async putAppCode(record) {
      await appCodes.updateOne(
        { _id: record.accountId },
        { $set: {
          hash: record.hash,
          expiresAt: record.expiresAt,
          usedAt: record.usedAt,
          attempts: record.attempts,
        } },
        { upsert: true });
    },
    async getAppCode(accountId) {
      const doc = await appCodes.findOne({ _id: accountId });
      return doc
        ? { accountId: doc._id, hash: doc.hash, expiresAt: doc.expiresAt,
            usedAt: doc.usedAt, attempts: doc.attempts }
        : null;
    },
    async markAppCodeUsed(accountId, atMs) {
      await appCodes.updateOne({ _id: accountId }, { $set: { usedAt: atMs } });
    },
    async deleteAppCodesForAccount(accountId) {
      const r = await appCodes.deleteOne({ _id: accountId });
      return r.deletedCount;
    },
    /* ---- the crossing hand-off (Dec 21, 2026) ---- */
    async putHandoff(record) {
      await handoffs.deleteMany({
        accountId: record.accountId, fromApp: record.fromApp, toApp: record.toApp,
      });
      await handoffs.updateOne(
        { _id: record.hash },
        { $set: {
          accountId: record.accountId,
          fromApp: record.fromApp,
          toApp: record.toApp,
          room: record.room,
          expiresAt: record.expiresAt,
          usedAt: record.usedAt,
        } },
        { upsert: true });
    },
    async getHandoffByHash(hash) {
      const doc = await handoffs.findOne({ _id: hash });
      return doc
        ? { hash: doc._id, accountId: doc.accountId, fromApp: doc.fromApp,
            toApp: doc.toApp, room: doc.room, expiresAt: doc.expiresAt,
            usedAt: doc.usedAt }
        : null;
    },
    async markHandoffUsed(hash, atMs) {
      await handoffs.updateOne({ _id: hash }, { $set: { usedAt: atMs } });
    },
    async getResetGuard(email) {
      const doc = await resetGuards.findOne({ _id: email });
      return doc
        ? { email: doc._id, count: doc.count, windowStart: doc.windowStart }
        : null;
    },
    async putResetGuard(record) {
      await resetGuards.updateOne(
        { _id: record.email },
        { $set: { count: record.count, windowStart: record.windowStart } },
        { upsert: true });
    },
    async hasLine(accountId, lineId) {
      const doc = await lines.findOne(
        { _id: `${accountId}:${lineId}` }, { projection: { _id: 1 } });
      return doc !== null;
    },
    async putLine(accountId, line) {
      // Append-only: insert, never update. A duplicate id
      // is the same line carried twice — not an error.
      try {
        await lines.insertOne({
          _id: `${accountId}:${line.lineId}`,
          accountId,
          line,
        });
      } catch (err) {
        if (err && err.code === 11000) return;
        throw err;
      }
    },
    async getLines(accountId) {
      const docs = await lines.find({ accountId }).toArray();
      return docs.map((d) => d.line);
    },
    /* ---- the account holds the Spark (Dec 1, 2026) ----
     * The keeper's Whole Record, stored verbatim against
     * their account id: one seat per account, written and
     * read only through the session-gated accounts core. */
    async getSparkRecord(accountId) {
      const doc = await sparkRecords.findOne({ _id: accountId });
      return doc
        ? { accountId: doc._id, passport: doc.passport, text: doc.text, updatedAt: doc.updatedAt }
        : null;
    },
    async putSparkRecord(record) {
      await sparkRecords.updateOne(
        { _id: record.accountId },
        { $set: { passport: record.passport, text: record.text, updatedAt: record.updatedAt } },
        { upsert: true });
    },
    /* ---- the PayBack bridge seat (Dec 19, 2026):
     * the standing payback-home-sync envelope for the
     * account, verbatim as the bridge struck it. One
     * seat per account; deleted with the account. */
    async getPaybackHome(accountId) {
      const doc = await paybackHomes.findOne({ _id: accountId });
      return doc
        ? { accountId: doc._id, seed: doc.seed, text: doc.text, updatedAt: doc.updatedAt }
        : null;
    },
    async putPaybackHome(record) {
      await paybackHomes.updateOne(
        { _id: record.accountId },
        { $set: { seed: record.seed, text: record.text, updatedAt: record.updatedAt } },
        { upsert: true });
    },
    async getSparkRecordByPassport(passport) {
      const doc = await sparkRecords.findOne({ passport });
      return doc
        ? { accountId: doc._id, passport: doc.passport, text: doc.text, updatedAt: doc.updatedAt }
        : null;
    },
    /* ---- the resting seat (Dec 3, 2026 — passport
     * governs): a Spark displaced by a passport seating
     * rests here WHOLE, under its own passport, inside
     * the same account. Nothing deletes a resting
     * record but the account's own end. */
    async getRestingSparkRecord(accountId, passport) {
      const doc = await restingSparkRecords.findOne(
        { _id: accountId + "|" + passport });
      return doc
        ? { accountId: doc.accountId, passport: doc.passport, text: doc.text, updatedAt: doc.updatedAt }
        : null;
    },
    async putRestingSparkRecord(record) {
      await restingSparkRecords.updateOne(
        { _id: record.accountId + "|" + record.passport },
        { $set: {
          accountId: record.accountId, passport: record.passport,
          text: record.text, updatedAt: record.updatedAt,
        } },
        { upsert: true });
    },
    /* ---- the card strike (Dec 19, 2026): the account's
     * mark for its passport card — struck once, with its
     * date, beside the Spark's seat and never inside the
     * record. One mark per account. */
    async getCardStrike(accountId) {
      const doc = await cardStrikes.findOne({ _id: accountId });
      return doc
        ? { accountId: doc._id, struckAt: doc.struckAt, struckAtMs: doc.struckAtMs }
        : null;
    },
    async putCardStrike(record) {
      await cardStrikes.updateOne(
        { _id: record.accountId },
        { $set: { struckAt: record.struckAt, struckAtMs: record.struckAtMs } },
        { upsert: true });
    },
    async deleteCardStrike(accountId) {
      await cardStrikes.deleteOne({ _id: accountId });
    },
    /* ---- the Discord link (Dec 15, 2026): one-time
     * link codes, stored by hash only, and the grants
     * they spend into — one grant per Discord seat, one
     * seat per account. */
    async putLinkCode(record) {
      await linkCodes.updateOne(
        { _id: record.hash },
        { $set: {
          accountId: record.accountId,
          expiresAt: record.expiresAt,
          usedAt: record.usedAt,
        } },
        { upsert: true });
    },
    async getLinkCode(hash) {
      const doc = await linkCodes.findOne({ _id: hash });
      return doc
        ? { hash: doc._id, accountId: doc.accountId,
            expiresAt: doc.expiresAt, usedAt: doc.usedAt }
        : null;
    },
    async markLinkCodeUsed(hash, atMs) {
      await linkCodes.updateOne({ _id: hash }, { $set: { usedAt: atMs } });
    },
    async deleteLinkCodesForAccount(accountId) {
      const r = await linkCodes.deleteMany({ accountId });
      return r.deletedCount;
    },
    async putLinkGrant(grant) {
      await linkGrants.updateOne(
        { _id: grant.discordId },
        { $set: {
          accountId: grant.accountId,
          createdAt: grant.createdAt,
          updatedAt: grant.updatedAt,
        } },
        { upsert: true });
    },
    async getLinkGrantBySeat(discordId) {
      const doc = await linkGrants.findOne({ _id: discordId });
      return doc
        ? { discordId: doc._id, accountId: doc.accountId,
            createdAt: doc.createdAt, updatedAt: doc.updatedAt }
        : null;
    },
    async getLinkGrantByAccount(accountId) {
      const doc = await linkGrants.findOne({ accountId });
      return doc
        ? { discordId: doc._id, accountId: doc.accountId,
            createdAt: doc.createdAt, updatedAt: doc.updatedAt }
        : null;
    },
    async deleteLinkGrantBySeat(discordId) {
      await linkGrants.deleteOne({ _id: discordId });
    },
    async deleteLinkGrantsForAccount(accountId) {
      const r = await linkGrants.deleteMany({ accountId });
      return r.deletedCount;
    },
    /* ---- the agent door (Gate G, Phase 4) ---- */
    async putAgentGrant(grant) {
      await agentGrants.updateOne(
        { _id: grant.tokenId },
        { $setOnInsert: { accountId: grant.accountId, grant } },
        { upsert: true });
    },
    async getAgentGrant(tokenId) {
      const doc = await agentGrants.findOne({ _id: tokenId });
      return doc ? doc.grant : null;
    },
    async listAgentGrants(accountId) {
      const docs = await agentGrants.find({ accountId }).toArray();
      return docs.map((d) => d.grant);
    },
    async revokeAgentGrant(tokenId, atMs) {
      await agentGrants.updateOne(
        { _id: tokenId }, { $set: { "grant.revokedAt": atMs } });
    },
    async appendAgentLine(accountId, line) {
      try {
        await agentTrail.insertOne({
          _id: line.lineId, accountId, line });
      } catch (err) {
        if (err && err.code === 11000) return;
        throw err;
      }
    },
    async getAgentLines(accountId) {
      const docs = await agentTrail.find({ accountId }).toArray();
      return docs.map((d) => d.line);
    },
    /* ---- SPEC S0: the deep standing — one document per
     * account, rewritten whole from Stripe's facts or the
     * keeper's own declaration (spec §1.2) ---- */
    async getDeepStanding(accountId) {
      const doc = await deepStanding.findOne({ _id: accountId });
      if (!doc) return null;
      const { _id, ...rest } = doc;
      return { accountId: _id, ...rest };
    },
    async putDeepStanding(doc) {
      const { accountId, ...fields } = doc;
      await deepStanding.updateOne(
        { _id: accountId }, { $set: fields }, { upsert: true });
    },
    async getDeepStandingBySubscription(subscriptionId) {
      const doc = await deepStanding.findOne({ stripeSubscriptionId: subscriptionId });
      if (!doc) return null;
      const { _id, ...rest } = doc;
      return { accountId: _id, ...rest };
    },
    async getDeepStandingByCustomer(customerId) {
      const doc = await deepStanding.findOne({ stripeCustomerId: customerId });
      if (!doc) return null;
      const { _id, ...rest } = doc;
      return { accountId: _id, ...rest };
    },
    /* ---- SPEC S0: the meter — one document per account
     * holding both ledgers, rewritten whole (§1.4) ---- */
    async getDeepMeter(accountId) {
      const doc = await deepMeter.findOne({ _id: accountId });
      if (!doc) return null;
      const { _id, ...rest } = doc;
      return { accountId: _id, ...rest };
    },
    async putDeepMeter(doc) {
      const { accountId, ...fields } = doc;
      await deepMeter.updateOne(
        { _id: accountId }, { $set: fields }, { upsert: true });
    },
    /* ---- SPEC S0: the media job table and the keepings
     * (§3) — jobs rewritten whole at every state change;
     * keepings are metadata beside the Spark's record,
     * never inside it ---- */
    async putMediaJob(job) {
      const { _id, ...fields } = job;
      await mediaJobs.updateOne(
        { _id }, { $set: fields }, { upsert: true });
    },
    async getMediaJob(jobId) {
      const doc = await mediaJobs.findOne({ _id: jobId });
      if (!doc) return null;
      const { _id, ...rest } = doc;
      return { _id, ...rest };
    },
    async listMediaJobs() {
      const docs = await mediaJobs.find({}).toArray();
      return docs.map((doc) => {
        const { _id, ...rest } = doc;
        return { _id, ...rest };
      });
    },
    /* ---- LINE G: the Maker bench's job table — jobs
     * rewritten whole at every state change, ledger and
     * all, beside the record, never inside it ---- */
    async putMakerJob(job) {
      const { _id, ...fields } = job;
      await makerJobs.updateOne(
        { _id }, { $set: fields }, { upsert: true });
    },
    async getMakerJob(jobId) {
      const doc = await makerJobs.findOne({ _id: jobId });
      if (!doc) return null;
      const { _id, ...rest } = doc;
      return { _id, ...rest };
    },
    async listMakerJobs(accountId) {
      const query = accountId === undefined ? {} : { accountId };
      const docs = await makerJobs.find(query).toArray();
      return docs.map((doc) => {
        const { _id, ...rest } = doc;
        return { _id, ...rest };
      });
    },
    async putKeeping(keeping) {
      await keepings.updateOne(
        { _id: keeping.accountId + "|" + keeping.keepingId },
        { $set: {
          accountId: keeping.accountId, keepingId: keeping.keepingId,
          kind: keeping.kind, resultRef: keeping.resultRef,
          createdAt: keeping.createdAt,
        } },
        { upsert: true });
    },
    async getKeeping(accountId, keepingId) {
      const doc = await keepings.findOne(
        { _id: accountId + "|" + keepingId });
      if (!doc) return null;
      const { _id, ...rest } = doc;
      return rest;
    },
    async listKeepings(accountId) {
      const docs = await keepings.find({ accountId }).toArray();
      return docs.map((doc) => {
        const { _id, ...rest } = doc;
        return rest;
      });
    },
    async deleteAccountData(accountId, email) {
      const a = await accounts.deleteOne({ _id: accountId });
      const m = await magic.deleteMany({ email });
      const l = await lines.deleteMany({ accountId });
      await passwordAuth.deleteOne({ _id: accountId });
      await signinGuards.deleteOne({ _id: email });
      await resetCodes.deleteOne({ _id: email });
      await resetGuards.deleteOne({ _id: email });
      await appCodes.deleteOne({ _id: accountId });
      await agentGrants.deleteMany({ accountId });
      await agentTrail.deleteMany({ accountId });
      await sparkRecords.deleteOne({ _id: accountId });
      await paybackHomes.deleteOne({ _id: accountId });
      await restingSparkRecords.deleteMany({ accountId });
      await cardStrikes.deleteOne({ _id: accountId });
      await linkCodes.deleteMany({ accountId });
      await linkGrants.deleteMany({ accountId });
      await deepStanding.deleteOne({ _id: accountId });
      await deepMeter.deleteOne({ _id: accountId });
      await mediaJobs.deleteMany({ accountId });
      await keepings.deleteMany({ accountId });
      await makerJobs.deleteMany({ accountId });
      return {
        accounts: a.deletedCount,
        magicTokens: m.deletedCount,
        lines: l.deletedCount,
      };
    },
  };
}
