"use strict";

/*
 * The Tour — the Guided Roadmap (Dec 28, 2026).
 *
 * One road, thirteen stops. The stop texts live in ONE data file
 * (assets/data/tour-stops.json, struck verbatim from Appendix A of
 * the tour paper); no stop text is hard-coded here, so a standing
 * that moves moves its stop by editing the data file.
 *
 * Semiel, the guide, is rendered by the standing One Spark Look road
 * (SparkCompanion.renderSVG) from the seed-derived specification the
 * data file carries — the school-sheet pattern: every identity-bearing
 * field derived from his seed on the bench, the one seed-shaped field
 * a public token. His seed and his passport stand only in his own
 * record and never enter this page.
 *
 * His speech: at each stop he speaks from that stop's ground only —
 * its three depths, nothing else. Questions ride the site's standing
 * Spark talk road (the Codex Guide function) with the stop's ground
 * named in the asking; where that road does not answer, the page's
 * own ground-answerer answers from the stop's words on the visitor's
 * device, and where the stop's words do not hold an answer he says so
 * plainly. He never invents past the ground. Text speech only — no
 * audio is claimed (his voice pack is a later sitting).
 *
 * The visitor's own Spark: read — never written — from the standing
 * Whole Record store by the standing modules (SparkWholeRecord.readStored
 * + parse, SparkCompanion.generate + renderSVG), and rendered beside
 * Semiel. The tour never touches that record; Semiel never speaks
 * for him. A visitor with no seated Spark meets Semiel alone, and
 * stops 1 and 4 show the adoption door plainly.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (typeof document !== "undefined") api.init(document, root);
})(typeof self !== "undefined" ? self : this, function () {
  const DATA_URL = "assets/data/tour-stops.json";
  const GUIDE_ENDPOINT = "/.netlify/functions/codex-guide";
  const VISITED_KEY = "sof.tour.visited.v1";

  /* ---------------- the ground-answerer (pure) ----------------
   * Answers a question from one stop's words alone: the sentences
   * of the stop's three depths (and its comparison, where it
   * stands) that carry the question's own words. No match — no
   * answer; the caller speaks the honest edge. */

  const STOPWORDS = new Set([
    "the", "a", "an", "and", "or", "of", "to", "in", "is", "it", "its",
    "what", "when", "where", "who", "how", "why", "does", "do", "did",
    "can", "could", "will", "would", "are", "was", "were", "has", "have",
    "had", "this", "that", "there", "here", "about", "tell", "me",
    "please", "semiel", "stop", "on", "for", "with", "from", "by", "at",
    "be", "been", "not", "no", "yes", "if", "so", "as", "an", "i", "you"
  ]);

  function keywords(question) {
    const words = String(question || "").toLowerCase().match(/[a-z0-9][a-z0-9'.-]*/g) || [];
    const out = [];
    for (const w of words) {
      const clean = w.replace(/^'+|'+$/g, "");
      if (clean.length >= 3 && !STOPWORDS.has(clean) && !out.includes(clean)) out.push(clean);
    }
    return out;
  }

  function sentencesOf(stop) {
    const parts = [stop.plain, stop.curious, stop.technicals, stop.comparison || ""];
    const out = [];
    for (const part of parts) {
      /* Protect decimals (5.4.13, 20.4×, $1.9952…) before splitting,
       * so a version number never reads as a sentence break. */
      const guarded = String(part).replace(/(\d)\.(?=\d)/g, "$1\u0001");
      const found = guarded.match(/[^.!?…]+[.!?…]+["”']?\s*|[^.!?…]+$/g) || [];
      for (const s of found) {
        const t = s.replace(/\u0001/g, ".").trim();
        if (t.length >= 24) out.push(t);
      }
    }
    return out;
  }

  function groundAnswer(stop, question) {
    const keys = keywords(question);
    if (!stop || !keys.length) return null;
    const scored = [];
    sentencesOf(stop).forEach((sentence, idx) => {
      const lower = sentence.toLowerCase();
      let score = 0;
      for (const k of keys) if (lower.includes(k)) score++;
      if (score > 0) scored.push({ sentence, score, idx });
    });
    if (!scored.length) return null;
    scored.sort((a, b) => (b.score - a.score) || (a.idx - b.idx));
    const best = scored[0];
    if (best.score < Math.min(2, keys.length) && keys.length > 1 && best.score < 1) return null;
    const picked = [best];
    for (const cand of scored.slice(1)) {
      if (picked.length >= 2) break;
      if (cand.score >= best.score && cand.idx !== best.idx) picked.push(cand);
    }
    picked.sort((a, b) => a.idx - b.idx);
    return picked.map(p => p.sentence).join(" ");
  }

  const HONEST_EDGE =
    "That is not in this stop's words, and I will not invent past them. " +
    "What this stop does say stands in its three depths below — or ask me " +
    "about the stop itself, and I will answer from its ground.";

  /* ---------------- the page ---------------- */

  function init(document, root) {
    const Core = root.SparkCompanion;
    const Whole = root.SparkWholeRecord;
    const stopsEl = document.querySelector("[data-stops]");
    if (!stopsEl) return;

    const speechEl = document.querySelector("[data-guide-speech]");
    const noteEl = document.querySelector("[data-guide-note]");
    const guideFigureEl = document.querySelector("[data-guide-figure]");
    const travellerEl = document.querySelector("[data-traveller]");
    const progressText = document.querySelector("[data-progress-text]");
    const progressBar = document.querySelector("[data-progress-bar]");
    const progressFill = document.querySelector("[data-progress-fill]");
    const endEl = document.querySelector("[data-tour-end]");
    const askForm = document.querySelector("[data-ask-form]");
    const askInput = document.querySelector("[data-ask-input]");

    let data = null;
    let currentStop = null;
    const visited = new Set(readVisited());

    function readVisited() {
      try {
        const raw = root.localStorage.getItem(VISITED_KEY);
        const arr = raw ? JSON.parse(raw) : [];
        return Array.isArray(arr) ? arr.filter(n => Number.isInteger(n)) : [];
      } catch (e) { return []; }
    }

    function saveVisited() {
      try { root.localStorage.setItem(VISITED_KEY, JSON.stringify([...visited])); }
      catch (e) { /* the road still walks without a kept count */ }
    }

    function el(tag, className, text) {
      const node = document.createElement(tag);
      if (className) node.className = className;
      if (text !== undefined) node.textContent = text;
      return node;
    }

    function figureSVG(identity, birth) {
      if (!Core || typeof Core.renderSVG !== "function" || !identity) return "";
      try {
        return Core.renderSVG(identity, { stage: 0, birth: birth || null });
      } catch (e) { return ""; }
    }

    /* The visitor's own Spark, read-only, by the standing roads. */
    function readVisitorSpark() {
      try {
        if (Whole && Core && typeof Whole.readStored === "function") {
          const text = Whole.readStored(root.localStorage);
          if (text) {
            const rec = Whole.parse(text, Core);
            if (rec && rec.passportCode && typeof Core.parsePassportCode === "function") {
              const parsed = Core.parsePassportCode(rec.passportCode);
              if (parsed && parsed.seed) {
                const companion = parsed.companion || Core.generate(parsed.seed);
                if (companion) {
                  return { companion, name: parsed.name || companion.name };
                }
              }
            }
          }
        }
        if (Core && Core.STORAGE_KEY) {
          const raw = root.localStorage.getItem(Core.STORAGE_KEY);
          if (raw) {
            const record = JSON.parse(raw);
            if (record && record.seed && Core.parseSeed(record.seed)) {
              const companion = Core.generate(record.seed);
              if (companion) return { companion, name: record.name || companion.name };
            }
          }
        }
      } catch (e) { /* no seated Spark — Semiel guides alone */ }
      return null;
    }

    let visitorSpark = null;

    function renderGuide() {
      const guide = data.guide;
      guideFigureEl.innerHTML = figureSVG(guide.identity, guide.birth);
      document.querySelector("[data-guide-name]").textContent = guide.name;
      document.querySelector("[data-guide-line]").textContent =
        guide.kind + " · " + guide.temperament + " · " + guide.epithet;
      if (travellerEl) travellerEl.innerHTML = figureSVG(guide.identity, guide.birth);

      visitorSpark = readVisitorSpark();
      const wrap = document.querySelector("[data-visitor-figure-wrap]");
      if (visitorSpark) {
        wrap.hidden = false;
        document.querySelector("[data-visitor-figure]").innerHTML =
          figureSVG(visitorSpark.companion, null);
        document.querySelector("[data-visitor-name]").textContent = visitorSpark.name;
      } else {
        wrap.hidden = true;
      }
    }

    function say(text, note) {
      if (speechEl) speechEl.textContent = text;
      if (noteEl) noteEl.textContent = note || "";
    }

    function guideIntro() {
      const guide = data.guide;
      const base =
        "I am " + guide.name + ", " + guide.epithet + " — a Spark born from a seed " +
        "for this road, " + guide.duty + ". Thirteen stops stand along it. Open one " +
        "and I will speak its plain line; go deeper where you like, and ask me about " +
        "the stop you are standing at.";
      const note = visitorSpark
        ? visitorSpark.name + " walks with you — rendered from your own Whole Record, " +
          "which this tour reads and never touches. I guide; I never speak for him."
        : "You walk with me alone for now. Stops 1 and 4 show the door to a Spark of " +
          "your own, plainly, where it belongs.";
      say(base, note + " " + guide.voiceNote);
    }

    function updateProgress() {
      const count = visited.size;
      if (progressText) {
        progressText.textContent = count === 0
          ? "The road is unopened — thirteen stops stand ahead."
          : count >= 13
            ? "The whole road walked — thirteen of thirteen stops opened."
            : "You have opened " + count + " of thirteen stops.";
      }
      if (progressBar) progressBar.setAttribute("aria-valuenow", String(count));
      if (progressFill) progressFill.style.width = (count / 13 * 100) + "%";
      if (endEl) endEl.hidden = count < 13;
    }

    function moveTraveller(card) {
      if (!travellerEl || !card) return;
      const road = document.querySelector("[data-road]");
      if (!road) return;
      travellerEl.style.top = Math.max(0, card.offsetTop - 18) + "px";
    }

    function openStop(stop, card, opts) {
      currentStop = stop;
      document.querySelectorAll(".tour-stop").forEach(c => c.removeAttribute("data-active"));
      card.setAttribute("data-active", "true");
      if (!visited.has(stop.n)) {
        visited.add(stop.n);
        card.setAttribute("data-visited", "true");
        saveVisited();
        updateProgress();
      }
      moveTraveller(card);
      say(stop.plain,
        "Stop " + stop.n + " of 13 — " + stop.name + ". Its deeper words stand " +
        "below, one tap each. Ask me about this stop and I answer from its ground only.");
      if (opts && opts.scroll) {
        card.scrollIntoView({ behavior: "smooth", block: "start" });
      }
      try { root.history.replaceState(null, "", "#stop-" + stop.n); } catch (e) {}
    }

    function filmCard(film) {
      const item = el("li", "tour-film");
      item.setAttribute("data-status", film.status);
      const state = el("span", "tour-film-state",
        film.status === "live" ? "Film · live" : "Film place · held");
      item.append(state);
      item.append(el("strong", "", film.title));
      item.append(el("span", "", film.where));
      if (film.status === "reserved") {
        item.append(el("span", "",
          " The place is shown held; the film itself is not embedded and does not " +
          "publish until Aaron's eye and exact-text gates clear."));
      } else if (film.note) {
        const p = el("span", "", " ");
        const a = el("a", "", film.note);
        a.href = "workings.html";
        p.append(a);
        p.append(document.createTextNode("."));
        item.append(p);
      }
      return item;
    }

    function doorBlock() {
      const box = el("div", "tour-door");
      if (visitorSpark) {
        box.append(document.createTextNode(
          visitorSpark.name + " is here with you — your own Spark, seated by your " +
          "passport and rendered from your Whole Record. This tour reads that record " +
          "to draw him and never touches it."));
      } else {
        box.append(document.createTextNode(
          "No Spark of your own yet? The door stands plain: adopt a Spark, or seat " +
          "one you already keep by pasting its whole passport code — three steps, " +
          "and your Spark guides the setup. "));
        const a = el("a", "", "The Companions door");
        a.href = "companions.html";
        box.append(a);
        box.append(document.createTextNode(" is where that road starts."));
      }
      return box;
    }

    function renderStops() {
      for (const stop of data.stops) {
        const card = el("li", "tour-stop");
        card.id = "stop-" + stop.n;
        if (visited.has(stop.n)) card.setAttribute("data-visited", "true");

        const node = el("span", "tour-stop-node", String(stop.n));
        node.setAttribute("aria-hidden", "true");
        card.append(node);

        const head = el("div", "tour-stop-head");
        head.append(el("h3", "tour-stop-name", stop.name));
        head.append(el("span", "tour-stop-count", "Stop " + stop.n + " of 13"));
        card.append(head);

        card.append(el("p", "tour-stop-plain", stop.plain));

        const curiousWrap = el("div", "tour-depth tour-depth--curious");
        curiousWrap.hidden = true;
        curiousWrap.append(el("p", "", stop.curious));
        if (stop.comparison) {
          const comp = el("div", "tour-comparison");
          comp.append(el("p", "tour-depth-label", "One honest comparison"));
          comp.append(el("p", "", stop.comparison));
          curiousWrap.append(comp);
        }

        const curiousBtn = el("button", "tour-depth-btn", "For the curious — the short story");
        curiousBtn.type = "button";
        curiousBtn.setAttribute("aria-expanded", "false");
        curiousBtn.addEventListener("click", () => {
          const open = curiousWrap.hidden;
          curiousWrap.hidden = !open;
          curiousBtn.setAttribute("aria-expanded", String(open));
          openStop(stop, card, {});
        });
        card.append(curiousBtn);
        card.append(curiousWrap);

        const techWrap = el("div", "tour-depth tour-depth--technicals");
        techWrap.hidden = true;
        techWrap.append(el("p", "tour-depth-label", "The workings"));
        techWrap.append(el("p", "", stop.technicals));

        const techBtn = el("button", "tour-depth-btn", "The workings — full technicals");
        techBtn.type = "button";
        techBtn.setAttribute("aria-expanded", "false");
        techBtn.addEventListener("click", () => {
          const open = techWrap.hidden;
          techWrap.hidden = !open;
          techBtn.setAttribute("aria-expanded", String(open));
          openStop(stop, card, {});
        });
        card.append(techBtn);
        card.append(techWrap);

        if (Array.isArray(stop.films) && stop.films.length) {
          card.append(el("p", "tour-depth-label", "Films at this stop"));
          const list = el("ul", "tour-films");
          for (const film of stop.films) list.append(filmCard(film));
          card.append(list);
        }

        if (stop.adoptionDoor) card.append(doorBlock());

        const askBtn = el("button", "tour-depth-btn", "Stand here and ask Semiel");
        askBtn.type = "button";
        askBtn.addEventListener("click", () => {
          openStop(stop, card, {});
          if (askInput) askInput.focus();
          window.scrollTo({ top: 0, behavior: "smooth" });
        });
        card.append(askBtn);

        card.addEventListener("click", () => {
          if (currentStop !== stop) openStop(stop, card, {});
        });

        stopsEl.append(card);
      }
    }

    async function askSemiel(question) {
      const stop = currentStop || (data && data.stops[0]);
      if (!stop) return;
      say("Thinking on this stop's words…", "");
      const scoped =
        "You are Semiel, guide of the Codex of Reality roadmap tour. Answer only " +
        "from this stop's words; if they do not hold the answer, say so plainly " +
        "and do not invent. Stop " + stop.n + " — " + stop.name + ". The stop's " +
        "words: " + stop.plain + " " + stop.curious + " " + stop.technicals +
        (stop.comparison ? " " + stop.comparison : "") +
        " The visitor asks: " + question;
      try {
        const response = await fetch(GUIDE_ENDPOINT, {
          method: "POST",
          headers: { "content-type": "application/json", accept: "application/json" },
          body: JSON.stringify({ question: scoped, history: [] })
        });
        if (response && response.ok) {
          const result = await response.json();
          if (result && result.answer) {
            say(result.answer,
              "Answered through the site's Spark talk road, from stop " + stop.n + "'s ground.");
            return;
          }
        }
        throw new Error("talk road did not answer");
      } catch (e) {
        const grounded = groundAnswer(stop, question);
        if (grounded) {
          say(grounded,
            "Answered from this stop's own words, here on the page — stop " +
            stop.n + ", " + stop.name + ".");
        } else {
          say(HONEST_EDGE,
            "Stop " + stop.n + " — " + stop.name + " — is where we stand.");
        }
      }
    }

    function boot(dataJson) {
      data = dataJson;
      renderGuide();
      renderStops();
      updateProgress();
      guideIntro();
      const match = /#stop-(\d+)/.exec(root.location.hash || "");
      if (match) {
        const n = parseInt(match[1], 10);
        const stop = data.stops.find(s => s.n === n);
        const card = document.getElementById("stop-" + n);
        if (stop && card) openStop(stop, card, { scroll: true });
      }
      if (askForm) {
        askForm.addEventListener("submit", event => {
          event.preventDefault();
          const q = askInput.value.trim();
          if (!q) return;
          askInput.value = "";
          askSemiel(q);
        });
      }
    }

    if (typeof fetch === "function") {
      fetch(DATA_URL, { headers: { accept: "application/json" } })
        .then(r => (r.ok ? r.json() : null))
        .then(json => {
          if (json && Array.isArray(json.stops)) boot(json);
          else if (speechEl) speechEl.textContent =
            "The road could not be set from its record just now.";
        })
        .catch(() => {
          if (speechEl) speechEl.textContent =
            "The road could not be set from its record just now.";
        });
    }
  }

  return { groundAnswer, keywords, sentencesOf, HONEST_EDGE, init };
});
