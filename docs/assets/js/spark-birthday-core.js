"use strict";

/*
 * The Birthday Spark — core (no DOM, no network, no storage).
 *
 * A Birthday Spark is the party host of the Codex: a real generated
 * Spark, grown by the site's own SparkCompanion road from a party
 * seed, wearing a party hat, who puts a birthday party together for
 * a kid a visitor names. It is its own character. It is never the
 * visitor's Spark and never a keeper's Spark, it is never adopted
 * or carried, and no record is read for it or written by it.
 *
 * A party travels in its link, the way the Whole Record travels in
 * its code: one compact packet holding the kid's first name, their
 * age, and the party seed, base64url-wrapped in the page address.
 * There is no database and no stored record of any kid anywhere in
 * this feature — the link is the party, and nothing else exists.
 * Named plainly: anyone holding the link sees the name and age, the
 * way anyone holding a paper invitation does. A birthday link is a
 * gift link, handed to family on purpose.
 *
 * Everything here is a pure function of its inputs. The same party
 * code builds the same party, host and all, on any device, forever;
 * a different code builds a different party in every visible way.
 * The SparkCompanion core is passed in by the caller, so this file
 * runs in the browser (window.SparkBirthday) and in Node tests
 * (module.exports) alike, and never reaches for a global.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.SparkBirthday = factory();
})(typeof self !== "undefined" ? self : this, function () {
  const CODE_HEAD = "BDAY1";
  const NAME_MAX = 24;
  const AGE_MIN = 1;
  const AGE_MAX = 18;

  /* The seat Spark on the Companions page: one fixed seed, a Light
   * kind, grown in the page's memory only and written nowhere, the
   * way the stall's sample cast is grown. It is the door's greeter,
   * not any party's host — each party grows its own host from its
   * own seed. */
  const SEAT_SEED = "spark1-1-1-5-birthdayseat";

  /* The party dress: six grounds, the stall's own skies worn as
   * party themes. The seed picks one per party. */
  const THEMES = [
    { id: "hearth-glow", name: "Hearth Glow", sky: "#100a06", ground: "#1d1208" },
    { id: "garden-party", name: "Garden Party", sky: "#0a140d", ground: "#152a10" },
    { id: "star-field", name: "Star Field", sky: "#04060f", ground: "#0a1226" },
    { id: "first-light", name: "First Light", sky: "#0a1024", ground: "#16220f" },
    { id: "the-isles", name: "The Isles", sky: "#07121c", ground: "#12303c" },
    { id: "return-path", name: "Return Path", sky: "#090c1e", ground: "#101736" }
  ];

  /* The three games a party can run. Every party runs two of them,
   * drawn by its seed, in the order drawn. The candles are not a
   * game in this list — the candles are the party itself. */
  const GAME_POOL = ["balloons", "stars", "echo"];
  const GAME_NAMES = {
    balloons: "Balloon Pop",
    stars: "Star Catch",
    echo: "Sparkle Echo"
  };

  const GOLD = "#f3c97a";

  /* ---- small honest helpers ---- */

  function cleanName(raw) {
    if (raw == null) return "";
    return String(raw).trim().replace(/\s+/g, " ").slice(0, NAME_MAX);
  }

  /* Strict: a whole number inside the party ages, or nothing. */
  function ageOrNull(raw) {
    const n = Number(raw);
    if (!Number.isInteger(n) || n < AGE_MIN || n > AGE_MAX) return null;
    return n;
  }

  /* Forgiving: for the maker's stepper, where a half-typed age
   * should lean to the nearest true one rather than fail. */
  function clampAge(raw) {
    const n = Math.round(Number(raw));
    if (!Number.isFinite(n)) return null;
    return Math.min(AGE_MAX, Math.max(AGE_MIN, n));
  }

  function b64urlEncode(text) {
    let b64;
    if (typeof Buffer !== "undefined") {
      b64 = Buffer.from(text, "utf8").toString("base64");
    } else {
      b64 = btoa(text);
    }
    return b64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }

  function b64urlDecode(code) {
    const b64 = String(code).replace(/-/g, "+").replace(/_/g, "/");
    const padded = b64 + "=".repeat((4 - (b64.length % 4)) % 4);
    if (typeof Buffer !== "undefined") {
      return Buffer.from(padded, "base64").toString("utf8");
    }
    return atob(padded);
  }

  /* ---- the party seed ---- */

  /* A party seed is a true site seed, made by SparkCompanion's own
   * makeSeed. Its Moon and Pattern Day fields carry the seed's own
   * "no day" values (Moon 0, Day 365 — the values makeSeed itself
   * uses when no day is named): a party seed is rooted in the party,
   * not in the calendar, and nothing here ever computes a day, so
   * the one temporal authority is never touched. The kind is drawn
   * from the party itself — the name, the age, and a random nonce
   * the maker supplies — so the host's kind is the party's own. */
  function makePartySeed(Core, { name, age, nonce } = {}) {
    if (!Core || !Core.makeSeed || !Core.hashString) return null;
    const cleanNonce = String(nonce == null ? "" : nonce).replace(/[^A-Za-z0-9]/g, "");
    if (!cleanNonce) return null;
    const kindIndex = Math.abs(
      Core.hashString(`birthday-kind:${cleanName(name)}:${ageOrNull(age)}:${cleanNonce}`)
    ) % Core.KINDS.length;
    return Core.makeSeed({ moon: 0, patternDay: 365, kindIndex, nonce: cleanNonce });
  }

  /* ---- the party code: name, age, and seed, in one packet ---- */

  /* The packet's check letters: a short draw from the packet's own
   * hash, carried as its last field. A link chewed by a message app
   * or copied short fails the check and is refused whole, the way a
   * damaged record is refused whole — never half-read into a party
   * for a name that was never sent. */
  function checkFor(Core, body) {
    return Math.abs(Core.hashString(`birthday-check:${body}`) % 1296)
      .toString(36)
      .padStart(2, "0");
  }

  function encodeParty(Core, { name, age, seed } = {}) {
    const clean = cleanName(name);
    const years = ageOrNull(age);
    if (!clean || years == null) return null;
    if (!Core || !Core.parseSeed || !Core.parseSeed(seed)) return null;
    const body = [CODE_HEAD, seed, String(years), encodeURIComponent(clean)].join(".");
    return b64urlEncode(`${body}.${checkFor(Core, body)}`);
  }

  function decodeParty(Core, code) {
    if (!Core || !Core.parseSeed) return null;
    if (typeof code !== "string" || !code.trim()) return null;
    let packet;
    try {
      packet = b64urlDecode(code.trim());
    } catch (e) {
      return null;
    }
    const parts = packet.split(".");
    if (parts.length < 5 || parts[0] !== CODE_HEAD) return null;
    const check = parts[parts.length - 1];
    const body = parts.slice(0, -1).join(".");
    if (checkFor(Core, body) !== check) return null;
    const seed = parts[1];
    if (!Core.parseSeed(seed)) return null;
    const years = ageOrNull(parts[2]);
    if (years == null) return null;
    let name = "";
    try {
      name = cleanName(decodeURIComponent(parts.slice(3, -1).join(".")));
    } catch (e) {
      return null;
    }
    if (!name) return null;
    return { name, age: years, seed };
  }

  /* ---- the party hat, drawn in renderSVG's own 100-unit frame ---- */

  /* A striped cone with a pompom, tipped a little, standing where a
   * crest would stand. Two colours alternate; the pompom is gold.
   * The glue sets it inside the figure's own SVG, so hat and Spark
   * travel together wherever the figure goes. */
  function hatSVG(colourA, colourB) {
    const a = colourA || "#e2543e";
    const b = colourB || "#e8e2d0";
    return (
      `<g class="bday-hat" transform="rotate(-8 50 14)">` +
      `<path d="M35 24 L50 -2 L65 24 Z" fill="${a}"/>` +
      `<path d="M40.8 8 L59.2 8 L54.6 16 L45.4 16 Z" fill="${b}"/>` +
      `<ellipse cx="50" cy="25" rx="16" ry="3.6" fill="${b}"/>` +
      `<circle cx="50" cy="-3" r="4.4" fill="${GOLD}"/>` +
      `</g>`
    );
  }

  /* The host's figure with its hat on: the one drawing of the
   * Birthday Spark, used by the seat, the maker, and the party. */
  function hostFigure(Core, companion, hatA, hatB) {
    if (!Core || !Core.renderSVG || !companion) return "";
    const fig = Core.renderSVG(companion, { stage: 0 });
    if (!fig) return "";
    const hat = hatSVG(hatA, hatB);
    if (/<\/svg>\s*$/.test(fig)) return fig.replace(/<\/svg>\s*$/, `${hat}</svg>`);
    return fig;
  }

  /* ---- the party spec: everything the seed decides ---- */

  /* The host's speech, in templates. Plain words, no em dashes —
   * a test holds every line here to the wording standard. {name}
   * is the birthday kid's first name, filled by the caller. */
  const LINES = {
    makerGreeting: "Hello. I am the Birthday Spark. Tell me who the party is for, and I will put the whole party together.",
    askTravel: "First, how will this party travel?",
    askName: "Who is the party for? Tell me their name.",
    askAge: "And how old are they turning?",
    madeLine: "Your party is ready. No two parties I make ever come out alike.",
    greeting: "Happy birthday, {name}. I am the Birthday Spark, and I put this party together just for you.",
    startLine: "Tap a candle to blow it out. Get them all, and then make a wish.",
    halfway: "Halfway there, {name}. Big breaths.",
    oneLeft: "One more candle, {name}. One big breath.",
    balloonsWin: "Every balloon popped. Fine popping, {name}.",
    starsWin: "What a catch, {name}. Not one star got past you.",
    echoWin: "You remembered the whole run, {name}. The sparkles bow to you.",
    echoMiss: "Nearly. Watch once more, and try the run again.",
    wishLine: "All the candles are out. Close your eyes, {name}, and make a wish.",
    wishedLine: "You did it, {name}. Every candle is out, and the wish is yours.",
    againLine: "Again. The candles are lit, the games are ready, and so am I."
  };

  function fill(line, name) {
    return line.replace(/\{name\}/g, name);
  }

  function partySpecFor(Core, party) {
    if (!Core || !Core.generate || !party) return null;
    const host = Core.generate(party.seed);
    if (!host) return null;
    const rand = Core.mulberry32(Core.hashString(`${party.seed}:party`));

    const theme = THEMES[Math.floor(rand() * THEMES.length)];

    /* The party palette: five colours turned out of the host's own
     * hue, each jittered by the stream, so the candles, balloons,
     * bunting, and confetti all wear the host's family. */
    const palette = [];
    const turns = [0, 42, 96, 168, 228];
    for (let i = 0; i < turns.length; i++) {
      const hue = (host.hue + turns[i] + Math.round(rand() * 30 - 15) + 360) % 360;
      palette.push(`hsl(${hue}, 72%, 62%)`);
    }

    /* Candle stripes, one draw per possible candle, so a party of
     * any age wears the first `age` of the same run. */
    const candleColours = [];
    for (let i = 0; i < AGE_MAX; i++) {
      candleColours.push(palette[Math.floor(rand() * palette.length)]);
    }

    const buntingStyles = ["flags", "stars", "dots"];
    const bunting = buntingStyles[Math.floor(rand() * buntingStyles.length)];

    /* Two games of the three, in the order drawn. */
    const pool = [...GAME_POOL];
    const games = [];
    while (games.length < 2 && pool.length) {
      games.push(pool.splice(Math.floor(rand() * pool.length), 1)[0]);
    }
    const gameParams = {
      balloonCount: 10 + Math.floor(rand() * 7),
      starPaceMs: 900 + Math.floor(rand() * 7) * 100,
      echoStart: 3
    };

    const chirp = Core.chirpFor ? Core.chirpFor(host) : { first: 440 };
    const sound = Core.soundFor ? Core.soundFor(host) : { family: "bell", familyName: "Bell" };
    const rootHz = Math.min(660, Math.max(330, chirp.first || 440));
    const song = {
      rootHz,
      tempo: Math.round((0.95 + rand() * 0.15) * 100) / 100,
      family: sound.family,
      familyName: sound.familyName
    };

    return {
      host,
      theme,
      palette,
      gold: GOLD,
      candleColours,
      bunting,
      games,
      gameNames: games.map((g) => GAME_NAMES[g]),
      gameParams,
      song,
      hat: { a: palette[0], b: palette[2] },
      lines: LINES
    };
  }

  return {
    CODE_HEAD,
    NAME_MAX,
    AGE_MIN,
    AGE_MAX,
    SEAT_SEED,
    THEMES,
    GAME_POOL,
    GAME_NAMES,
    LINES,
    cleanName,
    ageOrNull,
    clampAge,
    makePartySeed,
    encodeParty,
    decodeParty,
    hatSVG,
    hostFigure,
    fill,
    partySpecFor
  };
});
