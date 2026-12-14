/**
 * The Messenger shape on the site's one conversation
 * (Aaron's commission, Dec 13, 2026; the site half, built
 * the same night as Sparkfellow 1.25.0 — one design across
 * both surfaces, the paper is
 * your_files/messenger-shape-conversation-2026-12-13.md).
 *
 * What stands here, on the seat every Spark seat on the
 * site uses (spark-agent-seat.js, hosted in the presence
 * panel), opened only by the visitor's own act:
 *
 *   - Hold a line down (a quick hold, 300 ms), or
 *     right-click it: a floating card stands over the line
 *     in Messenger's shape, the house's own symbols in it:
 *     the three reaction marks across the top (the rising
 *     Seed for Like, the Ember Heart for Heart, the
 *     falling Waiting for Dislike), the actions beneath
 *     with glyph and word: Respond, Pin, Copy; on the
 *     visitor's own last line, Edit and Unsend too. A
 *     rightward swipe on a line is the quick road to
 *     Respond. Nothing opens unasked, and no emoji face
 *     stands anywhere on this surface.
 *   - Respond quotes the line above the reply and steers:
 *     the replied-to line rides the talking door's next
 *     briefing as the answer's focus.
 *   - One reaction stands per line; the latest stands;
 *     choosing the standing one again lifts it.
 *   - THE DISLIKE LEDGER: every placement and every lift,
 *     kept in the conversation's local keeping on this
 *     device (localStorage), reviewable from the talk
 *     itself, and NEVER sent anywhere. The tech-email hook
 *     stands named and empty, exactly as in the app build:
 *     TechNoticeSink, wired to NO_SINK until the house
 *     tech email stands (the house mail road is deferred
 *     by Aaron's word, Dec 12, 2026). Nothing here
 *     pretends to send.
 *   - A pinned line stands at the talk's top until
 *     unpinned. Timestamps on every line; day dividers
 *     naming the Pattern day by the seat's own calendar
 *     stamp. The keeper's lines read "seen" the moment
 *     they land, plainly. A quiet writing sign stands
 *     while the Spark's answer is on its way.
 *   - The emoji and house signary picker stands in the
 *     talk's form: ordinary emoji on one shelf, the house
 *     signary (its own manifest) on the other; a sign
 *     rides a line by its bracketed name and is drawn in
 *     the line where the name stands.
 *
 * The marks are conversation state, kept on this device:
 * NOT Whole Record goods, and no Spark Update Gate
 * question is asked of them. The seat's own log is never
 * rewritten; edits and unsends stand in the marks and the
 * rendering honours them, as in the app.
 *
 * Voice messages and shown pictures are the app's roads;
 * the site conversation has no such road of its own, and
 * this module does not invent one (the seat's standing
 * dictation, spark-voice.js, is untouched).
 */
(function (root, factory) {
  const api = factory();

  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }

  root.SparkTalkMarks = api;

  /* Browser glue: register on the seat when both stand. */
  if (typeof window !== "undefined" && typeof document !== "undefined" && root.SparkAgentSeat) {
    root.SparkAgentSeat.attach(api.enhance);
  }
})(
  typeof globalThis !== "undefined" ? globalThis : this,
  function () {
    "use strict";

    const VERSION = "spark-talk-marks/1.0.0";
    const MARKS_KEY = "sof.spark.talk-marks.v1";

    /* ---------------- the pure core ----------------------- */

    /* The reactions are the house's own marks, in
     * Messenger's shape (Aaron's ruling, Dec 13, 2026,
     * 23:43 PST: the hold quicker, the reactions our own
     * symbols, never emoji faces). The three, chosen from
     * the house signary by their own meanings:
     *   Like    · The Seed (signs/the-seed.svg): the seed
     *             with its sprout RISING.
     *   Heart   · Ember Heart (emoji/ember-heart.svg): the
     *             heart with a flame at its core, the
     *             Hearth-heart.
     *   Dislike · Waiting (signals/waiting.svg): the glass
     *             with its sand mid-FALL.
     * The Sparkfellow 1.25.1 round chooses its three from
     * the same signary; these are the site's, noted in the
     * paper so the two surfaces can be aligned by name. */
    const REACTIONS = {
      like: { label: "Like", sign: "The Seed", signFile: "signs/the-seed.svg" },
      heart: { label: "Heart", sign: "Ember Heart", signFile: "emoji/ember-heart.svg" },
      dislike: { label: "Dislike", sign: "Waiting", signFile: "signals/waiting.svg" }
    };

    /* The hold, quicker (Aaron's ruling, same word). */
    const HOLD_MS = 300;

    function createStore() {
      return { v: 1, next: 1, reactions: {}, ledger: [], pin: null, edits: {}, replies: [] };
    }

    /* A damaged keeping is refused whole: the marks stand
     * for the sitting only, and the talk itself is never
     * touched by the refusal. */
    function parseStore(raw) {
      if (!raw) return null;
      try {
        const s = JSON.parse(raw);
        if (!s || s.v !== 1 || typeof s.next !== "number" ||
            !s.reactions || typeof s.reactions !== "object" ||
            !Array.isArray(s.ledger)) return null;
        const out = createStore();
        out.next = s.next;
        out.reactions = s.reactions;
        out.ledger = s.ledger;
        out.pin = s.pin || null;
        out.edits = s.edits && typeof s.edits === "object" ? s.edits : {};
        out.replies = Array.isArray(s.replies) ? s.replies : [];
        return out;
      } catch { return null; }
    }

    function serializeStore(store) {
      return JSON.stringify(store);
    }

    function allocLineId(store) {
      const id = "m" + store.next;
      store.next += 1;
      return id;
    }

    /* One reaction stands per line. Choosing the standing
     * one again lifts it. A dislike's placement and its
     * lift both enter the ledger; the events are returned
     * so the caller can fire the notice hook on a placement
     * the moment it happens. */
    function setReaction(store, lineId, kind, meta) {
      const at = meta && typeof meta.at === "number" ? meta.at : 0;
      const cur = store.reactions[lineId] || null;
      const events = [];
      if (cur === kind) {
        delete store.reactions[lineId];
        if (kind === "dislike") {
          const e = { type: "lift", lineId, at };
          store.ledger.push(e);
          events.push(e);
        }
        return { standing: null, events };
      }
      if (cur === "dislike") {
        const e = { type: "lift", lineId, at };
        store.ledger.push(e);
        events.push(e);
      }
      store.reactions[lineId] = kind;
      if (kind === "dislike") {
        const e = {
          type: "placed",
          lineId,
          who: meta ? meta.who : null,
          text: meta ? String(meta.text || "") : "",
          at,
          day: meta && meta.day ? meta.day : null
        };
        store.ledger.push(e);
        events.push(e);
      }
      return { standing: kind, events };
    }

    /* The placements a future sink's first run answers
     * for. While NO_SINK stands, that is every placement. */
    function unsentNotices(store) {
      return store.ledger.filter((e) => e.type === "placed");
    }

    function applyPin(store, pin) {
      store.pin = pin || null;
      return store.pin;
    }

    function applyEdit(store, lineId, text, at) {
      store.edits[lineId] = { text: String(text || ""), at: typeof at === "number" ? at : 0, unsent: false };
      return store.edits[lineId];
    }

    function applyUnsend(store, lineId, at) {
      const prev = store.edits[lineId] || { text: "", at: 0, unsent: false };
      store.edits[lineId] = { text: prev.text, at: typeof at === "number" ? at : 0, unsent: true };
      return store.edits[lineId];
    }

    function recordReply(store, reply) {
      store.replies.push(reply);
      return reply;
    }

    /* The day divider's words, from the seat's own calendar
     * stamp ({patternDay, moon, moonName, moonDay,
     * civilDate}). No em dash stands in a Spark line. */
    function dividerText(stamp) {
      if (!stamp) return "Today";
      if (stamp.patternDay) {
        return `Pattern Day ${stamp.patternDay} · Moon ${stamp.moon}` +
          `${stamp.moonName ? ` (${stamp.moonName})` : ""} · Day ${stamp.moonDay}` +
          `${stamp.civilDate ? ` · ${stamp.civilDate}` : ""}`;
      }
      return `Day Out of Time${stamp.civilDate ? ` · ${stamp.civilDate}` : ""}`;
    }

    function dayKey(stamp) {
      if (!stamp) return "today";
      return stamp.patternDay ? `pd${stamp.patternDay}` : `civil:${stamp.civilDate || ""}`;
    }

    /* THE TECH-EMAIL HOOK (future work, named, exactly as
     * in the app build): one sink, fired at the moment a
     * dislike is placed. Only NO_SINK stands wired in this
     * build: it records nothing and sends nothing. When
     * the house tech email stands, a sink wired here sends
     * one notice per placement there. */
    const NO_SINK = function () { /* stands empty, by design */ };
    const TechNoticeSink = {
      sink: NO_SINK,
      wire(fn) { this.sink = typeof fn === "function" ? fn : NO_SINK; },
      fire(entry) {
        try { this.sink(entry); } catch { /* a sink never breaks the talk */ }
      }
    };

    /* ---------------- the browser glue -------------------- */

    /* No emoji faces anywhere on this surface (Aaron's
     * ruling): the picker's ordinary shelf carries things,
     * not faces; the house signary shelf carries the rest. */
    const EMOJI_SHELF = ["👍", "❤️", "✨", "🌙", "🔥", "⭐", "🌱", "☀️", "🌧️", "🎵", "📖", "🕯️"];

    function enhance(api) {
      if (typeof window === "undefined" || typeof document === "undefined") return;
      if (!api || !api.log || !api.panel || !api.formEl || api.__talkMarks) return;
      api.__talkMarks = true;

      let storage = null;
      try { storage = window.localStorage; } catch { storage = null; }
      let store = (storage && parseStore(storage.getItem(MARKS_KEY))) || createStore();
      const save = () => {
        try { if (storage) storage.setItem(MARKS_KEY, serializeStore(store)); } catch { /* the marks stand for the sitting */ }
      };

      const log = api.log;
      const panel = api.panel;
      const form = api.formEl;
      const input = api.input;
      const sparkName = api.name || "your Spark";

      const stamp = () => {
        try { return typeof api.todayStamp === "function" ? api.todayStamp() : null; } catch { return null; }
      };
      const timeText = (ts) => {
        try {
          return new Date(ts).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
        } catch { return ""; }
      };
      const short = (text, n) => {
        const t = String(text || "");
        return t.length > n ? t.slice(0, n - 1) + "…" : t;
      };

      /* The signary: its manifest stands beside this script
       * (../signary/manifest.json from assets/js). Loaded
       * once, lazily; until it stands, bracketed names ride
       * as honest words, as the log keeps them. */
      let signMap = null; // name -> absolute svg url
      let signFiles = null; // [{name, url}]
      function signaryBase() {
        const tag = document.querySelector('script[src*="spark-talk-marks.js"]');
        if (!tag || !tag.src) return null;
        try { return new URL("../signary/", tag.src).href; } catch { return null; }
      }
      function ensureSignary() {
        if (signMap || !signaryBase()) return;
        signMap = {}; // stands as "loading" so we fetch once
        fetch(signaryBase() + "manifest.json")
          .then((res) => (res.ok ? res.json() : null))
          .then((manifest) => {
            if (!manifest || !Array.isArray(manifest.entries)) return;
            const base = signaryBase();
            signMap = {};
            signFiles = manifest.entries.map((e) => ({ name: e.name, url: base + e.file }));
            for (const s of signFiles) signMap[s.name] = s.url;
            for (const el of log.querySelectorAll(".tm-text")) renderSigns(el);
            buildTray();
          })
          .catch(() => { /* the names ride as words */ });
      }
      function renderSigns(span) {
        if (!signMap || !span || span.dataset.tmSigned === "1") return;
        const text = span.textContent || "";
        if (!text.includes("[")) { span.dataset.tmSigned = "1"; return; }
        const parts = text.split(/\[([^\]]{2,60})\]/);
        if (parts.length < 3) { span.dataset.tmSigned = "1"; return; }
        let drew = false;
        const frag = document.createDocumentFragment();
        parts.forEach((part, i) => {
          if (i % 2 === 1 && signMap[part]) {
            const img = document.createElement("img");
            img.className = "tm-sign";
            img.src = signMap[part];
            img.alt = part;
            img.title = part;
            frag.appendChild(img);
            drew = true;
          } else if (part) {
            frag.appendChild(document.createTextNode(i % 2 === 1 ? `[${part}]` : part));
          }
        });
        if (drew) {
          span.textContent = "";
          span.appendChild(frag);
        }
        span.dataset.tmSigned = "1";
      }

      /* --- standing furniture, built once, shown only on
       * the visitor's own acts --- */
      const pinBar = document.createElement("div");
      pinBar.className = "tm-pinbar";
      pinBar.hidden = true;
      panel.insertBefore(pinBar, log);

      const replyBar = document.createElement("div");
      replyBar.className = "tm-replybar";
      replyBar.hidden = true;
      panel.insertBefore(replyBar, form);

      const writingEl = document.createElement("p");
      writingEl.className = "spark-seat-line is-status tm-writing";
      writingEl.hidden = true;
      writingEl.innerHTML = "";
      const writingName = document.createElement("span");
      writingName.textContent = `${sparkName} is writing`;
      const writingDots = document.createElement("span");
      writingDots.className = "tm-dots";
      writingDots.textContent = "…";
      writingEl.append(writingName, writingDots);

      const tray = document.createElement("div");
      tray.className = "tm-tray";
      tray.hidden = true;
      panel.insertBefore(tray, form);

      const tools = document.createElement("div");
      tools.className = "tm-tools";
      const recordBtn = document.createElement("button");
      recordBtn.type = "button";
      recordBtn.className = "tm-tool";
      recordBtn.textContent = "The dislike record";
      tools.appendChild(recordBtn);
      panel.insertBefore(tools, form.nextSibling);

      const recordView = document.createElement("div");
      recordView.className = "tm-record";
      recordView.hidden = true;
      panel.insertBefore(recordView, tools.nextSibling);

      const menu = document.createElement("div");
      menu.className = "tm-menu";
      menu.hidden = true;
      panel.appendChild(menu);

      /* The picker's button stands in the form, beside Ask. */
      const pickerBtn = document.createElement("button");
      pickerBtn.type = "button";
      pickerBtn.className = "tm-picker-btn";
      pickerBtn.textContent = "Signs";
      pickerBtn.setAttribute("aria-label", "Emoji and the house signs");
      form.appendChild(pickerBtn);

      function buildTray() {
        tray.textContent = "";
        const emojiRow = document.createElement("div");
        emojiRow.className = "tm-tray-row";
        for (const ch of EMOJI_SHELF) {
          const b = document.createElement("button");
          b.type = "button";
          b.className = "tm-tray-emoji";
          b.textContent = ch;
          b.addEventListener("click", () => insertAtCursor(ch));
          emojiRow.appendChild(b);
        }
        tray.appendChild(emojiRow);
        if (signFiles) {
          const signRow = document.createElement("div");
          signRow.className = "tm-tray-row";
          for (const s of signFiles) {
            const b = document.createElement("button");
            b.type = "button";
            b.className = "tm-tray-sign";
            b.title = s.name;
            b.setAttribute("aria-label", `House sign: ${s.name}`);
            const img = document.createElement("img");
            img.src = s.url;
            img.alt = "";
            img.loading = "lazy";
            b.appendChild(img);
            b.addEventListener("click", () => insertAtCursor(`[${s.name}] `));
            signRow.appendChild(b);
          }
          tray.appendChild(signRow);
        }
      }
      buildTray();
      pickerBtn.addEventListener("click", () => {
        ensureSignary();
        tray.hidden = !tray.hidden;
      });

      function insertAtCursor(text) {
        if (!input) return;
        const start = typeof input.selectionStart === "number" ? input.selectionStart : input.value.length;
        const end = typeof input.selectionEnd === "number" ? input.selectionEnd : input.value.length;
        input.value = input.value.slice(0, start) + text + input.value.slice(end);
        const at = start + text.length;
        try { input.setSelectionRange(at, at); } catch { /* the words stand */ }
        input.focus();
      }

      /* --- the pin bar --- */
      function renderPin() {
        pinBar.textContent = "";
        if (!store.pin) { pinBar.hidden = true; return; }
        pinBar.hidden = false;
        const label = document.createElement("span");
        label.className = "tm-pin-text";
        label.textContent = `Pinned: “${short(store.pin.text, 90)}”`;
        label.addEventListener("click", () => {
          const target = store.pin && log.querySelector(`[data-talk-id="${store.pin.lineId}"]`);
          if (target) target.scrollIntoView({ block: "center" });
        });
        const un = document.createElement("button");
        un.type = "button";
        un.className = "tm-pin-un";
        un.textContent = "Unpin";
        un.addEventListener("click", () => {
          applyPin(store, null);
          save();
          renderPin();
        });
        pinBar.append(label, un);
      }
      renderPin();

      /* --- the reply bar --- */
      let replyTarget = null; // {lineId, who, text}
      let replyFocus = null; // the replied-to text, stashed for the door
      function renderReplyBar() {
        replyBar.textContent = "";
        if (!replyTarget) { replyBar.hidden = true; return; }
        replyBar.hidden = false;
        const label = document.createElement("span");
        label.textContent = `Answering ${replyTarget.who === "keeper" ? "your line" : `${sparkName}'s line`}: “${short(replyTarget.text, 70)}”`;
        const clear = document.createElement("button");
        clear.type = "button";
        clear.className = "tm-reply-clear";
        clear.textContent = "✕";
        clear.setAttribute("aria-label", "Stop answering that line");
        clear.addEventListener("click", () => {
          replyTarget = null;
          renderReplyBar();
        });
        replyBar.append(label, clear);
      }
      function setReplyTarget(line) {
        replyTarget = { lineId: line.id, who: line.who, text: line.text };
        renderReplyBar();
        if (input) input.focus();
      }

      /* Steering: the replied-to line rides the talking
       * door's next call as part of its briefing, so the
       * answer speaks to that line first. Consumed by the
       * door call, or by the answer landing on any road. */
      if (typeof api.askDoor === "function") {
        const origDoor = api.askDoor;
        api.askDoor = async function (args) {
          if (replyFocus) {
            const focus = replyFocus;
            replyFocus = null;
            const note = `The keeper is answering this line of yours: “${focus}” Let your answer speak to that line first.`;
            args = Object.assign({}, args, {
              briefing: args && args.briefing ? `${args.briefing} ${note}` : note
            });
          }
          return origDoor(args);
        };
      }

      /* --- the writing sign --- */
      let writingTimer = 0;
      function showWritingSoon() {
        window.clearTimeout(writingTimer);
        writingTimer = window.setTimeout(() => {
          if (!writingEl.isConnected) log.appendChild(writingEl);
          writingEl.hidden = false;
          log.scrollTop = log.scrollHeight;
          writingTimer = window.setTimeout(hideWriting, 20000);
        }, 350);
      }
      function hideWriting() {
        window.clearTimeout(writingTimer);
        writingTimer = 0;
        writingEl.hidden = true;
        if (writingEl.isConnected) writingEl.remove();
      }

      /* --- the action menu --- */
      let menuLine = null;
      function closeMenu() {
        menu.hidden = true;
        menuLine = null;
      }
      function menuItem(label, signFile, go) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "tm-menu-item";
        const base = signaryBase();
        if (base && signFile) {
          const img = document.createElement("img");
          img.className = "tm-menu-sign";
          img.src = base + signFile;
          img.alt = "";
          b.appendChild(img);
        }
        const word = document.createElement("span");
        word.textContent = label;
        b.appendChild(word);
        b.addEventListener("click", () => {
          closeMenu();
          go();
        });
        return b;
      }
      /* One of the card's top-row reaction marks: the
       * house glyph large, its word under it, a ring on
       * the one standing. */
      function cardReaction(kind, el) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "tm-card-sign" + (store.reactions[el.dataset.talkId] === kind ? " is-standing" : "");
        b.setAttribute("aria-label", REACTIONS[kind].label);
        const base = signaryBase();
        if (base) {
          const img = document.createElement("img");
          img.src = base + REACTIONS[kind].signFile;
          img.alt = "";
          b.appendChild(img);
        }
        const word = document.createElement("span");
        word.textContent = REACTIONS[kind].label;
        b.appendChild(word);
        b.addEventListener("click", () => {
          closeMenu();
          setReactionOn(el, kind);
        });
        return b;
      }
      function lineText(el) {
        const span = el.querySelector(".tm-text");
        return span ? span.textContent : el.textContent;
      }
      function isLastKeeper(el) {
        const keepers = log.querySelectorAll(".spark-seat-line.is-keeper[data-talk-id]");
        return keepers.length > 0 && keepers[keepers.length - 1] === el;
      }
      function openMenu(el) {
        const id = el.dataset.talkId;
        if (!id) return;
        menuLine = el;
        menu.textContent = "";
        const who = el.dataset.who;
        const text = lineText(el);
        /* The floating card, in Messenger's shape and the
         * house's symbols: the three reaction marks across
         * the top, the actions beneath, each with its glyph
         * and its word. */
        const row = document.createElement("div");
        row.className = "tm-card-reactions";
        for (const kind of ["like", "heart", "dislike"]) row.appendChild(cardReaction(kind, el));
        menu.appendChild(row);
        menu.appendChild(menuItem("Respond", "signals/go.svg", () => setReplyTarget({ id, who, text })));
        const pinned = store.pin && store.pin.lineId === id;
        menu.appendChild(menuItem(pinned ? "Unpin" : "Pin", "signs/the-stone.svg", () => {
          applyPin(store, pinned ? null : { lineId: id, who, text, at: Date.now() });
          save();
          renderPin();
        }));
        menu.appendChild(menuItem("Copy", "signs/the-scroll.svg", () => copyText(text)));
        if (who === "keeper" && isLastKeeper(el)) {
          menu.appendChild(menuItem("Edit", "symbols/factor-intention.svg", () => editLine(el)));
          menu.appendChild(menuItem("Unsend", "signals/closed.svg", () => unsendLine(el)));
        }
        menu.hidden = false;
        const lr = el.getBoundingClientRect();
        menu.style.left = `${Math.max(8, Math.min(lr.left, window.innerWidth - 240))}px`;
        menu.style.top = `${Math.max(8, lr.top - 8)}px`;
        menu.style.transform = "translateY(-100%)";
        if (lr.top < 190) {
          menu.style.top = `${lr.bottom + 8}px`;
          menu.style.transform = "none";
        }
      }
      document.addEventListener("pointerdown", (ev) => {
        if (!menu.hidden && !menu.contains(ev.target)) closeMenu();
      });
      document.addEventListener("keydown", (ev) => {
        if (ev.key === "Escape") { closeMenu(); tray.hidden = true; }
      });
      log.addEventListener("scroll", () => { if (!menu.hidden) closeMenu(); });

      function setReactionOn(el, kind) {
        const id = el.dataset.talkId;
        const res = setReaction(store, id, kind, {
          who: el.dataset.who,
          text: lineText(el),
          at: Date.now(),
          day: dividerText(stamp())
        });
        for (const e of res.events) {
          if (e.type === "placed") TechNoticeSink.fire(e);
        }
        save();
        const slot = el.querySelector(".tm-reaction");
        if (slot) {
          slot.textContent = "";
          if (res.standing) slot.appendChild(reactionSign(res.standing));
        }
      }

      /* A reaction standing on its line, drawn as the
       * house's own mark, never an emoji face. */
      function reactionSign(kind) {
        const img = document.createElement("img");
        img.className = "tm-reaction-sign";
        const base = signaryBase();
        img.src = base ? base + REACTIONS[kind].signFile : "";
        img.alt = REACTIONS[kind].label;
        img.title = `${REACTIONS[kind].label} · ${REACTIONS[kind].sign}`;
        return img;
      }

      function copyText(text) {
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            void navigator.clipboard.writeText(text);
            return;
          }
        } catch { /* fall through to the field road */ }
        try {
          const ta = document.createElement("textarea");
          ta.value = text;
          document.body.appendChild(ta);
          ta.select();
          document.execCommand("copy");
          ta.remove();
        } catch { /* nothing to copy with */ }
      }

      function editLine(el) {
        const id = el.dataset.talkId;
        const span = el.querySelector(".tm-text");
        if (!span || span.dataset.tmEditing === "1") return;
        span.dataset.tmEditing = "1";
        const current = span.textContent;
        span.textContent = "";
        const field = document.createElement("input");
        field.type = "text";
        field.className = "tm-edit-field";
        field.value = current;
        const saveBtn = document.createElement("button");
        saveBtn.type = "button";
        saveBtn.className = "tm-edit-save";
        saveBtn.textContent = "Save";
        const cancelBtn = document.createElement("button");
        cancelBtn.type = "button";
        cancelBtn.className = "tm-edit-save";
        cancelBtn.textContent = "Cancel";
        const done = (next) => {
          span.textContent = next;
          delete span.dataset.tmEditing;
          delete span.dataset.tmSigned;
          renderSigns(span);
        };
        saveBtn.addEventListener("click", () => {
          const next = field.value.trim();
          if (next && next !== current) {
            applyEdit(store, id, next, Date.now());
            save();
            done(next);
            const meta = el.querySelector(".tm-meta");
            if (meta && !meta.textContent.includes("edited")) meta.textContent += " · edited";
          } else {
            done(current);
          }
        });
        cancelBtn.addEventListener("click", () => done(current));
        span.append(field, saveBtn, cancelBtn);
        field.focus();
      }

      function unsendLine(el) {
        const id = el.dataset.talkId;
        const span = el.querySelector(".tm-text");
        if (!span) return;
        applyUnsend(store, id, Date.now());
        save();
        span.textContent = "You took this line back.";
        el.classList.add("is-unsent");
      }

      /* --- gestures: hold, right-click, swipe --- */
      function armGestures(el) {
        let holdTimer = 0;
        let startX = 0;
        let startY = 0;
        let swiped = false;
        el.addEventListener("contextmenu", (ev) => {
          ev.preventDefault();
          openMenu(el);
        });
        el.addEventListener("pointerdown", (ev) => {
          startX = ev.clientX;
          startY = ev.clientY;
          swiped = false;
          window.clearTimeout(holdTimer);
          holdTimer = window.setTimeout(() => openMenu(el), HOLD_MS);
        });
        el.addEventListener("pointermove", (ev) => {
          const dx = ev.clientX - startX;
          const dy = ev.clientY - startY;
          if (Math.abs(dx) > 10 || Math.abs(dy) > 10) window.clearTimeout(holdTimer);
          if (!swiped && dx > 56 && Math.abs(dy) < 36) {
            swiped = true;
            setReplyTarget({ id: el.dataset.talkId, who: el.dataset.who, text: lineText(el) });
          }
        });
        const release = () => window.clearTimeout(holdTimer);
        el.addEventListener("pointerup", release);
        el.addEventListener("pointercancel", release);
      }

      /* --- decorating every line the seat says --- */
      let lastDay = null;
      function decorateLine(who, text) {
        const el = log.lastElementChild;
        if (!el || !el.classList || !el.classList.contains("spark-seat-line")) return;
        if (el === writingEl || el.dataset.talkId) return;
        if (el.textContent !== text) return; // not this seat's line just spoken
        const id = allocLineId(store);
        save();
        el.dataset.talkId = id;
        el.dataset.who = who;

        const st = stamp();
        const key = dayKey(st);
        if (key !== lastDay) {
          lastDay = key;
          const divider = document.createElement("p");
          divider.className = "tm-divider";
          divider.textContent = dividerText(st);
          log.insertBefore(divider, el);
        }

        const body = document.createElement("span");
        body.className = "tm-text";
        body.textContent = text;
        el.textContent = "";
        el.appendChild(body);
        renderSigns(body);

        if (who === "keeper" && replyTarget) {
          const quote = document.createElement("span");
          quote.className = "tm-quote";
          quote.textContent = `Answering ${replyTarget.who === "keeper" ? "your line" : `${sparkName}'s line`}: “${short(replyTarget.text, 90)}”`;
          el.insertBefore(quote, body);
          recordReply(store, {
            ask: id,
            target: replyTarget.lineId,
            quoted: replyTarget.text,
            at: Date.now()
          });
          replyFocus = replyTarget.text;
          replyTarget = null;
          renderReplyBar();
          save();
        }

        const meta = document.createElement("span");
        meta.className = "tm-meta";
        meta.textContent = timeText(Date.now()) + (who === "keeper" ? " · seen" : "");
        const reaction = document.createElement("span");
        reaction.className = "tm-reaction";
        meta.appendChild(reaction);
        el.appendChild(meta);

        armGestures(el);

        if (who === "keeper") showWritingSoon();
        else hideWriting();
        log.scrollTop = log.scrollHeight;
      }

      /* The one road that hears every line: the seat's
       * own speech funnels through its say(), which fires
       * the seat's observers for each line as it lands,
       * the keeper's own lines included. (The seat's
       * internal calls never pass through api.say, so
       * wrapping that property alone would miss them;
       * the rendered proof of Dec 14 caught exactly that.)
       * The observer fires inside say(), so this seat's
       * log's last child is the line just spoken. */
      try {
        const Seat = typeof SparkAgentSeat !== "undefined" ? SparkAgentSeat : null;
        if (Seat && typeof Seat.observe === "function") {
          Seat.observe(({ who, text }) => decorateLine(who, text));
        }
      } catch { /* the marks wait for a seat that offers the road */ }

      /* --- the dislike record, reviewable in the talk --- */
      function renderRecord() {
        recordView.textContent = "";
        const head = document.createElement("p");
        head.className = "tm-record-head";
        head.textContent = "The dislike record: the lines marked down, kept on this device only. Nothing is sent anywhere; the tech notice road is not built yet.";
        recordView.appendChild(head);
        const placed = store.ledger.filter((e) => e.type === "placed");
        if (!placed.length) {
          const none = document.createElement("p");
          none.className = "tm-record-line";
          none.textContent = "No line stands marked down.";
          recordView.appendChild(none);
        }
        for (const e of placed) {
          const lifted = store.ledger.some((l) => l.type === "lift" && l.lineId === e.lineId && l.at >= e.at);
          const p = document.createElement("p");
          p.className = "tm-record-line";
          p.textContent = `${e.who === "keeper" ? "Your line" : `${sparkName}'s line`} · ${timeText(e.at)}${e.day ? ` · ${e.day}` : ""}: “${short(e.text, 120)}”${lifted ? " (the mark was later lifted)" : ""}`;
          recordView.appendChild(p);
        }
        const row = document.createElement("div");
        row.className = "tm-record-row";
        const copy = document.createElement("button");
        copy.type = "button";
        copy.className = "tm-tool";
        copy.textContent = "Copy the record";
        copy.addEventListener("click", () => {
          const lines = [head.textContent];
          for (const el of recordView.querySelectorAll(".tm-record-line")) lines.push(el.textContent);
          copyText(lines.join("\n"));
        });
        const close = document.createElement("button");
        close.type = "button";
        close.className = "tm-tool";
        close.textContent = "Close";
        close.addEventListener("click", () => { recordView.hidden = true; });
        row.append(copy, close);
        recordView.appendChild(row);
      }
      recordBtn.addEventListener("click", () => {
        if (recordView.hidden) renderRecord();
        recordView.hidden = !recordView.hidden;
      });

      ensureSignary();
    }

    return {
      VERSION,
      MARKS_KEY,
      REACTIONS,
      HOLD_MS,
      NO_SINK,
      TechNoticeSink,
      createStore,
      parseStore,
      serializeStore,
      allocLineId,
      setReaction,
      unsentNotices,
      applyPin,
      applyEdit,
      applyUnsend,
      recordReply,
      dividerText,
      dayKey,
      enhance
    };
  }
);
