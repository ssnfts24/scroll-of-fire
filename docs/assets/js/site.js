/* Scroll of Fire — Shared front-end helpers
   File: docs/assets/js/site.js
*/

(function () {
  "use strict";

  /* No uninvited install prompting — Aaron's standing law
   * (Nov 29, 2026): "the pop up web installer needs to go. We
   * need everything running and functioning properly to start
   * installs. We want as many first installs to stay installed."
   * The site's custom pop-up was already removed (PR #413); what
   * remained was the browser's own install sheet, which Chrome
   * surfaces over a page merely for standing installable. The
   * one road a site has to close that sheet is to meet the
   * browser's install event and decline it — so the event is
   * met here, on the one script every page carries, and
   * prevented, and prompt() is never called on it, anywhere, by
   * any module. Installing stays possible exactly one way: the
   * visitor opens their browser's own menu and chooses it — a
   * deliberate act. The manifest and the service worker are
   * untouched; this listener is the whole of the site's install
   * machinery, and no install prompting returns without Aaron's
   * word. Pinned by tests/no-install-prompting.test.js. */
  window.addEventListener("beforeinstallprompt", function (event) {
    event.preventDefault();
  });

  /* The Gate Guard — the enter gate can never trap (Dec 25, 2026,
   * Aaron's device report: the "CLICK OR PRESS ANY KEY TO ENTER"
   * overlay stood for about a minute and his taps did nothing).
   * The true cause, read in the code and measured on the bench:
   * both gates — the homepage entry (living-entry.js) and the
   * per-page opening (living-ui.js) — paint their overlay AND
   * register their dismissal listeners AND start their auto-
   * dismiss timers inside deferred scripts at the end of a long
   * defer chain, so the promise, its dismissal, and its own
   * stand-down timer all sit on the same main thread as the
   * page's whole opening script storm. On a phone that storm
   * runs long: the tap handler and the 3.2s timer alike wait
   * behind it, and the gate stands unmoved — a promise painted
   * before the road that honours it is ready.
   * The cure stands here, in the first deferred script every
   * gated page carries, registered before DOMContentLoaded and
   * before either gate can paint: the first tap or keypress
   * anywhere removes a standing gate overlay and its scroll
   * lock in the same instant, and the knock is remembered on
   * window.__gateEntered so a gate script that runs afterwards
   * stands its promise down instead of raising the gate in the
   * face of a visitor who already knocked. The guard paints
   * nothing, decides nothing, and touches nothing when no gate
   * stands. The gates' own listeners remain as the second belt,
   * and each overlay's CSS carries a hard stand-down on its own
   * timeline (living-entry.css / living-ui.css), so no gate can
   * outlive its designed span even if every timer is starved.
   * The inline door guard (the page's head, Dec 26, 2026) may
   * already have heard the knock before this deferred script
   * ran; its record stands — this init keeps a true true. */
  window.__gateEntered = window.__gateEntered === true;
  function gateGuardDismiss() {
    var overlay = document.querySelector(".le-overlay, .lpo-overlay");
    if (!overlay) return;
    window.__gateEntered = true;
    overlay.remove();
    document.body.classList.remove("le-lock");
    document.body.classList.remove("lpo-opening");
  }
  window.addEventListener("pointerdown", gateGuardDismiss, { capture: true, passive: true });
  window.addEventListener("keydown", gateGuardDismiss, { capture: true, passive: true });

  /* The stuck-lock release: if the gate's own JS removal is
   * starved past the overlay's designed span, the CSS
   * stand-down has already retired the overlay (invisible,
   * taking no taps) but the scroll lock waits on JS that has
   * not had a turn. The gates never dismiss on scroll while
   * they play, by design; this fires only once the overlay
   * already stands retired, when the visitor's first attempt
   * to move frees the lock instead of meeting a frozen page. */
  function gateGuardFreeStuck() {
    var overlay = document.querySelector(".le-overlay, .lpo-overlay");
    if (!overlay) return;
    var cs = window.getComputedStyle(overlay);
    if (cs.pointerEvents === "none" || cs.visibility === "hidden" || cs.opacity === "0") {
      gateGuardDismiss();
    }
  }
  window.addEventListener("wheel", gateGuardFreeStuck, { capture: true, passive: true });
  window.addEventListener("touchmove", gateGuardFreeStuck, { capture: true, passive: true });

  const MOBILE_BREAKPOINT = 760;

  document.documentElement.classList.add("js-ready");

  document.addEventListener("DOMContentLoaded", function () {
    setHeaderHeight();
    markActiveNav();
    setupSiteNavigation();
    setupTheoryNavigation();
    enableCopyButtons();
    enhanceMediaLoading();
    enableImageFallbacks();
    updateCopyrightYear();
  });

  window.addEventListener(
    "resize",
    debounce(function () {
      setHeaderHeight();

      if (window.innerWidth > MOBILE_BREAKPOINT) {
        closeSiteMenu();
      }

      syncDropdownAlignment();
    }, 120)
  );

  function setHeaderHeight() {
    const header = document.querySelector("[data-sof-header]");

    if (!header) return;

    document.documentElement.style.setProperty(
      "--header-h",
      header.offsetHeight + "px"
    );
  }

  function normalizePath(path) {
    let normalized = String(path || "")
      .split("#")[0]
      .split("?")[0]
      .replace(/\/+/g, "/")
      .replace(/\/$/, "");

    if (normalized.startsWith("/scroll-of-fire")) {
      normalized = normalized.replace(/^\/scroll-of-fire/, "");
    }

    if (!normalized) {
      normalized = "/";
    }

    return normalized;
  }

  function getAnchorPath(anchor) {
    try {
      const url = new URL(anchor.getAttribute("href"), window.location.href);
      return normalizePath(url.pathname);
    } catch (error) {
      return "";
    }
  }

  function markActiveNav() {
    const currentPath = normalizePath(window.location.pathname);

    document
      .querySelectorAll(".site-nav a[href], .theory-nav-links a[href]")
      .forEach(function (anchor) {
        const targetPath = getAnchorPath(anchor);

        const isHome =
          currentPath === "/" &&
          (targetPath === "/" || targetPath === "/index.html");

        const isExact =
          currentPath !== "/" &&
          targetPath !== "/" &&
          targetPath === currentPath;

        // Mark "Theory" link active when inside theory/ sub-pages
        const isTheorySection =
          currentPath.startsWith("/theory/") &&
          targetPath === "/theory.html";

        // Mark relevant Explore links active when in a theory/ equation page
        const isEquationsSection =
          currentPath.startsWith("/theory/equations/") &&
          targetPath.startsWith("/theory/");

        // Mark "Systems Archive" active for systems/ pages
        const isSystemsSection =
          currentPath.startsWith("/systems/") &&
          targetPath === "/systems/archive.html";

        const isActive =
          isHome || isExact || isTheorySection || isEquationsSection || isSystemsSection;

        if (isActive) {
          anchor.setAttribute("aria-current", "page");

          // Mark parent dropdown as having an active child
          const parentDropdown = anchor.closest("[data-dropdown]");
          if (parentDropdown) {
            parentDropdown.classList.add("has-active-child");
          }
        } else {
          anchor.removeAttribute("aria-current");
        }

        anchor.classList.toggle(
          "is-current-section",
          isTheorySection || isEquationsSection || isSystemsSection
        );
      });
  }

  function setupSiteNavigation() {
    const toggle = document.querySelector("[data-nav-toggle]");
    const nav = document.querySelector("[data-site-nav]");

    if (!toggle || !nav) return;

    toggle.addEventListener("click", function () {
      const isOpen = nav.classList.contains("is-site-nav-open");

      if (isOpen) {
        closeSiteMenu();
      } else {
        openSiteMenu(toggle, nav);
      }
    });

    nav.addEventListener("click", function (event) {
      const link = event.target.closest("a[href]");

      if (link && window.innerWidth <= MOBILE_BREAKPOINT) {
        closeSiteMenu();
      }
    });

    document.addEventListener("click", function (event) {
      const clickedInsideDropdown = event.target.closest("[data-dropdown]");
      const clickedToggle = event.target.closest("[data-nav-toggle]");
      const clickedNav = event.target.closest("[data-site-nav]");

      if (
        !clickedInsideDropdown &&
        !clickedToggle &&
        !clickedNav
      ) {
        closeAllDropdowns();
      }
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") {
        closeAllDropdowns();

        if (document.body.classList.contains("site-menu-open")) {
          closeSiteMenu();
          toggle.focus();
        }
      }

      if (
        event.key === "Tab" &&
        document.body.classList.contains("site-menu-open") &&
        window.innerWidth <= MOBILE_BREAKPOINT
      ) {
        trapFocus(event, nav, toggle);
      }
    });

    document
      .querySelectorAll("[data-dropdown-toggle]")
      .forEach(function (button) {
        const dropdown = button.closest("[data-dropdown]");
        const menu = dropdown?.querySelector(".nav-drop-menu");

        button.addEventListener("click", function (event) {
          event.preventDefault();
          event.stopPropagation();

          if (!dropdown) return;

          const willOpen =
            !dropdown.classList.contains("is-dropdown-open");

          if (willOpen) {
            openDropdown(dropdown);
          } else {
            closeDropdown(dropdown);
          }
        });

        button.addEventListener("keydown", function (event) {
          if (!dropdown || !menu) return;

          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            openDropdown(dropdown);
            focusDropdownItem(
              dropdown,
              event.key === "ArrowUp" ? "last" : "first"
            );
          }

          if (
            (event.key === "Enter" || event.key === " ") &&
            window.innerWidth > MOBILE_BREAKPOINT
          ) {
            event.preventDefault();
            openDropdown(dropdown);
            focusDropdownItem(dropdown, "first");
          }
        });

        if (menu) {
          menu.addEventListener("keydown", function (event) {
            handleDropdownMenuKeydown(event, dropdown);
          });
        }

        dropdown?.addEventListener("mouseenter", function () {
          if (window.innerWidth > MOBILE_BREAKPOINT) {
            openDropdown(dropdown);
          }
        });

        dropdown?.addEventListener("mouseleave", function () {
          if (window.innerWidth > MOBILE_BREAKPOINT) {
            closeDropdown(dropdown);
          }
        });

        dropdown?.addEventListener("focusin", function () {
          if (window.innerWidth > MOBILE_BREAKPOINT) {
            openDropdown(dropdown);
          }
        });

        dropdown?.addEventListener("focusout", function (event) {
          if (
            window.innerWidth > MOBILE_BREAKPOINT &&
            !dropdown.contains(event.relatedTarget)
          ) {
            closeDropdown(dropdown);
          }
        });
      });

    syncDropdownAlignment();
  }

  function openDropdown(dropdown) {
    if (!dropdown) return;

    closeAllDropdowns(dropdown);
    dropdown.classList.add("is-dropdown-open");

    const button = dropdown.querySelector("[data-dropdown-toggle]");

    if (button) {
      button.setAttribute("aria-expanded", "true");
    }

    syncDropdownAlignment();
  }

  function closeDropdown(dropdown) {
    if (!dropdown) return;

    dropdown.classList.remove("is-dropdown-open");

    const button = dropdown.querySelector("[data-dropdown-toggle]");

    if (button) {
      button.setAttribute("aria-expanded", "false");
    }
  }

  function openSiteMenu(toggle, nav) {
    nav.classList.add("is-site-nav-open");
    document.body.classList.add("site-menu-open");

    toggle.setAttribute("aria-expanded", "true");
    toggle.setAttribute("aria-label", "Close navigation");
  }

  function closeSiteMenu() {
    const toggle = document.querySelector("[data-nav-toggle]");
    const nav = document.querySelector("[data-site-nav]");

    if (nav) {
      nav.classList.remove("is-site-nav-open");
    }

    document.body.classList.remove("site-menu-open");
    closeAllDropdowns();

    if (toggle) {
      toggle.setAttribute("aria-expanded", "false");
      toggle.setAttribute("aria-label", "Open navigation");
    }
  }

  function closeAllDropdowns(exceptDropdown) {
    document
      .querySelectorAll("[data-dropdown]")
      .forEach(function (dropdown) {
        if (dropdown !== exceptDropdown) {
          closeDropdown(dropdown);
        }
      });
  }

  function focusDropdownItem(dropdown, position) {
    const items = getDropdownItems(dropdown);

    if (!items.length) return;

    (position === "last"
      ? items[items.length - 1]
      : items[0]
    ).focus();
  }

  function getDropdownItems(dropdown) {
    return Array.from(
      dropdown?.querySelectorAll(".nav-drop-menu a[href]") || []
    );
  }

  function handleDropdownMenuKeydown(event, dropdown) {
    const items = getDropdownItems(dropdown);

    if (!items.length) return;

    const currentIndex = items.indexOf(document.activeElement);

    if (event.key === "Escape") {
      event.preventDefault();
      closeDropdown(dropdown);
      dropdown
        ?.querySelector("[data-dropdown-toggle]")
        ?.focus();
      return;
    }

    if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      (event.key === "End"
        ? items[items.length - 1]
        : items[0]
      ).focus();
      return;
    }

    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") {
      return;
    }

    event.preventDefault();

    const delta = event.key === "ArrowDown" ? 1 : -1;
    const nextIndex =
      currentIndex < 0
        ? 0
        : (currentIndex + delta + items.length) % items.length;

    items[nextIndex].focus();
  }

  function syncDropdownAlignment() {
    if (window.innerWidth <= MOBILE_BREAKPOINT) return;

    document
      .querySelectorAll("[data-dropdown]")
      .forEach(function (dropdown) {
        dropdown.removeAttribute("data-drop-align");

        const menu = dropdown.querySelector(".nav-drop-menu");

        if (!menu) return;

        const rect = menu.getBoundingClientRect();

        if (rect.right > window.innerWidth - 16) {
          dropdown.setAttribute("data-drop-align", "end");
        }
      });
  }

  function setupTheoryNavigation() {
    document
      .querySelectorAll("[data-theory-nav-toggle]")
      .forEach(function (button) {
        const shell = button.closest(".theory-subnav");

        if (!shell) return;

        button.addEventListener("click", function () {
          const willOpen =
            !shell.classList.contains("is-theory-nav-open");

          shell.classList.toggle(
            "is-theory-nav-open",
            willOpen
          );

          button.setAttribute(
            "aria-expanded",
            String(willOpen)
          );
        });

        shell
          .querySelectorAll("a[href]")
          .forEach(function (link) {
            link.addEventListener("click", function () {
              shell.classList.remove("is-theory-nav-open");
              button.setAttribute("aria-expanded", "false");
            });
          });
      });
  }

  function enableCopyButtons() {
    document
      .querySelectorAll("[data-copy-target]")
      .forEach(function (button) {
        button.addEventListener("click", async function () {
          const selector = button.getAttribute("data-copy-target");

          if (!selector) return;

          const target = document.querySelector(selector);

          if (!target) return;

          const value =
            target.value ||
            target.textContent ||
            "";

          const originalText = button.textContent;

          try {
            await copyText(value.trim());

            button.textContent =
              button.getAttribute("data-copy-success") ||
              "Copied";
          } catch (error) {
            button.textContent = "Copy failed";
          }

          window.setTimeout(function () {
            button.textContent = originalText;
          }, 1400);
        });
      });
  }

  async function copyText(value) {
    if (
      navigator.clipboard &&
      window.isSecureContext
    ) {
      try {
        await navigator.clipboard.writeText(value);
        return;
      } catch {
        /* A refused clipboard write falls through to the manual
           fallback below instead of escaping as an error. */
      }
    }

    const textarea = document.createElement("textarea");

    textarea.value = value;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.left = "-9999px";
    textarea.style.top = "0";
    textarea.style.opacity = "0";

    document.body.appendChild(textarea);

    textarea.focus();
    textarea.select();

    const successful = document.execCommand("copy");

    textarea.remove();

    if (!successful) {
      throw new Error("Copy command failed");
    }
  }

  function enableImageFallbacks() {
    function isSphereRenderSurfaceNode(node) {
      return !!node?.closest?.("#sphere-container, #sphere-moon-labels");
    }

    function recordFailedMedia(node, reason) {
      if (!(node instanceof Element)) return;
      if (isSphereRenderSurfaceNode(node)) return;
      const log = window.__SOF_FAILED_MEDIA_LOG__ = window.__SOF_FAILED_MEDIA_LOG__ || [];
      const src = node.currentSrc || node.src || node.getAttribute?.("src") || node.getAttribute?.("data") || null;
      let absoluteUrl = src;
      try { if (src) absoluteUrl = new URL(src, window.location.href).href; } catch (_) { /* keep original */ }
      const rect = node.getBoundingClientRect?.() || null;
      log.push({
        reason: reason || "resource-failed",
        tagName: String(node.tagName || "").toUpperCase(),
        id: node.id || null,
        className: node.className || "",
        src,
        absoluteUrl,
        page: window.location.pathname,
        parentTagName: node.parentElement?.tagName || null,
        timestamp: Date.now(),
        rect: rect ? { width: Number(rect.width || 0), height: Number(rect.height || 0), top: Number(rect.top || 0), left: Number(rect.left || 0) } : null,
      });
      if (log.length > 200) log.shift();
    }

    function sanitizeImageSource(value) {
      const candidate = String(value || "").trim();
      if (!candidate) return "";
      try {
        const url = new URL(candidate, document.baseURI);
        const allowed = new Set(["http:", "https:", "data:", "blob:"]);
        return allowed.has(url.protocol) ? url.href : "";
      } catch (_) {
        return "";
      }
    }

    function collapseBrokenMedia(image) {
      if (!image || image.dataset.imageFallbackFailed === "true") return;
      if (isSphereRenderSurfaceNode(image)) return;
      const tagName = String(image.tagName || "").toUpperCase();
      const isImg = tagName === "IMG";
      if (isImg && (!image.complete || image.naturalWidth > 0 || image.naturalHeight > 0)) return;
      recordFailedMedia(image, "collapse-broken-media");
      image.dataset.imageFallbackFailed = "true";
      image.classList.add("image-fallback-failed", "sphere-broken-resource-hidden");
      image.hidden = true;
      image.setAttribute("aria-hidden", "true");
      if (image.style) {
        image.style.display = "none";
        image.style.width = "0";
        image.style.height = "0";
        image.style.minHeight = "0";
        image.style.minWidth = "0";
        image.style.overflow = "hidden";
      }
      const shell = image.closest("picture,figure,[data-home-product-media],[data-home-media-card],.home-product-slide");
      if (shell) shell.hidden = true;
      if (shell) {
        shell.classList.add("image-fallback-shell-hidden", "sphere-broken-resource-shell-hidden");
      }
      let parent = image.parentElement;
      while (parent && parent !== document.body) {
        try {
          const style = window.getComputedStyle(parent);
          const rect = parent.getBoundingClientRect?.() || null;
          const nearBottom = rect ? rect.bottom >= (window.innerHeight - 220) : false;
          if ((style?.position === "fixed" || style?.position === "sticky") && nearBottom) {
            parent.hidden = true;
            parent.classList?.add?.("image-fallback-shell-hidden", "sphere-broken-resource-shell-hidden");
          }
        } catch (_) { /* best effort */ }
        parent = parent.parentElement;
      }
    }

    function wireBrokenMediaNode(node) {
      if (!node || node.dataset.imageFallbackWired === "true") return;
      if (isSphereRenderSurfaceNode(node)) return;
      node.dataset.imageFallbackWired = "true";
      node.addEventListener("error", function () {
        recordFailedMedia(node, "broken-media-node-error");
        collapseBrokenMedia(node);
      }, { once: true });
    }

    function wireImage(image) {
      if (!image || image.dataset.imageFallbackWired === "true") return;
      if (isSphereRenderSurfaceNode(image)) return;
      image.dataset.imageFallbackWired = "true";
      const fallbackString = image.getAttribute("data-fallbacks") || "";
      const fallbacks = fallbackString
        .split(",")
        .map(function (item) {
          return item.trim();
        })
        .filter(Boolean);
      let fallbackIndex = 0;

      function tryNextFallback() {
        if (fallbackIndex >= fallbacks.length) {
          image.removeEventListener("error", tryNextFallback);
          collapseBrokenMedia(image);
          return;
        }
        const nextSource = fallbacks[fallbackIndex];
        fallbackIndex += 1;
        const safeSource = sanitizeImageSource(nextSource);
        if (!safeSource) {
          collapseBrokenMedia(image);
          return;
        }
        image.src = safeSource;
      }

      if (fallbacks.length) image.addEventListener("error", tryNextFallback);
      image.addEventListener("error", function () {
        if (!fallbacks.length) collapseBrokenMedia(image);
      });

      if (image.complete && image.naturalWidth === 0) {
        if (fallbacks.length) tryNextFallback();
        else collapseBrokenMedia(image);
      }
    }

    document.querySelectorAll("img").forEach(wireImage);
    document.querySelectorAll("object,iframe,embed,video,source,picture,svg image").forEach(wireBrokenMediaNode);
    window.addEventListener("error", event => {
      const target = event?.target;
      if (!(target instanceof Element)) return;
      if (isSphereRenderSurfaceNode(target)) return;
      const tag = String(target.tagName || "").toUpperCase();
      if (tag === "IMG") {
        collapseBrokenMedia(target);
        return;
      }
      if (["OBJECT", "IFRAME", "EMBED", "VIDEO", "SOURCE", "PICTURE", "IMAGE"].includes(tag)) {
        collapseBrokenMedia(target);
      }
    }, true);
    if ("MutationObserver" in window) {
      const observer = new MutationObserver(records => {
        records.forEach(record => {
          record.addedNodes.forEach(node => {
            if (!(node instanceof Element)) return;
            if (isSphereRenderSurfaceNode(node)) return;
            if (node.tagName === "IMG") wireImage(node);
            node.querySelectorAll?.("img").forEach(wireImage);
            if (["OBJECT", "IFRAME", "EMBED", "VIDEO", "SOURCE", "PICTURE"].includes(String(node.tagName || "").toUpperCase())) {
              wireBrokenMediaNode(node);
            }
            node.querySelectorAll?.("object,iframe,embed,video,source,picture,svg image").forEach(wireBrokenMediaNode);
          });
          if (record.type === "attributes" && record.target?.tagName === "IMG") {
            if (isSphereRenderSurfaceNode(record.target)) return;
            wireImage(record.target);
            if (record.attributeName === "src") collapseBrokenMedia(record.target);
          } else if (record.type === "attributes") {
            if (isSphereRenderSurfaceNode(record.target)) return;
            const targetTag = String(record.target?.tagName || "").toUpperCase();
            if (["OBJECT", "IFRAME", "EMBED", "VIDEO", "SOURCE", "PICTURE", "IMAGE"].includes(targetTag)) {
              wireBrokenMediaNode(record.target);
            }
          }
        });
      });
      observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["src", "data"] });
    }

    function collapseBottomFailedMediaSweep() {
      const viewportBottom = window.innerHeight || 0;
      if (!viewportBottom) return;
      const nodes = document.querySelectorAll("img,object,iframe,embed,video,source,picture,svg image");
      nodes.forEach(node => {
        if (!(node instanceof Element)) return;
        const rect = node.getBoundingClientRect?.() || null;
        if (!rect || rect.bottom < (viewportBottom - 220)) return;
        const tag = String(node.tagName || "").toUpperCase();
        if (tag === "IMG") {
          if (node.complete && node.naturalWidth === 0) collapseBrokenMedia(node);
          return;
        }
        const failed = node.dataset?.imageFallbackFailed === "true" || node.getAttribute?.("aria-hidden") === "true";
        if (failed) collapseBrokenMedia(node);
      });
    }

    window.addEventListener("load", () => {
      collapseBottomFailedMediaSweep();
      setTimeout(collapseBottomFailedMediaSweep, 350);
      setTimeout(collapseBottomFailedMediaSweep, 1200);
    }, { once: true });
    window.addEventListener("pageshow", collapseBottomFailedMediaSweep);
    window.addEventListener("resize", collapseBottomFailedMediaSweep);
  }

  function enhanceMediaLoading() {
    const main = document.querySelector("main");

    if (!main) return;

    const primaryImage = main.querySelector("img");

    main.querySelectorAll("img").forEach(function (image) {
      if (!image.hasAttribute("decoding")) {
      image.setAttribute("decoding", "async");
      }

      if (!image.hasAttribute("loading")) {
      const isPrimary =
        image === primaryImage ||
        image.closest(
          ".page-hero-figure, .hero-image-card, .theory-hero-visual, .shop-hero-card, .tensor-media"
        );

      image.setAttribute("loading", isPrimary ? "eager" : "lazy");

      if (!isPrimary && !image.hasAttribute("fetchpriority")) {
        image.setAttribute("fetchpriority", "low");
      }
      }
    });
  }

  function updateCopyrightYear() {
    const year = String(new Date().getFullYear());

    document
      .querySelectorAll(
        "#year, #yr, [data-current-year]"
      )
      .forEach(function (node) {
        node.textContent = year;
      });
  }

  function trapFocus(event, container, fallback) {
    const focusable = Array.from(
      container.querySelectorAll(
        [
          "a[href]",
          "button:not([disabled])",
          "input:not([disabled])",
          "select:not([disabled])",
          "textarea:not([disabled])",
          '[tabindex]:not([tabindex="-1"])'
        ].join(",")
      )
    ).filter(function (node) {
      return (
        !node.hasAttribute("hidden") &&
        node.offsetParent !== null
      );
    });

    if (!focusable.length) {
      event.preventDefault();
      fallback.focus();
      return;
    }

    const first = focusable[0];
    const last = focusable[focusable.length - 1];

    if (
      event.shiftKey &&
      document.activeElement === first
    ) {
      event.preventDefault();
      last.focus();
    } else if (
      !event.shiftKey &&
      document.activeElement === last
    ) {
      event.preventDefault();
      first.focus();
    }
  }

  function debounce(callback, wait) {
    let timer;

    return function () {
      const context = this;
      const args = arguments;

      window.clearTimeout(timer);

      timer = window.setTimeout(function () {
        callback.apply(context, args);
      }, wait);
    };
  }

  function prefersReducedMotion() {
    return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;
  }

  window.ScrollOfFire = Object.assign(window.ScrollOfFire || {}, {
    normalizePath,
    getAnchorPath,
    debounce,
    copyText,
    prefersReducedMotion
  });
})();
