/*
 * The Atlas implementation of the circles store
 * (Build A, Stage 2).
 *
 * The SAME database as the accounts door (MONGODB_URI,
 * MONGODB_DB default "codex-door") — one cluster total,
 * Aaron's standing ruling — under its own collections, so
 * the accounts road is never touched:
 *   circles       {_id: circleId, keeperId, members: [accountId],
 *                  createdAt} — the roster: metadata the door
 *                  may hold (that a circle stands, who belongs);
 *                  never a name, never an entry.
 *   circle_lines  {_id: circleId + ":" + lineId, circleId, line}
 *                  — append-only: inserts only, never an update.
 *                  The line is a sealed envelope; the door
 *                  stores ciphertext it cannot read.
 *   circle_invites {_id: inviteHash, circleId, expiresAt, usedAt,
 *                  createdBy} — the hash only; the code itself,
 *                  which carries the circle's secret, never
 *                  touches the door.
 *
 * The connection is read from the ENVIRONMENT, by name
 * only, exactly as accounts-store-atlas.mjs reads it; no
 * credential passes through chat, a file, or this code.
 * Until the environment stands, the factory refuses —
 * fail-closed, like every seat at this door.
 */

let clientPromise = null;

async function getDb() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error("circles-store-unconfigured: MONGODB_URI is not set");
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

export async function createCirclesAtlasStore() {
  const db = await getDb();
  const circles = db.collection("circles");
  const invites = db.collection("circle_invites");
  const lines = db.collection("circle_lines");

  const shape = (doc) => doc ? {
    id: doc._id, keeperId: doc.keeperId,
    members: [...(doc.members || [])], createdAt: doc.createdAt,
  } : null;

  return {
    kind: "atlas",

    async getCircle(id) {
      return shape(await circles.findOne({ _id: id }));
    },
    async putCircle(circle) {
      await circles.updateOne(
        { _id: circle.id },
        {
          $setOnInsert: {
            keeperId: circle.keeperId,
            members: [...circle.members],
            createdAt: circle.createdAt,
          },
        },
        { upsert: true });
    },
    async setMembers(id, members) {
      await circles.updateOne({ _id: id }, { $set: { members: [...members] } });
    },
    async circlesForAccount(accountId) {
      const docs = await circles.find({ members: accountId }).toArray();
      return docs.map(shape);
    },
    async putInvite(record) {
      await invites.updateOne(
        { _id: record.hash },
        {
          $setOnInsert: {
            circleId: record.circleId,
            expiresAt: record.expiresAt,
            usedAt: null,
            createdBy: record.createdBy,
          },
        },
        { upsert: true });
    },
    async getInvite(hash) {
      const doc = await invites.findOne({ _id: hash });
      return doc ? {
        hash: doc._id, circleId: doc.circleId,
        expiresAt: doc.expiresAt, usedAt: doc.usedAt ?? null,
        createdBy: doc.createdBy,
      } : null;
    },
    async markInviteUsed(hash, atMs) {
      await invites.updateOne({ _id: hash }, { $set: { usedAt: atMs } });
    },
    async hasLine(circleId, lineId) {
      const doc = await lines.findOne(
        { _id: circleId + ":" + lineId }, { projection: { _id: 1 } });
      return Boolean(doc);
    },
    async putLine(circleId, line) {
      /* Insert-only: a held line is never edited. A
       * duplicate key (the same line arriving twice in a
       * race) is a held line, not an error. */
      try {
        await lines.insertOne({
          _id: circleId + ":" + line.lineId, circleId, line,
        });
      } catch (err) {
        if (!err || err.code !== 11000) throw err;
      }
    },
    async getLines(circleId) {
      const docs = await lines.find({ circleId }).toArray();
      return docs.map((d) => d.line);
    },
  };
}
