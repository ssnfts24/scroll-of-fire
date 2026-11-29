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
 * keeper's own Spark at its round inside (fire, lectern, rim),
 * the lectern with its cards. A visitor with no record sees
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
    const stage = companion ? (Core.stageOf(record, companion)?.index || 0) : 0;

    let whole = null;
    try {
      if (root.SparkWholeRecord) {
        const text = root.SparkWholeRecord.readStored(root.localStorage);
        if (text) whole = root.SparkWholeRecord.parse(text, Core);
      }
    } catch { whole = null; }
    const cardCount = whole && whole.cards ? Object.keys(whole.cards).length : 0;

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
        ? `Through the window: the Hearth at the centre of the Sphere — ${days.length} ember${days.length === 1 ? "" : "s"} banked from your witnessed days, ${Core.displayName(record, companion)} at its round inside${cardCount ? `, ${cardCount} card${cardCount === 1 ? "" : "s"} on the lectern` : ""}. Drag to look around; the button below takes you in.`
        : "Through the window: the Hearth at the centre of the Sphere — lit, and untended. No Spark stands there until one is yours. The button below takes you in to see it.";
    }

    // The Spark's figure, from the core's own drawing.
    let sparkImg = null;
    if (companion) {
      try {
        const svg = Core.renderSVG(companion, { stage });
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

    const POSTS = [
      { x: -0.18, y: 0.10 },  // the fire
      { x: 0.30, y: 0.16 },   // the lectern
      { x: 0.05, y: -0.20 },  // the rim, witnessing outward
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
        const cx = W / 2, cy = H * 0.58, rx = W * 0.36, ry = H * 0.21;
        // The hub plate.
        ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
        ctx.fillStyle = "#3d2c17"; ctx.fill();
        ctx.lineWidth = 3; ctx.strokeStyle = "#c9973f"; ctx.stroke();
        ctx.beginPath(); ctx.ellipse(cx, cy, rx * 0.86, ry * 0.86, 0, 0, Math.PI * 2);
        ctx.lineWidth = 1; ctx.strokeStyle = "rgba(255,202,122,.4)"; ctx.stroke();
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
        const lx = cx + rx * 0.52, ly = cy - ry * 0.5;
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
        // The Spark at its round.
        if (sparkImg) {
          const legMs = 4600;
          const leg = reduced ? 0 : Math.floor(now / legMs) % POSTS.length;
          const post = POSTS[leg];
          const sx = cx + post.x * rx * 2 * 0.5 + post.x * 40;
          const sy = cy + post.y * H - 26 + (reduced ? 0 : Math.sin(now / 700) * 2);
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
