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

  return {
    kind: "double",

    async get(email) {
      const held = subscribers.get(email);
      return held ? { ...held } : null;
    },
    async put(record) {
      subscribers.set(record.email, { ...record });
    },
  };
}
