/**
 * The Window onto the Hearth — Companions page (Nov 29, 2026).
 *
 * Aaron's shape: "From the companion page you should view this
 * same hearth but just a outer window like view as it is. And
 * you just move it around but there should be a clear enter
 * hearth button."
 *
 * The Hearth room on Companions is a WINDOW onto the same
 * Hearth that stands at the centre of the Sphere — not a
 * separate diorama with its own facts. Everything seen through
 * the glass is read from the same records the Sphere's centre
 * reads, through the same doors (the companion core, the Whole
 * Record): the fire banked with the keeper's witnessed days as
 * embers (gilded where the record marks them strongly), the
 * room's stations standing around the floor (the lectern, the
 * log desk, the shelves, the planters, the practice stone, the
 * porthole, the day desk, the years' line, the Exit door), the
 * keeper's own Spark at its round of the stations, and the
 * crew the record carries at their work — named only where
 * the record's own module aboard this page can re-grow them,
 * counted honestly until then. A visitor with no record sees
 * the hearth lit and untended — no stand-in Spark, ever.
 *
 * The view moves: drag to look around through the window.
 * Moving the view NEVER enters — entry is the one clear
 * button, "Enter the Hearth", which leads to the Hearth at
 * the centre of the Sphere. This module writes nothing.
 */
(function (root) {
  "use strict";

  const mount = () => {
    const wrap = root.document.getElementById("hearth-window");
    const canvas = root.document.getElementById("hearth-window-canvas");
    if (!wrap || !canvas || !root.SparkCompanion) return;
    if (!root.document.querySelector('link[data-hearth-window="css"]')) {
      const css = root.document.createElement("link");
      css.rel = "stylesheet";
      css.href = "assets/css/hearth-window.css?v=20261129-1";
      css.setAttribute("data-hearth-window", "css");
      root.document.head.appendChild(css);
    }
    const Core = root.SparkCompanion;
    let record = null;
    try {
      const raw = root.localStorage.getItem(Core.STORAGE_KEY || "sof.spark.v1");
      const parsed = raw ? JSON.parse(raw) : null;
      if (parsed && Core.parseSeed(parsed.seed)) {
        record = typeof Core.normalizeRecord === "function" ? Core.normalizeRecord(parsed) : parsed;
      }
    } catch { record = null; }
    const companion = record ? Core.generate(record.seed) : null;
    let stage = companion ? (Core.stageOf(record, companion)?.index || 0) : 0;

    let whole = null;
    let wholeText = null;
    try {
      if (root.SparkWholeRecord) {
        wholeText = root.SparkWholeRecord.readStored(root.localStorage);
        if (wholeText) whole = root.SparkWholeRecord.parse(wholeText, Core);
      }
    } catch { whole = null; wholeText = null; }
    /* The figure's stage is its Whole Record's growth stage —
     * the same stage it stands at everywhere (Spark Visual
     * Standard §5, the site sweep): the record's stage where
     * a record stands, the born stage where none does — the
     * one law every surface now reads. The window already
     * holds the parsed record. */
    if (companion && typeof Core.visualGrowthFor === "function") {
      try {
        let pdNow = null;
        try {
          const pos = root.SOFTemporalCursor && typeof root.SOFTemporalCursor.resolvePosition === "function"
            ? root.SOFTemporalCursor.resolvePosition(new Date()) : null;
          pdNow = pos ? pos.dayOfPatternYear : null;
        } catch { pdNow = null; }
        stage = Core.visualGrowthFor({ whole, seed: record.seed, patternDayNow: pdNow }).stage;
      } catch { /* the ladder's stage stands */ }
    }
    const cardCount = whole && whole.cards ? Object.keys(whole.cards).length : 0;
    const goodsCount = whole && whole.goods ? Object.keys(whole.goods).length : 0;

    // The crew aboard, from the record's roster (#T:). Names
    // are spoken only where the record module aboard this
    // page can re-grow a friend from the seed (its deriveMate);
    // until then the window counts friends and invents none.
    const crew = [];
    try {
      if (whole && wholeText) {
        const at = wholeText.indexOf("#T:");
        if (at >= 0) {
          const rest = wholeText.slice(at + 3);
          const next = rest.search(/#[A-Z]:/);
          const section = next < 0 ? rest : rest.slice(0, next);
          const seenRoles = new Set();
          for (const part of section.split(",")) {
            const atSign = part.indexOf("@");
            if (atSign <= 0) continue;
            const role = part.slice(0, atSign).trim();
            const world = Number(part.slice(atSign + 1).trim());
            if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(role)) continue;
            if (!Number.isInteger(world) || world < 1 || world > 9999) continue;
            if (seenRoles.has(role)) continue;
            seenRoles.add(role);
            let mate = null;
            if (typeof root.SparkWholeRecord.deriveMate === "function" && whole.seed) {
              try { mate = root.SparkWholeRecord.deriveMate(whole.seed, { role, world }); } catch { mate = null; }
            }
            crew.push({ role, world, mate });
          }
        }
      }
    } catch { crew.length = 0; }
    const crewNames = crew.filter((c) => c.mate).map((c) => c.mate.name);
    const crewPhrase = crew.length === 0 ? ""
      : crewNames.length === crew.length
        ? `, with ${crewNames.join(" and ")} at their work inside`
        : `, with ${crew.length} friend${crew.length === 1 ? "" : "s"} at their work inside`;

    const days = Array.isArray(record?.daysSeen)
      ? [...new Set(record.daysSeen.filter((d) => Number.isInteger(d) && d >= 1 && d <= 364))].sort((a, b) => a - b)
      : [];
    const strong = new Set(Array.isArray(record?.practiceDays) ? record.practiceDays : []);
    if (record?.bornCivil && root.SOFTemporalCursor?.resolvePosition) {
      try {
        const pd = Number(root.SOFTemporalCursor.resolvePosition(new Date(record.bornCivil))?.dayOfPatternYear || 0);
        if (pd >= 1 && pd <= 364) strong.add(pd);
      } catch { /* the gold subset stands without it */ }
    }

    const caption = root.document.getElementById("hearth-window-caption");
    if (caption) {
      caption.textContent = record
        ? `Through the window: the Hearth room at the centre of the Sphere — ${days.length} ember${days.length === 1 ? "" : "s"} banked from your witnessed days, ${Core.displayName(record, companion)} at its round of the stations inside${cardCount ? `, ${cardCount} card${cardCount === 1 ? "" : "s"} on the lectern` : ""}${crewPhrase}. Drag to look around; the button below takes you in.`
        : "Through the window: the Hearth room at the centre of the Sphere — lit, and untended. No Spark stands there until one is yours. The button below takes you in to see it.";
    }

    // Today's practice standing, for the practice stone's
    // light — read from the same record and the same cursor.
    let practiceToday = false;
    try {
      if (record && root.SOFTemporalCursor?.resolvePosition) {
        const todayPd = Number(root.SOFTemporalCursor.resolvePosition(new Date())?.dayOfPatternYear || 0);
        practiceToday = todayPd >= 1 && Array.isArray(record.practiceDays) && record.practiceDays.includes(todayPd);
      }
    } catch { practiceToday = false; }

    // The Spark's figure, from the core's own drawing —
    // with the same truth its seat wears (the massive
    // update, Stage 5): its growth stage, the detail its
    // record has revealed, and its flame wrap. The keeper's
    // Spark stands in this room visibly itself, not plainer
    // here than anywhere else.
    let sparkImg = null;
    if (companion) {
      try {
        /* And what its record says it wears (the
         * attachment law, Dec 21, 2026), read through the
         * whole record module's own road — not plainer
         * here than anywhere else. */
        let dress = null;
        try {
          const W = root.SparkWholeRecord;
          if (W && typeof W.readStored === "function" && typeof W.parse === "function"
              && typeof Core.dressFor === "function") {
            const text = W.readStored(root.localStorage);
            const whole = text ? W.parse(text, Core) : null;
            dress = Core.dressFor({ whole, seed: record ? record.seed : null });
          }
        } catch { dress = null; }
        const svg = Core.renderSVG(companion, {
          stage,
          revealed: Core.revealsFor({ record, companion }).revealed,
          wrap: Core.wrapFor(record),
          dress
        });
        const img = new root.Image();
        img.onload = () => { sparkImg = img; };
        img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
      } catch { sparkImg = null; }
    }

    const reduced = root.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    const ctx = canvas.getContext("2d");
    let W = 0, H = 0, dpr = 1;
    const size = () => {
      // Size from the frame (the wrap), never from the canvas
      // itself: the module's own stylesheet lands a beat after
      // the script, and a canvas measured before it would size
      // its buffer to the wrong width.
      const w = wrap.clientWidth || canvas.getBoundingClientRect().width;
      dpr = Math.min(2, root.devicePixelRatio || 1);
      W = Math.max(280, w); H = W * 0.625;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      canvas.style.height = `${Math.round(H)}px`;
    };
    size();
    root.addEventListener("resize", size);
    root.addEventListener("load", size);
    root.setTimeout(size, 700);

    // The window's own look-around: a clamped pan. It is a
    // view, never a door — entry is the button alone.
    const pan = { x: 0, y: 0 };
    let drag = null;
    canvas.addEventListener("pointerdown", (e) => {
      drag = { x: e.clientX, y: e.clientY, px: pan.x, py: pan.y };
      canvas.setPointerCapture?.(e.pointerId);
    });
    canvas.addEventListener("pointermove", (e) => {
      if (!drag) return;
      pan.x = Math.max(-42, Math.min(42, drag.px + (e.clientX - drag.x)));
      pan.y = Math.max(-20, Math.min(20, drag.py + (e.clientY - drag.y)));
    });
    const endDrag = () => { drag = null; };
    canvas.addEventListener("pointerup", endDrag);
    canvas.addEventListener("pointercancel", endDrag);

    // The Spark's round of the room's stations, in the room's
    // own angle convention — the same stations the room holds.
    const POSTS = [
      { a: -0.7, f: 0.30 },   // the fire
      { a: 2.25, f: 0.80 },   // the lectern
      { a: 1.55, f: 0.80 },   // the shelves
      { a: 3.55, f: 0.88 },   // the years' line, witnessing outward
    ];
    let visible = true;
    const io = root.IntersectionObserver
      ? new root.IntersectionObserver((es) => { visible = es[0]?.isIntersecting !== false; }, { threshold: 0.05 })
      : null;
    io?.observe(wrap);

    const draw = (now) => {
      if (visible && !root.document.hidden) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, W, H);
        // The room beyond the glass.
        const bg = ctx.createRadialGradient(W / 2, H * 0.42, 10, W / 2, H * 0.5, W * 0.62);
        bg.addColorStop(0, "#2a1e10");
        bg.addColorStop(0.55, "#171208");
        bg.addColorStop(1, "#0a0806");
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);
        ctx.save();
        ctx.translate(pan.x, pan.y);
        const cx = W / 2, cy = H * 0.60, rx = W * 0.42, ry = H * 0.26;
        // The room's floor, with the fire's dais at its centre.
        ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
        ctx.fillStyle = "#2e2a33"; ctx.fill();
        ctx.lineWidth = 3; ctx.strokeStyle = "#c9973f"; ctx.stroke();
        ctx.beginPath(); ctx.ellipse(cx, cy, rx * 0.33, ry * 0.33, 0, 0, Math.PI * 2);
        ctx.fillStyle = "#3d2c17"; ctx.fill();
        ctx.lineWidth = 1; ctx.strokeStyle = "rgba(255,202,122,.4)"; ctx.stroke();
        // A point on the floor from the room's angle convention.
        const at = (a, f) => [cx + Math.sin(a) * rx * f, cy - Math.cos(a) * ry * f];
        // The planters: thirteen small pots around the rim.
        for (let i = 0; i < 13; i++) {
          const [px, py] = at((i / 13) * Math.PI * 2, 0.97);
          ctx.beginPath(); ctx.arc(px, py, 2.2, 0, Math.PI * 2);
          ctx.fillStyle = "#7fae5a"; ctx.fill();
        }
        // The stations, standing around the floor.
        const glyph = (a, drawGlyph) => { const [gx, gy] = at(a, 0.88); ctx.save(); ctx.translate(gx, gy); drawGlyph(); ctx.restore(); };
        // The shelves, with the carried goods as points of light.
        glyph(1.55, () => {
          ctx.strokeStyle = "#8a6428"; ctx.lineWidth = 1.6;
          ctx.strokeRect(-9, -11, 18, 22);
          ctx.beginPath(); ctx.moveTo(-9, 0); ctx.lineTo(9, 0); ctx.stroke();
          ctx.fillStyle = "#ffd98f";
          const n = Math.min(goodsCount, 6);
          for (let i = 0; i < n; i++) { ctx.beginPath(); ctx.arc(-6 + i * 2.6, -5, 1.1, 0, Math.PI * 2); ctx.fill(); }
        });
        // The log desk: an open book.
        glyph(2.95, () => {
          ctx.fillStyle = "#d8c9a3";
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-8, -3); ctx.lineTo(-8, 4); ctx.lineTo(0, 6); ctx.closePath(); ctx.fill();
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(8, -3); ctx.lineTo(8, 4); ctx.lineTo(0, 6); ctx.closePath(); ctx.fill();
        });
        // The practice stone: lit when today's practice stands.
        glyph(0.55, () => {
          ctx.beginPath(); ctx.ellipse(0, 2, 8, 3.4, 0, 0, Math.PI * 2);
          ctx.fillStyle = "#4a4438"; ctx.fill();
          ctx.beginPath(); ctx.ellipse(0, 2, 5.4, 2.1, 0, 0, Math.PI * 2);
          ctx.strokeStyle = practiceToday ? "#ffd700" : "rgba(255,202,122,.35)"; ctx.lineWidth = 1.4; ctx.stroke();
        });
        // The porthole: a brass ring onto the road.
        glyph(-0.35, () => {
          ctx.beginPath(); ctx.arc(0, -2, 6.5, 0, Math.PI * 2);
          ctx.strokeStyle = "#c9973f"; ctx.lineWidth = 2; ctx.stroke();
          ctx.beginPath(); ctx.arc(0, -2, 4.4, 0, Math.PI * 2);
          ctx.fillStyle = "#0d1420"; ctx.fill();
        });
        // The day desk: a parchment sheet.
        glyph(-1.15, () => {
          ctx.fillStyle = "#d9c9a3";
          ctx.fillRect(-7, -5, 14, 10);
        });
        // The years' line: a post with its golden knob.
        glyph(3.55, () => {
          ctx.strokeStyle = "#8a6428"; ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.moveTo(0, 7); ctx.lineTo(0, -7); ctx.stroke();
          ctx.beginPath(); ctx.arc(0, -8, 2.2, 0, Math.PI * 2);
          ctx.fillStyle = "#ffd700"; ctx.fill();
        });
        // The Exit door, at the room's near edge.
        glyph(0, () => {
          ctx.strokeStyle = "#8a6428"; ctx.lineWidth = 1.8;
          ctx.beginPath(); ctx.moveTo(-6, 8); ctx.lineTo(-6, -8); ctx.lineTo(6, -8); ctx.lineTo(6, 8); ctx.stroke();
        });
        // The crew at their posts — small lights in their
        // cradle colours where the record's module could
        // re-grow them; unnamed lights are never drawn,
        // because a drawn figure would be invented.
        for (const c of crew) {
          if (!c.mate) continue;
          const spot = c.role === "ember" ? at(-0.55, 0.38)
            : c.role === "keeper" ? at(1.9, 0.84)
            : at(3.55, 0.93);
          const [mx, my] = spot;
          const hsl = c.mate.bodyHsl || [42, 80, 56];
          ctx.beginPath(); ctx.arc(mx, my, 5, 0, Math.PI * 2);
          ctx.fillStyle = `hsl(${hsl[0]}, ${hsl[1]}%, ${hsl[2]}%)`;
          ctx.fill();
          ctx.beginPath(); ctx.arc(mx, my, 9, 0, Math.PI * 2);
          ctx.fillStyle = `hsla(${hsl[0]}, ${hsl[1]}%, ${hsl[2]}%, 0.25)`;
          ctx.fill();
        }
        // The embers of the witnessed days, banked at the edge.
        for (const d of days) {
          const a = (d / 364) * Math.PI * 2;
          const ex = cx + Math.sin(a) * rx * 0.9;
          const ey = cy - Math.cos(a) * ry * 0.9;
          ctx.beginPath(); ctx.arc(ex, ey, strong.has(d) ? 2.4 : 1.7, 0, Math.PI * 2);
          ctx.fillStyle = strong.has(d) ? "#ffd700" : "#ff8a4a";
          ctx.fill();
        }
        // The lectern, with its cards as backs and the First
        // Card's face turned to the room.
        const [lx, ly] = at(2.25, 0.88);
        ctx.fillStyle = "#54340f";
        ctx.fillRect(lx - 2, ly + 8, 4, 16);
        ctx.save();
        ctx.translate(lx, ly); ctx.rotate(-0.18);
        if (cardCount > 1) {
          ctx.fillStyle = "#d9b77c";
          ctx.fillRect(-13, -17, 22, 30);
        }
        ctx.fillStyle = "#e8cf9a";
        ctx.fillRect(-11, -19, 22, 30);
        ctx.strokeStyle = "#8a6428"; ctx.lineWidth = 1.5;
        ctx.strokeRect(-11, -19, 22, 30);
        ctx.restore();
        // The ring-fire at the pin's base, breathing.
        const breath = reduced ? 0.5 : 0.5 + 0.5 * Math.sin(now / 1600);
        const fx = cx, fy = cy - 2;
        const glow = ctx.createRadialGradient(fx, fy, 2, fx, fy, 34 + breath * 10);
        glow.addColorStop(0, "rgba(255,224,160,.85)");
        glow.addColorStop(1, "rgba(255,138,74,0)");
        ctx.fillStyle = glow;
        ctx.beginPath(); ctx.arc(fx, fy, 44 + breath * 10, 0, Math.PI * 2); ctx.fill();
        for (let i = 0; i < 7; i++) {
          const a = (i / 7) * Math.PI * 2;
          const fl = reduced ? 9 : 8 + 5 * Math.sin(now / 300 + i * 1.7) * (0.4 + breath * 0.6);
          ctx.beginPath();
          ctx.ellipse(fx + Math.sin(a) * 9, fy - fl * 0.5, 3.2, fl, 0, 0, Math.PI * 2);
          ctx.fillStyle = i % 2 ? "#ffb35c" : "#ffe0a0";
          ctx.fill();
        }
        // The Spark at its round of the stations.
        if (sparkImg) {
          const legMs = 4600;
          const leg = reduced ? 0 : Math.floor(now / legMs) % POSTS.length;
          const post = POSTS[leg];
          const [sx, sy0] = at(post.a, post.f);
          const sy = sy0 - 14 + (reduced ? 0 : Math.sin(now / 700) * 2);
          const s = 54;
          ctx.drawImage(sparkImg, sx - s / 2, sy - s / 2, s, s);
        }
        ctx.restore();
        // The window's round frame.
        ctx.beginPath();
        ctx.ellipse(W / 2, H / 2, W * 0.485, H * 0.485, 0, 0, Math.PI * 2);
        ctx.lineWidth = 10; ctx.strokeStyle = "#8a6428"; ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(W / 2, H / 2, W * 0.485, H * 0.485, 0, 0, Math.PI * 2);
        ctx.lineWidth = 2; ctx.strokeStyle = "#ffca7a"; ctx.stroke();
      }
      root.requestAnimationFrame(draw);
    };
    root.requestAnimationFrame(draw);
  };

  if (root.document.readyState === "loading") {
    root.document.addEventListener("DOMContentLoaded", mount, { once: true });
  } else {
    mount();
  }
})(typeof globalThis !== "undefined" ? globalThis : this);
