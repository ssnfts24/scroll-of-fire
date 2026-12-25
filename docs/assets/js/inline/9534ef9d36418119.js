
(function(){
  "use strict";
  const $ = (s, r=document)=>r.querySelector(s);

  // DOM
  const y=$("#yr")||$("#year"), tzLab=$("#tzLabel"), dateLab=$("#dateLabel");
  const go=$("#go"), pauseBtn=$("#pause"), resetBtn=$("#reset"), stopBtn=$("#stop");
  const fg=$("#fg"), phase=$("#phase"), count=$("#count");
  const car=$("#car"), line=$("#line"), wit=$("#wit");
  const toLedger=$("#toLedger"), btnCopy=$("#copy"), btnClear=$("#clear");

  // Year & labels (a page without a label span must never lose the tool over it)
  if (y) y.textContent = String(new Date().getFullYear());
  function paintLabels(){
    if (tzLab) tzLab.textContent = MoonTZ.getTZ();
    if (dateLab) dateLab.textContent = MoonTZ.isoDateWall();
  }
  paintLabels();

  // Autosave (local)
  const K = {
    car: "sof_micro_car",
    line: "sof_micro_line",
    wit: "sof_micro_wit"
  };
  function save(){ try{
    localStorage.setItem(K.car, car.value||"");
    localStorage.setItem(K.line, line.value||"");
    localStorage.setItem(K.wit, wit.value||"");
  }catch{}}
  function load(){ try{
    car.value = localStorage.getItem(K.car)||"";
    line.value = localStorage.getItem(K.line)||"";
    wit.value  = localStorage.getItem(K.wit)||"";
  }catch{}}
  load();
  ["input","change","keyup"].forEach(evt=>{
    car.addEventListener(evt, save, {passive:true});
    line.addEventListener(evt, save, {passive:true});
    wit.addEventListener(evt, save, {passive:true});
  });

  // Haptics helper
  const vibe = ms => { try{ navigator.vibrate && navigator.vibrate(ms); }catch{} };

  // Ring helpers
  function setStroke(pct){
    // pct is 0..100
    fg.style.strokeDasharray = "100";
    fg.style.strokeDashoffset = String(100-pct);
  }

  // Plan (90s total): 20 + 20 + 30 + 20
  function buildPlan(){
    return [
      { key:"𝓘 Intend",   sec:20, note:"Speak once on Πν" },
      { key:"𝓛 Look",     sec:20, note:"One undeniable detail" },
      { key:"𝓒 Coalesce", sec:30, note:"Exhale longer, soften jaw" },
      { key:"𝓢 Seal",     sec:20, note:"Whisper thanks; let settle" },
    ];
  }

  // State
  let plan=null, total=0, t=0, idx=0, elapsed=0, timer=null, running=false, paused=false;

  function enableRunUI(on){
    pauseBtn.disabled = !on;
    stopBtn.disabled  = !on;
    resetBtn.disabled = !on;
    toLedger.disabled = false;
  }
  function disableRunUI(){
    pauseBtn.disabled = true;
    stopBtn.disabled  = true;
    resetBtn.disabled = true;
  }

  function start(){
    if (running) return;
    plan = buildPlan();
    total = plan.reduce((a,b)=>a+b.sec,0);
    t=0; idx=0; elapsed=0; running=true; paused=false;
    go.textContent="Running…";
    enableRunUI(true);
    tick(); timer=setInterval(tick, 1000);
    vibe(20);
  }

  function tick(){
    if (!plan || paused) return;
    if (elapsed >= plan[idx].sec){
      idx++; elapsed=0;
      if (idx >= plan.length){ return stopRun(true); }
      vibe(15);
    }
    const ph = plan[idx];
    phase.textContent = ph.key;
    count.textContent = (ph.sec - elapsed) + "s";
    setStroke((t/total)*100);
    elapsed++; t++;
  }

  function pause(){
    if (!running) return;
    paused = !paused;
    pauseBtn.textContent = paused ? "Resume" : "Pause";
    vibe(10);
  }

  function reset(){
    clearInterval(timer); timer=null;
    running=false; paused=false; plan=null; total=0; t=0; idx=0; elapsed=0;
    phase.textContent="Ready"; count.textContent="—"; setStroke(0);
    go.textContent="Start"; disableRunUI();
  }

  function stopRun(done){
    clearInterval(timer); timer=null; running=false; paused=false;
    phase.textContent = done ? "Done" : "Stopped";
    count.textContent = "—";
    setStroke(100);
    go.textContent="Start";
    disableRunUI();
    vibe(30);
  }

  // Buttons
  go.addEventListener('click', start);
  pauseBtn.addEventListener('click', pause);
  resetBtn.addEventListener('click', reset);
  stopBtn.addEventListener('click', ()=>stopRun(false));

  // Keyboard shortcuts
  addEventListener('keydown', (e)=>{
    if (e.key === "Enter" || e.key === " "){ e.preventDefault(); if(!running) start(); else if(!paused) pause(); return; }
    if (e.key.toLowerCase() === "p"){ e.preventDefault(); pause(); return; }
    if (e.key === "Escape"){ e.preventDefault(); stopRun(false); return; }
  });

  // Ledger / copy / clear
  toLedger.addEventListener('click', ()=>{
    try{
      const payload = {
        intent:  (line.value||"Micro-run").trim(),
        carrier: (car.value||"").trim(),
        witness: (wit.value||"").trim(),
        tags: "#micro",
        quality: "",
        xi: null,
        tz: MoonTZ.getTZ(),
        date: MoonTZ.isoDateWall(),
        t_wall_utc: MoonTZ.nowWall().toISOString(),
        t: Date.now()
      };
      localStorage.setItem("codex_ledger_inbox", JSON.stringify(payload));
      alert("Sent to Ledger. Open the Witness Ledger tab to add.");
    }catch(_){ alert("Could not save locally—copy your note."); }
  });

  btnCopy.addEventListener('click', async ()=>{
    try{
      const txt = [line.value, wit.value].filter(Boolean).join(" — ");
      await navigator.clipboard.writeText(txt || "");
      btnCopy.textContent = "Copied"; setTimeout(()=>btnCopy.textContent="Copy", 900);
    }catch{}
  });

  btnClear.addEventListener('click', ()=>{
    if (!confirm("Clear carrier, line, and witness?")) return;
    car.value = ""; line.value=""; wit.value="";
    save();
  });

  // Validate carrier (optional—keeps your field clean)
  car.addEventListener('blur', ()=>{
    const v = car.value.trim();
    if (!v) return;
    if (!/^\d{3}$/.test(v)) { car.value=""; return; }
    if (!["432","528","369","144","963","137"].includes(v)){ /* allow custom, but keep it numeric */ }
  });

  // Keep labels fresh if tab regains focus (TZ could change from index)
  addEventListener('visibilitychange', ()=>{ if(!document.hidden) paintLabels(); });
  addEventListener('focus', paintLabels, {passive:true});

  // Initial ring state
  setStroke(0);
})();
