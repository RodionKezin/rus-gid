(() => {
  const section = document.getElementById('rg-scroll-story');
  const stage = document.getElementById('rg-story-stage');
  if (!section || !stage) return;

  const scenes = Array.from(section.querySelectorAll('[data-story-scene]'));
  const steps = Array.from(section.querySelectorAll('[data-story-go]'));
  const status = document.getElementById('rg-story-status');
  const names = ['БАЙКАЛ', 'АЛТАЙ', 'КАМЧАТКА'];
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const desktop = () => window.matchMedia('(min-width: 761px)').matches;
  let timeline = null;
  let current = 0;
  let staticMode = false;

  function setActive(index) {
    current = Math.max(0, Math.min(scenes.length - 1, index));
    scenes.forEach((scene, i) => {
      // GSAP controls visibility on desktop; toggling the CSS active class here
      // would skip the in-progress clip-path wipe. The class is only for the
      // initial/static state, while aria-hidden and inert follow the current
      // chapter so keyboard and screen-reader users cannot reach hidden slides.
      const isCurrent = i === current;
      scene.setAttribute('aria-hidden', isCurrent ? 'false' : 'true');
      if (isCurrent) {
        scene.removeAttribute('inert');
      } else {
        scene.setAttribute('inert', '');
      }
    });
    document.body.classList.toggle('rg-story-theme-dark', current === 2 && !!timeline);
    steps.forEach((step, i) => {
      step.classList.toggle('is-active', i === current);
      if (i === current) step.setAttribute('aria-current', 'step');
      else step.removeAttribute('aria-current');
    });
    if (status) status.textContent = `${String(current + 1).padStart(2, '0')} / 03  ${names[current]}`;
  }

  function showStatic() {
    staticMode = true;
    section.classList.add('is-static');
    scenes.forEach((scene) => {
      scene.style.opacity = '1';
      scene.style.visibility = 'visible';
      scene.style.clipPath = 'none';
      scene.setAttribute('aria-hidden', 'false');
      scene.removeAttribute('inert');
    });
  }

  function initGsapStory() {
    if (!window.gsap || !window.ScrollTrigger || !desktop() || reduceMotion) {
      showStatic();
      return;
    }

    gsap.registerPlugin(ScrollTrigger);
    staticMode = false;
    section.classList.remove('is-static');
    document.body.classList.remove('rg-story-theme-dark');
    scenes.forEach((scene, i) => {
      if (i !== current) {
        scene.setAttribute('aria-hidden', 'true');
        scene.setAttribute('inert', '');
      }
    });

    // Set the initial stack explicitly; all scenes remain in the DOM for screen readers.
    gsap.set(scenes, { autoAlpha: 0, clipPath: 'inset(0% 0% 100% 0%)' });
    gsap.set(scenes[0], { autoAlpha: 1, clipPath: 'inset(0% 0% 0% 0%)' });

    timeline = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: section,
        start: 'top top+=76',
        end: () => `+=${Math.round(window.innerHeight * 2.05)}`,
        pin: stage,
        pinSpacing: true,
        scrub: 0.85,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        onUpdate(self) {
          const index = self.progress < 0.36 ? 0 : (self.progress < 0.81 ? 1 : 2);
          if (index !== current) setActive(index);
        },
        onLeave() { document.body.classList.remove('rg-story-theme-dark'); },
        onLeaveBack() { document.body.classList.remove('rg-story-theme-dark'); },
        onEnterBack() { document.body.classList.toggle('rg-story-theme-dark', current === 2); }
      }
    });

    // Each new image wipes upward into the previous scene. Copy and detail photo
    // move only a short distance so the effect remains legible and not nauseating.
    timeline.to(scenes[0], { autoAlpha: 0, duration: 0.18 }, 0.78);
    timeline.fromTo(scenes[1],
      { autoAlpha: 1, clipPath: 'inset(100% 0% 0% 0%)' },
      { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.42 }, 0.80
    );
    timeline.fromTo(scenes[1].querySelector('.rg-story-image-detail'),
      { y: 24, rotate: 5 }, { y: 0, rotate: 2.2, duration: 0.32 }, 0.94
    );
    timeline.to(scenes[1], { autoAlpha: 0, duration: 0.18 }, 1.78);
    timeline.fromTo(scenes[2],
      { autoAlpha: 1, clipPath: 'inset(100% 0% 0% 0%)' },
      { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.42 }, 1.80
    );
    timeline.fromTo(scenes[2].querySelector('.rg-story-image-detail'),
      { y: 24, rotate: -2 }, { y: 0, rotate: 2.2, duration: 0.32 }, 1.94
    );

    // Short travel for the title rather than large parallax or continuous wobble.
    scenes.forEach((scene) => {
      const copy = scene.querySelector('.rg-story-copy');
      const mainImage = scene.querySelector('.rg-story-image-main img');
      if (copy) gsap.set(copy, { y: 14 });
      if (mainImage) gsap.set(mainImage, { scale: 1.04 });
    });
    timeline.to(scenes[0].querySelector('.rg-story-copy'), { y: 0, duration: 0.45 }, 0.05);
    timeline.to(scenes[1].querySelector('.rg-story-copy'), { y: 0, duration: 0.35 }, 0.88);
    timeline.to(scenes[2].querySelector('.rg-story-copy'), { y: 0, duration: 0.35 }, 1.88);
    timeline.to(scenes[0].querySelector('.rg-story-image-main img'), { scale: 1, duration: 0.8 }, 0.08);
    timeline.to(scenes[1].querySelector('.rg-story-image-main img'), { scale: 1, duration: 0.75 }, 0.86);
    timeline.to(scenes[2].querySelector('.rg-story-image-main img'), { scale: 1, duration: 0.75 }, 1.86);

    ScrollTrigger.refresh();
  }

  // Chapter controls work both with the pinned GSAP version and the static fallback.
  steps.forEach((step) => {
    step.addEventListener('click', () => {
      const index = Number(step.dataset.storyGo);
      if (!Number.isFinite(index)) return;
      const trigger = timeline && timeline.scrollTrigger;
      if (trigger && !staticMode) {
        const progress = [0.02, 0.53, 0.96][index];
        const y = trigger.start + (trigger.end - trigger.start) * progress;
        window.scrollTo({ top: y, behavior: 'smooth' });
      } else if (scenes[index]) {
        scenes[index].scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
      }
    });
  });

  // Wait until the two deferred CDN libraries have had a chance to load.
  if (window.gsap && window.ScrollTrigger) {
    initGsapStory();
  } else {
    let attempts = 0;
    const waitForLibraries = window.setInterval(() => {
      attempts += 1;
      if (window.gsap && window.ScrollTrigger) {
        window.clearInterval(waitForLibraries);
        initGsapStory();
      } else if (attempts >= 30) {
        window.clearInterval(waitForLibraries);
        showStatic();
      }
    }, 100);
  }

  window.addEventListener('resize', () => {
    if (timeline && !desktop()) {
      timeline.scrollTrigger && timeline.scrollTrigger.kill(true);
      timeline.kill();
      timeline = null;
      showStatic();
    } else if (window.ScrollTrigger) {
      window.ScrollTrigger.refresh();
    }
  }, { passive: true });
})();
