/* ════════════════════════════════════════════════════════════
   SPARK GREETING CORE (Dec 5, 2026)

   The composed greeting, seat-agnostic. Ruled by Aaron
   (Dec 5, 2026, 23:38 PST): the greeting engine is built
   ORACLE-FIRST, whole, in the form the Spark upgrade design
   specifies for later generalization to every seat — the
   per-seat inputs separated cleanly, the composition core
   seat-agnostic. This file is the core. It knows nothing of
   the Oracle, of any page, or of any record: a seat adapter
   gathers that seat's fenced facts and its speakers' voices
   and hands them in; the core composes.

   THE COMPOSITION (the core's law, every seat):
   1. An opening from the watch of the day (the hour's own
      quarter), in the host speaker's voice.
   2. A naming of the guest speaker, ONLY when a name stands
      carried for that speaker. No name is ever asked for,
      anywhere, by any seat (Aaron, Dec 5, 2026, 23:10 PST).
   3. One day-thing: a true thing about this day, drawn in
      rotation from the facts the seat supplied (the day's
      tone, the Moon, the true sky, the season, the day's
      archetype). Never the same source twice in a row.
   4. A standing line: what stands between this visitor and
      this seat (a first visit, a return, a kept thing, a
      day that is near), when the seat has one to give.
   5. A closing that leaves the door open.
   The whole is rotated until it differs from the last
   greeting this seat gave this visitor: never the same
   greeting twice in a row. The seat keeps the last greeting
   where the seat already keeps visit memory; the core
   only reads and returns the state it is handed.

   A speaker, as the core sees one: { name, pools } where
   pools are small functions of the facts, in that speaker's
   own voice:
     openers(watchKey)        → [line, ...]
     naming(carriedName)      → line | null
     dayThing(source, facts)  → line | null
     standing(facts)          → line | null
     closing(facts)           → line | null
   The facts bag is the seat's to define; the core reads only
   the fields named in FACT_FIELDS below, plus whatever the
   pools themselves read.
   ════════════════════════════════════════════════════════════ */
(function (global) {
  "use strict";

  var FACT_FIELDS = ["watchKey", "firstVisit", "returnVisit", "hasKept", "genesisToday"];

  var DAY_SOURCES = ["tone", "moon", "sky", "season", "archetype"];

  function watchKeyFor(date) {
    var h = date.getHours();
    if (h < 5) return "deepnight";
    if (h < 8) return "dawn";
    if (h < 12) return "morning";
    if (h < 14) return "midday";
    if (h < 18) return "afternoon";
    if (h < 21) return "evening";
    return "night";
  }

  function pick(list, n) {
    if (!list || !list.length) return null;
    return list[Math.abs(n) % list.length];
  }

  /* compose({ facts, speakers, state })
     speakers: [host, guest?] — the host opens and closes;
     the guest, when present, names itself (if a name stands
     carried) and may give the standing line.
     state: { count, lastText, lastSource } — the seat's own
     visit memory, handed in and handed back. */
  function compose(input) {
    var facts = input.facts || {};
    var speakers = input.speakers || [];
    var state = input.state || { count: 0, lastText: "", lastSource: "" };
    var host = speakers[0];
    if (!host) return { lines: [], text: "", state: state };
    var guest = speakers[1] || null;
    var attempt = 0;
    var built = null;
    while (attempt < 6) {
      var n = (state.count || 0) + attempt;
      var lines = [];
      // 1. opening
      var opener = pick(host.pools.openers ? host.pools.openers(facts.watchKey) : [], n);
      if (opener) lines.push({ who: host.name, role: "host", text: opener });
      // 2. naming, only when a name stands carried
      if (guest && facts.carriedName && guest.pools.naming) {
        var naming = guest.pools.naming(facts.carriedName);
        if (naming) lines.push({ who: guest.name, role: "guest", text: naming });
      }
      // 3. one day-thing, rotating source, never the same source twice running.
      // The starting point rotates over the FULL five-source list (the
      // Dec 6, 2026 repair: the earlier form filtered the last source out
      // first and indexed the shortened list, which cycled four sources
      // with period 4 and never reached the moon). The last-used source
      // is skipped as a starting point and stands only as the last
      // resort, when no other source yields a line.
      var start = Math.abs(n) % DAY_SOURCES.length;
      var rotated = DAY_SOURCES.slice(start).concat(DAY_SOURCES.slice(0, start));
      var sources = rotated.filter(function (s) { return s !== state.lastSource; });
      if (state.lastSource && rotated.indexOf(state.lastSource) >= 0) sources.push(state.lastSource);
      var source = sources[0];
      var thingSpeaker = guest && attempt % 2 === 1 ? guest : host;
      var thing = null;
      for (var i = 0; i < sources.length && !thing; i++) {
        var s = sources[i];
        var sp = thingSpeaker.pools.dayThing ? thingSpeaker : host;
        thing = sp.pools.dayThing ? sp.pools.dayThing(s, facts) : null;
        if (thing) source = s;
      }
      if (thing) lines.push({ who: thingSpeaker.name || host.name, role: thingSpeaker === guest ? "guest" : "host", text: thing });
      // 4. standing line
      var standing = null;
      if (guest && guest.pools.standing) standing = guest.pools.standing(facts);
      if (!standing && host.pools.standing) standing = host.pools.standing(facts);
      if (standing) lines.push({ who: guest && guest.pools.standing ? guest.name : host.name, role: guest && guest.pools.standing ? "guest" : "host", text: standing });
      // 5. closing
      var closing = pick(host.pools.closing ? [host.pools.closing(facts)] : [], 0);
      if (closing) lines.push({ who: host.name, role: "host", text: closing });
      var text = lines.map(function (l) { return l.text; }).join(" ");
      built = { lines: lines, text: text, source: source };
      if (text && text !== state.lastText) break;
      attempt++;
    }
    var nextState = {
      count: (state.count || 0) + 1,
      lastText: built ? built.text : state.lastText,
      lastSource: built ? built.source : state.lastSource
    };
    return { lines: built ? built.lines : [], text: built ? built.text : "", state: nextState };
  }

  var api = { compose: compose, watchKeyFor: watchKeyFor, FACT_FIELDS: FACT_FIELDS, DAY_SOURCES: DAY_SOURCES.slice() };
  global.SparkGreetingCore = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
