
    /* THE PAYPAL SEAT. Each good carries its own PayPal payment
       link in its seat (data-paypal-url), made in Aaron's business
       PayPal and verified live on Dec 6, 2026: the printed
       calendar at $25, the game deck at $24.99, the tarot deck at
       $39.99. The script sets each button from its seat's link,
       shows the button and the QR code beside it, and hides the
       plain fallback line. The QR images are named beside the
       goods they serve: assets/img/pay/paypal-qr-calendar-25.png,
       assets/img/pay/paypal-qr-deck-2499.png,
       assets/img/pay/paypal-qr-tarot-3999.png, and each code
       opens the same payment link as its button. */
    (function () {
      document.querySelectorAll("[data-paypal-seat]").forEach((seat) => {
        const url = (seat.getAttribute("data-paypal-url") || "").trim();
        if (!url) return;
        const link = seat.querySelector("[data-paypal-link]");
        const qr = seat.querySelector("[data-paypal-qr]");
        const fallback = seat.querySelector("[data-paypal-fallback]");
        if (link) {
          link.href = url;
          link.hidden = false;
        }
        if (qr) {
          const img = qr.querySelector("[data-paypal-qr-img]");
          if (img && img.getAttribute("data-paypal-qr-src")) img.src = img.getAttribute("data-paypal-qr-src");
          qr.hidden = false;
        }
        if (fallback) fallback.hidden = true;
      });
    })();

    /* THE TWO VIEWS AND THE CODES. The page opens in focus view:
       one good at a time on a sliding track, moved by swipe, by
       the named pills, or by the arrows. "See all three" stacks
       the whole table at once; "One at a time" returns. In each
       good, one tap on a code tab stands that road's QR code
       large; the PayPal code stands only when its seat wired it
       above, and the plain fallback line stands in its place
       when it did not. Nothing here touches a payment link: the
       buttons above are plain links, and this script only moves
       the view. */
    (function () {
      const main = document.getElementById("main");
      const track = document.getElementById("payTrack");
      const stage = document.getElementById("payStage");
      if (!main || !track || !stage) return;
      const goods = Array.from(track.querySelectorAll(".pay-good"));
      const pills = Array.from(document.querySelectorAll(".pay-pill"));
      const count = document.getElementById("payCount");
      const btnFocus = document.getElementById("payViewFocus");
      const btnAll = document.getElementById("payViewAll");
      const btnPrev = document.getElementById("payPrev");
      const btnNext = document.getElementById("payNext");
      let idx = 0;
      let allView = false;

      function render() {
        goods.forEach((good, i) => {
          const active = allView || i === idx;
          good.classList.toggle("is-active", active);
          if (allView) good.removeAttribute("aria-hidden");
          else good.setAttribute("aria-hidden", i === idx ? "false" : "true");
        });
        pills.forEach((pill, i) => {
          pill.setAttribute("aria-current", !allView && i === idx ? "true" : "false");
        });
        if (count) count.textContent = (idx + 1) + " of " + goods.length;
        if (!allView) track.style.transform = "translateX(" + (-idx * 100) + "%)";
      }
      function go(n) {
        idx = ((n % goods.length) + goods.length) % goods.length;
        render();
      }
      function setView(all) {
        allView = all;
        main.classList.toggle("pay-mode-all", all);
        main.classList.toggle("pay-mode-focus", !all);
        if (btnFocus) btnFocus.setAttribute("aria-pressed", all ? "false" : "true");
        if (btnAll) btnAll.setAttribute("aria-pressed", all ? "true" : "false");
        render();
      }
      if (btnFocus) btnFocus.addEventListener("click", () => setView(false));
      if (btnAll) btnAll.addEventListener("click", () => setView(true));
      if (btnPrev) btnPrev.addEventListener("click", () => go(idx - 1));
      if (btnNext) btnNext.addEventListener("click", () => go(idx + 1));
      pills.forEach((pill) => {
        pill.addEventListener("click", () => go(parseInt(pill.getAttribute("data-go"), 10) || 0));
      });
      let startX = null;
      stage.addEventListener("pointerdown", (event) => {
        if (allView) return;
        if (event.target.closest("a, button, summary, details")) return;
        startX = event.clientX;
      });
      stage.addEventListener("pointerup", (event) => {
        if (startX === null) return;
        const dx = event.clientX - startX;
        startX = null;
        if (Math.abs(dx) < 48) return;
        go(dx < 0 ? idx + 1 : idx - 1);
      });
      stage.addEventListener("pointercancel", () => { startX = null; });

      goods.forEach((good) => {
        const tabs = Array.from(good.querySelectorAll("[data-qr-tab]"));
        const panels = {};
        good.querySelectorAll("[data-qr-panel]").forEach((panel) => {
          panels[panel.getAttribute("data-qr-panel")] = panel;
        });
        const fallback = good.querySelector("[data-paypal-fallback]");
        function showPanel(road) {
          tabs.forEach((tab) => {
            tab.setAttribute("aria-selected", tab.getAttribute("data-qr-tab") === road ? "true" : "false");
          });
          Object.entries(panels).forEach(([name, panel]) => {
            panel.hidden = name !== road;
          });
          if (fallback) {
            const paypalPanel = panels.paypal;
            const wired = paypalPanel && paypalPanel.querySelector("img") &&
              paypalPanel.querySelector("img").getAttribute("src");
            fallback.hidden = !(road === "paypal" && !wired);
          }
        }
        tabs.forEach((tab) => {
          tab.addEventListener("click", () => showPanel(tab.getAttribute("data-qr-tab")));
        });
        showPanel("venmo");
      });

      render();
    })();

    /* THE INSTALL SEAT. The seat under the page's head offers this
       page as Codex Pay on the home screen. Where the browser
       offers its own install prompt (Android and Chromium), the
       seat's button fires that prompt. Everywhere else, and on an
       iPhone, the button opens the three plain steps that stand in
       the seat. The steps stand open without JavaScript, so the
       road is never hidden. When the page already opens as the
       installed app, the seat hides itself: there is nothing left
       to put on the phone. The seat stands above the goods and
       never covers a payment road. */
    (function () {
      const seat = document.getElementById("payInstall");
      const btn = document.getElementById("payInstallBtn");
      const steps = document.getElementById("payInstallSteps");
      if (!seat || !btn || !steps) return;
      const standalone = window.matchMedia("(display-mode: standalone)").matches ||
        window.navigator.standalone === true;
      if (standalone) {
        seat.hidden = true;
        return;
      }
      steps.hidden = true;
      let deferredPrompt = null;
      window.addEventListener("beforeinstallprompt", (event) => {
        event.preventDefault();
        deferredPrompt = event;
      });
      window.addEventListener("appinstalled", () => {
        deferredPrompt = null;
        seat.hidden = true;
      });
      btn.addEventListener("click", async () => {
        if (deferredPrompt) {
          deferredPrompt.prompt();
          try { await deferredPrompt.userChoice; } catch (err) { /* the choice is the buyer's */ }
          deferredPrompt = null;
          return;
        }
        steps.hidden = !steps.hidden;
      });
    })();
  