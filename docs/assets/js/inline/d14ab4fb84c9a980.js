
(function(){
  "use strict";

  // Year
  const y=document.getElementById('yr'); if(y) y.textContent=String(new Date().getFullYear());

  // Helpers
  const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>Array.from(r.querySelectorAll(s));
  const raf=(fn)=>(window.requestAnimationFrame||setTimeout)(fn,16);

  // Ring + phases
  const fg=$("#fg"), phase=$("#phase"), count=$("#count"), roundTxt=$("#round");
  const btnStart=$("#start"), btnStop=$("#stop"), btnTick=$("#previewBeep");
  const nowCarrier=$("#nowCarrier"), seatInput=$("#seat");

  const PHASES=[{k:"Σ", s:10, label:"Intention"},{k:"ℛ", s:10, label:"Breath/Voice"},{k:"ΔΣ", s:10, label:"Witness"}];
  const ROUNDS=3;
  const TOTAL=PHASES.reduce((a,b)=>a+b.s,0)*ROUNDS;

  let timer=null, t=0, idx=0, rd=0, rem=PHASES[0].s;

  function resetRing(){
    t=0; idx=0; rd=0; rem=PHASES[0].s;
    fg.style.strokeDashoffset="100";
    phase.textContent="Ready"; count.textContent="—"; roundTxt.textContent="—";
  }

  function tick(){
    if(rem<=0){
      idx++;
      if(idx>=PHASES.length){
        rd++; idx=0;
        if(rd>=ROUNDS){ stop(); phase.textContent="Done"; count.textContent="—"; roundTxt.textContent="3/3"; return; }
      }
      rem=PHASES[idx].s;
      phase.textContent=PHASES[idx].k;
      count.textContent=rem+"s";
      roundTxt.textContent=(rd+1)+"/3";
    }
    rem--; t++;
    fg.style.strokeDashoffset=String(100-100*(t/TOTAL));
    if(rem>=0) count.textContent=(rem+1)+"s";
    if(rem%1===0) clickTick(0.005); // soft tick each second
  }

  function start(){
    if(timer) return;
    // optional stagger
    const seat = Math.max(0, parseInt(seatInput.value||"0",10)||0);
    btnStart.disabled=true; btnStop.disabled=false;
    setTimeout(()=>{
      // reset & go
      t=0; idx=0; rd=0; rem=PHASES[0].s;
      phase.textContent=PHASES[0].k; count.textContent=rem+"s"; roundTxt.textContent="1/3";
      timer=setInterval(tick,1000);
    }, seat*1000);
  }

  function stop(){
    clearInterval(timer); timer=null;
    btnStart.disabled=false; btnStop.disabled=true;
  }

  btnStart.addEventListener('click', start);
  btnStop.addEventListener('click', ()=>{ stop(); resetRing(); });

  // --- Audio: carrier preview + soft tick
  let audioCtx=null, gain=null, osc=null;
  function ensureAudio(){
    if(audioCtx) return;
    try{
      audioCtx = new (window.AudioContext||window.webkitAudioContext)();
      gain = audioCtx.createGain(); gain.gain.value = 0.0; gain.connect(audioCtx.destination);
    }catch(_){ audioCtx=null; }
  }
  function startTone(freq, vol=0.08, dur=0.35){
    if(!freq || !audioCtx) return;
    if(osc) stopTone();
    osc = audioCtx.createOscillator(); osc.type='sine'; osc.frequency.value=freq; osc.connect(gain); osc.start();
    const t = audioCtx.currentTime;
    gain.gain.cancelScheduledValues(t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.05);
    gain.gain.linearRampToValueAtTime(0.0001, t + Math.max(0.06, dur));
    try{ osc.stop(t + Math.max(0.07, dur+0.02)); }catch(_){}
    setTimeout(()=>{ try{osc.disconnect();}catch(_){ } osc=null; }, dur*1000+120);
  }
  function stopTone(){
    if(!audioCtx||!osc) return;
    const t=audioCtx.currentTime;
    gain.gain.cancelScheduledValues(t);
    gain.gain.linearRampToValueAtTime(0.0001, t+0.05);
    try{ osc.stop(t+0.06); }catch(_){}
    osc=null;
  }
  function clickTick(vol=0.01){
    if(!audioCtx) return;
    const o = audioCtx.createOscillator(); o.type='square'; o.frequency.value=880;
    const g = audioCtx.createGain(); g.gain.value=0.0001;
    o.connect(g); g.connect(audioCtx.destination);
    const t=audioCtx.currentTime;
    o.start(t); g.gain.linearRampToValueAtTime(vol, t+0.005); g.gain.linearRampToValueAtTime(0.0001, t+0.06);
    o.stop(t+0.08);
  }
  function warmAudio(){
    const resume=()=>{ try{ ensureAudio(); if(audioCtx.state==='suspended') audioCtx.resume(); }catch(_){ } window.removeEventListener('pointerdown',resume); window.removeEventListener('keydown',resume); };
    window.addEventListener('pointerdown', resume, {once:true, passive:true});
    window.addEventListener('keydown', resume, {once:true, passive:true});
  }
  warmAudio();

  btnTick.addEventListener('click', ()=>{ ensureAudio(); clickTick(0.02); });

  // Carrier selector (with preview + UI sync)
  let carrier='432';
  const carrierButtons=$$('.carrier-btn');
  const carrierSel=$('#carrierSel');
  carrierButtons.forEach(btn=>{
    btn.addEventListener('click', ()=>{
      carrierButtons.forEach(b=>{ b.setAttribute('aria-pressed','false'); b.setAttribute('aria-checked','false'); });
      btn.setAttribute('aria-pressed','true'); btn.setAttribute('aria-checked','true');
      carrier = btn.dataset.carrier || 'none';
      if (carrierSel) carrierSel.value = carrier;
      nowCarrier.textContent = 'Carrier: ' + carrier;
      ensureAudio(); if (carrier !== 'none') startTone(Number(carrier), 0.06, 0.30);
      // set body class for accent skin
      document.documentElement.classList.remove('carrier-432','carrier-528','carrier-369','carrier-144','carrier-963');
      if (carrier!=='none') document.documentElement.classList.add('carrier-'+carrier);
    }, {passive:true});
  });
  carrierSel.addEventListener('change', ()=>{
    const v = carrierSel.value; const btn = carrierButtons.find(b=>b.dataset.carrier===v);
    if (btn) btn.click(); // unify behavior
  });

  // === Seal to Ledger (same canonical + SHA-256 as ledger v2)
  const KEY='sof_ledger_entries_v2';
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY)||'[]'); } catch { return []; } };
  const write = arr => { try { localStorage.setItem(KEY, JSON.stringify(arr)); } catch(_){} };

  function canonicalize(obj){
    if (obj === null || typeof obj !== 'object') return JSON.stringify(obj);
    if (Array.isArray(obj)) return '[' + obj.map(canonicalize).join(',') + ']';
    const keys = Object.keys(obj).sort();
    return '{' + keys.map(k => JSON.stringify(k)+':'+canonicalize(obj[k])).join(',') + '}';
  }
  async function sha256Hex(str){
    const enc = new TextEncoder().encode(str);
    const buf = await crypto.subtle.digest('SHA-256', enc);
    return Array.from(new Uint8Array(buf)).map(b=>b.toString(16).padStart(2,'0')).join('');
  }

  // default session id
  const sessionInput = $('#session');
  function defaultSession(){
    const d = new Date();
    const pad = n => String(n).padStart(2,'0');
    return `circle-${d.getFullYear()}${pad(d.getMonth()+1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}`;
  }
  if (sessionInput && !sessionInput.value) sessionInput.value = defaultSession();

  const sealBtn = $('#sealToLedger'), status = $('#sealStatus');
  sealBtn.addEventListener('click', async ()=>{
    try{
      const xi = Math.max(0, Math.min(1, Number($('#xi').value||0)));
      const coherence = Math.round(xi*5*2)/2; // map 0–1 to 0–5 in 0.5 steps
      const phrase = ($('#line').value||'').trim() || 'Circle run';
      const carr = ($('#carrierSel').value||carrier||'none').trim();
      const sessionId = ($('#session').value||'').trim() || defaultSession();
      const tags = ($('#tags').value||'#circle').split(',').map(s=>s.trim()).filter(Boolean);
      const coWitnesses = ($('#cow').value||'').split(',').map(s=>s.trim()).filter(Boolean);
      const note = ($('#wit').value||'').trim();

      const payload = { when:new Date().toISOString(), carrier:carr, phrase, coherence, tags, note, sessionId, coWitnesses, links:[] };
      const canon = canonicalize(payload);
      const hash = await sha256Hex(canon);
      const entry = Object.assign({}, payload, { hash, seal:{stage:'I', algo:'SHA-256', canonLen:canon.length} });

      const L = read(); L.unshift(entry); write(L);
      status.textContent = 'Sealed and saved to Ledger. (hash ' + hash.slice(0,10) + '…)';
      try { if (navigator.vibrate) navigator.vibrate([24]); } catch(_){}
    }catch(err){
      status.textContent = 'Save failed: ' + (err.message||err);
    }
  });

  // Copy invite text (share session + carrier)
  $('#copyInvite').addEventListener('click', ()=>{
    const txt = `Scroll of Fire — Circle Sync
Session: ${($('#session').value||defaultSession())}
Carrier: ${($('#carrierSel').value||carrier)}
Cadence: 3 rounds × 10s (Σ → ℛ → ΔΣ)
Stagger: each seat +1s (optional)
Line: (bring one 8–12 words)
Ethics: consent, no coercion, stop rule (Eq.9)`;
    navigator.clipboard?.writeText(txt).then(()=>{ alert('Invite copied.'); }, ()=>{ alert('Copy failed.'); });
  });

  // Reveal-on-scroll polish
  function revealOnScroll(){
    const cards=$$(".card"); if(!cards.length) return;
    const hasIO="IntersectionObserver" in window, prefersReduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
    if(!prefersReduced && hasIO){
      const io=new IntersectionObserver((entries)=>{
        for(const e of entries){ if(e.isIntersecting){ e.target.classList.add("visible"); io.unobserve(e.target); } }
      },{rootMargin:"0px 0px -12%",threshold:0.08});
      cards.forEach(el=>io.observe(el)); return;
    }
    const tick=()=>cards.forEach(el=>{
      const r=el.getBoundingClientRect(), vh=innerHeight||document.documentElement.clientHeight;
      if(r.top<vh*0.92 && r.bottom>0) el.classList.add("visible");
    });
    addEventListener("scroll",()=>raf(tick),{passive:true}); addEventListener("load",tick); tick();
  }
  function tiltCards(){
    const prefersReduced=matchMedia("(prefers-reduced-motion: reduce)").matches; if(prefersReduced) return;
    $$(".card").forEach(card=>{
      const reset=()=>{ card.style.transform=""; };
      card.addEventListener("mousemove",(e)=>{
        const r=card.getBoundingClientRect();
        const x=(e.clientX-r.left)/r.width, y=(e.clientY-r.top)/r.height;
        raf(()=>{ card.style.transform=`perspective(900px) rotateX(${(0.5-y)*4}deg) rotateY(${(x-0.5)*6}deg)`; });
      });
      ["mouseleave","blur","touchstart"].forEach(ev=>card.addEventListener(ev, reset, {passive:true}));
    });
  }
  document.addEventListener("DOMContentLoaded", ()=>{ revealOnScroll(); tiltCards(); });

  // Housekeeping
  addEventListener('pagehide', ()=>{ if(audioCtx && audioCtx.state==='running') audioCtx.suspend().catch(()=>{}); }, {passive:true});
})();
