(() => {
  "use strict";

  const page = location.pathname.split("/").pop() || "index.html";

 const sources = {
  city: "cities.html",
  region: "regions.html",
  place: "attractions.html",
  route: "index.html",
  direction: "index.html",
  unusual: "unusual.html"
};

  function normalize(value) {
    return value
      .normalize("NFKC")
      .toLocaleLowerCase("ru")
      .replace(/ё/g, "е")
      .replace(/[‑–—]/g, "-")
      .replace(/\s+/g, " ")
      .trim();
  }

  function titleOf(card) {
    return card.querySelector("h2, h3")?.textContent.trim() || "";
  }

  function detailUrl(type, name) {
    const params = new URLSearchParams({ type, name });
    return `details.html?${params.toString()}`;
  }

  const styles = document.createElement("style");

  styles.textContent = `
    .rg-linked-card {
      position: relative;
      isolation: isolate;
    }

    .rg-card-overlay {
      position: absolute;
      inset: 0;
      z-index: 3;
      border-radius: inherit;
    }

    .rg-card-overlay:focus-visible {
      outline: 3px solid #2367ff;
      outline-offset: -5px;
      box-shadow: inset 0 0 0 8px white;
    }

    .rg-linked-card .save-button {
      position: absolute;
      z-index: 4;
    }

    .rg-route-detail-link {
      display: inline-flex;
      align-items: center;
      margin-top: 14px;
      color: #2367ff;
      font-weight: 700;
      text-decoration: none;
    }

    .rg-route-detail-link:hover {
      text-decoration: underline;
    }

    .rg-route-detail-link:focus-visible {
      outline: 3px solid #2367ff;
      outline-offset: 3px;
      border-radius: 3px;
    }
  `;

  document.head.appendChild(styles);

  function connectCard(card, type) {
    const name = titleOf(card);

    if (!name) return;

    const href = detailUrl(type, name);

    const existingLink = card.querySelector(
      ".city-link, .region-link, .card-link, .text-link"
    );

    if (existingLink) {
      existingLink.href = href;
      existingLink.setAttribute(
        "aria-label",
        `Подробнее: ${name}`
      );
    }

    card.classList.add("rg-linked-card");

    if (!card.querySelector(".rg-card-overlay")) {
      const overlay = document.createElement("a");

      overlay.className = "rg-card-overlay";
      overlay.href = href;
      overlay.setAttribute("aria-label", `Открыть: ${name}`);

      // Если уже есть ссылка, оставляем один переход в порядке Tab.
      if (existingLink) {
        overlay.tabIndex = -1;
        overlay.setAttribute("aria-hidden", "true");
      }

      card.appendChild(overlay);
    }
  }

  if (page === "index.html") {
    document.querySelectorAll("#city-grid .city-card")
      .forEach((card) => {
        const name = normalize(titleOf(card));

        const type = name === "алтай" ? "direction" : "city";

        connectCard(card, type);
      });

    document.querySelectorAll("#routes .route-card")
      .forEach((card) => connectCard(card, "route"));

    document.querySelectorAll('a[href="#all-cities"]')
      .forEach((link) => {
        link.href = "cities.html";
      });

    document.querySelectorAll('a[href="#all-routes"]')
      .forEach((link) => {
        link.href = "routes.html";
      });

    document.querySelectorAll(".mood-card")
      .forEach((link) => {
        const title = normalize(
          link.querySelector("h3")?.textContent || ""
        );

        if (title === "вкус россии") {
          link.href = "food.html";
        } else {
          // Этот выбор уже поддерживает действующий чат.
          link.href = "#guide";

          link.addEventListener("click", (event) => {
            const openButton = document.getElementById(
              "open-chat-from-section"
            );
            const input = document.getElementById("chat-input");

            if (!openButton || !input) return;

            event.preventDefault();
            openButton.click();

            input.value =
              `Предложи поездку по России. Формат: ${
                link.querySelector("h3").textContent.trim()
              }.`;

            input.focus();
          });
        }
      });

    document.querySelectorAll(
      '.footer-links a[href="#cities"]'
    ).forEach((link) => {
      link.href = "cities.html";
    });

    document.querySelectorAll(
      '.footer-links a[href="#routes"]'
    ).forEach((link) => {
      link.href = "routes.html";
    });

    document.querySelectorAll(
      '.footer-links a[href="#favorites"]'
    ).forEach((link) => {
      link.addEventListener("click", (event) => {
        event.preventDefault();
        document.getElementById("show-favorites")?.click();
      });
    });
  }

  if (page === "cities.html") {
    document.querySelectorAll(".city-card")
      .forEach((card) => {
        const name = normalize(titleOf(card));

        const type = ["байкал", "камчатка"].includes(name)
          ? "direction"
          : "city";

        connectCard(card, type);
      });
  }

  if (page === "regions.html") {
    document.querySelectorAll(".region-card")
      .forEach((card) => connectCard(card, "region"));
  }

  if (page === "attractions.html") {
    document.querySelectorAll(".attraction-card")
      .forEach((card) => connectCard(card, "place"));
  }
if (page === "unusual.html") {
  document.querySelectorAll(".unusual-card")
    .forEach((card) => connectCard(card, "unusual"));
}
  // В каталоге маршрутов добавляем отдельную ссылку на подробную страницу.
  // Раскрывающийся блок с программой поездки остаётся доступным.
  if (page === "routes.html") {
    document.querySelectorAll(".route-card").forEach((card) => {
      const name = titleOf(card);
      const info = card.querySelector(".card-info");
      if (!name || !info || info.querySelector(".rg-route-detail-link")) return;

      const link = document.createElement("a");
      link.className = "rg-route-detail-link";
      link.href = detailUrl("route", name);
      link.textContent = "Подробно о маршруте →";
      info.appendChild(link);
    });
  }

  if (page !== "details.html") return;

  const params = new URLSearchParams(location.search);
  const type = params.get("type");
  const name = params.get("name") || "";

  const heading = document.getElementById("detail-title");
  const description = document.getElementById("detail-description");
  const status = document.getElementById("detail-status");
  const category = document.getElementById("detail-category");
  const back = document.getElementById("detail-back");
  const map = document.getElementById("detail-map");
  const content = document.getElementById("detail-content");

 const labels = {
  city: "Город",
  region: "Регион",
  place: "Достопримечательность",
  route: "Идея маршрута",
  direction: "Направление",
  unusual: "Необычная Россия"
};
  async function loadDocument(filename) {
    const response = await fetch(filename);

    if (!response.ok) {
      throw new Error("Не удалось загрузить каталог");
    }

    const html = await response.text();

    return new DOMParser().parseFromString(html, "text/html");
  }

  function findCard(doc, selector) {
    return [...doc.querySelectorAll(selector)].find((card) => {
      return normalize(titleOf(card)) === normalize(name);
    });
  }

  async function renderDetails() {
    if (!Object.hasOwn(sources, type) || !name) {
      throw new Error("Ссылка неполная или некорректная.");
    }

    let card;

    if (type === "city") {
      const catalog = await loadDocument("cities.html");

      card = findCard(catalog, ".city-card");

      if (!card) {
        const home = await loadDocument("index.html");
        card = findCard(home, "#city-grid .city-card");
      }
    } else if (type === "direction") {
      const catalog = await loadDocument("cities.html");

      card = findCard(catalog, ".city-card");

      if (!card) {
        const home = await loadDocument("index.html");
        card = findCard(home, "#city-grid .city-card");
      }
    } else if (type === "route") {
      // Сначала ищем карточку в полном каталоге маршрутов,
      // затем — в подборке на главной странице.
      const catalog = await loadDocument("routes.html");
      card = findCard(catalog, ".route-card");

      if (!card) {
        const home = await loadDocument("index.html");
        card = findCard(home, "#routes .route-card");
      }
    } else {
      const doc = await loadDocument(sources[type]);

      const selector = {
        region: ".region-card",
        place: ".attraction-card",
        unusual: ".unusual-card"
      }[type];

      card = findCard(doc, selector);
    }

    if (!card) {
      throw new Error("Этот объект пока не найден в каталоге.");
    }

    const title = titleOf(card);
    const text = card.querySelector(
  ".city-info p, .region-info p, .card-info p, .route-body p, .description, .unusual-info p"
)?.textContent.trim();

    const shortText = card.querySelector(
      ".city-meta span"
    )?.textContent.trim();

    heading.textContent = title;

    description.textContent =
      text ||
      shortText ||
      "Подробное описание этого направления ещё готовится.";

    category.textContent = labels[type];
    document.title = `${title} — Рус Гид`;

    const backFile = type === "direction"
      ? "cities.html"
      : type === "route"
        ? "routes.html"
        : sources[type];

    back.href = backFile;

   back.textContent = {
  city: "← Все города",
  region: "← Все регионы",
  place: "← Все места",
  route: "← Все маршруты",
  direction: "← Каталог направлений",
  unusual: "← Необычная Россия"
}[type];

    const locationText = card.querySelector(".location")
      ?.textContent.trim() || "";

    const query = `${title} ${locationText} Россия`.trim();

    map.href =
      `https://2gis.ru/search/${encodeURIComponent(query)}`;

    // Для маршрута поиск по названию программы может быть неточным.
    map.hidden = type === "route";

    status.hidden = true;
    content.hidden = false;

    // Move focus to the heading so assistive tech announces the loaded object.
    heading.focus({ preventScroll: true });
  }

  renderDetails().catch((error) => {
    heading.textContent = "Не удалось открыть страницу";
    description.textContent =
      "Вернитесь в каталог и попробуйте выбрать объект ещё раз.";

    status.textContent =
      `${error.message} Если ошибка повторяется, обновите страницу.`;

    back.href = "index.html";
    back.textContent = "← На главную";
    content.hidden = true;
  });
})();
