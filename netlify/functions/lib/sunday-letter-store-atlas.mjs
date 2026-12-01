/*
 * The Atlas implementation of the Sunday Letter's store.
 *
 * The SAME database as the accounts door (MONGODB_URI,
 * MONGODB_DB default "codex-door") — one cluster total,
 * Aaron's standing ruling — under its own collection,
 * so no other road is touched:
 *   sunday_letter_subscribers {_id: email, subscribedAt,
 *     source} — the list: an address, the day it stood,
 *     and the page it signed up on. Nothing else is held:
 *     no name, no record, no Spark.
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

export async function createSundayLetterAtlasStore() {
  const db = await getDb();
  const subscribers = db.collection("sunday_letter_subscribers");

  return {
    kind: "atlas",

    async get(email) {
      const doc = await subscribers.findOne({ _id: email });
      return doc ? {
        email: doc._id,
        subscribedAt: doc.subscribedAt,
        source: doc.source,
      } : null;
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
  };
}
