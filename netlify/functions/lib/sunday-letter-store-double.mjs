/*
 * The TEST DOUBLE for the Sunday Letter's store.
 *
 * An in-process, in-memory implementation of the exact
 * store interface the Atlas implementation speaks
 * (sunday-letter-store-atlas.mjs), so the signup road's
 * proofs can run end to end without the live Atlas
 * account. Labelled DOUBLE-PROVEN wherever the proofs
 * are reported; this double is never the production
 * store: the function selects it only when
 * ACCOUNTS_STORE=double, which the deployment checklist
 * forbids in production.
 */

export function createSundayLetterDoubleStore() {
  const subscribers = new Map(); // email -> record
  const runs = new Map(); // weekKey -> run record

  return {
    kind: "double",

    async get(email) {
      const held = subscribers.get(email);
      return held ? { ...held } : null;
    },
    async put(record) {
      subscribers.set(record.email, { ...record });
    },
    async list() {
      return [...subscribers.values()].map((r) => ({ ...r }));
    },
    async patch(email, fields) {
      const held = subscribers.get(email);
      if (held) subscribers.set(email, { ...held, ...fields });
    },
    async getRun(weekKey) {
      const held = runs.get(weekKey);
      return held ? { ...held } : null;
    },
    async putRun(record) {
      runs.set(record.weekKey, { ...record });
    },
  };
}
