/* Progressive home-page motion: no content is hidden while JS loads. */
(() => {
  if (!('IntersectionObserver' in window) || !Element.prototype.animate) return;
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  const targets = document.querySelectorAll([
    '.map-preview-heading', '.rg-reel-heading', '.rg-fan-heading',
    '#cities .section-head', '#ideas .section-head', '#routes .section-head',
    '#city-grid .city-card', '.mood-card', '#routes .route-card',
    '.guide-copy', '.guide-photo', '.newsletter'
  ].join(','));
  const active = new Map();
  const entered = new WeakSet();

  function cancel(element) {
    const animations = active.get(element);
    if (!animations) return;
    animations.forEach(animation => animation.cancel());
    active.delete(element);
  }

  function reveal(element) {
    if (preference.matches || element.contains(document.activeElement)) return;
    cancel(element);
    const mobile = matchMedia('(max-width: 700px)').matches;
    const siblings = element.parentElement ? [...element.parentElement.children].filter(node => node.matches('.city-card, .mood-card, .route-card')) : [];
    const index = Math.max(0, siblings.indexOf(element));
    const delay = Math.min(index % (mobile ? 2 : 3) * 90, 180);
    // Keep interactive containers stationary: a moving card can move a button
    // between pointer down and click. Animate only their non-interactive copy.
    const timing = { duration: mobile ? 620 : 850, delay, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' };
    const animations = [element.animate([{ opacity: .78 }, { opacity: 1 }], timing)];
    element.querySelectorAll('h2, h3, .city-meta, .mood-icon, .route-top').forEach((copy, i) => {
      animations.push(copy.animate([
        { translate: `0 ${mobile ? 18 : 34}px`, opacity: .72 },
        { translate: '0 0', opacity: 1 }
      ], { ...timing, delay: delay + Math.min(i * 55, 110) }));
    });
    const image = element.matches('.guide-photo') ? element : element.querySelector(':scope > img, :scope > .route-image > img');
    if (image) animations.push(image.animate([
      { clipPath: 'inset(10% 0 10% 0)' },
      { clipPath: 'inset(0 0 0 0)' }
    ], { duration: mobile ? 700 : 1050, delay, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' }));
    active.set(element, animations);
    requestAnimationFrame(() => { if (preference.matches) cancel(element); });
    Promise.allSettled(animations.map(animation => animation.finished)).then(() => {
      if (active.get(element) === animations) active.delete(element);
    });
  }

  const observer = new IntersectionObserver(entries => {
    entries.forEach(({ target, isIntersecting, intersectionRatio }) => {
      if (!isIntersecting) {
        entered.delete(target);
        cancel(target);
      } else if (intersectionRatio >= .1 && !entered.has(target)) {
        entered.add(target);
        reveal(target);
      }
    });
  }, { threshold: [0, .1] });
  targets.forEach(element => observer.observe(element));
  // Never leave focused controls in a delayed or moving container.
  document.addEventListener('focusin', event => {
    for (const element of active.keys()) if (element.contains(event.target)) cancel(element);
  });
  preference.addEventListener('change', () => {
    if (preference.matches) [...active.keys()].forEach(cancel);
  });
})();
