import * as THREE from 'three';

// Vẽ texture từng pixel trong JavaScript, không tải ảnh hoặc mô hình JSON.
function createPixelMaterial(width, height, paint) {
  const bytes = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const rgb = paint(x, y);
      const red = (rgb >> 16) & 255;
      const green = (rgb >> 8) & 255;
      const blue = rgb & 255;
      // Mỗi pixel gồm 4 byte RGBA. Đảo hàng vì texture có gốc ở phía dưới.
      const offset = ((height - y - 1) * width + x) * 4;
      bytes.set([red, green, blue, 255], offset);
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

export function createMaterials(random) {
  const pick = colors => colors[Math.floor(random() * colors.length)];
  const tile = (colors, width = 16, height = width) =>
    createPixelMaterial(width, height, () => pick(colors));
  const solid = color => new THREE.MeshLambertMaterial({ color });
  const skin = [0xc87b54, 0xc57954, 0xd08761, 0xc47952, 0xd68257];
  const hair = [0x342017, 0x41291b, 0x382419, 0x492e1d];
  const shirt = [0x00b6bb, 0x04c1c0, 0x02babc, 0x04b4b7];
  // Mỗi ký tự là một pixel: h = tóc, s = da; các ký tự khác tra trong palette.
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
  const front = createPixelMaterial(8, 8, (x, y) => {
    const key = face[y][x];
    return palette[key] ?? pick(key === 'h' ? hair : skin);
  });
  const side = flip => createPixelMaterial(8, 8, (x, y) => {
    const u = flip ? 7 - x : x;
    const isHair = y < 3 || (u < 3 && y < 7) || (u < 6 && y < 5);
    return pick(isHair ? hair : skin);
  });
  const dark = tile(hair, 8);
  const neck = tile(skin, 8);
  const collar = createPixelMaterial(8, 12, (x, y) =>
    pick(y < 2 && x >= 2 + y && x < 6 - y ? skin : shirt));
  const cloth = tile(shirt, 8, 12);
  const stone = [0x93959d, 0x81858c, 0x969ba1, 0x8c9097, 0xa3a6ab, 0x898d95];
  const grass = [0x72ba3a, 0x7ac13b, 0x85c641, 0x74bc36, 0x8ac746];
  const dirt = [0x865539, 0x9d6644, 0xb67c53, 0x805337, 0x996443, 0xa5704e];
  const edge = createPixelMaterial(16, 16, (x, y) => pick(y < 3 + random() * 3 ? grass : dirt));
  const floor = tile(grass, 64);
  floor.map.wrapS = floor.map.wrapT = THREE.RepeatWrapping;
  floor.map.repeat.set(16, 16);
  return {
    // Thứ tự 6 mặt của BoxGeometry: +X, -X, +Y, -Y, +Z, -Z.
    head: [front, dark, dark, neck, side(false), side(true)],
    shirt: [collar, cloth, cloth, cloth, cloth, cloth],
    sleeve: tile(shirt, 4), skin: tile(skin, 4, 8),
    pants: tile([0x42409c, 0x4541a3, 0x39398e, 0x3b3b99], 4, 10),
    boots: tile([0x414257, 0x48475a, 0x373744], 4, 2),
    wood: tile([0xaa6b32, 0xcd904b, 0xab7034], 2),
    woodDark: solid(0x53331f), iron: solid(0xe5f3fa), ironDark: solid(0x354253),
    stone: tile(stone), floor,
    turf: [edge, edge, tile(grass), tile(dirt), edge, edge],
    bark: createPixelMaterial(16, 16, x => pick(x % 3 ? [0x815635, 0x744825] : [0x593718, 0x654022])),
    leaves: tile([0x428b27, 0x529f2f, 0x347723, 0x337425, 0x398628, 0x549f33]),
    ore: createPixelMaterial(16, 16, (x, y) => {
      const vein = (x + 3 * Math.floor(y / 5)) % 7 < 3 && y % 5 < 3;
      return pick(vein && random() > 0.28 ? [0x343541, 0x484852, 0x272837] : stone);
    }),
    stem: solid(0x4f962e), red: solid(0xf33826), yellow: solid(0xffca24),
    cloud: new THREE.MeshLambertMaterial({ color: 0xf7fbff, emissive: 0x9facbb, fog: false }),
  };
}

