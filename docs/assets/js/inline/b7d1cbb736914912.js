
    (function(){
      var p = location.pathname;
      var base = "/scroll-of-fire";
      if (new RegExp("^" + base.replace(/\//g,"\\/") + "\\/systems\\/t7(?:\\.html)?$", "i").test(p)) {
        location.replace(base + "/systems/t-7.html");
      }
      if (new RegExp("^" + base.replace(/\//g,"\\/") + "\\/systems\\/t-7$", "i").test(p)) {
        location.replace(base + "/systems/t-7.html");
      }
    })();
  