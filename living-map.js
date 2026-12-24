/* A photographic illustration, independent of the 2GIS map and network APIs. */
(() => {
  const svg = document.getElementById('living-map-canvas');
  if (!svg) return;
  const windowCircle = document.getElementById('living-map-window-circle');
  const ring = document.getElementById('living-map-ring');
  const image = document.getElementById('living-map-image');
  const status = document.getElementById('living-map-status');
  const buttons = [...document.querySelectorAll('[data-living-place]')];
  const places = {
    baikal: { image: 'https://images.pexels.com/photos/33797089/pexels-photo-33797089.jpeg?auto=compress&cs=tinysrgb&w=1400', fallback: 'assets/photos/baikal-sychenko-preview.jpg', credit: 'Байкал · фото Константина Сыченко / Pexels' },
    altai: { image: 'https://images.pexels.com/photos/33805577/pexels-photo-33805577.jpeg?auto=compress&cs=tinysrgb&w=1400', credit: 'Республика Алтай · фото Alexander Popovkin / Pexels' },
    karelia: { image: 'https://images.pexels.com/photos/5563087/pexels-photo-5563087.jpeg?auto=compress&cs=tinysrgb&w=1400', credit: 'Карелия · фото Yaroslav Shuraev / Pexels' }
  };
  let x = 555, y = 290, request = 0;
  function move(nextX, nextY) {
    x = Math.max(0, Math.min(1000, nextX));
    y = Math.max(0, Math.min(440, nextY));
    for (const node of [windowCircle, ring]) {
      node.setAttribute('cx', x);
      node.setAttribute('cy', y);
    }
  }
  function fromPointer(event) {
    const matrix = svg.getScreenCTM();
    if (!matrix) return;
    const point = svg.createSVGPoint();
    point.x = event.clientX;
    point.y = event.clientY;
    const local = point.matrixTransform(matrix.inverse());
    move(local.x, local.y);
  }
  svg.addEventListener('pointerdown', fromPointer);
  svg.addEventListener('pointermove', event => {
    // Never capture touch: vertical gestures remain native page scrolling.
    if (event.pointerType !== 'touch' || event.buttons) fromPointer(event);
  });
  svg.addEventListener('keydown', event => {
    const delta = 30;
    const shifts = { ArrowLeft: [-delta, 0], ArrowRight: [delta, 0], ArrowUp: [0, -delta], ArrowDown: [0, delta] };
    if (!shifts[event.key]) return;
    event.preventDefault();
    move(x + shifts[event.key][0], y + shifts[event.key][1]);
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
