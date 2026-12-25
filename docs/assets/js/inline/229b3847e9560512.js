
window.MoonTZ = (function(){
  "use strict";
  const KEY = "sof_moons_tz";
  function getTZ(){
    return localStorage.getItem(KEY)
      || (new URLSearchParams(location.search).get("tz"))
      || Intl.DateTimeFormat().resolvedOptions().timeZone
      || "UTC";
  }
  function setTZ(z){ localStorage.setItem(KEY, z); }
  function wallParts(d, tz){
    try{
      const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: tz, hour12:false, year:"numeric", month:"2-digit", day:"2-digit",
        hour:"2-digit", minute:"2-digit", second:"2-digit"
      }).formatToParts(d).reduce((m,p)=> (m[p.type]=p.value, m), {});
      const Y=+parts.year, M=+parts.month, D=+parts.day, h=+parts.hour, m=+parts.minute, s=+parts.second;
      return new Date(Date.UTC(Y, M-1, D, h, m, s));
    }catch{ return new Date(d); }
  }
  function nowWall(){ return wallParts(new Date(), getTZ()); }
  function isoDateWall(d){
    const w = wallParts(d||new Date(), getTZ());
    const y=w.getUTCFullYear(), m=String(w.getUTCMonth()+1).padStart(2,"0"), da=String(w.getUTCDate()).padStart(2,"0");
    return `${y}-${m}-${da}`;
  }
  (function seed(){
    const z=new URLSearchParams(location.search).get("tz");
    if(z){
      try{ new Intl.DateTimeFormat("en-CA",{timeZone:z}).format(new Date()); setTZ(z); }catch{}
    }
  })();
  return { getTZ, setTZ, nowWall, isoDateWall };
})();
