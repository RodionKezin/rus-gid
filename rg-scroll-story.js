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
  // Each chapter animates independently as it enters the viewport. Nothing is
  // pinned or hidden until JS starts, and exiting chapters never remain stacked.
  if ('IntersectionObserver' in window && typeof Element.prototype.animate === 'function') {
    const inView = new WeakSet();
    const running = new Map();
    function cancelScene(scene) {
      const animations = running.get(scene) || [];
      animations.forEach(animation => animation.cancel());
      running.delete(scene);
    }
    function reveal(scene) {
      if (motion.matches || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      cancelScene(scene);
      const animations = [];
      const image = scene.querySelector('.rg-story-image-main');
      const detail = scene.querySelector('.rg-story-image-detail');
      if (image) animations.push(image.animate([
        { opacity: .65, clipPath: 'inset(8% 0 8% 0)' },
        { opacity: 1, clipPath: 'inset(0 0 0 0)' }
      ], { duration: 820, easing: 'cubic-bezier(.22,.7,.22,1)', fill: 'backwards' }));
      if (detail) animations.push(detail.animate([
        { opacity: .6, translate: '0 18px' }, { opacity: 1, translate: '0 0' }
      ], { duration: 760, delay: 100, easing: 'cubic-bezier(.22,.7,.22,1)', fill: 'backwards' }));
      scene.querySelectorAll('.rg-story-overline, .rg-story-copy h2, .rg-story-description, .rg-story-link').forEach((item, index) => {
        const targetOpacity = index === 2 ? .8 : 1;
        animations.push(item.animate([
          { opacity: targetOpacity * .68, translate: '0 20px' }, { opacity: targetOpacity, translate: '0 0' }
        ], { duration: 650, delay: 80 + index * 85, easing: 'cubic-bezier(.22,.7,.22,1)', fill: 'backwards' }));
      });
      running.set(scene, animations);
      // A preference change may land between the observer callback and paint.
      requestAnimationFrame(() => {
        if (motion.matches || window.matchMedia('(prefers-reduced-motion: reduce)').matches) cancelScene(scene);
      });
      Promise.allSettled(animations.map(animation => animation.finished)).then(() => {
        if (running.get(scene) === animations) running.delete(scene);
      });
    }
    const revealObserver = new IntersectionObserver((entries) => {
      entries.forEach(({ target, isIntersecting, intersectionRatio }) => {
        if (!isIntersecting) {
          inView.delete(target);
          cancelScene(target);
        } else if (intersectionRatio >= .12 && !inView.has(target)) {
          inView.add(target);
          reveal(target);
        }
      });
    }, { threshold: [0, .12] });
    scenes.forEach(scene => revealObserver.observe(scene));
    motion.addEventListener('change', () => {
      if (motion.matches) [...running.keys()].forEach(cancelScene);
    });
  }
  setActive(0);
})();
