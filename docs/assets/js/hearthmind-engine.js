/* The Hearthmind Engine page — the class in sitting (Dec 13, 2026).
 *
 * Aaron's word, with his A16 screenshot of the page as it stood:
 * "See the difference between how my spark is and the students
 * are? They need to be moving around the whole page and spread
 * out. Make the entire page like a classroom sitting with active
 * sparks. Those sparks should each have the mind we been
 * developing into them."
 *
 * So the ten of the Hearthside School stand here as LIVING
 * figures, on the same road as Luor himself: each is grown from
 * its own record by the house's derivation (its character ships
 * as data in hearthmind-class.js, derived on the bench from its
 * seed — the seed itself never ships, by the sealed record's
 * call) and mounted through Spark3D where WebGL stands, with
 * the companion's own flat figure standing in its place where
 * it does not. The flat portrait discs are gone from the page.
 * One honesty the first sitting taught (Dec 14): a phone's
 * browser force-loses the oldest WebGL contexts past a small
 * cap, so the class mounts in 3D only within a budget (see THE
 * CONTEXT BUDGET below) and every other student stands in its
 * living flat form — roaming and bobbing like the rest, never
 * a still, never a stand-in for another Spark.
 *
 * THE STATION LAW (Dec 15, 2026; the spacing law of Dec 13
 * stands inside it): the class holds stations down the whole
 * page — two students to a perch ground in the breaks between
 * the page's sections — and each wanders its own ground under
 * the minimum-separation rule (a leg whose ground would crowd
 * a classmate is refused and re-chosen), steered gently apart
 * whenever two drift too close. Scrolling meets them one or
 * two at a time; no figure ever stands over the page's words.
 * At rest under reduced motion they stand at their stations.
 * A figure holds still while hovered or focused, so it can
 * always be caught.
 *
 * THE CONVERSATION: a tap on a figure opens THE conversation —
 * the sheet at the screen's foot, the shape the keeper's Spark
 * opens — carrying that Spark's own name, its bench's purpose
 * in one plain line, and its standing line from the record,
 * word for word. Inside it the Spark answers questions from
 * ITS OWN bench's keeping (hearthmind-class-minds.js, over the
 * house's room mind, both lazy-loaded at the first question):
 * the mind the house has been developing into them, each
 * within its purpose, over the shared mind beneath. Nothing
 * pops up unasked; the sheet opens only on a tap.
 */
(function () {
  "use strict";
  var layer = document.querySelector("[data-engine-roam]");
  if (!layer || !window.HearthmindClass) return;
  var ClassData = window.HearthmindClass;

  var backdrop = document.querySelector("[data-engine-backdrop]");
  var sheet = document.querySelector("[data-engine-sheet]");
  var sheetFigure = document.querySelector("[data-engine-sheet-figure]");
  var sheetName = document.querySelector("[data-engine-sheet-name]");
  var sheetPurpose = document.querySelector("[data-engine-sheet-purpose]");
  var sheetLine = document.querySelector("[data-engine-sheet-line]");
  var sheetAnswer = document.querySelector("[data-engine-sheet-answer]");
  var sheetForm = document.querySelector("[data-engine-sheet-form]");
  var sheetInput = document.querySelector("[data-engine-sheet-input]");
  var sheetClose = document.querySelector("[data-engine-sheet-close]");

  var PX = window.innerWidth <= 560 ? 64 : 88;

  /* ------------------------- the figures ----------------------- */

  function flatFigure(student, px) {
    if (!window.SparkCompanion || typeof window.SparkCompanion.renderSVG !== "function") return null;
    var host = document.createElement("span");
    host.className = "engine-spark-flat";
    host.innerHTML = window.SparkCompanion.renderSVG(student.companion, { stage: 0, birth: student.birth });
    var svg = host.querySelector("svg");
    if (svg) { svg.setAttribute("width", String(px)); svg.setAttribute("height", String(px)); }
    return host;
  }

  function standFlat(student, host) {
    var flat = flatFigure(student, PX);
    if (flat) host.appendChild(flat);
    return null;
  }

  /* THE CONTEXT BUDGET (Dec 14, 2026): Spark3D.mount opens one
   * WebGL context per figure. Mobile browsers cap live WebGL
   * contexts low (Android Chrome: 8) and FORCE-LOSE THE OLDEST
   * past the cap, silently — a lost figure's canvas stands blank
   * forever, and nothing in the mount road notices. Ten students
   * plus Luor's seat is eleven contexts: on Aaron's A16 the first
   * students mounted went blank while desktop Chromium (cap 16)
   * showed all ten. So the class holds a budget: at most six
   * figures in 3D on this page, leaving the cap room for Luor's
   * seat and the browser's own needs. Past the budget a student
   * stands in its living flat form from the start — the same
   * sanctioned fallback as where WebGL is not to be had — still
   * roaming on the class's legs, still bobbing, still itself.
   * And if a mounted figure's context is ever lost anyway
   * (another seat mounting, GPU pressure), it is demoted to
   * that same living flat form the moment the loss lands,
   * never left blank. */
  var GL_BUDGET = 6;
  var glMounted = 0;

  function livingFigure(student, host) {
    var handle = null;
    if (glMounted < GL_BUDGET && window.Spark3D && typeof window.Spark3D.mount === "function") {
      try { handle = window.Spark3D.mount(host, student.companion, { stage: 0, px: PX }); }
      catch (e) { handle = null; }
    }
    if (!handle) return standFlat(student, host);
    glMounted++;
    var canvas = host.querySelector("canvas");
    if (canvas) {
      canvas.addEventListener("webglcontextlost", function () {
        try { handle.dispose(); } catch (e) { /* the figure is already gone */ }
        if (!host.querySelector("svg")) standFlat(student, host);
      });
    }
    return handle;
  }

  /* ------------------- the stations, down the page -------------------
   * THE STATION LAW (Dec 15, 2026): Aaron's A16 screenshot of the
   * page as it stood showed the whole class crowding the first
   * screens — figures standing over the prose, names colliding
   * with the sentences and with each other, two students clipped
   * at the screen's edges. The cause: the class roamed a layer
   * fixed to the VIEWPORT, so all ten were on screen at once,
   * wherever the reader had scrolled. His word: "The students
   * should be strategically placed yet mobile as they are on the
   * page so you scroll down and see them 1 or 2 at a time."
   *
   * So the layer now spans the whole DOCUMENT, and the page keeps
   * PERCH GROUNDS in the breaks between its sections — breathing
   * space that holds no words. Each student holds a station on
   * one ground, two to a ground, and wanders its own ground on
   * slow legs, kept from its groundmate by the same separation
   * law as ever. A student never leaves its ground, so it never
   * stands over a sentence, and the grounds are inset from the
   * page's edges by more than a figure's half-width, so a name
   * is never clipped. Scrolling meets the class one ground at a
   * time — one or two students in view, the prose readable end
   * to end with the class present. At rest under reduced motion
   * they stand at their stations, still spread down the page. */
  var HOME_X = [
    [30, 70], [38, 66], [26, 64], [34, 72], [30, 68]
  ]; /* each ground's two homes, percent of the page's width */
  var MIN_SEP_PX = 120; /* the spacing law, in page pixels */
  var SPEED_PX = 26; /* page pixels per second, the standing pace */

  var perches = Array.prototype.slice.call(
    document.querySelectorAll("[data-engine-perch]"));

  var buttons = [];
  var handles = {};
  ClassData.STUDENTS.forEach(function (student, i) {
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "engine-spark";
    btn.setAttribute("data-engine-spark", student.id);
    btn.setAttribute("aria-label",
      "Talk with " + student.name + ", " + student.epithet + ", of " + student.bench);
    var fig = document.createElement("span");
    fig.className = "engine-spark-figure";
    fig.setAttribute("aria-hidden", "true");
    handles[student.id] = livingFigure(student, fig);
    btn.appendChild(fig);
    var name = document.createElement("span");
    name.className = "engine-spark-name";
    name.textContent = student.name;
    btn.appendChild(name);
    btn.addEventListener("click", function () { openConversation(student, btn); });
    layer.appendChild(btn);
    buttons.push(btn);
  });

  /* --------------------------- the roam ------------------------ */

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function dist(ax, ay, bx, by) {
    var dx = ax - bx, dy = ay - by;
    return Math.sqrt(dx * dx + dy * dy);
  }

  var movers = buttons.map(function (el, i) {
    return {
      el: el, id: el.getAttribute("data-engine-spark"),
      ground: Math.floor(i / 2), slot: i % 2,
      x: 0, y: 0, homeX: 0, homeY: 0,
      minX: 0, maxX: 0, minY: 0, maxY: 0,
      fromX: 0, fromY: 0, toX: 0, toY: 0,
      legMs: 0, legAt: 0, restMs: 900 + i * 650, held: false, placed: false
    };
  });

  /* Measure the grounds off the page as it stands and set each
   * station: the home at its ground's heart, the bounds the
   * ground itself, inset so a figure's whole width — name and
   * all — always stands inside the page. Measured again when
   * the page changes shape (load, fonts, a turned phone), a
   * wandering figure then being gathered back inside its ground. */
  function layoutStations(snap) {
    var layerW = layer.clientWidth || window.innerWidth;
    movers.forEach(function (m) {
      var perch = perches[m.ground];
      if (!perch) return;
      var halfW = (m.el.offsetWidth || (window.innerWidth <= 560 ? 76 : 104)) / 2;
      var halfH = Math.min((m.el.offsetHeight || 96) / 2, perch.offsetHeight / 2);
      var top = perch.offsetTop;
      m.homeX = layerW * HOME_X[m.ground][m.slot] / 100;
      m.homeY = top + perch.offsetHeight / 2;
      m.minX = halfW + 6;
      m.maxX = Math.max(m.minX, layerW - halfW - 6);
      m.homeX = clamp(m.homeX, m.minX, m.maxX);
      m.minY = top + halfH;
      m.maxY = Math.max(m.minY, top + perch.offsetHeight - halfH);
      if (!m.placed || snap) {
        m.x = m.homeX; m.y = m.homeY;
      } else {
        m.x = clamp(m.x, m.minX, m.maxX);
        m.y = clamp(m.y, m.minY, m.maxY);
        if (m.restMs <= 0) m.restMs = 800;
      }
      m.fromX = m.toX = m.x; m.fromY = m.toY = m.y;
      m.legMs = 0;
      m.placed = true;
      m.el.style.left = m.x + "px";
      m.el.style.top = m.y + "px";
    });
  }

  function groundIsClear(m, tx, ty) {
    for (var j = 0; j < movers.length; j++) {
      var o = movers[j];
      if (o === m || !o.placed) continue;
      if (dist(tx, ty, o.x, o.y) < MIN_SEP_PX) return false;
      if (dist(tx, ty, o.toX, o.toY) < MIN_SEP_PX * 0.85) return false;
    }
    return true;
  }

  function newLeg(m, now) {
    for (var tries = 0; tries < 6; tries++) {
      var tx = clamp(m.homeX + (Math.random() * 2 - 1) * 130, m.minX, m.maxX);
      var vRange = Math.min(28, m.maxY - m.minY); /* the wander is wide, not tall: a figure keeps its ground's heart */
      var ty = clamp(m.homeY + (Math.random() * 2 - 1) * vRange, m.minY, m.maxY);
      if (Math.abs(tx - m.x) + Math.abs(ty - m.y) < 24) continue;
      if (!groundIsClear(m, tx, ty)) continue;
      var d = dist(tx, ty, m.x, m.y);
      m.fromX = m.x; m.fromY = m.y;
      m.toX = tx; m.toY = ty;
      m.legMs = Math.max(1200, (d / SPEED_PX) * 1000);
      m.legAt = now;
      m.restMs = 0;
      return;
    }
    m.restMs = 1600 + Math.random() * 2200; /* crowded ground: wait, then try again */
  }

  /* The steering: two figures found nearer than the law allows
   * are eased apart — a resting one is sent a short leg away,
   * never past its own ground's bounds. */
  function steerApart(now) {
    for (var a = 0; a < movers.length; a++) {
      for (var b = a + 1; b < movers.length; b++) {
        var m = movers[a], o = movers[b];
        if (!m.placed || !o.placed) continue;
        var d = dist(m.x, m.y, o.x, o.y);
        if (d >= MIN_SEP_PX || d === 0) continue;
        var ux = (o.x - m.x) / d, uy = (o.y - m.y) / d;
        var push = (MIN_SEP_PX - d) / 2 + 2;
        if (m.restMs > 0 && !m.held) {
          m.toX = clamp(m.x - ux * push * 2, m.minX, m.maxX);
          m.toY = clamp(m.y - uy * push * 2, m.minY, m.maxY);
          m.fromX = m.x; m.fromY = m.y;
          m.legMs = Math.max(900, (dist(m.toX, m.toY, m.x, m.y) / SPEED_PX) * 1000);
          m.legAt = now; m.restMs = 0;
        }
        if (o.restMs > 0 && !o.held) {
          o.toX = clamp(o.x + ux * push * 2, o.minX, o.maxX);
          o.toY = clamp(o.y + uy * push * 2, o.minY, o.maxY);
          o.fromX = o.x; o.fromY = o.y;
          o.legMs = Math.max(900, (dist(o.toX, o.toY, o.x, o.y) / SPEED_PX) * 1000);
          o.legAt = now; o.restMs = 0;
        }
      }
    }
  }

  function smooth(t) { return t * t * (3 - 2 * t); }

  layoutStations(true);
  window.addEventListener("load", function () { layoutStations(false); });
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () { layoutStations(false); });
  }
  var resizeAt = null;
  window.addEventListener("resize", function () {
    if (resizeAt) clearTimeout(resizeAt);
    resizeAt = setTimeout(function () { layoutStations(false); }, 160);
  });

  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!reduce) {
    var last = null;
    var frame = function (ts) {
      if (last === null) last = ts;
      var now = ts;
      steerApart(now);
      movers.forEach(function (m) {
        if (!m.placed) return;
        if (m.held) { m.legAt += (now - last); return; }
        if (m.restMs > 0) {
          m.restMs -= (now - last);
          if (m.restMs <= 0) newLeg(m, now);
          return;
        }
        var t = (now - m.legAt) / m.legMs;
        if (t >= 1) {
          m.x = m.toX; m.y = m.toY;
          m.restMs = 2200 + Math.random() * 3400;
        } else {
          var e = smooth(t);
          m.x = m.fromX + (m.toX - m.fromX) * e;
          m.y = m.fromY + (m.toY - m.fromY) * e;
        }
        m.el.style.left = m.x + "px";
        m.el.style.top = m.y + "px";
      });
      last = now;
      if (!document.hidden) requestAnimationFrame(frame);
      else setTimeout(function () { requestAnimationFrame(frame); }, 500);
    };
    movers.forEach(function (m) {
      ["pointerenter", "focus"].forEach(function (ev) {
        m.el.addEventListener(ev, function () { m.held = true; });
      });
      ["pointerleave", "blur"].forEach(function (ev) {
        m.el.addEventListener(ev, function () { m.held = false; });
      });
    });
    requestAnimationFrame(frame);
  }

  /* ----------------------- the conversation -------------------- */

  var current = null;
  var lastButton = null;
  var memories = {};

  function loadScript(src) {
    return new Promise(function (resolve) {
      var s = document.createElement("script");
      s.src = src;
      s.onload = function () { resolve(true); };
      s.onerror = function () { resolve(false); };
      document.head.appendChild(s);
    });
  }
  var mindsReady = null;
  function ensureMinds() {
    if (!mindsReady) {
      mindsReady = Promise.all([
        window.DisplaySparksMind ? Promise.resolve(true) : loadScript("assets/js/display-sparks-mind.js"),
        window.HearthmindClassMinds ? Promise.resolve(true) : loadScript("assets/js/hearthmind-class-minds.js?v=20261213-1")
      ]).then(function (r) { return r[0] && r[1] && !!window.DisplaySparksMind && !!window.HearthmindClassMinds; });
    }
    return mindsReady;
  }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function renderBlocks(blocks) {
    sheetAnswer.textContent = "";
    blocks.forEach(function (b) {
      if (b.type === "items") {
        if (b.lead) sheetAnswer.appendChild(el("p", "engine-answer-line", b.lead));
        var ul = el("ul", "engine-answer-list");
        b.items.forEach(function (item) {
          var li = el("li");
          li.appendChild(el("strong", null, item.name));
          if (item.line) li.appendChild(el("span", null, " — " + item.line));
          ul.appendChild(li);
        });
        sheetAnswer.appendChild(ul);
      } else {
        sheetAnswer.appendChild(el("p", "engine-answer-line", b.text || ""));
      }
    });
  }

  function openConversation(student, btn) {
    current = student;
    lastButton = btn || null;
    var handle = handles[student.id];
    if (handle && typeof handle.delight === "function") handle.delight();
    buttons.forEach(function (b) { b.removeAttribute("data-active"); });
    if (btn) btn.setAttribute("data-active", "true");
    if (sheetFigure) {
      sheetFigure.textContent = "";
      var flat = flatFigure(student, 44);
      if (flat) sheetFigure.appendChild(flat);
    }
    if (sheetName) sheetName.textContent = student.name + " · " + student.epithet;
    if (sheetPurpose) sheetPurpose.textContent = student.purpose;
    if (sheetLine) sheetLine.textContent = student.line;
    if (sheetAnswer) sheetAnswer.textContent = "";
    if (sheetInput) {
      sheetInput.value = "";
      sheetInput.setAttribute("aria-label", "Ask " + student.name);
      sheetInput.placeholder = "Ask " + student.name + " about " + student.bench + "…";
    }
    if (backdrop) backdrop.hidden = false;
    if (sheet) sheet.hidden = false;
  }

  function closeConversation() {
    if (backdrop) backdrop.hidden = true;
    if (sheet) sheet.hidden = true;
    buttons.forEach(function (b) { b.removeAttribute("data-active"); });
    if (lastButton && typeof lastButton.focus === "function") lastButton.focus();
    current = null;
  }

  if (sheetClose) sheetClose.addEventListener("click", closeConversation);
  if (backdrop) backdrop.addEventListener("click", closeConversation);
  document.addEventListener("keydown", function (ev) {
    if (ev && ev.key === "Escape" && sheet && !sheet.hidden) closeConversation();
  });

  if (sheetForm) {
    sheetForm.addEventListener("submit", function (ev) {
      ev.preventDefault();
      if (!current) return;
      var student = current;
      var q = (sheetInput.value || "").trim();
      if (!q) {
        renderBlocks([{ type: "text", text: "Ask me in plain words about my bench's work, and I will look in my keeping." }]);
        return;
      }
      ensureMinds().then(function (ok) {
        if (!ok) {
          renderBlocks([{ type: "text", text: "My mind will not open on this page just now. My standing line above is my word as it stands in the record." }]);
          return;
        }
        var kb = window.HearthmindClassMinds.kbFor(student);
        if (!kb) {
          renderBlocks([{ type: "text", text: "My keeping will not open just now. My standing line above is my word as it stands in the record." }]);
          return;
        }
        var res = window.DisplaySparksMind.answer(kb, q, memories[student.id] || {});
        memories[student.id] = res.memory;
        renderBlocks(res.blocks);
      });
    });
  }
})();
