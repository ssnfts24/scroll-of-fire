/*
 * The Atlas implementation of the Sunday Letter's store.
 *
 * The SAME database as the accounts door (MONGODB_URI,
 * MONGODB_DB default "codex-door") — one cluster total,
 * Aaron's standing ruling — under its own collections,
 * so no other road is touched:
 *   sunday_letter_subscribers {_id: email, subscribedAt,
 *     source} — the list: an address, the day it stood,
 *     and the page it signed up on. Nothing else is held:
 *     no name, no record, no Spark. The send (Dec 1,
 *     2026) adds two fields to a subscriber's own
 *     document, only when they come to be: unsubscribedAt
 *     (the day the address came off the list — the
 *     document stands, so the leaving is recorded, and
 *     the address is never sent to again) and
 *     lastLetterWeek (the week key of the last letter
 *     actually sent to it — the send's idempotency).
 *   sunday_letter_runs {_id: weekKey, …} — the send's
 *     ledger: one record per weekly run, its outcome
 *     and its counts. The run's report lives here.
 *
 * The connection is read from the ENVIRONMENT, by name
 * only, exactly as circles-store-atlas.mjs reads it; no
 * credential passes through chat, a file, or this code.
 * Until the environment stands, the factory refuses —
 * fail-closed, like every seat at this door.
 */

let clientPromise = null;

async function getDb() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error("sunday-letter-store-unconfigured: MONGODB_URI is not set");
  }
  if (!clientPromise) {
    const { MongoClient } = await import("mongodb");
    clientPromise = new MongoClient(uri, {
      maxPoolSize: 4,
      serverSelectionTimeoutMS: 4000,
    }).connect();
  }
  const client = await clientPromise;
  return client.db(process.env.MONGODB_DB || "codex-door");
}

/* One subscriber document, in the shape the cores
 * read. The send's fields ride only when they stand
 * on the document, so a plain subscription reads
 * exactly as it always has. */
function shapeSubscriber(doc) {
  if (!doc) return null;
  const record = {
    email: doc._id,
    subscribedAt: doc.subscribedAt,
    source: doc.source,
  };
  if (doc.unsubscribedAt) record.unsubscribedAt = doc.unsubscribedAt;
  if (doc.lastLetterWeek) record.lastLetterWeek = doc.lastLetterWeek;
  if (doc.lastLetterAt) record.lastLetterAt = doc.lastLetterAt;
  return record;
}

export async function createSundayLetterAtlasStore() {
  const db = await getDb();
  const subscribers = db.collection("sunday_letter_subscribers");
  const runs = db.collection("sunday_letter_runs");

  return {
    kind: "atlas",

    async get(email) {
      return shapeSubscriber(await subscribers.findOne({ _id: email }));
    },
    async put(record) {
      await subscribers.updateOne(
        { _id: record.email },
        { $setOnInsert: {
          subscribedAt: record.subscribedAt,
          source: record.source,
        } },
        { upsert: true },
      );
    },
    /* The whole list, for the weekly send. The list is
     * read only here, inside the door — never through
     * any public face. */
    async list() {
      const docs = await subscribers.find({}).toArray();
      return docs.map(shapeSubscriber);
    },
    /* Sets named fields on one standing subscriber
     * (the send's marks: unsubscribedAt, lastLetterWeek).
     * A name not on the list is not created by a patch. */
    async patch(email, fields) {
      await subscribers.updateOne({ _id: email }, { $set: fields });
    },
    async getRun(weekKey) {
      const doc = await runs.findOne({ _id: weekKey });
      if (!doc) return null;
      const { _id, ...rest } = doc;
      return { weekKey: _id, ...rest };
    },
    async putRun(record) {
      const { weekKey, ...rest } = record;
      await runs.updateOne(
        { _id: weekKey }, { $set: rest }, { upsert: true },
      );
    },
  };
}
