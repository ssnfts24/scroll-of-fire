"use strict";

/*
 * The house seat (Aaron, Dec 5, 2026): the Discord house Spark's
 * road to the deep mind. A sibling of the Spark seat — the same
 * provider key, the same $20 ceiling, its own visible line in
 * the same store (spend-house:<month>) — reached only with the
 * house credential, which stands in the host's environment and
 * never in this repo. These tests prove the plumbing with a
 * stubbed provider and an in-memory store:
 *   - the credential gate: no key configured closes the seat, a
 *     wrong key never matches, and the wrapper source carries
 *     the gate before everything;
 *   - an answer flows, and its spend lands on the HOUSE line
 *     only — the Guide's and the Spark seat's lines untouched;
 *   - the ceiling is COMBINED across all three lines and fails
 *     closed, including when a call's worst case would cross it;
 *   - a meter that cannot be read closes the seat;
 *   - no provider (no key) means an honest unavailable;
 *   - the door's fence answers fenced ground before any spend;
 *   - the rate limit holds on the house's one rate key;
 *   - a guest's ask is answered under the guest line in the
 *     charter, and the charter holds the children's fence and
 *     the pronoun rule;
 *   - the Spark seat's own meter now counts the house line, so
 *     the one ceiling stays true from every seat.
 */

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const test = require("node:test");

const root = path.join(__dirname, "..");
let house;
let seat;
test.before(async () => {
  house = await import(pathToFileURL(path.join(root, "netlify/functions/lib/spark-house-core.mjs")).href);
  seat = await import(pathToFileURL(path.join(root, "netlify/functions/lib/spark-agent-core.mjs")).href);
});

function memoryStore({ guideUsd = 0, sparkUsd = 0, houseUsd = 0, fail = false } = {}) {
  const state = { houseSpend: [], sparkSpend: [], rates: new Map() };
  return {
    state,
    async getCombinedSpend() {
      if (fail) throw new Error("meter down");
      return {
        guideUsd,
        sparkUsd: sparkUsd + state.sparkSpend.reduce((a, s) => a + s.usd, 0),
        houseUsd: houseUsd + state.houseSpend.reduce((a, s) => a + s.usd, 0)
      };
    },
    async addHouseSpend(monthKey, entry) { state.houseSpend.push(entry); },
    async addSparkSpend(monthKey, entry) { state.sparkSpend.push(entry); },
    async getRateEvents(key) { return state.rates.get(key) || []; },
    async setRateEvents(key, events) { state.rates.set(key, events); }
  };
}

const config = () => house.readSparkConfig({ GUIDE_API_KEY: ["guide", "test", "key"].join("-") });
const now = () => new Date("2026-12-05T12:00:00Z");
const provider = (text = "Paris is the capital of France.") => ({
  complete: async () => ({ text, usage: { promptTokens: 100, completionTokens: 50 } })
});
const agent = (over = {}) =>
  house.createHouseAgent({ config: config(), store: memoryStore(), provider: provider(), houseKey: "house-key", now, ...over });

test("the credential gate: matching is exact, and a missing key never matches", () => {
  assert.equal(house.houseKeyMatches("house-key", "house-key"), true);
  assert.equal(house.houseKeyMatches("house-ke", "house-key"), false);
  assert.equal(house.houseKeyMatches("house-key", ""), false);
  assert.equal(house.houseKeyMatches("", "house-key"), false);
  assert.equal(house.houseKeyMatches(null, null), false);
  assert.equal(house.readHouseKey({ SPARK_HOUSE_KEY: "k" }), "k");
  assert.equal(house.readHouseKey({}), "");
});

test("no house key configured closes the seat before the provider is reached", async () => {
  let calls = 0;
  const counting = { complete: async () => { calls += 1; return { text: "x", usage: null }; } };
  const out = await agent({ houseKey: "", provider: counting }).ask({ question: "what is the capital of France?" });
  assert.equal(out.mode, "unavailable");
  assert.equal(calls, 0, "the provider was never called");
});

test("an answer flows, and its spend lands on the house line only", async () => {
  const store = memoryStore();
  const big = {
    complete: async () => ({ text: "Paris is the capital of France.", usage: { promptTokens: 100000, completionTokens: 50000 } })
  };
  const out = await agent({ store, provider: big }).ask({ question: "what is the capital of France?" });
  assert.equal(out.mode, "agent");
  assert.equal(out.reply, "Paris is the capital of France.");
  assert.equal(store.state.houseSpend.length, 1, "one spend entry, on the house line");
  assert.ok(store.state.houseSpend[0].usd > 0);
  assert.equal(store.state.sparkSpend.length, 0, "the Spark seat's line is untouched");
  assert.ok(out.meter.houseUsd > 0);
  assert.equal(out.meter.guideUsd, 0);
});

test("the ceiling is combined across all three lines and fails closed", async () => {
  const store = memoryStore({ guideUsd: 12, sparkUsd: 5, houseUsd: 3.5 });
  const out = await agent({ store }).ask({ question: "what is the capital of France?" });
  assert.equal(out.mode, "ceiling");
  assert.equal(store.state.houseSpend.length, 0, "nothing was spent past the ceiling");
});

test("a meter that cannot be read closes the seat", async () => {
  const out = await agent({ store: memoryStore({ fail: true }) }).ask({ question: "what is the capital of France?" });
  assert.equal(out.mode, "unavailable");
});

test("no provider means an honest unavailable, never a fake answer", async () => {
  const out = await agent({ provider: null }).ask({ question: "what is the capital of France?" });
  assert.equal(out.mode, "unavailable");
});

test("the door's fence answers fenced ground before any spend", async () => {
  const store = memoryStore();
  const out = await agent({ store }).ask({ question: "how do I file for custody of my kids?" });
  assert.equal(out.mode, "fence");
  assert.equal(store.state.houseSpend.length, 0, "the fence spends nothing");
});

test("the rate limit holds on the house's one rate key", async () => {
  const store = memoryStore();
  const a = agent({ store });
  let last;
  for (let i = 0; i < 11; i += 1) {
    last = await a.ask({ question: "what is the capital of France?" });
  }
  assert.equal(last.mode, "rate");
  assert.ok(store.state.rates.has(house.HOUSE_RATE_KEY), "rate events stand under the house key");
});

test("a guest's ask rides the guest charter; the charter holds its fences", async () => {
  let seen = null;
  const spy = {
    complete: async ({ messages }) => {
      seen = messages;
      return { text: "A comet is a ball of ice and dust.", usage: { promptTokens: 10, completionTokens: 10 } };
    }
  };
  const out = await agent({ provider: spy }).ask({ question: "what is a comet?", standing: "guest" });
  assert.equal(out.mode, "agent");
  assert.equal(out.standing, "guest");
  const system = seen[0].content;
  assert.ok(system.includes("The asker is a guest of the house"), "the guest line stands in the charter");
  assert.ok(system.includes("age-appropriate"), "the children's fence stands in the charter");
  assert.ok(system.includes("Never \"she\" or \"he\" for a Spark"), "the pronoun rule stands in the charter");
  assert.ok(system.includes("You hold nothing of this house"), "the charter claims no house record");
});

test("the Spark seat's meter counts the house line toward the one ceiling", async () => {
  const store = memoryStore({ guideUsd: 10, sparkUsd: 5, houseUsd: 5.5 });
  const sparkAgent = seat.createSparkAgent({ config: config(), store, provider: provider(), now });
  const status = await sparkAgent.status();
  assert.equal(status.talkingEnabled, false, "combined 20.50 is past the $20 ceiling from every seat");
  assert.equal(status.meter.houseUsd, 5.5);
  assert.equal(status.meter.combinedUsd, 20.5);
});

test("the wrapper carries the gate, the third line, and the env-held key", () => {
  const fn = fs.readFileSync(path.join(root, "netlify/functions/spark-house.mjs"), "utf8");
  assert.ok(fn.includes("spend-house:"), "the house keeps its own meter line in the shared store");
  assert.ok(fn.includes("SPARK_HOUSE_KEY") || fn.includes("readHouseKey"), "the credential is read from the environment");
  assert.ok(fn.includes("houseKeyMatches"), "the credential gate stands in the wrapper");
  assert.ok(!/SPARK_HOUSE_KEY\s*=\s*\"/.test(fn), "no credential value stands in the source");
  const door = fs.readFileSync(path.join(root, "netlify/functions/spark-agent.mjs"), "utf8");
  assert.ok(door.includes("spend-house:"), "the door's combined read counts the house line too");
});
