/* A photographic illustration, independent of the 2GIS map and network APIs. */
(() => {
  const trigger = document.getElementById('living-map-trigger');
  if (!trigger) return;
  const stage = trigger.closest('.living-map-stage');
  const image = document.getElementById('living-map-image');
  const status = document.getElementById('living-map-status');
  const buttons = [...document.querySelectorAll('[data-living-place]')];
  const places = {
    baikal: { image: 'https://images.pexels.com/photos/33797089/pexels-photo-33797089.jpeg?auto=compress&cs=tinysrgb&w=1400', fallback: 'assets/photos/baikal-sychenko-preview.jpg', credit: 'Байкал · фото Константина Сыченко / Pexels' },
    altai: { image: 'https://images.pexels.com/photos/33805577/pexels-photo-33805577.jpeg?auto=compress&cs=tinysrgb&w=1400', credit: 'Республика Алтай · фото Alexander Popovkin / Pexels' },
    karelia: { image: 'https://images.pexels.com/photos/5563087/pexels-photo-5563087.jpeg?auto=compress&cs=tinysrgb&w=1400', credit: 'Карелия · фото Yaroslav Shuraev / Pexels' }
  };
  let request = 0;
  trigger.disabled = false;
  stage.classList.add('is-ready');
  requestAnimationFrame(() => requestAnimationFrame(() => stage.classList.add('is-motion-ready')));
  trigger.addEventListener('click', () => {
    trigger.setAttribute('aria-pressed', String(trigger.getAttribute('aria-pressed') !== 'true'));
  });
  buttons.forEach(button => {
    button.disabled = false;
    button.addEventListener('click', () => {
      const place = places[button.dataset.livingPlace];
      if (!place) return;
      const currentRequest = ++request;
      status.textContent = 'Загружаем фотографию…';
      const photo = new Image();
      photo.onload = () => {
        if (currentRequest !== request) return;
        image.setAttribute('href', photo.src);
        buttons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
        status.textContent = place.credit;
      };
      let usingFallback = false;
      photo.onerror = () => {
        if (currentRequest !== request) return;
        if (place.fallback && !usingFallback) {
          usingFallback = true;
          photo.src = place.fallback;
        } else status.textContent = 'Не удалось загрузить фотографию. Попробуйте ещё раз или выберите другое направление.';
      };
      photo.src = place.image;
    });
  });
  // Use a larger photograph when it is available, preserving the local image offline.
  const enhanced = new Image();
  enhanced.onload = () => { if (request === 0) image.setAttribute('href', enhanced.src); };
  enhanced.src = places.baikal.image;
})();
