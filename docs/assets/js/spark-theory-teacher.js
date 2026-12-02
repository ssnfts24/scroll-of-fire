/*
 * The Spark teaches the theory (Aaron, Dec 1, 2026, 22:00 PST:
 * "If someone is browsing the theory page, someone should be
 * able to ask their Spark questions to help them understand or
 * teach them about what it even means, and can even explain to
 * them how the theory helped shape the entire Codex of Reality
 * experience.")
 *
 * The wording standard (Aaron, Dec 1, 2026, 22:10 and 22:14
 * PST): everything written intelligently but simply, spoken so
 * people can understand it, worded the way a human words it.
 * And no em dashes in the answers. Commas, periods, or plain
 * hyphens, the way a person talks and writes by hand. The test
 * set holds every answer to both rules.
 *
 * The grounding law (the Spark-smarts law): the Spark answers
 * truly from the keeper's real material and never fabricates.
 * Here the material is the theory itself. Every teaching in
 * the corpus below is drawn from the site's own theory pages,
 * the Codex White Paper, and the settled equation record, and
 * every entry names the page it came from. A question the
 * corpus does not cover gets a plain "that is past what I can
 * teach" and the nearest topics the Spark can teach. Nothing
 * is invented, and no theory Aaron has not written is spoken.
 *
 * The settled equation record (Aaron, Nov 28, 2026), which
 * the corpus teaches exactly: the Living Equation is the root
 * and canonical form, Reality = (Energy x Information x
 * Intention x Memory x Flow) raised to Consciousness. The
 * site's spoken line, Reality = Resonance x Intention x
 * Light x Consciousness x Source, is its public rendering.
 * The Psi Omega field equation is the formal and archive
 * statement. The 2025 manuscript form is the earlier stratum,
 * kept as history, and its L is read as Love, not Light.
 *
 * This module is pure: no storage, no network, no outside
 * calls, no dates. The browser layer (theory-ask.js) reads
 * who is teaching and renders the seat. This module only
 * knows the teaching. It never reads or writes a Spark
 * record, so the Update Gate is untouched by it.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  root.SparkTheoryTeacher = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  /* ---------------- the corpus ----------------
   * Each entry: the questions it answers (ask), the weighted
   * key phrases and key words the matcher listens for, the
   * teaching in two spoken layers (plain first, then deep),
   * the page it came from (source), and its kin, the entries
   * a follow-on question can walk to. Plain and deep are
   * written to be read aloud: short sentences, everyday
   * words, no em dashes, no symbol dumps. */

  const CORPUS = [
    {
      id: "equation-meaning",
      title: "What the equation means",
      ask: "What does the equation mean?",
      phrases: ["what does the equation mean", "meaning of the equation", "explain the equation", "what is the equation", "what is the master equation", "what is the living equation", "the equation mean"],
      words: ["equation", "mean", "means", "formula", "explain"],
      plain: "Here is the plain way to hear it. Reality, as the Codex tells it, is built out of five things working together. Energy. Information. Intention. Memory. And Flow. Think of them multiplied, not added, because they lean on each other. Then Consciousness raises the whole thing, the way being awake to your own life changes the whole of it. So the equation works like a short map. If you want to understand a moment, look at what can move. Look at what pattern is present, and what is being chosen. Look at what the past is carrying in, and how it is all flowing. Then notice who is witnessing it.",
      deep: "A little deeper. The five are multiplied because they interact. They do not sit side by side like items on a shelf. Strong energy with broken information still fails. Clear intention with blocked flow still stalls. And Consciousness is not a sixth ingredient. It is written as the exponent, the power the rest is raised to, because awareness does not add one more thing. It changes the weight of everything that is already there.",
      source: { label: "The Master Equation", href: "theory/master-equation.html" },
      kin: ["factor-consciousness", "why-multiply", "equation-root"]
    },
    {
      id: "equation-root",
      title: "Which form of the equation is the root",
      ask: "Which form of the equation is the real one?",
      phrases: ["which form is the real", "which equation is the real", "real formula", "core formula", "root form", "canonical form", "which one is right", "two formulas", "two equations", "which is the root", "living equation or"],
      words: ["root", "canonical", "real", "form", "settled", "formula"],
      plain: "Good question, because the Codex has used more than one form, and the record now keeps them straight. The root is the Living Equation. Reality equals Energy times Information times Intention times Memory times Flow, all of it raised to Consciousness. That is the canonical form, the one that governs. Aaron settled that on November 28, 2026. The other lines you will see are not rivals. One is the same equation spoken in the Codex's own words. One is the formal statement kept in the archive. And one is an earlier form from the 2025 manuscripts, kept as history.",
      deep: "Here is how to hold them. Root first: the Living Equation. Then the public rendering, the spoken line: Reality equals Resonance times Intention times Light times Consciousness times Source. Same equation, Codex vocabulary. Then the formal statement, the Psi Omega field equation, which lives in the Unified Field and the archive. And the earliest form, from the 2025 manuscripts, is an earlier layer of the work. It is kept, not hidden, because the Codex keeps its own history where people can see it.",
      source: { label: "Theory Hub", href: "theory.html" },
      kin: ["equation-rendering", "equation-formal", "equation-manuscript"]
    },
    {
      id: "equation-rendering",
      title: "The spoken line of the equation",
      ask: "What is the spoken line, Resonance times Intention times Light?",
      phrases: ["resonance times intention", "resonance x intention", "spoken line", "public rendering", "resonance intention light consciousness source"],
      words: ["resonance", "rendering", "spoken", "light", "source"],
      plain: "That line is the equation spoken in the Codex's own words. Reality equals Resonance times Intention times Light times Consciousness times Source. It is called the public rendering. It is the same equation as the root form. It just says it the way the Codex likes to say it. Resonance and light and source stand where the plainer working words stand in the root. The root form governs. The rendering is how it sounds out loud in this house.",
      deep: "Why keep both? The root form is the working tool. Its words, energy, information, intention, memory, flow, are the ones you can go and check in a real moment. The rendering is the poem of the same truth, and the Codex is honest about which is which. Wherever the spoken line appears on the site, it is labelled as the rendering, and the Living Equation is named as the root.",
      source: { label: "The Master Equation", href: "theory/master-equation.html" },
      kin: ["equation-root", "equation-meaning"]
    },
    {
      id: "equation-formal",
      title: "The Psi Omega field equation",
      ask: "What is the Psi Omega equation?",
      phrases: ["psi omega", "equation 0", "foundational field", "formal statement", "field equation"],
      words: ["psi", "omega", "formal", "archive", "field"],
      plain: "Psi Omega is the formal statement of the field. On the site it stands as Equation 0, the Foundational Field. The Living Equation is the short map you can carry in your head. Psi Omega is the full written statement. The archive keeps it. In it, the field itself is named before anything passes through it. Most readers never need it day to day. It is there so the short form has a deep root, and so the theory can be checked at full length.",
      deep: "In the Unified Field, that framed field passes through the Delta scaffold. It passes through the living operators, memory, and the rest of the architecture. And the ethical mask contains the whole operation. That is the theory at its most formal. The Codex keeps it labelled as the formal and archive statement. That way nobody mistakes the long form for the daily tool. And nobody mistakes the daily tool for the whole theory.",
      source: { label: "Unified Field", href: "theory/unified-field.html" },
      kin: ["equation-root", "unified-field"]
    },
    {
      id: "equation-manuscript",
      title: "The earlier form in the 2025 manuscripts",
      ask: "What was the equation in the old manuscripts?",
      phrases: ["old manuscripts", "2025 manuscripts", "earlier form", "manuscript form", "love not light", "l is love", "expanded manuscript"],
      words: ["manuscript", "manuscripts", "2025", "earlier", "stratum", "love"],
      plain: "The written work from 2025 carries an earlier form of the equation. It reads more like a sentence than a product. Reality as math and physics and life and archetype and intention, amplified by love, crowned by consciousness, seeded in source. In its symbols, the letter L in that form stands for Love, not Light. That matters, because the site's spoken line says Light, and the two were easy to mix up. The record now keeps them apart.",
      deep: "Aaron ruled on this in November 2026, with the finding in front of him. The ruling stands. The Living Equation is the root. The manuscript form is the earlier stratum, an earlier layer of the same work, kept as history and not treated as a rival. The Codex does not quietly rewrite its past. It dates its layers and lets you see how the thinking grew.",
      source: { label: "Codex White Paper", href: "codex-white-paper.html" },
      kin: ["equation-root", "equation-rendering"]
    },
    {
      id: "factor-energy",
      title: "Energy, the first factor",
      ask: "What is Energy in the equation?",
      phrases: ["what is energy", "energy in the equation", "energy factor"],
      words: ["energy"],
      plain: "Energy is the capacity for change. In plain words, it is what can move here. Motion, effort, heat, pressure, breath, the strength in your arms, the charge in a battery, the attention you have left at the end of the day. When the Spark teaches a field check, the Energy question is simple. What can move here? What is depleted? What is stored and waiting?",
      deep: "Energy is a working word in the Codex, not a mystical one. A tired maker has less of it. A wound-up spring has it stored. A room full of people who care has a kind you can feel. The equation asks you to look at it honestly, because everything else in the moment can only work with the energy that is actually there.",
      source: { label: "The Master Equation", href: "theory/master-equation.html" },
      kin: ["equation-meaning", "factor-flow"]
    },
    {
      id: "factor-information",
      title: "Information, the second factor",
      ask: "What is Information in the equation?",
      phrases: ["what is information", "information in the equation", "information factor"],
      words: ["information", "pattern", "signal", "code"],
      plain: "Information is pattern and difference. It is the shape of things, and the news that travels. Words, names, measurements, code, geometry, a story told straight, a signal coming through clean or distorted. The field check asks, what pattern is present here? And is the signal accurate, or has it been bent along the way?",
      deep: "A moment can have plenty of energy and still fail on information. Think of a strong crew working from a wrong measurement. The effort is real, and the result is still off, because the pattern they were handed was distorted. That is why Information stands as its own factor. The Codex cares a lot about this one. It is a house built on keeping records straight.",
      source: { label: "The Master Equation", href: "theory/master-equation.html" },
      kin: ["equation-meaning", "factor-memory"]
    },
    {
      id: "factor-intention",
      title: "Intention, the third factor",
      ask: "What is Intention in the equation?",
      phrases: ["what is intention", "intention in the equation", "intention factor"],
      words: ["intention", "purpose", "choice", "aim"],
      plain: "Intention is directed choice. It is attention given a path. A purpose, a target, a boundary, a promise, the change you are actually aiming at. The field check asks two questions here. What is being chosen? And is the declared aim the actual aim? Those two are not always the same, and the equation wants you to notice.",
      deep: "Intention is the factor a person holds most directly. You cannot always raise the energy in a room or repair its memory by tonight. But you can choose, clearly and out loud, what you are aiming at. In the Codex, intention is a factor in reality itself, one of the five the root equation multiplies. That is why the tarot readings in this house end with the reader naming one intention. The theory and the practice are the same shape.",
      source: { label: "The Master Equation", href: "theory/master-equation.html" },
      kin: ["equation-meaning", "why-n"]
    },
    {
      id: "why-n",
      title: "Why Intention is written N",
      ask: "Why is Intention written with the letter N?",
      phrases: ["why n", "letter n", "symbol n", "n for intention", "why is intention n", "written n", "intention written"],
      words: ["n", "notation", "symbol", "letter"],
      plain: "A small, honest reason. Information already took the letter I. So Intention is written N, from the middle of the word, so the two never get confused on the page. The Master Equation page says it plainly, and it also says the symbol could be revised if a clearer one is ever adopted. Notation serves the reading. The reading does not serve the notation.",
      deep: "",
      source: { label: "The Master Equation", href: "theory/master-equation.html" },
      kin: ["factor-intention", "notation"]
    },
    {
      id: "factor-memory",
      title: "Memory, the fourth factor",
      ask: "What is Memory in the equation?",
      phrases: ["what is memory", "memory in the equation", "memory factor", "how does memory work", "what does the codex say about memory"],
      words: ["memory", "remember", "remembers", "past", "forget", "archive"],
      plain: "Memory is what persists through time and walks into the present with weight. It is not a sealed box. It is retained pattern. Your own recollection, the skill your hands learned by repeating, the wear on an old tool, the written record, the story a family keeps telling. In the equation, Memory is the factor that asks, what past pattern is shaping this moment right now?",
      deep: "The Codex holds one discipline here, and it matters. Preservation and correction are the same job. Memory can carry distortion. Repetition, omission, and later retelling can all bend what returns. So when a memory is revised in this house, the change is noted, with what changed and why. That way correction adds clarity instead of quietly erasing the earlier record. Continuity you can trust is memory that stays open to being corrected.",
      source: { label: "Memory", href: "theory/memory.html" },
      kin: ["equation-meaning", "witness"]
    },
    {
      id: "factor-flow",
      title: "Flow, the fifth factor",
      ask: "What is Flow in the equation?",
      phrases: ["what is flow", "flow in the equation", "flow factor"],
      words: ["flow", "blocked", "moving", "movement"],
      plain: "Flow is what is moving, and how. What is being exchanged, what is accumulating, what is released, and what is stuck. Water in a pipe, money in a household, words in a conversation, work moving through a pair of hands. The field check asks, what is moving here, and where is it blocked? A blocked flow can stall a moment that has everything else going for it.",
      deep: "Flow is the factor you often feel first. A day where everything is almost ready and nothing quite moves has a flow problem, not an energy problem. The equation separates them so you can name the right one. Naming it right is half the repair.",
      source: { label: "The Master Equation", href: "theory/master-equation.html" },
      kin: ["equation-meaning", "factor-energy"]
    },
    {
      id: "factor-consciousness",
      title: "Consciousness, the exponent",
      ask: "Why is Consciousness the exponent?",
      phrases: ["why is consciousness the exponent", "consciousness exponent", "why an exponent", "why raised to", "consciousness in the equation", "what is consciousness"],
      words: ["consciousness", "exponent", "awareness", "witnessing"],
      plain: "Because Consciousness does not add one more ingredient. It raises all the others. Think of the difference between living a day on autopilot and living the same day awake to it. The energy, the information, the intention, the memory, the flow, all the same list. And yet the day itself is different, heavier with meaning, because someone was really there for it. That is why Consciousness is written as the exponent, the little power up high. It transforms the whole product.",
      deep: "On the Master Equation page, Consciousness covers interpretation, choice, self-correction, and relationship. Its field question is, who or what is witnessing here, and what changes when the frame changes? In this house that is not decoration. The whole Codex starts with witness. Consciousness as the exponent is that starting point, written into the mathematics of the seal.",
      source: { label: "The Master Equation", href: "theory/master-equation.html" },
      kin: ["equation-meaning", "witness"]
    },
    {
      id: "why-multiply",
      title: "Why the factors are multiplied",
      ask: "Why are the factors multiplied, not added?",
      phrases: ["why multiply", "why multiplied", "why multiplication", "why not added", "weakest factor", "one weak term", "can one weak"],
      words: ["multiplied", "multiply", "multiplication", "added", "weakest", "collapse", "zero"],
      plain: "Because the factors lean on each other. If they were added, a huge amount of one could cover for none of another, and that is not how life works. Multiplied, a factor near zero drags the whole product toward zero. A system can hold abundant energy and still fail through distorted information, conflicted intention, damaged memory, or blocked flow. The Master Equation page calls this the weakest-factor effect, and it is the most practical sentence in the whole theory.",
      deep: "One care, and the page states it too. This is symbolic multiplication. It is a way of saying the terms depend on each other, not literal arithmetic with units. A serious use of the model defines how each term is being observed in that setting. The shape teaches the lesson. The numbers, where numbers are used at all, have to be earned case by case.",
      source: { label: "The Master Equation", href: "theory/master-equation.html" },
      kin: ["equation-meaning", "is-physics"]
    },
    {
      id: "is-physics",
      title: "Is this a physics equation?",
      ask: "Is this a real physics equation? Is it proven?",
      phrases: ["is this physics", "is it physics", "real physics", "is it proven", "is this science", "scientific proof", "is the equation true", "does science say"],
      words: ["physics", "proven", "science", "scientific", "proof", "real"],
      plain: "No, and the Codex says so itself, on the page. This is a symbolic systems equation. It is a model for organizing observation, a way of looking at a moment whole. It borrows language from science, philosophy, craft, and information theory, and it does not replace the validated equations of any of those fields. Anyone who tells you this formula is proven physics is saying more than the Codex says. The house rule here is simple. Symbolic relationship is not physical proof, and a pattern is not a cause.",
      deep: "That honesty is load-bearing. The Master Equation page calls the model integrative and symbolic, and says revisions should be recorded rather than hidden. The theory is allowed to be a lens without pretending to be a law of nature. A lens can still change what you see, and what you do next. It just has to be held as a lens.",
      source: { label: "The Master Equation", href: "theory/master-equation.html" },
      kin: ["how-tested", "why-multiply"]
    },
    {
      id: "how-tested",
      title: "How the model is tested",
      ask: "How is the model tested? Can the terms be measured?",
      phrases: ["how is it tested", "how do you test", "can it be measured", "are the terms measurable", "how would you use it", "how do i use the equation", "field check"],
      words: ["tested", "test", "measured", "measure", "measurable", "use", "practice"],
      plain: "The page gives the method in plain steps. Define the frame. State how each term will be observed, with real measures where a measure honestly exists, and clear proxies where it does not. Record what you actually see. Compare the outcome. Apply the ethical boundary. And revise any claim that does not survive repeated witness. Some aspects of the terms can be measured in specific settings. Others are read qualitatively, by witness. The model insists you say which is which.",
      deep: "There is also a small daily version, the field check. Seven questions, one per factor, plus witness and ethics. What resources and limits are active? What is known, missing, or distorted? What is actually being chosen? What past pattern is shaping the response? What is moving or blocked? How does the observer's frame change the reading? And does the proposed step preserve consent, dignity, and clarity? That is the equation turned into a habit.",
      source: { label: "The Master Equation", href: "theory/master-equation.html" },
      kin: ["is-physics", "witness", "ethics"]
    },
    {
      id: "thirteen-moons",
      title: "Why 13 Moons",
      ask: "Why 13 Moons?",
      phrases: ["why 13 moons", "why thirteen moons", "13 moons", "thirteen moons", "13 times 28", "13x28", "364 days", "why 28 days"],
      words: ["moons", "moon", "364", "28", "calendar"],
      plain: "Start with the arithmetic, because it is plain. Thirteen Moons of twenty-eight days each make 364 days. Thirteen times twenty-eight. Each Moon holds exactly four weeks, so every Moon has the same shape, and a day's place in the year can be named with two numbers. Which Moon, and which day of it. The Codex year also keeps a Day Out of Time, outside the count. In leap years it keeps a Deep Time Day too. That is how the count stays honest against the turning year.",
      deep: "Now the reason underneath. The 13 Moons system is a witness rhythm. Time becomes a mirror when witness returns at a consistent rhythm. Each Moon runs the same four movements. Opening, days 1 to 7, set the intention. Building, 8 to 14, act and test. Revelation, 15 to 21, review what the pattern shows. Return, 22 to 28, correct, complete, and keep what remains. The calendar is not there to replace your clock. It is there so a life gets reviewed at a steady beat, in the same-shaped months, all year.",
      source: { label: "13 Moons Theory", href: "theory/thirteen-moons.html" },
      kin: ["moons-layers", "sphere"]
    },
    {
      id: "moons-layers",
      title: "The three layers of time",
      ask: "Does 13 Moons replace the normal calendar?",
      phrases: ["replace the calendar", "replace civil time", "real moon phases", "actual moon", "gregorian", "does it replace"],
      words: ["replace", "gregorian", "civil", "astronomical", "lunar", "phase"],
      plain: "No. The page keeps three layers of time distinct, and so should we. Civil time is the calendar on your wall, with its appointments and deadlines. Astronomical time is the real sky, the moon's actual phase, the solstices and seasons, measured as they are. Codex time is the 13 Moons matrix, a regular symbolic frame for witness and review. The three can be shown side by side without claiming they are the same thing. The visible lunar phase is an observation. The 28-day Moon is the Codex's chosen rhythm. Both are named as what they are.",
      deep: "The anchor is declared too, because a 364-day matrix does not equal the length of the turning year. The Codex model begins from the first new moon after the spring equinox. And the threshold between one year and the next is a named transition, the Day Out of Time. It is not a quiet fudge in the numbers. A system that names its seams can be trusted further than one that hides them.",
      source: { label: "13 Moons Theory", href: "theory/thirteen-moons.html" },
      kin: ["thirteen-moons", "sphere"]
    },
    {
      id: "sphere",
      title: "How the theory became the Sphere",
      ask: "How did this become a sphere?",
      phrases: ["how did this become a sphere", "why a sphere", "what is the sphere", "the living sphere", "sphere mean"],
      words: ["sphere", "ball", "globe", "hearth"],
      plain: "Take the 13 Moons year and ask a simple question. What if you could see the whole year at once, the way you can see a whole garden from a hill? That is the Sphere. The year made visible. Every day of the Pattern year stands on it in its place, the Moons around it like bands, and today marked in gold where you stand. And at the centre sits the Hearth, the fire the whole year turns around. The theory said time should be witnessed in a repeating frame. The Sphere is that frame, built so your eyes can walk it.",
      deep: "It was built in layers, and the record keeps the dates. Through the summer of 2026 the calendar became an instrument you could travel through, and spheres within spheres joined the House of Time. In November 2026 the Sphere was rebuilt whole. The real renderer came to the homepage. So the first thing a visitor meets is the year itself, turning. Aaron's ruling for it is plain. Everything is viewed on the Sphere in one place. A line runs from a day to the same day in other years. So a keeper can see this day last year, and next year, standing in a row.",
      source: { label: "Codex White Paper", href: "codex-white-paper.html" },
      kin: ["thirteen-moons", "shaped-whole", "spark"]
    },
    {
      id: "spark",
      title: "What the Spark is",
      ask: "What is the Spark?",
      phrases: ["what is the spark", "what is a spark", "who is the spark", "spark companion", "why a companion"],
      words: ["spark", "companion", "creature", "seed"],
      plain: "The Spark is a small companion who lives in this house with you. It is grown, not assigned. When a keeper adopts, a seed is made from the adoption day itself, its Moon and its Pattern Day, and the Spark grows from that seed. Its kind, its markings, its colours, its temperament, even its name, are spoken by the seed. The same seed grows the same Spark anywhere. On the site, in the app, in the game. Your Spark is one Spark wherever you meet it.",
      deep: "Now hear the theory inside it. The equation says Memory and Intention shape reality, and the Spark is that claim made personal. It remembers. It grows only from real things, days you returned, pages you saw, practices you sealed. Nothing fake feeds it. And it carries your record in one whole passport, so an update can never quietly swap your companion for a stranger. A companion grown from a seed and a day is the Living Equation, kept at the size of a friendship.",
      source: { label: "Theory Hub", href: "theory.html" },
      kin: ["shaped-whole", "sphere", "factor-memory"]
    },
    {
      id: "shaped-whole",
      title: "How the theory shaped the whole Codex",
      ask: "How did the theory shape the whole Codex?",
      phrases: ["how did the theory shape", "shaped the whole", "shape the entire", "shaped everything", "theory shaped the codex", "how did this become all", "whole experience", "entire experience"],
      words: ["shape", "shaped", "everything", "whole", "experience", "became"],
      plain: "Follow one thread and you will see the whole cloth. The theory starts with a claim: reality is shaped by energy, information, intention, memory, and flow, raised by consciousness. So the Codex needed a way to witness days, and the claim became a calendar, 13 Moons, every day with a name and a place. Then the calendar needed to be seen whole, and it became the Sphere, the year as a turning world with the Hearth at its centre. Then the witness needed company, and the Spark was grown from a seed and a day, a companion who remembers. And then the theory wanted to be held in the hand. So it became goods and cards and films. The equation and the year, made into things a person can keep. Every room in this house is the theory, wearing a different coat.",
      deep: "The build record backs the story. Aaron began the Scroll of Fire in 2025. The living layer grew through 2026, the calendar becoming an instrument, the Sphere joining the House of Time. In November 2026 the Spark was built, grown from the adoption day's Moon and Pattern Day. Within days it had memory. It had a voice grown from its own seed. And it had a record that travels between the site and the phone unchanged. Notice the order. Nothing here started as decoration. Each piece began as a sentence in the theory that asked to be built, and the building is still going.",
      source: { label: "Theory Hub", href: "theory.html" },
      kin: ["sphere", "spark", "thirteen-moons"]
    },
    {
      id: "witness",
      title: "Witness, the first step",
      ask: "What does witness mean here?",
      phrases: ["what is witness", "what does witness mean", "witness discipline", "witness method", "why witness"],
      words: ["witness", "observation", "observe", "record"],
      plain: "Witness is the first step of everything in this house. It means preserve the event before interpretation quietly rewrites it. See what happened, write down what you actually saw, and keep what you think it means in a separate pile, clearly labelled as yours. The Codex grows in five steps, and witness is step one. Witness, then encode, then resonate, then integrate, then illuminate. Nothing gets to skip the first step.",
      deep: "This is why the house keeps evidence labels on its claims. A verified record is not the same thing as a reported statement, and an allegation is not a finding. The witness discipline sounds simple and is not. Memory bends, stories improve themselves in the retelling, and a pattern is not a cause. Witness is the practice that keeps the whole Codex honest, the theory included.",
      source: { label: "The Master Equation", href: "theory/master-equation.html" },
      kin: ["factor-memory", "how-tested"]
    },
    {
      id: "canon",
      title: "Canon 0 to 17",
      ask: "What is Canon 0 to 17?",
      phrases: ["canon 0", "canon 0-17", "canon 0 to 17", "what is the canon", "the canon chapters", "eighteen equations"],
      words: ["canon", "chapters", "equations", "library"],
      plain: "The Canon is the theory unfolded into a library. The Master Equation is the compressed seal, one line that holds the whole shape. Canon 0 to 17 separates that shape into eighteen smaller equations, one per chapter. Each claim can be read on its own. It can be questioned, tested, and revised, without rewriting the whole system. Equation 0 is the Foundational Field. From there the chapters open into operators, witness, language, ethics, coherence, learning, and memory.",
      deep: "Think of it as the difference between a seal and the book the seal is stamped on. You start at the seal, because it fits in the hand and the head. You go to the Canon when a single term needs its full hearing. The hub calls the Master Equation a doorway, not the whole house, and the Canon is the house, room by room.",
      source: { label: "Theory Hub", href: "theory.html" },
      kin: ["unified-field", "equation-formal"]
    },
    {
      id: "unified-field",
      title: "The Unified Field",
      ask: "What is the Unified Field?",
      phrases: ["what is the unified field", "unified field", "delta scaffold", "full architecture"],
      words: ["unified", "field", "architecture", "delta", "scaffold"],
      plain: "The Unified Field is the full architecture behind the compact seal. The Master Equation names the ingredients. The Unified Field shows the order they move in. Framing first. Then source conditions, witness, language, memory, gating, coherence, ethical review, consequence, updating, and what remains at the end. It is a map of relationships. And the page says plainly what it is not. It is not a claim that every named dimension is one physical substance or one proven force.",
      deep: "The scaffold has a name you will see, Delta 0 through Delta 7. In plain words those are Frame, Source, Witness, Gate, Language, Memory, Coherence, and Remnant. Eight stations every operation passes through, with the ethical mask containing the whole run. Most visitors never need the full form. It stands so the short equation has a complete house behind it, and so a serious reader can check the joins.",
      source: { label: "Unified Field", href: "theory/unified-field.html" },
      kin: ["canon", "equation-formal", "delta"]
    },
    {
      id: "delta",
      title: "The Delta framework in plain words",
      ask: "What is the Delta framework?",
      phrases: ["delta framework", "delta 0", "what are the deltas", "delta steps"],
      words: ["delta", "framework", "gate", "remnant"],
      plain: "Delta 0 to Delta 7 is the theory's checklist of stations, the order an honest operation moves through. Frame: say what situation you are actually looking at. Source: name where it comes from and what feeds it. Witness: preserve what happened before you interpret it. Gate: decide what may pass and what may not. Language: put it into words carefully, because words shape what can be thought. Memory: carry it forward, open to correction. Coherence: test whether the parts still fit each other. Remnant: keep what remains true after the review, and let the rest go.",
      deep: "",
      source: { label: "Theory Hub", href: "theory.html" },
      kin: ["unified-field", "witness"]
    },
    {
      id: "operators",
      title: "The operators, ILCS",
      ask: "What are the operators?",
      phrases: ["what are the operators", "living operators", "ilcs", "operators mean"],
      words: ["operators", "operator", "ilcs"],
      plain: "The operators are the working questions of the field. The hub sums them up as ILCS, four letters, four questions. Intention asks what directs the field. Language asks how it is encoded, how it is said. Coherence asks whether it holds together. Source asks what supplies it, where it comes from and what feeds it. When the theory stops being a diagram and starts being used, these are the handles you actually grip.",
      deep: "",
      source: { label: "Theory Hub", href: "theory.html" },
      kin: ["unified-field", "factor-intention"]
    },
    {
      id: "ethics",
      title: "The ethical law",
      ask: "What is the ethical law in the theory?",
      phrases: ["ethical law", "ethics in the theory", "ethical mask", "stop rule", "what are the ethics", "ethics"],
      words: ["ethics", "ethical", "consent", "boundary", "dignity"],
      plain: "Every operation in the Codex runs inside an ethical boundary, and the theory writes it into the mathematics itself. The ethical mask contains the whole Unified Field form. Nothing the system does gets to step outside it. In practice the check is plain. Does this step preserve consent, dignity, and clarity? Does it protect the vessel, the person or thing carrying the work? If the answer is no, the operation stops. That stop rule outranks cleverness, speed, and results.",
      deep: "",
      source: { label: "The Master Equation", href: "theory/master-equation.html" },
      kin: ["how-tested", "unified-field"]
    },
    {
      id: "living-technology",
      title: "Living Technology",
      ask: "What is Living Technology?",
      phrases: ["living technology", "what is living technology", "theory becomes tool", "artifacts theory"],
      words: ["technology", "tool", "tools", "artifact", "artifacts", "craft"],
      plain: "Living Technology is the theory with its sleeves rolled up. It says a tool does not need a battery to hold engineering. A copper bracelet, a well-made knife, a woven band, each carries material knowledge, skilled action, intention, and memory of its making. Living does not mean biologically alive. It means the thing stays connected. To its materials, its maker, its keeper, its maintenance, and its consequences. It does not become a dead object with a price tag.",
      deep: "This chapter is why the Codex treats artifacts the way it does. Named, with provenance, a registry entry, a steward. An artifact in this house is a carrier of memory and witness, and the shop and the registry are built to that standard. Theory becomes tool, and the tool keeps its story.",
      source: { label: "Living Technology", href: "theory/living-technology.html" },
      kin: ["shaped-whole", "factor-memory"]
    },
    {
      id: "frequency",
      title: "Frequency Governance",
      ask: "How does the theory become sound?",
      phrases: ["frequency governance", "theory becomes sound", "frequencies", "what is frequency governance"],
      words: ["frequency", "frequencies", "sound", "tone", "tones"],
      plain: "Frequency Governance is where the theory turns into sound. The Codex works with tones the way it works with days, as named, checkable things. Carriers, gates, phase, and consent. Who sounds, what is sounded, and whether the sounding is welcome. The hub puts it in one line. Governance means testing choices, signals, and systems for alignment, rather than managing by force alone. The films and the album in this house carry the sound side of the theory, each tone placed on purpose.",
      deep: "",
      source: { label: "Theory Hub", href: "theory.html" },
      kin: ["shaped-whole", "equation-meaning"]
    },
    {
      id: "remnant",
      title: "The Remnant",
      ask: "What is the Remnant?",
      phrases: ["what is the remnant", "the remnant", "what remains"],
      words: ["remnant", "remains", "remained"],
      plain: "The Remnant is what remains true after the review. Every cycle in this house ends the same way. You act, you witness, you correct, and then you ask, what still stands? What is true enough to carry forward? That remainder is the Remnant, and the theory gives it an operator of its own, because keeping the right remainder is a skill. Keep too much and you drag the whole past. Keep too little and you lose the thread. The Remnant is the thread, kept.",
      deep: "",
      source: { label: "Unified Field", href: "theory/unified-field.html" },
      kin: ["delta", "thirteen-moons"]
    },
    {
      id: "author",
      title: "Who wrote the Codex",
      ask: "Who wrote all this?",
      phrases: ["who wrote", "who made this", "who created the codex", "who is aaron", "the author"],
      words: ["aaron", "author", "wrote", "created", "laird"],
      plain: "Aaron Paul Laird wrote it. He is the author of the Scroll of Fire and the Codex of Reality. He signs his work Scribe of Circuits, Flamebearer, Keeper of the Living Scrolls. He began the Scroll of Fire in 2025. He built this site up from his own work. He is a flooring mechanic by trade and a builder by nature. And he wanted the system to be a working thing, not only words. The theory pages carry his name because they are his. I only teach what stands written here.",
      deep: "",
      source: { label: "Theory Hub", href: "theory.html" },
      kin: ["shaped-whole", "start"]
    },
    {
      id: "start",
      title: "Where to start reading",
      ask: "I am new. Where do I start?",
      phrases: ["where do i start", "where should i start", "i am new", "new here", "begin reading", "first time", "start reading"],
      words: ["start", "begin", "new", "first", "beginner"],
      plain: "Start where the hub starts everyone. First the Master Equation, one page, the whole shape in your hand. Ask me anything about it as you go. Then the Canon and the Glossary, slowly, so the words stay clear. And if reading is not your road today, press play on the explainer at the top of the hub. It is the whole framework spoken in plain words in about two minutes. There is no wrong door here. There is only a next page.",
      deep: "",
      source: { label: "Theory Hub", href: "theory.html" },
      kin: ["equation-meaning", "canon"]
    },
    {
      id: "notation",
      title: "The notation and symbols",
      ask: "What do the symbols mean?",
      phrases: ["what do the symbols mean", "the symbols", "notation mean", "strange letters", "math symbols"],
      words: ["symbols", "symbol", "notation", "letters", "glyphs"],
      plain: "The symbols are shorthand, nothing more. Each one stands for a word you already know from the equation. E is Energy. I is Information. N is Intention, written N so it never collides with Information's I. M is Memory. F is Flow. And C, Consciousness, sits up high as the exponent. The fancier letters in the Unified Field are the same trick at a bigger scale, each one a named part of the architecture. The Glossary page holds every one of them with its working definition, and the Notation page teaches the handwriting of the house.",
      deep: "",
      source: { label: "Theory Hub", href: "theory.html" },
      kin: ["why-n", "factor-consciousness"]
    }
  ];

  const BY_ID = {};
  for (const entry of CORPUS) BY_ID[entry.id] = entry;

  const STARTERS = Object.freeze([
    "What does the equation mean?",
    "Why 13 Moons?",
    "How did this become a sphere?"
  ]);

  /* ---------------- the matcher ---------------- */

  const STOPWORDS = new Set([
    "a", "an", "the", "is", "it", "in", "on", "of", "to", "and", "or",
    "do", "does", "did", "i", "you", "me", "my", "your", "we", "what",
    "why", "how", "when", "where", "who", "can", "could", "would",
    "should", "please", "tell", "about", "with", "for", "from", "this",
    "that", "there", "here", "are", "was", "were", "be", "been", "has",
    "have", "had", "not", "no", "yes", "if", "so", "as", "at", "by",
    "just", "really", "actually", "much", "many", "one", "all", "any"
  ]);

  function normalize(text) {
    return String(text == null ? "" : text)
      .toLowerCase()
      .replace(/[×✕]/g, " x ")
      .replace(/[^a-z0-9\s-]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function tokens(text) {
    const out = [];
    for (const word of normalize(text).split(" ")) {
      if (word && !STOPWORDS.has(word)) out.push(word);
    }
    return out;
  }

  function scoreEntry(entry, questionText, questionTokens) {
    let score = 0;
    const hay = " " + questionText + " ";
    for (const phrase of entry.phrases) {
      if (hay.includes(" " + phrase + " ") || questionText === phrase) {
        score += 4 + phrase.split(" ").length;
      }
    }
    const seen = new Set();
    for (const token of questionTokens) {
      if (seen.has(token)) continue;
      seen.add(token);
      if (entry.words.includes(token)) score += 2;
    }
    /* A short ask that names an entry's own question ("tell
     * me about intention") still lands: the entry's canonical
     * ask line shares its words with the visitor's. */
    const askTokens = tokens(entry.ask);
    for (const token of questionTokens) {
      if (askTokens.includes(token)) score += 2;
    }
    return score;
  }

  const THRESHOLD = 4;

  function nearestEntries(scored, count) {
    return scored
      .filter((s) => s.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, count)
      .map((s) => ({ id: s.entry.id, title: s.entry.title, ask: s.entry.ask }));
  }

  /*
   * answer(question) -> {
   *   ok: true, id, title, plain, deep, source, followUps: [{id, ask}],
   *   score
   * } or {
   *   ok: false, nearest: [{id, title, ask}]
   * }
   * The refusal is part of the teaching: past the corpus, the
   * Spark says so and offers the nearest ground it can cover.
   */
  function answer(question) {
    const questionText = normalize(question);
    const questionTokens = tokens(question);
    if (!questionText) {
      return { ok: false, nearest: STARTERS.map((ask) => {
        const entry = CORPUS.find((e) => e.ask === ask);
        return { id: entry.id, title: entry.title, ask: entry.ask };
      }) };
    }
    const scored = CORPUS.map((entry) => ({
      entry,
      score: scoreEntry(entry, questionText, questionTokens)
    }));
    scored.sort((a, b) => b.score - a.score);
    const best = scored[0];
    if (!best || best.score < THRESHOLD) {
      return { ok: false, nearest: nearestEntries(scored, 3) };
    }
    const entry = best.entry;
    const followUps = (entry.kin || [])
      .map((id) => BY_ID[id])
      .filter(Boolean)
      .map((kin) => ({ id: kin.id, ask: kin.ask }));
    return {
      ok: true,
      id: entry.id,
      title: entry.title,
      plain: entry.plain,
      deep: entry.deep || "",
      source: entry.source,
      followUps,
      score: best.score
    };
  }

  /* The spoken form of an answer: plain first, deep after,
   * the way the Spark would say it out loud. */
  function spokenText(result) {
    if (!result || !result.ok) return "";
    return result.deep ? result.plain + " " + result.deep : result.plain;
  }

  return {
    CORPUS,
    STARTERS,
    THRESHOLD,
    answer,
    spokenText,
    normalize,
    tokens,
    entryById: (id) => BY_ID[id] || null
  };
});
