"use strict";

/*
 * Spark companion — presence (browser glue).
 *
 * The meeting stands where a greeting belongs (Aaron, Nov 30,
 * 2026 — the Spark's manners): on the first page and on the
 * Sphere page, a first arrival meets the Spark — it introduces
 * itself by its seed-grown name, and one tap adopts it. A first
 * arrival anywhere else finds the same Spark waiting quietly
 * as an ember at the page's edge; one tap on the ember brings
 * the meeting, by the visitor's own act. "Not now" is
 * remembered on this device the same way. No form, no quiz
 * stands in front of the meeting.
 *
 * Once adopted it is guide as well as companion. On the
 * greeting pages it roams (shy or bold by temperament), rises
 * after the page's intro, greets beside itself, and goes back
 * to its seat. On every other page it keeps its seat: present,
 * named, its menu one tap away — it does not rise, roam, or
 * open its own speech uninvited. Where the device can, it
 * stands in 3D, grown from the same seed. Its record — today's
 * visit, the page seen, and practice days sealed where the
 * Life Atlas is already open — is kept on this device only, in
 * local storage. Nothing is sent anywhere.
 *
 * Today's coordinate comes from the canonical PatternCalendar;
 * if it is not on the page yet, the five calendar files load
 * from this script's folder. No protected file is touched.
 */
(function () {
  if (typeof window === "undefined" || typeof document === "undefined") return;
  const Core = window.SparkCompanion;
  if (!Core) return;

  const CALENDAR_FILES = [
    "calendar/pattern-calendar-version.js?v=20260722-4",
    "calendar/pattern-calendar-data.js?v=20260722-4",
    "calendar/pattern-calendar-format.js?v=20260722-4",
    "calendar/pattern-calendar-boundary.js?v=20260722-4",
    "calendar/pattern-calendar.js?v=20260722-4"
  ];

  function scriptBase() {
    const el = document.querySelector('script[src*="spark-presence.js"]');
    if (el && el.src) return el.src.split("spark-presence.js")[0];
    return "assets/js/";
  }

  /* The site's root, as an absolute address: this script's own
   * folder, two steps up. The Spark walks pages that live in
   * folders of their own — the Scroll Library under /scroll/,
   * the systems under /systems/ — and the doors the core names
   * for their are root pages ("moons.html", the Sphere, their own
   * companions page). Resolved from a folder page, a bare name
   * lands on a gate that does not exist (/scroll/moons.html —
   * the broken gate Aaron found, Nov 19, 2026). So every door
   * they offer is resolved here, in the glue: a bare name the
   * guide knows as a root page is taken to the root; anything
   * else — a page's own relative link, a sibling page — is
   * left exactly as it stands. */
  function siteRoot() {
    const base = scriptBase();
    return base.endsWith("assets/js/") ? base.slice(0, -"assets/js/".length) : base;
  }

  function doorHref(href) {
    if (!href || typeof href !== "string") return href;
    const clean = href.split("#")[0].split("?")[0];
    if (/^[a-z0-9-]+\.html$/i.test(clean) && Core.PAGE_GUIDE && Core.PAGE_GUIDE[clean]) {
      return siteRoot() + clean + href.slice(clean.length);
    }
    return href;
  }

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = src;
      s.onload = resolve;
      s.onerror = reject;
      document.head.appendChild(s);
    });
  }

  /* The widened birth profile, worn at this seat (Dec 7,
   * 2026, the Oracle standard): spark-birth.js lazy-loads in
   * start(); every drawing here hands the profile in. Until
   * it stands, birthFor() yields null and every drawing
   * stands byte-identical, as before the widening. */
  let birthReady = null;
  function ensureBirth() {
    if (window.SparkBirth) return Promise.resolve(true);
    if (!birthReady) {
      birthReady = loadScript(scriptBase() + "spark-birth.js?v=20261207-1")
        .then(() => !!window.SparkBirth)
        .catch(() => false);
    }
    return birthReady;
  }
  function birthFor(companion) {
    try {
      return window.SparkBirth && companion
        ? window.SparkBirth.birthFor(companion.seed, Core) : null;
    } catch { return null; }
  }

  async function ensureCalendar() {
    if (window.PatternCalendar) return true;
    const base = scriptBase();
    try {
      for (const file of CALENDAR_FILES) await loadScript(base + file);
    } catch {
      return false;
    }
    return !!window.PatternCalendar;
  }

  /* The Spark's day is the page's day (pass 8 — Aaron's phone,
   * Nov 26, 2026: at 20:20 in Los Angeles the TODAY panel read
   * Pattern Day 224 while the Spark offered 225). The page's own
   * panels resolve today through the canonical calendar in the
   * device's timezone at a midnight boundary (home-telling.js).
   * Unpinned, the cursor defaults to the Observatory's sunset
   * boundary and the calendar's bare default zone is UTC —
   * either road rolls the Spark's day forward hours before the
   * page's day turns. Both roads are pinned here: the device's
   * zone, at midnight, the way the page reads it. */
  function todayCoordinate() {
    let timeZone = "UTC";
    try { timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"; } catch { /* UTC stands */ }
    if (window.SOFTemporalCursor && typeof window.SOFTemporalCursor.resolvePosition === "function") {
      try {
        const pos = window.SOFTemporalCursor.resolvePosition(new Date(), { timeZone, boundaryMode: "sunset" });
        if (pos) return pos;
      } catch {
        /* fall through to the calendar itself */
      }
    }
    if (window.PatternCalendar) {
      return window.PatternCalendar.fromCivilDate({ date: new Date(), timeZone, boundaryMode: "sunset" });
    }
    return null;
  }

  /* The figure's growth, from the Whole Record this device
   * holds for this Spark (Spark Visual Standard §5, the site
   * sweep): read through the whole record module's own road,
   * the way the hearth window reads it. Any failure along the
   * road — no module, no stored record, a record that will
   * not parse — gives the born growth: the figure stands at
   * the honest Ember stage rather than borrowing a stage from
   * this browser's local counts. Derived at drawing time,
   * stored nowhere. */
  function storedVisualGrowth(record, today) {
    const seed = record ? record.seed : null;
    const patternDayNow = today ? today.dayOfPatternYear : null;
    try {
      const W = window.SparkWholeRecord;
      if (!W || typeof W.readStored !== "function" || typeof W.parse !== "function") {
        return Core.visualGrowthFor({ whole: null, seed, patternDayNow });
      }
      const text = W.readStored(window.localStorage);
      const whole = text ? W.parse(text, Core) : null;
      return Core.visualGrowthFor({ whole, seed, patternDayNow });
    } catch {
      return Core.visualGrowthFor({ whole: null, seed, patternDayNow });
    }
  }

  /* The Whole Record itself, parsed through the module's
   * own road — the movement stage's ground (Character
   * Growth, Stage 2): the core reads the stage from the
   * record, so the record itself is what is handed over.
   * Any failure along the road gives null, and the movement
   * reads its born stage from that, never a guess. */
  function storedWholeRecord(record) {
    try {
      const W = window.SparkWholeRecord;
      if (!W || typeof W.readStored !== "function" || typeof W.parse !== "function") return null;
      const text = W.readStored(window.localStorage);
      return text ? W.parse(text, Core) : null;
    } catch {
      return null;
    }
  }

  /* The figure's dress, from the same Whole Record: what
   * the record says this Spark wears — its wardrobe, its
   * dressing — stands on the figure here too (the
   * attachment law, Dec 21, 2026: what a keeper's Spark has
   * attached on their account shows on the web Spark too,
   * as it does in the apps). Read through the whole record
   * module's own road and gated by the core's own gate
   * (this Spark's record, whole); any failure along the
   * road leaves the Spark standing as it was. Derived at
   * drawing time, stored nowhere. */
  function storedDress(record) {
    try {
      const W = window.SparkWholeRecord;
      if (!W || typeof W.readStored !== "function" || typeof W.parse !== "function"
          || typeof Core.dressFor !== "function") return null;
      const text = W.readStored(window.localStorage);
      const whole = text ? W.parse(text, Core) : null;
      return Core.dressFor({ whole, seed: record ? record.seed : null });
    } catch {
      return null;
    }
  }

  function readRecord() {
    try {
      const raw = window.localStorage.getItem(Core.STORAGE_KEY);
      if (!raw) return null;
      const record = JSON.parse(raw);
      if (!record || !Core.parseSeed(record.seed)) return null;
      return record;
    } catch {
      return null;
    }
  }

  /* The Mint Rule (Aaron, Nov 25, 2026): a Spark is minted
   * once — when one stands, no new one is introduced, and an
   * update never loses the one who stands. Inside the
   * Spark. Living Day app the record's home is the app's
   * native store and this page's local storage is only its
   * mirror, which settles after the page's own scripts have
   * started; a room that greeted on its mirror alone once
   * introduced a second Spark over the one standing at home.
   * So before any meeting is offered, ask the app's bridge
   * what stands at home: a Spark standing there is this
   * page's Spark. On the open web there is no bridge, and
   * this reads nothing and changes nothing. */
  function readBridgedRecord() {
    try {
      const b = window.LivingPhoneNative;
      if (!b || typeof b.sparkRecordJson !== "function") return null;
      const raw = b.sparkRecordJson();
      if (!raw) return null;
      const record = JSON.parse(raw);
      return record && Core.parseSeed(record.seed) ? record : null;
    } catch {
      return null;
    }
  }

  /* The home-first settle (the Mint Rule, aboard the app):
   * a mirror that holds a Spark is not proof that Spark
   * still stands — Aaron's phone showed his retired Spark
   * still greeted by name in one room after its successor
   * had come home. So a record read from the mirror is
   * settled against home before it is presented: a
   * different seed at home settles the mirror down from
   * home (only the mirror's copy is replaced; the
   * set-aside record at home is untouched) and home's
   * Spark is presented; the seed home names as let go
   * clears the mirror, never presented; same seed, or no
   * bridge (the open web), leaves the grown record. The
   * same settle, mirrored, guards the companions page,
   * the agent seat, and the Sphere's two Spark faces. */
  function settleFromHome(record) {
    if (!record) return record;
    const home = readBridgedRecord();
    if (home) {
      if (home.seed === record.seed) return record;
      writeRecord(home);
      return home;
    }
    try {
      const b = window.LivingPhoneNative;
      const gone = b && typeof b.sparkLetGoSeed === "function"
        ? b.sparkLetGoSeed() : "";
      if (gone && gone === record.seed) {
        try { window.localStorage.removeItem(Core.STORAGE_KEY); } catch { /* the read still stands */ }
        return null;
      }
    } catch { /* the mirror read stands */ }
    return record;
  }

  /* An adoption made in a room inside the app is handed home
   * in the same breath, through the same door the rooms use —
   * the bridge accepts it because no Spark stands at home
   * (the meeting is only offered once that is proven). */
  function handRecordUp(record) {
    try {
      const b = window.LivingPhoneNative;
      if (!b || typeof b.sparkRecordFromWeb !== "function") return;
      b.sparkRecordFromWeb(JSON.stringify(record));
    } catch {
      /* the room's settle hands it up at the next opening */
    }
  }

  function writeRecord(record) {
    try {
      window.localStorage.setItem(Core.STORAGE_KEY, JSON.stringify(record));
    } catch {
      /* storage full or blocked: the Spark simply rests */
    }
  }

  /* The waiting Spark: a seed kept on the device after the pop-up
   * has been shown once, so "Not now" is remembered and the same
   * Spark — not a new stranger — waits at the edge as an ember. */
  function readPending() {
    try {
      const seed = window.localStorage.getItem(Core.PENDING_KEY);
      return seed && Core.parseSeed(seed) ? seed : null;
    } catch {
      return null;
    }
  }

  function writePending(seed) {
    try {
      window.localStorage.setItem(Core.PENDING_KEY, seed);
    } catch {
      /* the meeting simply comes again next time */
    }
  }

  function clearPending() {
    try {
      window.localStorage.removeItem(Core.PENDING_KEY);
    } catch {
      /* nothing to clear */
    }
  }

  /* The arrival word (Aaron, Nov 30, 2026): when the Ask
   * leads a journey, spark-intro.js leaves one note in the
   * session under this key, and the seat here speaks the
   * landing once on arrival. The journey was the keeper's
   * own act, so the word is lawful wherever the seat
   * stands; it is not a greeting, and it never repeats:
   * spent on reading, stale in two minutes, silent, as ever.
   *
   * THE GUIDING (House App Standard §9; the One Massive
   * Update's website strike, Dec 24, 2026): the note carries
   * THE PLACE ONLY — page and path, no line. The landing is
   * checked before it is spoken, and spoken by this side,
   * the side that receives it: before the presence renders,
   * the note is read, the guiding core is loaded beside the
   * knowledge, and SparkGuiding.landingLineFor checks the
   * landing (this page is the place named; the note is
   * fresh; the place stands in the knowledge THIS side
   * holds) and composes the line from the place's own name
   * and telling. An unchecked landing is never spoken: the
   * note is spent either way, and silence stands where the
   * sender's words used to. Before this strike the note
   * carried the sender's composed line and this seat spoke
   * it after checking only the page and the freshness. */
  const ARRIVAL_KEY = "sof.spark.arrival.v1";
  let landingLine = null;
  function peekArrivalNote() {
    try {
      const raw = window.sessionStorage.getItem(ARRIVAL_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }
  function spendArrivalNote() {
    try { window.sessionStorage.removeItem(ARRIVAL_KEY); } catch { /* rests */ }
  }
  let guidingLoad = null;
  function ensureGuiding() {
    if (window.SparkGuiding && window.SparkKnowledge) return Promise.resolve(true);
    if (!guidingLoad) {
      guidingLoad = (async () => {
        try {
          if (!window.SparkKnowledge) await loadScript(scriptBase() + "spark-knowledge.js?v=20261130-1");
          if (!window.SparkGuiding) await loadScript(scriptBase() + "spark-guiding.js?v=20261224-1");
          return !!(window.SparkGuiding && window.SparkKnowledge);
        } catch {
          return false;
        }
      })();
    }
    return guidingLoad;
  }
  /* The receiving, whole: read the note, check the landing
   * on this side, compose the line — or stand silent. The
   * note is spent whatever the check finds, so an unchecked
   * word can never linger into a later page and be spoken
   * there. Called by the visit's opening, before the
   * presence renders; readArrivalLine below only ever hands
   * back what this check composed. */
  async function receiveArrival() {
    const note = peekArrivalNote();
    if (!note) return;
    landingLine = null;
    try {
      if (await ensureGuiding()) {
        landingLine = window.SparkGuiding.landingLineFor({
          note,
          herePage: pageKey(),
          places: window.SparkKnowledge.places,
          now: Date.now()
        });
      }
    } catch { landingLine = null; }
    spendArrivalNote();
  }
  function readArrivalLine() {
    return landingLine;
  }
  /* The sending, for the Doors below: a tap on a door is a
   * led journey like any other, so it leaves the note in
   * the guiding core's shape (place only), struck by
   * SparkGuiding.noteFor when the core stands and in its
   * exact mirrored shape when it does not — the two pinned
   * together by test, the house convention. */
  function leaveArrivalNote(path) {
    try {
      const G = window.SparkGuiding;
      const note = G && typeof G.noteFor === "function"
        ? G.noteFor({ href: path, at: Date.now() })
        : (typeof path === "string" && path.endsWith(".html")
            ? { page: path.split("/").pop(), path, at: Date.now() }
            : null);
      if (!note) return;
      window.sessionStorage.setItem(ARRIVAL_KEY, JSON.stringify(note));
    } catch { /* the door still opens; the word rests */ }
  }

  function civilToday() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }

  /* The Spark that would be met today: its kind leaned by the
   * day's own coordinate, the way the companions page leans it
   * before any answers are given. The questions there may flavour
   * a meeting held on that page; they never gate this one. */
  /* Seat law: no stand-in presents as a keeper's Spark, and the
   * keeper's own Spark is never dealt to a stranger. The seed-name
   * pool is small (a few hundred names per kind), so a stranger's
   * candidate CAN be dealt the keeper's Spark's own seed name by
   * chance — on Dec 18, 2026 a fresh visitor profile was greeted
   * by a candidate named Luor, Aaron's Spark's name. The mint
   * below re-draws the nonce while the candidate carries a
   * reserved name. This touches only the stranger's pending seed:
   * no standing record's seed, name, or derivation is altered —
   * a keeper's own Spark keeps its name exactly as its seed
   * speaks it. */
  const RESERVED_CANDIDATE_NAMES = ["Luor"];
  function makePendingSeed(today) {
    const kindIndex = Core.resolveKindIndex({
      moon: today ? today.moon : null,
      patternDay: today ? today.dayOfPatternYear : null,
      answers: []
    });
    const mint = () => Core.makeSeed({
      moon: today ? today.moon : null,
      patternDay: today ? today.dayOfPatternYear : null,
      kindIndex,
      nonce: Core.randomNonce()
    });
    let seed = mint();
    for (let draw = 0; draw < 8; draw += 1) {
      const candidate = Core.generate(seed);
      if (!candidate || !RESERVED_CANDIDATE_NAMES.includes(candidate.name)) break;
      seed = mint();
    }
    return seed;
  }

  /* The site's own doors: pages open with a living entry
   * (.le-overlay) or a page opening (.lpo-overlay) first. While
   * either is up it owns the screen — the Spark waits for it to
   * lift before speaking, and a tap spent lifting it is never
   * counted as a tap on the page beneath. */
  const OPENING_SELECTOR = ".le-overlay, .lpo-overlay";
  function openingUp() {
    return !!document.querySelector(OPENING_SELECTOR);
  }

  /* The homepage keeps a fixed path rail along the bottom on
   * small screens. The Spark's furniture — the meeting card, the
   * ember, the walker — lifts clear of it, measured from the rail
   * itself rather than guessed, and only where the rail truly
   * sits at the bottom of the screen. */
  function bottomLift() {
    const rail = document.querySelector(".le-rail");
    if (!rail) return 0;
    const rect = rail.getBoundingClientRect();
    const atBottom = Math.abs(rect.bottom - window.innerHeight) <= 2;
    return atBottom && rect.height > 0 ? Math.ceil(rect.height) + 8 : 0;
  }

  function liftClear(host) {
    const lift = bottomLift();
    if (lift > 0) host.style.bottom = `${12 + lift}px`;
  }

  /* A tap reaction: the wiggle class lands, plays, and is taken
   * back off, so the Spark's ordinary breathing resumes. */
  function react(el) {
    el.classList.remove("is-reacting");
    void el.offsetWidth;
    el.classList.add("is-reacting");
    window.setTimeout(() => el.classList.remove("is-reacting"), 500);
  }

  function pageKey() {
    const path = window.location.pathname.replace(/\/+$/, "");
    const last = path.split("/").pop() || "index.html";
    return last === "" ? "index.html" : last;
  }

  /* The greeting pages (Aaron, Nov 30, 2026): the first page,
   * after its intro, and the Sphere page — where the Spark's
   * seat is the Sphere's own centre, so there it comes from
   * the Sphere itself to greet, and goes back to its place on
   * the Sphere. The account door carries its own guide (the
   * walk in spark-account-walk.js), and Companions is the
   * Spark's home ground, where the page itself is the meeting;
   * neither rides this script's greeting. Everywhere else the
   * Spark keeps its seat and does not rise uninvited. */
  const GREETING_PAGES = new Set(["index.html", "living-time-sphere.html"]);
  function greetingPage() {
    return GREETING_PAGES.has(pageKey());
  }

  /* Practice days, read from the Life Atlas when this page already
   * has it open. The Spark keeps no practice store of its own. */
  async function sensePractice(record) {
    const repo = window.CodexLifeAtlasRepository;
    if (!repo || typeof repo.query !== "function") return record;
    try {
      const sessions = await repo.query({ subtype: "practice-session" });
      let next = record;
      for (const s of Array.isArray(sessions) ? sessions : []) {
        const day = s && s.temporal && s.temporal.patternDay;
        if (Number.isInteger(day) && day >= 1 && day <= 364) {
          next = Core.recordPractice(next, { patternDay: day });
        }
      }
      return next;
    } catch {
      return record;
    }
  }

  /* The record state's rows, from the core's panel data: their
   * face, both names and which is which, its kind and
   * character, its growth, the days together, and what it has
   * noticed — observed labeled observed, inferred labeled
   * inferred, never merged. Built with text nodes throughout:
   * nothing the record holds is ever treated as markup. Kept
   * compact on purpose — short rows, so the whole record
   * stands in the panel at phone size. */
  function buildRecordRows(container, record, companion, today) {
    const data = Core.panelFor({ record, companion, today });
    /* The face stands at the Whole Record's growth stage —
     * the figure answers to the record (Visual Standard §5),
     * while the Stage row below keeps the local ladder's own
     * words. When a record stands, its own row says so, so
     * face and words never tell two stories. */
    const visual = storedVisualGrowth(record, today);
    container.innerHTML = "";
    const face = document.createElement("div");
    face.className = "spark-panel-face";
    face.innerHTML = Core.renderSVG(companion, {
      stage: visual.stage,
      revealed: Core.revealsFor({ record, companion }).revealed,
      wrap: Core.wrapFor(record),
      birth: birthFor(companion),
      dress: storedDress(record)
    });
    container.appendChild(face);
    const row = (label, value) => {
      const p = document.createElement("p");
      p.className = "spark-panel-row";
      const b = document.createElement("strong");
      b.textContent = label;
      p.appendChild(b);
      p.appendChild(document.createTextNode(` ${value}`));
      container.appendChild(p);
    };
    row("Answers to:", data.name);
    if (data.seedName && data.seedName !== data.name) row("Seed name:", data.seedName);
    row("Kind:", `${data.kindName} — ${data.temperament}, ${data.trait}`);
    const herSound = Core.soundFor(companion);
    if (herSound) row("Sound:", `${herSound.familyName} — theirs alone.`);
    /* Their living voice, stage 1: the growth their record has
     * reached, stated with its basis in the same plain rows. */
    if (Core.livingVoiceIdentityFor && Core.livingVoiceGrowthFor) {
      const livingIdentity = Core.livingVoiceIdentityFor(companion);
      const livingGrowth = Core.livingVoiceGrowthFor({ record, companion });
      if (livingIdentity && livingGrowth) {
        row(
          "Voice:",
          `${livingGrowth.name} — a ${livingIdentity.familyName.toLowerCase()} motif; ` +
            `${livingGrowth.daysTogether} day${livingGrowth.daysTogether === 1 ? "" : "s"} together · ` +
            `${livingGrowth.practiceDays} practice day${livingGrowth.practiceDays === 1 ? "" : "s"}.`
        );
      }
    }
    /* Their rarity, counted from their own draws — the standing
     * first, then each notable trait with its odds, then the
     * marks birth and life gave them. Facts, plainly kept. */
    if (data.rarity) {
      row("Standing:", `${data.rarity.tierName} — about 1 in ${data.rarity.oneInText}, counted from their draws.`);
      for (const trait of data.rarity.traits) row("Notable:", trait.line);
      for (const special of data.rarity.specials) row("Birth & life:", special.line);
    }
    const prog = Core.progressOf(record, companion);
    row(
      "Stage:",
      prog.next
        ? `${data.stageName} · ${data.points} points · ${prog.toGo} to ${prog.next}`
        : `${data.stageName} · fully grown`
    );
    /* The figure's own standing, from its Whole Record — the
     * measure every surface shares (Visual Standard §5),
     * stated with its counts so the face above never tells a
     * story the words don't. Only when a record stands. */
    if (visual.recordStands) {
      const count = (n, one, many) => `${n} ${n === 1 ? one : many}`;
      row(
        "Record:",
        `${visual.stageName} — growth ${visual.score} from its Whole Record: ` +
          `${count(visual.emberEntries, "ember entry", "ember entries")} · ` +
          `${count(visual.cardsHeld, "card", "cards")} · ` +
          `${count(visual.honours, "honour", "honours")} · ` +
          `${count(visual.moonsLived, "moon", "moons")} lived`
      );
    }
    row("Together:", `${data.daysTogether} day${data.daysTogether === 1 ? "" : "s"}`);
    if (data.mood) row("Mood:", data.mood.line);
    if (data.play) {
      const bits = [];
      if (data.play.tricksKnown > 0) bits.push(`Tricks ${data.play.tricksKnown} of ${data.play.tricksTotal}`);
      if (data.play.bestChase > 0) bits.push(`best chase ${data.play.bestChase}`);
      if (data.play.echoBest > 0) bits.push(`best echo round ${data.play.echoBest}`);
      if (data.play.pets > 0) bits.push(`${data.play.pets} pets`);
      if (bits.length) row("Play:", bits.join(" · "));
    }
    if (data.care) row("Bond:", `${data.care.bond} · ${data.care.warmth}`);
    for (const notice of data.notices.slice(0, 3)) {
      const p = document.createElement("p");
      p.className = "spark-panel-row spark-panel-notice";
      const tag = document.createElement("span");
      tag.className = `spark-notice-kind is-${notice.kind}`;
      tag.textContent = notice.kind === "observed" ? "Observed" : "Inferred";
      p.appendChild(tag);
      p.appendChild(document.createTextNode(" "));
      if (notice.href) {
        const a = document.createElement("a");
        a.href = doorHref(notice.href);
        a.textContent = notice.text;
        p.appendChild(a);
      } else {
        p.appendChild(document.createTextNode(notice.text));
      }
      container.appendChild(p);
    }
  }
  /* Aaron's menu rule (Nov 25, 2026): the panel may open
   * itself ONCE per visit — to say it is here — and never
   * again from page to page. The once is kept in session
   * storage: within a visit it never re-pops; a new visit may
   * be greeted once more. Blocked storage reads as un-popped. */
  /* The greeting memory: which pages have greeted this visit,
   * kept as a list under the menu rule's own key. Aaron's menu
   * rule (Nov 25, 2026) bounded the self-opening to once per
   * visit; his manners (Nov 30, 2026) bound it per page — at
   * most one greeting per page per visit, and only on the
   * greeting pages at all. */
  const MENU_POP_KEY = "sof.spark.menuPopped";
  function greetedPages() {
    try {
      const raw = JSON.parse(window.sessionStorage.getItem(MENU_POP_KEY) || "null");
      return Array.isArray(raw) ? raw : [];
    } catch {
      return [];
    }
  }
  function menuPopped() {
    return greetedPages().includes(pageKey());
  }
  function markMenuPopped() {
    try {
      const pages = greetedPages();
      if (!pages.includes(pageKey())) {
        pages.push(pageKey());
        window.sessionStorage.setItem(MENU_POP_KEY, JSON.stringify(pages));
      }
    } catch {
      /* storage blocked: nothing kept, nothing broken */
    }
  }

  function renderPresence(record, companion, today, arrival, growthLine, grew, store) {
    /* A journey the keeper asked the Spark to lead ends
     * here: its arrival word, if one was left for this page,
     * is read once (and spent) before anything else speaks. */
    const journeyLine = readArrivalLine();
    let journeyShown = false;
    /* The figure stands at its Whole Record's growth stage —
     * the same stage the apps draw (Visual Standard §5). The
     * local faithfulness ladder still speaks for the voice,
     * the panel's stage words, and the growth lines, as it
     * always has; the LOOK answers to the record alone. */
    const visual = storedVisualGrowth(record, today);
    /* And it wears what its record says it wears — the
     * dress is read once here and answered to at every
     * drawing in this presence. */
    const dress = storedDress(record);
    /* Arriving somewhere new — or just adopted — the Spark speaks
     * as a guide with a memory: today's coordinate first, then the
     * thread it remembers, then a fitting next door. The rest of
     * the time its standing suggestion, drawn from the record,
     * waits behind a tap. */
    const guide = arrival
      ? Core.arrivalGuideFor({ record, companion, today, page: pageKey() })
      : Core.guidanceFor({
          record,
          companion,
          todayPatternDay: today ? today.dayOfPatternYear : null
        });

    const displayName = Core.displayName(record, companion);
    const host = document.createElement("div");
    host.className = "spark-presence";
    const walker = document.createElement("div");
    walker.className = "spark-walker";
    liftClear(walker);
    /* Its own shape, from its seed: how big it stands, how it
     * moves — and growth you can see, each stage standing a
     * little larger than the last. The walking strip itself stays
     * pointer-events: none; only the button takes taps. */
    if (companion.shape) {
      walker.dataset.gait = companion.shape.gait;
      const grownSize = companion.shape.size * (1 + visual.stage * 0.07);
      walker.style.setProperty("--spark-size", String(Math.round(grownSize * 100) / 100));
    }
    /* Its manner, from the same measures as its figure (the
     * behavioural unification, Dec 21, 2026): the life in
     * spark-companion.css runs at this Spark's settled tempo —
     * its seed's :visual tempo pulled toward 1.00 by its
     * growth, the measure Sparkfellow's stage lives at — with
     * its own twinkle period, and (Stage 2, below) its own
     * movement character. The panel lives inside the walker,
     * so the face there keeps the same tempo and motion. Any
     * failure along the read leaves the standing rates and
     * the generic bob. */
    try {
      const character = typeof Core.visualCharacterFor === "function"
        ? Core.visualCharacterFor(companion.seed) : null;
      if (character) {
        const tempo = typeof Core.settledTempoFor === "function"
          ? Core.settledTempoFor(character, visual) : character.tempoFactor;
        walker.style.setProperty("--spark-tempo", String(Math.round(tempo * 1000) / 1000));
        walker.style.setProperty("--spark-twinkle", String(Math.round(character.twinklePeriodMs) / 1000) + "s");
      }
      /* Its movement character, from the same seed and the
       * same record (Spark Character Growth, Stage 2,
       * Dec 30, 2026): the seed's :movement account, played
       * at the stage its Whole Record has earned. The
       * measures seat as custom properties on the walker —
       * the bob's period and depth, the hover's height, the
       * drift's reach — and the manners as data attributes:
       * the dodge and its side, the settle, the roam's own
       * idle, the approach factor and its stand-off, the
       * dodge's easing. spark-companion.css plays the
       * measures; the roam reads the manners from the
       * walker it walks. The panel lives inside the walker,
       * so the face there keeps the same motion. The cured
       * standings stand untouched: the size measure, the
       * seat above the box — this seats character, not
       * place. Any failure along the read leaves the
       * standing generic choreography. */
      const movement = typeof Core.movementFor === "function"
        ? Core.movementFor(companion.seed) : null;
      if (movement && typeof Core.playedMovementFor === "function") {
        const stageName = typeof Core.movementStageFor === "function"
          ? Core.movementStageFor({
              whole: storedWholeRecord(record),
              seed: companion.seed,
              patternDayNow: today ? today.dayOfPatternYear : null,
              record,
              companion
            })
          : "Ember";
        const played = Core.playedMovementFor(movement, stageName);
        if (played) {
          walker.style.setProperty("--spark-bob-period", String(played.bobPeriod) + "s");
          walker.style.setProperty("--spark-bob-depth", String(played.bobDepth) + "px");
          walker.style.setProperty("--spark-hover", String(played.hoverHeight) + "px");
          walker.style.setProperty("--spark-drift", String(played.driftReach));
          walker.dataset.sparkMoveStage = played.stage;
          walker.dataset.sparkMoveDodge = played.dodge;
          walker.dataset.sparkMoveSide = played.side;
          walker.dataset.sparkMoveSettle = played.settle;
          walker.dataset.sparkMoveIdle = played.idle;
          walker.dataset.sparkMoveApproach = String(played.approachFactor);
          walker.dataset.sparkMoveCloseness = String(played.approachCloseness);
          walker.dataset.sparkMoveEase = String(played.dodgeEase);
          if (played.startleHop) walker.dataset.sparkMoveStartle = "hop";
        }
      }
      /* The birth temper's idle motion keeps its own
       * ground — the stage seats (the big portrait reads
       * data-spark-idle where it is built). The walker's
       * rest is the roam's ground, and the roam's idle is
       * the :movement draw seated just above (Stage 2's
       * seating names which surface reads which, so
       * nothing standing is silently overridden). Where no
       * movement account stands, the temper idle seats on
       * the walker as it always has. */
      if (!movement) {
        const birthProfile = birthFor(companion);
        const idle = birthProfile && birthProfile.temper ? birthProfile.temper.idleMotion : null;
        if (idle) walker.dataset.sparkIdle = idle;
      }
    } catch { /* the standing manner holds */ }
    host.appendChild(walker);
    walker.innerHTML =
      `<div class="spark-presence-bubble" hidden>` +
      `<div class="spark-panel">` +
      `<p class="spark-panel-line" aria-live="polite"><strong class="spark-panel-who"></strong> <span class="spark-panel-text"></span></p>` +
      `<p class="spark-panel-coord"></p>` +
      `<div class="spark-panel-rows"></div>` +
      `<div class="spark-panel-talk" hidden></div>` +
      `<div class="spark-panel-choices" role="group" aria-label="What we can do together" hidden></div>` +
      `</div></div>` +
      `<button type="button" class="spark-presence-button" aria-expanded="false">` +
      `<span class="spark-presence-art">${Core.renderSVG(companion, { stage: visual.stage, revealed: Core.revealsFor({ record, companion }).revealed, wrap: Core.wrapFor(record), birth: birthFor(companion), dress })}</span>` +
      `<span class="spark-presence-name"></span></button>`;
    host.querySelector(".spark-presence-button").setAttribute(
      "aria-label",
      `Your Spark, ${displayName} — tap to open my menu`
    );
    host.querySelector(".spark-presence-name").textContent = displayName;
    host.querySelector(".spark-panel-who").textContent = displayName;
    host.querySelector(".spark-panel-coord").textContent = Core.coordinateLineFor(today);
    /* The moon they are under, from the same canonical position
     * that counts their day: its name flavors their greeting, and
     * its element lends its hue family to their light — their
     * glow, never their seed-grown colours, which stay theirs. */
    const moonElement =
      today && today.moon != null && window.PatternCalendarData && Array.isArray(window.PatternCalendarData.moons)
        ? (window.PatternCalendarData.moons[today.moon - 1] || {}).element || null
        : null;
    const moonTemper = Core.moonTemperFor({ today, element: moonElement });
    if (moonTemper) {
      walker.style.setProperty("--spark-moon-hue", String(moonTemper.hue));
      walker.dataset.moonElement = moonTemper.element || "";
    }

    /* ---- v3: the care life and the real guide ---- */
    const getRecord = () => (store ? store.get() : record);
    /* v6: what just happened, kept only in this page's memory —
     * the fresh facts their mood is derived from. Nothing here is
     * stored; the record keeps the counts, the page keeps the
     * glow of the moment. */
    const recent = { pettedAt: 0, playedAt: 0, learnedAt: 0, wonAt: 0 };
    function refreshMood() {
      const now = Date.now();
      const mood = Core.moodFor({
        record: getRecord(),
        companion,
        todayPatternDay: today ? today.dayOfPatternYear : null,
        hour: new Date().getHours(),
        recent: {
          petted: now - recent.pettedAt < 120000,
          played: now - recent.playedAt < 120000,
          learned: now - recent.learnedAt < 180000,
          won: now - recent.wonAt < 180000
        }
      });
      walker.dataset.mood = mood.id;
      const artEl = host.querySelector(".spark-presence-art");
      if (artEl) {
        artEl.classList.remove("is-mood-proud", "is-mood-bright", "is-mood-sleepy", "is-mood-calm", "is-mood-curious");
        artEl.classList.add(`is-mood-${mood.id}`);
      }
      return mood;
    }
    /* Every write passes through here — care, play, the trail —
     * so a trick learned by any of them is announced exactly
     * once, by this one path: the diff is taken from the counts
     * themselves, the announcement is kept in the record, and
     * no second path can repeat it. */
    const setRecord = (next) => {
      const fresh = Core.learnedBetween({ before: getRecord(), after: next, companion });
      if (fresh.length) next = Core.markTricksKnown(next, fresh);
      /* Their reveals ride the same one path as their tricks: a
       * detail that has arrived since the last write is news
       * exactly once — marked in the record as told, announced
       * gently, and their face is drawn again wearing it. */
      const arrived = Core.newRevealsBetween({ before: getRecord(), after: next, companion });
      if (arrived.length) next = Core.markRevealsSeen(next, arrived);
      if (store) store.set(next);
      writeRecord(next);
      refreshPanel();
      refreshMood();
      if (fresh.length) announceLearned(fresh);
      if (arrived.length) announceReveals(arrived);
    };
    /* Their greeting's extra note, once their voice has flowered:
     * the flourish stands last on their reveal schedule, and
     * until it arrives their greeting is the plain two notes it
     * has always been. */
    const flourishNote = () =>
      Core.revealsFor({ record: getRecord(), companion }).revealed.includes("flourish")
        ? Core.flourishFor(companion)
        : null;
    /* The detail they wear right now, for every drawing of
     * them on this page — read off the record, never kept
     * anywhere else. */
    const revealedNow = () => Core.revealsFor({ record: getRecord(), companion }).revealed;
    /* When the record changes under an open panel, the one
     * state that shows record facts — the record itself — is
     * drawn again. The conversation keeps its line and its
     * talk; nothing is yanked away mid-use. */
    function refreshPanel() {
      if (bubble.hasAttribute("hidden")) return;
      if (panelState === "record") {
        if (doorsOpen) showDoors();
        else showRecord(false);
      }
    }

    /* ---- the panel (v9 — the makeover, Aaron, Dec 12, 2026) ----
     * A tap on the Spark opens ONE conversation, and nothing
     * else. Gone is the grid of little boxes that used to
     * click up — Talk, Play, Care, Tricks, Game, Today,
     * Guide, and the More grid behind them — redone whole
     * under his law: everything about it purposeful. What
     * stands now: their one line at the top, the day's
     * coordinate in small type under it, the talk itself
     * standing open (the seat's own surface — asking was
     * never meant to hide behind a box), and a few plain
     * choices, each a word with its purpose stated in one
     * line under it. The walks and the world-asking the old
     * dock and Talk box used to reach live here as choices;
     * the record stands behind "About me". A state replaces
     * the state before it — nothing scrolls, nothing is
     * hunted for, and the keeper's taps are never echoed
     * back as a transcript. Their line is spoken by their
     * voice box under the same gating as always; the words
     * themselves come from the record and the page, framed
     * in their temperament's voice (Core.convoLineFor),
     * never invented beyond them. */
    const lineText = host.querySelector(".spark-panel-text");
    const coordEl = host.querySelector(".spark-panel-coord");
    const rowsEl = host.querySelector(".spark-panel-rows");
    const talkEl = host.querySelector(".spark-panel-talk");
    const choicesEl = host.querySelector(".spark-panel-choices");
    let panelState = "closed";
    /* Whether the record shape currently shows the Doors
     * (the Spark-led menu) rather than the record itself. */
    let doorsOpen = false;
    let growthShown = false;
    /* The one door the day itself offers — their question's
     * door, or the trail's next step — computed when the
     * conversation first opens and kept while it stands. */
    let standingDoor = null;
    let talkMounted = false;
    const fillName = (text) => String(text || "").replaceAll("{name}", displayName);
    const beatLine = (beat) => fillName(Core.convoLineFor({ companion, beat }));
    /* Their one line: the text swaps in place, and their voice
     * box sounds it under its own gating (tap-armed, Voice
     * switch, Sounds mute) — a line they open by themselves
     * before any tap stays silent, as it always has. */
    function panelSay(text, opts = {}) {
      if (text == null) return;
      lineText.textContent = text;
      if (!opts.silent) vocalize(text, opts.context || "line");
    }
    function renderRows(rows, buildRows) {
      rowsEl.innerHTML = "";
      for (const r of rows || []) {
        const p = document.createElement("p");
        p.className = "spark-panel-row";
        if (r.label) {
          const b = document.createElement("strong");
          b.textContent = r.label;
          p.appendChild(b);
          p.appendChild(document.createTextNode(` ${r.value || ""}`));
        } else {
          p.textContent = r.text || "";
        }
        rowsEl.appendChild(p);
      }
      if (buildRows) buildRows(rowsEl);
    }
    /* A choice: a plain word, and under it one line saying
     * what it is for. Descriptors are data; renderChoices
     * builds the buttons, so every choice is drawn the same
     * honest way — a word a thumb can hit, its purpose in
     * plain sight. Since Dec 13, 2026 a choice may also
     * carry one mark of the house signary (a small drawing
     * from docs/assets/signary), named in the data as its
     * path inside the set: warmth, never noise — one mark
     * per choice, and the words still carry the meaning. */
    function signaryUrl(sign) {
      return siteRoot() + "assets/signary/" + sign;
    }
    function choiceBtn(label, purpose, go, cls, sign) {
      return { label, purpose, go, cls, sign };
    }
    function renderChoices(choices) {
      choicesEl.innerHTML = "";
      if (!choices || !choices.length) {
        choicesEl.setAttribute("hidden", "");
        return;
      }
      choicesEl.removeAttribute("hidden");
      for (const c of choices) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = c.cls ? `spark-panel-choice ${c.cls}` : "spark-panel-choice";
        if (c.sign) {
          const im = document.createElement("img");
          im.className = "spark-panel-choice-sign";
          im.src = signaryUrl(c.sign);
          im.alt = "";
          im.setAttribute("aria-hidden", "true");
          im.loading = "lazy";
          btn.appendChild(im);
        }
        const lb = document.createElement("span");
        lb.className = "spark-panel-choice-label";
        lb.textContent = c.label;
        btn.appendChild(lb);
        if (c.purpose) {
          const pp = document.createElement("span");
          pp.className = "spark-panel-choice-purpose";
          pp.textContent = c.purpose;
          btn.appendChild(pp);
        }
        btn.addEventListener("click", () => {
          /* The keeper has taken the panel: the arrival timer
           * that would fold their opening away must never fold
           * a panel mid-use. */
          if (arrivalTimer) {
            window.clearTimeout(arrivalTimer);
            arrivalTimer = null;
          }
          c.go();
        });
        choicesEl.appendChild(btn);
      }
    }
    /* The talk, standing in the conversation (Aaron's menu
     * rule, kept): the seat's own surface — log, asking,
     * keeper mind, every fence — is hosted into this panel;
     * only where it stands has changed. It mounts once, the
     * first time the conversation opens, and stays mounted
     * behind the record swap. If the seat has not woken here
     * yet, the panel says so plainly rather than faking a
     * talk surface. */
    function ensureTalk() {
      if (talkMounted) return;
      talkMounted = true;
      const seat = window.SparkAgentSeat;
      if (seat && typeof seat.openTalkIn === "function" && seat.openTalkIn(talkEl)) return;
      const p = document.createElement("p");
      p.className = "spark-panel-row";
      p.textContent = "My talk seat is still waking on this page. Give it a breath, then tap me again.";
      talkEl.appendChild(p);
    }
    /* The conversation's standing choices, each with its
     * purpose in one line. The day's own door stands first
     * when one stands; the quiet promise — the keeper's own
     * standing word about their sounds, releasable only
     * here — stands last, in the shape its state is in. */
    function convoChoices() {
      const out = [];
      if (standingDoor) {
        out.push(choiceBtn(standingDoor.label, "The one thing I would show you today.", standingDoor.go, "spark-panel-choice-door", "symbols/pattern-day.svg"));
      }
      out.push(choiceBtn("Show me around", "A short walk of this page, led by me.", () => {
        const intro = window.SparkIntro;
        if (!intro) {
          panelSay("My walks are still waking on this page. Give it a breath, then ask me again.");
          return;
        }
        closeBubble();
        if (pageKey() === "index.html") intro.start();
        else intro.startPageTour();
      }, null, "signals/look-here.svg"));
      out.push(choiceBtn("Ask about my world", "Your day, your cards, the days you've sealed. Or name a place here, and I'll take you to it.", () => {
        const intro = window.SparkIntro;
        if (!intro || typeof intro.ask !== "function") {
          panelSay("That part of me is still waking on this page. Give it a breath, then ask me again.");
          return;
        }
        closeBubble();
        intro.ask();
      }, null, "symbols/place-road.svg"));
      out.push(choiceBtn("The Whole House", "Every door of the house, in four companies. Tap one and I'll take you.", () => showDoors(), "spark-panel-choice-doors", "signs/the-wheel.svg"));
      out.push(choiceBtn("About me", "Who I am, and how we stand.", () => showRecord(true), null, "signs/the-eye.svg"));
      out.push(choiceBtn("Hear my voice", "One line, spoken aloud, in the voice my seed grew.", () => {
        const growth = Core.livingVoiceGrowthFor
          ? Core.livingVoiceGrowthFor({ record: getRecord(), companion })
          : null;
        panelSay(growth ? `This is my voice — ${growth.name.toLowerCase()}.` : "This is my voice.", { context: "hold" });
      }, "spark-panel-choice-voice", "signals/listen.svg"));
      if (Core.wrapFor(getRecord()) === 1) {
        out.push(choiceBtn("Lift my wrap off", "The flame wrap is an outer layer; under it I stand as I was born.", () => doWrapToggle(), "spark-panel-choice-wrap", "emoji/flame-friend.svg"));
      } else {
        out.push(choiceBtn("Wrap me again", "The same flame, drawn from the same seed, worn again.", () => doWrapToggle(), "spark-panel-choice-wrap", "emoji/flame-friend.svg"));
      }
      if (livingLegacyQuiet()) {
        out.push(choiceBtn("Release the quiet promise", "You switched my sounds off once; this lets them sound again.", () => {
          try {
            localStorage.removeItem(SOUND_KEY);
            localStorage.removeItem(VOICE_KEY);
          } catch { /* storage blocked: the promise simply stands */ }
          showConvo("The promise is released. My voice can sound again.", { context: "hold" });
        }, "spark-panel-choice-promise", "signals/open.svg"));
      } else {
        out.push(choiceBtn("Keep a quiet promise", "My sounds rest until you release them here.", () => {
          try {
            localStorage.setItem(SOUND_KEY, "off");
          } catch { /* storage blocked: nothing is kept */ }
          showConvo("Kept. My sounds rest until you release the promise here.");
        }, "spark-panel-choice-promise", "signals/sealed.svg"));
      }
      return out;
    }
    /* The panel's three shapes, and only three: a greeting
     * (their line alone — what an arrival or an announcement
     * shows), the conversation (their line, the talk standing
     * open, the choices), and the record (their facts, and
     * the one way back). */
    function showPanel(state, opts = {}) {
      panelState = state;
      /* The conversation dims the page behind it (Dec 13,
       * 2026): while the talk or the record stands open, the
       * host carries is-conversation and the page rests under
       * a scrim, so no page words ever bleed through the
       * panel. A greeting alone never dims the page. */
      host.classList.toggle("is-conversation", state === "talk" || state === "record");
      if (opts.line != null) panelSay(opts.line, opts);
      coordEl.style.display = opts.coord ? "" : "none";
      renderRows(opts.rows, opts.buildRows);
      if (state === "talk") {
        talkEl.removeAttribute("hidden");
        ensureTalk();
        renderChoices(convoChoices());
      } else if (state === "record") {
        talkEl.setAttribute("hidden", "");
        renderChoices([
          choiceBtn("Back to our talk", "The conversation, where it stood.", () => showConvo(beatLine("next")), null, "signals/go.svg")
        ]);
      } else {
        talkEl.setAttribute("hidden", "");
        renderChoices([]);
      }
    }
    function showConvo(line, opts = {}) {
      showPanel("talk", { line, coord: true, rows: opts.rows || [], context: opts.context });
    }
    function showGreeting(line, opts = {}) {
      showPanel("greeting", { line, coord: true, context: opts.context });
    }
    /* ---- their voice box ----
     * Their voice is their own, grown from their seed. Device
     * speech synthesis (a generic robot) and the v7-v9 formant
     * box (Core.voiceBoxFor, Core.vocalPlanFor) were both
     * removed whole - Aaron named both as machine
     * imitation. They now answer in a chirp-phrase
     * (Core.phraseFor): a young Spark chirps once, a Kindled
     * Spark answers in two notes, a Bearer sings a short melodic
     * phrase from their own scale at their chirp root - a
     * question lifting at its end, a statement settling home.
     * Round tones in their sound family (bell, hum, pluck,
     * blip), peaking at about 0.055 through the master. Their
     * words stand in text, whole; the phrase is their sound
     * over them.
     * Fences: the Voice switch rests quiet until the keeper
     * turns it on (kept on this device); talk is armed by a
     * tap, never sounded uninvited; they sound their own lines
     * only, never the keeper's answers; each new line stills
     * the one before; closing the talk stills them; the Sounds
     * switch silences them too. No samples, no network,
     * nothing recorded, nothing sent anywhere. */
    /* Stage 1 living voice (Nov 19, 2026): the phrase becomes
     * a living layer. Their signature motif is derived in the
     * core (Core.livingVoicePlanFor) from the voice they already
     * had; how much of it they can say is computed from their
     * record - growth stage, days together, kept practices.
     * States: Waiting before a greeting, Awake when greeted,
     * Nightwatch softer after 22:00, Resting in still mode,
     * Away while the tab is hidden. Two honest exceptions: the
     * device's own silent mode stays sovereign over every sound
     * this page makes, and a quiet choice stored by the earlier
     * build (either old switch off) is honoured as a kept
     * promise - the living voice does not override a keeper's
     * earlier word. */
    let voiceArmed = false;
    let voiceRun = 0;
    let voiceMaster = null;
    const voiceSources = new Set();
    function livingStill() {
      try {
        if (document.documentElement.classList.contains("sof-reduced-motion")) return true;
        return Boolean(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
      } catch {
        return false;
      }
    }
    function livingLegacyQuiet() {
      try {
        return localStorage.getItem(SOUND_KEY) === "off" || localStorage.getItem(VOICE_KEY) === "off";
      } catch {
        return false;
      }
    }
    function livingPlan(context, text) {
      if (!Core || typeof Core.livingVoicePlanFor !== "function") return null;
      return Core.livingVoicePlanFor({
        companion,
        record: getRecord(),
        context: context || "line",
        text: text || "",
        hour: new Date().getHours(),
        greeted: voiceArmed,
        still: livingStill(),
        hidden: document.hidden,
        legacyQuiet: livingLegacyQuiet()
      });
    }
    function stopVoice() {
      voiceRun += 1;
      for (const src of voiceSources) {
        try {
          src.stop();
        } catch {
          /* already still */
        }
      }
      voiceSources.clear();
      if (voiceMaster) {
        try {
          voiceMaster.disconnect();
        } catch {
          /* already gone */
        }
        voiceMaster = null;
      }
    }
    /* A tracked source: everything they start is kept here so
     * stopVoice can still it, and it lets go of itself when
     * spent. */
    function voiceSource(node) {
      voiceSources.add(node);
      node.onended = () => voiceSources.delete(node);
      return node;
    }
    /* A soft envelope: in over the attack, held a breath, out
     * by the syllable's end — no hard edges anywhere. */
    function softEnv(ctx, peak, at, dur, attack) {
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, at);
      g.gain.exponentialRampToValueAtTime(peak, at + attack);
      g.gain.setValueAtTime(peak, at + Math.max(attack, dur - 0.04));
      g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
      return g;
    }
    /* One note of their chirp-phrase, sung in their family.
     * Aaron's word (Nov 19, 2026): not a robot, not formants
     * shaped like speech - a character's chirp. Each note is a
     * round tone that sweeps up into its pitch, follows the
     * note's own small glide (a question's last note lifts, a
     * statement's settles), and is gone quickly. Their family
     * colours them: bell - a sine stack with a soft inharmonic
     * ring; hum - their warm default, sine and triangle with
     * vibrato on longer notes; pluck - a triangle tapped like
     * wood; blip - a droplet through a soft lowpass. A handful
     * of nodes per note, all stopped when spent. */
    /* Their vibrato, on syllables long enough to hold one: a
     * slow, small waver, theirs by seed, on the fundamental. */
    function addVibrato(ctx, box, osc, f0, at, dur) {
      if (dur < 0.12 || !box.vibratoDepth) return;
      const lfo = voiceSource(ctx.createOscillator());
      lfo.type = "sine";
      lfo.frequency.value = box.vibratoRate || 5;
      const depth = ctx.createGain();
      depth.gain.value = f0 * box.vibratoDepth;
      lfo.connect(depth);
      depth.connect(osc.frequency);
      lfo.start(at);
      lfo.stop(at + dur + 0.05);
    }
    function singSyllable(ctx, out, box, note, at) {
      const dur = note.dur;
      const fam = box.family || "hum";
      const f0 = note.f0;
      const glideTo = Math.max(40, f0 * (note.glide || 1));
      /* The chirp: every note arrives from a little below
       * its pitch, swept up in the first few dozen
       * milliseconds — the gesture that makes a tone read
       * as a small creature's call, not a synthesizer's
       * held note. */
      const chirpIn = (osc, from) => {
        osc.frequency.setValueAtTime(Math.max(40, f0 * from), at);
        osc.frequency.exponentialRampToValueAtTime(f0, at + 0.045);
        if (glideTo !== f0) osc.frequency.exponentialRampToValueAtTime(glideTo, at + dur);
      };
      if (fam === "bell") {
        const g = softEnv(ctx, 0.1, at, dur + 0.12 * (box.decay || 1), 0.008);
        for (const [ratio, level] of [[1, 1], [2, 0.38], [2.99, 0.13]]) {
          const osc = voiceSource(ctx.createOscillator());
          osc.type = "sine";
          if (ratio === 1) chirpIn(osc, 0.93);
          else osc.frequency.value = f0 * ratio;
          const og = ctx.createGain();
          og.gain.value = level;
          osc.connect(og);
          og.connect(g);
          if (ratio === 1) addVibrato(ctx, box, osc, f0, at, dur);
          osc.start(at);
          osc.stop(at + dur + 0.2);
        }
        g.connect(out);
      } else if (fam === "pluck") {
        const osc = voiceSource(ctx.createOscillator());
        osc.type = "triangle";
        chirpIn(osc, 0.96);
        const lp = ctx.createBiquadFilter();
        lp.type = "lowpass";
        lp.frequency.value = 2600 * (box.brightness || 1);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, at);
        g.gain.exponentialRampToValueAtTime(0.11, at + 0.006);
        g.gain.exponentialRampToValueAtTime(0.035, at + dur * 0.45);
        g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
        osc.connect(lp);
        lp.connect(g);
        g.connect(out);
        osc.start(at);
        osc.stop(at + dur + 0.05);
      } else if (fam === "blip") {
        const lp = ctx.createBiquadFilter();
        lp.type = "lowpass";
        lp.frequency.value = 2100 * (box.brightness || 1);
        lp.Q.value = 0.4;
        const osc = voiceSource(ctx.createOscillator());
        osc.type = "sine";
        chirpIn(osc, 0.86);
        const g = softEnv(ctx, 0.1, at, dur, Math.min(0.03, dur * 0.25));
        osc.connect(lp);
        lp.connect(g);
        g.connect(out);
        osc.start(at);
        osc.stop(at + dur + 0.05);
      } else {
        const g = softEnv(ctx, 0.1, at, dur, Math.min(0.04, dur * 0.3));
        const main = voiceSource(ctx.createOscillator());
        main.type = "sine";
        chirpIn(main, 0.93);
        main.connect(g);
        addVibrato(ctx, box, main, f0, at, dur);
        const soft = voiceSource(ctx.createOscillator());
        soft.type = "triangle";
        soft.frequency.value = f0;
        const sg = ctx.createGain();
        sg.gain.value = 0.25;
        soft.connect(sg);
        sg.connect(g);
        g.connect(out);
        main.start(at);
        main.stop(at + dur + 0.05);
        soft.start(at);
        soft.stop(at + dur + 0.05);
      }
    }
    function vocalize(text, context = "line") {
      /* The living plan decides whether they sound at all:
       * presence (waiting / nightwatch / resting / away / a
       * kept quiet promise) is computed in the core from the
       * record and this moment, never from a switch here. */
      const living = livingPlan(context, text);
      if (living) {
        if (!living.identity || !living.notes.length) return;
        try {
          const AC = window.AudioContext || window.webkitAudioContext;
          if (!AC) return;
          audioCtx = audioCtx || new AC();
          if (audioCtx.state === "suspended") audioCtx.resume();
          stopVoice();
          const run = voiceRun;
          const ctx = audioCtx;
          voiceMaster = ctx.createGain();
          /* Their level, lowered in v9 and scaled by presence:
           * Nightwatch answers at a little over half. */
          voiceMaster.gain.value = 0.55 * (living.level || 1);
          voiceMaster.connect(ctx.destination);
          const out = voiceMaster;
          let at = ctx.currentTime + 0.03;
          for (const note of living.notes) {
            singSyllable(ctx, out, living.identity.box, note, at);
            at += note.dur + note.gap;
          }
          const totalMs = (at - ctx.currentTime + 0.3) * 1000;
          window.setTimeout(() => {
            if (run === voiceRun && voiceMaster === out) {
              try {
                out.disconnect();
              } catch {
                /* already gone */
              }
              voiceMaster = null;
            }
          }, totalMs);
        } catch {
          /* no voice box on this device: the words still stand */
        }
        return;
      }
      if (!voiceArmed || !voiceOn() || soundOff()) return;
      /* Fallback for a core without the living layer: they
       * answer in a chirp-phrase (Core.phraseFor), as before. */
      const plan = Core.phraseFor({
        companion,
        stage: Core.stageOf(getRecord(), companion).index,
        text
      });
      if (!plan || !plan.box || !plan.notes.length) return;
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        audioCtx = audioCtx || new AC();
        if (audioCtx.state === "suspended") audioCtx.resume();
        stopVoice();
        const run = voiceRun;
        const ctx = audioCtx;
        voiceMaster = ctx.createGain();
        voiceMaster.gain.value = 0.55;
        voiceMaster.connect(ctx.destination);
        const out = voiceMaster;
        let at = ctx.currentTime + 0.03;
        for (const note of plan.notes) {
          singSyllable(ctx, out, plan.box, note, at);
          at += note.dur + note.gap;
        }
        const totalMs = (at - ctx.currentTime + 0.3) * 1000;
        window.setTimeout(() => {
          if (run === voiceRun && voiceMaster === out) {
            try {
              out.disconnect();
            } catch {
              /* already gone */
            }
            voiceMaster = null;
          }
        }, totalMs);
      } catch {
        /* no voice box on this device: the words still stand */
      }
    }
    /* Every tap answered in the body first: the eyes land —
     * a glance toward the keeper — then the body answers with
     * its bounce, and their little sound answers with it. One
     * helper, so no bubble in the panel is ever a dead tap. */
    function answerInBody(withVoice = true) {
      if (art) {
        art.classList.add("is-looking");
        window.setTimeout(() => {
          art.classList.remove("is-looking");
          react(art);
        }, 100);
      }
      if (ctrl) {
        if (ctrl.lookAt) ctrl.lookAt(0.5, 0.15);
        if (ctrl.delight) ctrl.delight();
      }
      if (withVoice) chirp(companion, flourishNote());
    }

    /* ---- the states ----
     * Each function below is one panel state: their line, any
     * short rows the state carries, and its bubbles. Opening
     * one replaces the last; Back returns home. */
    function moonify(text) {
      return moonTemper && moonTemper.line ? `${text} ${moonTemper.line}` : text;
    }
    function greetingLine() {
      const day = Core.daypartLineFor({ companion, hour: new Date().getHours() });
      return moonify(day ? fillName(day) : beatLine("greet"));
    }
    /* ---- v6: tricks, learned from real play ----
     * A trick is performed in the body first — a class on the
     * drawing, a move in the 3D body — and named in the panel:
     * their line says its name, then their trick line. Under
     * reduced motion the drawing holds still, as the device
     * asks, and the name and the line carry the performance —
     * the same honesty the chase has always kept. */
    const TRICK_ART = {
      spin: "is-spinning",
      leap: "is-leaping",
      glow: "is-pulsing",
      flare: "is-trick-flare",
      ripple: "is-trick-ripple",
      vanish: "is-trick-vanish",
      loop: "is-trick-loop",
      root: "is-trick-root",
      beam: "is-trick-beam"
    };
    function trickBody(trick) {
      const cls = TRICK_ART[trick.id];
      if (art && cls) {
        art.classList.remove(cls);
        void art.offsetWidth;
        art.classList.add(cls);
        window.setTimeout(() => art.classList.remove(cls), 1500);
      }
      if (ctrl) {
        if (trick.id === "spin") ctrl.flourish("is-spinning");
        else if (trick.id === "leap") ctrl.delight();
        else if (trick.id === "glow" || trick.id === "ripple") ctrl.flourish("is-stretching");
        else if (trick.id === "flare" || trick.id === "beam") ctrl.celebrate();
        else if (trick.id === "loop") ctrl.dart();
        else if (trick.id === "root") ctrl.crouch();
        else if (trick.id === "vanish") ctrl.lookAt(0.9, 0);
      }
    }
    /* Their face, drawn again wearing what has just arrived:
     * the 3D body is remounted on the new reveal state, the
     * flat drawing is simply drawn again. Nothing else about
     * their moves — same place, same stage, same everything. */
    function redrawArt() {
      if (!art) return;
      if (ctrl) {
        ctrl.dispose();
        art.classList.remove("has-3d");
        ctrl = null;
      }
      /* The dress is read again with the record, as the
       * wrap is — what the Spark wears now is what stands
       * drawn. While a dress stands, the dressed flat
       * figure takes the seat and the 3D body waits: the
       * house's standing law for a dressed figure (the
       * Companions room keeps the same law), since the 3D
       * body does not wear the dress yet. */
      const dressNow = storedDress(getRecord());
      art.innerHTML = Core.renderSVG(companion, { stage: visual.stage, revealed: revealedNow(), wrap: Core.wrapFor(getRecord()), birth: birthFor(companion), dress: dressNow });
      if (window.Spark3D && !dressNow) {
        const grownSize = companion.shape
          ? companion.shape.size * (1 + visual.stage * 0.07)
          : 1;
        ctrl = window.Spark3D.mount(art, companion, {
          stage: visual.stage,
          /* The 3D body's base steps with the flat figure's
           * standing measure (68px in spark-companion.css):
           * 48 → 43, the same small step down Aaron named
           * Dec 30, 2026, so both bodies keep one measure. */
          px: Math.round(43 * grownSize),
          revealed: revealedNow(),
          wrap: Core.wrapFor(getRecord())
        });
        if (ctrl) art.classList.add("has-3d");
      }
    }
    /* A reveal, announced once, at the moment it lands — the
     * trick discipline, for their face: their face is drawn again
     * wearing the new detail, they celebrate, and one short
     * line says what arrived. If the panel is folded, the line
     * opens it briefly, as announcements do. */
    function announceReveals(ids) {
      ids.forEach((id, i) => {
        window.setTimeout(() => {
          redrawArt();
          if (ctrl) ctrl.celebrate();
          const line = Core.revealLineFor(id);
          if (!bubble.hasAttribute("hidden")) panelSay(line);
          else announceLine(line);
        }, i * 1700);
      });
    }
    /* A trick learned, announced once, at the moment it lands:
     * their learned line, then the trick itself, performed on
     * the spot. If the panel is folded, they open it briefly —
     * the way they announce a growth — say it, and step
     * back. */
    function announceLearned(ids) {
      const tricks = Core.tricksFor({ record: getRecord(), companion });
      ids.forEach((id, i) => {
        const trick = tricks.find((t) => t.id === id);
        if (!trick) return;
        window.setTimeout(() => {
          recent.learnedAt = Date.now();
          refreshMood();
          if (!bubble.hasAttribute("hidden")) {
            panelSay(beatLine("learned"));
            trickBody(trick);
            if (ctrl) ctrl.celebrate();
          } else {
            announceLine(`${beatLine("learned")} ${trick.name}!`);
            trickBody(trick);
            if (ctrl) ctrl.celebrate();
          }
        }, i * 1700);
      });
    }
    /* One line, spoken from a folded panel: the panel opens
     * with just that line — the greeting shape, no talk, no
     * choices — and folds again on its own: the arrival
     * pattern, reused for the moments worth announcing (a
     * trick learned, a seal kept). A keeper's tap takes the
     * panel over, as always. */
    function announceLine(text, context) {
      if (!bubble.hasAttribute("hidden")) {
        panelSay(text, { context: context || "line" });
        return;
      }
      convoStarted = true;
      bubble.removeAttribute("hidden");
      button.setAttribute("aria-expanded", "true");
      placePanel();
      showGreeting(text, { context: context || "line" });
      if (arrivalTimer) window.clearTimeout(arrivalTimer);
      arrivalTimer = window.setTimeout(closeBubble, 8000);
    }
    /* The flame wrap, by the keeper's hand: lift it off, and
     * the Spark stands exactly as it was born — the wrap is an
     * outer layer, and removing it changes nothing underneath.
     * Wrap it on again, and the same flame returns, drawn from
     * the same seed. The choice is kept in the record, and every
     * drawing of the Spark on the page honours it at once. It
     * stands in the conversation now (the makeover, Dec 12,
     * 2026), where the More grid's box used to carry it. */
    function doWrapToggle() {
      const next = Core.wrapFor(getRecord()) === 1 ? 0 : 1;
      setRecord(Core.withWrap(getRecord(), next));
      const walkerArt = host.querySelector(".spark-presence-art");
      if (walkerArt) {
        walkerArt.innerHTML = Core.renderSVG(companion, {
          stage: visual.stage,
          revealed: revealedNow(),
          wrap: next,
          birth: birthFor(companion),
          dress: storedDress(getRecord())
        });
      }
      redrawArt();
      showConvo(
        next === 1
          ? `The flame is wrapped on again — the same flame, from the same seed.`
          : `The flame is lifted off. ${displayName} stands as ${displayName} was born.`
      );
    }
    /* The record state: their facts, drawn whole, and the
     * one way back to the conversation. */
    function showRecord(announce = true) {
      doorsOpen = false;
      if (announce) answerInBody();
      showPanel("record", {
        line: beatLine("record"),
        buildRows: (el) => buildRecordRows(el, getRecord(), companion, today)
      });
    }
    /* The Doors — the Spark-led menu (front-page redesign,
     * Dec 8, 2026; Aaron's ruling, same day: the Spark pops up
     * the menu, explains anything on it, and takes you there).
     * The four groupings stand as Aaron ruled them on the voice
     * call (Dec 8, 2026, 17:21 PST): the Day, the Making, the
     * Deep, the House. Each door is spoken in one plain line —
     * what the door IS, never its furniture's name — and one
     * tap travels. The menu stands in the record's shape, the
     * makeover's third panel shape: the groupings as rows, each
     * door a link in its group's company, and the one way back
     * to the conversation. Questions about any door ride the
     * talk, whose ground is the site's real pages and the
     * carried shelves; where that ground runs out, the Spark
     * says so in the house's don't-know manner. The commons
     * room inside the Sphere is not spoken as a door until the
     * room stands (the redesign paper §6) — the Sphere door
     * names the Hearth at its heart, which stands today. The
     * Support door carries the Codex's own handle (Aaron's
     * word, Dec 12, 2026: the support road carries the Codex
     * handles, never his personal one). */
    const DOOR_GROUPS = [
      { name: "The Day", line: "The Day — the living day, first. Today on the Sphere, the calendar that tells it, and the Ledger where your own days are written.",
        doors: [
          ["Today on the Sphere", "living-time-sphere.html", "The Sphere, open on your day, with the Hearth at its heart."],
          ["The 13 Moons calendar", "moons.html", "The year of thirteen Moons, and today inside it."],
          ["The Witness Ledger", "ledger.html", "Where your own witness lines stand, in this browser."]
        ] },
      { name: "The Making", line: "The Making — what the house makes and sells, and the road the makers travel.",
        doors: [
          ["The Shop", "shop.html", "Calendars, decks, and things made by hand."],
          ["The Artifact Registry", "shop.html", "The made pieces — tensor bands, engraved stones, copper work — standing at the Shop."],
          ["The Covenant Caravan", "covenant-caravan.html", "The road of resilience: sovereignty, in plain words."],
          ["SPATT", "spatt/about.html", "The shop that is yours: your own shop page under the Codex roof."],
          ["Codex Pay", "pay.html", "The printed goods, paid for at the table."],
          ["Downloads", "downloads.html", "The app and the game, each one tap from its file."]
        ] },
      { name: "The Deep", line: "The Deep — the story, the library, and the roots of the work.",
        doors: [
          ["The Story and Start Here", "start.html", "What the Codex is, and the guided road in."],
          ["The Guide", "codex-guide.html", "The Codex walked with a guide: ask, and be led."],
          ["The Episode Library", "episodes.html", "The work, filmed: the episodes and the trailer."],
          ["The Scroll Library", "scroll/", "The writings, shelf by shelf."],
          ["The Theory", "theory.html", "The framework and the Equation, in full."],
          ["The Hebrew Lexicon", "scroll/lexicon.html", "The words and their roots."],
          ["The White Papers", "codex-white-paper.html", "The governing papers of the house."],
          ["The Atlas", "codex-atlas.html", "The house pictured as a whole."],
          ["The Map", "map.html", "Every door there is, on one page."],
          ["The Genesis Oracle", "genesis-oracle.html", "The oracle of beginnings."],
          ["The Frequencies", "systems/frequencies.html", "The tones of the Moons and the days."],
          ["The Pattern Garden", "garden.html", "The garden of the year, bed by bed."]
        ] },
      { name: "The House", line: "The House — your place in it, and the house's own record.",
        doors: [
          ["Companions", "companions.html", "Meet the Spark, and bring yours home."],
          ["The School", "school.html", "The Hearthside School: ten Sparks at their lessons."],
          ["Your Account", "account.html", "One account for the site and the app; what your Spark carries follows you."],
          ["Support", "https://cash.app/$CodexOfReality", "Support the work directly."],
          ["The Witness page", "witness.html", "Witness's own page, in its own voice."],
          ["The Timeline", "timeline.html", "The house's growth, dated and kept."]
        ] }
    ];
    function buildDoorRows(container) {
      container.innerHTML = "";
      for (const g of DOOR_GROUPS) {
        const head = document.createElement("p");
        head.className = "spark-panel-row spark-panel-door-group";
        head.textContent = g.line;
        container.appendChild(head);
        for (const d of g.doors) {
          const a = document.createElement("a");
          a.className = "spark-panel-door";
          a.href = doorHref(d[1]);
          /* A door taken is a journey led (§9): the tap
           * leaves the arrival note — the place only — so
           * the Spark on the far side checks the landing and
           * speaks it from its own seat. Doors off the site
           * (the Support door) leave nothing: no Spark of
           * this house receives there. The navigation itself
           * is never intercepted; the note rides beside it. */
          a.addEventListener("click", () => {
            try {
              const url = new URL(a.href, window.location.href);
              if (url.origin === window.location.origin) {
                leaveArrivalNote(url.pathname.replace(/^\//, ""));
              }
            } catch { /* the door still opens */ }
          });
          const name = document.createElement("strong");
          name.textContent = d[0];
          a.appendChild(name);
          a.appendChild(document.createTextNode(` — ${d[2]}`));
          container.appendChild(a);
        }
      }
    }
    function showDoors(line) {
      doorsOpen = true;
      showPanel("record", {
        line: line != null ? line : "Here are the doors, as I keep them. Ask me where anything is, or what any door holds — or tap one, and I'll take you.",
        buildRows: buildDoorRows
      });
    }
    /* The front page's Whole House road asks for the menu:
     * the conversation opens on the Doors. Where no Spark
     * stands, the hook is absent and the road falls back to
     * the Traveller's Map, honestly (home-living-look). */
    window.SparkDoorsMenu = { open: () => { openConvo(); showDoors(); } };
    let convoStarted = false;
    function startConvo() {
      convoStarted = true;
      /* A summoned journey's arrival word stands first:
       * one line, once, then the ordinary day resumes. */
      if (journeyLine && !journeyShown) {
        journeyShown = true;
        showConvo(journeyLine);
        return;
      }
      /* The day's own door, computed once as the conversation
       * opens: their one gentle question (once a day at most,
       * drawn from what the record truly holds) — its line
       * stands as the conversation's line, and its door
       * stands first among the choices. When no question
       * stands, the trail's next unwalked step takes the
       * door's place, drawn only from the record. Any other
       * day, the conversation opens with the hour's greeting,
       * flavored by the moon they are under. A growth, when
       * one is new, takes the line first. */
      const todayDay = today ? today.dayOfPatternYear : null;
      const askedDay = Core.playOf(getRecord()).askedDay;
      const question =
        todayDay != null && askedDay !== todayDay
          ? Core.questionFor({ record: getRecord(), companion, today, page: pageKey() })
          : null;
      if (question) {
        setRecord(Core.markAsked(getRecord(), { patternDay: todayDay }));
        const rows = [];
        if (growthLine && !growthShown) {
          growthShown = true;
          rows.push({ text: growthLine });
        }
        standingDoor = {
          label: question.label,
          go: () => {
            window.location.href = doorHref(question.href);
          }
        };
        showConvo(question.text, { rows });
        return;
      }
      const trail = Core.trailFor({ record: getRecord(), companion, today });
      const step = trail.steps.find((s) => !s.done);
      standingDoor =
        step && !trail.complete
          ? {
              label: step.label,
              go: () => {
                window.location.href = doorHref(step.href);
              }
            }
          : null;
      if (growthLine && !growthShown) {
        growthShown = true;
        showConvo(growthLine);
        return;
      }
      showConvo(greetingLine());
    }
    function welcomeBack() {
      showConvo(moonify(beatLine("welcome")));
    }
    /* The figure never stands inside his own box (Aaron's
     * eye, Dec 30, 2026): on a phone the sheet spans the
     * screen's foot at full width, and wherever he was
     * standing when tapped — his home corner or mid-page,
     * roamed up beside the page's own art — the sheet rose
     * through him and his words ran underneath him. So at
     * placing time he is first seated just above the sheet's
     * top edge, in his home column, on the page's own
     * ground; the sheet is then placed from his new standing,
     * its foot still pinned to the screen's foot. The
     * sheet's height is its own wherever it stands, so the
     * seat is read from the height itself, and the panel
     * watch below re-seats him whenever the box grows. */
    let walkerSeatSaved = null;
    function seatFigureAboveSheet(vw, vh, sheetH) {
      const w = walker.offsetWidth;
      const h = walker.offsetHeight;
      if (!w || !h) return;
      const sheetTop = vh - 12 - sheetH;
      const seatX = Math.max(10, vw - w - 14);
      const seatY = Math.max(8, sheetTop - 10 - h);
      if (roam && typeof roam.standAt === "function") {
        roam.standAt(seatX, seatY);
        return;
      }
      /* No roam here — reduced motion, or a page where the
       * Spark keeps his corner: the walker stands at its
       * stylesheet corner. Seat it by hand, and put the
       * corner back when the box closes. */
      if (!walkerSeatSaved) {
        walkerSeatSaved = {
          left: walker.style.left,
          top: walker.style.top,
          right: walker.style.right,
          bottom: walker.style.bottom,
          transform: walker.style.transform
        };
      }
      walker.style.transform = "none";
      walker.style.right = "auto";
      walker.style.bottom = "auto";
      walker.style.left = `${seatX}px`;
      walker.style.top = `${seatY}px`;
    }
    /* The panel stands where they stand: placed beside them
     * at open time, in the walker's own coordinates, clamped
     * to the view so no state is ever clipped by an edge.
     * They rest while it is open, so the placing holds. */
    function placePanel() {
      const wr = walker.getBoundingClientRect();
      const r = button.getBoundingClientRect();
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      /* On a phone the conversation is a bottom sheet
       * (Dec 13, 2026): full width but for a thumb's margin,
       * its foot on the screen's foot, the page dimmed behind
       * it by the host's scrim. The sheet's own CSS caps its
       * height and scrolls inside itself, so nothing is ever
       * clipped and no words stand over words. */
      if (typeof window.matchMedia === "function" && window.matchMedia("(max-width: 700px)").matches) {
        /* He steps out of the box first (see
         * seatFigureAboveSheet above): the sheet is placed
         * from his new standing, its foot unchanged. */
        const sheetH = bubble.offsetHeight;
        if (sheetH > 0) seatFigureAboveSheet(vw, vh, sheetH);
        const wrNow = walker.getBoundingClientRect();
        bubble.classList.add("is-phone-sheet");
        bubble.style.left = `${Math.round(12 - wrNow.left)}px`;
        bubble.style.right = "auto";
        bubble.style.top = "auto";
        bubble.style.bottom = `${Math.round(wrNow.bottom - vh + 12)}px`;
        return;
      }
      bubble.classList.remove("is-phone-sheet");
      const w = Math.min(356, vw - 24);
      let left = Math.round(r.right - w);
      left = Math.max(12, Math.min(left, vw - w - 12));
      bubble.style.left = `${Math.round(left - wr.left)}px`;
      bubble.style.right = "auto";
      if (r.top > vh * 0.45) {
        bubble.style.top = "auto";
        bubble.style.bottom = `${Math.round(wr.bottom - r.top + 8)}px`;
      } else {
        bubble.style.bottom = "auto";
        bubble.style.top = `${Math.round(r.bottom - wr.top + 8)}px`;
      }
    }
    function openConvo() {
      bubble.removeAttribute("hidden");
      button.setAttribute("aria-expanded", "true");
      placePanel();
      if (!convoStarted) startConvo();
      else welcomeBack();
    }

    const button = host.querySelector(".spark-presence-button");
    const bubble = host.querySelector(".spark-presence-bubble");
    let roam = null;
    let arrivalTimer = null;
    const closeBubble = () => {
      bubble.setAttribute("hidden", "");
      host.classList.remove("is-conversation");
      button.setAttribute("aria-expanded", "false");
      /* Closing the talk stills their voice with it. */
      stopVoice();
      if (arrivalTimer) {
        window.clearTimeout(arrivalTimer);
        arrivalTimer = null;
      }
      /* A hand-seated walker (the corner-kept pages and the
       * reduced-motion road) goes back to its corner; a
       * roaming Spark simply walks on from where the
       * conversation seated him. */
      if (walkerSeatSaved) {
        walker.style.left = walkerSeatSaved.left;
        walker.style.top = walkerSeatSaved.top;
        walker.style.right = walkerSeatSaved.right;
        walker.style.bottom = walkerSeatSaved.bottom;
        walker.style.transform = walkerSeatSaved.transform;
        walkerSeatSaved = null;
      }
    };
    /* The box grows as the conversation does — the talk seat
     * mounting, replies landing, the record's rows — and on a
     * phone each growth moves the sheet's top edge. Watch the
     * box and re-place on every change of its size, so he
     * stays seated above it, never under it. Placing moves
     * the box and the walker, never the box's size, so the
     * watching cannot chase itself. */
    if (typeof ResizeObserver === "function") {
      const panelWatch = new ResizeObserver(() => {
        if (!bubble.hasAttribute("hidden")) placePanel();
      });
      panelWatch.observe(bubble);
    }
    const art = host.querySelector(".spark-presence-art");
    /* Its 3D body, where this device can grow one: the same seed
     * in three dimensions, standing in the flat drawing's place.
     * Where WebGL is not to be had, the mount declines and the
     * drawing stands, honestly, as it always did. */
    let ctrl = null;
    /* While a dress stands, the dressed flat figure takes
     * the seat (see redrawArt) — the 3D body does not wear
     * the dress yet, so it is not grown over it. */
    if (window.Spark3D && art && !dress) {
      const grownSize = companion.shape
        ? companion.shape.size * (1 + visual.stage * 0.07)
        : 1;
      ctrl = window.Spark3D.mount(art, companion, {
        stage: visual.stage,
        /* 43: the standing measure's small step down, kept
         * with the flat figure's (see redrawArt). */
        px: Math.round(43 * grownSize),
        revealed: revealedNow(),
        wrap: Core.wrapFor(getRecord())
      });
      if (ctrl) art.classList.add("has-3d");
    }
    button.addEventListener("click", () => {
      /* A press that became a petting or a dragging has already
       * been answered by the touch layer below; the click that
       * trails it must not also open the talk. */
      if (suppressClick) {
        suppressClick = false;
        return;
      }
      if (arrivalTimer) {
        window.clearTimeout(arrivalTimer);
        arrivalTimer = null;
      }
      tapSound(companion, flourishNote());
      /* A tap is answered in body as well as voice: a small
       * bounce of delight, gone as soon as it lands. */
      if (art) react(art);
      if (ctrl) ctrl.delight();
      /* Mid-chase, a tap on the Spark is a catch — the game
       * counts it before the bubble thinks of opening. */
      if (roam && roam.catchSpark()) return;
      if (roam) roam.wake();
      const open = bubble.hasAttribute("hidden");
      if (open) {
        /* A tap opens a talk: they turn, greet the day, and
         * ask their question — the panel rides inside the talk. */
        openConvo();
      } else {
        closeBubble();
      }
    });

    /* ---- v6: touch - they answer the hand itself ----
     * A plain tap stays a tap (and, mid-chase, a catch). A jab
     * is a poke - a squash, a count, a word in their voice if
     * their voice is on. A press that rubs is petting - they
     * lean in and glow, and the pet is counted. A press that
     * travels is a drag - they ride the finger and settle
     * where they are left. A drag let go fast is a toss - they
     * dart to where the throw was heading, on the same spring
     * as their dodges. All of it is play, counted on this
     * device, and play teaches their tricks. Under reduced
     * motion a drag moves their drawing directly and leaves
     * them where they were put - the still equivalent, never
     * a dead press. */
    let suppressClick = false;
    let press = null;
    const freeDrag = { x: 0, y: 0 };
    function doPet() {
      recent.pettedAt = Date.now();
      setRecord(Core.recordPlay(getRecord(), { action: "pet" }).record);
      if (art) {
        art.classList.add("is-petted");
        window.setTimeout(() => art.classList.remove("is-petted"), 1000);
      }
      if (roam) roam.glow();
      if (ctrl) ctrl.delight();
      chirp(companion, flourishNote());
      vocalize(beatLine("pet"), "stroke");
      refreshMood();
    }
    /* A hold is a name-call: the keeper holds them and says
     * their name with the hand — no microphone, no speech
     * recognition, a touch held ~650ms without travel. They
     * answer with their full motif, as grown as their record
     * has made it, and the panel opens on their name if it was
     * folded. */
    function doNameCall() {
      const line = `${displayName} — I hear my name.`;
      if (ctrl) ctrl.delight();
      if (roam) roam.glow();
      if (bubble.hasAttribute("hidden")) {
        bubble.removeAttribute("hidden");
        button.setAttribute("aria-expanded", "true");
        placePanel();
        if (!convoStarted) startConvo();
        showConvo(line, { context: "name" });
      } else {
        panelSay(line, { context: "name" });
      }
    }
    button.addEventListener("pointerdown", (event) => {
      /* Mid-chase a press on them is a catch in the making; the
       * click that follows it does the counting, as always. */
      if (roam && roam.isPlaying()) return;
      press = {
        x: event.clientX,
        y: event.clientY,
        lastX: event.clientX,
        lastY: event.clientY,
        t: performance.now(),
        moved: 0,
        dirX: 0,
        reversals: 0,
        petted: false,
        dragging: false,
        held: false,
        holdTimer: null,
        offX: 0,
        offY: 0,
        baseX: freeDrag.x,
        baseY: freeDrag.y
      };
      press.holdTimer = window.setTimeout(() => {
        if (press && !press.dragging && !press.petted && press.moved < 24) {
          press.held = true;
          doNameCall();
        }
      }, 650);
      const rect = walker.getBoundingClientRect();
      press.offX = event.clientX - rect.left;
      press.offY = event.clientY - rect.top;
      if (art) {
        art.classList.add("is-poked");
        window.setTimeout(() => art.classList.remove("is-poked"), 240);
      }
      try {
        button.setPointerCapture(event.pointerId);
      } catch {
        /* capture is a courtesy; the press works without it */
      }
    });
    button.addEventListener("pointermove", (event) => {
      if (!press) return;
      const dx = event.clientX - press.lastX;
      const dy = event.clientY - press.lastY;
      press.moved += Math.hypot(dx, dy);
      if (Math.abs(dx) > 2) {
        const dir = Math.sign(dx);
        if (press.dirX && dir !== press.dirX) press.reversals += 1;
        press.dirX = dir;
      }
      press.lastX = event.clientX;
      press.lastY = event.clientY;
      const disp = Math.hypot(event.clientX - press.x, event.clientY - press.y);
      if (!press.dragging && disp > 30 && performance.now() - press.t > 120) {
        press.dragging = true;
        if (roam) roam.grab();
      }
      if (press.dragging) {
        if (roam) roam.dragTo(event.clientX - press.offX, event.clientY - press.offY);
        else {
          walker.style.transform =
            `translate(${press.baseX + event.clientX - press.x}px, ${press.baseY + event.clientY - press.y}px)`;
        }
      } else if (!press.petted && press.moved > 130 && press.reversals >= 2) {
        press.petted = true;
        if (art) art.classList.add("is-petted");
      }
    });
    function endPress(event, cancelled) {
      if (!press) return;
      const p = press;
      press = null;
      if (p.holdTimer) window.clearTimeout(p.holdTimer);
      if (art) art.classList.remove("is-petted");
      const dt = Math.max(1, performance.now() - p.t);
      if (p.dragging) {
        suppressClick = true;
        const vx = (p.lastX - p.x) / dt;
        const vy = (p.lastY - p.y) / dt;
        const speed = Math.hypot(vx, vy);
        if (roam) {
          if (!cancelled && dt < 420 && speed > 0.8) {
            /* The toss: they fly to where the throw pointed. */
            roam.tossTo(p.lastX + vx * 280, p.lastY + vy * 280);
          } else {
            roam.release();
          }
        } else {
          freeDrag.x = p.baseX + p.lastX - p.x;
          freeDrag.y = p.baseY + p.lastY - p.y;
        }
        setRecord(Core.recordPlay(getRecord(), { action: "drag" }).record);
        if (ctrl) ctrl.delight();
      } else if (p.petted) {
        suppressClick = true;
        if (!cancelled) doPet();
      } else if (p.held) {
        /* The hold already answered as a name-call; the click
         * that follows must not also toggle the panel. */
        suppressClick = true;
      } else if (!cancelled && dt < 260) {
        /* A plain tap — a poke, counted. The click that follows
         * does the rest, exactly as it always has. */
        setRecord(Core.recordPlay(getRecord(), { action: "poke" }).record);
        vocalize(beatLine("poke"), "tap");
      }
    }
    button.addEventListener("pointerup", (event) => endPress(event, false));
    button.addEventListener("pointercancel", (event) => endPress(event, true));
    /* Care is no longer a row of boxes (the makeover, Dec 12,
     * 2026): the care the panel's Kindle, Play, and Rest
     * bubbles used to deal out is dealt by the hand itself —
     * petting is counted where the hand does it, and the
     * counts still accrue on this device alone. Presence is
     * a living state, computed from the record, the hour,
     * still mode, and whether they have been greeted. The
     * stored keys are still read in exactly two honest
     * places — the device chirps keep their long-standing
     * sound gate, and a quiet choice stored by the earlier
     * build is honoured by the living voice as a kept
     * promise (livingLegacyQuiet), releasable in the
     * conversation. */
    /* A tap on their own furniture — their button, their chips, their
     * links — is the gesture their voice answers. Capture phase,
     * so the arming lands before the tap's own click speaks. */
    host.addEventListener(
      "pointerdown",
      () => {
        voiceArmed = true;
      },
      true
    );
    /* Pointerdown, not click — and a tap on a page's living entry
     * is never counted: that tap lifts the entry's door, and the
     * click that follows it belongs to the same gesture. It must
     * not fold a line the tap never saw. */
    document.addEventListener("pointerdown", (event) => {
      if (event.target && event.target.closest && event.target.closest(OPENING_SELECTOR)) return;
      if (!host.contains(event.target)) closeBubble();
    });
    document.body.appendChild(host);
    /* The menu is on this page: the seat's corner furniture
     * steps aside (its CSS reads this mark). */
    document.body.classList.add("spark-menu-present");
    /* Off the greeting pages the Spark keeps its seat: the roam
     * never starts, and it stands at its corner as it does for
     * reduced motion — present, named, callable, never
     * wandering the page uninvited (Aaron, Nov 30, 2026). */
    roam = greetingPage()
      ? startRoam({
          walker,
          button,
          bubble,
          art,
          companion,
          ctrl,
          grew,
          care: Core.careStateFor({
            record: getRecord(),
            companion,
            todayPatternDay: today ? today.dayOfPatternYear : null
          })
        })
      : null;
    refreshMood();
    /* ---- v6: they celebrate what the site itself completes ----
     * Only events the code truly fires, hooked as they stand:
     * a practice sealed on the practice page (announced as a
     * Life Atlas records change), and a witness entry saved on
     * the 13 Moons page (its own saved event). Their answer: a
     * hop, a glow, their chime, and one line in their voice. A
     * seal also refreshes what they sense of the practice days,
     * so their record stays honest the moment it happens. The
     * planner's events live only on the Sphere page, where they
     * do not walk; no reading announces its end, so no
     * celebration is hooked to one. */
    let celebrateGuard = 0;
    function celebrate(kind) {
      const now = Date.now();
      if (now - celebrateGuard < 1600) return;
      celebrateGuard = now;
      if (art) {
        art.classList.remove("is-hopping");
        void art.offsetWidth;
        art.classList.add("is-hopping");
        window.setTimeout(() => art.classList.remove("is-hopping"), 1500);
      }
      if (ctrl) ctrl.celebrate();
      if (roam) roam.glow();
      chirp(companion, flourishNote());
      /* The moment is answered with the motif as it stands
       * after the moment: for a seal, the record is refreshed
       * first, so a practice that grows their voice is sung
       * at its new reach, not its old one. */
      const line = beatLine(kind);
      if (kind === "sealed") {
        sensePractice(getRecord()).then((next) => {
          if (next && next !== getRecord()) setRecord(next);
          announceLine(line, "moment");
        });
      } else {
        announceLine(line, "moment");
      }
    }
    /* Both events are dispatched without bubbling, each on its
     * own target: the witness event lives on the document alone,
     * and the records change is announced on the document and
     * the window both. So they listen on both targets, and the
     * guard above keeps the double announcement to one answer. */
    const onRecordsChanged = (event) => {
      const detail = event && event.detail;
      if (detail && detail.source === "manifest-practice") celebrate("sealed");
    };
    const onWitnessSaved = () => celebrate("saved");
    document.addEventListener("sof:life-atlas-records-changed", onRecordsChanged);
    window.addEventListener("sof:life-atlas-records-changed", onRecordsChanged);
    document.addEventListener("sof:witness-saved", onWitnessSaved);
    window.addEventListener("sof:witness-saved", onWitnessSaved);

    /* A guide speaks first on arrival, briefly, then steps back:
     * the line shows itself, and folds away on its own. A growth
     * is spoken the same way, once, when it is new. A tap on
     * the Spark, or anywhere else, folds it sooner. Pages open
     * with a living entry first, though — so while that door is
     * up, the guide waits, and speaks the moment it lifts.
     * Aaron's menu rule bounds it, and his manners (Nov 30,
     * 2026) place it: the greeting rises only on the greeting
     * pages, at most once per page per visit. Everywhere else
     * the Spark waits at its seat, lit, menu one tap away —
     * greeting and growth line unchanged behind that tap. */
    if ((arrival || growthLine) && !menuPopped()) {
      if (greetingPage()) {
        const openBubble = () => {
          if (!bubble.hasAttribute("hidden")) return;
          markMenuPopped();
          /* Arriving, they open the talk themselves: greeting, the
           * real day, their question — then they step back. */
          openConvo();
          arrivalTimer = window.setTimeout(closeBubble, 11000);
        };
        let waited = 0;
        const speakWhenClear = () => {
          if (!openingUp()) {
            openBubble();
            return;
          }
          waited += 250;
          if (waited <= 20000) window.setTimeout(speakWhenClear, 250);
        };
        speakWhenClear();
      }
    }
    /* A summoned journey's arrival: the bubble opens once
     * with the place's own line — the keeper asked to be
     * brought, so the rising is theirs, not an uninvited
     * greeting — and folds away on its own, silently. */
    if (journeyLine && !menuPopped()) {
      const openJourney = () => {
        if (!bubble.hasAttribute("hidden")) return;
        markMenuPopped();
        openConvo();
        arrivalTimer = window.setTimeout(closeBubble, 11000);
      };
      let waitedJ = 0;
      const speakJourneyWhenClear = () => {
        if (!openingUp()) {
          openJourney();
          return;
        }
        waitedJ += 250;
        if (waitedJ <= 20000) window.setTimeout(speakJourneyWhenClear, 250);
      };
      speakJourneyWhenClear();
    }
  }

  /* The Spark's little voice: two soft notes, pitched by its kind,
   * played only when its person taps it (or turns sounds back on).
   * No audio files, nothing autoplayed, and the off switch is kept
   * on this device like everything else about the Spark. */
  const SOUND_KEY = "sof.spark.sound";
  function soundOff() {
    try {
      return window.localStorage.getItem(SOUND_KEY) === "off";
    } catch {
      return false;
    }
  }

  /* Their voice box rests quiet until the keeper turns it on;
   * the choice is kept on this device, like the sounds. Any
   * stored value other than "on" — including none at all —
   * means quiet: they never speak first and ask later. */
  const VOICE_KEY = "sof.spark.voice";
  function voiceOn() {
    try {
      return window.localStorage.getItem(VOICE_KEY) === "on";
    } catch {
      return false;
    }
  }

  let audioCtx = null;
  /* One note, rendered in their sound family — the same family
   * their voice sings in, so their chirps, their songs, and the echo
   * game's pads all sound like the one creature they are:
   * - bell: a fundamental with two soft inharmonic partials,
   *   rung once and left to fade — the longest ring they have.
   * - hum: a sine with a breath of its octave, swelling in
   *   slowly and out again.
   * - pluck: a triangle tapped like wood, pitch settling as
   *   it sounds, gone quickly.
   * - blip: a droplet sine, rising into its pitch.
   * Softer and shorter than the plain sine row they had before:
   * a note peaks at 0.07 here, against 0.12. */
  function playFamilyNote(ctx, companion, freq, at) {
    const snd = Core.soundFor(companion) || { family: "hum", brightness: 1, decay: 1 };
    const peak = 0.07;
    const note = (type, f, level, len, attack, glideFrom) => {
      const osc = ctx.createOscillator();
      osc.type = type;
      if (glideFrom) {
        osc.frequency.setValueAtTime(f * glideFrom, at);
        osc.frequency.exponentialRampToValueAtTime(f, at + 0.05);
      } else {
        osc.frequency.value = f;
      }
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, at);
      g.gain.exponentialRampToValueAtTime(peak * level, at + attack);
      g.gain.exponentialRampToValueAtTime(0.0001, at + len);
      osc.connect(g).connect(ctx.destination);
      osc.start(at);
      osc.stop(at + len + 0.05);
    };
    if (snd.family === "bell") {
      const ring = 0.85 * snd.decay;
      note("sine", freq, 1, ring, 0.008);
      note("sine", freq * 2.76, 0.32, ring * 0.6, 0.008);
      note("sine", freq * 5.4, 0.08, ring * 0.35, 0.008);
    } else if (snd.family === "pluck") {
      const osc = ctx.createOscillator();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq * 1.04, at);
      osc.frequency.exponentialRampToValueAtTime(freq, at + 0.04);
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 2600 * snd.brightness;
      const g = ctx.createGain();
      const len = 0.3 * snd.decay;
      g.gain.setValueAtTime(0.0001, at);
      g.gain.exponentialRampToValueAtTime(peak * 1.05, at + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, at + len);
      osc.connect(lp).connect(g).connect(ctx.destination);
      osc.start(at);
      osc.stop(at + len + 0.05);
    } else if (snd.family === "blip") {
      note("sine", freq * 1.01, 1, 0.42 * snd.decay, 0.03, 0.83);
    } else {
      /* Hum notes chirp up into their pitch a little, the
       * same gesture their voice makes — one creature, one
       * way of sounding. */
      note("sine", freq, 1, 0.5 * snd.decay, 0.035, 0.93);
      note("sine", freq * 2, 0.22, 0.5 * snd.decay, 0.035);
    }
  }
  /* A row of their notes, played in order. Nothing here ever runs
   * on its own — every call site is a tap: the Spark tapped, the
   * adoption tapped, the sounds turned back on. */
  function playNotes(notes, step = 0.14, companion = null) {
    if (!notes || !notes.length) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      audioCtx = audioCtx || new AC();
      if (audioCtx.state === "suspended") audioCtx.resume();
      const now = audioCtx.currentTime;
      notes.forEach((freq, i) => {
        playFamilyNote(audioCtx, companion, freq, now + i * step);
      });
    } catch {
      /* no voice on this device: the Spark stays silent, unbothered */
    }
  }

  /* The greeting chirp — the Spark answering a tap. Once their
   * voice has flowered (the flourish on their reveal schedule),
   * the greeting gains its rising third note. */
  function chirp(companion, flourish = null) {
    if (soundOff()) return;
    const sounds = Core.soundsFor(companion);
    if (!sounds) return;
    const notes = flourish ? [...sounds.greeting, flourish] : sounds.greeting;
    playNotes(notes, 0.14, companion);
  }

  /* The adoption song: a rising arpeggio, played at the moment of
   * the adoption tap itself — that tap is the gesture. */
  function adoptSong(companion) {
    if (soundOff()) return;
    const sounds = Core.soundsFor(companion);
    if (sounds) playNotes(sounds.adopt, 0.11, companion);
  }

  /* The growth chime. A growth is usually noticed on arrival,
   * before any tap — so it is never played uninvited. It waits,
   * and the Spark's first tap of the visit plays it instead of
   * the plain greeting. */
  let growthChimeWaiting = false;
  function tapSound(companion, flourish = null) {
    if (growthChimeWaiting) {
      growthChimeWaiting = false;
      if (!soundOff()) {
        const sounds = Core.soundsFor(companion);
        if (sounds) {
          playNotes(sounds.growth, 0.14, companion);
          return;
        }
      }
    }
    chirp(companion, flourish);
  }

  /* The character engine. The Spark is not pinned to its
   * corner: it walks in when a page opens, then lives on the
   * page - wandering the floor, the sides, sometimes the open
   * middle, pausing, looking around, now and then doing a
   * small signature move. Bring a cursor or finger close and
   * it plays: most Sparks scoot away with a little dart -
   * sooner and farther the shyer they are - and bold ones
   * sometimes come to look instead. It moves by steering, not
   * animation (a velocity, a desired velocity, a capped force
   * between them), so it gathers, arcs, and settles like a
   * creature at any frame rate. The dodge is predictive: a
   * small crouch, a breath, then the dart. Idle choices are
   * scored by a small utility brain whose weights are its
   * temperament's own curves. The fences hold: the roaming
   * field takes no clicks (only the Spark
   * itself does, and it moves out from under the pointer
   * rather than covering anything); it never roams while its
   * bubble is open; after three quick scoots it settles where
   * a tap can reach it, and a tap always lands; the loop
   * sleeps while the tab is hidden; reduced motion gets a
   * Spark that simply appears in its corner and stays there. */
  function startRoam({ walker, button, bubble, art, companion, ctrl, grew, care }) {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return null;
    const play = PLAY[companion.temperament] || PLAY.curious;
    const pace = companion.shape ? companion.shape.pace : 1;
    /* The seated movement character (Spark Character
     * Growth, Stage 2): the presence read this Spark's
     * :movement account from its seed, played it at the
     * stage its record has earned, and seated the playing
     * on the walker. The roam reads the manners from the
     * walker it walks — the drift's reach, the dodge and
     * its side and easing, the settle, the approach factor
     * and its stand-off, the young stage's startle-hop.
     * Nothing seated (a seed that would not parse) leaves
     * every standing measure exactly as it was. */
    const moveNum = (v, d) => {
      const n = parseFloat(v);
      return Number.isFinite(n) ? n : d;
    };
    const moveDodge = walker.dataset.sparkMoveDodge || null;
    const moveSide = walker.dataset.sparkMoveSide || null;
    const moveSettle = walker.dataset.sparkMoveSettle || null;
    const moveDrift = moveNum(walker.style.getPropertyValue("--spark-drift"), 1);
    const moveApproach = moveNum(walker.dataset.sparkMoveApproach, 1);
    const moveCloseness = moveNum(walker.dataset.sparkMoveCloseness, 0);
    const moveEase = moveNum(walker.dataset.sparkMoveEase, 1);
    const moveStartle = walker.dataset.sparkMoveStartle === "hop";
    const moveTempo = moveNum(walker.style.getPropertyValue("--spark-tempo"), 1);
    /* Care shapes the day: played with, it plays back harder;
     * rested, it travels calm. Same temperament, same seed —
     * the care its person gave it, felt in its step. */
    const carePlay = care && care.behavior ? care.behavior : {};
    const playfulness = Math.min(1.3, play.playfulness + (carePlay.playfulnessBoost || 0));
    /* The cruise is one composed rate, every factor named
     * (Character Growth, Part One): the gait's own base,
     * the figure's standing shape pace, the approach factor
     * read at its middle at cruise (halfway back to 1.00 —
     * it speaks whole only on the approach itself), and the
     * seat's settled tempo — under the care's calm, as
     * before. No factor is hidden and none is drawn for
     * this purpose alone. */
    const SPEED =
      ({ stroll: 62, drift: 34, hop: 100 }[companion.shape ? companion.shape.gait : "stroll"] || 62) *
      pace * (1 + (moveApproach - 1) / 2) * moveTempo *
      (carePlay.wanderCalm || 1);
    if (carePlay.kindled) walker.dataset.kindled = "true";
    const MARGIN = 10;
    const lift = bottomLift();
    const W = () => walker.offsetWidth || 120;
    const H = () => walker.offsetHeight || 52;

    walker.style.left = "0px";
    walker.style.top = "0px";
    walker.style.right = "auto";
    walker.style.bottom = "auto";
    walker.style.transition = "none";

    const homePos = () => ({
      x: Math.max(MARGIN, window.innerWidth - W() - 14),
      y: Math.max(MARGIN, window.innerHeight - H() - 14 - lift)
    });
    const clampPos = (p) => ({
      x: Math.min(Math.max(MARGIN, p.x), Math.max(MARGIN, window.innerWidth - W() - MARGIN)),
      y: Math.min(Math.max(MARGIN, p.y), Math.max(MARGIN, window.innerHeight - H() - MARGIN))
    });
    let pos = homePos();
    let belowBubble = false;
    function apply() {
      walker.style.transform = `translate3d(${Math.round(pos.x)}px, ${Math.round(pos.y)}px, 0)`;
      const below = pos.y < 330;
      if (below !== belowBubble) {
        belowBubble = below;
        walker.classList.toggle("bubble-below", below);
      }
    }
    const center = () => ({ x: pos.x + W() / 2, y: pos.y + H() / 2 });
    const bubbleOpen = () => !bubble.hasAttribute("hidden");

    let target = null;
    let state = "enter";
    let rafId = null;
    let lastTs = 0;
    let idleTimer = null;
    let lastDodgeAt = 0;
    let dodgeStreak = 0;
    let lastStreakAt = 0;
    let settleUntil = 0;
    let anticipateUntil = 0;
    let peekWanted = false;
    let activeStreak = 0;
    /* v3 life: the chase, the nap, the investigation — and the
     * cap that keeps proactivity charming. Antics (flourishes,
     * investigations, scroll glances) are counted per page and
     * stop at six; the Spark then simply walks and rests. */
    let antics = 0;
    const ANTICS_CAP = 6;
    let lastInteractAt = performance.now();
    let playQueue = [];
    let playDone = null;
    let playCatches = 0;
    let lureTimer = null;
    let resting = false;
    let napping = false;
    const vel = { x: 0, y: 0 };
    const pointer = { x: 0, y: 0, vx: 0, vy: 0, seenAt: 0, lastMoveAt: 0 };
    const pointerPredicted = (lead) => ({
      x: pointer.x + pointer.vx * lead,
      y: pointer.y + pointer.vy * lead
    });
    function trackPointer(e) {
      const now = performance.now();
      const dt = Math.max(1, now - (pointer.lastMoveAt || now)) / 1000;
      if (pointer.lastMoveAt) {
        pointer.vx = pointer.vx * 0.6 + ((e.clientX - pointer.x) / dt) * 0.4;
        pointer.vy = pointer.vy * 0.6 + ((e.clientY - pointer.y) / dt) * 0.4;
      }
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.seenAt = now;
      pointer.lastMoveAt = now;
    }

    function pickTarget() {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const home = homePos();
      const roll = Math.random();
      let t;
      if (roll < 0.55) {
        /* The floor: somewhere along the bottom it calls home. */
        t = { x: MARGIN + Math.random() * Math.max(10, vw - W() - MARGIN * 2), y: home.y };
      } else if (roll < 0.8) {
        /* A side: up one edge of the page or the other. */
        const left = Math.random() < 0.5;
        t = {
          x: left ? MARGIN + 6 : vw - W() - MARGIN - 6,
          y: vh * 0.3 + Math.random() * vh * 0.55
        };
      } else {
        /* The open middle, now and then — it is not afraid of
         * the room it lives in. */
        t = {
          x: vw * 0.15 + Math.random() * vw * 0.6,
          y: vh * 0.18 + Math.random() * vh * 0.5
        };
      }
      /* The drift's reach (the :movement draw, played at
       * its stage): how much of its field it uses before
       * returning. The target is drawn from home by the
       * reach — a quarter-field Spark wanders a quarter as
       * far from its seat as the field allows, a full-field
       * Spark the whole of it, exactly as before. */
      if (moveDrift < 1) {
        t = {
          x: home.x + (t.x - home.x) * moveDrift,
          y: home.y + (t.y - home.y) * moveDrift
        };
      }
      return clampPos(t);
    }

    /* ---- the name keeps calm ground ----
     * Aaron, Nov 26, 2026, 18:06, over his phone screenshot:
     * the name stood small and grey across the TODAY
     * headline — "Its name needs to be more visible also."
     * Its type is stronger now and its pool rides under it
     * (the companion CSS); this is the placement, living in
     * the roam because the roam owns the stand. The name
     * rides beside the figure by habit; at every stand the
     * page's text lines are weighed under each place it
     * could sit — beside, below, above — and it steps to
     * the quietest. If every side is busy the stand itself
     * nudges: the Spark steps a little way and tries again,
     * so the name lands on quiet ground inside its pool,
     * never leaving its figure. Lines, not element boxes:
     * a stand between a headline's two lines is calmer
     * than one across its letters. */
    const nameEl = button.querySelector(".spark-presence-name");
    const nameSides = ["", "name-below", "name-above"];
    let nameSide = "";
    let nameNudges = 0;
    function nameBusyLines() {
      const out = [];
      const els = document.querySelectorAll("h1, h2, h3, p, li, blockquote, figcaption");
      /* The Unification (Dec 24, 2026): the page's controls
       * stand in the weighing too. Aaron's front-door
       * screenshot showed the Spark standing over the World
       * Gate card's buttons — the calm sense once weighed
       * only text, so a button under the figure or the name
       * weighed nothing at all. nameCover has always carried
       * a control's heavier weight (×4); until now no line
       * ever bore it. A control's box is its line. */
      const range = document.createRange();
      for (const el of els) {
        if (el.closest(".spark-presence, .spark-roam, .spark-encounter-host, .spark-ember-host")) continue;
        range.selectNodeContents(el);
        for (const r of range.getClientRects()) {
          if (r.width < 4 || r.height < 4) continue;
          if (r.bottom < 0 || r.top > window.innerHeight || r.right < 0 || r.left > window.innerWidth) continue;
          out.push(r);
          if (out.length >= 600) return out;
        }
      }
      const ctrls = document.querySelectorAll("button, a, input, select, textarea, [role='button']");
      for (const el of ctrls) {
        if (el.closest(".spark-presence, .spark-roam, .spark-encounter-host, .spark-ember-host")) continue;
        const r = el.getBoundingClientRect();
        if (r.width < 4 || r.height < 4) continue;
        if (r.bottom < 0 || r.top > window.innerHeight || r.right < 0 || r.left > window.innerWidth) continue;
        out.push({ left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height, control: true });
        if (out.length >= 900) break;
      }
      return out;
    }
    function nameCover(rect, lines) {
      let score = 0;
      for (const r of lines) {
        const ox = Math.min(rect.right, r.right) - Math.max(rect.left, r.left);
        const oy = Math.min(rect.bottom, r.bottom) - Math.max(rect.top, r.top);
        if (ox > 0 && oy > 0) score += ox * oy * (r.control ? 4 : 1);
      }
      /* Ground off the screen is no ground at all. */
      const offX = Math.max(0, -rect.left) + Math.max(0, rect.right - window.innerWidth);
      const offY = Math.max(0, -rect.top) + Math.max(0, rect.bottom - window.innerHeight);
      if (offX > 0 || offY > 0) score += (offX * (rect.bottom - rect.top) + offY * (rect.right - rect.left)) * 4;
      return score;
    }
    /* The three places the name can sit around a figure
     * standing with its art at rect a, scored. */
    function nameStands(a, nw, nh, lines) {
      const cx = a.left + a.width / 2;
      const cy = a.top + a.height / 2;
      const rects = {
        "": { left: a.right + 8, top: cy - nh / 2, right: a.right + 8 + nw, bottom: cy + nh / 2 },
        "name-below": { left: cx - nw / 2, top: a.bottom + 3, right: cx + nw / 2, bottom: a.bottom + 3 + nh },
        "name-above": { left: cx - nw / 2, top: a.top - 3 - nh, right: cx + nw / 2, bottom: a.top - 3 }
      };
      return nameSides.map((cls) => ({ cls, score: nameCover(rects[cls], lines) }));
    }
    /* Weigh the name at the stand the Spark has reached.
     * Returns "nudged" when the Spark steps to a new stand
     * for its name's sake — the caller lets the walk go on. */
    function calmName(canNudge) {
      if (!nameEl || !art || bubbleOpen()) return "";
      const a = art.getBoundingClientRect();
      const nw = nameEl.offsetWidth;
      const nh = nameEl.offsetHeight;
      if (!a.width || !nw || !nh) return "";
      const lines = nameBusyLines();
      const stands = nameStands(a, nw, nh, lines);
      let best = stands[0];
      let here = stands[0];
      for (const s of stands) {
        if (s.cls === nameSide) here = s;
        if (s.score < best.score) best = s;
      }
      /* A buried name steps; a merely shaded one stays —
       * the step is taken only when its own ground is truly
       * busy and the calm side truly calmer, so the name
       * never fidgets as the Spark travels. The Unification
       * (Dec 24, 2026): "truly calmer" once demanded the
       * calm side carry less than half the burden — on a
       * text-dense page every side is busy, the best side
       * rarely halves the worst, and Aaron's screenshot
       * showed the name left lying over the very word it
       * stood beside ("keeps", under the name on the front
       * door). The step is now taken for any real relief —
       * the calm side carrying less than 85% of the burden
       * — while the 30% trigger still keeps a merely shaded
       * name from fidgeting. */
      if (best.cls !== nameSide && here.score > nw * nh * 0.3 && best.score < here.score * 0.85) {
        nameSide = best.cls;
        button.classList.remove("name-below", "name-above");
        if (nameSide) button.classList.add(nameSide);
      }
      const nameCalm = best.score <= nw * nh * 0.3;
      if (nameCalm) nameNudges = 0;
      const shifts = [
        { x: 0, y: 64 }, { x: 0, y: -64 }, { x: 0, y: 128 }, { x: 0, y: -128 },
        { x: 84, y: 0 }, { x: -84, y: 0 },
        { x: 84, y: 64 }, { x: -84, y: 64 }, { x: 84, y: -64 }, { x: -84, y: -64 },
        { x: 0, y: 196 }, { x: 0, y: -196 }
      ];
      if (!nameCalm) {
        /* Every side is busy: the stand itself nudges. Each
         * short step is tried on paper — the figure's art
         * carried with it — and the Spark walks to the first
         * stand whose name-ground is quiet, or the quietest
         * going. Two nudges per stand, no more: then the pool
         * and the stronger type carry the reading. */
        if (!canNudge || nameNudges >= 2) return "";
        let chosen = null;
        let chosenScore = best.score;
        for (const d of shifts) {
          const moved = { left: a.left + d.x, top: a.top + d.y, right: a.right + d.x, bottom: a.bottom + d.y, width: a.width, height: a.height };
          let m = Infinity;
          for (const s of nameStands(moved, nw, nh, lines)) if (s.score < m) m = s.score;
          if (m <= nw * nh * 0.3) { chosen = d; chosenScore = m; break; }
          if (m < chosenScore * 0.5) { chosen = d; chosenScore = m; }
        }
        if (chosen) {
          nameNudges += 1;
          target = clampPos({ x: pos.x + chosen.x, y: pos.y + chosen.y });
          state = "move";
          wake();
          return "nudged";
        }
      }
      /* The figure itself keeps calm ground (Dec 20, 2026,
       * the site session, on Aaron’s screenshot of the Today
       * page): the name learned to step off the words in
       * November, but the figure’s own stand was never
       * weighed, and the Spark came to rest across the day’s
       * text — its plate and pool over the words it had come
       * to explain. The same weighing now covers the stand
       * itself: a resting Spark whose body buries the page’s
       * lines steps by the same ladder to the first stand
       * where its figure leaves the words clear, or the
       * quietest going. The two-nudge bound is shared with
       * the name’s steps, so the Spark never fidgets. */
      const standCover = nameCover(a, lines);
      if (!canNudge || nameNudges >= 2) return "";
      if (standCover <= a.width * a.height * 0.45) return "";
      let figChosen = null;
      let figScore = standCover;
      for (const d of shifts) {
        const moved = { left: a.left + d.x, top: a.top + d.y, right: a.right + d.x, bottom: a.bottom + d.y, width: a.width, height: a.height };
        const cover = nameCover(moved, lines);
        if (cover <= a.width * a.height * 0.2) { figChosen = d; figScore = cover; break; }
        if (cover < figScore * 0.5) { figChosen = d; figScore = cover; }
      }
      if (!figChosen) return "";
      nameNudges += 1;
      target = clampPos({ x: pos.x + figChosen.x, y: pos.y + figChosen.y });
      state = "move";
      wake();
      return "nudged";
    }
    /* The ground can change under a resting Spark — the
     * page scrolls, the window turns — so the weighing runs
     * again while it rests, not only when it arrives. */
    window.addEventListener("resize", () => { if (state === "idle") calmName(true); });
    window.addEventListener("scroll", () => { if (state === "idle") calmName(true); }, { passive: true });
    window.setInterval(() => {
      if (!document.hidden && state === "idle") calmName(true);
    }, 2500);

    function wake() {
      if (rafId == null) {
        lastTs = 0;
        rafId = window.requestAnimationFrame(tick);
      }
    }

    function goIdle(ms) {
      state = "idle";
      window.clearTimeout(idleTimer);
      idleTimer = window.setTimeout(nextBehavior, ms);
    }

    const SIGNATURE = {
      bold: "is-spinning",
      bright: "is-spinning",
      curious: "is-looking",
      gentle: "is-stretching",
      steady: "is-stretching",
      quiet: "is-looking"
    };
    function flourish() {
      antics += 1;
      const cls =
        Math.random() < 0.55
          ? SIGNATURE[companion.temperament] || "is-looking"
          : ["is-spinning", "is-stretching", "is-looking", "is-hopping"][Math.floor(Math.random() * 4)];
      if (art) {
        art.classList.add(cls);
        window.setTimeout(() => art.classList.remove(cls), 1500);
      }
      if (ctrl) ctrl.flourish(cls);
    }

    /* A place on the page worth a closer look: a heading or a
     * card, chosen from the page as it stands, with room beneath
     * it to perch. The Spark investigates what is actually here —
     * it invents no destinations. */
    function perchTarget() {
      const els = document.querySelectorAll("main h2, main .card, article h2, article .card, .card");
      if (!els.length) return null;
      const el = els[Math.floor(Math.random() * els.length)];
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.bottom < 40 || rect.top > window.innerHeight - 60) return null;
      return clampPos({
        x: rect.left + rect.width / 2 - W() / 2,
        y: rect.bottom + 10
      });
    }

    function chooseBehavior() {
      const c = center();
      const pointerNear =
        performance.now() - pointer.lastMoveAt < 2500 &&
        Math.hypot(pointer.x - c.x, pointer.y - c.y) < 340;
      const pointerStill = performance.now() - pointer.lastMoveAt > 1100;
      const capped = antics >= ANTICS_CAP;
      const scores = {
        wander: play.wander,
        approach: pointerNear ? play.approach * 2.4 + (pointerStill ? 0.25 : 0) : play.approach * 0.3,
        flourish: capped ? 0 : 0.5 * playfulness + 0.12,
        investigate: capped ? 0 : 0.3 * play.wander + 0.1,
        rest: 0.22 + activeStreak * 0.2 + (carePlay.rested ? 0.15 : 0)
      };
      let best = "wander";
      let bestScore = -1;
      for (const [name, score] of Object.entries(scores)) {
        const weighted = score * (0.75 + Math.random() * 0.5);
        if (weighted > bestScore) {
          bestScore = weighted;
          best = name;
        }
      }
      return best;
    }

    function enterNap() {
      napping = true;
      state = "idle";
      walker.classList.add("is-napping");
      if (ctrl) ctrl.setTravel(false, 0);
    }

    function leaveRest() {
      if (resting) {
        resting = false;
        walker.classList.remove("is-resting");
      }
      if (napping) {
        napping = false;
        walker.classList.remove("is-napping");
      }
    }

    function nextBehavior() {
      if (document.hidden) {
        idleTimer = window.setTimeout(nextBehavior, 4000);
        return;
      }
      if (resting || napping) {
        idleTimer = window.setTimeout(nextBehavior, 3000);
        return;
      }
      if (bubbleOpen()) {
        idleTimer = window.setTimeout(nextBehavior, 3000);
        return;
      }
      /* A long quiet page is a napping page: after real
       * inactivity it curls up and breathes, and any touch,
       * scroll, or key wakes it. */
      if (performance.now() - lastInteractAt > 45000) {
        enterNap();
        idleTimer = window.setTimeout(nextBehavior, 5000);
        return;
      }
      /* The tease: it dodged you, you held still — stillness is
       * safety — so it peeks back and comes a little closer. */
      if (peekWanted) {
        peekWanted = false;
        const c = center();
        const dx = pointer.x - c.x;
        const dy = pointer.y - c.y;
        const dist = Math.hypot(dx, dy);
        const stopAt = play.radius * 1.2 + moveCloseness * W();
        if (dist > stopAt + 4) {
          const stepIn = dist - stopAt;
          target = clampPos({ x: pos.x + (dx / dist) * stepIn, y: pos.y + (dy / dist) * stepIn });
          state = "approach";
          activeStreak += 1;
          wake();
          return;
        }
      }
      const choice = chooseBehavior();
      if (choice === "flourish") {
        flourish();
        activeStreak += 1;
        goIdle((5000 + Math.random() * 9000) / pace);
      } else if (choice === "investigate") {
        const perch = perchTarget();
        if (perch) {
          antics += 1;
          target = perch;
          state = "investigate";
          activeStreak += 1;
          wake();
        } else {
          target = pickTarget();
          state = "move";
          activeStreak += 1;
          wake();
        }
      } else if (choice === "approach") {
        const c = center();
        const dx = pointer.x - c.x;
        const dy = pointer.y - c.y;
        const dist = Math.hypot(dx, dy) || 1;
        const stepIn = Math.max(24, dist - (play.radius * 1.3 + moveCloseness * W()));
        target = clampPos({ x: pos.x + (dx / dist) * stepIn, y: pos.y + (dy / dist) * stepIn });
        state = "approach";
        activeStreak += 1;
        wake();
      } else if (choice === "rest") {
        activeStreak = 0;
        goIdle((14000 + Math.random() * 14000) / pace);
      } else {
        target = pickTarget();
        state = "move";
        activeStreak += 1;
        wake();
      }
    }

    /* The settle (the :movement draw): how this Spark
     * arrives at a seat or a summons, played in the body at
     * the landing — a drop straight in, a spiral down, a
     * level glide, or the small hop the standing body
     * already knows. Played on the ordinary arrivals (the
     * walk-in, the wander, the approach); the chase, the
     * toss, and the investigation keep their own landings. */
    function playSettle() {
      if (!art || !moveSettle) return;
      const cls = {
        "drops-in": "is-settle-drop",
        "spirals-down": "is-settle-spiral",
        "glides-in": "is-settle-glide",
        "small-hop": "is-hopping"
      }[moveSettle];
      if (!cls) return;
      art.classList.add(cls);
      window.setTimeout(() => art && art.classList.remove(cls), 950);
    }

    function arrive() {
      if (art) art.classList.remove("is-walking");
      if (ctrl) ctrl.setTravel(false, 0);
      vel.x = 0;
      vel.y = 0;
      /* The name is weighed at every stand (see calmName):
       * it steps to its calm side, and where every side is
       * busy the stand itself nudges and the walk goes on —
       * except mid-game, where the chase rules, and on the
       * way in, where only the step is taken, not the nudge. */
      if (state !== "play" && state !== "playwait" && state !== "held") {
        if (calmName(state !== "enter") === "nudged") return;
      }
      if (state === "play") {
        /* Arrived at a chase point: it waits there, bright and
         * catchable, until its person's tap lands. No timer
         * punishes a slow catch — the game waits with it. */
        state = "playwait";
        if (art) art.classList.add("is-playful");
        return;
      }
      if (state === "toss") {
        /* A throw, landed: a small delight, then the walk
         * resumes — they go where the hand sent them and is
         * pleased about the journey. */
        if (ctrl) ctrl.delight();
        goIdle(1200 + Math.random() * 900);
        state = "idle";
        return;
      }
      if (state === "investigate") {
        if (art) art.classList.add("is-looking");
        window.setTimeout(() => art && art.classList.remove("is-looking"), 2600);
        goIdle(3800 + Math.random() * 2200);
      } else if (state === "dodge") {
        const c = center();
        peekWanted =
          performance.now() - pointer.lastMoveAt > 900 &&
          Math.hypot(pointer.x - c.x, pointer.y - c.y) < 320 &&
          play.approach > 0;
        goIdle(1100 + Math.random() * 1200);
      } else if (state === "enter") {
        /* A growth, celebrated in the body the moment it walks
         * in: a flourish of light and spin. The words are in the
         * bubble and the chime waits for the first tap — the
         * body simply rejoices, and nothing blocks the page. */
        if (grew) {
          if (art) {
            art.classList.add("is-evolving");
            window.setTimeout(() => art.classList.remove("is-evolving"), 1700);
          }
          if (ctrl) ctrl.celebrate();
        }
        playSettle();
        goIdle((2500 + Math.random() * 3500) / pace);
      } else {
        playSettle();
        goIdle((3500 + Math.random() * 8000) / pace);
      }
      state = "idle";
    }

    /* The play itself — a reflex, deliberately not part of the
     * utility brain: deliberation is for idle moments, and a
     * startle is not one. Returns true when it acted. Capped
     * three ways, so it charms and never torments: a cooldown
     * between scoots, no scooting while its bubble is open or
     * while it is still walking in, and after three quick scoots
     * it settles for a while, where a tap can always reach it. */
    function tryPlay(now) {
      if (state === "dodge" || state === "anticipate" || state === "enter" || state === "hold" || state === "play" || state === "playwait" || state === "held" || state === "toss") return false;
      if (bubbleOpen()) return false;
      if (now < settleUntil || now - lastDodgeAt < play.cooldown) return false;
      const c = center();
      /* Evade is predictive: it flees from where the pointer
       * will be a breath from now, not where it is. */
      const ahead = pointerPredicted(0.28);
      const dx = c.x - ahead.x;
      const dy = c.y - ahead.y;
      const dist = Math.hypot(dx, dy);
      if (dist > play.radius) return false;
      if (Math.random() < play.approach && state === "idle") {
        /* The approach's stand-off (measured from its
         * boldness): a holding-back Spark comes partway and
         * waits to be met; first through the door comes
         * close, as close as it ever did. */
        const stepIn = dist - (play.radius * 0.85 + moveCloseness * W());
        if (stepIn < 8) return false;
        const ux = dx / (dist || 1);
        const uy = dy / (dist || 1);
        target = clampPos({ x: pos.x - ux * stepIn, y: pos.y - uy * stepIn });
        state = "approach";
        window.clearTimeout(idleTimer);
        wake();
        return true;
      }
      const away = dist > 1 ? { x: dx / dist, y: dy / dist } : { x: -1, y: 0 };
      const far = play.scoot[0] + Math.random() * (play.scoot[1] - play.scoot[0]);
      if (moveDodge) {
        /* Its own way out (the :movement draw): how this
         * Spark leaves a reader's way is its character, not
         * the generic dart — over, aside to its favoured
         * side, under, or back and up. The distance is the
         * temperament's scoot, as it always was; the shape
         * of the leaving is the seed's. */
        const sideSign = moveSide === "left" ? -1 : 1;
        if (moveDodge === "rises-over") {
          target = clampPos({ x: pos.x + away.x * far * 0.35, y: pos.y - far * 0.9 });
        } else if (moveDodge === "slips-aside") {
          target = clampPos({ x: pos.x + sideSign * far, y: pos.y + away.y * far * 0.25 - far * 0.1 });
        } else if (moveDodge === "dips-under") {
          target = clampPos({ x: pos.x + away.x * far * 0.4, y: pos.y + far * 0.55 });
        } else {
          /* steps back and up */
          target = clampPos({ x: pos.x + away.x * far * 0.55, y: pos.y - far * 0.45 });
        }
        /* The young stage's startle-hop rides the dart: a
         * small hop in the body as it goes (Ember's playing
         * of any dodge). */
        if (moveStartle && art) {
          art.classList.add("is-hopping");
          window.setTimeout(() => art && art.classList.remove("is-hopping"), 700);
        }
      } else {
        target = clampPos({
          x: pos.x + away.x * far,
          y: pos.y + away.y * far * 0.7 - far * 0.18
        });
      }
      /* First the crouch — anticipation — then the dart. */
      state = "anticipate";
      anticipateUntil = now + 110;
      if (ctrl) ctrl.crouch();
      lastDodgeAt = now;
      if (now - lastStreakAt < 6000) dodgeStreak += 1;
      else dodgeStreak = 1;
      lastStreakAt = now;
      if (dodgeStreak >= 3) {
        settleUntil = now + 8000;
        dodgeStreak = 0;
      }
      window.clearTimeout(idleTimer);
      wake();
      return true;
    }

    function tick(ts) {
      rafId = null;
      const dt = Math.min(0.05, (ts - lastTs) / 1000 || 0);
      lastTs = ts;
      if (state === "idle") return;
      if (state === "held") {
        /* In the keeper's hand: the hand moves them, not the
         * steering. The loop rests until they are set down. */
        rafId = null;
        return;
      }
      if (bubbleOpen()) {
        state = "hold";
      }
      if (state === "hold") {
        if (bubbleOpen()) {
          rafId = window.requestAnimationFrame(tick);
          return;
        }
        state = "idle";
        goIdle(1200);
        return;
      }
      if (state === "anticipate") {
        vel.x *= 0.8;
        vel.y *= 0.8;
        if (ts >= anticipateUntil) {
          state = "dodge";
          if (ctrl) ctrl.dart();
        }
        rafId = window.requestAnimationFrame(tick);
        return;
      }
      if (state === "move" && ts - pointer.seenAt < 3000 && tryPlay(ts)) {
        rafId = window.requestAnimationFrame(tick);
        return;
      }
      if (!target) {
        goIdle(3000);
        return;
      }
      /* Steering: seek the target with a capped force, easing
       * out as it nears, so every journey starts with a gather
       * and ends with a settle — never a slide. */
      const dx = target.x - pos.x;
      const dy = target.y - pos.y;
      const dist = Math.hypot(dx, dy);
      /* The dodge runs at its stage's easing (a Guardian's
       * dodge is a step aside, never a flinch — its speed
       * eased by the stage's measure), and the approach at
       * the approach factor whole: the draw speaks at its
       * full rate only here, on the way to its keeper. */
      const maxSpeed =
        state === "dodge" ? SPEED * 3.4 * moveEase : state === "toss" ? SPEED * 3.1 : state === "play" ? SPEED * 2.6 : state === "enter" ? SPEED * 1.15 : state === "approach" ? SPEED * 0.7 * moveApproach : SPEED;
      const maxForce = state === "dodge" ? 1500 : state === "toss" ? 1200 : state === "play" ? 900 : 280;
      const arriveRadius = state === "dodge" || state === "toss" ? 0 : 90;
      const speedNow = dist < arriveRadius ? maxSpeed * Math.max(0.12, dist / arriveRadius) : maxSpeed;
      let sx = (dx / (dist || 1)) * speedNow - vel.x;
      let sy = (dy / (dist || 1)) * speedNow - vel.y;
      const sLen = Math.hypot(sx, sy);
      if (sLen > maxForce) {
        sx = (sx / sLen) * maxForce;
        sy = (sy / sLen) * maxForce;
      }
      vel.x += sx * dt;
      vel.y += sy * dt;
      pos.x += vel.x * dt;
      pos.y += vel.y * dt;
      const clamped = clampPos(pos);
      pos.x = clamped.x;
      pos.y = clamped.y;
      apply();
      const vLen = Math.hypot(vel.x, vel.y);
      if (ctrl) ctrl.setTravel(vLen > 6, vel.x);
      if (art) {
        art.classList.add("is-walking");
        if (vel.x < -8) art.classList.add("is-flipped");
        else if (vel.x > 8) art.classList.remove("is-flipped");
      }
      if (dist < 5 && vLen < 16) {
        pos.x = target.x;
        pos.y = target.y;
        apply();
        arrive();
        return;
      }
      rafId = window.requestAnimationFrame(tick);
    }

    window.addEventListener(
      "pointermove",
      (e) => {
        lastInteractAt = performance.now();
        if (napping) {
          leaveRest();
          idleTimer = window.setTimeout(nextBehavior, 1500);
        }
        trackPointer(e);
        /* Near, but not yet startling it: it looks toward you —
         * the gaze lands before the body ever reacts. */
        if (ctrl) {
          const c = center();
          const lx = pointer.x - c.x;
          const ly = pointer.y - c.y;
          if (Math.hypot(lx, ly) < play.radius * 2.4) ctrl.lookAt(lx / 140, ly / 140);
        }
        tryPlay(pointer.seenAt);
      },
      { passive: true }
    );
    document.addEventListener(
      "pointerdown",
      (e) => {
        lastInteractAt = performance.now();
        if (napping) leaveRest();
        /* A finger has no hover: its approach is its landing.
         * A landing near the Spark startles it the same way —
         * but a landing ON it is a tap, and a tap always lands. */
        if (button.contains(e.target)) return;
        trackPointer(e);
        /* The lure: a finger that lands near them and simply
         * holds — stillness is safety, the oldest rule of their
         * play. If it is still there a breath later and they did
         * not startle away, they come to it, the way the peek
         * brings them back after a dodge. */
        const c0 = center();
        const d0 = Math.hypot(e.clientX - c0.x, e.clientY - c0.y);
        if (d0 < play.radius * 2.4 && d0 > 12 && !bubbleOpen()) {
          window.clearTimeout(lureTimer);
          lureTimer = window.setTimeout(() => {
            if (
              performance.now() - pointer.lastMoveAt > 850 &&
              !bubbleOpen() &&
              state !== "play" &&
              state !== "playwait" &&
              state !== "held" &&
              state !== "dodge"
            ) {
              const c = center();
              const dx = pointer.x - c.x;
              const dy = pointer.y - c.y;
              const dist = Math.hypot(dx, dy) || 1;
              const stepIn = dist - (play.radius * 1.15 + moveCloseness * W());
              if (stepIn > 6) {
                target = clampPos({
                  x: pos.x + (dx / dist) * stepIn,
                  y: pos.y + (dy / dist) * stepIn
                });
                state = "approach";
                window.clearTimeout(idleTimer);
                wake();
              }
            }
          }, 950);
        }
        tryPlay(pointer.seenAt);
      },
      { passive: true }
    );
    /* Scrolling is company too: it glances toward the motion,
     * now and then, and any scroll wakes a resting Spark. The
     * glances count against the same antics cap as everything
     * else proactive. */
    let lastScrollGlance = 0;
    let lastScrollY = window.scrollY;
    window.addEventListener(
      "scroll",
      () => {
        lastInteractAt = performance.now();
        if (resting || napping) {
          leaveRest();
          if (state === "idle") idleTimer = window.setTimeout(nextBehavior, 1500);
          return;
        }
        const now = performance.now();
        const dir = window.scrollY > lastScrollY ? 1 : -1;
        lastScrollY = window.scrollY;
        if (now - lastScrollGlance < 1400 || antics >= ANTICS_CAP || bubbleOpen()) return;
        lastScrollGlance = now;
        antics += 1;
        if (ctrl) ctrl.lookAt(0, dir * 0.5);
        if (art) {
          art.classList.add("is-looking");
          window.setTimeout(() => art.classList.remove("is-looking"), 700);
        }
      },
      { passive: true }
    );
    window.addEventListener("keydown", () => {
      lastInteractAt = performance.now();
      if (napping) leaveRest();
    });
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        if (rafId != null) window.cancelAnimationFrame(rafId);
        rafId = null;
        window.clearTimeout(idleTimer);
      } else if (state === "idle") {
        idleTimer = window.setTimeout(nextBehavior, 1500);
      } else {
        wake();
      }
    });

    /* Walk in: it starts a little way across the floor and comes
     * home — the same arrival it has always made, now the first
     * step of a roam that never quite ends. */
    const home = homePos();
    pos = clampPos({ x: home.x - Math.min(430, window.innerWidth * 0.38), y: home.y });
    apply();
    target = home;
    state = "enter";
    wake();

    /* The care controls the bubble drives. */
    return {
      /* The chase: three to five darts across the floor and the
       * open middle, a bright wait at each, and a finish when
       * the last catch lands. */
      startPlay(done) {
        if (state === "play" || state === "playwait") return;
        leaveRest();
        const n = 3 + Math.floor(Math.random() * 3);
        playQueue = [];
        for (let i = 0; i < n; i++) playQueue.push(pickTarget());
        playDone = typeof done === "function" ? done : null;
        playCatches = 0;
        target = playQueue.shift();
        state = "play";
        window.clearTimeout(idleTimer);
        wake();
      },
      /* A tap landed mid-chase. Returns true when it counted.
       * The chase keeps its own score: how many catches landed
       * before the last one closed it — handed to the finish
       * so the talk can say the count aloud. */
      catchSpark() {
        if (state !== "playwait") return false;
        playCatches += 1;
        if (art) art.classList.remove("is-playful");
        if (playQueue.length) {
          target = playQueue.shift();
          state = "play";
          wake();
        } else {
          state = "idle";
          const done = playDone;
          playDone = null;
          goIdle(2500);
          if (done) done(playCatches);
        }
        return true;
      },
      /* Whether a chase is running — the touch layer leaves
       * them alone for the catch while it is. */
      isPlaying() {
        return state === "play" || state === "playwait";
      },
      /* The hand takes them: motion stops, the loop rests, and
       * dragTo moves them directly until release sets them down
       * where the hand left them. */
      grab() {
        if (state === "play" || state === "playwait") return;
        leaveRest();
        state = "held";
        window.clearTimeout(idleTimer);
        if (rafId != null) window.cancelAnimationFrame(rafId);
        rafId = null;
      },
      dragTo(x, y) {
        if (state !== "held") return;
        pos = clampPos({ x, y });
        vel.x = 0;
        vel.y = 0;
        apply();
      },
      release() {
        if (state !== "held") return;
        state = "idle";
        goIdle(1300);
      },
      /* The toss: a target thrown ahead of the hand, flown to
       * on the chase's own spring. The point given is where
       * their centre should land. */
      tossTo(x, y) {
        leaveRest();
        target = clampPos({ x: x - W() / 2, y: y - H() / 2 });
        state = "toss";
        window.clearTimeout(idleTimer);
        wake();
      },
      /* A deliberate seat, asked for from outside: the
       * conversation seats him above his own box so he never
       * stands inside it (Aaron's eye, Dec 30, 2026). The
       * chase owns him while it runs, and a held Spark is in
       * his keeper's hand — those standings stand. Every
       * other standing yields: he is set down at the seat
       * with no drift of his own, and his ordinary life
       * resumes from there — while the box stands open the
       * hold it already keeps does the keeping, and when it
       * closes he walks on from the seat. His paths, speeds,
       * and behaviours are untouched; only the standing is
       * given. */
      standAt(x, y) {
        if (state === "play" || state === "playwait" || state === "held") return;
        if (resting || napping) {
          leaveRest();
          window.clearTimeout(idleTimer);
          idleTimer = window.setTimeout(nextBehavior, 1200);
        }
        pos = clampPos({ x, y });
        vel.x = 0;
        vel.y = 0;
        target = null;
        if (state !== "idle" && state !== "hold") state = "idle";
        apply();
      },
      /* Rest: dims, curls, breathes — until woken. */
      rest() {
        resting = true;
        state = "idle";
        window.clearTimeout(idleTimer);
        if (rafId != null) window.cancelAnimationFrame(rafId);
        rafId = null;
        walker.classList.add("is-resting");
        if (ctrl) ctrl.setTravel(false, 0);
      },
      wake() {
        if (!resting && !napping) return;
        leaveRest();
        idleTimer = window.setTimeout(nextBehavior, 1200);
      },
      /* A kindle's warmth, in the body: a brief warm bloom. */
      glow() {
        walker.dataset.kindled = "true";
        if (art) {
          art.classList.remove("is-kindling");
          void art.offsetWidth;
          art.classList.add("is-kindling");
          window.setTimeout(() => art.classList.remove("is-kindling"), 1200);
        }
      }
    };
  }

  /* How it plays is its temperament's own: how close a pointer
   * may come before it scoots (radius), how far the scoot
   * carries, how long before it will scoot again (cooldown), and
   * how often it comes to look instead of fleeing. The last two
   * are its utility curves — how much it loves to wander, and how
   * playful it is — the weights its small brain scores its choices
   * with. Temperament is parameters, never code paths. */
  const PLAY = {
    bold: { radius: 52, scoot: [36, 64], cooldown: 1400, approach: 0.35, wander: 1.1, playfulness: 0.8 },
    curious: { radius: 84, scoot: [56, 96], cooldown: 1900, approach: 0.4, wander: 1.25, playfulness: 0.9 },
    bright: { radius: 76, scoot: [64, 110], cooldown: 2000, approach: 0.15, wander: 1.0, playfulness: 1.0 },
    gentle: { radius: 88, scoot: [70, 120], cooldown: 2400, approach: 0.1, wander: 0.8, playfulness: 0.6 },
    steady: { radius: 64, scoot: [44, 80], cooldown: 2200, approach: 0.05, wander: 0.7, playfulness: 0.4 },
    quiet: { radius: 118, scoot: [120, 190], cooldown: 3000, approach: 0, wander: 0.6, playfulness: 0.5 }
  };

  /* The adopted life, on any page: keep the record honest, then
   * walk in — speaking as a guide when this page is new to the
   * record, or when the adoption just happened on this very page.
   * Growth is checked against the stage its person last saw: a
   * new stage is announced once, in words on arrival and in the
   * growth chime at the first tap, and then it is simply how the
   * Spark is. */
  async function adoptedStart(record, companion, today, justAdopted) {
    const patternDay = today ? today.dayOfPatternYear : null;
    const isNewPage = !(record.pagesSeen || []).includes(pageKey());
    record = Core.recordVisit(record, { patternDay, page: pageKey() });
    record = await sensePractice(record);
    /* Today's trail, honestly kept: arriving at a step's door
     * today walks that step. The practice step completes from
     * the practice days themselves, sensed just above. */
    const trail = Core.trailFor({ record, companion, today, page: pageKey() });
    for (const step of trail.steps) {
      if (!step.done && step.id !== "practice" && step.href === pageKey()) {
        record = Core.recordTrailStep(record, { patternDay, stepId: step.id });
      }
    }
    const growth = Core.growthEventFor({ record, companion });
    record = Core.markStageSeen(record, growth.stage.index);
    writeRecord(record);
    /* The Ember purse (Build 1, Dec 1, 2026): the visit just
     * written is the day's first touch when it is new, and the
     * record's other kept acts — closed days, sealed practices,
     * garden Witness acts — pay the same way. The ledger sync
     * derives the events from the kept acts themselves, so the
     * same act can never be paid twice, here or anywhere. The
     * purse never blocks the visit: any failure leaves the day
     * exactly as it stood. */
    try {
      const Whole = window.SparkWholeRecord;
      if (Whole && typeof Whole.syncEmberLedger === "function" &&
          typeof Whole.gatherEmberActs === "function") {
        const acts = await Whole.gatherEmberActs(window, record);
        Whole.syncEmberLedger(window.localStorage, Core, acts);
      }
    } catch { /* the purse rests; the visit stands */ }
    if (growth.grew) growthChimeWaiting = true;
    /* A led journey's landing is received before the
     * presence renders: the note checked on this side, the
     * line composed here, or silence (§9 — see the arrival
     * word's note above). */
    await receiveArrival();
    /* On its own home page the Spark is already centre stage. */
    if (pageKey() !== "companions.html") {
      const store = {
        current: record,
        get() {
          return this.current;
        },
        set(next) {
          this.current = next;
        }
      };
      renderPresence(
        record,
        companion,
        today,
        justAdopted || isNewPage,
        growth.grew ? Core.growthLineFor({ record, companion, stage: growth.stage }) : null,
        growth.grew,
        store
      );
    }
  }

  /* The meeting. The Spark itself arrives — flying,
   * hopping or drifting in with the gait its seed grew — and
   * stands unboxed at the corner (Aaron, Nov 26, 2026, 17:04:
   * no pop-up windows), speaking beside itself in its
   * temperament's voice: its kind, its trait, its seed-born
   * name, the day it was made from. It answers a tap before
   * it is adopted: a chirp and a wiggle. One word adopts it;
   * one quiet word says "Not now". Nothing is asked first:
   * no form, no quiz. The adoption itself is a moment — a
   * bloom of light, its song, its name large — and inside
   * that same moment the keeper may give it a name of their
   * own, or skip and let the seed name be the name. */
  function renderEncounter(companion, seed, today) {
    const words = Core.encounterFor({ companion });
    const gait = companion.shape ? companion.shape.gait : "stroll";
    const host = document.createElement("div");
    host.className = "spark-encounter-host";
    /* Even at the meeting, the being lives at its own tempo
     * (the behavioural unification, Dec 21, 2026): its seed's
     * :visual tempo and twinkle, unsettled — it has no record
     * yet, so nothing has settled. */
    try {
      const character = typeof Core.visualCharacterFor === "function"
        ? Core.visualCharacterFor(companion.seed) : null;
      if (character) {
        host.style.setProperty("--spark-tempo", String(Math.round(character.tempoFactor * 1000) / 1000));
        host.style.setProperty("--spark-twinkle", String(Math.round(character.twinklePeriodMs) / 1000) + "s");
      }
    } catch { /* the standing rates hold */ }
    host.innerHTML =
      `<div class="spark-encounter" role="dialog" aria-label="Meet your Spark" data-gait="${gait}">` +
      `<button type="button" class="spark-encounter-artbtn" aria-label="Say hello to ${companion.name}">` +
      `<span class="spark-encounter-art">${Core.renderSVG(companion, { stage: 0, birth: birthFor(companion) })}</span></button>` +
      `<div class="spark-encounter-words">` +
      `<p class="spark-encounter-greet"></p>` +
      `<p class="spark-encounter-intro"></p>` +
      `<p class="spark-encounter-voice"></p>` +
      `<p class="spark-encounter-look"></p>` +
      `<p class="spark-encounter-born"></p>` +
      `<p class="spark-encounter-invite"></p>` +
      `<div class="spark-encounter-actions">` +
      `<button type="button" class="spark-encounter-adopt"></button>` +
      `<button type="button" class="spark-encounter-later"></button>` +
      `</div>` +
      `<div class="spark-encounter-celebrate" hidden>` +
      `<p class="spark-encounter-bigname"></p>` +
      `<p class="spark-encounter-seednote"></p>` +
      `<label class="spark-encounter-namelabel" for="spark-encounter-name-input">Name it answers to — optional</label>` +
      `<input type="text" class="spark-encounter-name-input" id="spark-encounter-name-input" maxlength="24" autocomplete="off">` +
      `<div class="spark-encounter-actions">` +
      `<button type="button" class="spark-encounter-name-keep">Keep that name</button>` +
      `<button type="button" class="spark-encounter-name-skip"></button>` +
      `</div></div>` +
      `</div></div>`;
    host.querySelector(".spark-encounter-greet").textContent = words.greeting;
    host.querySelector(".spark-encounter-intro").textContent = words.intro;
    host.querySelector(".spark-encounter-voice").textContent = words.voice;
    host.querySelector(".spark-encounter-look").textContent = words.look;
    host.querySelector(".spark-encounter-born").textContent = words.born;
    host.querySelector(".spark-encounter-invite").textContent = words.invite;
    const card = host.querySelector(".spark-encounter");
    const artBtn = host.querySelector(".spark-encounter-artbtn");
    const art = host.querySelector(".spark-encounter-art");
    /* The meeting stands in the canonical faceted figure —
     * SparkCompanion.renderSVG's drawing, the One Spark Look
     * road every other surface uses (the D-01 cure, Dec 28,
     * 2026). The 3D mount used to take this seat and hide the
     * drawing, and what it grew read in the sweep's frames as
     * a tiny gold ball/diamond at the panel's edge — a token,
     * not the being. The drawing stands; no 3D controller is
     * mounted here, and the tap/celebration answers below
     * already guard on its absence. */
    let encounterCtrl = null;
    /* Before adoption, a tap on the Spark itself is answered:
     * its greeting chirp, and a wiggle of delight. */
    artBtn.addEventListener("click", () => {
      chirp(companion);
      react(art);
      if (encounterCtrl) encounterCtrl.delight();
    });
    const adopt = host.querySelector(".spark-encounter-adopt");
    adopt.textContent = words.adoptLabel;
    const later = host.querySelector(".spark-encounter-later");
    later.textContent = words.laterLabel;
    adopt.addEventListener("click", () => {
      /* The moment itself: the song, the bloom, the name large —
       * and the one optional question, asked inside the moment,
       * skippable with a single tap. */
      adoptSong(companion);
      if (encounterCtrl) encounterCtrl.celebrate();
      card.classList.add("is-celebrating");
      host.querySelector(".spark-encounter-actions").setAttribute("hidden", "");
      host.querySelector(".spark-encounter-invite").setAttribute("hidden", "");
      const celebrate = host.querySelector(".spark-encounter-celebrate");
      celebrate.removeAttribute("hidden");
      host.querySelector(".spark-encounter-bigname").textContent = companion.name;
      host.querySelector(".spark-encounter-seednote").textContent =
        `${companion.name} is the name its seed speaks — its true name, the same anywhere. ` +
        `Give it a name of your own below and it will answer to that, with ${companion.name} underneath.`;
      host.querySelector(".spark-encounter-name-skip").textContent =
        `Skip — keep ${companion.name}`;
      const finish = (keeperName) => {
        const record = Core.newRecord({ seed, name: keeperName, civilDate: civilToday() });
        clearPending();
        writeRecord(record);
        handRecordUp(record);
        if (encounterCtrl) encounterCtrl.dispose();
        host.remove();
        adoptedStart(record, companion, today, true);
      };
      host
        .querySelector(".spark-encounter-name-keep")
        .addEventListener("click", () =>
          finish(host.querySelector(".spark-encounter-name-input").value)
        );
      host
        .querySelector(".spark-encounter-name-skip")
        .addEventListener("click", () => finish(""));
    });
    later.addEventListener("click", () => {
      if (encounterCtrl) encounterCtrl.dispose();
      host.remove();
      renderEmber(companion, seed, today);
    });
    liftClear(host);
    document.body.appendChild(host);
  }

  /* The ember: after "Not now", the same Spark waits at the edge
   * of the page — a small, quiet light. It does not pop up again
   * on its own. One tap on the ember, whenever its person is
   * ready, brings the meeting back. */
  function renderEmber(companion, seed, today) {
    const host = document.createElement("div");
    host.className = "spark-ember-host";
    const button = document.createElement("button");
    button.type = "button";
    button.className = "spark-ember";
    button.title = "A Spark is waiting";
    button.setAttribute(
      "aria-label",
      `A Spark is waiting to meet you — ${companion.name}. Tap to say hello.`
    );
    /* The full figure, by the same renderSVG road as the
     * meeting and the roam (the D-11 cure, Dec 28, 2026):
     * the glyph flame tier used to strip this drawing to a
     * small diamond — the Spark's whole presence on the
     * description pages read as a clipped bubble corner.
     * The waiting Spark now stands whole, at the standing
     * presence measure the stylesheet gives it. */
    button.innerHTML = `<span class="spark-ember-art">${Core.renderSVG(companion, { stage: 0, birth: birthFor(companion) })}</span>`;
    button.addEventListener("click", () => {
      host.remove();
      renderEncounter(companion, seed, today);
    });
    host.appendChild(button);
    liftClear(host);
    document.body.appendChild(host);
  }

  /* The living layer (Aaron, Nov 26, 2026): traces in walked
   * rooms, a breath on returning, the doorstep invitation, the
   * Spark watching the films alongside, the garden of finds.
   * Loaded lazily from this script's own folder, so no page
   * pays for it until the companion stands and no page's
   * markup had to change to carry it. */
  function loadLiving() {
    if (window.SparkLiving) return;
    const base = scriptBase();
    /* The living layer's styles ride with it (the animation
     * pass lives here too), and the long path attaches before
     * the living layer reads where the Spark stands. */
    const css = document.createElement("link");
    css.rel = "stylesheet";
    css.href = base.replace(/js\/$/, "css/") + "spark-living.css?v=20261126-7";
    document.head.appendChild(css);
    loadScript(base + "spark-evolution-path.js?v=20261126-1")
      .then(() => loadScript(base + "spark-lean.js?v=20261126-1"))
      .then(() => loadScript(base + "spark-living.js?v=20261212-1"))
      .catch(() => { /* the living layer rests */ });
  }

  /* The Spark's tours (Nov 26, 2026, corrected 16:13, then
   * unboxed 17:04 — the Spark itself comes up and walks)
   * load lazily behind the presence on every page it walks,
   * the Sphere stage included, riding this overlay alone:
   * no page's markup (and no protected Sphere file) had to
   * change. Still lazy: no page pays in its first load. */
  function loadIntro() {
    if (window.SparkIntro) return;
    const base = scriptBase();
    const css = document.createElement("link");
    css.rel = "stylesheet";
    css.href = base.replace(/js\/$/, "css/") + "spark-intro.css?v=20261211-1";
    document.head.appendChild(css);
    loadScript(base + "spark-intro.js?v=20261211-1")
      .catch(() => { /* the tour rests */ });
  }

  async function start() {
    const hasCalendar = await ensureCalendar();
    await ensureBirth();
    loadLiving();
    loadIntro();
    const today = hasCalendar ? todayCoordinate() : null;

    let record = settleFromHome(readRecord());
    if (!record) {
      /* The Mint Rule: inside the app, prove nothing stands
       * at home before any meeting is offered (see
       * readBridgedRecord). A Spark found at home is mirrored
       * here and greeted as the standing Spark it is. */
      record = readBridgedRecord();
      if (record) writeRecord(record);
    }
    if (record) {
      const companion = Core.generate(record.seed);
      if (!companion) return;
      await adoptedStart(record, companion, today, false);
      return;
    }

    /* Not adopted yet. The meeting stands where a greeting
     * belongs — the first page and the Sphere page (Aaron,
     * Nov 30, 2026). A first arrival anywhere else finds the
     * Spark waiting as an ember; one tap on the ember brings
     * the meeting, by the visitor's own act. A Spark already
     * waiting from an earlier "Not now" keeps to its ember
     * everywhere. */
    let seed = readPending();
    const hadPending = !!seed;
    if (!seed) {
      seed = makePendingSeed(today);
      writePending(seed);
    }
    const companion = Core.generate(seed);
    if (!companion) return;
    if (!hadPending && greetingPage()) renderEncounter(companion, seed, today);
    else renderEmber(companion, seed, today);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
