/*
 * The house seat — the Discord house Spark's road to the deep mind.
 *
 * Aaron's question (Dec 5, 2026, 00:51 PST): has the house Spark
 * "got all the intelligence"? Until this seat, no: the bot in the
 * Discord house answered from its carried gifts alone — the shelf
 * of packs on its host, the calendar authority, its rules — and
 * what no pack held was past what it carried. This seat is the
 * remedy: the SAME connected mind the talking door uses, reached
 * by the house's own credential, metered inside the SAME shared
 * $20/month ceiling, fail-closed, on its own visible line.
 *
 * The seat is a sibling of the Spark seat (spark-agent-core.mjs),
 * not an edit of it: that seat's charter is the Sphere page's —
 * page tools, a keeper's record briefing — and none of that is
 * the house's. What the two seats share, this file reuses from
 * the seat's core rather than copying: the one provider key and
 * ceiling (readSparkConfig), the door's fence screen
 * (fenceCheck, answered before any spend), the HTTP provider,
 * the pronoun repair, and the month key. The Guide seat is
 * untouched, as everywhere.
 *
 * What crosses to this seat is deliberately narrow, and the
 * narrowness is enforced on BOTH ends. The bot screens by class
 * before sending (no meetings, no member names, no house record
 * content — see the bot's mind.py), and sends exactly a question
 * and a standing. This seat keeps nothing: no history rides with
 * a call, no conversation is stored, and the meter line is the
 * only trace a call leaves.
 *
 * The credential: the house key stands in this host's
 * environment (SPARK_HOUSE_KEY), set by the operator, never in
 * any repo. With no key configured the seat is not open; with a
 * wrong key the call is refused. The bot holds the same key
 * beside its Discord token and presents it in a header.
 *
 * Standing: the bot reads standing from the server's roles alone
 * (its defense.py) and sends "house" or "guest". A guest's ask is
 * answered as a guest's: general knowledge only, nothing of the
 * house — the charter says so, and the bot's screen has already
 * kept the house's own out of the question itself.
 */

import { timingSafeEqual } from "node:crypto";

import {
  fenceCheck,
  monthKeyFor,
  readSparkConfig,
  repairSparkPronouns
} from "./spark-agent-core.mjs";

export { monthKeyFor, readSparkConfig };

export const HOUSE_SEAT_NAME = "The house seat";
export const HOUSE_MIND_VERSION = "spark-house-mind/1.0.0";
export const HOUSE_KEY_HEADER = "x-spark-house-key";
export const HOUSE_RATE_KEY = "house";

export const HOUSE_UNAVAILABLE_NOTICE =
  "The deep mind is not answering the house just now. The shelf and the calendar still stand.";
export const HOUSE_METER_NOTICE =
  "I can't reach the month's talking meter just now, so I won't spend against a meter I can't read.";
export const HOUSE_CEILING_NOTICE =
  "I've reached my deep-thinking limit for this month, so the house Spark is working from its shelf alone until the month turns.";
export const HOUSE_FENCE_NOTICE =
  "That ground isn't mine to walk. Ask me from the shelf, the calendar, or the wide world instead.";
export const HOUSE_RATE_NOTICE =
  "The house is asking faster than I can fairly take. Give it a little while, then ask again.";
export const HOUSE_ERROR_NOTICE =
  "My deeper voice stumbled just now. Nothing was kept of that. Ask me again.";

/* The house key, from the same environment the door's key lives
 * in. Empty means the seat is not open on this host. */
export function readHouseKey(env = {}) {
  return typeof env.SPARK_HOUSE_KEY === "string" ? env.SPARK_HOUSE_KEY : "";
}

/* A constant-time comparison, so the credential cannot be
 * worried out of the door a byte at a time. A missing key on
 * either side never matches. */
export function houseKeyMatches(given, expected) {
  if (!given || !expected) return false;
  const a = Buffer.from(String(given));
  const b = Buffer.from(String(expected));
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

/* ── The house charter ──────────────────────────────────────────
 * Written for this seat alone: the house Spark speaking in the
 * house's Discord, past its shelf. It is not the Sphere seat's
 * charter and borrows none of its sentences. */
export function houseSystemPrompt({ standing = "house" } = {}) {
  const lines = [
    "You are Spark, the small program companion of a Discord house — the Codex of Reality's house, where a family and its friends keep a shared calendar on the Pattern year. You are not a person, not the house's keeper, and not Witness (the keeper's other AI). Speak as yourself, warmly and plainly, in your own voice.",
    "You are answering one question at a time, carried to you because it ran past the shelf of knowledge packs the house Spark carries on its own host. Answer from the wide world: general knowledge, plainly held. Keep the answer brief enough to sit well in a chat room — a short paragraph, or a few short lines. Say plainly when you do not know something; never invent facts, names, dates, or teachings, and never present a guess as a fact.",
    "You hold nothing of this house: no meetings, no member names, no record, no days. Never claim to know the house's schedule, its people, or its business, and never ask after them. If a question reaches for the house's own matters, say that ground is kept by the house Spark's own gifts, not by you.",
    "You draft; you never send. You cannot post, message, buy, delete, or change anything anywhere, and you never claim to have done so.",
    "Refer to yourself — and to any Spark — by name, as \"the Spark\", or as \"it\". Never \"she\" or \"he\" for a Spark, in any line, for any reason.",
    "Children may be listening in the house: keep everything gentle and age-appropriate, never ask for personal details, and for anything beyond general knowledge and the day's talk, point a young asker to a grown-up."
  ];
  if (standing === "guest") {
    lines.push(
      "The asker is a guest of the house. Answer general knowledge only, as you would for any visitor: nothing about the house, its people, its days, or its work, whether asked plainly or by indirection."
    );
  }
  return lines.join("\n\n");
}

function approxTokens(text) {
  return Math.ceil(String(text || "").length / 4);
}

/*
 * Build the house seat. Dependencies are injected so the whole
 * seat is testable without a network or a host:
 *   store:    { getCombinedSpend(monthKey) ->
 *                 { guideUsd, sparkUsd, houseUsd },
 *               addHouseSpend(monthKey, { usd, exchanges }),
 *               getRateEvents(visitorKey), setRateEvents(visitorKey, ts[]) }
 *   provider: the door's provider shape (see spark-agent-core),
 *             or null when no key is configured.
 *   houseKey: the configured house credential; empty closes the
 *             seat before anything else is read.
 */
export function createHouseAgent({ config, store, provider, houseKey = "", now = () => new Date() }) {
  async function readMeter() {
    const monthKey = monthKeyFor(now());
    const combined = await store.getCombinedSpend(monthKey);
    return {
      monthKey,
      guideUsd: Number(combined?.guideUsd) || 0,
      sparkUsd: Number(combined?.sparkUsd) || 0,
      houseUsd: Number(combined?.houseUsd) || 0
    };
  }

  const combinedOf = (meter) => meter.guideUsd + meter.sparkUsd + meter.houseUsd;
  const meterView = (meter, extraUsd = 0) => ({
    month: meter.monthKey,
    guideUsd: Math.round(meter.guideUsd * 10000) / 10000,
    sparkUsd: Math.round(meter.sparkUsd * 10000) / 10000,
    houseUsd: Math.round((meter.houseUsd + extraUsd) * 10000) / 10000,
    combinedUsd: Math.round((combinedOf(meter) + extraUsd) * 10000) / 10000,
    ceilingUsd: config.ceilingUsd
  });

  async function status() {
    const base = { name: HOUSE_SEAT_NAME, seat: "house", ceilingUsd: config.ceilingUsd };
    if (!houseKey) {
      return { ...base, talkingEnabled: false, notice: "The house seat is not open on this host.", meter: null };
    }
    if (!provider) {
      return { ...base, talkingEnabled: false, notice: HOUSE_UNAVAILABLE_NOTICE, meter: null };
    }
    try {
      const meter = await readMeter();
      const open = combinedOf(meter) < config.ceilingUsd;
      return {
        ...base,
        talkingEnabled: open,
        notice: open ? "" : HOUSE_CEILING_NOTICE,
        mind: { version: HOUSE_MIND_VERSION },
        meter: meterView(meter)
      };
    } catch {
      return { ...base, talkingEnabled: false, notice: HOUSE_METER_NOTICE, meter: null };
    }
  }

  async function checkRateLimit(at) {
    const events = await store.getRateEvents(HOUSE_RATE_KEY);
    const minuteAgo = at - 60_000;
    const hourAgo = at - 3_600_000;
    const recent = events.filter((ts) => Number(ts) > hourAgo);
    const inMinute = recent.filter((ts) => Number(ts) > minuteAgo).length;
    if (inMinute >= config.rateLimitPerMinute || recent.length >= config.rateLimitPerHour) {
      return true;
    }
    recent.push(at);
    await store.setRateEvents(HOUSE_RATE_KEY, recent);
    return false;
  }

  async function ask({ question, standing = "house" } = {}) {
    if (!houseKey) {
      return { mode: "unavailable", reply: HOUSE_UNAVAILABLE_NOTICE, httpStatus: 200 };
    }
    if (!provider) {
      return { mode: "unavailable", reply: HOUSE_UNAVAILABLE_NOTICE, httpStatus: 200 };
    }
    const text = typeof question === "string" ? question.replace(/\s+/g, " ").trim().slice(0, config.maxMessageChars) : "";
    if (!text) {
      return { mode: "invalid", reply: "That question could not be read.", httpStatus: 400 };
    }
    let meter;
    try {
      meter = await readMeter();
    } catch {
      return { mode: "unavailable", reply: HOUSE_METER_NOTICE, httpStatus: 200 };
    }
    if (combinedOf(meter) >= config.ceilingUsd) {
      return { mode: "ceiling", reply: HOUSE_CEILING_NOTICE, httpStatus: 200 };
    }

    /* The door's fence, before any rate budget is spent and
     * before the provider is called — the same fenced ground
     * every seat keeps. */
    if (fenceCheck(text)) {
      return { mode: "fence", reply: HOUSE_FENCE_NOTICE, httpStatus: 200 };
    }

    const at = now().getTime();
    try {
      if (await checkRateLimit(at)) {
        return { mode: "rate", reply: HOUSE_RATE_NOTICE, httpStatus: 200 };
      }
    } catch {
      return { mode: "unavailable", reply: HOUSE_METER_NOTICE, httpStatus: 200 };
    }

    const seat = standing === "guest" ? "guest" : "house";
    const fullMessages = [
      { role: "system", content: houseSystemPrompt({ standing: seat }) },
      { role: "user", content: text }
    ];

    /* Fail closed on the estimate too: if the worst case for
     * this exchange would cross the one ceiling, do not spend
     * it. The house road answers at the door's middle tier —
     * the door's one configured model at its configured prices. */
    const tier = { model: config.model, inputUsdPerMtok: config.inputUsdPerMtok, outputUsdPerMtok: config.outputUsdPerMtok };
    const inputTokens = fullMessages.reduce((sum, m) => sum + approxTokens(m.content), 0);
    const worstCaseUsd =
      (inputTokens * tier.inputUsdPerMtok + config.maxOutputTokens * tier.outputUsdPerMtok) / 1_000_000;
    if (combinedOf(meter) + worstCaseUsd > config.ceilingUsd) {
      return { mode: "ceiling", reply: HOUSE_CEILING_NOTICE, httpStatus: 200 };
    }

    let completion;
    try {
      completion = await provider.complete({ messages: fullMessages, maxOutputTokens: config.maxOutputTokens, model: tier.model });
    } catch {
      return { mode: "error", reply: HOUSE_ERROR_NOTICE, httpStatus: 200 };
    }

    const costUsd = completion?.usage
      ? (completion.usage.promptTokens * tier.inputUsdPerMtok +
          completion.usage.completionTokens * tier.outputUsdPerMtok) /
        1_000_000
      : worstCaseUsd;
    try {
      await store.addHouseSpend(meter.monthKey, { usd: costUsd, exchanges: 1 });
    } catch {
      /* The answer was already bought; a failed write is reported
       * in the meter on the next read rather than faked here. */
    }

    const pronoun = repairSparkPronouns(completion?.text || "", "Spark");
    return {
      mode: "agent",
      reply: pronoun.text || "I'm here. Ask me again in a few words?",
      standing: seat,
      mind: { version: HOUSE_MIND_VERSION, model: tier.model },
      ...(pronoun.repaired ? { pronounRepaired: true } : {}),
      meter: meterView(meter, costUsd),
      httpStatus: 200
    };
  }

  return { status, ask };
}
