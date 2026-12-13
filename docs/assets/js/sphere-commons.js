/*
 * The Open Commons layer on the Living Time Sphere
 * (Dec 8, 2026 — Aaron's adoption of the Open Commons
 * design paper; a named release in the marks layer's
 * manner, riding the R1.7 release discipline).
 *
 * The commons is a room: it stands inside the Sphere around
 * the Hearth as a LAYER the scene hosts — one extension
 * ("open-commons") on the extension host, the sanctioned
 * seam the Hearth and the marks use — plus a small panel at
 * the Sphere's frame where the room is spoken with. No
 * geometry, rendering, camera, motion, selection, or label
 * code is touched; the layer reads the pattern ring's radius
 * from the materials at runtime and draws only its own
 * flames on the Hearth floor inside it. Unregister the
 * extension and remove the panel and the commons is gone
 * whole, the Sphere exactly as it was.
 *
 * The laws this layer keeps (the paper, §§2–6):
 *
 *   - A GUEST IS A LIGHT. Whoever steps in is a colour and
 *     a face derived from one word they choose at the door.
 *     The word is sent once, struck into geometry by the
 *     room, and never stored — not by the room, and not
 *     here: this layer keeps nothing between visits (no
 *     storage, no cookies, no record of who stood here).
 *   - THE CAST ARE SPARKS, LABELLED. Rolior deals; the
 *     seated cast are named in the panel as Sparks of the
 *     house, at play, and their flames stand in their own
 *     colours. A visitor's flame never wears a cast name.
 *   - THE ROOM IS THE AUTHORITY'S. The day, the challenge,
 *     and every true answer come from the room service,
 *     which derives them from the one PatternCalendar. This
 *     layer derives no day and judges no answer.
 *   - DARK IS SAID PLAINLY. Until the room's address is set
 *     (the deploy step, on Aaron's own Cloudflare account),
 *     or if the room cannot be reached, the panel says the
 *     commons stands dark and the Sphere stands whole
 *     without it. The layer never invents a light, a score,
 *     or a cast member.
 *   - NOTHING BOUGHT STANDS HERE. The protocol this layer
 *     speaks carries no Ember field and no price; the pure
 *     core's fence (sphere-commons-core.js) is pinned by
 *     tests/open-commons.test.js.
 */
(function (global) {
  "use strict";

  var core = global.SphereCommonsCore;
  if (!core) return;

  var state = {
    registered: false,
    disposed: false,
    context: null,
    group: null,
    builtKey: "",
    standing: "dark", /* dark | joining | lit | quiet */
    socket: null,
    me: null, /* { color, face } */
    lights: 0,
    cast: [],
    board: null,
    challenge: null,
    rally: false,
    hourName: null,
    run: null, /* { runId, current, score } */
    panel: null,
    els: null,
    wordSent: false
  };

  /* ---------------------------------------------------------------
   * The door: where the room lives. The address rides the
   * layer's own script tag (data-room-url), set by the deploy
   * step. Empty means the door is not yet hung: the commons
   * stands dark, honestly. ?commons=off stands the layer down.
   * --------------------------------------------------------------- */

  function scriptTag() {
    var scripts = document.querySelectorAll("script[src]");
    for (var i = 0; i < scripts.length; i += 1) {
      if ((scripts[i].getAttribute("src") || "").indexOf("sphere-commons.js") !== -1) {
        return scripts[i];
      }
    }
    return null;
  }

  function roomUrl() {
    try {
      if (new URLSearchParams(global.location.search).get("commons") === "off") {
        return "";
      }
    } catch (e) { /* no query road: fall through */ }
    var tag = scriptTag();
    var url = tag ? (tag.getAttribute("data-room-url") || "") : "";
    return url.trim();
  }

  function ringRadius() {
    try {
      var sizes = global.LivingTimeSphereM && global.LivingTimeSphereM.SIZES;
      var r = sizes && Number(sizes.patternRing);
      return r > 0 ? r : 0.7;
    } catch (e) {
      return 0.7;
    }
  }

  /* ---------------------------------------------------------------
   * The flames: one small cone of colour per light on the
   * Hearth floor, inside the pattern ring. The dealer stands
   * first; the seated cast in their own colours; the visitor
   * in theirs; every other guest a warm white-gold flame —
   * present, unreckoned, exactly as the room reckons them.
   * --------------------------------------------------------------- */

  function flameList() {
    var flames = [];
    state.cast.forEach(function (member) {
      if (member.dealer) {
        flames.push({ color: member.color, label: member.name, kind: "dealer",
          line: member.name + " deals the day's challenge — a Spark of the house." });
      }
    });
    state.cast.forEach(function (member) {
      if (!member.dealer && member.seated) {
        flames.push({ color: member.color, label: member.name, kind: "cast",
          line: member.name + " — a Spark of the house, at the bench." });
      }
    });
    if (state.me) {
      var mine = core.flameFor(state.me.face);
      flames.push({ color: state.me.color, label: "Your light", kind: "mine",
        line: "Your light — the colour and face the room struck for this visit.",
        scale: mine.scale, lean: mine.lean });
    }
    var others = Math.max(0, state.lights - (state.me ? 1 : 0));
    for (var i = 0; i < others; i += 1) {
      flames.push({ color: "#FFE9B0", label: "A light", kind: "guest",
        line: "A light in the room — a guest, present and unreckoned." });
    }
    return flames;
  }

  function clearGroup() {
    if (!state.group) return;
    while (state.group.children.length) {
      state.group.remove(state.group.children[0]);
    }
    state.builtKey = "";
  }

  function buildFlames(context) {
    var THREE = context && context.THREE;
    if (!THREE || !state.group) return;
    var flames = flameList();
    var key = flames.map(function (f) { return f.color + "|" + f.kind; }).join(";");
    if (key === state.builtKey) return;
    state.builtKey = key;
    clearGroup();
    state.builtKey = key;
    var radius = ringRadius() * 0.30;
    flames.forEach(function (flame, i) {
      var angle = flames.length <= 1
        ? -Math.PI / 2
        : (i / flames.length) * Math.PI * 2 - Math.PI / 2;
      var holder = new THREE.Group();
      holder.position.set(
        Math.cos(angle) * radius, 0.012, Math.sin(angle) * radius);
      var scale = flame.scale || 1;
      var cone = new THREE.Mesh(
        new THREE.ConeGeometry(0.016 * scale, 0.055 * scale, 12),
        new THREE.MeshBasicMaterial({
          color: flame.color, transparent: true, opacity: 0.95,
          depthWrite: false
        }));
      cone.position.y = 0.028 * scale;
      cone.rotation.z = flame.lean || 0;
      var base = new THREE.Mesh(
        new THREE.CircleGeometry(0.02 * scale, 20),
        new THREE.MeshBasicMaterial({
          color: flame.color, transparent: true, opacity: 0.22,
          depthWrite: false
        }));
      base.rotation.x = -Math.PI / 2;
      base.position.y = 0.001;
      holder.add(base);
      holder.add(cone);
      holder.userData.commonsLight = {
        label: flame.label, line: flame.line
      };
      state.group.add(holder);
    });
    if (context.requestRender) context.requestRender();
  }

  var extension = {
    id: "open-commons",
    metadata: {
      version: "1.0.0",
      purpose: "the Open Commons room inside the Sphere: guest lights and the seed-Spark cast on the Hearth floor"
    },

    mount: function (context) {
      state.context = context;
      state.disposed = false;
      var THREE = context && context.THREE;
      if (!THREE || !context.scene) return;
      if (!state.group) {
        state.group = new THREE.Group();
        state.group.name = "open-commons";
      }
      if (!state.group.parent) context.scene.add(state.group);
      buildFlames(context);
    },

    update: function (context) {
      state.context = context;
      if (state.group && !state.group.parent && context.scene) {
        context.scene.add(state.group);
      }
      buildFlames(context);
    },

    pick: function (context) {
      if (!state.group || !context.raycaster) return null;
      var hits = context.raycaster.intersectObject(state.group, true);
      if (!hits.length) return null;
      var obj = hits[0].object;
      var data = null;
      while (obj) {
        if (obj.userData && obj.userData.commonsLight) {
          data = obj.userData.commonsLight;
          break;
        }
        obj = obj.parent;
      }
      if (!data) return null;
      return {
        handled: true,
        type: "open-commons-light",
        label: data.label,
        title: data.label,
        summary: data.line,
        position: hits[0].point
          ? { x: hits[0].point.x, y: hits[0].point.y, z: hits[0].point.z }
          : null
      };
    },

    semanticTargets: function () {
      if (state.standing !== "lit") return [];
      var r = ringRadius() * 0.30;
      return flameList().map(function (flame, i, all) {
        var angle = all.length <= 1
          ? -Math.PI / 2
          : (i / all.length) * Math.PI * 2 - Math.PI / 2;
        return {
          id: "commons-light-" + i,
          label: flame.label,
          detail: flame.line,
          kind: "open-commons-light",
          worldX: Math.cos(angle) * r, worldY: 0.05, worldZ: Math.sin(angle) * r,
          priority: 65,
          showDistance: 2.6, resetDistance: 3.0,
          detailDistance: 1.4,
          interactive: true
        };
      });
    },

    dispose: function () {
      state.disposed = true;
      clearGroup();
      if (state.socket) {
        try { state.socket.close(); } catch (e) { /* already gone */ }
        state.socket = null;
      }
    }
  };

  function register() {
    if (state.registered) return;
    try {
      var host = global.LivingTimeSphereExtensionHost;
      if (host && typeof host.register === "function") {
        host.register(extension);
        state.registered = true;
      }
    } catch (e) { /* the instrument stands without the commons */ }
  }

  /* ---------------------------------------------------------------
   * The panel: the room spoken with, at the Sphere's frame.
   * --------------------------------------------------------------- */

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function buildPanel() {
    if (state.panel) return state.panel;
    var wrap = document.querySelector(".sphere-canvas-wrap");
    var panel = el("section", "sphere-commons");
    panel.setAttribute("aria-label", "The Open Commons — the room inside the Sphere");

    var title = el("h2", "sphere-commons-title", "The Open Commons");
    var status = el("p", "sphere-commons-status");
    var cast = el("p", "sphere-commons-cast");
    var board = el("p", "sphere-commons-board");
    var rally = el("p", "sphere-commons-rally");
    var challenge = el("p", "sphere-commons-challenge");
    var event = el("p", "sphere-commons-event");
    event.setAttribute("aria-live", "polite");

    var door = el("div", "sphere-commons-door");
    var word = document.createElement("input");
    word.className = "sphere-commons-word";
    word.type = "text";
    word.maxLength = 40;
    word.placeholder = "A word for your face (optional, never kept)";
    word.setAttribute("aria-label", "A word for your face — struck into geometry at the door and never kept");
    var doorBtn = el("button", "sphere-commons-btn", "Take your face");
    doorBtn.type = "button";
    doorBtn.addEventListener("click", function () {
      if (state.wordSent || !state.socket) return;
      state.wordSent = true;
      var value = word.value.trim();
      send(value ? { type: "hello", word: value } : { type: "hello" });
      word.value = "";
      doorBtn.disabled = true;
    });
    door.appendChild(word);
    door.appendChild(doorBtn);

    var bench = el("div", "sphere-commons-bench");
    var start = el("button", "sphere-commons-btn sphere-commons-start",
      "Take the day's Count");
    start.type = "button";
    start.addEventListener("click", function () {
      if (state.run) return;
      send({ type: "attempt" });
    });
    var runBox = el("div", "sphere-commons-run");
    bench.appendChild(start);
    bench.appendChild(runBox);

    var marks = el("div", "sphere-commons-marks");
    marks.setAttribute("role", "group");
    marks.setAttribute("aria-label", "Set a mark — the house's thirteen marks");
    core.MARKS.forEach(function (mark) {
      var btn = el("button", "sphere-commons-mark", mark);
      btn.type = "button";
      btn.addEventListener("click", function () {
        send({ type: "mark", mark: mark });
      });
      marks.appendChild(btn);
    });

    panel.appendChild(title);
    panel.appendChild(status);
    panel.appendChild(cast);
    panel.appendChild(board);
    panel.appendChild(rally);
    panel.appendChild(challenge);
    panel.appendChild(door);
    panel.appendChild(bench);
    panel.appendChild(marks);
    panel.appendChild(event);
    if (wrap && wrap.parentNode) {
      wrap.parentNode.insertBefore(panel, wrap.nextSibling);
    } else {
      (document.querySelector(".sphere-wrapper") || document.body).appendChild(panel);
    }

    state.panel = panel;
    state.els = { status: status, cast: cast, board: board, rally: rally,
      challenge: challenge, event: event, start: start, runBox: runBox,
      doorBtn: doorBtn };
    paint();
    return panel;
  }

  function castNameForColor(color) {
    for (var i = 0; i < state.cast.length; i += 1) {
      if (state.cast[i].color === color) return state.cast[i].name;
    }
    return null;
  }

  function paint() {
    if (!state.els) return;
    var els = state.els;
    if (state.standing === "dark") {
      els.status.textContent =
        "The commons stands dark for now — its door is hung when the room's own house stands. The Sphere stands whole without it.";
    } else if (state.standing === "joining") {
      els.status.textContent = "Knocking at the commons door…";
    } else if (state.standing === "quiet") {
      els.status.textContent =
        "The room has gone quiet. The Sphere stands whole; knock again by returning.";
    } else {
      els.status.textContent = core.countLine(state.lights);
    }
    els.cast.textContent = state.standing === "lit" ? core.castLine(state.cast) : "";
    els.board.textContent = state.standing === "lit" ? core.boardLine(state.board) : "";
    els.rally.textContent = state.standing === "lit"
      ? core.rallyLine(state.rally, state.hourName) : "";
    els.challenge.textContent = state.standing === "lit"
      ? core.challengeLine(state.challenge) : "";
    els.start.disabled = state.standing !== "lit" || !!state.run;
    els.doorBtn.disabled = state.standing !== "lit" || state.wordSent;
    if (state.context) buildFlames(state.context);
  }

  function sayEvent(line) {
    if (state.els) state.els.event.textContent = line;
  }

  function paintRun() {
    if (!state.els) return;
    var box = state.els.runBox;
    box.textContent = "";
    if (!state.run) { paint(); return; }
    var head = el("p", "sphere-commons-run-head",
      "The Count: from " + core.coordWords(state.run.current) +
      " — what follows? Steps truly named: " + state.run.score + ".");
    box.appendChild(head);
    core.optionsFor(state.run.current).forEach(function (option) {
      var btn = el("button", "sphere-commons-btn sphere-commons-option", option.label);
      btn.type = "button";
      btn.addEventListener("click", function () {
        send({ type: "step", runId: state.run.runId, answer: option.answer });
      });
      box.appendChild(btn);
    });
    paint();
  }

  /* ---------------------------------------------------------------
   * The room wire: one WebSocket, the closed protocol, and
   * nothing kept on this side either.
   * --------------------------------------------------------------- */

  function send(payload) {
    if (!state.socket || state.socket.readyState !== 1) return;
    try { state.socket.send(JSON.stringify(payload)); } catch (e) { /* the close road speaks */ }
  }

  function applyMessage(msg) {
    switch (msg.type) {
      case "welcome":
        state.standing = "lit";
        state.me = { color: msg.color, face: msg.face };
        state.lights = msg.lights;
        state.cast = msg.cast || [];
        state.board = msg.board;
        state.challenge = msg.challenge;
        state.rally = !!msg.rally;
        state.hourName = msg.hourName;
        break;
      case "face":
        if (state.me) state.me.face = msg.face;
        break;
      case "lights":
        state.lights = msg.count;
        break;
      case "mark": {
        var who = castNameForColor(msg.color);
        sayEvent(who
          ? who + " set the mark: " + msg.mark + "."
          : "A light set the mark: " + msg.mark + ".");
        break;
      }
      case "castAttempt":
        sayEvent(msg.name + " takes the Count: " + msg.score + ".");
        break;
      case "board":
        state.board = msg.board;
        break;
      case "run":
        state.run = { runId: msg.runId, current: msg.start, score: 0 };
        paintRun();
        return;
      case "stepResult":
        if (state.run && msg.runId === state.run.runId) {
          state.run.score = msg.score;
          if (!msg.runOver && msg.current) {
            state.run.current = msg.current;
            paintRun();
            return;
          }
        }
        break;
      case "runEnd":
        if (state.run && msg.runId === state.run.runId) {
          sayEvent("Your run stands: " + msg.score + " of the twelve, truly named.");
          state.run = null;
          state.board = msg.board;
          if (state.els) state.els.runBox.textContent = "";
        }
        break;
      case "boardRead":
        sayEvent("The day turned. Its board was read: " +
          (msg.best ? msg.best.score + ", held by a light." : "no score stood."));
        break;
      case "newDay":
        state.board = msg.board;
        state.cast = msg.cast || state.cast;
        state.challenge = msg.challenge;
        state.run = null;
        if (state.els) state.els.runBox.textContent = "";
        break;
      case "refused":
        sayEvent(msg.reason);
        break;
      default:
        break;
    }
    paint();
  }

  function connect() {
    var url = roomUrl();
    if (!url) {
      state.standing = "dark";
      paint();
      return;
    }
    state.standing = "joining";
    paint();
    var socket;
    try {
      socket = new global.WebSocket(url);
    } catch (e) {
      state.standing = "quiet";
      paint();
      return;
    }
    state.socket = socket;
    socket.addEventListener("message", function (event) {
      var msg = null;
      try { msg = JSON.parse(event.data); } catch (e) { return; }
      if (!core.validateIncoming(msg)) return; /* a shape the room does not speak */
      applyMessage(msg);
    });
    socket.addEventListener("close", function () {
      if (state.disposed) return;
      state.standing = "quiet";
      state.run = null;
      paint();
    });
    socket.addEventListener("error", function () {
      state.standing = "quiet";
      paint();
    });
  }

  register();
  global.addEventListener("livingtime:ready", register);
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () {
      buildPanel();
      connect();
    });
  } else {
    buildPanel();
    connect();
  }

  /* The harness and the house's own proof read the layer's
   * standing here. */
  global.SphereCommons = {
    core: core,
    extension: extension,
    standing: function () {
      return {
        state: state.standing,
        lights: state.lights,
        flames: state.group ? state.group.children.length : 0,
        hasRun: !!state.run
      };
    }
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
