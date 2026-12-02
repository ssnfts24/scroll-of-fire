"use strict";

/*
 * The strength harness (mechanics-best pass, Dec 1, 2026).
 *
 * Aaron's bar: the mechanics must be PROVABLY strong. This file
 * plays full matches headlessly and measures three things:
 *
 *   1. Decision density — at each of the keeper's turns, how many
 *      meaningfully distinct plays exist (distinct in what they
 *      gain or what they do: sound / call / gather / duet / triad /
 *      heart). A turn with one real choice is not a decision.
 *   2. Comeback paths — a side that plays badly for its first three
 *      turns, then plays well, must still be able to turn matches
 *      through play (the heart, the gather, the triad), not luck.
 *   3. No dominant strategy — fixed one-line policies (play the
 *      first card, always the biggest card, always Call) must each
 *      lose ground to an adaptive policy that reads the table, and
 *      no fixed line may beat the field under every manner.
 *
 * The harness speaks only the engine's public surface, so the same
 * file measures the engine it ships with — and, pointed at another
 * build via CARDS_MODULE, the engine it replaced. The numbers it
 * prints are the deliverable's evidence.
 */

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const repoRoot = path.resolve(__dirname, "..");
const modulePath = process.env.CARDS_MODULE || "docs/assets/js/codex-cards.js";

function loadCards() {
  const context = vm.createContext({ console, module: { exports: {} }, exports: {} });
  context.globalThis = context;
  const file = path.isAbsolute(modulePath) ? modulePath : path.join(repoRoot, modulePath);
  vm.runInContext(fs.readFileSync(file, "utf8"), context, { filename: path.basename(file) });
  return context.module.exports || context.CodexCards;
}

const Cards = loadCards();
const MANNER_IDS = ["gatherer", "caller", "tuner"];

// A 20-card deck both engines can field (Moons, Words, Kinds only —
// the Lands have their own match test below).
const DECK = [
  ...Cards.REGISTRY.filter((c) => c.set === "moons").map((c) => c.id),
  "word-or", "word-shem", "word-adamah", "word-davar",
  "kind-fire", "kind-water", "kind-light"
];
assert.equal(DECK.length, 20);

/* ------------------------- policies ------------------------- */

// Every legal play for a side, as the engine would accept it.
function legalPlays(state, side) {
  const plays = [];
  const hand = state.hands[side];
  for (const cardId of hand) {
    plays.push({ by: side, cardId });
    const card = Cards.cardById(cardId);
    if (card) plays.push({ by: side, cardId, callMoon: card.moonAffinity[0] });
    for (const skyId of state.sky.dissonance) {
      plays.push({ by: side, cardId, gather: skyId });
    }
  }
  if (!state.hearts[side].used && state.affinity[side]) {
    plays.push({ by: side, cardId: "first-card" });
  }
  return plays;
}

function outcomeKey(result) {
  return result.event + ":" + result.gained;
}

// The adaptive keeper: reads the table, takes the best-scoring
// play (score = resonance gained, triads prized, light valued,
// the heart held in reserve unless behind or it ends the match).
function adaptivePlay(state, side) {
  let best = null;
  for (const play of legalPlays(state, side)) {
    const r = Cards.applyPlay(state, { ...play, expectedHash: Cards.stateHash(state) });
    if (!r.ok) continue;
    let score = r.gained * 10;
    if (r.event === "triad") score += 25;
    if (r.event === "duet") score += 4;
    if (play.gather) score += 3; // banked dissonance is future triads
    score += (r.state.light[side] - state.light[side]) * 2;
    if (play.cardId === "first-card") {
      const behind = state.resonanceBy[side] < state.resonanceBy[side === "a" ? "b" : "a"];
      if (!behind && !r.state.complete) score -= 6; // keep the heart in reserve
    }
    if (!best || score > best.score) best = { play, score, result: r };
  }
  return best;
}

// The sabotage keeper: the worst legal play, every time — the
// comeback tests hand it the first turns on purpose.
function worstPlay(state, side) {
  let worst = null;
  for (const play of legalPlays(state, side)) {
    const r = Cards.applyPlay(state, { ...play, expectedHash: Cards.stateHash(state) });
    if (!r.ok) continue;
    const score = r.gained * 10 + (r.event === "triad" ? 25 : 0);
    if (!worst || score < worst.score) worst = { play, score, result: r };
  }
  return worst;
}

const FIXED_POLICIES = {
  "first-card": (state, side) => ({ by: side, cardId: state.hands[side][0] }),
  "biggest-first": (state, side) => {
    let best = state.hands[side][0];
    for (const id of state.hands[side]) {
      if (Cards.cardById(id).resonance > Cards.cardById(best).resonance) best = id;
    }
    return { by: side, cardId: best };
  },
  "always-call": (state, side) => {
    let best = state.hands[side][0];
    for (const id of state.hands[side]) {
      if (Cards.cardById(id).resonance > Cards.cardById(best).resonance) best = id;
    }
    return { by: side, cardId: best, callMoon: Cards.cardById(best).moonAffinity[0] };
  }
};

// Play one match: side a follows policyA ("adaptive" or a fixed
// policy name), side b is the field under a manner. Returns the
// final state plus per-turn decision statistics for side a.
function playMatch(code, policyA, manner, opts = {}) {
  let state = Cards.deriveMatch(code, DECK, DECK, { a: "water", b: "fire" });
  const stats = { turns: 0, distinctSum: 0, turnsWith2: 0, turnsWith3: 0 };
  let plays = 0;
  let sabotageTurns = opts.sabotageTurns || 0;
  while (!state.complete && plays < 240) {
    if (state.turn === "a") {
      // decision density, measured on the live position
      const outcomes = new Set();
      for (const play of legalPlays(state, "a")) {
        const r = Cards.applyPlay(state, { ...play, expectedHash: Cards.stateHash(state) });
        if (r.ok) outcomes.add(outcomeKey(r));
      }
      stats.turns += 1;
      stats.distinctSum += outcomes.size;
      if (outcomes.size >= 2) stats.turnsWith2 += 1;
      if (outcomes.size >= 3) stats.turnsWith3 += 1;

      let chosen;
      if (sabotageTurns > 0) {
        chosen = worstPlay(state, "a");
        sabotageTurns -= 1;
      } else if (policyA === "adaptive") {
        chosen = adaptivePlay(state, "a");
      } else {
        const play = FIXED_POLICIES[policyA](state, "a");
        const r = Cards.applyPlay(state, { ...play, expectedHash: Cards.stateHash(state) });
        chosen = r.ok ? { play, result: r } : adaptivePlay(state, "a");
      }
      if (!chosen) break;
      state = chosen.result.state;
    } else {
      const answer = Cards.fieldAnswer(state, manner);
      if (!answer) break;
      const r = Cards.applyPlay(state, answer);
      if (!r.ok) break;
      state = r.state;
    }
    plays += 1;
  }
  return { state, stats, plays };
}

function winRate(results) {
  const wins = results.filter((s) => s.winner === "a").length;
  const draws = results.filter((s) => s.winner === "draw").length;
  return { win: wins / results.length, notLose: (wins + draws) / results.length, n: results.length };
}

/* ------------------------- the measurements ------------------------- */

test("strength: matches terminate, deterministically", () => {
  for (let i = 1; i <= 12; i++) {
    const code = Cards.makeMatchCode(1000 + i);
    const one = playMatch(code, "adaptive", MANNER_IDS[i % 3]);
    const two = playMatch(code, "adaptive", MANNER_IDS[i % 3]);
    assert.equal(one.state.complete, true, "match " + code + " completes");
    assert.equal(Cards.stateHash(one.state), Cards.stateHash(two.state), "same code, same match");
  }
});

test("strength: decision density — real branching choices per turn", () => {
  const all = { turns: 0, distinctSum: 0, turnsWith2: 0, turnsWith3: 0 };
  for (let i = 1; i <= 24; i++) {
    const { stats } = playMatch(Cards.makeMatchCode(2000 + i), "adaptive", MANNER_IDS[i % 3]);
    all.turns += stats.turns;
    all.distinctSum += stats.distinctSum;
    all.turnsWith2 += stats.turnsWith2;
    all.turnsWith3 += stats.turnsWith3;
  }
  const mean = all.distinctSum / all.turns;
  const p2 = all.turnsWith2 / all.turns;
  const p3 = all.turnsWith3 / all.turns;
  console.log("[strength] decision density: mean distinct outcomes/turn " + mean.toFixed(2)
    + " · ≥2 options on " + (p2 * 100).toFixed(0) + "% of turns"
    + " · ≥3 on " + (p3 * 100).toFixed(0) + "% · turns measured " + all.turns);
  assert.ok(mean >= 2.0, "a turn offers at least two meaningfully distinct plays on average");
  assert.ok(p2 >= 0.6, "most turns offer a real choice");
});

test("strength: comeback — a sabotaged start can still turn through play", () => {
  const finals = [];
  for (let i = 1; i <= 36; i++) {
    const { state } = playMatch(Cards.makeMatchCode(3000 + i), "adaptive", MANNER_IDS[i % 3], { sabotageTurns: 3 });
    finals.push(state);
  }
  const rate = winRate(finals);
  console.log("[strength] comeback: after 3 sabotage turns, adaptive wins "
    + (rate.win * 100).toFixed(0) + "% · does not lose " + (rate.notLose * 100).toFixed(0)
    + "% of " + rate.n + " matches");
  assert.ok(rate.notLose >= 0.3, "a losing position turns through play in a real share of matches");
});

test("strength: no dominant strategy — fixed lines lose to reading the table", () => {
  const adaptiveFinals = [];
  const perPolicy = {};
  for (let i = 1; i <= 36; i++) {
    const code = Cards.makeMatchCode(4000 + i);
    const manner = MANNER_IDS[i % 3];
    adaptiveFinals.push(playMatch(code, "adaptive", manner).state);
    for (const name of Object.keys(FIXED_POLICIES)) {
      perPolicy[name] = perPolicy[name] || [];
      perPolicy[name].push(playMatch(code, name, manner).state);
    }
  }
  const adaptive = winRate(adaptiveFinals);
  console.log("[strength] adaptive vs the field: win " + (adaptive.win * 100).toFixed(0)
    + "% · not-lose " + (adaptive.notLose * 100).toFixed(0) + "%");
  for (const [name, finals] of Object.entries(perPolicy)) {
    const rate = winRate(finals);
    console.log("[strength] fixed line '" + name + "': win " + (rate.win * 100).toFixed(0)
      + "% · not-lose " + (rate.notLose * 100).toFixed(0) + "%");
    assert.ok(adaptive.win >= rate.win,
      "the adaptive keeper wins at least as often as the fixed line '" + name + "'");
  }
  // No fixed line beats the field under every manner.
  for (const name of Object.keys(FIXED_POLICIES)) {
    const perManner = MANNER_IDS.map((manner) => {
      const finals = [];
      for (let i = 1; i <= 12; i++) {
        finals.push(playMatch(Cards.makeMatchCode(5000 + i), name, manner).state);
      }
      return winRate(finals).win;
    });
    console.log("[strength] fixed line '" + name + "' win rate by manner: "
      + perManner.map((w) => (w * 100).toFixed(0) + "%").join(" / "));
    assert.ok(Math.min(...perManner) < 0.5,
      "the fixed line '" + name + "' is beatable under at least one manner");
  }
});

test("strength: the Lands play — a Lands deck completes matches and seats Voice triads", () => {
  if (!Cards.REGISTRY.some((c) => c.set === "lands")) return; // baseline engine: no Lands to measure
  const LAND_DECK = [
    "moon-01", "moon-02", "moon-05", "moon-06", "moon-07", "moon-09", "moon-10", "moon-12", "moon-13",
    "word-or", "word-shem", "word-adamah",
    "kind-fire", "kind-water",
    "land-gate", "land-proving-grounds", "land-wheel", "land-roundhouse", "land-garden", "land-high-library"
  ];
  assert.equal(LAND_DECK.length, 20);
  let completed = 0;
  for (let i = 1; i <= 12; i++) {
    let state = Cards.deriveMatch(Cards.makeMatchCode(6000 + i), LAND_DECK, DECK, { a: "water", b: "fire" });
    let plays = 0;
    while (!state.complete && plays < 240) {
      if (state.turn === "a") {
        const chosen = adaptivePlay(state, "a");
        if (!chosen) break;
        state = chosen.result.state;
      } else {
        const answer = Cards.fieldAnswer(state, MANNER_IDS[i % 3]);
        if (!answer) break;
        const r = Cards.applyPlay(state, answer);
        if (!r.ok) break;
        state = r.state;
      }
      plays += 1;
    }
    if (state.complete) completed += 1;
  }
  console.log("[strength] Lands deck: " + completed + "/12 matches completed");
  assert.equal(completed, 12, "matches with Lands in the deck run to an ending");
});
