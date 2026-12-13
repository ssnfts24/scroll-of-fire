/* The display Sparks, standing in their places (Dec 5, 2026;
 * real minds the same night, Aaron's word: "So I thought
 * they would act like actual sparks. And be actual sparks.").
 *
 * Six of the site's OWN Sparks, each keeping one room from a
 * compact seat (Aaron, Dec 5, 2026: "No sense in taking up
 * that much room on a page... Only info that's necessary and
 * things like that stay advanced and simple."): a small
 * figure, its name, one line saying its keeping. Since
 * Dec 13, 2026 the seat opens the ONE conversation (the same
 * sheet shape the keeper's Spark opens) on a tap, and the
 * ask and its answers live inside it; the room's real
 * content takes the page, as it always did.
 *
 * Each Spark answers from a real mind: the room mind
 * (display-sparks-mind.js) holding the room's knowledge
 * (display-sparks-rooms.js), both lazy-loaded at the first
 * ask, the road spark-intro.js takes for its own cores — so
 * the seat costs no page weight until a visitor asks. The
 * knowledge is built from the page's own live data: the
 * shelf's cards, the shop's catalogue and families, the
 * game's worlds and deal, the calendar and lunar
 * reckonings. When a question seeks a place or topic of the
 * wider site, the mount puts it to the site's own ask mind
 * (spark-knowledge.js + spark-wayfinding.js, the same files
 * the keeper's Spark answers from), lazy-loaded the same
 * way. A room answers first from its own keeping.
 *
 * The cast law stands whole: these Sparks are the site's
 * own, framed in the one line each seat carries. This file
 * reads no Spark record, writes no storage, and never
 * touches the visitor's own Spark seat.
 *
 * THE ORACLE STANDARD AT THESE SEATS (Dec 7, 2026): each
 * seat's Spark now wears its own seed-born face (the seat
 * standard core, spark-seat-standard.js: a fixed seed per
 * seat, its character derived by the estate's own roads,
 * the widened birth profile worn) in place of the shared
 * gold orb every room Spark once wore, and each seat opens
 * with the composed greeting (oracle/spark-greeting-core.js,
 * per-seat speaker pools, day facts from the seat's own
 * reckoning). Greeting state is kept in PAGE MEMORY ONLY —
 * the lawful home under cast law, which forbids storage
 * writes at these seats. The room line (featured shelf /
 * day line / world line) stands after the greeting, its
 * facts untouched. The face and greeting roads lazy-load
 * at the seat, the way the minds do; if they will not open,
 * the being and the room line stand as they always did (the
 * figure that stands first is drawn in the being's own
 * construction — see orb() below; the flat gold disc it
 * replaced was retired Dec 9, 2026). If an authority or a
 * mind will not open on a page, the Spark says so plainly in
 * its seat instead of guessing or going silent.
 */
(function () {
  "use strict";

  var Core = window.DisplaySparksCore;
  if (!Core) return;

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  /* -------------------------------------------- lazy minds */

  var scriptBase = (function () {
    var s = document.querySelector('script[src*="display-sparks.js"]');
    if (s) {
      var src = s.getAttribute("src") || "";
      var cut = src.lastIndexOf("/");
      if (cut >= 0) return src.slice(0, cut + 1);
    }
    return "assets/js/";
  })();

  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var t = document.createElement("script");
      t.src = src;
      t.onload = function () { resolve(); };
      t.onerror = function () { reject(new Error("load failed")); };
      document.head.appendChild(t);
    });
  }

  var mindsPromise = null;
  function ensureMinds() {
    if (window.DisplaySparksMind && window.DisplaySparksRooms) return Promise.resolve(true);
    if (!mindsPromise) {
      mindsPromise = (async function () {
        try {
          if (!window.DisplaySparksMind) await loadScript(scriptBase + "display-sparks-mind.js?v=20261205-1");
          if (!window.DisplaySparksRooms) await loadScript(scriptBase + "display-sparks-rooms.js?v=20261205-1");
          return !!(window.DisplaySparksMind && window.DisplaySparksRooms);
        } catch (e) { return false; }
      })();
    }
    return mindsPromise;
  }

  var siteMindPromise = null;
  function ensureSiteMind() {
    if (window.SparkWayfinding && window.SparkKnowledge) return Promise.resolve(true);
    if (!siteMindPromise) {
      siteMindPromise = (async function () {
        try {
          if (!window.SparkKnowledge) await loadScript(scriptBase + "spark-knowledge.js?v=20261130-1");
          if (!window.SparkShelves) {
            /* The carried shelves ride beside the knowledge
             * and rest quietly if absent. */
            try { await loadScript(scriptBase + "spark-shelves.js?v=20261208-1"); } catch (e) { /* the shelves rest */ }
          }
          if (window.SparkKnowledge && window.SparkShelves && !window.SparkKnowledge.shelves) {
            var mergedKnowledge = {};
            for (var mk in window.SparkKnowledge) mergedKnowledge[mk] = window.SparkKnowledge[mk];
            mergedKnowledge.shelves = window.SparkShelves.entries || [];
            window.SparkKnowledge = mergedKnowledge;
          }
          if (!window.SparkWayfinding) await loadScript(scriptBase + "spark-wayfinding.js?v=20261130-2");
          return !!(window.SparkWayfinding && window.SparkKnowledge);
        } catch (e) { return false; }
      })();
    }
    return siteMindPromise;
  }

  /* --------------------- the standard: face + greeting */

  var facesPromise = null;
  function ensureFaces() {
    if (window.SparkSeatStandard && window.SparkBirth && window.SparkGreetingCore && window.SparkCompanion) {
      return Promise.resolve(true);
    }
    if (!facesPromise) {
      facesPromise = (async function () {
        try {
          if (!window.SparkCompanion) await loadScript(scriptBase + "spark-companion.js?v=20261126-8");
          if (!window.SparkBirth) await loadScript(scriptBase + "spark-birth.js?v=20261207-1");
          if (!window.SparkSeatStandard) await loadScript(scriptBase + "spark-seat-standard.js?v=20261211-1");
          if (!window.SparkGreetingCore) await loadScript(scriptBase + "oracle/spark-greeting-core.js?v=20261207-1");
          return !!(window.SparkSeatStandard && window.SparkBirth && window.SparkGreetingCore && window.SparkCompanion);
        } catch (e) { return false; }
      })();
    }
    return facesPromise;
  }

  // Greeting state, in page memory only (cast law): the last
  // greeting each seat gave on THIS page, so it never gives
  // the same one twice in a row while the page stands. It
  // dies with the page and is written nowhere.
  var greetingStates = {};

  function seasonName(d) {
    var m = d.getMonth();
    if (m === 11 || m <= 1) return "winter";
    if (m <= 4) return "spring";
    if (m <= 7) return "summer";
    return "autumn";
  }

  // The day facts for a seat's greeting, from that seat's own
  // reckoning: the Pattern calendar summary the seat already
  // reads, the lunar reading where the seat holds one, the
  // game's deal where the seat deals one.
  function greetingFacts(seatId, summary, extra) {
    var G = window.SparkGreetingCore;
    var facts = {
      watchKey: G ? G.watchKeyFor(new Date()) : "morning",
      patternDay: summary ? summary.dayOfPatternYear : null,
      moon: summary ? summary.moon : null,
      moonDay: summary ? summary.day : null,
      isDayOutOfTime: !!(summary && summary.isDayOutOfTime),
      seasonName: seasonName(new Date()),
      moonLine: null,
      worldName: null
    };
    if (extra) {
      if (extra.moonLine) facts.moonLine = extra.moonLine;
      if (extra.worldName) facts.worldName = extra.worldName;
    }
    return facts;
  }

  // Stand the seat's own face in place of the figure that
  // stood first, and open the seat with its composed
  // greeting. Both ride the lazy road; on any failure the
  // being and the room line stand untouched, exactly as
  // they did before the standard came.
  function standStandard(s, seatId, summary, extra) {
    ensureFaces().then(function (ok) {
      if (!ok) return;
      var Std = window.SparkSeatStandard;
      var character = null;
      try { character = Std.characterFor(seatId, window.SparkCompanion, window.SparkBirth); } catch (e) { character = null; }
      if (character && character.companion) {
        try {
          // Where the seat's first paint already IS this face
          // (orb() derived it because the page stood the whole
          // standard), the identical string is not set again —
          // the name and the greeting still land as they should.
          var alreadyFull = typeof s.orb.getAttribute === "function" &&
            s.orb.getAttribute("data-face-full") === "1";
          if (!alreadyFull) {
            s.orb.innerHTML = window.SparkCompanion.renderSVG(character.companion, { stage: 0, birth: character.profile });
            s.orb.classList.add("ds-face");
            s.orb.setAttribute("data-face-full", "1");
          }
          s.nameEl.textContent = character.name;
          s.nameEl.title = character.title + " — " + character.epithet;
        } catch (e) { /* the orb stands */ }
      }
      var speaker = null;
      try { speaker = Std.speakerFor(seatId, window.SparkCompanion, window.SparkBirth); } catch (e) { speaker = null; }
      if (!speaker) return;
      var state = greetingStates[seatId] || { count: 0, lastText: "", lastSource: "" };
      var facts = greetingFacts(seatId, summary, extra);
      facts.firstVisit = !state.count;
      facts.returnVisit = !!state.count;
      var out = null;
      try { out = window.SparkGreetingCore.compose({ facts: facts, speakers: [speaker], state: state }); } catch (e) { out = null; }
      if (!out || !out.text) return;
      greetingStates[seatId] = out.state;
      var p = el("p", "ds-line ds-greeting");
      p.textContent = out.text;
      s.greeting.appendChild(p);
    });
  }

  /* ---------------------------------------------- the seat */

  /* ---------------- the figure that stands first ------------
   *
   * What stands in a seat before the face road opens, and what
   * stays standing if it never does: the being itself, in the
   * engine's own grammar — never again the flat gold disc with
   * three dots every room Spark once wore (the site's one
   * off-measure portrayal, retired Dec 9, 2026, when Aaron
   * ruled the Spark is the seed-born being of the site's own
   * drawing, on every surface). Two roads lead here. Where
   * the page already stands the whole standard — engine,
   * birth module, seat standard — the seat's own face is
   * derived from its fixed seed by the engine's generate()
   * road and rendered with the identical call standStandard
   * makes, so the first paint IS the being, the seat's own.
   * Where that road has not opened, a seedless being stands
   * in the same construction, in the house gold the old
   * shared orb wore: glowfield, flame wrap, motes, speckled
   * orb body, flame crest at its young stage scale, and the
   * one great eye — dark disc, pupil in the glow, catchlight
   * — every part in the engine's 0–100 coordinates and its
   * own shapes. It invents no character and names no seat;
   * when the road opens, standStandard replaces it with the
   * seat's true face, as it always did. */

  // The seat's own face, derived now, when the page already
  // stands the whole standard. Null whenever any part of the
  // road is missing — a seat never invents a character.
  function standardFace(seatId) {
    var S = window.SparkSeatStandard, C = window.SparkCompanion, B = window.SparkBirth;
    if (!S || !C || !B) return null;
    var character = null;
    try { character = S.characterFor(seatId, C, B); } catch (e) { character = null; }
    if (!character || !character.companion) return null;
    try { return C.renderSVG(character.companion, { stage: 0, birth: character.profile }); }
    catch (e) { return null; }
  }

  // The seedless being, in the engine's grammar and the house
  // gold — the born look (stage 0, nothing revealed), so it
  // reads as the same person standStandard is bringing.
  function beingPlaceholder() {
    var body = "hsl(43 74% 58%)", glow = "hsl(43 85% 72%)", accent = "hsl(88 55% 58%)";
    var licks = "";
    for (var i = 0; i < 9; i++) {
      var a = (i / 9) * Math.PI * 2, top = (Math.cos(a) + 1) / 2;
      var h = (8.5 + 7 * top) * 0.8, w = 4.4;
      var h38 = (-h * 0.38).toFixed(1), h78 = (-h * 0.78).toFixed(1), w55 = (w * 0.55).toFixed(1);
      licks += '<g transform="translate(' + (50 + Math.sin(a) * 32.5).toFixed(1) + ' ' +
        (52 - Math.cos(a) * 32.5 * 0.97).toFixed(1) + ') rotate(' + (a * 180 / Math.PI).toFixed(1) + ')">' +
        '<path class="spark-flame-lick' + (i < 5 ? " spark-flame-core" : " spark-flame-detail") + '"' +
        ' style="animation-delay:' + (-(i * 0.37)).toFixed(2) + 's;animation-duration:3.4s"' +
        ' d="M0 0 C ' + (-w).toFixed(1) + ' ' + h38 + ' ' + (-w55) + ' ' + h78 + ' 0 ' + (-h).toFixed(1) +
        ' C ' + w55 + ' ' + h78 + ' ' + w.toFixed(1) + ' ' + h38 + ' 0 0 Z"' +
        ' fill="' + (i % 3 === 2 ? accent : glow) + '" opacity="0.9"/></g>';
    }
    var motes = [[16.5, 30.5], [84.2, 38.2], [73.5, 78.6], [24.8, 74.9], [50.5, 8.9]].map(function (p, m) {
      return '<circle class="spark-mote" style="animation-delay:' + (-(m * 0.61)).toFixed(2) + 's"' +
        ' cx="' + p[0] + '" cy="' + p[1] + '" r="' + (m % 2 ? "1.3" : "1.7") + '"' +
        ' fill="' + (m % 3 === 2 ? accent : glow) + '" opacity="0.8"/>';
    }).join("");
    var speckles = [[38, 42, 2.2], [61, 38, 1.8], [66, 58, 2.4], [42, 66, 1.9], [55, 70, 1.6], [33, 55, 1.5]].map(function (p) {
      return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + p[2] + '" fill="' + glow + '" opacity="0.8"/>';
    }).join("");
    return '<svg viewBox="0 0 100 100" width="36" height="36" role="presentation">' +
      '<defs><radialGradient id="ds-being-glow">' +
      '<stop offset="0%" stop-color="' + glow + '" stop-opacity="0.14"/>' +
      '<stop offset="55%" stop-color="' + glow + '" stop-opacity="0.07"/>' +
      '<stop offset="100%" stop-color="' + glow + '" stop-opacity="0"/>' +
      '</radialGradient></defs>' +
      '<circle class="spark-glowfield" cx="50" cy="52" r="47" fill="url(#ds-being-glow)"/>' +
      '<g class="spark-flame" data-spark-flame="1" aria-hidden="true">' + licks + '</g>' +
      '<g class="spark-motes">' + motes + '</g>' +
      '<g transform="translate(50 54) scale(0.8) translate(-50 -54)">' +
      '<circle cx="50" cy="54" r="28" fill="' + body + '"/>' +
      speckles +
      '<g transform="translate(50 14) scale(0.65) translate(-50 -14)" opacity="0.7">' +
      '<path d="M50 6 Q56 16 52 24 Q50 27 48 24 Q44 15 50 6 Z" fill="' + accent + '"/>' +
      '</g>' +
      '<g class="spark-eye"><circle cx="50" cy="52" r="7" fill="#0b0e18"/>' +
      '<circle cx="50" cy="52" r="3.15" fill="' + glow + '"/>' +
      '<circle cx="52.1" cy="49.9" r="1.26" fill="#fff"/></g>' +
      '</g></svg>';
  }

  function orb(seatId) {
    var wrap = el("div", "ds-orb");
    wrap.setAttribute("aria-hidden", "true");
    var face = standardFace(seatId);
    if (face != null) {
      wrap.innerHTML = face;
      wrap.classList.add("ds-face");
      wrap.setAttribute("data-face-full", "1");
    } else {
      wrap.innerHTML = beingPlaceholder();
    }
    return wrap;
  }

  /* One conversation everywhere (Dec 13, 2026): a display
   * seat is a figure and a name standing in its room, and
   * nothing more until it is tapped. The tap opens THE
   * conversation — the same shape the keeper's Spark opens
   * (spark-presence.js): a sheet anchored to the foot of the
   * screen, the page dimmed behind it, the Spark's line and
   * keeping first, choices with their purposes stated, then
   * the talk. The old standing-open panel (figure, ask box
   * and answers all inline in the page) is retired whole:
   * this seat() is the only conversation a display seat
   * builds, and a test pins that no other shape stands.
   * Not your Spark; yours is your own, and its seat stands
   * untouched elsewhere on the page. */
  var openConversations = [];

  function signaryUrl(sign) {
    var base = scriptBase;
    return (base.endsWith("js/") ? base.slice(0, -3) + "signary/" : base + "signary/") + sign;
  }

  function seat(mount, name, keepLine, placeholder, seatId) {
    mount.classList.add("ds-seat");
    var head = el("button", "ds-head ds-open");
    head.type = "button";
    head.setAttribute("aria-expanded", "false");
    head.setAttribute("aria-label", "Talk with " + name);
    var orbEl = orb(seatId);
    head.appendChild(orbEl);
    var idBox = el("div", "ds-id");
    var nameEl = el("span", "ds-name", name);
    idBox.appendChild(nameEl);
    idBox.appendChild(el("span", "ds-keep", keepLine));
    head.appendChild(idBox);
    mount.appendChild(head);

    var backdrop = el("div", "ds-conversation-backdrop");
    backdrop.hidden = true;
    mount.appendChild(backdrop);
    var sheet = el("section", "ds-conversation-sheet spark-presence-bubble");
    sheet.hidden = true;
    sheet.setAttribute("role", "dialog");
    sheet.setAttribute("aria-label", "A conversation with " + name);
    var sheetHead = el("div", "ds-sheet-head");
    sheetHead.appendChild(el("span", "ds-name", name));
    var closeBtn = el("button", "ds-close", "Close");
    closeBtn.type = "button";
    closeBtn.setAttribute("aria-label", "Close the conversation with " + name);
    sheetHead.appendChild(closeBtn);
    sheet.appendChild(sheetHead);
    sheet.appendChild(el("p", "ds-keep", keepLine));

    var form = el("form", "ds-form");
    var input = el("input");
    input.type = "text";
    input.placeholder = placeholder;
    input.setAttribute("aria-label", "Ask " + name);
    var button = el("button", null, "Ask");
    button.type = "submit";
    form.appendChild(input);
    form.appendChild(button);

    var greeting = el("div", "ds-greeting-box");
    var answer = el("div", "ds-answer");

    function choice(label, purpose, sign, go) {
      var b = el("button", "ds-choice spark-panel-choice");
      b.type = "button";
      var im = el("img", "spark-panel-choice-sign");
      im.src = signaryUrl(sign);
      im.alt = "";
      im.setAttribute("aria-hidden", "true");
      b.appendChild(im);
      b.appendChild(el("span", "spark-panel-choice-label", label));
      b.appendChild(el("span", "spark-panel-choice-purpose", purpose));
      b.addEventListener("click", go);
      return b;
    }
    var choices = el("div", "ds-choices spark-panel-choices");
    choices.appendChild(choice("Ask this room", "Put a question to this room's own keeping, in the box below.", "signals/question.svg", function () {
      if (typeof input.focus === "function") input.focus();
    }));
    choices.appendChild(choice("Hear this room", "The line this seat stands with today, at the head of our talk.", "symbols/pattern-day.svg", function () {
      if (typeof greeting.scrollIntoView === "function") greeting.scrollIntoView();
    }));
    choices.appendChild(choice("See what stands here", "The room's first line and its standing roads, in our talk below.", "signals/look-here.svg", function () {
      if (typeof answer.scrollIntoView === "function") answer.scrollIntoView();
    }));
    sheet.appendChild(choices);
    var scroll = el("div", "ds-conversation-scroll");
    scroll.appendChild(greeting);
    scroll.appendChild(answer);
    sheet.appendChild(scroll);
    sheet.appendChild(form);
    mount.appendChild(sheet);

    var api = { form: form, input: input, answer: answer, orb: orbEl, nameEl: nameEl, greeting: greeting };
    function openConversation() {
      openConversations.slice().forEach(function (c) { if (c !== api) c.close(); });
      backdrop.hidden = false;
      sheet.hidden = false;
      head.setAttribute("aria-expanded", "true");
      if (openConversations.indexOf(api) < 0) openConversations.push(api);
    }
    function closeConversation() {
      var wasOpen = !sheet.hidden;
      backdrop.hidden = true;
      sheet.hidden = true;
      head.setAttribute("aria-expanded", "false");
      var i = openConversations.indexOf(api);
      if (i >= 0) openConversations.splice(i, 1);
      if (wasOpen && typeof head.focus === "function") head.focus();
    }
    api.open = openConversation;
    api.close = closeConversation;
    head.addEventListener("click", function () {
      if (sheet.hidden) openConversation();
      else closeConversation();
    });
    closeBtn.addEventListener("click", closeConversation);
    backdrop.addEventListener("click", closeConversation);
    document.addEventListener("keydown", function (ev) {
      if (ev && ev.key === "Escape" && !sheet.hidden) closeConversation();
    });
    return api;
  }

  function roadsRow(links) {
    var nav = el("nav", "ds-roads");
    nav.setAttribute("aria-label", "Roads");
    links.forEach(function (l) {
      if (!l || !l.href) return;
      var a = el("a", "ds-road", l.label || "Go");
      a.href = l.href;
      nav.appendChild(a);
    });
    return nav;
  }

  function itemLine(item, priced) {
    var li = el("li");
    var main = (item.links && item.links[0]) || null;
    var a = el("a", null, item.name);
    a.href = main ? main.href : "#";
    li.appendChild(a);
    var tail = priced && item.priceLine ? item.priceLine : item.tail;
    if (tail) li.appendChild(el("span", "ds-tail", " — " + tail));
    if (item.links && item.links.length > 1) {
      item.links.slice(1).forEach(function (l) {
        li.appendChild(document.createTextNode(" · "));
        var x = el("a", "ds-extra", l.label || "Its road");
        x.href = l.href;
        li.appendChild(x);
      });
    }
    return li;
  }

  function renderBlocks(answer, blocks) {
    answer.textContent = "";
    blocks.forEach(function (b) {
      if (b.type === "items") {
        if (b.part) answer.appendChild(el("p", "ds-part", "For " + b.part + ":"));
        else if (b.lead) answer.appendChild(el("p", "ds-line", b.lead));
        var ul = el("ul", "ds-list");
        b.items.forEach(function (item) { ul.appendChild(itemLine(item, b.priced)); });
        answer.appendChild(ul);
      } else if (b.type === "text") {
        if (b.part) answer.appendChild(el("p", "ds-part", "For " + b.part + ":"));
        answer.appendChild(el("p", "ds-line", b.text));
        if (b.links && b.links.length) answer.appendChild(roadsRow(b.links));
      } else if (b.type === "miss") {
        answer.appendChild(el("p", "ds-line", b.text));
        if (b.nearest && b.nearest.length) {
          var ul2 = el("ul", "ds-list");
          b.nearest.forEach(function (item) { ul2.appendChild(itemLine(item, false)); });
          answer.appendChild(ul2);
        } else if (b.doors && b.doors.length) {
          answer.appendChild(roadsRow(b.doors));
        }
      }
    });
  }

  function renderText(answer, text, links) {
    answer.textContent = "";
    answer.appendChild(el("p", "ds-line", text));
    if (links && links.length) answer.appendChild(roadsRow(links));
  }

  /* ------------------------------------- the asking itself */

  function herePath() {
    var p = window.location.pathname || "";
    return p.slice(p.lastIndexOf("/") + 1) || "index.html";
  }

  // Wire a seat to its room: the room mind first, from the
  // room's own keeping; the site's real ask mind when the
  // room grounds nothing and the wider site may hold it.
  function wireAsk(s, getKb, opts) {
    var memory = {};
    var wfLast = null;
    var kb = null;
    s.form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var q = s.input.value.trim();
      if (!q) {
        renderText(s.answer, opts.emptyLine);
        return;
      }
      ensureMinds().then(function (ok) {
        if (!ok || !window.DisplaySparksMind || !window.DisplaySparksRooms) {
          renderText(s.answer, opts.failLine);
          return;
        }
        if (!kb) kb = getKb(window.DisplaySparksMind, window.DisplaySparksRooms);
        if (!kb) {
          renderText(s.answer, opts.failLine);
          return;
        }
        var res = window.DisplaySparksMind.answer(kb, q, memory);
        memory = res.memory;
        if (res.grounded) { renderBlocks(s.answer, res.blocks); return; }
        // Nothing in the room: ask the site's own mind.
        ensureSiteMind().then(function (siteOk) {
          if (!siteOk) { renderBlocks(s.answer, res.blocks); return; }
          var summary = opts.today ? opts.today() : null;
          var wf = null;
          try {
            wf = window.SparkWayfinding.answer(q, window.SparkKnowledge, {
              here: herePath(),
              today: summary && typeof summary.moon === "number"
                ? { moon: summary.moon, moonName: summary.moonName } : null,
              last: wfLast
            });
          } catch (e) { wf = null; }
          if (!wf || (wf.kind === "unknown-place" && !kb.useSiteUnknown)) {
            renderBlocks(s.answer, res.blocks);
            return;
          }
          var intent = window.SparkWayfinding.intentOf(window.SparkWayfinding.normalize(q));
          if (wf.place) wfLast = { subject: { type: "place", path: wf.place.path }, intent: intent };
          else if (wf.topic) wfLast = { subject: { type: "topic", id: wf.topic.id }, intent: intent };
          var lead = wf.kind === "unknown-place" ? "" : "That stands beyond this room: ";
          var links = wf.href ? [{ label: wf.label || "Take me there", href: wf.href }] : (wf.roads || []);
          renderText(s.answer, lead + wf.text, links);
        });
      });
    });
  }

  /* -------------------------------------------- the day */

  function todaySummary() {
    var engine = window.PatternCalendar;
    if (!engine || typeof engine.fromCivilDate !== "function") return null;
    var tz;
    try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (e) { tz = undefined; }
    try { return engine.fromCivilDate({ date: new Date(), timeZone: tz, boundaryMode: "sunset" }); }
    catch (e) { return null; }
  }

  function dayLine(summary) {
    if (!summary) return "The calendar could not be read here, so I will not guess at the day.";
    if (summary.isDayOutOfTime) return "Today is the Day Out of Time, the day outside the count.";
    return "Today is Pattern Day " + summary.dayOfPatternYear + ", Moon " +
      summary.moon + ", Day " + summary.day + " of the Pattern year.";
  }

  function shortDate(d) {
    try {
      return d.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" });
    } catch (e) { return ""; }
  }

  /* ------------------------------------------- Shop Spark */

  function shopGoods() {
    var texts = [];
    var scripts = document.querySelectorAll('script[type="application/ld+json"]');
    for (var i = 0; i < scripts.length; i++) texts.push(scripts[i].textContent || "");
    return Core.catalogueFromJsonLdTexts(texts);
  }

  function shopSpark() {
    var mount = document.getElementById("display-shop-spark");
    if (!mount) return;
    var s = seat(mount, "The Shop Spark",
      "One of the site's own Sparks, keeping this shop.",
      "A good by name, a price, a gift for someone who…", "shop");
    var goods = shopGoods();
    var summary = todaySummary();
    standStandard(s, "shop", summary, null);
    if (!goods.length) {
      renderText(s.answer, "The shelves would not open for me just now, so I cannot name a good or a price honestly. The goods themselves stand below, each with its own road.");
      return;
    }
    var featured = Core.featuredForDay(goods, summary ? summary.dayOfPatternYear : 1);
    var p = el("p", "ds-line");
    p.appendChild(document.createTextNode("Featured today: "));
    featured.forEach(function (good, i) {
      if (i) p.appendChild(document.createTextNode(" · "));
      var a = el("a", null, good.name);
      a.href = good.url;
      p.appendChild(a);
      var pl = Core.priceLine(good);
      if (pl) p.appendChild(el("span", "ds-tail", " " + pl));
    });
    p.appendChild(document.createTextNode(" — a rotation, never a scarcity."));
    s.answer.appendChild(p);

    wireAsk(s, function (Mind, Rooms) {
      return Rooms.buildShopKb(Mind, Core, goods, featured);
    }, {
      emptyLine: "Ask me in plain words: a good by name, a price, or a gift for someone.",
      failLine: "My mind would not open just now. The goods themselves stand below, each with its own road.",
      today: todaySummary
    });
  }

  /* ---------------------------------------- Library Spark */

  function librarySpark() {
    var mount = document.getElementById("display-library-spark");
    if (!mount) return;
    var s = seat(mount, "The Library Spark",
      "One of the site's own Sparks, keeping this shelf.",
      "Ask for a thing by what it is about", "library");
    var summary = todaySummary();
    standStandard(s, "library", summary, null);
    renderText(s.answer, dayLine(summary));

    var cards = [];
    var articles = document.querySelectorAll("article.card");
    for (var i = 0; i < articles.length; i++) {
      var h3 = articles[i].querySelector("h3");
      var p0 = articles[i].querySelector("p");
      if (!h3) continue;
      var links = [];
      var as = articles[i].querySelectorAll("a[href]");
      for (var j = 0; j < as.length; j++) {
        links.push({ label: as[j].textContent.trim(), href: as[j].getAttribute("href") || "" });
      }
      if (!links.length) continue;
      cards.push({
        name: h3.textContent.trim(),
        description: p0 ? p0.textContent.trim() : "",
        links: links
      });
    }
    if (!cards.length) {
      renderText(s.answer, "The shelf would not open for me just now. The things themselves stand below with their own roads.");
      return;
    }
    var archiveLink = document.querySelector(".archive-fallback a[href]");
    var archiveHref = archiveLink ? archiveLink.getAttribute("href") : null;

    wireAsk(s, function (Mind, Rooms) {
      return Rooms.buildLibraryKb(Mind, cards, archiveHref);
    }, {
      emptyLine: "Ask me for a thing by what it is about, and I will find where it stands here.",
      failLine: "My mind would not open just now. The whole shelf stands below, in plain order.",
      today: todaySummary
    });
  }

  /* ------------------------------------------- Game Spark */

  function gameSpark() {
    var mount = document.getElementById("display-game-spark");
    if (!mount) return;
    var s = seat(mount, "The Game Spark",
      "One of the site's own Sparks, keeping this door.",
      "A world by name, today's world, the builds", "game");
    var summary = todaySummary();
    var days = Core.daysFromSummary(summary);
    standStandard(s, "game", summary, {
      worldName: days != null && !(summary && summary.isDayOutOfTime) ? Core.worldNameForDays(days) : null
    });
    var todayPos = days != null ? Core.worldPositionForDays(days) : null;
    if (summary && summary.isDayOutOfTime) {
      renderText(s.answer, "Today is the Day Out of Time, and the road rests: no World of the Day is dealt, in the game or here. Rest is part of the road.");
    } else if (days != null) {
      renderText(s.answer, "Today's World of the Day is " + Core.worldNameForDays(days) + ", dealt to every keeper today by the game's own deal.");
    } else {
      renderText(s.answer, dayLine(summary));
    }

    wireAsk(s, function (Mind, Rooms) {
      return Rooms.buildGameKb(Core, { summary: summary, days: days, todayPos: todayPos });
    }, {
      emptyLine: "Ask me a world by name, or ask for today's world.",
      failLine: "My mind would not open just now. The downloads stand on this page with their seals.",
      today: todaySummary
    });
  }

  /* ------------------------------ the Sphere's seat Sparks */

  function sphereSeat() {
    var mount = document.getElementById("display-sphere-seat");
    if (!mount) return;
    var summary = todaySummary();
    var seatInfo = Core.restDaySeat(summary);
    var lunar = null;
    if (!seatInfo && window.CodexLunarAuthority && summary) {
      var now = new Date();
      try {
        lunar = window.CodexLunarAuthority.forCivil({
          year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate()
        });
      } catch (e) { lunar = null; }
      seatInfo = Core.moonSeat(lunar);
    }
    if (!seatInfo) { mount.remove(); return; }
    var isRest = seatInfo.kind === "rest";
    var s = seat(mount, isRest ? "The Day Out of Time Spark" : "The Moon Spark",
      isRest ? "One of the site's own Sparks, keeping the day outside the count."
        : "One of the site's own Sparks, keeping the Moon's seat.",
      "A Moon by name or number, the next full Moon", isRest ? "rest" : "moon");
    var line = seatInfo.line;
    if (lunar && !isRest) {
      line += " " + lunar.name + ", " + lunar.illuminationPercent + "% lit, by the one lunar reckoning the whole Sphere keeps.";
    }
    renderText(s.answer, line);
    standStandard(s, isRest ? "rest" : "moon", summary, {
      moonLine: lunar ? "The Moon is " + lunar.name + ", " + lunar.illuminationPercent + "% lit." : null
    });

    wireAsk(s, function (Mind, Rooms) {
      return Rooms.buildSphereKb({ summary: summary, lunar: lunar, dayLine: dayLine, shortDate: shortDate });
    }, {
      emptyLine: "Ask me a Moon by name or number, or ask when the next full Moon stands.",
      failLine: "My mind would not open just now. The Sphere around you keeps the reckoning itself.",
      today: todaySummary
    });

    loadGuide();
  }

  /* The guide (Dec 9, 2026, Aaron's direction): the Sphere
   * seat's Spark also WALKS a visitor through the Sphere —
   * brings them to a day and shows it, and sets things with
   * the keeper. The build stands in its own two files and is
   * loaded only here, only on this page, after the seat
   * itself stands; it drives the Sphere's standing public
   * roads only and touches nothing of the instrument. */
  var guideLoaded = false;
  function loadGuide() {
    if (guideLoaded) return;
    guideLoaded = true;
    // The Spark Everywhere (Dec 9, 2026): the Number Witness
    // matching core loads first — the guide's numerology
    // faculty rides it, exactly as the app reads a number.
    var numScript = document.createElement("script");
    numScript.src = "assets/js/sphere-number-witness-core.js?v=20261209-1";
    numScript.onload = function () {
      var coreScript = document.createElement("script");
      coreScript.src = "assets/js/sphere-spark-guide-core.js?v=20261209-2";
      coreScript.onload = function () {
        var layerScript = document.createElement("script");
        layerScript.src = "assets/js/sphere-spark-guide.js?v=20261209-2";
        document.head.appendChild(layerScript);
      };
      document.head.appendChild(coreScript);
    };
    document.head.appendChild(numScript);
  }

  /* ------------------------------------------- Lost Spark */

  function lostSpark() {
    var mount = document.getElementById("display-lost-spark");
    if (!mount) return;
    var s = seat(mount, "The Lost Spark",
      "One of the site's own Sparks, keeping this broken gate.",
      "Name a place, and I will find its door", "lost");
    var roads = [
      ["living-time-sphere.html", "The Living Sphere"],
      ["shop.html", "The Shop"],
      ["downloads.html", "The Library & Downloads"],
      ["app.html", "The Downloads Door"]
    ];
    var lostSummary = todaySummary();
    standStandard(s, "lost", lostSummary, null);
    renderText(s.answer, "You have come to a gate that did not open, and that is all that has happened. " +
      dayLine(lostSummary));
    s.answer.appendChild(roadsRow(roads.map(function (r) { return { href: r[0], label: r[1] }; })));
    var roadLinks = roads.map(function (r) { return { href: r[0], label: r[1] }; });

    wireAsk(s, function (Mind, Rooms) {
      return Rooms.buildLostKb(roadLinks);
    }, {
      emptyLine: "Name a place, and I will find its door.",
      failLine: "My mind would not open just now. The standing roads are above, and each one is real.",
      today: todaySummary
    });
  }

  function init() {
    shopSpark();
    librarySpark();
    gameSpark();
    sphereSeat();
    lostSpark();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else init();
})();
