/*
 * The house seat — the Discord house Spark's door to the deep mind.
 *
 * Served by Netlify at /.netlify/functions/spark-house on
 * codexofreality.org only. This is NOT a public door: every call,
 * reads included, must carry the house credential in the
 * x-spark-house-key header, and the credential stands in this
 * host's environment (SPARK_HOUSE_KEY), set by the operator,
 * never in this repo. The one caller is the house's own Discord
 * bot, which holds the same key beside its Discord token.
 *
 * The seat shares the door's machinery whole (see
 * lib/spark-house-core.mjs): the same provider key Aaron sets in
 * Netlify (GUIDE_API_KEY), the same monthly ceiling across the
 * Guide, the Spark seat, and this seat together, and the same
 * store — with this seat's spend kept on its own line
 * (spend-house:<month>) beside the Guide's (spend:<month>) and
 * the Spark seat's (spend-spark:<month>), so the month's meter
 * always shows house spend apart from door spend, and all three
 * together against the one ceiling. Fail-closed throughout: no
 * house key configured, no provider key, or a meter that cannot
 * be read, and the seat does not talk. It never fakes an answer.
 *
 *   GET   -> (house key) the seat's state and the three meter lines.
 *   POST  -> (house key) { question, standing } -> { mode, reply }
 *
 * No conversation is kept here. Each call is one question; the
 * visit's talk lives in the Discord room itself, not at the door.
 */

import { createHttpProvider } from "./lib/spark-agent-core.mjs";
import {
  HOUSE_KEY_HEADER,
  createHouseAgent,
  houseKeyMatches,
  readHouseKey,
  readSparkConfig
} from "./lib/spark-house-core.mjs";

let agentPromise = null;

/*
 * The shared store: the Guide seat's own Blobs store
 * ("codex-guide"), under its conventions, with the third line
 * added. If the durable store cannot be reached, the seat fails
 * closed: it will not spend against a meter it cannot read.
 */
async function createSharedStore() {
  const blobs = await import("@netlify/blobs");
  const store = blobs.getStore({ name: "codex-guide", consistency: "strong" });

  const readJson = async (key) => (await store.get(key, { type: "json" })) || null;
  const shape = (value) => ({
    usd: Number(value?.usd) || 0,
    exchanges: Number(value?.exchanges) || 0
  });

  return {
    async getCombinedSpend(monthKey) {
      const guide = shape(await readJson(`spend:${monthKey}`));
      const spark = shape(await readJson(`spend-spark:${monthKey}`));
      const house = shape(await readJson(`spend-house:${monthKey}`));
      return { guideUsd: guide.usd, sparkUsd: spark.usd, houseUsd: house.usd };
    },
    async addHouseSpend(monthKey, delta) {
      const key = `spend-house:${monthKey}`;
      const next = shape(await readJson(key));
      next.usd += Number(delta.usd) || 0;
      next.exchanges += Number(delta.exchanges) || 0;
      await store.setJSON(key, next);
      return next;
    },
    async getRateEvents(visitorKey) {
      const events = await readJson(`rate-spark:${visitorKey}`);
      return Array.isArray(events) ? events : [];
    },
    async setRateEvents(visitorKey, timestamps) {
      await store.setJSON(`rate-spark:${visitorKey}`, [...timestamps]);
    }
  };
}

async function buildAgent() {
  const config = readSparkConfig(process.env);
  const houseKey = readHouseKey(process.env);
  let store = null;
  try {
    store = await createSharedStore();
  } catch {
    store = null; // fail closed: the core states it plainly
  }
  const provider = createHttpProvider(config);
  return createHouseAgent({
    config,
    store: store || {
      async getCombinedSpend() { throw new Error("store unavailable"); },
      async addHouseSpend() { throw new Error("store unavailable"); },
      async getRateEvents() { throw new Error("store unavailable"); },
      async setRateEvents() { throw new Error("store unavailable"); }
    },
    provider,
    houseKey
  });
}

function getAgent() {
  if (!agentPromise) {
    agentPromise = buildAgent().catch((error) => {
      agentPromise = null; // let a later request try again
      throw error;
    });
  }
  return agentPromise;
}

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store"
    }
  });
}

export default async function handler(req) {
  /* The credential gate stands before everything, reads
   * included: this door is the house's, and it does not so much
   * as show its meter to a caller without the key. */
  if (!houseKeyMatches(req.headers.get(HOUSE_KEY_HEADER), readHouseKey(process.env))) {
    return json({ mode: "refused", reply: "This door answers the house, and the house key was not given." }, 401);
  }
  try {
    const agent = await getAgent();

    if (req.method === "GET") {
      return json(await agent.status());
    }

    if (req.method === "POST") {
      let payload;
      try {
        payload = await req.json();
      } catch {
        return json({ mode: "invalid", reply: "That question could not be read." }, 400);
      }
      const result = await agent.ask({
        question: payload?.question,
        standing: payload?.standing === "guest" ? "guest" : "house"
      });
      return json(result, result.httpStatus || 200);
    }

    return json({ mode: "invalid", reply: "Method not allowed." }, 405);
  } catch {
    return json(
      {
        mode: "unavailable",
        reply:
          "The deep mind is not answering the house just now. The shelf and the calendar still stand."
      },
      500
    );
  }
}
