/* sphere-fullscreen.js — the Sphere almost full screen
 * (Dec 3, 2026 — Aaron, reviewing the layout-fixed PR #449
 * preview on his phone: "This needs to pretty much be worked
 * out to always be a fuller screen. Those options should be
 * like menu buttons. Or something. Make this look better.
 * The sphere should almost be full screen.")
 *
 * The layout fix (earlier today) made the whole sphere stand
 * inside its stage; this pass gives the stage the screen.
 * The stacked rows that stood under the stage — the mode
 * tabs' dock seat, the "Go to" jump, the Year/Moon/Week/Day/
 * Agenda scale, the explainer line, the Patterns door, and
 * the dock's five doors — leave the standing layout:
 *
 *   - the frame's bottom bar (the rebuild dock itself, in a
 *     new dress) carries the primary view switch — Today /
 *     Passage / Years / Pattern, the same buttons in a
 *     segmented seat — and one Menu button;
 *   - everything else lives behind that Menu button, in a
 *     sheet that opens over the stage and dismisses cleanly
 *     (the backdrop, the Menu button again, Escape, or
 *     choosing a destination inside it);
 *   - the moon line leaves the wrapper's flow and rides the
 *     stage as a chip at its top centre, yielding downward
 *     while a stage card (or the Play pill, at desktop width)
 *     would meet it — the moon disc's own stepping pattern;
 *   - the sky line's band seat shows its primary line only
 *     at phone width; while the menu is open the whole sky
 *     line stands in the sheet, and it returns to the band
 *     when the menu closes. One element, moved — never a
 *     mirrored copy — so its live writers reach it wherever
 *     it stands.
 *
 * Nothing is deleted and no control is rewired: every piece
 * keeps its own listeners wherever it stands (nodes move;
 * wiring stays). The stage dock keeps its seat in the column
 * — emptied and hidden — so the doorstep's seat rule
 * (directly before it) behaves exactly as before.
 *
 * The Living Day app view (body.sphere-app) is the one other
 * frame this page wears, and it has its own standing law for
 * these same pieces (Nov 30, 2026: on entering, the app shell
 * adopts the whole stage dock into its Day sheet, so mode
 * and "Go to" stay one tap away, together). This pass
 * therefore stands DOWN while the app view stands: every
 * piece returns to its standing seat before the shell's
 * adoption is read, and the pass re-stands when the keeper
 * leaves the app view. The watcher below rides the body
 * class the shell itself sets; the shell's own enter/exit
 * work runs to completion first (a class observer's turn
 * comes after the task that set the class), so the two
 * never move the same piece in the same moment.
 *
 * The pass stands only in the page's own frame. If the
 * frame never stands, the page keeps its standing layout
 * untouched — the dress in sphere-fullscreen.css is gated
 * on the html class this script sets only while the reseat
 * stands.
 */
(() => {
  "use strict";

  const VERSION = "20261204-1";

  function el(tag, className) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    return node;
  }

  function frameReady() {
    if (document.body.classList.contains("sphere-app")) return null;
    if (!document.documentElement.classList.contains("armillary-app")) return null;
    const main = document.querySelector("main.sphere-page");
    if (!main) return null;
    const stageDock = main.querySelector(":scope > .sphere-stage-dock");
    const dock = main.querySelector(":scope > .sphere-rebuild-dock");
    if (!stageDock || !dock) return null;
    const quickNav = stageDock.querySelector(".sphere-quick-nav");
    const modeControls = stageDock.querySelector(".sphere-mode-controls");
    const dayDetailsBtn = dock.querySelector("[data-sphere-rebuild-daydetails]");
    /* The Patterns door row is created by the day-world
     * adapter on its own clock; the reseat waits for it too,
     * so the row is never left standing in the column by a
     * build that ran before the row existed. */
    const doorRowEl = document.querySelector(".dw-door-row");
    if (!quickNav || !modeControls || !dayDetailsBtn || !doorRowEl) return null;
    return {
      main,
      stageDock,
      dock,
      quickNav,
      modeControls,
      /* Sphere Visibility (Dec 4, 2026): the caption stands in
       * its sidebar room now (sphere-rebuild.js), not in the
       * surface column — the sky line's home is read
       * document-wide, the element itself, wherever it stands. */
      caption: document.querySelector(".sphere-rebuild-caption"),
      wrapper: main.querySelector(":scope > .sphere-wrapper"),
      doorRow: main.querySelector(":scope > .dw-door-row") || doorRowEl,
      modeSummary: stageDock.querySelector("#sphere-mode-summary"),
      modeSeat: stageDock.querySelector(".sphere-stage-dock-mode"),
    };
  }

  /* The standing state of the pass: what was moved, and the
   * pieces the sheet and bar are made of, so the app view's
   * stand-down can put every piece back and a later re-stand
   * can build the sheet fresh. */
  let stood = null;

  function build(frame) {
    const { main, stageDock, dock, quickNav, modeControls, caption, wrapper, doorRow, modeSummary, modeSeat } = frame;

    /* ── The sheet and its backdrop ─────────────────────── */
    const backdrop = el("div", "sphere-menu-backdrop");
    backdrop.setAttribute("aria-hidden", "true");
    const sheet = el("section", "sphere-menu-sheet");
    sheet.id = "sphere-menu-sheet";
    sheet.setAttribute("role", "dialog");
    sheet.setAttribute("aria-label", "Sphere menu");
    sheet.setAttribute("aria-hidden", "true");

    const head = el("div", "sphere-menu-head");
    const title = el("h2", "sphere-menu-title");
    title.textContent = "Sphere menu";
    const closeBtn = el("button", "sphere-menu-close");
    closeBtn.type = "button";
    closeBtn.textContent = "Close";
    head.appendChild(title);
    if (modeSummary) head.appendChild(modeSummary);
    head.appendChild(closeBtn);
    sheet.appendChild(head);

    function section(name) {
      const box = el("section", "sphere-menu-section");
      const heading = el("h3", "sphere-menu-heading");
      heading.textContent = name;
      box.appendChild(heading);
      sheet.appendChild(box);
      return box;
    }

    /* The "Go to" jump, whole: its field, its Go button, the
     * time scale, and its explainer line (the brief's own seat
     * for the line: inside the menu). */
    section("Go to").appendChild(quickNav);

    /* The doors: the Patterns door row, then the dock's five
     * doors in their standing order. */
    const doors = section("Doors");
    if (doorRow) doors.appendChild(doorRow);
    const doorsGroup = el("div", "sphere-menu-doors");
    const dockDoors = Array.prototype.slice.call(dock.children);
    dockDoors.forEach((btn) => doorsGroup.appendChild(btn));
    doors.appendChild(doorsGroup);

    /* The sky line's seat while the menu stands open. The
     * section stands only while the sky line exists to fill
     * it (checked again each time the menu opens). */
    const skySeat = el("div", "sphere-menu-sky-seat");
    const skySection = section("Sky");
    skySection.appendChild(skySeat);
    skySection.hidden = true;

    main.appendChild(backdrop);
    main.appendChild(sheet);

    /* ── The bottom bar: the mode switch, segmented, and the
     * Menu button, in the dock's own element. ──────────── */
    const menuBtn = el("button", "sphere-menu-btn sphere-rebuild-dock-btn");
    menuBtn.type = "button";
    menuBtn.textContent = "Menu";
    menuBtn.setAttribute("aria-haspopup", "dialog");
    menuBtn.setAttribute("aria-expanded", "false");
    menuBtn.setAttribute("aria-controls", "sphere-menu-sheet");
    dock.appendChild(modeControls);
    dock.appendChild(menuBtn);

    /* The stage dock keeps its seat — emptied, hidden — for
     * the doorstep's seat rule, which names the element
     * itself. (The app shell's stage-dock adoption is the
     * other behaviour that names it; the stand-down below
     * answers that one.) */
    if (modeSeat) modeSeat.remove();
    stageDock.classList.add("sphere-stage-dock--emptied");

    document.documentElement.classList.add("sphere-fullscreen");

    /* ── Open and close ─────────────────────────────────── */
    let open = false;
    let returnFocus = null;
    const behindMenu = [wrapper, caption].filter(Boolean);

    function skyline() {
      return document.getElementById("sphere-live-environment-telemetry");
    }

    function openMenu() {
      if (open) return;
      open = true;
      returnFocus = document.activeElement;
      document.documentElement.classList.add("sphere-menu-open");
      sheet.removeAttribute("aria-hidden");
      menuBtn.setAttribute("aria-expanded", "true");
      /* The sky line joins the sheet only while it stands
       * visible — where it has not woken (no live sky yet),
       * its section stays folded away rather than standing
       * empty, and the line keeps its band seat. */
      const sky = skyline();
      const skyStands = Boolean(sky) && !sky.hidden && sky.getClientRects().length > 0;
      skySection.hidden = !skyStands;
      if (skyStands) skySeat.appendChild(sky);
      behindMenu.forEach((node) => node.setAttribute("inert", ""));
      try { closeBtn.focus({ preventScroll: true }); } catch (err) { /* the sheet stands regardless */ }
    }

    function closeMenu() {
      if (!open) return;
      open = false;
      const roomsOpen = document.documentElement.classList.contains("armillary-rooms-open");
      document.documentElement.classList.remove("sphere-menu-open");
      sheet.setAttribute("aria-hidden", "true");
      menuBtn.setAttribute("aria-expanded", "false");
      const sky = skyline();
      if (sky && caption && sky.parentElement !== caption) caption.appendChild(sky);
      /* The rooms sheet owns the inert standing while it is
       * open (its doors are how a keeper leaves this menu for
       * a room); only stand the frame back up when no room
       * stands over it. */
      if (!roomsOpen) {
        behindMenu.forEach((node) => node.removeAttribute("inert"));
        if (returnFocus && returnFocus.isConnected) {
          try { returnFocus.focus({ preventScroll: true }); } catch (err) { /* focus is a courtesy */ }
        }
      }
      returnFocus = null;
    }

    menuBtn.addEventListener("click", () => { if (open) closeMenu(); else openMenu(); });
    closeBtn.addEventListener("click", () => closeMenu());
    backdrop.addEventListener("click", () => closeMenu());
    /* Choosing a destination closes the menu: any button in
     * the sheet is a door, a jump, or a scale — the keeper's
     * tap lands, its own handlers run first (this listener
     * rides the bubble, after the target's own), and the
     * menu steps back. Typing in the jump field is not a
     * choice and never closes it. */
    sheet.addEventListener("click", (event) => {
      if (event.target.closest("button")) closeMenu();
    });
    document.addEventListener("keydown", (event) => {
      if (!open || event.key !== "Escape") return;
      if (document.documentElement.classList.contains("armillary-rooms-open")) return;
      event.preventDefault();
      closeMenu();
    });
    /* A room asked for from elsewhere (the caption's More,
     * the Spark's doors) closes the menu as the rooms rise —
     * the rooms' own state, watched the way the shell itself
     * watches it. */
    const roomsWatch = new MutationObserver(() => {
      if (open && document.documentElement.classList.contains("armillary-rooms-open")) closeMenu();
    });
    roomsWatch.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

    stood = {
      frame, sheet, backdrop, menuBtn, dockDoors, skySeat, closeMenu, roomsWatch,
      isOpen: () => open,
    };

    window.SphereFullscreen = Object.freeze({
      VERSION,
      isOpen: () => open,
      open: openMenu,
      close: closeMenu,
    });
  }

  /* Stand the pass down: every moved piece returns to its
   * standing seat, in its standing order — the page the app
   * shell (and any other frame) expects to find. The stage
   * dock may itself be standing in the app shell's Day sheet
   * by the time this runs (its adoption is the shell's own
   * move); the pieces return INTO the dock wherever it
   * stands, which is exactly the seat the adoption promises
   * them. */
  function restore() {
    if (!stood) return;
    const { frame, sheet, backdrop, menuBtn, dockDoors, skySeat, closeMenu, roomsWatch } = stood;
    const { main, stageDock, dock, quickNav, modeControls, caption, wrapper, doorRow, modeSummary } = frame;
    closeMenu();
    roomsWatch.disconnect();
    /* The sky line home to the band, if the menu held it. */
    const sky = document.getElementById("sphere-live-environment-telemetry");
    if (sky && caption && sky.parentElement === skySeat) caption.appendChild(sky);
    [wrapper, caption].forEach((node) => { if (node) node.removeAttribute("inert"); });
    /* The mode group home: its seat rebuilt in the stage
     * dock, the switch and the summary in their order. */
    const seat = el("div", "sphere-stage-dock-mode");
    seat.appendChild(modeControls);
    if (modeSummary) seat.appendChild(modeSummary);
    stageDock.insertBefore(seat, stageDock.firstChild);
    stageDock.appendChild(quickNav);
    stageDock.classList.remove("sphere-stage-dock--emptied");
    /* The dock's doors home, in their standing order; the
     * Menu button leaves with the sheet. */
    dockDoors.forEach((btn) => dock.appendChild(btn));
    menuBtn.remove();
    /* The Patterns row home: directly before the dock, the
     * seat its own watcher keeps. */
    if (doorRow && dock.parentElement === main) main.insertBefore(doorRow, dock);
    sheet.remove();
    backdrop.remove();
    document.documentElement.classList.remove("sphere-fullscreen");
    document.documentElement.classList.remove("sphere-menu-open");
    stood = null;
  }

  /* ── The moon line's chip yields to the stage's cards ───
   * The sky-phase line rides the stage's top centre as a
   * chip (sphere-fullscreen.css). The stage's top-left
   * card — the Today card in the day views, the
   * selected-year card in the Years view — stands in the
   * label layer where the chip's centre seat can reach
   * it; while their boxes would meet, the chip steps
   * below the card — the moon disc's own stepping
   * pattern, measured on boxes, not guessed. */
  function settleLine() {
    if (!stood) return;
    const line = document.querySelector(".sphere-sky-phase-line:not([hidden])");
    if (!line || !line.textContent.trim()) return;
    line.classList.remove("is-shifted");
    const lr = line.getBoundingClientRect();
    if (!lr.width) return;
    const meets = (r) => r.width && lr.left < r.right + 4 && lr.right > r.left - 4 &&
      lr.top < r.bottom + 4 && lr.bottom > r.top - 4;
    const labels = document.querySelectorAll(".sphere-semantic-label");
    for (let i = 0; i < labels.length; i += 1) {
      if (meets(labels[i].getBoundingClientRect())) { line.classList.add("is-shifted"); return; }
    }
    /* The Play pill keeps its own seat — top-right at phone
     * width, top-centre on the desktop stage, where the
     * chip's centre seat meets it; the chip yields to it
     * the same way. */
    const play = document.querySelector(".sphere-play-bar-toggle");
    if (play && meets(play.getBoundingClientRect())) line.classList.add("is-shifted");
  }
  window.setInterval(settleLine, 800);

  /* The app view's stand-down and re-stand, on the body
   * class the app shell itself sets (see the header note:
   * the shell's enter/exit work completes before this
   * observer's turn). */
  new MutationObserver(() => {
    const appStands = document.body.classList.contains("sphere-app");
    if (appStands && stood) {
      try { restore(); } catch (err) { /* the app view keeps its own frame regardless */ }
    } else if (!appStands && !stood) {
      const frame = frameReady();
      if (frame) { try { build(frame); } catch (err) { /* the standing layout keeps the page */ } }
    }
  }).observe(document.body, { attributes: true, attributeFilter: ["class"] });

  /* ── The settled mark (Sphere Visibility, Dec 4, 2026) ──
   * The boot settle block in the page (style#sphere-boot-
   * settle) holds the surface at the stage alone, in its
   * final seat, until this mark lands. The mark waits for
   * the whole frame: this pass stood (html.sphere-
   * fullscreen), the Moon line written, and the weather
   * legend seated. Three releases guard the wait so the
   * page can never stick: the deferred-tools event (the
   * page's own word that its late set has loaded) settles
   * after a short grace; a hard ceiling settles regardless;
   * and the keeper's first touch or key settles at once —
   * a keeper never waits on a held paint. The app view is
   * not this watch's business: the boot block's rules are
   * scoped off while body.sphere-app stands (that class
   * also stands transiently mid-boot, while the app shell
   * makes its entry before the rebuilt frame takes over —
   * an early settle on it would release the hold into the
   * middle of the boot), so the mark waits for the frame's
   * own conditions regardless of which view is standing. */
  (function settleWatch() {
    const rootEl = document.documentElement;
    if (rootEl.classList.contains("sphere-settled")) return;
    let done = false;
    const startedAt = Date.now();
    function settle() {
      if (done) return;
      done = true;
      window.clearInterval(timer);
      rootEl.classList.add("sphere-settled");
    }
    window.addEventListener("pointerdown", settle, { once: true, capture: true });
    window.addEventListener("keydown", settle, { once: true, capture: true });
    document.addEventListener("sof:sphere-deferred-tools-ready", () => {
      window.setTimeout(settle, 2000);
    }, { once: true });
    // Load-in fix (Dec 6, 2026): the mark also waits for the
    // temporal cursor. The cursor's boot publication is what
    // reconciles the Sphere's boot selection with the canonical
    // day; settling before it landed released the hold into the
    // middle of that reconciliation, so the keeper watched the
    // day flip and the header clear only after the page was
    // already standing (Aaron, Dec 5, 2026). The cursor publishes
    // synchronously when its controller executes (it now loads in
    // its own lane at DOMContentLoaded), so the controller's
    // global standing IS the publication; a cursor that never
    // arrives (failed load) leaves the global absent and the mark
    // settles without it — the page is never held hostage.
    let cursorHeard = false;
    window.addEventListener("sof:temporal-cursor-ready", () => { cursorHeard = true; }, { once: true });
    window.addEventListener("sof:temporal-cursor-change", () => { cursorHeard = true; }, { once: true });
    function probe() {
      if (done) return;
      const moon = document.querySelector(".sphere-sky-phase-line");
      const frameStood = rootEl.classList.contains("sphere-fullscreen");
      const moonWritten = Boolean(moon) && moon.textContent.trim().length > 0;
      const legendSeated = Boolean(document.querySelector(".sphere-weather-legend"));
      const cursorPublished = cursorHeard || typeof window.SOFTemporalCursor !== "undefined";
      if ((frameStood && moonWritten && legendSeated && cursorPublished) || Date.now() - startedAt > 30000) settle();
    }
    const timer = window.setInterval(probe, 250);
    probe();
  })();

  /* The frame stands in its own time (the rebuild, then the
   * armillary shell); this layer waits for the whole frame —
   * shell stood, dock composed, stage dock seated, Patterns
   * row homed — and builds once. If the frame never stands
   * (the app view among them), the standing layout keeps
   * the page. */
  let tries = 0;
  const wait = window.setInterval(() => {
    tries += 1;
    if (stood) { window.clearInterval(wait); return; }
    const frame = frameReady();
    if (frame) {
      window.clearInterval(wait);
      try { build(frame); settleLine(); } catch (err) { /* the standing layout keeps the page */ }
    } else if (tries > 120) {
      window.clearInterval(wait);
    }
  }, 150);
})();
