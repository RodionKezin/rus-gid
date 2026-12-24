(() => {
  const section = document.getElementById('rg-scroll-story');
  if (!section) return;

  // Chapters live in normal document flow. There is no pin, scroll hijacking,
  // animated stack or delayed layout change when an external library loads.
  const scenes = [...section.querySelectorAll('[data-story-scene]')];
  const steps = [...section.querySelectorAll('[data-story-go]')];
  const status = document.getElementById('rg-story-status');
  const names = ['БАЙКАЛ', 'АЛТАЙ', 'КАМЧАТКА'];
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let current = -1;

  function setActive(index) {
    if (index < 0 || index >= scenes.length || current === index) return;
    current = index;
    steps.forEach((step, i) => {
      step.classList.toggle('is-active', i === index);
      if (i === index) step.setAttribute('aria-current', 'step');
      else step.removeAttribute('aria-current');
    });
    if (status) status.textContent = `${String(index + 1).padStart(2, '0')} / 03  ${names[index]}`;
  }

  steps.forEach((step, index) => {
    step.addEventListener('click', () => {
      scenes[index]?.scrollIntoView({ behavior: motion.matches ? 'auto' : 'smooth', block: 'start' });
    });
  });

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(() => {
      // Read current geometry, not just changed entries: callbacks may contain
      // an outgoing and incoming chapter during rapid reverse scrolling.
      const center = window.innerHeight / 2;
      const visible = scenes.map((scene, index) => ({ index, rect: scene.getBoundingClientRect() }))
        .filter(({ rect }) => rect.bottom > 0 && rect.top < window.innerHeight)
        .sort((a, b) => Math.abs((a.rect.top + a.rect.bottom) / 2 - center) - Math.abs((b.rect.top + b.rect.bottom) / 2 - center))[0];
      if (visible) setActive(visible.index);
    }, { threshold: [0, 0.25, 0.5, 0.75, 1] });
    scenes.forEach(scene => observer.observe(scene));
  }
  setActive(0);
})();
