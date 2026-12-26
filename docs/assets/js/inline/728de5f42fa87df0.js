
    (function(){
      const btn = document.getElementById('dismissNotice');
      const key = 'sof_hub_notice_dismissed';
      const notice = document.getElementById('hubNotice');
      if (sessionStorage.getItem(key)) notice?.remove();
      btn?.addEventListener('click', ()=>{ sessionStorage.setItem(key,'1'); notice?.remove(); });
    })();
  