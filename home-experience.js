(() => {
  "use strict";

  const hero = document.querySelector(".home-field-hero");
  const mapWrap = document.getElementById("atlas-map-wrap");
  const mapSurface = document.getElementById("atlas-map-surface");
  const title = document.getElementById("atlas-place-title");
  const copy = document.getElementById("atlas-place-copy");
  const number = document.getElementById("atlas-place-number");
  const destination = document.getElementById("destination");
  const useButton = document.getElementById("use-atlas-place");
  const pins = [...document.querySelectorAll(".atlas-pin")];

  const locations = {
    "saint-petersburg": {name: "Санкт-Петербург", region: "Балтика", description: "Город на воде · дворцы, острова и северный свет", index: "01 / 06"},
    "moscow": {name: "Москва", region: "Центр", description: "Большой город · архитектура, музеи и разные ритмы", index: "02 / 06"},
    "kazan": {name: "Казань", region: "Поволжье", description: "Город на Волге · татарская культура и слои истории", index: "03 / 06"},
    "altai": {name: "Алтай", region: "Южная Сибирь", description: "Горные долины · перевалы, реки и длинные дороги", index: "04 / 06"},
    "baikal": {name: "Байкал", region: "Восточная Сибирь", description: "Озеро между горными хребтами · вода и большое небо", index: "05 / 06"},
    "kamchatka": {name: "Камчатка", region: "Дальний Восток", description: "Вулканический край · океан, термальные долины и тундра", index: "06 / 06"}
  };

  let activeKey = "baikal";

  function selectPlace(key, focus = false) {
    const place = locations[key];
    if (!place) return;
    activeKey = key;
    pins.forEach((pin) => {
      const active = pin.dataset.place === key;
      pin.classList.toggle("is-active", active);
      pin.setAttribute("aria-pressed", String(active));
    });
    title.textContent = place.name;
    copy.textContent = `${place.region} · ${place.description}`;
    number.textContent = place.index;
    if (focus) destination?.focus();
  }

  pins.forEach((pin) => {
    pin.addEventListener("click", () => {
      selectPlace(pin.dataset.place);
      if (destination) destination.value = locations[pin.dataset.place].name;
    });
  });

  useButton?.addEventListener("click", () => {
    const place = locations[activeKey];
    if (destination) {
      destination.value = place.name;
      destination.focus();
    }
  });

  // Mouse-driven map tilt: restrained and limited to the map object itself.
  if (mapWrap && mapSurface && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    mapWrap.addEventListener("pointermove", (event) => {
      if (event.pointerType === "touch") return;
      const rect = mapWrap.getBoundingClientRect();
      const x = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
      const y = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
      mapSurface.style.setProperty("--map-tilt-x", x.toFixed(3));
      mapSurface.style.setProperty("--map-tilt-y", y.toFixed(3));
    });
    mapWrap.addEventListener("pointerleave", () => {
      mapSurface.style.setProperty("--map-tilt-x", "0");
      mapSurface.style.setProperty("--map-tilt-y", "0");
    });
  }

  if (hero) {
    const reveal = () => hero.classList.add("is-visible");
    let scrollFrame = 0;
    const updateScrollDepth = () => {
      if (scrollFrame) return;
      scrollFrame = requestAnimationFrame(() => {
        scrollFrame = 0;
        const rect = hero.getBoundingClientRect();
        const progress = Math.max(0, Math.min(1, -rect.top / Math.max(1, rect.height * 0.72)));
        mapSurface?.style.setProperty("--map-scroll", progress.toFixed(3));
      });
    };
    window.addEventListener("scroll", updateScrollDepth, {passive: true});
    updateScrollDepth();
    if ("IntersectionObserver" in window) {
      const observer = new IntersectionObserver((entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          reveal();
          observer.disconnect();
        }
      }, {threshold: 0.12});
      observer.observe(hero);
    } else {
      reveal();
    }
    requestAnimationFrame(() => requestAnimationFrame(reveal));
  }

  selectPlace(activeKey);
})();
