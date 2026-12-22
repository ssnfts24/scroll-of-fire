/*
 * The deep mind's core — SPEC S0 (Strand H2 of the
 * Sparkfellow all-day programme; spec:
 * spark-s0-server-spec-2026-12-08.md, hand Trestle;
 * build hand Weir, Dec 8, 2026).
 *
 * Everything the deep.mjs face does that can be proven
 * on the bench lives here, in the house's core/function
 * split: the allowance meter (the Discord kit's
 * tiers.py, ported — same state shape, same arithmetic
 * discipline, same words, with the two named tightenings
 * of spec §7.2), the privacy screen's server pass, the
 * channel envelope under Aaron's sight ruling, the
 * provider call, and the ask orchestration that wires
 * them in spec §2.4's hook order. deep.mjs is a thin
 * face over this core; media.mjs's meter hooks ride the
 * same meter document (§3 of the spec: one meter, two
 * ledgers).
 *
 * THE SIGHT RULING (Aaron, Dec 8, 2026, 15:13 PST):
 * Option 2 — the question plus the Spark's cited
 * ground. The sealed record is never the payload;
 * recordLines stands closed and is refused if sent.
 * Option 1 (the question alone) is the default before a
 * keeper chooses and the keeper's one-word tightening;
 * the envelope carries that as configuration (SIGHT
 * below), never as a rebuild.
 *
 * NOTHING HERE LOGS A PAYLOAD. The door's log holds the
 * fact of a call, its tier, its counted cost, and its
 * outcome class — never the question, never the ground
 * (spec §2.2, the kit's meter-hook law carried exactly).
 * No key value is read here except the two the call
 * itself needs — Aaron's, from the environment by name,
 * and a keeper's own, from the one header, held for the
 * one call and never stored, logged, or echoed.
 */

import {
  tierForPrice, fetchSubscription, createDeepPortalSession,
} from "./stripe-core.mjs";

/* ================= named constants (the stated numbers) ================= */

export const TIMEOUT_MS = 25_000; // tiers.py's TIMEOUT_S, carried (spec §2.4)
export const ANSWER_CAP_CHARS = 6_000; // the door's stated answer cap (§2.3)
export const QUESTION_CAP_CHARS = 4_000; // §2.1's size caps, named there
export const GROUND_MAX_PASSAGES = 8;
export const GROUND_CAP_CHARS = 12_000;
export const RECORDLINES_MAX_LINES = 40;
export const RECORDLINES_CAP_CHARS = 8_000;
export const RESTING_LINE_EVERY_HOURS = 6; // tiers.py, carried (§2.6)
export const METER_TIMEZONE = "America/Los_Angeles"; // §1.4's one reckoning

/* The worst-rate fallback (spec §7.2): NOT the kit's
 * $0.0005 — that figure was measured against a different
 * provider at a far smaller envelope. Derived for
 * Anthropic from the chosen model's standing prices and
 * this envelope's maximum sizes, in the build record
 * (spark-s0-build-2026-12-08.md) before any meter code
 * landed: worst honest cost of one call $0.0427, rounded
 * up. A call the provider gives no figure for counts at
 * this rate, so a cap can never be underrun by a silent
 * provider. Proof 20 corrects it from the first live
 * call's measurement if the measurement moves it. */
export const WORST_RATE_USD = 0.05;

/* The channel's model, named by environment
 * (DEEP_MIND_MODEL) so Aaron's word can change it
 * without a rebuild; this is the build's default —
 * Anthropic's default general model at build time. */
export const DEFAULT_MODEL = "claude-sonnet-5-5";

/* Anthropic's published rates, USD per token (pricing
 * docs as checked Nov 2026), for the provider-figure
 * road: a returned call's counted figure is its usage
 * counts at its model's rates. A model this table does
 * not hold returns no figure, and the call counts at
 * the worst rate — the table's silence can never
 * understate a cost. */
export const MODEL_RATES = {
  "claude-sonnet-5-5": { input: 2.0e-6, output: 10.0e-6 },
  "claude-opus-5-5": { input: 4.0e-6, output: 20.0e-6 },
  "claude-haiku-5-5": { input: 0.10e-6, output: 0.50e-6 },
  "claude-sonnet-4-6": { input: 3.0e-6, output: 15.0e-6 },
  "claude-haiku-4-5": { input: 1.0e-6, output: 5.0e-6 },
};

/* Output budgets by depth: Deepest reasons longer
 * (the trained-mind paper's deeper call) — carried in
 * S0 by the token budget on the same model.
 *
 * THE EMPTY CURE (Dec 21, 2026): the chosen model is a
 * Claude 5-generation model, and that generation
 * THINKS BY DEFAULT — adaptive thinking runs when the
 * request sends no thinking parameter, this call sends
 * none, and thinking tokens are charged inside the
 * same max_tokens as the answer (the provider's
 * documented shape). At 1,024 the budget could be —
 * and on Dec 21, 2026 was — spent whole on thinking:
 * the provider answered 200 with thinking blocks only,
 * stop_reason "max_tokens", and no text at all, which
 * this door could only name "empty". (Dec 11's live
 * round had already shown the shared budget biting:
 * two of three fresh-check answers ended mid-sentence
 * at the same 1,024.) Every tier now stands at 3,072 —
 * the output bound the worst-rate derivation already
 * assumes (≤3,072 out), so WORST_RATE_USD stands
 * unchanged — and depth's distinction by budget is
 * retired in this carrying: depth returns through the
 * effort controls when they are wired, never again
 * through starving the floor's answer. */
export const MAX_TOKENS = { floor: 3072, deep: 3072, deepest: 3072, "own-key": 3072, house: 3072 };

/* ================= the tiers (tiers.py, ported) ================= */

/* allowance_usd null means no allowance of ours binds.
 * The floor IS the kit's taste: a small monthly counted
 * allowance AND a daily call cap, the daily cap binding
 * first. Deep and Deepest carry Aaron's ruled counted
 * allowances — half the price counted, half named
 * headroom, at the kit's own arithmetic. Own-key is
 * counted for the keeper's sight and marked the
 * keeper's own money. House is Aaron's own standing,
 * watched, never rested from this side. */
export const DEEP_TIERS = {
  floor: { allowance_usd: 0.25, daily_call_cap: 10, enforced: true, cost_owner: "house" },
  deep: { allowance_usd: 2.50, daily_call_cap: null, enforced: true, cost_owner: "house" },
  deepest: { allowance_usd: 7.50, daily_call_cap: null, enforced: true, cost_owner: "house" },
  "own-key": { allowance_usd: null, daily_call_cap: null, enforced: false, cost_owner: "keeper" },
  house: { allowance_usd: 20.00, daily_call_cap: null, enforced: false, cost_owner: "house" },
};

/* An unnamed or strange tier falls to the capped
 * default — never an uncapped standing nobody chose
 * (tiers.py's DEFAULT_TIER law, carried). */
export const DEFAULT_TIER = "floor";

export function tierName(tier) {
  return typeof tier === "string" && tier in DEEP_TIERS ? tier : DEFAULT_TIER;
}
export function tierSpec(tier) {
  return DEEP_TIERS[tierName(tier)];
}

/* ================= the clock (one reckoning) ================= */

const meterFmt = new Intl.DateTimeFormat("en-CA", {
  timeZone: METER_TIMEZONE,
  year: "numeric", month: "2-digit", day: "2-digit",
});

export function monthDayOf(nowMs) {
  const parts = {};
  for (const part of meterFmt.formatToParts(new Date(nowMs))) {
    parts[part.type] = part.value;
  }
  return {
    month: `${parts.year}-${parts.month}`,
    day: `${parts.year}-${parts.month}-${parts.day}`,
  };
}

/* ================= the meter (one document, two ledgers) ================= */

/* tiers.py's state fields, verbatim in shape, per
 * ledger — plus an outcomes count set (refused /
 * resting / no_answer), the smallest addition that
 * makes spec §2.4's "counted apart, never as a call"
 * provable from the document itself (named in the
 * build record; the kit counts outcomes in its
 * reporting hook, outside its meter file). */
export function freshLedger(month, day) {
  return {
    month, day,
    calls: 0, day_calls: 0, cost_usd: 0,
    resting_line_at: null,
    outcomes: { refused: 0, resting: 0, no_answer: 0 },
  };
}

function freshMeterDoc(accountId, nowMs) {
  const { month, day } = monthDayOf(nowMs);
  return {
    accountId,
    depth: freshLedger(month, day),
    creation: freshLedger(month, day),
    updatedAt: nowMs,
  };
}

/* The meter's one fault shape: a store that cannot be
 * read or written. deep-ask meets it by failing CLOSED
 * (spec §1.4's sharpening, §7.2 point 2): no provider
 * call, a resting-shaped answer, the fault logged. A
 * down meter here costs the spending road only — the
 * device floor is not this door's to touch. */
export class MeterFault extends Error {
  constructor(message, cause) {
    super(message);
    this.name = "MeterFault";
    this.cause = cause;
  }
}

/* createDeepMeter(store, { nowFn, onError })
 * nowFn returns epoch ms (the battery drives it by
 * hand, the kit harness's manner); onError takes a
 * plain line for the door's log — facts, never
 * payloads. */
export function createDeepMeter(store, { nowFn, onError } = {}) {
  const now = typeof nowFn === "function" ? nowFn : () => Date.now();
  const err = (line) => {
    if (typeof onError === "function") {
      try { onError(line); } catch { /* the log never breaks the road */ }
    }
  };

  async function readDoc(accountId) {
    let doc;
    try {
      doc = await store.getDeepMeter(accountId);
    } catch (e) {
      throw new MeterFault("the deep meter could not be read", e);
    }
    return doc || freshMeterDoc(accountId, now());
  }

  async function writeDoc(doc) {
    doc.updatedAt = now();
    try {
      await store.putDeepMeter(doc);
    } catch (e) {
      throw new MeterFault("the deep meter could not be written", e);
    }
    return doc;
  }

  /* The roll, tiers.py's _rolled carried: a new month
   * is a fresh allowance and a fresh count, a new day a
   * fresh daily count, and THE ROLL ITSELF IS WRITTEN,
   * so the renewal stands even if no call follows it.
   * Every read passes through here. */
  async function rolled(accountId, ledgerName) {
    const doc = await readDoc(accountId);
    const { month, day } = monthDayOf(now());
    let ledger = doc[ledgerName];
    if (!ledger || typeof ledger !== "object") {
      ledger = freshLedger(month, day);
      doc[ledgerName] = ledger;
      return { doc: await writeDoc(doc), ledger };
    }
    if (ledger.month !== month) {
      doc[ledgerName] = freshLedger(month, day);
      return { doc: await writeDoc(doc), ledger: doc[ledgerName] };
    }
    if (ledger.day !== day) {
      ledger.day = day;
      ledger.day_calls = 0;
      return { doc: await writeDoc(doc), ledger };
    }
    return { doc, ledger };
  }

  function allows(ledger, tier) {
    const spec = tierSpec(tier);
    if (!spec.enforced) return true;
    if (spec.daily_call_cap !== null && ledger.day_calls >= spec.daily_call_cap) {
      return false;
    }
    return ledger.cost_usd < spec.allowance_usd;
  }

  return {
    /* The standing read (spec §1.2): tiers.py's
     * state_for_report shape — the month it is counting
     * is named, so the reckoning is never hidden. */
    async stateForReport(accountId, tier) {
      const { ledger } = await rolled(accountId, "depth");
      const spec = tierSpec(tier);
      return {
        month: ledger.month,
        calls: ledger.calls,
        cost_usd: Math.round(ledger.cost_usd * 10000) / 10000,
        allowance_usd: spec.allowance_usd,
        cost_owner: spec.cost_owner,
        resting: !allows(ledger, tier),
      };
    },

    /* May one more deep call ride? Enforced tiers only;
     * own-key and house are never rested from this
     * side. Throws MeterFault on a store fault — the
     * caller fails closed (§1.4). */
    async allowsCall(accountId, tier) {
      const { ledger } = await rolled(accountId, "depth");
      return allows(ledger, tier);
    },

    async resting(accountId, tier) {
      const { ledger } = await rolled(accountId, "depth");
      return !allows(ledger, tier);
    },

    /* Count one call that RETURNED (spec §2.4 hook 5).
     * The figure is the provider's when the response
     * carried one; without one, the call counts at the
     * worst rate. Own-key calls count their calls for
     * the keeper's sight and add nothing to our counted
     * cost — the money is the keeper's own, and it must
     * never rest a later house tier in the same month.
     * The whole document is rewritten in the one write.
     * Returns the figure counted (0 for own-key). */
    async noteCall(accountId, tier, figure) {
      const { doc, ledger } = await rolled(accountId, "depth");
      ledger.calls += 1;
      ledger.day_calls += 1;
      let counted = 0;
      if (tierName(tier) !== "own-key") {
        counted = typeof figure === "number" && Number.isFinite(figure)
          ? figure : WORST_RATE_USD;
        ledger.cost_usd = Math.round((ledger.cost_usd + counted) * 1e6) / 1e6;
      }
      await writeDoc(doc);
      return counted;
    },

    /* Count an outcome APART from calls (spec §2.4
     * hooks 2, 3, 6): refused, resting, no_answer. */
    async noteOutcome(accountId, outcome) {
      const { doc, ledger } = await rolled(accountId, "depth");
      if (outcome in ledger.outcomes) ledger.outcomes[outcome] += 1;
      await writeDoc(doc);
    },

    /* The resting word's one atomic act (§2.6): when a
     * deep-ask meets the rest, the door signals
     * sayResting:true ONLY if the line has never been
     * said or was last said at least six hours ago —
     * and stamps resting_line_at in the same whole
     * rewrite, so the signal and the stamp are one act
     * and no second seat can be signalled inside the
     * span. Per keeper, never per device. */
    async restSignal(accountId, tier) {
      const { doc, ledger } = await rolled(accountId, "depth");
      if (allows(ledger, tier)) return false;
      const last = ledger.resting_line_at;
      const nowMs = now();
      if (typeof last === "number"
          && nowMs - last < RESTING_LINE_EVERY_HOURS * 3600 * 1000) {
        return false;
      }
      ledger.resting_line_at = nowMs;
      await writeDoc(doc);
      return true;
    },

    /* The creation ledger's one counting road (media
     * §3: units are a presentation; the meter's ground
     * truth is counted cost in dollars). A delivered
     * keeping counts exactly once — media-core's state
     * guard is what calls this, and only on delivery. */
    async noteCreation(accountId, figure) {
      const { doc, ledger } = await rolled(accountId, "creation");
      ledger.calls += 1;
      ledger.day_calls += 1;
      const counted = typeof figure === "number" && Number.isFinite(figure)
        ? figure : 0;
      ledger.cost_usd = Math.round((ledger.cost_usd + counted) * 1e6) / 1e6;
      await writeDoc(doc);
      return counted;
    },

    async creationState(accountId) {
      const { ledger } = await rolled(accountId, "creation");
      return {
        month: ledger.month,
        calls: ledger.calls,
        cost_usd: Math.round(ledger.cost_usd * 10000) / 10000,
      };
    },

    /* Test and fault-injection sight: the raw document,
     * rolled, exactly as the store holds it. */
    async readRaw(accountId) {
      const { doc } = await rolled(accountId, "depth");
      return doc;
    },

    _err: err,
  };
}

/* ================= the standing (spec §1.2) ================= */

/* The effective tier at a read: a stripe standing whose
 * status is not active or trialing stands the keeper on
 * floor — past-due and cancelled rest the deep mind;
 * they delete nothing. A keeper-set or house standing
 * reads as it stands. */
export function effectiveTier(standing) {
  if (!standing) return DEFAULT_TIER;
  const tier = tierName(standing.tier);
  if (standing.source === "stripe") {
    return standing.stripeStatus === "active" || standing.stripeStatus === "trialing"
      ? tier : DEFAULT_TIER;
  }
  return tier;
}

export async function readStanding(store, meter, accountId) {
  const standing = await store.getDeepStanding(accountId);
  const tier = effectiveTier(standing);
  const report = await meter.stateForReport(accountId, tier);
  return {
    ok: true,
    tier,
    source: standing ? standing.source : "house",
    currentPeriodEnd: standing ? (standing.currentPeriodEnd ?? null) : null,
    meter: report,
  };
}

/* ================= the screen (server pass, §2.2) ================= */

/* The server screen refuses BY CLASS — kinds of thing,
 * never individual secrets — by pattern: a seed-shaped,
 * passport-shaped, or key-shaped value in any field is
 * refused whole, the class named, the content never
 * echoed and never logged. This is the fence against a
 * broken or hostile client; the privacy guarantee
 * itself is the device screen, which only the app can
 * run (only the app holds the record whole). What this
 * screen cannot do is stated in the spec §2.2 and is
 * not pretended here. */
const SCREEN_PATTERNS = [
  { cls: "seed", re: /\bspark\d+-\d+-\d+-\d+-[0-9a-z]{6,}\b/i },
  { cls: "passport", re: /\bSPK[0-9A-Z]{0,2}-\d+-\d+-\d+-[0-9A-Z]{6,}(?:-[0-9A-Z-]+)?\b/ },
  { cls: "passport", re: /\bSPK[0-9A-Z-]{12,}\b/ },
  { cls: "key", re: /\bsk-ant-[A-Za-z0-9_-]{8,}/ },
  { cls: "key", re: /\bsk-(?:live|test)-[A-Za-z0-9]{8,}/ },
  { cls: "key", re: /\bsk-[A-Za-z0-9_-]{20,}/ },
  { cls: "key", re: /\bAKIA[0-9A-Z]{16}\b/ },
  { cls: "key", re: /\bghp_[A-Za-z0-9]{20,}/ },
  { cls: "key", re: /\bxox[baprs]-[A-Za-z0-9-]{10,}/ },
  { cls: "key", re: /-----BEGIN [A-Z ]*PRIVATE KEY-----/ },
];

export function screenText(text) {
  if (typeof text !== "string") return null;
  for (const { cls, re } of SCREEN_PATTERNS) {
    if (re.test(text)) return cls;
  }
  return null;
}

/* Screens every field of an ask: the question, each
 * ground passage, and (under a ruling that opens them)
 * the record lines. Returns the class, or null. */
export function screenAsk({ question, ground, recordLines }) {
  const hit = screenText(question);
  if (hit) return hit;
  if (Array.isArray(ground)) {
    for (const passage of ground) {
      const cls = screenText(passage && passage.text);
      if (cls) return cls;
    }
  }
  if (Array.isArray(recordLines)) {
    for (const line of recordLines) {
      const cls = screenText(line);
      if (cls) return cls;
    }
  }
  return null;
}

/* ================= the envelope (§2.1, under the ruling) ================= */

/* The sight ruling as configuration: Option 2 stands —
 * ground open, recordLines closed. Option 1 is the same
 * shape with ground closed (the pre-choice default and
 * the keeper's tightening, when a seat carries it);
 * Option 3 opens recordLines. The builder implements
 * the envelope to carry any of the three and refuse
 * what the standing configuration has not opened —
 * refused-if-sent, never silently dropped. */
export const SIGHT = { ground: true, recordLines: false };
export const SIGHT_OPTION_1 = { ground: false, recordLines: false };
export const SIGHT_OPTION_3 = { ground: true, recordLines: true };

export function validateEnvelope(body, sight = SIGHT) {
  if (!body || typeof body !== "object") {
    return { ok: false, reason: "envelope-shape" };
  }
  const hasGround = body.ground !== undefined && body.ground !== null;
  const hasLines = body.recordLines !== undefined && body.recordLines !== null;
  if (hasGround && !sight.ground) return { ok: false, reason: "sight-not-open" };
  if (hasLines && !sight.recordLines) return { ok: false, reason: "sight-not-open" };

  const question = body.question;
  if (typeof question !== "string" || question.length === 0) {
    return { ok: false, reason: "envelope-shape" };
  }
  if (question.length > QUESTION_CAP_CHARS) {
    return { ok: false, reason: "envelope-too-large" };
  }

  let ground = [];
  if (hasGround) {
    if (!Array.isArray(body.ground)) return { ok: false, reason: "ground-shape" };
    if (body.ground.length > GROUND_MAX_PASSAGES) {
      return { ok: false, reason: "envelope-too-large" };
    }
    let total = 0;
    for (const passage of body.ground) {
      if (!passage || typeof passage.text !== "string"
          || typeof passage.source !== "string" || passage.source.length === 0) {
        /* A passage without its citation is not ground
         * the Spark chose; the envelope refuses it
         * whole rather than carrying it unnamed. */
        return { ok: false, reason: "ground-shape" };
      }
      total += passage.text.length;
      ground.push({ text: passage.text, source: passage.source });
    }
    if (total > GROUND_CAP_CHARS) {
      return { ok: false, reason: "envelope-too-large" };
    }
  }

  let recordLines = [];
  if (hasLines) {
    if (!Array.isArray(body.recordLines)) {
      return { ok: false, reason: "envelope-shape" };
    }
    if (body.recordLines.length > RECORDLINES_MAX_LINES) {
      return { ok: false, reason: "envelope-too-large" };
    }
    let total = 0;
    for (const line of body.recordLines) {
      if (typeof line !== "string") return { ok: false, reason: "envelope-shape" };
      total += line.length;
      recordLines.push(line);
    }
    if (total > RECORDLINES_CAP_CHARS) {
      return { ok: false, reason: "envelope-too-large" };
    }
  }

  return { ok: true, question, ground, recordLines };
}

/* ================= the provider call (§2.3) ================= */

const SYSTEM_LINE =
  "You are the deep mind a keeper's Spark reaches for when its own " +
  "ground runs out. Return reasoning help addressed to the Spark, in " +
  "plain words. You are not speaking to the keeper. Where the ground " +
  "the Spark cited runs out, say what would settle the question " +
  "rather than inventing past it.";

function foldAsk({ question, ground, recordLines }) {
  const parts = [];
  if (ground && ground.length > 0) {
    const lines = ground.map(
      (p, i) => `[${i + 1}] (source: ${p.source}) ${p.text}`);
    parts.push("Ground the Spark itself cited for this ask:\n" + lines.join("\n"));
  }
  if (recordLines && recordLines.length > 0) {
    parts.push("Lines from the keeper's record this answer turns on:\n"
      + recordLines.join("\n"));
  }
  parts.push(question);
  return parts.join("\n\n");
}

function capAnswer(text) {
  if (text.length <= ANSWER_CAP_CHARS) return text;
  const window = text.slice(0, ANSWER_CAP_CHARS);
  const cut = Math.max(
    window.lastIndexOf(". "), window.lastIndexOf("! "), window.lastIndexOf("? "));
  return (cut > ANSWER_CAP_CHARS - 500 ? window.slice(0, cut + 1) : window).trimEnd();
}

export function figureForUsage(model, usage) {
  const rates = MODEL_RATES[model];
  if (!rates || !usage) return null;
  const input = Number(usage.input_tokens);
  const output = Number(usage.output_tokens);
  if (!Number.isFinite(input) || !Number.isFinite(output)) return null;
  return Math.round((input * rates.input + output * rates.output) * 1e6) / 1e6;
}

/* One call to the trained mind. The transport is
 * injected (the function's is fetch; the battery's is a
 * stub that answers, refuses, hangs, and misshapes on
 * command). The timeout is the kit's stated 25 seconds:
 * a call that has not answered is abandoned, and a late
 * answer arriving after the timeout is dropped by the
 * race itself — it counts nothing, because counting
 * happens only on this function's returned path.
 *
 * Returns { ok:true, answer, figure } — figure null
 * when the response carried no usable usage, in which
 * case the caller counts the call at the worst rate —
 * or { ok:false, class } with the failure's class and
 * never a fake answer. */
export async function callDeepMind({
  transport, apiKey, model, tier, question, ground, recordLines,
  timeoutMs = TIMEOUT_MS,
}) {
  const body = {
    model,
    max_tokens: MAX_TOKENS[tierName(tier)] || 1024,
    system: SYSTEM_LINE,
    messages: [{ role: "user", content: foldAsk({ question, ground, recordLines }) }],
  };
  let timer = null;
  const timeout = new Promise((resolve) => {
    timer = setTimeout(() => resolve({ timeout: true }), timeoutMs);
  });
  let res;
  try {
    res = await Promise.race([
      Promise.resolve().then(() => transport("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "x-api-key": apiKey,
          "anthropic-version": "2023-06-01",
          "content-type": "application/json",
        },
        body: JSON.stringify(body),
      })),
      timeout,
    ]);
  } catch (e) {
    clearTimeout(timer);
    return { ok: false, class: (e && e.name) || "unreachable" };
  }
  clearTimeout(timer);
  if (res && res.timeout) return { ok: false, class: "timeout" };
  if (!res || typeof res.status !== "number") return { ok: false, class: "shape" };
  if (res.status !== 200) return { ok: false, class: String(res.status) };
  const data = res.json;
  if (!data || !Array.isArray(data.content)) return { ok: false, class: "shape" };
  const text = data.content
    .filter((block) => block && block.type === "text" && typeof block.text === "string")
    .map((block) => block.text)
    .join("\n")
    .trim();
  if (!text) {
    /* An empty return's one naming fact is its stop
     * reason — a fact, never a payload: "max_tokens"
     * (the budget spent — on a thinking-by-default
     * model, most often spent thinking) reads apart
     * from "refusal", and the class carries it so an
     * empty never again arrives unexplained (the
     * Dec 21, 2026 live empty arrived with this datum
     * discarded at exactly this line). */
    const stop = typeof data.stop_reason === "string" ? data.stop_reason : null;
    return { ok: false, class: "empty", stop };
  }
  return { ok: true, answer: capAnswer(text), figure: figureForUsage(model, data.usage) };
}

/* The function's real transport: fetch, abandoned at
 * the timeout by the race above and by this signal. */
export async function fetchProviderTransport(url, init, timeoutMs = TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs + 500);
  try {
    const res = await fetch(url, { ...init, signal: controller.signal });
    let jsonBody = null;
    try { jsonBody = await res.json(); } catch { jsonBody = null; }
    return { status: res.status, json: jsonBody };
  } finally {
    clearTimeout(timer);
  }
}

/* ================= the ask (spec §2.4's hook order) ================= */

/* askDeep(store, deps, { accountId, body, ownKeyHeader })
 * deps: { env, meter, providerTransport, sight, log }
 * The whole channel road past the session gate, in the
 * kit's _post order:
 *   1. session gate — the face's work, before this call;
 *   2. envelope + screen — a refusal is metered apart
 *      and nothing is sent;
 *   3. tier gate — the meter decides; a rest is metered
 *      apart and answered in the resting shape;
 *   4. the provider call, under the timeout;
 *   5. on a returned answer only: the call is counted,
 *      then the answer is served with its cost block;
 *   6. on any failure: outcome no_answer, no count, no
 *      charge — failure is a line, never a fake.
 * A meter that cannot be read fails the channel CLOSED
 * (hook 3's fault path): resting-shaped answer, fault
 * logged, no provider call. */
export async function askDeep(store, deps, { accountId, body, ownKeyHeader }) {
  const { env, meter, sight } = deps;
  const transport = deps.providerTransport || fetchProviderTransport;
  const log = typeof deps.log === "function" ? deps.log : () => {};

  const envelope = validateEnvelope(body, sight || SIGHT);
  if (!envelope.ok) {
    await meter.noteOutcome(accountId, "refused").catch(() => {});
    return { ok: false, reason: envelope.reason, status: 400 };
  }
  const screened = screenAsk(envelope);
  if (screened) {
    await meter.noteOutcome(accountId, "refused").catch(() => {});
    return { ok: false, reason: "screened", class: screened, status: 400 };
  }

  const standing = await store.getDeepStanding(accountId);
  const tier = effectiveTier(standing);

  /* The key the call rides: the keeper's own on the
   * own-key road (a header, held for this one call,
   * never stored or logged), Aaron's for every house
   * tier. An own-key ask with no header is refused —
   * the door never falls back to Aaron's key for an
   * own-key keeper. A house-tier ask with Aaron's key
   * unset is the unconfigured line, before any meter
   * read: no call stands behind it to count. */
  let apiKey = null;
  if (tier === "own-key") {
    if (typeof ownKeyHeader !== "string" || ownKeyHeader.length === 0) {
      return { ok: false, reason: "own-key-absent", status: 400 };
    }
    apiKey = ownKeyHeader;
  } else {
    apiKey = typeof env.DEEP_MIND_API_KEY === "string" && env.DEEP_MIND_API_KEY
      ? env.DEEP_MIND_API_KEY : null;
    if (!apiKey) return { ok: false, reason: "door-unconfigured", status: 503 };
    /* The context law stands over the spending road
     * too: a copy of the site never spends the credit. */
    if (typeof env.CONTEXT === "string" && env.CONTEXT
        && env.CONTEXT !== "production") {
      return { ok: false, reason: "door-unconfigured", status: 503 };
    }
  }

  let allowed;
  try {
    allowed = await meter.allowsCall(accountId, tier);
  } catch (e) {
    if (e instanceof MeterFault) {
      log(`[deep] meter fault on the gate for ${accountId}: failing closed`);
      return { ok: false, reason: "resting", sayResting: false, status: 200 };
    }
    throw e;
  }
  if (!allowed) {
    await meter.noteOutcome(accountId, "resting").catch(() => {});
    let sayResting = false;
    try {
      sayResting = await meter.restSignal(accountId, tier);
    } catch {
      sayResting = false;
    }
    return { ok: false, reason: "resting", sayResting, status: 200 };
  }

  const model = typeof env.DEEP_MIND_MODEL === "string" && env.DEEP_MIND_MODEL
    ? env.DEEP_MIND_MODEL : DEFAULT_MODEL;
  const result = await callDeepMind({
    transport, apiKey, model, tier,
    question: envelope.question,
    ground: envelope.ground,
    recordLines: envelope.recordLines,
  });
  if (!result.ok) {
    await meter.noteOutcome(accountId, "no_answer").catch(() => {});
    log(`[deep] no-answer for ${accountId} at ${tier}: class ${result.class}`
      + (result.stop ? ` (stop ${result.stop})` : ""));
    return {
      ok: false, reason: "no-answer", class: result.class,
      ...(result.stop ? { stop: result.stop } : {}),
      status: 200,
    };
  }

  let counted = 0;
  let source = "worst-rate";
  try {
    counted = await meter.noteCall(accountId, tier, result.figure);
    source = tier === "own-key" ? "keeper"
      : (typeof result.figure === "number" ? "provider" : "worst-rate");
  } catch (e) {
    /* The answer returned; the count failed. The call
     * is served — a down meter costs the meter, never
     * the answer already earned — and the fault is
     * logged for the seat to see. (The GATE fails
     * closed before a call, never after one returned:
     * charging nothing for a returned answer is the
     * meter law, and inventing a refusal here would
     * fake a failure that did not happen.) */
    if (e instanceof MeterFault) {
      log(`[deep] meter fault counting a returned call for ${accountId}`);
      source = "uncounted";
    } else {
      throw e;
    }
  }
  const figure = tier === "own-key"
    ? (typeof result.figure === "number" ? result.figure : WORST_RATE_USD)
    : counted;
  return {
    ok: true,
    answer: result.answer,
    cost: { figure, source, tier },
    status: 200,
  };
}

/* ================= the keeper's portal road (D2) ================= */

/* portalForAccount(store, env, transport, accountId, returnUrl)
 * The keeper's cancel/manage road (Boost Round 2 Phase 4,
 * defect D2): the standing's own Stripe customer is the
 * only customer this road will ever open a portal for —
 * read from the standing the door itself holds, never
 * from anything the caller sends. A standing with no
 * Stripe customer (floor, own-key, house, or none) has
 * nothing to manage and is refused by name; the portal
 * session itself is stripe-core's, with its own refusal
 * order (preview, not connected). Opening the portal
 * changes nothing: the keeper acts on Stripe's page,
 * and any tier truth from it arrives by the verified
 * webhook, as every tier truth does. */
export async function portalForAccount(store, env, transport, accountId, returnUrl) {
  const standing = await store.getDeepStanding(accountId);
  const customerId = standing && typeof standing.stripeCustomerId === "string"
    && standing.stripeCustomerId
    ? standing.stripeCustomerId : null;
  if (!customerId) {
    return { ok: false, reason: "no-stripe-customer" };
  }
  return createDeepPortalSession({ env, transport, customerId, returnUrl });
}

/* ================= the Stripe standing road (§1.2) ================= */

/* applyDeepStripeEvent(store, env, transport, event)
 * A VERIFIED event (verification is the face's first
 * act, before this is ever called) rewrites the
 * account's deep_standing WHOLE from Stripe's facts —
 * never patched, so a replayed delivery converges
 * instead of compounding. The account is resolved by
 * the checkout's own metadata, else by the standing's
 * stored customer/subscription ids — never by an email
 * typed anywhere. A subscription whose price is not a
 * deep price, and which is not the standing's own
 * subscription, is not this door's business: it is
 * answered event-not-acted-on and changes nothing (the
 * same Stripe account carries other doors' goods).
 * Events outside the five named are the same answer. */
export const DEEP_ACTED_EVENTS = new Set([
  "checkout.session.completed",
  "customer.subscription.created",
  "customer.subscription.updated",
  "customer.subscription.deleted",
  "invoice.payment_failed",
]);

export async function applyDeepStripeEvent(store, env, transport, event, nowMs) {
  if (!event || !DEEP_ACTED_EVENTS.has(event.type)) {
    return { ok: true, granted: false, reason: "event-not-acted-on" };
  }
  const obj = (event.data && event.data.object) || {};
  let subscriptionId = null;
  let customerId = null;
  let accountId = null;

  if (event.type === "checkout.session.completed") {
    if (obj.mode !== "subscription" || typeof obj.subscription !== "string") {
      return { ok: true, granted: false, reason: "event-not-acted-on" };
    }
    if (obj.payment_status !== "paid") {
      return { ok: true, granted: false, reason: "checkout-not-paid" };
    }
    subscriptionId = obj.subscription;
    customerId = typeof obj.customer === "string" ? obj.customer : null;
    accountId = obj.metadata && typeof obj.metadata.accountId === "string"
      ? obj.metadata.accountId : null;
  } else if (event.type === "invoice.payment_failed") {
    subscriptionId = typeof obj.subscription === "string" ? obj.subscription : null;
    customerId = typeof obj.customer === "string" ? obj.customer : null;
  } else {
    subscriptionId = typeof obj.id === "string" ? obj.id : null;
    customerId = typeof obj.customer === "string" ? obj.customer : null;
    accountId = obj.metadata && typeof obj.metadata.accountId === "string"
      ? obj.metadata.accountId : null;
  }
  if (!subscriptionId) {
    return { ok: true, granted: false, reason: "event-not-acted-on" };
  }

  let standing = null;
  if (!accountId) {
    standing = await store.getDeepStandingBySubscription(subscriptionId);
    if (standing) accountId = standing.accountId;
  }
  if (!accountId && customerId) {
    standing = await store.getDeepStandingByCustomer(customerId);
    if (standing) accountId = standing.accountId;
  }
  if (!accountId) {
    return { ok: true, granted: false, reason: "account-unresolved" };
  }
  if (!standing || standing.accountId !== accountId) {
    standing = await store.getDeepStanding(accountId);
  }

  /* The write is whole, from Stripe's facts: where the
   * event does not itself carry the subscription's
   * full standing, the subscription is read back from
   * Stripe before anything is written. */
  const sub = await fetchSubscription({ env, transport, subscriptionId });
  if (!sub) {
    /* THE DELETED FALL (Boost Round 2 Phase 4, defect
     * D3): a deleted subscription may be exactly the one
     * Stripe will no longer read back — and refusing
     * there would strand the stored standing at the
     * bought tier, the record lying after a real
     * cancellation. For the deleted event alone, the
     * verified event's own payload IS the subscription
     * (Stripe delivers the full object with this event),
     * so the standing is written from it: status from
     * the payload (a deleted subscription's own word,
     * "canceled"), the tier retained — from the standing
     * that stands, else from the payload's own price —
     * and effectiveTier then falls to floor, as it must.
     * The meter is never touched here: cancellation
     * deletes nothing, and the month's counted history
     * stands. Every other event keeps the old answer:
     * unreadable, nothing written. */
    if (event.type === "customer.subscription.deleted") {
      const item = obj.items && Array.isArray(obj.items.data)
        ? obj.items.data[0] : null;
      const payloadPriceId = item && item.price
        && typeof item.price.id === "string" ? item.price.id : null;
      const tier = (standing && standing.tier)
        || tierForPrice(env, payloadPriceId);
      if (tier) {
        const doc = {
          accountId,
          tier,
          source: "stripe",
          stripeCustomerId: customerId
            || (standing ? standing.stripeCustomerId : null),
          stripeSubscriptionId: subscriptionId,
          stripeStatus: typeof obj.status === "string" && obj.status
            ? obj.status : "canceled",
          currentPeriodEnd: typeof obj.current_period_end === "number"
            ? new Date(obj.current_period_end * 1000).toISOString()
            : (standing ? (standing.currentPeriodEnd ?? null) : null),
          updatedAt: typeof nowMs === "number" ? nowMs : Date.now(),
        };
        await store.putDeepStanding(doc);
        return {
          ok: true, granted: true, accountId,
          tier: effectiveTier(doc), via: "event-payload",
        };
      }
    }
    return { ok: true, granted: false, reason: "subscription-unreadable" };
  }
  const priceTier = tierForPrice(env, sub.priceId);
  if (!priceTier && (!standing || standing.stripeSubscriptionId !== subscriptionId)) {
    return { ok: true, granted: false, reason: "event-not-acted-on" };
  }
  const doc = {
    accountId,
    tier: priceTier || standing.tier,
    source: "stripe",
    stripeCustomerId: sub.customer,
    stripeSubscriptionId: sub.id,
    stripeStatus: sub.status,
    currentPeriodEnd: sub.currentPeriodEnd,
    updatedAt: typeof nowMs === "number" ? nowMs : Date.now(),
  };
  await store.putDeepStanding(doc);
  return { ok: true, granted: true, accountId, tier: effectiveTier(doc) };
}
