
    (() => {
      const searchInput = document.getElementById("glossary-search");
      const filterButtons = Array.from(
        document.querySelectorAll("[data-filter]")
      );
      const cards = Array.from(document.querySelectorAll("[data-term]"));
      const sections = Array.from(
        document.querySelectorAll("[data-glossary-section]")
      );
      const resultsLine = document.getElementById("results-line");
      const emptyState = document.getElementById("empty-state");
      const navMenu = document.querySelector(".nav-menu");

      let activeFilter = "all";

      const normalize = (value) => {
        return value
          .toLowerCase()
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .trim();
      };

      const updateResults = () => {
        const query = normalize(searchInput.value);
        let visibleCount = 0;

        cards.forEach((card) => {
          const category = card.dataset.category || "";
          const searchableText = normalize(
            [
              card.textContent,
              card.dataset.search || "",
              category
            ].join(" ")
          );

          const matchesFilter =
            activeFilter === "all" || category === activeFilter;

          const matchesSearch =
            query.length === 0 || searchableText.includes(query);

          const isVisible = matchesFilter && matchesSearch;

          card.hidden = !isVisible;

          if (isVisible) visibleCount += 1;
        });

        sections.forEach((section) => {
          const visibleCards = section.querySelectorAll(
            "[data-term]:not([hidden])"
          );

          section.hidden = visibleCards.length === 0;
        });

        emptyState.classList.toggle("is-visible", visibleCount === 0);

        const total = cards.length;

        if (query || activeFilter !== "all") {
          resultsLine.textContent =
            visibleCount === 1
              ? "1 glossary term shown."
              : `${visibleCount} glossary terms shown.`;
        } else {
          resultsLine.textContent =
            `${total} terms across the living Codex reference.`;
        }
      };

      filterButtons.forEach((button) => {
        button.addEventListener("click", () => {
          activeFilter = button.dataset.filter || "all";

          filterButtons.forEach((item) => {
            item.setAttribute(
              "aria-pressed",
              String(item === button)
            );
          });

          updateResults();
        });
      });

      searchInput.addEventListener("input", updateResults);

      document.addEventListener("click", (event) => {
        if (
          navMenu &&
          navMenu.open &&
          !navMenu.contains(event.target)
        ) {
          navMenu.removeAttribute("open");
        }
      });

      document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && navMenu?.open) {
          navMenu.removeAttribute("open");
          navMenu.querySelector("summary")?.focus();
        }
      });

      document.querySelectorAll('a[href^="#"]').forEach((link) => {
        link.addEventListener("click", () => {
          const targetId = link.getAttribute("href")?.slice(1);
          const targetCard = targetId
            ? document.getElementById(targetId)
            : null;

          if (!targetCard) return;

          searchInput.value = "";
          activeFilter = "all";

          filterButtons.forEach((button) => {
            button.setAttribute(
              "aria-pressed",
              String(button.dataset.filter === "all")
            );
          });

          updateResults();
        });
      });

      updateResults();
    })();
  