(() => {
  "use strict";

  const button = document.getElementById("menu-button");
  const nav = document.getElementById("site-nav");

  if (button && nav) {
    button.addEventListener("click", () => {
      const open = nav.classList.toggle("open");
      button.setAttribute("aria-expanded", String(open));
      button.setAttribute("aria-label", open ? "Закрыть меню" : "Открыть меню");
      button.textContent = open ? "×" : "☰";
    });

    const closeMenu = () => {
      nav.classList.remove("open");
      button.setAttribute("aria-expanded", "false");
      button.setAttribute("aria-label", "Открыть меню");
      button.textContent = "☰";
    };

    nav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", closeMenu);
    });

    // Escape closes the expanded mobile navigation and returns focus to the toggle.
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && nav.classList.contains("open")) {
        closeMenu();
        button.focus();
      }
    });
  }

  // Избранное открывается на главной странице через существующее диалоговое окно.
  const favoriteLinks = document.querySelectorAll('a[href="index.html#favorites"], a[href="/#favorites"]');
  favoriteLinks.forEach((link) => {
    link.addEventListener("click", (event) => {
      const isHome = location.pathname.endsWith("/") || location.pathname.endsWith("index.html");
      if (isHome) {
        const favoritesButton = document.getElementById("show-favorites");
        if (favoritesButton) {
          event.preventDefault();
          favoritesButton.click();
        }
      }
    });
  });

  if ((location.pathname.endsWith("/") || location.pathname.endsWith("index.html")) &&
      location.hash === "#favorites") {
    const openFavorites = () => document.getElementById("show-favorites")?.click();
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", openFavorites, { once: true });
    } else {
      requestAnimationFrame(openFavorites);
    }
  }
})();