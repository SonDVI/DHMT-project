import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createMiner } from './models.js';
import { createWorld } from './world.js';

const CAMERA_FOV = 39;
const canvas = document.querySelector('canvas');
const context = canvas.getContext('webgl2', { antialias: true, alpha: false });

if (context) {
  startScene(context);
} else {
  const message = document.createElement('p');
  message.textContent = 'Cảnh này cần WebGL 2. Hãy bật tăng tốc đồ họa trong trình duyệt rồi mở lại trang.';
  canvas.replaceWith(message);
}

function createCamera() {
  const camera = new THREE.PerspectiveCamera(CAMERA_FOV, 1, 0.05, 100);
  camera.position.set(2.35, 1.93, 5.1);
  return camera;
}

function setupControls(camera) {
  const controls = new OrbitControls(camera, canvas);
  controls.target.set(0, 1.17, 0);
  controls.enablePan = false;
  controls.minDistance = 4;
  controls.maxDistance = 8;
  controls.minPolarAngle = 0.85;
  controls.maxPolarAngle = 1.56;
  controls.minAzimuthAngle = -0.22;
  controls.maxAzimuthAngle = 1.15;
  controls.update();
  controls.saveState();
  canvas.addEventListener('dblclick', () => controls.reset());
}

function setupResize(renderer, camera) {
  function resize() {
    const { clientWidth: width, clientHeight: height } = canvas;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;

    // Nới góc nhìn khi màn hình hẹp để vẫn thấy cả Steve và tảng đá.
    const halfFov = CAMERA_FOV * Math.PI / 360;
    const portraitScale = Math.min(1, camera.aspect / 0.75);
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(halfFov) / portraitScale));
    camera.updateProjectionMatrix();
  }

  resize();
  window.addEventListener('resize', resize);
}

function startAnimation(renderer, scene, camera, world, miner) {
  let paused = false;
  let seconds = 0;
  let lastTime = performance.now();

  window.addEventListener('keydown', event => {
    if (event.code === 'Space') {
      event.preventDefault();
      if (!event.repeat) paused = !paused;
    }
  });

  renderer.setAnimationLoop(now => {
    // Giới hạn bước thời gian để cảnh không nhảy đột ngột khi quay lại tab.
    const deltaSeconds = THREE.MathUtils.clamp((now - lastTime) / 1000, 0, 0.1);
    if (!paused) seconds += deltaSeconds;
    lastTime = now;

    world.update(seconds);
    miner.update(seconds);
    renderer.render(scene, camera);
  });
}

function startScene(context) {
  // 1. Bộ vẽ và cảnh 3D.
  const renderer = new THREE.WebGLRenderer({ canvas, context });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();

  // 2. Phong cảnh, vật liệu và nhân vật được dựng trực tiếp bằng JavaScript.
  const world = createWorld(scene);
  const miner = createMiner(scene, world.mats);

  // 3. Camera, thao tác chuột, kích thước màn hình và vòng lặp vẽ.
  const camera = createCamera();
  setupControls(camera);
  setupResize(renderer, camera);
  startAnimation(renderer, scene, camera, world, miner);
}
