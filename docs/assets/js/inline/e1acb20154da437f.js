
    window.__homeSphereBoot = {
      mode: "IntersectionObserver",
      mount: "LivingTimeSphere.mount"
    };
    document.addEventListener("DOMContentLoaded", function () {
      window.HomeObservatoryInstrument?.bootstrap?.();
      window.HomeLivingInterface?.bootstrap?.();
    });
  