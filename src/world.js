import * as THREE from 'three';

// Pixel coordinates start at the upper left, like the hand-drawn face below.
function pixels(width, height, paint) {
  const bytes = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const rgb = paint(x, y);
      bytes.set([rgb >> 16, rgb >> 8, rgb, 255], ((height - y - 1) * width + x) * 4);
    }
  }
  const map = new THREE.DataTexture(bytes, width, height);
  map.colorSpace = THREE.SRGBColorSpace;
  map.magFilter = THREE.NearestFilter;
  map.minFilter = THREE.NearestMipmapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  return new THREE.MeshLambertMaterial({ map });
}

function materials(random) {
  const pick = colors => colors[Math.floor(random() * colors.length)];
  const tile = (colors, w = 16, h = w) => pixels(w, h, () => pick(colors));
  const solid = color => new THREE.MeshLambertMaterial({ color });
  const skin = [0xc87b54, 0xc57954, 0xd08761, 0xc47952, 0xd68257];
  const hair = [0x342017, 0x41291b, 0x382419, 0x492e1d];
  const shirt = [0x00b6bb, 0x04c1c0, 0x02babc, 0x04b4b7];
  const face = [
    'hhhhhhhh',
    'hhhhhhhh',
    'hssssssh',
    'sssssSss',
    'swpsspws',
    'sssnNsss',
    'ssbrrbss',
    'ssbbbbss',
  ];
  const palette = { w: 0xfff9ef, p: 0x5148a6, S: 0xb9704e, n: 0xa35234,
    N: 0x964c32, b: 0x49291e, r: 0x7c3f2a };
  const front = pixels(8, 8, (x, y) => {
    const key = face[y][x];
    return palette[key] ?? pick(key === 'h' ? hair : skin);
  });
  const side = flip => pixels(8, 8, (x, y) => {
    const u = flip ? 7 - x : x;
    return pick(y < 3 || u < 3 && y < 7 || u < 6 && y < 5 ? hair : skin);
  });
  const dark = tile(hair, 8);
  const neck = tile(skin, 8);
  const collar = pixels(8, 12, (x, y) =>
    pick(y < 2 && x >= 2 + y && x < 6 - y ? skin : shirt));
  const cloth = tile(shirt, 8, 12);
  const stone = [0x93959d, 0x81858c, 0x969ba1, 0x8c9097, 0xa3a6ab, 0x898d95];
  const grass = [0x72ba3a, 0x7ac13b, 0x85c641, 0x74bc36, 0x8ac746];
  const dirt = [0x865539, 0x9d6644, 0xb67c53, 0x805337, 0x996443, 0xa5704e];
  const edge = pixels(16, 16, (x, y) => pick(y < 3 + random() * 3 ? grass : dirt));
  const floor = tile(grass, 64);
  floor.map.wrapS = floor.map.wrapT = THREE.RepeatWrapping;
  floor.map.repeat.set(16, 16);
  return {
    // BoxGeometry face order: +X, -X, +Y, -Y, +Z, -Z.
    head: [front, dark, dark, neck, side(false), side(true)],
    shirt: [collar, cloth, cloth, cloth, cloth, cloth],
    sleeve: tile(shirt, 4), skin: tile(skin, 4, 8),
    pants: tile([0x42409c, 0x4541a3, 0x39398e, 0x3b3b99], 4, 10),
    boots: tile([0x414257, 0x48475a, 0x373744], 4, 2),
    wood: tile([0xaa6b32, 0xcd904b, 0xab7034], 2),
    woodDark: solid(0x53331f), iron: solid(0xe5f3fa), ironDark: solid(0x354253),
    stone: tile(stone), floor,
    turf: [edge, edge, tile(grass), tile(dirt), edge, edge],
    bark: pixels(16, 16, x => pick(x % 3 ? [0x815635, 0x744825] : [0x593718, 0x654022])),
    leaves: tile([0x428b27, 0x529f2f, 0x347723, 0x337425, 0x398628, 0x549f33]),
    ore: pixels(16, 16, (x, y) => {
      const vein = (x + 3 * Math.floor(y / 5)) % 7 < 3 && y % 5 < 3;
      return pick(vein && random() > 0.28 ? [0x343541, 0x484852, 0x272837] : stone);
    }),
    stem: solid(0x4f962e), red: solid(0xf33826), yellow: solid(0xffca24),
    cloud: new THREE.MeshLambertMaterial({ color: 0xf7fbff, emissive: 0x9facbb, fog: false }),
  };
}

function daylight(scene) {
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
  // Fixed seed so refreshing keeps the same textures and foliage.
  let seed = 82;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const mats = materials(random);
  daylight(scene);

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(64, 64), mats.floor);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  // Group all static cubes by material to draw each batch in one call.
  const batches = new Map();
  function box(material, x, y, z, w = 1, h = 1, d = 1) {
    if (!batches.has(material)) batches.set(material, []);
    const matrix = new THREE.Matrix4().makeScale(w, h, d).setPosition(x, y, z);
    batches.get(material).push(matrix);
  }
  function tree(x, y, z, scale) {
    box(mats.bark, x, y + 1.3 * scale, z, 0.8 * scale, 2.6 * scale, 0.8 * scale);
    for (let layer = 0; layer < 3; layer++) {
      const r = layer === 0 ? 2 : 1;
      for (let i = -r; i <= r; i++) {
        for (let j = -r; j <= r; j++) {
          if (Math.abs(i) + Math.abs(j) === 2 * r && layer !== 1) continue;
          box(mats.leaves, x + i * scale, y + (3 + layer) * scale, z + j * scale,
            scale, scale, scale);
        }
      }
    }
  }
  tree(-4.4, 0, -0.52, 0.79);
  tree(3, 1, -7, 0.85);
  tree(-7, 2, -7, 0.52);
  tree(-2, 1, -10, 0.48);

  // Low ledges frame the miner. Keep the swing and the foreground clear.
  for (let x = -13; x <= 8; x++) {
    for (let z = -14; z <= 5; z++) {
      const depth = -0.54 * x - 0.84 * z;
      const rise = depth - 5 + Math.sin(x * 0.75) * 1.4;
      const h = Math.min(2 + Math.round(Math.cos(x * 0.68)), Math.floor(rise * 0.25) + 1);
      for (let y = 0; y < h; y++) box(mats.turf, x, y + 0.5, z);
    }
  }
  box(mats.turf, -4, 0.5, -2);
  box(mats.turf, -3, 0.5, -3);
  box(mats.turf, -3, 0.5, -4);
  box(mats.turf, -5, 1.5, -5);
  box(mats.turf, -4, 1.5, -5);
  box(mats.turf, 0, 0.5, -5);
  for (let x = 1; x <= 4; x++) {
    box(mats.stone, x, 0.5, -3);
    box(mats.turf, x, 1.5, -3);
    box(x === 2 ? mats.ore : mats.stone, x, 0.5, -2);
  }
  box(mats.stone, 3, 0.5, -1);
  box(mats.turf, 4, 0.5, -1);

  function flower(x, z, color, y = 0) {
    box(mats.stem, x, y + 0.16, z, 0.05, 0.32, 0.05);
    box(mats.stem, x + 0.04, y + 0.12, z, 0.13, 0.05, 0.06);
    box(color, x, y + 0.34, z, 0.18, 0.13, 0.18);
    box(color, x, y + 0.36, z, 0.1, 0.18, 0.1);
  }
  flower(-1.65, 0.9, mats.red);
  flower(-2.5, 0.72, mats.yellow);
  flower(2.1, 0.22, mats.yellow);
  flower(-4, -2, mats.red, 1);
  flower(1.3, -3, mats.yellow, 2);
  for (let i = 0; i < 55; i++) {
    const x = random() * 9 - 5, z = random() * 6 - 3.5;
    if (Math.abs(x) < 1.65 && Math.abs(z) < 1.2) continue;
    if (x > 1.5 && x < 2.7 && z < 0.7) continue;
    for (let k = -1; k <= 1; k++) {
      const height = 0.08 + random() * 0.17;
      box(mats.stem, x + k * 0.07, height / 2, z, 0.055, height, 0.055);
    }
  }

  for (let i = -3; i <= 3; i++) {
    const x = -8 + i * 8, z = -21 - i * 4, y = 5.1 + (i % 2 === 0 ? 1.1 : -0.7);
    box(mats.cloud, x, y, z, 6, 0.8, 2);
    box(mats.cloud, x - 1, y, z + 2, 3, 0.8, 2);
    box(mats.cloud, x + 2, y, z - 2, 2, 0.8, 2);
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
