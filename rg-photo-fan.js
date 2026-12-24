(() => {
  const section = document.getElementById('rg-photo-fan');
  const stage = document.getElementById('rg-fan-stage');
  if (!section || !stage) return;

  const cards = Array.from(section.querySelectorAll('[data-fan-card]'));
  const toggle = document.getElementById('rg-fan-toggle');
  const indexNode = document.getElementById('rg-fan-caption-index');
  const titleNode = document.getElementById('rg-fan-caption-title');
  const textNode = document.getElementById('rg-fan-caption-text');
  const creditNode = document.getElementById('rg-fan-caption-credit');
  const linkNode = document.getElementById('rg-fan-caption-link');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const desktop = () => window.matchMedia('(min-width: 761px)').matches;

  const places = [
    {
      name: 'Байкал',
      text: 'Открытая вода и дальний берег. На таком масштабе особенно заметно, насколько большое это озеро.',
      credit: 'Фото: Константин Сыченко · Pexels',
      href: 'cities.html'
    },
    {
      name: 'Алтай',
      text: 'Горное озеро отражает склоны и облака. В кадре — спокойная сторона большого горного ландшафта.',
      credit: 'Фото: Кирилл Лазарев · Pexels',
      href: 'regions.html'
    },
    {
      name: 'Карелия',
      text: 'Лес подходит к самой воде. Здесь главный рисунок кадра — отражение деревьев в озере.',
      credit: 'Фото: Анастасия Бороздина · Pexels',
      href: 'regions.html'
    },
    {
      name: 'Дагестан',
      text: 'Карадахская теснина. Узкий проход между высокими скальными стенами хорошо показывает масштаб рельефа.',
      credit: 'Фото: Александр Поповкин · Pexels',
      href: 'regions.html'
    },
    {
      name: 'Камчатка',
      text: 'Вулканический склон отражается в воде. В этом кадре одновременно видны вулканический рельеф и озёрная гладь.',
      credit: 'Фото: Наталья Малушина · Pexels',
      href: 'cities.html'
    }
  ];

  let selected = 0;
  let opened = false;
  let animatedOnce = false;
  let animation = null;

  function positions() {
    const width = stage.clientWidth || window.innerWidth;
    const spread = Math.min(330, Math.max(220, width * 0.31));
    return [
      { x: -spread, y: 20, rotation: -13 },
      { x: -spread / 2, y: -3, rotation: -7 },
      { x: 0, y: -16, rotation: 0 },
      { x: spread / 2, y: -3, rotation: 7 },
      { x: spread, y: 20, rotation: 13 }
    ];
  }

  function selectCard(index) {
    selected = Math.max(0, Math.min(cards.length - 1, index));
    cards.forEach((card, i) => {
      const active = i === selected;
      card.classList.toggle('is-selected', active);
      card.setAttribute('aria-pressed', active ? 'true' : 'false');
      card.style.zIndex = active ? '20' : String(5 - Math.abs(i - selected));
    });

    const place = places[selected];
    if (indexNode) indexNode.textContent = `${String(selected + 1).padStart(2, '0')} / 05`;
    if (titleNode) titleNode.textContent = place.name;
    if (textNode) textNode.textContent = place.text;
    if (creditNode) creditNode.textContent = place.credit;
    if (linkNode) {
      linkNode.href = place.href;
      linkNode.setAttribute('aria-label', `Открыть раздел: ${place.name}`);
    }
  }

  function setToggleLabel() {
    if (!toggle) return;
    toggle.innerHTML = opened
      ? 'Собрать снимки <span aria-hidden="true">↗</span>'
      : 'Разложить снимки <span aria-hidden="true">↗</span>';
    toggle.setAttribute('aria-pressed', opened ? 'true' : 'false');
  }

  function setFan(nextOpen, animate = true) {
    if (!desktop()) {
      opened = true;
      section.classList.remove('is-collapsed');
      setToggleLabel();
      return;
    }

    opened = nextOpen;
    section.classList.toggle('is-collapsed', !opened);
    setToggleLabel();

    if (window.gsap && animation) {
      const coords = positions();
      if (opened) {
        window.gsap.to(cards, {
          x: (i) => coords[i].x,
          y: (i) => coords[i].y,
          rotation: (i) => coords[i].rotation,
          scale: 1,
          autoAlpha: 1,
          duration: animate ? 0.82 : 0,
          stagger: animate ? { each: 0.055, from: 'center' } : 0,
          ease: 'power3.out',
          overwrite: true
        });
      } else {
        window.gsap.to(cards, {
          x: 0, y: 0, rotation: 0, scale: .86,
          duration: animate ? .62 : 0,
          stagger: animate ? { each: .035, from: 'edges' } : 0,
          ease: 'power2.inOut',
          overwrite: true
        });
      }
    }
  }

  cards.forEach((card, index) => {
    card.addEventListener('click', () => selectCard(index));
    card.addEventListener('focus', () => selectCard(index));
    // Выбор только по нажатию или фокусу: прокрутка под неподвижным
    // курсором не должна неожиданно менять подпись на другое место.
  });

  if (toggle) {
    toggle.addEventListener('click', () => setFan(!opened));
  }

  selectCard(0);

  if (desktop() && !reduceMotion && window.gsap && window.ScrollTrigger) {
    window.gsap.registerPlugin(window.ScrollTrigger);
    section.classList.add('rg-fan-gsap');
    window.gsap.set(cards, { x: 0, y: 16, rotation: 0, scale: .86, autoAlpha: 0 });
    animation = window.ScrollTrigger.create({
      trigger: section,
      start: 'top 68%',
      once: true,
      onEnter: () => {
        if (animatedOnce) return;
        animatedOnce = true;
        setFan(true, true);
      }
    });
  } else {
    // CSS fan remains usable when CDN scripts are blocked or motion is reduced.
    const openStaticFan = () => {
      section.classList.add('is-open');
      opened = true;
      setToggleLabel();
    };
    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver((entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          openStaticFan();
          observer.disconnect();
        }
      }, { threshold: 0.18 });
      observer.observe(section);
    } else {
      openStaticFan();
    }
  }

  window.addEventListener('resize', () => {
    if (!desktop()) {
      section.classList.remove('is-collapsed');
      opened = true;
      setToggleLabel();
      if (window.gsap) window.gsap.set(cards, { clearProps: 'transform,opacity,visibility' });
    } else if (opened && window.gsap && animation) {
      const coords = positions();
      window.gsap.to(cards, {
        x: (i) => coords[i].x,
        y: (i) => coords[i].y,
        rotation: (i) => coords[i].rotation,
        duration: .25,
        overwrite: true
      });
    }
  }, { passive: true });
})();
