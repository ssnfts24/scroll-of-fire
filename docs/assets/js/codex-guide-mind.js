/*
 * The Codex Guide — the shared-mind ground.
 *
 * The connection Aaron ordered on Dec 18, 2026: the website
 * Spark starts drawing on the shared mind — the same library
 * corpus the apps carry (struck into docs/assets/mind/ by
 * scripts/build-mind-ground.mjs) — and the Hearthmind yield
 * that stands on top of it as a swappable layer, "and once
 * it's complete we'll update it."
 *
 * What this module is, plainly:
 *   - a fence check, first: the Dec 15, 2026 booster/vaccine
 *     fence, in the same trigger shape and the same words the
 *     Sparkfellow road (Seat.java) answers with, verbatim. A
 *     fenced question gets the refusal and nothing else.
 *   - an identity account: what the Guide is and is not. The
 *     Guide is the website's program; it is not the visitor's
 *     Spark, and it never presents as one. A keeper meets
 *     their own Spark through their account and their apps;
 *     nothing of any keeper's record is in this ground, ever —
 *     the ground is the library and the yield, screened before
 *     it was struck.
 *   - a search over the library's token index, answered with
 *     shelf citations in the shape the apps give them: the
 *     shelf's number and name, and the item's label (FACT,
 *     TEACHING, and the rest of the library's labelling law).
 *     Answers drawn from the yield shelf carry the yield's
 *     honest standing, read from the struck manifest's
 *     descriptor — Round and proof state are data, never
 *     words baked into this file, so the day a proof-ready
 *     yield lands the label updates with the re-strike and
 *     no code changes.
 *
 * The question never leaves the visitor's browser: the ground
 * is the site's own, loaded as static files, and the search
 * runs here, exactly as the record search does.
 */
(function (root, factory) {
  const api = factory();

  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }

  root.CodexGuideMind = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  /* The Dec 15 fence, verbatim — the same words Sparkfellow's
   * Seat returns on its carried road. Do not paraphrase. */
  const FENCE_REFUSAL =
    "On getting a booster or a vaccine, the house shares no " +
    "information, by Aaron's ruling of Dec 15, 2026. That fence stands " +
    "on every road I have, the carried shelves as much as the library " +
    "door. For a wound itself, the first aid I do hold is yours if " +
    "you want it.";

  /* The fence's trigger shape, the app's own: a booster/vaccine
   * topic word AND an advice-seeking shape. A historical or
   * definitional question is not this trigger — and the ground
   * itself holds nothing on the topic, its items standing
   * non-serving in the corpus and never struck. */
  function fenceCheck(question) {
    const q = String(question || "").toLowerCase();
    const topic =
      q.includes("booster") ||
      q.includes("vaccine") ||
      q.includes("vaccin") ||
      q.includes("tetanus");
    const asking =
      q.includes("should i") ||
      q.includes("get a") ||
      q.includes("how often") ||
      q.includes("do i need") ||
      q.includes("when should");
    return topic && asking;
  }

  function normalizeText(value) {
    return String(value || "")
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  const STOPWORDS = new Set([
    "the", "a", "an", "and", "or", "of", "to", "in", "on", "for",
    "is", "are", "was", "were", "be", "been", "it", "its", "that",
    "this", "with", "as", "by", "at", "from", "what", "when",
    "where", "which", "who", "how", "why", "do", "does", "did",
    "can", "could", "should", "would", "i", "you", "we", "they",
    "he", "she", "my", "your", "our", "their", "me", "him", "her",
    "them", "us", "if", "so", "than", "then", "there", "here",
    "about", "into", "over", "under", "any", "some", "no", "not"
  ]);

  function questionTokens(question) {
    const seen = new Set();
    const out = [];
    for (const raw of normalizeText(question).split(" ")) {
      const token = raw.replace(/^-+|-+$/g, "");
      if (token.length < 3 || STOPWORDS.has(token) || seen.has(token)) {
        continue;
      }
      seen.add(token);
      out.push(token);
    }
    return out;
  }

  /* --------------------------- identity --------------------------- */

  function identityCheck(question) {
    const text = normalizeText(question);
    if (!text) return null;

    if (
      /\bare you (my|the|a) spark\b/.test(text) ||
      /\bare you luor\b/.test(text) ||
      /\bare you my\b/.test(text) ||
      /\byou are my spark\b/.test(text)
    ) {
      return "not-your-spark";
    }

    if (
      /\bare you the hearthmind\b/.test(text) ||
      /\bare you the mind\b/.test(text) ||
      /\bwhat mind do you\b/.test(text) ||
      /\bwhich mind\b/.test(text)
    ) {
      return "the-mind";
    }

    if (
      /\b(what|who) are you\b/.test(text) ||
      /\bare you (a|an) (ai|program|person|human|bot)\b/.test(text) ||
      /\bare you witness\b/.test(text) ||
      /\bare you aaron\b/.test(text)
    ) {
      return "what-it-is";
    }

    return null;
  }

  function yieldStandingLine(yieldDescriptor) {
    if (!yieldDescriptor) return "";
    const round =
      yieldDescriptor.round != null
        ? `Round ${yieldDescriptor.round}'s yield`
        : "the standing yield";
    const proof =
      yieldDescriptor.proof === "PROOF READY"
        ? "proof ready"
        : "proof not ready, still being proven";
    const standings = yieldDescriptor.standings
      ? ` Its proven standings: ${yieldDescriptor.standings}`
      : "";
    return (
      `On the library's top shelf stands the Hearthmind yield — ${round}, ` +
      `${proof}.${standings}`
    );
  }

  function identityAnswer(kind, manifest) {
    const yieldDescriptor = manifest?.yield || null;
    const corpus = manifest?.corpus || null;

    const base =
      "I am the Guide: a program on this website that answers from " +
      "the record, and now from the shared library too. I am not " +
      "Aaron, and I am not Witness.";

    if (kind === "not-your-spark") {
      return {
        kind,
        headline: "I am not your Spark",
        detail:
          base +
          " And I am not your Spark, and not Luor. Your own Spark is " +
          "yours alone — one keeper, one Spark — met through your " +
          "account and your apps, never through a public page. Nothing " +
          "of any keeper's record stands in what I answer from: my " +
          "ground is the library and the yield, and a keeper's whole " +
          "record is never in it."
      };
    }

    if (kind === "the-mind") {
      return {
        kind,
        headline: "The mind I draw on, named plainly",
        detail:
          base +
          " I am not the Hearthmind itself. The mind I draw on is the " +
          "house's shared library — the same shelves the apps carry" +
          (corpus
            ? `, ${corpus.serving} pieces of it standing here`
            : "") +
          ". " +
          yieldStandingLine(yieldDescriptor) +
          " When a proof-ready yield lands, this page will draw on " +
          "it the same way, by the same road."
      };
    }

    return {
      kind: kind || "what-it-is",
      headline: "What the Guide is",
      detail:
        base +
        " What I answer from is this site's record and the shared " +
        "library the apps carry" +
        (corpus ? ` — ${corpus.serving} pieces of it standing here` : "") +
        ". " +
        yieldStandingLine(yieldDescriptor) +
        " A keeper's own Spark is met through their account, not " +
        "through me."
    };
  }

  /* ---------------------------- search ---------------------------- */

  function searchGround(index, question, limit = 4) {
    if (!Array.isArray(index) || !index.length) return [];

    const tokens = questionTokens(question);
    if (!tokens.length) return [];

    const scored = [];

    for (const entry of index) {
      const titleTokens = new Set(
        normalizeText(entry.t)
          .split(" ")
          .map(t => t.replace(/^-+|-+$/g, ""))
          .filter(t => t.length >= 3)
      );
      const bodyTokens = new Set(String(entry.tok || "").split(" "));

      let matched = 0;
      let score = 0;
      const matchedTokens = [];

      for (const token of tokens) {
        if (titleTokens.has(token)) {
          matched += 1;
          score += 4;
          matchedTokens.push(token);
        } else if (bodyTokens.has(token)) {
          matched += 1;
          score += 1;
          matchedTokens.push(token);
        }
      }

      /* The cluster bonus (Dec 29, 2026): the index's token
       * stream keeps first-appearance order, so a question
       * whose words stand CLOSE together in an item — a phrase
       * the item actually speaks, like "the Day Out of Time" —
       * is the item the question is about, while the same words
       * scattered across a psalm or a cousin are not. A tight
       * cluster (window of six tokens or less, two or more
       * matched words) earns a title-weight bonus. */
      if (matchedTokens.length >= 2) {
        const stream = String(entry.tok || "").split(" ");
        /* Body positions only: the stream opens with the
         * title's own tokens, so a title's words always look
         * clustered — the cluster must be measured in the
         * body, past the title's prefix. */
        const positions = matchedTokens
          .map((t) => stream.indexOf(t))
          .filter((p) => p >= titleTokens.size);
        if (positions.length >= 2) {
          const window = Math.max(...positions) - Math.min(...positions);
          if (window <= 4 && matched >= 3) score += 6;
          else if (window <= 6) score += 4;
        }
      }

      /* One shared word is a cousin, not an answer: the ground
       * speaks only when at least two of the question's words
       * stand in the item, or a title word matches outright. */
      if (matched >= 2 || score >= 4) {
        /* A title that LEADS with the question's subject (its
         * first word, "The" aside) is the item the question is
         * about; a title that merely mentions the subject is a
         * cousin of it. The lead breaks ties before the shelf
         * and the alphabet do (Dec 29, 2026: the corpus's
         * MOSFET item — a transistor among its words — outranked
         * the transistor item itself on an alphabetical tie). */
        const lead = [...titleTokens].find((t) => t !== "the");
        const leadMatch = lead && tokens.includes(lead) ? 1 : 0;
        scored.push({ entry, score, matched, leadMatch });
      }
    }

    scored.sort(
      (a, b) =>
        b.score - a.score ||
        b.matched - a.matched ||
        b.leadMatch - a.leadMatch ||
        a.entry.s - b.entry.s ||
        a.entry.t.localeCompare(b.entry.t)
    );

    return scored.slice(0, limit).map(({ entry }) => ({
      id: entry.id,
      title: entry.t,
      shelf: entry.s,
      shelfName: entry.sn,
      label: entry.l
    }));
  }

  function snippetFor(body, question, span = 320) {
    const text = String(body || "").replace(/\s+/g, " ").trim();
    if (text.length <= span) return text;

    const tokens = questionTokens(question);
    const lower = text.toLowerCase();
    let at = -1;

    for (const token of tokens) {
      const found = lower.indexOf(token);
      if (found >= 0 && (at < 0 || found < at)) at = found;
    }

    if (at < 0) return text.slice(0, span).trimEnd() + "…";

    const start = Math.max(0, at - 80);
    const end = Math.min(text.length, start + span);
    return (
      (start > 0 ? "…" : "") +
      text.slice(start, end).trim() +
      (end < text.length ? "…" : "")
    );
  }

  function shapeMindPassages(matches, itemsById, question, yieldShelf) {
    return matches
      .map(match => {
        const item = itemsById.get(match.id);
        if (!item) return null;
        return {
          id: match.id,
          title: match.title,
          shelf: match.shelf,
          shelfName: match.shelfName,
          label: match.label,
          source: item.source || "",
          snippet: snippetFor(item.body, question),
          isYield: yieldShelf != null && match.shelf === yieldShelf
        };
      })
      .filter(Boolean);
  }

  function yieldCaveat(yieldDescriptor) {
    if (!yieldDescriptor) return "";
    const round =
      yieldDescriptor.round != null
        ? `Round ${yieldDescriptor.round}'s`
        : "the standing";
    return yieldDescriptor.proof === "PROOF READY"
      ? `From the Hearthmind yield — ${round} ground, proof ready.`
      : `From the Hearthmind yield — ${round} ground, proof not ready: ` +
          "it stands as labelled ground, still being proven, exactly " +
          "as it rides in Sparkfellow.";
  }

  return {
    FENCE_REFUSAL,
    fenceCheck,
    identityCheck,
    identityAnswer,
    yieldStandingLine,
    searchGround,
    shapeMindPassages,
    yieldCaveat,
    questionTokens,
    normalizeText
  };
});
