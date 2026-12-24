(async () => {
  const stage = document.getElementById('journey-map-stage');
  const canvas = document.getElementById('russia-canvas');
  const fallback = document.getElementById('russia-map-fallback');
  const placeTitle = document.getElementById('atlas-place-title');
  const placeRegion = document.getElementById('atlas-place-region');
  const placeCopy = document.getElementById('atlas-place-copy');
  const destinationInput = document.getElementById('destination');
  const buttons = [...document.querySelectorAll('.journey-destination')];
  if (!stage || !canvas || !fallback) return;

  const places = {
    'saint-petersburg': { name: 'Санкт-Петербург', region: 'Балтика', description: 'Каналы, мосты и северный свет', x: 62.6, y: 228.8 },
    'moscow': { name: 'Москва', region: 'Центр', description: 'Архитектура, музеи и городские маршруты', x: 105.3, y: 273.0 },
    'kazan': { name: 'Казань', region: 'Поволжье', description: 'Волга, татарская культура и старые улицы', x: 172.6, y: 272.5 },
    'altai': { name: 'Алтай', region: 'Южная Сибирь', description: 'Горные долины, перевалы и реки', x: 393.8, y: 331.0 },
    'baikal': { name: 'Байкал', region: 'Восточная Сибирь', description: 'Озеро между горными хребтами', x: 514.3, y: 297.0 },
    'kamchatka': { name: 'Камчатка', region: 'Дальний Восток', description: 'Вулканы, океан и термальные долины', x: 812.8, y: 302.3 }
  };

  let activeKey = 'baikal';
  let markers = {};
  let markerRings = {};
  let renderer, camera, scene, mapGroup;
  let raycaster, pointer;
  let resizeObserver;
  const markerTargets = [];
  let renderScene = () => {}; 

  function selectPlace(key, updateSearch = true) {
    const place = places[key];
    if (!place) return;
    activeKey = key;
    buttons.forEach((button) => {
      const active = button.dataset.place === key;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
    });
    if (placeTitle) placeTitle.textContent = place.name;
    if (placeRegion) placeRegion.textContent = place.region;
    if (placeCopy) placeCopy.textContent = place.description;
    if (destinationInput && updateSearch) destinationInput.value = place.name;
    Object.entries(markers).forEach(([markerKey, marker]) => {
      const active = markerKey === key;
      marker.scale.setScalar(active ? 1.35 : 1);
      marker.material.color.set(active ? '#a63d2a' : '#827967');
      if (markerRings[markerKey]) {
        markerRings[markerKey].material.color.set(active ? '#a63d2a' : '#b8aa91');
        markerRings[markerKey].material.opacity = active ? .95 : .5;
      }
    });
    renderScene();
  }

  buttons.forEach((button) => button.addEventListener('click', () => selectPlace(button.dataset.place)));

  async function initScene() {
    const THREE = await import('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js');
    const { SVGLoader } = await import('https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/loaders/SVGLoader.js');
    const outline = document.querySelector('#russia-vector-source path')?.getAttribute('d');
    if (!outline) throw new Error('Russia outline is unavailable');

    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
    camera.position.set(0, 10.8, 5.8);
    camera.up.set(0, 0, 1);
    camera.lookAt(0, 0, 0);

    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;

    scene.add(new THREE.AmbientLight(0xffffff, 1.2));
    const keyLight = new THREE.DirectionalLight(0xffffff, 2.1);
    keyLight.position.set(-4, 10, 6);
    scene.add(keyLight);
    const fillLight = new THREE.DirectionalLight(0xffe8d2, 0.65);
    fillLight.position.set(7, 5, -5);
    scene.add(fillLight);

    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 430"><path d="${outline}" fill="#fff" /></svg>`;
    const parsed = new SVGLoader().parse(svg);
    const shapes = parsed.paths.flatMap((path) => SVGLoader.createShapes(path));
    if (!shapes.length) throw new Error('Could not build the map geometry');

    mapGroup = new THREE.Group();
    const geometry = new THREE.ExtrudeGeometry(shapes, {
      depth: 13,
      bevelEnabled: true,
      bevelSegments: 3,
      steps: 1,
      bevelSize: 2.2,
      bevelThickness: 2.2,
      curveSegments: 8
    });
    geometry.computeVertexNormals();
    geometry.translate(-500, -215, 0);
    geometry.scale(0.012, 0.012, 0.012);
    const side = new THREE.MeshStandardMaterial({ color: '#827967', roughness: 0.72, metalness: 0.03 });
    const top = new THREE.MeshStandardMaterial({ color: '#c9bfac', roughness: 0.8, metalness: 0.01 });
    const land = new THREE.Mesh(geometry, [side, top]);
    land.rotation.x = -Math.PI / 2;
    land.position.y = 0;
    land.castShadow = true;
    land.receiveShadow = true;
    mapGroup.add(land);

    // Quiet relief lines: a few custom curves, not a decorative grid.
    const contours = [
      [[-5.0,-.45],[-3.5,-.15],[-1.8,-.42],[.0,-.08],[2.1,-.55],[4.3,-.15]],
      [[-4.6,.15],[-2.8,.48],[-.7,.2],[1.4,.57],[3.3,.22],[4.7,.48]],
      [[-2.9,-1.2],[-2.3,-.6],[-2.5,.0],[-1.8,.8],[-1.4,1.35]],
      [[.4,-1.45],[.9,-.72],[.7,.0],[1.5,.72],[2.15,1.38]],
      [[3.0,-1.25],[3.55,-.55],[3.25,.16],[3.7,.8],[4.05,1.28]]
    ];
    contours.forEach((coords, index) => {
      const points = coords.map(([x,z]) => new THREE.Vector3(x, .17 + index * .001, z));
      const curve = new THREE.CatmullRomCurve3(points);
      const lineGeometry = new THREE.BufferGeometry().setFromPoints(curve.getPoints(70));
      const line = new THREE.Line(lineGeometry, new THREE.LineBasicMaterial({ color: '#827967', transparent: true, opacity: .55 }));
      mapGroup.add(line);
    });

    // A restrained route and six destination markers, positioned from the map's source coordinates.
    const routeKeys = ['saint-petersburg','moscow','kazan','altai','baikal','kamchatka'];
    const routePoints = routeKeys.map((key) => {
      const p = places[key];
      return new THREE.Vector3((p.x - 500) * .012, .19, -(p.y - 215) * .012);
    });
    const routeGeometry = new THREE.BufferGeometry().setFromPoints(routePoints);
    const route = new THREE.Line(routeGeometry, new THREE.LineBasicMaterial({ color: '#a63d2a', transparent: true, opacity: .9 }));
    mapGroup.add(route);

    const markerGeometry = new THREE.SphereGeometry(.082, 20, 16);
    Object.entries(places).forEach(([key, p]) => {
      const material = new THREE.MeshStandardMaterial({ color: key === activeKey ? '#a63d2a' : '#827967', roughness: .38, metalness: .04, emissive: key === activeKey ? '#5c241b' : '#342f27', emissiveIntensity: .35 });
      const marker = new THREE.Mesh(markerGeometry, material);
      marker.position.set((p.x - 500) * .012, .23, -(p.y - 215) * .012);
      marker.userData.placeKey = key;
      markers[key] = marker;
      markerTargets.push(marker);
      mapGroup.add(marker);

      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(.125, .012, 7, 28),
        new THREE.MeshBasicMaterial({ color: key === activeKey ? '#a63d2a' : '#b8aa91', transparent: true, opacity: key === activeKey ? .95 : .5 })
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.set(marker.position.x, .205, marker.position.z);
      markerRings[key] = ring;
      mapGroup.add(ring);
    });
    scene.add(mapGroup);

    function resize() {
      const rect = stage.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      renderer.setSize(rect.width, rect.height, false);
      camera.aspect = rect.width / rect.height;
      camera.fov = rect.width < 900 ? 37 : 34;
      camera.updateProjectionMatrix();
      renderer.render(scene, camera);
    }
    resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(stage);

    raycaster = new THREE.Raycaster();
    pointer = new THREE.Vector2();
    function markerAt(event) {
      const rect = canvas.getBoundingClientRect();
      pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      return raycaster.intersectObjects(markerTargets, false)[0]?.object || null;
    }
    canvas.addEventListener('pointermove', (event) => {
      const marker = markerAt(event);
      canvas.style.cursor = marker ? 'pointer' : 'grab';
    });
    canvas.addEventListener('pointerleave', () => { canvas.style.cursor = 'grab'; });
    canvas.addEventListener('click', (event) => {
      const marker = markerAt(event);
      if (marker?.userData.placeKey) selectPlace(marker.userData.placeKey);
    });

    // The relief is intentionally stable: interaction changes the selected destination, not the map's orientation.
    renderScene = () => renderer.render(scene, camera);
    resize();
    stage.classList.add('is-live');
  }

  // Загружаем WebGL только когда пользователь раскрывает схему.
  const experiment = document.getElementById('journey-experiment');
  let sceneStarted = false;
  async function startScene() {
    if (sceneStarted || window.matchMedia('(max-width: 720px)').matches) return;
    sceneStarted = true;
    try {
      if (!('WebGLRenderingContext' in window)) throw new Error('WebGL is unavailable');
      await initScene();
    } catch (error) {
      console.warn('3D map fallback enabled:', error);
      stage.classList.remove('is-live');
      if (resizeObserver) resizeObserver.disconnect();
      if (renderer) renderer.dispose();
    }
  }
  if (experiment) {
    experiment.addEventListener('toggle', () => { if (experiment.open) startScene(); });
    if (experiment.open) startScene();
  } else {
    startScene();
  }
  // Кнопки работают также при недоступности WebGL или внешнего CDN.
  selectPlace(activeKey, false);
})();
