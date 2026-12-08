import * as THREE from 'three';
import { SVGLoader } from 'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/loaders/SVGLoader.js';

(() => {
  const stage = document.getElementById('journey-map-stage');
  const canvas = document.getElementById('russia-canvas');
  const fallback = document.getElementById('russia-map-fallback');
  const placeTitle = document.getElementById('atlas-place-title');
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
  let renderer, camera, scene, mapGroup;
  let frame = 0;

  function selectPlace(key) {
    const place = places[key];
    if (!place) return;
    activeKey = key;
    buttons.forEach((button) => {
      const active = button.dataset.place === key;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
    });
    if (placeTitle) placeTitle.textContent = place.name;
    if (placeCopy) placeCopy.textContent = `${place.region} · ${place.description}`;
    if (destinationInput) destinationInput.value = place.name;
    Object.entries(markers).forEach(([markerKey, marker]) => {
      const active = markerKey === key;
      marker.scale.setScalar(active ? 1.35 : 1);
      marker.material.color.set(active ? '#f06b46' : '#2457d6');
    });
  }

  buttons.forEach((button) => button.addEventListener('click', () => selectPlace(button.dataset.place)));

  function initScene() {
    const outline = document.querySelector('#russia-vector-source path')?.getAttribute('d');
    if (!outline) throw new Error('Russia outline is unavailable');

    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
    camera.position.set(0, 12.6, 6.8);
    camera.up.set(0, 0, -1);
    camera.lookAt(0, 0, 0);

    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;

    scene.add(new THREE.AmbientLight(0xffffff, 1.2));
    const keyLight = new THREE.DirectionalLight(0xffffff, 2.1);
    keyLight.position.set(-4, 10, 6);
    scene.add(keyLight);
    const fillLight = new THREE.DirectionalLight(0xb8d7ff, 0.65);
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
    const side = new THREE.MeshStandardMaterial({ color: '#244d58', roughness: 0.72, metalness: 0.02 });
    const top = new THREE.MeshStandardMaterial({ color: '#bdd0d1', roughness: 0.82, metalness: 0.0 });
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
      const line = new THREE.Line(lineGeometry, new THREE.LineBasicMaterial({ color: '#718e91', transparent: true, opacity: .55 }));
      mapGroup.add(line);
    });

    // A restrained route and six destination markers, positioned from the map's source coordinates.
    const routeKeys = ['saint-petersburg','moscow','kazan','altai','baikal','kamchatka'];
    const routePoints = routeKeys.map((key) => {
      const p = places[key];
      return new THREE.Vector3((p.x - 500) * .012, .19, -(p.y - 215) * .012);
    });
    const routeGeometry = new THREE.BufferGeometry().setFromPoints(routePoints);
    const route = new THREE.Line(routeGeometry, new THREE.LineBasicMaterial({ color: '#f06b46', transparent: true, opacity: .9 }));
    mapGroup.add(route);

    const markerGeometry = new THREE.SphereGeometry(.075, 18, 14);
    Object.entries(places).forEach(([key, p]) => {
      const material = new THREE.MeshStandardMaterial({ color: key === activeKey ? '#f06b46' : '#2457d6', roughness: .42, metalness: .02 });
      const marker = new THREE.Mesh(markerGeometry, material);
      marker.position.set((p.x - 500) * .012, .23, -(p.y - 215) * .012);
      markers[key] = marker;
      mapGroup.add(marker);
    });
    scene.add(mapGroup);

    function resize() {
      const rect = stage.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      renderer.setSize(rect.width, rect.height, false);
      camera.aspect = rect.width / rect.height;
      camera.fov = rect.width < 560 ? 38 : 34;
      camera.updateProjectionMatrix();
    }
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(stage);

    // No pointer tilt or scroll stretching: the relief stays stable while the selected place changes.
    const animate = () => {
      frame = requestAnimationFrame(animate);
      if (mapGroup) mapGroup.rotation.y = 0;
      renderer.render(scene, camera);
    };
    animate();
    stage.classList.add('is-live');
  }

  try {
    if (!('WebGLRenderingContext' in window)) throw new Error('WebGL is unavailable');
    initScene();
  } catch (error) {
    console.warn('3D map fallback enabled:', error);
    stage.classList.remove('is-live');
    if (renderer) renderer.dispose();
    if (frame) cancelAnimationFrame(frame);
  }

  selectPlace(activeKey);
})();
