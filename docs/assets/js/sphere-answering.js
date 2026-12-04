/*
 * sphere-answering.js — the Answering Sphere, the day answering.
 *
 * Sphere Evolution Programme, Stage 1 (Direction 2), built to
 * the fail-proofed design (fail-proofing pass Part I, changes
 * P1-1 to P1-6). The mouth itself — the answer's shape, its
 * caps, its three truths, its askings — is the pure core,
 * sphere-answering-core.js (global SphereAnswering). This
 * layer is only the hands and eyes:
 *
 *   - It reads the opened day from the Canonical Living State
 *     the Sphere itself is showing (SOFCurrentTemporalCoordinate,
 *     published by the one temporal pipeline at local midnight).
 *     It converts nothing, ever (P1-1): no Date is turned into
 *     a day here, and no boundary mode is accepted from any
 *     fallback.
 *   - It reads the record through the sanctioned roads, all
 *     read-only: the Life Atlas repository (the same record
 *     the Calendar reads) for signs and day notes, keyed by
 *     the day-notes module's own query shape; the plain local
 *     mirror "sof.signs.v1" for signs; the keeper's Spark
 *     record ("sof.spark.v1", read the way the Hearth window
 *     reads it) for the day's witness mark.
 *   - It stands an Ask seat in the Day Desk's room, under the
 *     day's signs: one input, one button, and an answer box
 *     that scrolls inside itself so the seat and the day's
 *     close control never move (P1-2).
 *
 * This layer creates, alters, and deletes no record, writes
 * no storage, and keeps no store of its own. It adds no Whole
 * Record field. A day change clears the standing answer: an
 * answer belongs to the day it was read from, and carrying it
 * to another day would make it a false claim.
 *
 * Stage 6 (Part II) routing, added with the family days:
 * the day answer's closing lines are gathered from the
 * Part II layers standing (their open items), and an asking
 * this core does not claim is offered first to the Part II
 * keeping acts — each act is carried out by the layer that
 * keeps that kind, through its own record road — then to
 * the standing read consults (accretion, sky, family).
 * This layer still writes nothing itself; it is the one
 * door the acts and answers are reached through.
 *
 * Stage 7 (the Farm Almanac) rides the same roads: its
 * noting acts join the Part II act chain, its cross-year
 * askings join the consults after the family's, and the
 * day answer carries its group ("Almanac on this day")
 * from the almanac layer's own model.
 */
(function (global) {
  "use strict";
  if (global.__sphereAnswering) return;
  global.__sphereAnswering = true;

  var Core = global.SphereAnswering || null;
  var MIRROR_KEY = "sof.signs.v1";

  /* ── the opened day, from the published state only ─────── */

  function patternOf(coord) {
    if (!coord) return null;
    return coord.remnant13Moons
      || (coord.adapters && coord.adapters.remnant13Moons)
      || coord;
  }

  function openedDay() {
    var coord = global.SOFCurrentTemporalCoordinate || null;
    var p = patternOf(coord);
    if (!p) return null;
    var civil = coord.civilDate || (coord.gregorian && coord.gregorian.isoDate) || null;
    var patternDay = p.patternDay != null ? p.patternDay : (p.dayOfPatternYear != null ? p.dayOfPatternYear : null);
    return {
      civilDate: civil,
      patternYear: p.patternYear != null ? Number(p.patternYear) : null,
      patternDay: patternDay != null ? Number(patternDay) : null,
      moon: p.moon != null ? Number(p.moon) : null,
      moonDay: p.moonDay != null ? Number(p.moonDay) : null,
      moonName: typeof p.moonName === "string" ? p.moonName : null,
      isDayOutOfTime: p.isDayOutOfTime === true || p.intercalary === true && patternDay == null,
      intercalary: p.intercalary === true
    };
  }

  /* The conversion-shaped object the day-notes query road
   * expects, built FROM the published coordinate: its
   * patternYear is the anchor civil year, so an anchor at
   * that year's start reproduces it exactly through
   * temporalFromConversion. No instant is converted; the
   * published state is the only source. */
  function conversionFor(day) {
    if (!day) return null;
    return {
      civilDate: day.civilDate,
      moon: day.moon,
      day: day.moonDay,
      dayOfPatternYear: day.patternDay,
      anchorDate: day.patternYear != null ? Date.UTC(day.patternYear, 0, 1) : null,
      insideCountedYear: day.patternDay != null,
      isDayOutOfTime: day.isDayOutOfTime === true
    };
  }

  /* ── the record reads, with their honesty kept ─────────── */

  var signsModel = { all: [], byDay: new Map(), byCivil: new Map(), read: "ok" };
  var repeatIndex = null;

  function setSignsModel(signs, read) {
    var byDay = new Map();
    var byCivil = new Map();
    for (var i = 0; i < signs.length; i++) {
      var s = signs[i];
      if (s.patternYear != null && s.patternDay != null) {
        var key = s.patternYear + ":" + s.patternDay;
        if (!byDay.has(key)) byDay.set(key, []);
        byDay.get(key).push(s);
      }
      if (s.civilDate) {
        if (!byCivil.has(s.civilDate)) byCivil.set(s.civilDate, []);
        byCivil.get(s.civilDate).push(s);
      }
    }
    signsModel = { all: signs, byDay: byDay, byCivil: byCivil, read: read };
    repeatIndex = Core ? Core.buildRepeatIndex(signs) : null;
  }

  function mirrorRoad() {
    try {
      var raw = global.localStorage.getItem(MIRROR_KEY);
      if (raw == null) return { signs: [], state: "ok" };
      var parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return { signs: [], state: "damaged" };
      var signs = [];
      var dropped = 0;
      for (var i = 0; i < parsed.length; i++) {
        var s = Core.normalizeSign(parsed[i]);
        if (s) signs.push(s); else dropped++;
      }
      return { signs: signs, state: dropped ? "damaged" : "ok" };
    } catch { return { signs: [], state: "damaged" }; }
  }

  var repoSigns = [];
  var repoRoadState = "pending"; // pending | ok | failed

  function readRepositorySigns() {
    var runtime = global.CodexLifeAtlasRuntime;
    if (!runtime || !runtime.ready || typeof runtime.ready.then !== "function") { repoRoadState = "failed"; combineSigns(); return; }
    runtime.ready.then(function (repo) {
      if (!repo || typeof repo.query !== "function") { repoRoadState = "failed"; combineSigns(); return; }
      var seen = new Map();
      var damaged = 0;
      var collect = function (records) {
        (records || []).forEach(function (record) {
          if (!Core.isSignRecord(record)) return;
          var sign = Core.signFromRecord(record);
          if (sign) seen.set(sign.id || (sign.civilDate + "|" + sign.words), sign);
          else damaged++;
        });
      };
      var queries = [];
      try { queries.push(repo.query({ subtype: "sign" })); } catch { /* one road is enough */ }
      try { queries.push(repo.query({ tag: "sign" })); } catch { /* one road is enough */ }
      if (!queries.length) { repoRoadState = "failed"; combineSigns(); return; }
      return Promise.all(queries.map(function (q) { return Promise.resolve(q).catch(function () { return null; }); }))
        .then(function (results) {
          var anyOk = results.some(function (r) { return Array.isArray(r); });
          results.forEach(function (r) { if (Array.isArray(r)) collect(r); });
          repoSigns = Array.from(seen.values());
          repoRoadState = !anyOk ? "failed" : (damaged ? "damaged" : "ok");
          combineSigns();
        });
    }).catch(function () { repoRoadState = "failed"; combineSigns(); });
  }

  function combineSigns() {
    var mirror = mirrorRoad();
    var signs = repoSigns.concat(mirror.signs);
    var read = "ok";
    var mirrorBad = mirror.state !== "ok";
    var repoBad = repoRoadState === "failed" || repoRoadState === "damaged";
    if (mirrorBad && repoRoadState === "failed") read = "failed";
    else if (mirrorBad || repoBad) read = "partial";
    setSignsModel(signs, read);
  }

  function signsForDay(day) {
    if (!day) return [];
    if (day.patternYear != null && day.patternDay != null) {
      return signsModel.byDay.get(day.patternYear + ":" + day.patternDay) || [];
    }
    if (day.civilDate) return signsModel.byCivil.get(day.civilDate) || [];
    return [];
  }

  /* Day notes for one day, through the day-notes module's own
   * query shape, with per-query failure kept visible (the
   * panel's recordsForDay swallows failures into an empty
   * list; an answer may not dress a failed read as an empty
   * day, P1-3, so this layer runs the queries itself). */
  function notesForDay(day) {
    var DN = global.CodexDayNotes || null;
    var runtime = global.CodexLifeAtlasRuntime;
    if (!DN || !runtime || !runtime.ready) return Promise.resolve({ notes: [], read: "failed" });
    var conversion = conversionFor(day);
    var queries = DN.dayQueries(conversion);
    if (!queries.length) return Promise.resolve({ notes: [], read: "failed" });
    return runtime.ready.then(function (repo) {
      if (!repo || typeof repo.query !== "function") return { notes: [], read: "failed" };
      return Promise.all(queries.map(function (q) {
        return Promise.resolve(repo.query(q)).then(
          function (rows) { return { rows: rows || [], ok: true }; },
          function () { return { rows: [], ok: false }; }
        );
      })).then(function (results) {
        var okCount = results.filter(function (r) { return r.ok; }).length;
        if (!okCount) return { notes: [], read: "failed" };
        var merged = DN.mergeDayRecords.apply(null, results.map(function (r) { return r.rows; }));
        var notes = [];
        var damaged = 0;
        for (var i = 0; i < merged.length; i++) {
          if (!Core.isDayNoteRecord(merged[i])) continue;
          var note = Core.noteFromRecord(merged[i]);
          if (note) notes.push(note); else damaged++;
        }
        var read = "ok";
        if (okCount < results.length || damaged) read = "partial";
        return { notes: notes, read: read };
      });
    }).catch(function () { return { notes: [], read: "failed" }; });
  }

  /* Notes across the opened Moon, for the roll-up asking. */
  function notesForMoon(day) {
    var runtime = global.CodexLifeAtlasRuntime;
    if (!day || day.patternYear == null || day.moon == null || !runtime || !runtime.ready) {
      return Promise.resolve({ days: [], read: "failed" });
    }
    return runtime.ready.then(function (repo) {
      if (!repo || typeof repo.query !== "function") return { days: [], read: "failed" };
      return Promise.resolve(repo.query({ patternYear: day.patternYear, moon: day.moon })).then(function (rows) {
        var days = new Set();
        (rows || []).forEach(function (record) {
          if (!Core.isDayNoteRecord(record)) return;
          var note = Core.noteFromRecord(record);
          if (note && note.patternDay != null) days.add(note.patternDay);
        });
        return { days: Array.from(days).sort(function (a, b) { return a - b; }), read: "ok" };
      });
    }).catch(function () { return { days: [], read: "failed" }; });
  }

  /* The day's witness mark, from the keeper's Spark record,
   * read the way the Hearth window reads it. */
  function witnessStateFor(day) {
    if (!day || day.patternDay == null) return "unknown";
    try {
      var Core2 = global.SparkCompanion || null;
      var raw = global.localStorage.getItem((Core2 && Core2.STORAGE_KEY) || "sof.spark.v1");
      if (!raw) return "unknown";
      var parsed = JSON.parse(raw);
      var record = Core2 && typeof Core2.normalizeRecord === "function" ? Core2.normalizeRecord(parsed) : parsed;
      if (!record) return "unknown";
      var lines = Array.isArray(record.lifeLines) ? record.lifeLines : [];
      for (var i = 0; i < lines.length; i++) {
        var l = lines[i];
        if (l && l.line === "care-act" && l.kind === "close-day" && String(l.ref || "") === "pattern-day:" + day.patternDay) {
          return "closed";
        }
      }
      var seen = Array.isArray(record.daysSeen) ? record.daysSeen : [];
      return seen.indexOf(day.patternDay) !== -1 ? "witnessed" : "unmarked";
    } catch { return "unknown"; }
  }

  /* ── the seat ──────────────────────────────────────────── */

  var blockEl = null;
  var dayLineEl = null;
  var answerEl = null;
  var inputEl = null;
  var lastAnswer = null;       // the standing answer (core result)
  var lastDayInput = null;     // the input it was read from
  var pendingDayAnswer = false;
  var currentDayKey = "";

  function ensureBlock() {
    var heading = document.getElementById("sphere-day-desk-heading");
    var section = heading ? heading.closest(".sphere-sidebar-section") : null;
    if (!section) return null;
    if (!blockEl || !blockEl.isConnected || blockEl.parentElement !== section) {
      blockEl = document.createElement("div");
      blockEl.className = "sphere-answering";
      var title = document.createElement("p");
      title.className = "sphere-answering-heading";
      title.textContent = "Ask about this day";
      blockEl.appendChild(title);
      dayLineEl = document.createElement("p");
      dayLineEl.className = "sphere-answering-day";
      blockEl.appendChild(dayLineEl);
      var form = document.createElement("form");
      form.className = "sphere-answering-form";
      inputEl = document.createElement("input");
      inputEl.type = "text";
      inputEl.className = "sphere-answering-input";
      inputEl.placeholder = "What happened here?";
      inputEl.setAttribute("aria-label", "Ask the Spark about this day");
      var button = document.createElement("button");
      button.type = "submit";
      button.className = "sphere-answering-button";
      button.textContent = "Ask";
      form.appendChild(inputEl);
      form.appendChild(button);
      form.addEventListener("submit", function (event) {
        event.preventDefault();
        void ask(inputEl.value);
      });
      blockEl.appendChild(form);
      answerEl = document.createElement("div");
      answerEl.className = "sphere-answering-answer";
      answerEl.hidden = true;
      blockEl.appendChild(answerEl);
      section.appendChild(blockEl);
    }
    return blockEl;
  }

  function renderAnswer(answer) {
    if (!ensureBlock() || !answerEl) return;
    answerEl.textContent = "";
    (answer.lines || []).forEach(function (line) {
      var p = document.createElement("p");
      p.className = /^(Signs|Notes) on this day:$/.test(line) ? "sphere-answering-group" : "sphere-answering-line";
      p.textContent = line;
      answerEl.appendChild(p);
    });
    answerEl.hidden = false;
    lastAnswer = answer;
  }

  function renderLines(lines, state) {
    renderAnswer({ state: state || "ok", lines: lines, spoken: lines.slice() });
  }

  function refreshDayLine() {
    if (!ensureBlock() || !dayLineEl) return;
    var day = openedDay();
    dayLineEl.textContent = day ? Core.dayLine(day) : "";
  }

  /* The Part II keeping acts, offered in stage order.
   * Each layer's act() claims only its own kind's keeping
   * sentences and returns an answer, or null. The first
   * claim renders and ends the chain. A layer that throws
   * claims nothing. */
  function partIIAct(text) {
    var layers = [global.SphereFamilyDays, global.SphereAlmanac, global.SphereThreads];
    var chain = Promise.resolve(false);
    layers.forEach(function (layer) {
      chain = chain.then(function (acted) {
        if (acted) return true;
        if (!layer || typeof layer.act !== "function") return false;
        return Promise.resolve(layer.act(text)).then(function (res) {
          if (res && Array.isArray(res.lines) && res.lines.length) {
            renderAnswer(res);
            return true;
          }
          return false;
        }).catch(function () { return false; });
      });
    });
    return chain;
  }

  /* ── the askings, carried out ──────────────────────────── */

  /* The standing-open lines the Part II layers name for
   * the opened day, gathered for the day answer's close
   * (the core renders open items last, in its P1-2 shape):
   * Stage 6's family days (whose day stands here, and the
   * near-day line that lives only inside an opened day).
   * Later Part II stages append their layers here. */
  function partIIOpenItems(day) {
    var items = [];
    var family = global.SphereFamilyDays;
    if (family && typeof family.openItemsFor === "function") {
      try {
        var found = family.openItemsFor(day);
        if (Array.isArray(found)) items = items.concat(found);
      } catch { /* one layer's silence is not another's */ }
    }
    /* Stage 8's lines for the day: a thread started here,
     * a thread closed here, a note given here, and the
     * carried-open naming on Moon 1 Day 1. */
    var threads = global.SphereThreads;
    if (threads && typeof threads.openItemsFor === "function") {
      try {
        var threadItems = threads.openItemsFor(day);
        if (Array.isArray(threadItems)) items = items.concat(threadItems);
      } catch { /* one layer's silence is not another's */ }
    }
    return items;
  }

  /* Stage 7's group for the day answer: the day's almanac
   * lines, read from the almanac layer's own model (its
   * subtype read is that layer's; a layer that is absent
   * or silent leaves the group unstood, never guessed). */
  function almanacLinesForDay(day) {
    var almanac = global.SphereAlmanac;
    if (!almanac || typeof almanac.entriesForDay !== "function") return [];
    try {
      var found = almanac.entriesForDay(day);
      return found && Array.isArray(found.lines) ? found.lines : [];
    } catch { return []; }
  }

  /* Correction Honoured (Dec 3, 2026): the day's
   * correction lines, read from the corrections layer's
   * own model (its subtype read is that layer's; a layer
   * that is absent or silent leaves no lines, never a
   * guess). */
  function correctionsForDay(day) {
    var corrections = global.SphereCorrections;
    if (!corrections || typeof corrections.forDay !== "function") return [];
    try {
      var found = corrections.forDay(day);
      return Array.isArray(found) ? found : [];
    } catch { return []; }
  }

  function dayAnswerInput(day, notesResult, showAll) {
    var corrections = correctionsForDay(day);
    var witnessed = witnessStateFor(day);
    /* A correction is itself an act on the day, and any
     * touch witnesses a day (Nov 23, 2026): a day carrying
     * a correction is told as witnessed. The upgrade only
     * raises — "closed" keeps its place above it, and the
     * ritual order closed > opened > witnessed > unopened
     * is never reordered by a correction. ("opened" is a
     * state of the app's day ritual; this page's witness
     * reading holds closed / witnessed / unmarked /
     * unknown, and the upgrade touches only the two lowest,
     * raising them to witnessed.) */
    if (corrections.length && (witnessed === "unmarked" || witnessed === "unknown")) {
      witnessed = "witnessed";
    }
    return {
      day: day,
      witnessed: witnessed,
      signs: signsForDay(day),
      notes: notesResult.notes,
      almanac: almanacLinesForDay(day),
      reads: { signs: signsModel.read, notes: notesResult.read },
      signsOnDevice: signsModel.all.length,
      repeatIndex: repeatIndex,
      openItems: partIIOpenItems(day),
      corrections: corrections,
      showAll: showAll === true
    };
  }

  function answerDay(day, showAll) {
    return notesForDay(day).then(function (notesResult) {
      lastDayInput = dayAnswerInput(day, notesResult, showAll);
      var answer = Core.answerForDay(lastDayInput);
      renderAnswer(answer);
      return answer;
    });
  }

  function answerSameDay(day, yearsBack) {
    var target;
    if (day.isDayOutOfTime) {
      var year = (day.patternYear || 0) - yearsBack + 1;
      target = {
        civilDate: year + "-04-16",
        patternYear: (day.patternYear || 0) - yearsBack,
        patternDay: null, moon: null, moonDay: null, moonName: null,
        isDayOutOfTime: true, intercalary: true
      };
    } else if (day.patternDay != null && day.patternYear != null) {
      var py = day.patternYear - yearsBack;
      target = {
        civilDate: Core.civilDateForPatternDay(py, day.patternDay),
        patternYear: py,
        patternDay: day.patternDay,
        moon: day.moon, moonDay: day.moonDay, moonName: day.moonName,
        isDayOutOfTime: false, intercalary: false
      };
    } else {
      renderLines(["That day stands outside the count, so its same day in other years cannot be named from here."]);
      return Promise.resolve();
    }
    return notesForDay(target).then(function (notesResult) {
      var input = dayAnswerInput(target, notesResult, false);
      renderAnswer(Core.answerForDay(input));
    });
  }

  function ask(text) {
    if (!Core) return Promise.resolve();
    if (!ensureBlock()) return Promise.resolve();
    var intent = Core.parseAsking(text);
    var day = openedDay();
    if (!intent) {
      /* The Part II keeping acts (Stage 6's family days
       * first) claim their sentences before the read
       * consults: a keeping sentence is an act, not a
       * question, and it is carried out by the layer that
       * keeps that kind, through this one door. */
      return partIIAct(text).then(function (acted) {
        if (acted) return;
        /* Stage 2's askings — the bank, the witness, the thread
         * — are answered by the accretion layer from the same
         * summary its glow is drawn from: one door, one truth.
         * The Spark is the interface; there is no second Ask
         * seat. */
        var accretion = global.SphereAccretion;
        var accretionAnswer = accretion && typeof accretion.ask === "function"
          ? accretion.ask(text) : null;
        if (accretionAnswer && Array.isArray(accretionAnswer.lines) && accretionAnswer.lines.length) {
          renderAnswer(accretionAnswer);
          return;
        }
        /* Stage 3's asking — the Moon's phase over the opened
         * day — is answered by the sky layer from the same
         * reading its disc is drawn from. */
        var sky = global.SphereSkyPhase;
        var skyAnswer = sky && typeof sky.ask === "function" ? sky.ask(text) : null;
        if (skyAnswer && Array.isArray(skyAnswer.lines) && skyAnswer.lines.length) {
          renderAnswer(skyAnswer);
          return;
        }
        /* Stage 6's askings — whose family day stands here,
         * this Moon's family days, the kept list, the
         * readability check — are answered by the family
         * layer from the same model its lights are drawn
         * from. */
        var family = global.SphereFamilyDays;
        var familyAnswer = family && typeof family.ask === "function" ? family.ask(text) : null;
        if (familyAnswer && Array.isArray(familyAnswer.lines) && familyAnswer.lines.length) {
          renderAnswer(familyAnswer);
          return;
        }
        /* Stage 7's askings — the cross-year service and
         * frost questions, this year's plantings, this
         * Moon's almanac — are answered by the almanac layer
         * from the same model its day lines are read from. */
        var almanac = global.SphereAlmanac;
        var almanacAnswer = almanac && typeof almanac.ask === "function" ? almanac.ask(text) : null;
        if (almanacAnswer && Array.isArray(almanacAnswer.lines) && almanacAnswer.lines.length) {
          renderAnswer(almanacAnswer);
          return;
        }
        /* Stage 8's askings — what intentions are open, and
         * the story of one thread — are answered by the
         * thread layer from the same model its lines are
         * drawn from. */
        var threads = global.SphereThreads;
        var threadAnswer = threads && typeof threads.ask === "function" ? threads.ask(text) : null;
        if (threadAnswer && Array.isArray(threadAnswer.lines) && threadAnswer.lines.length) {
          renderAnswer(threadAnswer);
          return;
        }
        renderLines(["I answer from this day's record. Ask me “what happened here?”, “has this happened before?”, or “what happened this Moon?”"]);
      });
    }
    if (!day && intent.kind !== "show-all" && intent.kind !== "read-all") {
      renderLines(["The Sphere has not named the opened day yet, so there is no day to answer for."]);
      return Promise.resolve();
    }
    switch (intent.kind) {
      case "day":
        return answerDay(day, false);
      case "day-named": {
        var cursor = global.SOFTemporalCursor;
        if (cursor && typeof cursor.setDate === "function") {
          var parts = intent.civilDate.split("-").map(Number);
          pendingDayAnswer = true;
          cursor.setDate(new Date(parts[0], parts[1] - 1, parts[2], 12, 0, 0));
          /* The cursor-change handler answers the new day. If
           * the day did not change (it was already open), it
           * answers here instead. */
          setTimeout(function () {
            if (pendingDayAnswer) { pendingDayAnswer = false; void answerDay(openedDay(), false); }
          }, 350);
        } else {
          renderLines(["I cannot turn the Sphere to that day from here. Open the day, and ask me again."]);
        }
        return Promise.resolve();
      }
      case "day-named-unreadable":
        renderLines(["I could not read that day's name. Name it like December 2, 2026, and I will turn to it."]);
        return Promise.resolve();
      case "same-day":
        return answerSameDay(day, intent.yearsBack);
      case "moon": {
        var first = (day.moon - 1) * 28 + 1;
        var signDays = [];
        var signCount = 0;
        signsModel.byDay.forEach(function (signs, key) {
          var parts = key.split(":");
          var pd = Number(parts[1]);
          if (Number(parts[0]) === day.patternYear && pd >= first && pd < first + 28) {
            signDays.push(pd);
            signCount += signs.length;
          }
        });
        signDays.sort(function (a, b) { return a - b; });
        return notesForMoon(day).then(function (moonNotes) {
          renderAnswer(Core.answerForMoon({
            moonLabel: "Moon " + day.moon + (day.moonName ? " · " + day.moonName : ""),
            signDays: signDays, signCount: signCount,
            noteDays: moonNotes.days, notesRead: moonNotes.read
          }));
        });
      }
      case "repeats":
        renderAnswer(Core.answerRepeats({ day: day, signs: signsForDay(day), repeatIndex: repeatIndex }));
        return Promise.resolve();
      case "repeats-words": {
        var canonical = null;
        if (repeatIndex) {
          repeatIndex.forEach(function (_, key) {
            if (key.toLowerCase() === String(intent.words).toLowerCase()) canonical = key;
          });
        }
        if (!canonical) {
          renderLines(["“" + intent.words + "” does not stand in this record as a kept sign."]);
        } else {
          renderAnswer(Core.answerRepeats({ day: day, signs: [{ words: canonical }], repeatIndex: repeatIndex }));
        }
        return Promise.resolve();
      }
      case "shared-word":
        renderAnswer(Core.answerSharedWord({ words: intent.words, signs: signsModel.all }));
        return Promise.resolve();
      case "show-all":
        if (lastDayInput) {
          lastDayInput.showAll = true;
          renderAnswer(Core.answerForDay(lastDayInput));
        } else {
          renderLines(["Ask me what happened here first, and I will show all of it."]);
        }
        return Promise.resolve();
      case "read-all":
        if (lastAnswer) {
          renderAnswer({ state: lastAnswer.state, lines: Core.spokenFull(lastAnswer), spoken: Core.spokenFull(lastAnswer) });
        } else {
          renderLines(["Ask me what happened here first, and I will read all of it."]);
        }
        return Promise.resolve();
      default:
        return Promise.resolve();
    }
  }

  /* ── the day turning ───────────────────────────────────── */

  function onCursor() {
    refreshDayLine();
    var day = openedDay();
    var key = day ? Core.dayKeyOf(day) : "";
    if (key !== currentDayKey) {
      currentDayKey = key;
      /* A standing answer belongs to its day. A new day
       * clears it, unless our own named-day asking turned
       * the Sphere and is waiting to answer the new day. */
      if (answerEl) { answerEl.hidden = true; answerEl.textContent = ""; }
      lastAnswer = null;
      lastDayInput = null;
      if (pendingDayAnswer && day) {
        pendingDayAnswer = false;
        void answerDay(day, false);
      }
    }
  }

  function boot() {
    if (!Core) return;
    if (!document.getElementById("sphere-day-desk-heading")) return;
    ensureBlock();
    refreshDayLine();
    var day = openedDay();
    currentDayKey = day ? Core.dayKeyOf(day) : "";
    combineSigns();
    readRepositorySigns();
  }

  global.addEventListener("sof:temporal-cursor-ready", onCursor);
  global.addEventListener("sof:temporal-cursor-change", onCursor);
  global.addEventListener("sof:selected-date-change", onCursor);
  global.addEventListener("sof:life-atlas-records-changed", function () {
    readRepositorySigns();
    /* A record change while an answer stands for the still
     * open day: the keeper's own act just changed what the
     * answer says, so the standing answer is re-read rather
     * than left standing false. */
    if (lastDayInput && answerEl && !answerEl.hidden) {
      var day = openedDay();
      if (day && Core.dayKeyOf(day) === currentDayKey) void answerDay(day, lastDayInput.showAll === true);
    }
  });
  global.addEventListener("storage", function (event) {
    if (event.key === MIRROR_KEY) combineSigns();
  });

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot, { once: true });
  else boot();
})(typeof window !== "undefined" ? window : globalThis);
