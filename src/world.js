import * as THREE from 'three';
import { createMaterials } from './materials.js';

function addDaylight(scene) {
  scene.fog = new THREE.Fog(0xaddfff, 6.4, 23);
  const sky = new THREE.SphereGeometry(60, 32, 64);
  const colors = [];
  const blue = new THREE.Color(0x328af5);
  for (let i = 0; i < sky.attributes.position.count; i++) {
    const y = sky.attributes.position.getY(i) / 60;
    const t = THREE.MathUtils.smoothstep(y, -0.06, 0.2);
    colors.push(...scene.fog.color.clone().lerp(blue, t).toArray());
  }
  sky.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  scene.add(new THREE.Mesh(sky, new THREE.MeshBasicMaterial({
    side: THREE.BackSide, vertexColors: true, fog: false, depthWrite: false,
  })));

  const sun = new THREE.DirectionalLight(0xfff1d8, 2.65);
  sun.position.set(6, 8, 2.5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1536, 1536);
  Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 0.5, far: 24 });
  sun.shadow.normalBias = 0.012;
  sun.shadow.bias = -0.00015;
  scene.add(new THREE.HemisphereLight(0xe2f4ff, 0xe8dacf, 1.55), sun);
}

export function createWorld(scene) {
  // Seed cố định giúp màu pixel và vị trí cỏ giống nhau sau mỗi lần tải lại.
  let seed = 82;
  function random() {
    seed = seed * 16807 % 2147483647;
    return seed / 2147483647;
  }
  const mats = createMaterials(random);
  addDaylight(scene);

  // Mặt đất nằm trên mặt phẳng XZ; trục Y hướng lên.
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(64, 64), mats.floor);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  // Gom các khối cùng vật liệu để vẽ bằng InstancedMesh, giảm số lệnh vẽ.
  const batches = new Map();
  function addBlock(material, x, y, z, width = 1, height = 1, depth = 1) {
    if (!batches.has(material)) batches.set(material, []);
    const matrix = new THREE.Matrix4().makeScale(width, height, depth).setPosition(x, y, z);
    batches.get(material).push(matrix);
  }
  function addTree(x, y, z, scale) {
    addBlock(mats.bark, x, y + 1.3 * scale, z, 0.8 * scale, 2.6 * scale, 0.8 * scale);
    for (let layer = 0; layer < 3; layer++) {
      const r = layer === 0 ? 2 : 1;
      for (let i = -r; i <= r; i++) {
        for (let j = -r; j <= r; j++) {
          if (Math.abs(i) + Math.abs(j) === 2 * r && layer !== 1) continue;
          addBlock(mats.leaves, x + i * scale, y + (3 + layer) * scale, z + j * scale,
            scale, scale, scale);
        }
      }
    }
  }
  addTree(-4.4, 0, -0.52, 0.79);
  addTree(3, 1, -7, 0.85);
  addTree(-7, 2, -7, 0.52);
  addTree(-2, 1, -10, 0.48);

  // Dựng các tầng đất phía sau, chừa khoảng trống cho nhân vật và cúp.
  for (let x = -13; x <= 8; x++) {
    for (let z = -14; z <= 5; z++) {
      const depth = -0.54 * x - 0.84 * z;
      const rise = depth - 5 + Math.sin(x * 0.75) * 1.4;
      const h = Math.min(2 + Math.round(Math.cos(x * 0.68)), Math.floor(rise * 0.25) + 1);
      for (let y = 0; y < h; y++) addBlock(mats.turf, x, y + 0.5, z);
    }
  }
  addBlock(mats.turf, -4, 0.5, -2);
  addBlock(mats.turf, -3, 0.5, -3);
  addBlock(mats.turf, -3, 0.5, -4);
  addBlock(mats.turf, -5, 1.5, -5);
  addBlock(mats.turf, -4, 1.5, -5);
  addBlock(mats.turf, 0, 0.5, -5);
  for (let x = 1; x <= 4; x++) {
    addBlock(mats.stone, x, 0.5, -3);
    addBlock(mats.turf, x, 1.5, -3);
    addBlock(x === 2 ? mats.ore : mats.stone, x, 0.5, -2);
  }
  addBlock(mats.stone, 3, 0.5, -1);
  addBlock(mats.turf, 4, 0.5, -1);

  function addFlower(x, z, color, y = 0) {
    addBlock(mats.stem, x, y + 0.16, z, 0.05, 0.32, 0.05);
    addBlock(mats.stem, x + 0.04, y + 0.12, z, 0.13, 0.05, 0.06);
    addBlock(color, x, y + 0.34, z, 0.18, 0.13, 0.18);
    addBlock(color, x, y + 0.36, z, 0.1, 0.18, 0.1);
  }
  addFlower(-1.65, 0.9, mats.red);
  addFlower(-2.5, 0.72, mats.yellow);
  addFlower(2.1, 0.22, mats.yellow);
  addFlower(-4, -2, mats.red, 1);
  addFlower(1.3, -3, mats.yellow, 2);
  for (let i = 0; i < 55; i++) {
    const x = random() * 9 - 5, z = random() * 6 - 3.5;
    if (Math.abs(x) < 1.65 && Math.abs(z) < 1.2) continue;
    if (x > 1.5 && x < 2.7 && z < 0.7) continue;
    for (let k = -1; k <= 1; k++) {
      const height = 0.08 + random() * 0.17;
      addBlock(mats.stem, x + k * 0.07, height / 2, z, 0.055, height, 0.055);
    }
  }

  // Mây gồm các hộp chữ nhật ghép lại.
  for (let i = -3; i <= 3; i++) {
    const x = -8 + i * 8, z = -21 - i * 4, y = 5.1 + (i % 2 === 0 ? 1.1 : -0.7);
    addBlock(mats.cloud, x, y, z, 6, 0.8, 2);
    addBlock(mats.cloud, x - 1, y, z + 2, 3, 0.8, 2);
    addBlock(mats.cloud, x + 2, y, z - 2, 2, 0.8, 2);
  }
  const cube = new THREE.BoxGeometry();
  let clouds;
  for (const [material, matrices] of batches) {
    const mesh = new THREE.InstancedMesh(cube, material, matrices.length);
    matrices.forEach((matrix, i) => mesh.setMatrixAt(i, matrix));
    if (material === mats.cloud) clouds = mesh;
    else mesh.castShadow = mesh.receiveShadow = true;
    scene.add(mesh);
  }
  return {
    mats,
    update(seconds) {
      clouds.position.x = 2.5 * Math.sin(seconds * 0.09);
    },
  };
}
