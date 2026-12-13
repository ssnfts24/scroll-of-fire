/*
 * Ask Your Spark — the theory teaching seat (Aaron, Dec 1,
 * 2026, 22:00 PST). The browser layer for
 * spark-theory-teacher.js: it builds the seat as a section in
 * the page, before the footer, the way theory-work.js builds
 * its own. No popup window. The Spark stands at the side of
 * the seat, drawn by the same SparkCompanion generate and
 * renderSVG every surface uses, and its name shows beside it.
 *
 * Who teaches: if the visitor's own Spark record stands on
 * this device, their Spark teaches, named as theirs. If not,
 * a guide Spark from the sample cast teaches, grown the
 * cast's own way (the fixed sample seeds, in memory only),
 * and framed in plain words as a guide and a sample. A sample
 * never presents as the visitor's own Spark.
 *
 * The seat reads the record to know who is teaching. It
 * writes nothing: no record shape changes, no field added,
 * nothing sealed or stored. The Update Gate is untouched.
 *
 * Answers come from SparkTheoryTeacher, on this device, from
 * the curated corpus. No network, no outside calls.
 */
(function () {
  "use strict";

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  /* The corpus source links are written from the site root's
   * docs folder. Theory pages live at three depths; the seat
   * prefixes the links so they land from wherever it stands. */
  function rootPrefix() {
    const path = window.location.pathname;
    if (path.includes("/theory/equations/")) return "../../";
    if (path.includes("/theory/")) return "../";
    return "";
  }

  function readTeacher(Core) {
    try {
      const raw = window.localStorage.getItem(Core.STORAGE_KEY || "sof.spark.v1");
      if (raw) {
        const record = JSON.parse(raw);
        if (record && Core.parseSeed(record.seed)) {
          const companion = Core.generate(record.seed);
          if (companion) {
            return {
              companion,
              name: record.name || companion.name,
              own: true
            };
          }
        }
      }
    } catch (e) { /* no record stands here; the guide teaches */ }
    try {
      const seed = Core.makeSeed
        ? Core.makeSeed({ moon: 1, patternDay: 1, kindIndex: 0, nonce: "sample0" })
        : "spark1-1-1-0-sample0";
      const companion = Core.generate(seed);
      if (companion) {
        return { companion, name: companion.name, own: false };
      }
    } catch (e) { /* the cast sits this page out */ }
    return null;
  }

  function buildSeat() {
    if (document.querySelector("[data-theory-ask]")) return;
    const Teacher = window.SparkTheoryTeacher;
    const Core = window.SparkCompanion;
    if (!Teacher || !Core) return;
    const teacher = readTeacher(Core);
    if (!teacher) return;
    const prefix = rootPrefix();

    const wrap = el("section", "theory-ask");
    wrap.setAttribute("data-theory-ask", "");
    wrap.setAttribute("aria-label", "Ask your Spark about the theory");

    const card = el("div", "theory-ask-card");
    const layout = el("div", "theory-ask-layout");

    /* The Spark stands at the side of its seat, its name
     * showing, the way the Spark laws ask: it rises from its
     * seat on the page and speaks beside itself. */
    const figure = el("div", "theory-ask-figure");
    const art = el("div", "theory-ask-art");
    try {
      /* The widened birth profile, worn at this seat (Dec 7,
       * 2026, the Oracle standard), when the birth module
       * stands on the page; without it, the drawing stands
       * exactly as it did before the widening. */
      var birth = null;
      try {
        birth = window.SparkBirth && window.SparkBirth.birthFor
          ? window.SparkBirth.birthFor(teacher.companion.seed, Core) : null;
      } catch (e2) { birth = null; }
      art.innerHTML = Core.renderSVG(teacher.companion, { stage: 0, birth: birth });
    } catch (e) { /* the words still teach without the drawing */ }
    figure.appendChild(art);
    figure.appendChild(el("p", "theory-ask-name", teacher.name));
    figure.appendChild(el("p", "theory-ask-kind",
      teacher.own ? "Your Spark" : "A guide Spark"));
    layout.appendChild(figure);

    const main = el("div", "theory-ask-main");
    main.appendChild(el("h2", "theory-ask-heading", "Ask your Spark"));
    main.appendChild(el("p", "theory-ask-intro", teacher.own
      ? teacher.name + " knows this theory the way it stands written here, and teaches it in plain words. Ask what a piece of it means, or how it became a sphere, a calendar, a companion. If a question runs past the theory pages, " + teacher.name + " will say so plainly rather than invent an answer."
      : "A Spark can teach you this theory in plain words. Ask what a piece of it means, or how it became a sphere, a calendar, a companion. " + teacher.name + " is a sample Spark from the guide cast, here to teach. It is not your own Spark. Yours grows when you adopt, and then it can sit here and teach you itself. If a question runs past the theory pages, the Spark will say so plainly rather than invent an answer."));

    const starters = el("div", "theory-ask-starters");
    starters.setAttribute("aria-label", "Questions you can ask");
    for (const ask of Teacher.STARTERS) {
      const chip = el("button", "theory-ask-chip", ask);
      chip.type = "button";
      chip.addEventListener("click", () => askQuestion(ask));
      starters.appendChild(chip);
    }
    main.appendChild(starters);

    const askRow = el("div", "theory-ask-row");
    const input = document.createElement("input");
    input.type = "text";
    input.className = "theory-ask-input";
    input.placeholder = "Ask about the theory, in your own words";
    input.setAttribute("aria-label", "Your question about the theory");
    const askBtn = el("button", "theory-ask-button", "Ask " + teacher.name);
    askBtn.type = "button";
    askBtn.addEventListener("click", () => askQuestion(input.value));
    input.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        askQuestion(input.value);
      }
    });
    askRow.appendChild(input);
    askRow.appendChild(askBtn);
    main.appendChild(askRow);

    const answerBox = el("div", "theory-ask-answer");
    answerBox.setAttribute("aria-live", "polite");
    main.appendChild(answerBox);

    layout.appendChild(main);
    card.appendChild(layout);
    wrap.appendChild(card);

    function renderChips(questions) {
      const row = el("div", "theory-ask-starters theory-ask-followups");
      for (const q of questions) {
        const chip = el("button", "theory-ask-chip", q.ask);
        chip.type = "button";
        chip.addEventListener("click", () => askQuestion(q.ask));
        row.appendChild(chip);
      }
      return row;
    }

    function askQuestion(raw) {
      const question = String(raw || "").trim();
      if (!question) {
        input.focus();
        return;
      }
      input.value = "";
      const result = Teacher.answer(question);
      answerBox.innerHTML = "";
      const who = el("p", "theory-ask-who", teacher.name + " says:");
      answerBox.appendChild(who);
      if (result.ok) {
        answerBox.appendChild(el("p", "theory-ask-plain", result.plain));
        if (result.deep) {
          answerBox.appendChild(el("p", "theory-ask-deep", result.deep));
        }
        const source = el("p", "theory-ask-source");
        source.appendChild(document.createTextNode("Taught from "));
        const link = document.createElement("a");
        link.href = prefix + result.source.href;
        link.textContent = result.source.label;
        source.appendChild(link);
        source.appendChild(document.createTextNode(", where it stands written in full."));
        answerBox.appendChild(source);
        if (result.followUps && result.followUps.length) {
          answerBox.appendChild(el("p", "theory-ask-followup-line", "You could also ask:"));
          answerBox.appendChild(renderChips(result.followUps));
        }
      } else {
        answerBox.appendChild(el("p", "theory-ask-plain",
          "That one is past what I can teach from the theory pages, and I would rather say so than invent an answer. My teaching here comes only from what stands written in the theory itself."));
        if (result.nearest && result.nearest.length) {
          answerBox.appendChild(el("p", "theory-ask-followup-line", "Here is the nearest ground I can teach:"));
          answerBox.appendChild(renderChips(result.nearest));
        }
      }
      answerBox.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }

    const footer = document.querySelector("footer.site-footer");
    if (footer && footer.parentNode) {
      footer.parentNode.insertBefore(wrap, footer);
    } else {
      document.body.appendChild(wrap);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", buildSeat);
  } else {
    buildSeat();
  }
})();
