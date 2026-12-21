(() => {
  const root = document.documentElement;
  root.classList.remove("no-js");
  let theme = "dark";
  try {
    const saved = localStorage.getItem("places-promo-theme");
    if (saved === "light" || saved === "dark") {
      theme = saved;
    }
  } catch {}

  const apply = () => {
    root.dataset.theme = theme;
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", theme === "dark" ? "#0b1915" : "#f7faf7");
    const toggle = document.querySelector(".theme-toggle");
    if (toggle) {
      toggle.setAttribute("aria-checked", String(theme === "dark"));
      toggle.dataset.tooltip =
        theme === "dark" ? toggle.dataset.lightLabel : toggle.dataset.darkLabel;
    }
  };

  window.addEventListener("storage", (event) => {
    if (event.key === "places-promo-theme" || event.key === null) {
      try {
        if (event.storageArea === localStorage) {
          theme = localStorage.getItem("places-promo-theme") === "light" ? "light" : "dark";
          apply();
        }
      } catch {}
    }
  });
  apply();
  document.addEventListener("DOMContentLoaded", () => {
    apply();
    const languageLink = document.querySelector(".language");
    if (languageLink) {
      const localized = new URL(languageLink.href);

      const updateSection = () => {
        localized.hash = document.getElementById(location.hash.slice(1)) ? location.hash : "";
        languageLink.href = localized.href;
      };

      updateSection();
      window.addEventListener("hashchange", updateSection);
    }
    document.querySelector(".theme-toggle")?.addEventListener("click", () => {
      theme = theme === "dark" ? "light" : "dark";
      try {
        localStorage.setItem("places-promo-theme", theme);
      } catch {}
      apply();
    });
    const viewer = document.querySelector(".image-viewer");
    if (viewer?.showModal) {
      const large = viewer.querySelector("img");
      for (const link of document.querySelectorAll("a[data-zoom]")) {
        link.addEventListener("click", (event) => {
          if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) {
            return;
          }
          event.preventDefault();
          large.alt = link.querySelector("img").alt;
          large.src = link.href;
          viewer.showModal();
        });
      }
      viewer.addEventListener("click", () => viewer.close());
      viewer.addEventListener("close", () => large.removeAttribute("src"));
    }
    const tour = document.querySelector(".tour-phone");
    const choices = document.querySelectorAll(".tour-choice");
    for (const choice of choices) {
      choice.addEventListener("click", (event) => {
        if (!tour || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) {
          return;
        }
        event.preventDefault();
        const screen = tour.querySelector("img");
        screen.src = choice.href;
        screen.alt = choice.dataset.description;
        screen.animate([{ opacity: 0.55 }, { opacity: 1 }], { duration: 240 });
        tour.href = choice.href;
        tour.setAttribute("aria-label", viewer.getAttribute("aria-label") + " · " + screen.alt);
        for (const option of choices) {
          option.removeAttribute("aria-current");
        }
        choice.setAttribute("aria-current", "true");
        if (matchMedia("(max-width:760px)").matches) {
          tour.scrollIntoView({ block: "center", behavior: "smooth" });
        }
      });
    }
    const showcase = document.querySelector(".themes-section");
    const modeButtons = showcase?.querySelectorAll("[data-deck-mode]") ?? [];
    for (const button of modeButtons) {
      button.addEventListener("click", () => {
        const mode = button.dataset.deckMode;
        if (mode !== "light" && mode !== "dark") {
          return;
        }
        for (const control of modeButtons) {
          control.setAttribute("aria-pressed", String(control === button));
        }
        for (const image of showcase.querySelectorAll(".theme-phone img")) {
          image.src = mode === "light" ? image.dataset.lightSrc : image.dataset.darkSrc;
          image.closest("a").href = image.src;
        }
      });
    }
  });
})();
