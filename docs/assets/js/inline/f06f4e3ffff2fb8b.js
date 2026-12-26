
(function(){
  const $ = (s, r=document)=>r.querySelector(s);
  const $$ = (s, r=document)=>Array.from(r.querySelectorAll(s));

  // Year
  const y = $('#yr'); if (y) y.textContent = String(new Date().getFullYear());

  // Accent by carrier
  let accent = {stroke:"var(--gold)", fill:"var(--gold-fill)", glow:"rgba(122,243,255,.55)"};
  function setCarrier(c){
    const map = {
      "none": {stroke:"var(--gold)", fill:"var(--gold-fill)", glow:"rgba(122,243,255,.55)"},
      "432":  {stroke:"rgba(243,201,122,.95)", fill:"rgba(243,201,122,.18)", glow:"rgba(180,140,80,.55)"},
      "528":  {stroke:"rgba(140,255,190,.95)", fill:"rgba(140,255,190,.18)", glow:"rgba(110,220,170,.55)"},
      "369":  {stroke:"rgba(180,180,255,.95)", fill:"rgba(180,180,255,.18)", glow:"rgba(140,140,255,.55)"}
    };
    accent = map[c] || map.none;
  }

  // Token ranking heuristic
  function rank(token){
    const t = token.toLowerCase();
    if (/(not|never|no|can't|won't|don't)/.test(t)) return 0.1;
    if (/(choose|deliver|build|learn|restore|reveal|listen|act|serve|offer|care|guide)/.test(t)) return 1.0;
    if (/(love|truth|light|calm|gentleness|power|timing|thanks|clarity)/.test(t)) return 0.85;
    if (/(and|the|a|to|of|for|with|that|this|is|as|in|on|at)/.test(t)) return 0.2;
    return 0.6;
  }

  function weights(text){
    const toks = text.trim().split(/\s+/).filter(Boolean).slice(0,32);
    if (!toks.length) return [{t:"(empty)", w:1}];
    const raw = toks.map(rank);
    const s   = raw.reduce((a,b)=>a+b,0)||1;
    return toks.map((t,i)=>({t, w: raw[i]/s}));
  }

  // UI: show weights list
  function showWeights(list){
    const box = $('#weightBox');
    if (!box) return;
    box.style.display = 'grid';
    box.innerHTML = list.map(o => `
      <div class="meta">${o.t}</div>
      <div class="bar" aria-hidden="true"><span style="inset:0 ${Math.max(0,100 - Math.round(o.w*100))}% 0 0"></span></div>
    `).join('');
  }

  // Drawing
  function drawGlyph(list, opts){
    const c = $('#cv'), ctx = c.getContext('2d');
    const W = c.width, H = c.height, cx=W/2, cy=H/2;
    const R = Math.min(cx,cy)*0.84;

    // Clear
    ctx.clearRect(0,0,W,H);

    // Grid rings
    const rings = opts.rings;
    ctx.lineWidth = 1;
    for (let i=1;i<=rings;i++){
      ctx.beginPath();
      ctx.strokeStyle = "var(--ring)";
      ctx.arc(cx,cy,R*(i/rings),0,Math.PI*2); ctx.stroke();
    }

    // Spokes (fixed 12 for readability)
    for (let i=0;i<12;i++){
      const a = (i/12)*Math.PI*2 + opts.rot;
      ctx.beginPath();
      ctx.moveTo(cx,cy);
      ctx.lineTo(cx+R*Math.cos(a), cy+R*Math.sin(a));
      ctx.strokeStyle="var(--grid)"; ctx.stroke();
    }

    // Polygon path from weights
    const n   = list.length;
    const step= (Math.PI*2)/n;
    ctx.beginPath();
    for (let i=0;i<n;i++){
      const r = 0.35*R + list[i].w*R*0.55;
      const a = i*step + opts.rot;
      const x = cx + r*Math.cos(a);
      const y = cy + r*Math.sin(a);
      i?ctx.lineTo(x,y):ctx.moveTo(x,y);
    }
    ctx.closePath();

    // Fill + stroke with accent
    ctx.fillStyle = accent.fill; ctx.fill();
    ctx.strokeStyle = accent.stroke; ctx.lineWidth = 2; ctx.stroke();

    // Optional rose overlay
    if (opts.style==='rose' && n>3){
      const k = Math.max(2, Math.min(9, Math.round((n%7)+2))); // petals 2..9 from token count
      const A = 0.55*R;
      ctx.beginPath();
      for (let t=0;t<=Math.PI*2+0.0001;t+=0.006){
        const r = A*Math.cos(k*t);
        const x = cx + r*Math.cos(t+opts.rot);
        const y = cy + r*Math.sin(t+opts.rot);
        t===0 ? ctx.moveTo(x,y) : ctx.lineTo(x,y);
      }
      ctx.strokeStyle = "rgba(122,243,255,.55)";
      ctx.lineWidth   = 1.25;
      ctx.stroke();
    }

    // Center seal
    ctx.beginPath();
    ctx.arc(cx,cy,7,0,Math.PI*2);
    ctx.fillStyle="var(--aqua)";
    ctx.shadowBlur=16; ctx.shadowColor=accent.glow; ctx.fill(); ctx.shadowBlur=0;
  }

  // Controls
  let currentCarrier = 'none';
  $$('.chip[data-carrier]').forEach(btn=>{
    btn.addEventListener('click', ()=>{
      $$('.chip[data-carrier]').forEach(b=>b.setAttribute('aria-pressed','false'));
      btn.setAttribute('aria-pressed','true');
      currentCarrier = btn.dataset.carrier;
      setCarrier(currentCarrier);
      if ($('#phrase').value.trim()) renderNow();
    });
  });

  const styleSel = $('#style');
  const dens = $('#density');
  const rot  = $('#rotation');
  const renderBtn = $('#render');
  const saveBtn   = $('#save');

  function opts(){
    return {
      style: styleSel.value,
      rings: parseInt(dens.value,10),
      rot:   (parseInt(rot.value,10) * Math.PI)/180
    };
  }

  // Debounced auto-render on typing
  let t=0;
  $('#phrase').addEventListener('input', e=>{
    const has = e.target.value.trim().length>0;
    renderBtn.disabled = !has;
    if (!has) { saveBtn.disabled=true; return; }
    clearTimeout(t); t=setTimeout(renderNow, 180);
  });

  [styleSel,dens,rot].forEach(el=>el.addEventListener('input', ()=>{ if ($('#phrase').value.trim()) renderNow(); }));

  function renderNow(){
    const list = weights($('#phrase').value);
    showWeights(list);
    drawGlyph(list, opts());
    saveBtn.disabled=false;
  }

  renderBtn.addEventListener('click', renderNow);

  saveBtn.addEventListener('click', ()=>{
    const url=$('#cv').toDataURL("image/png");
    const a=document.createElement('a');
    a.href=url; a.download="voice-glyph.png";
    document.body.appendChild(a); a.click(); a.remove();
  });
})();
