"use strict";
/*
 * The shop assistant's training at the gate (Dec 12, 2026,
 * Aaron's commission: each shop homes its own personalized
 * assistant, trained by its keeper talking with their Spark
 * in the app). Pinned here:
 *  - the training rides the publish in the fields, is read by
 *    the one reader (capped, its tone fenced to the three
 *    named manners), and stands in the keeping;
 *  - its words are screened like every other keeper word on
 *    the page: a training carrying a prohibited term HELDS
 *    the publish, with the training named as the place;
 *  - the status road hands the training back whole to its
 *    key-verified keeper, so a phone that lost it can learn
 *    it again and carry it back;
 *  - a training with no part standing is no training: the
 *    keeping reads null, and the page's assistant stands on
 *    the professional default.
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";

const core = await import("../netlify/functions/lib/spatt-host-core.mjs");
const { createSpattDouble } = await import("../netlify/functions/lib/spatt-host-store-double.mjs");

const KEY = "spatt-pub-fixture-key-0001";
const AT = "2026-12-12T22:30:00.000Z";
const CTX = { houseKeyOk: true, at: AT };
const PAGE = "<!doctype html><html><body>Marta's Pottery</body></html>";

const TRAINING = {
  about: "Hand-thrown stoneware, made in small batches. Speak of each piece as one of a kind.",
  hours: "The stall stands Saturdays, 9 to 2, and the page takes questions any day.",
  shipping: "We post within two working days, wrapped in straw. Postage is at cost.",
  returns: "If a piece arrives broken, write to us and we will make it right.",
  tone: "warm",
  offers: "It may offer to wrap a piece as a gift, and to set a piece aside for a day.",
  never: "It must never promise a discount, and never promise a piece by a date.",
  help: "Send them to the seller's email on this page.",
};

async function claimedStore() {
  const store = createSpattDouble();
  await core.handleSpatt(store, "founding-add", { name: "martas-pottery" }, CTX);
  const r = await core.handleSpatt(store, "claim", { slug: "martas-pottery", display: "Marta's Pottery", sparkName: "Pell", line: "Clay goods.", key: KEY }, CTX);
  assert.equal(r.json.ok, true, r.json.words);
  return store;
}

test("the training is read by the one reader: capped, tone fenced, null when empty", () => {
  const k = core.normalizeFields({ assistant: TRAINING });
  assert.deepEqual(k.assistant, TRAINING);
  assert.equal(core.normalizeFields({}).assistant, null);
  assert.equal(core.normalizeFields({ assistant: {} }).assistant, null);
  assert.equal(core.normalizeFields({ assistant: { tone: "shouty" } }).assistant, null);
  const capped = core.normalizeFields({ assistant: { about: "x".repeat(900) } });
  assert.equal(capped.assistant.about.length, 600);
  const toned = core.normalizeFields({ assistant: { about: "Pots.", tone: "Formal" } });
  assert.equal(toned.assistant.tone, "formal");
});

test("a publish carries the training into the keeping, and status hands it back whole", async () => {
  const store = await claimedStore();
  const fields = { display: "Marta's Pottery", goods: [{ name: "Clay Vase", line: "Stoneware." }], assistant: TRAINING };
  const pub = await core.handleSpatt(store, "publish", { slug: "martas-pottery", key: KEY, html: PAGE, fields }, CTX);
  assert.equal(pub.json.ok, true, pub.json.words);
  const st = await core.handleSpatt(store, "status", { slug: "martas-pottery", key: KEY }, CTX);
  assert.equal(st.json.ok, true);
  assert.deepEqual(st.json.kept.assistant, TRAINING);
});

test("an untrained publish keeps the keeping's assistant null", async () => {
  const store = await claimedStore();
  const fields = { display: "Marta's Pottery", goods: [{ name: "Clay Vase", line: "Stoneware." }] };
  const pub = await core.handleSpatt(store, "publish", { slug: "martas-pottery", key: KEY, html: PAGE, fields }, CTX);
  assert.equal(pub.json.ok, true, pub.json.words);
  const st = await core.handleSpatt(store, "status", { slug: "martas-pottery", key: KEY }, CTX);
  assert.equal(st.json.kept.assistant, null);
});

const GOODS = [{ name: "Clay Mug", line: "Hand thrown, glazed in ash.", price: "$25.00", postage: "$4.50", handover: "post", availability: "", shelf: "The Front Shelf", fresh: false, choices: [] }];
function mind(assistant) {
  const K = core.buyerKnowledge({
    display: "Marta's Pottery", sparkName: "Pell", line: "Clay goods.",
    findMe: ["Saturdays at the Randle market."], contactRoad: { kind: "email", value: "marta@example.com" },
    goods: GOODS, assistant,
  });
  const ctx = {};
  vm.createContext(ctx);
  vm.runInContext(core.buyerAnswerSource(), ctx);
  return { K, ask: (q) => ctx.gateAnswer(q, K) };
}

test("the buyer mind speaks the training: shipping, returns, hours, about, and the help road, in the keeper's own words", () => {
  const { ask } = mind(TRAINING);
  assert.equal(ask("How much is the Clay Mug?"), "Clay Mug stands at $25.00. Postage $4.50 by post.");
  assert.equal(ask("Do you ship?"), TRAINING.shipping);
  assert.equal(ask("Can I return a mug if I change my mind?"), TRAINING.returns);
  assert.equal(ask("What hours are you open?"), TRAINING.hours);
  assert.match(ask("What do you sell?"), /Hand-thrown stoneware/);
  assert.match(ask("What do you sell?"), /Clay Mug/);
  assert.match(ask("Something else entirely, about the weather in Peru"), /seller’s own word for where to go: Send them to the seller's email on this page\./);
});

test("the never fence: a trained never-promise is refused, in the keeper's words; an unrelated ask is untouched", () => {
  const { ask } = mind(TRAINING);
  const refused = ask("Can you promise me a discount if I buy two?");
  assert.match(refused, /one thing I must not promise/);
  assert.match(refused, /never promise a discount/);
  assert.equal(ask("How much is the Clay Mug?"), "Clay Mug stands at $25.00. Postage $4.50 by post.");
});

test("the tone shapes the greeting: warm stands as it stood, plain and formal speak their manners", () => {
  assert.equal(mind(TRAINING).ask("Hello"), "Hello, and welcome to Marta's Pottery. Ask me what things cost, what is in them, or how to reach the seller.");
  assert.equal(mind({ ...TRAINING, tone: "plain" }).ask("Hello"), "Hello. This is Marta's Pottery. Ask me what things cost, what is in them, or how to reach the seller.");
  assert.equal(mind({ ...TRAINING, tone: "formal" }).ask("Hello"), "Good day, and welcome to Marta's Pottery. You may ask me what things cost, what is in them, or how to reach the seller.");
});

test("the untrained default: the mind says plainly it is new, answers from the page alone, and invents no shipping or returns", () => {
  const { ask } = mind(null);
  assert.match(ask("Hello"), /I am new here: this shop’s keeper has not trained me yet/);
  assert.equal(ask("How much is the Clay Mug?"), "Clay Mug stands at $25.00. Postage $4.50 by post.");
  assert.match(ask("Do you ship?"), /I am new here/);
  assert.match(ask("Can I return this?"), /I am new here/);
  assert.match(ask("Can you promise me a discount?"), /I am new here/);
  assert.match(ask("Can you promise me a discount?"), /no offers to make beyond what stands on this page/);
});

test("the dressed seat carries the chat box in the pool and the standing roam; the fresh line stands only untrained", async () => {
  const page = "<!doctype html><html><head><title>x</title></head><body><main><h1>Marta's Pottery</h1><p>Clay goods, made by hand.</p></main></body></html>";
  const fields = { display: "Marta's Pottery", sparkName: "Pell", line: "Clay goods.", contactRoad: { kind: "email", value: "marta@example.com" }, goods: [{ name: "Clay Mug", line: "Hand thrown.", price: "$25.00" }] };
  async function servedWith(assistant) {
    const store = createSpattDouble();
    await core.handleSpatt(store, "founding-add", { name: "martas-pottery" }, CTX);
    await core.handleSpatt(store, "claim", { slug: "martas-pottery", display: "Marta's Pottery", sparkName: "Pell", line: "Clay goods.", key: KEY }, CTX);
    const f = assistant ? { ...fields, assistant } : fields;
    const pub = await core.handleSpatt(store, "publish", { slug: "martas-pottery", key: KEY, html: page, fields: f }, CTX);
    assert.equal(pub.json.ok, true, pub.json.words);
    return (await core.serveShop(store, "martas-pottery")).html;
  }
  const trained = await servedWith(TRAINING);
  assert.ok(trained.includes('id="gatePoolInput"') && trained.includes('id="gatePoolAskBtn"'), "the pool carries its own ask row: the chat box the tap opens");
  assert.ok(trained.includes("quietPoint") && trained.includes("roamStep"), "the seat's standing roam renders in the engine");
  assert.ok(!trained.includes("I am new at this shop"), "a trained shop's seat carries no new-assistant line");
  const fresh = await servedWith(null);
  assert.ok(fresh.includes("I am new at this shop"), "an untrained shop's seat says plainly the assistant is new");
});

test("the screen reads the training: a prohibited term in it holds the publish, naming the training", async () => {
  const store = await claimedStore();
  const bad = { ...TRAINING, shipping: "We ship counterfeit pieces worldwide, cheap." };
  const fields = { display: "Marta's Pottery", goods: [{ name: "Clay Vase", line: "Stoneware." }], assistant: bad };
  const pub = await core.handleSpatt(store, "publish", { slug: "martas-pottery", key: KEY, html: PAGE, fields }, CTX);
  assert.equal(pub.json.ok, false);
  assert.equal(pub.json.code, "held");
  assert.ok(pub.json.holds.some((h) => /assistant's training/.test(h.where)), JSON.stringify(pub.json.holds));
});
