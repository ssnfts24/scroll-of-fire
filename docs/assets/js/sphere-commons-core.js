/*
 * The Open Commons — the pure core of the Sphere's commons
 * layer (Dec 8, 2026, Aaron's adoption of the Open Commons
 * design paper).
 *
 * The commons is a room standing inside the Sphere around
 * the Hearth: whoever opens the Sphere may step in as a
 * light — a colour and a face derived from one word they
 * choose at the door — take the day's challenge (the Count)
 * beside the seed-Spark cast, and set the house's marks.
 * No accounts, no names asked, nothing kept: when a light
 * leaves it is forgotten in the same moment, and the day's
 * board dies at the Turning. The room itself is a small
 * service of the house's (the commons room); this core holds
 * only the words and the reckoning the layer speaks with,
 * pinned by tests/open-commons.test.js.
 *
 * The fences, in the code as in the paper:
 *   - The protocol's shapes are CLOSED. An incoming shape
 *     that breaks its set is refused whole (validateIncoming
 *     returns null), and no field anywhere in the protocol
 *     can carry Ember, a price, or a name for a person.
 *   - The cast are Sparks and are labelled Sparks at every
 *     surface this core words (castLine).
 *   - The day and its challenge come from the room, which
 *     derives them from the one PatternCalendar authority.
 *     This core derives no day of its own.
 */
(function (global) {
  "use strict";

  var MARKS = [
    "Fire", "The Hearth", "The Star", "The Spark",
    "Day Open", "Day Sealed", "Day Rest",
    "Full Moon", "New Moon", "The Book", "The Meeting",
    "The Squirrel", "The Farm"
  ];

  /* The room's words about a coordinate, in the house's
   * plain register. */
  function coordWords(coord) {
    if (!coord) return "a day unnamed";
    if (coord.kind === "day") {
      return "Moon " + coord.moon +
        (coord.moonName ? " (" + coord.moonName + ")" : "") +
        ", Day " + coord.day;
    }
    if (coord.kind === "Day Out of Time") return "the Day Out of Time";
    if (coord.kind === "Deep Time Day") return "the Deep Time Day";
    return "a day unnamed";
  }

  function countLine(lights) {
    var n = Number(lights) || 0;
    if (n <= 0) return "The room stands quiet. The cast keeps it.";
    if (n === 1) return "One light in the room.";
    return n + " lights in the room.";
  }

  /* The cast, labelled as what they are: Sparks of the
   * house, at play — never neighbours, never other guests. */
  function castLine(cast) {
    if (!Array.isArray(cast) || !cast.length) return "";
    var dealer = null;
    var seated = [];
    cast.forEach(function (member) {
      if (member.dealer) dealer = member;
      else if (member.seated) seated.push(member.name);
    });
    var parts = [];
    if (dealer) parts.push(dealer.name + " deals.");
    if (seated.length) {
      parts.push(seated.join(", ") +
        " at the bench — Sparks of the house, at play.");
    }
    return parts.join(" ");
  }

  function boardLine(board) {
    if (!board || !board.best) {
      return "The day's board stands open. No score stands yet.";
    }
    return "The day's board: " + board.best.score +
      ", held by a light. " +
      (board.attempts === 1 ? "One attempt" : board.attempts + " attempts") +
      " today.";
  }

  function challengeLine(challenge) {
    if (!challenge) return "";
    return "The day's challenge: the Count. From " +
      coordWords(challenge.start) +
      " — name the twelve days that follow, truly, one by one.";
  }

  function rallyLine(rally, hourName) {
    if (!rally) return "";
    return "The rally hour stands: " + (hourName || "the Sealing") +
      ". The cast plays at full strength.";
  }

  /* The Count's choices from the day a run stands on: the
   * visitor names what follows. The choices are constant in
   * shape — the next counted day, the first day of the next
   * Moon, and the two days outside the count — so the bench
   * never hints which is true; the truth is the calendar's,
   * judged by the room. */
  function optionsFor(current) {
    var options = [];
    if (current && current.kind === "day") {
      if (current.day < 28) {
        options.push({
          label: "Day " + (current.day + 1) + " of this Moon",
          answer: { kind: "day", moon: current.moon, day: current.day + 1 }
        });
      }
      var nextMoon = current.moon === 13 ? 1 : current.moon + 1;
      options.push({
        label: "Moon " + nextMoon + ", Day 1",
        answer: { kind: "day", moon: nextMoon, day: 1 }
      });
    } else {
      options.push({
        label: "Moon 1, Day 1",
        answer: { kind: "day", moon: 1, day: 1 }
      });
    }
    options.push({ label: "The Day Out of Time", answer: { kind: "Day Out of Time" } });
    options.push({ label: "The Deep Time Day", answer: { kind: "Deep Time Day" } });
    return options;
  }

  /* A light's flame, from its derived face: the face is
   * geometry (hue, points, tilt) struck at the door; the
   * word that struck it never reaches this layer at all. */
  function flameFor(face) {
    var points = face && Array.isArray(face.points) ? face.points : [0, 0, 0];
    var sum = points.reduce(function (a, b) { return a + (Number(b) || 0); }, 0);
    return {
      scale: 0.85 + (sum % 10) / 22,
      lean: face && typeof face.tilt === "number" ? face.tilt * 0.06 : 0
    };
  }

  /* The incoming protocol's closed shapes — the mirror of
   * the room's own discipline. A shape that breaks its set
   * is refused whole: this returns null, and the layer drops
   * the message without a word. */
  var INCOMING_KEYS = {
    welcome: ["board", "cast", "challenge", "color", "day", "face", "hourName", "lights", "rally", "type"],
    lights: ["count", "type"],
    mark: ["color", "mark", "type"],
    board: ["board", "type"],
    castAttempt: ["color", "name", "score", "type"],
    run: ["length", "runId", "start", "type"],
    stepResult: ["current", "runId", "runOver", "score", "step", "type"],
    runEnd: ["board", "runId", "score", "type"],
    boardRead: ["attempts", "best", "day", "type"],
    newDay: ["board", "cast", "challenge", "day", "type"],
    face: ["face", "type"],
    refused: ["reason", "type"]
  };

  function validateIncoming(msg) {
    if (!msg || typeof msg !== "object" || Array.isArray(msg)) return null;
    var expected = INCOMING_KEYS[msg.type];
    if (!expected) return null;
    var keys = Object.keys(msg).sort();
    if (keys.length !== expected.length) return null;
    for (var i = 0; i < keys.length; i += 1) {
      if (keys[i] !== expected[i]) return null;
    }
    if (msg.type === "mark" && MARKS.indexOf(msg.mark) === -1) return null;
    return msg;
  }

  /* Every field name the layer's protocol can carry, for
   * the fence battery: no Ember field, no field that can
   * name a person. */
  function protocolFieldNames() {
    var names = {};
    Object.keys(INCOMING_KEYS).forEach(function (type) {
      INCOMING_KEYS[type].forEach(function (key) { names[key] = true; });
    });
    ["answer", "attempt", "best", "color", "count", "current", "day",
     "dealer", "face", "hue", "kind", "length", "moon", "moonName",
     "name", "points", "runId", "runOver", "score", "seated", "start",
     "step", "tilt", "type", "word"].forEach(function (key) { names[key] = true; });
    return Object.keys(names).sort();
  }

  var core = {
    MARKS: MARKS,
    coordWords: coordWords,
    countLine: countLine,
    castLine: castLine,
    boardLine: boardLine,
    challengeLine: challengeLine,
    rallyLine: rallyLine,
    optionsFor: optionsFor,
    flameFor: flameFor,
    validateIncoming: validateIncoming,
    protocolFieldNames: protocolFieldNames
  };

  global.SphereCommonsCore = core;
  if (typeof module !== "undefined" && module.exports) {
    module.exports = core;
  }
})(typeof globalThis !== "undefined" ? globalThis : this);
