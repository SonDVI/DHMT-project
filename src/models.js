import * as THREE from 'three';

const cube = new THREE.BoxGeometry();
const period = 1.2, impact = 0.76;
const lean = 0.16;
const shoulder = 0.625;
// At contact the arm and handle are horizontal, with the bottom tooth at y = 1.
const pixel = (0.75 + shoulder * Math.cos(lean) - 1) / 6.5;

function joint(parent, name, x, y, z) {
  const node = new THREE.Group();
  node.name = name;
  node.position.set(x, y, z);
  parent.add(node);
  return node;
}

function box(parent, mat, x, y, z, w, h, d, name = '') {
  const mesh = new THREE.Mesh(cube, mat);
  mesh.name = name;
  mesh.position.set(x, y, z);
  mesh.scale.set(w, h, d);
  mesh.castShadow = mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function pickaxe(arm, mats) {
  const tool = joint(arm, 'Pickaxe', 0, -0.55, 0);
  tool.scale.setScalar(pixel);
  box(tool, mats.woodDark, 4.5, 0, 0, 18, 2.5, 1.8);
  box(tool, mats.wood, 4.5, 0, 0, 17, 1.4, 1.85);
  // Each row is mirrored across the handle. The iron sits proud of its rim.
  for (let y = -6; y <= 6; y++) {
    const x = [12, 12, 12, 11, 10, 9, 8][Math.abs(y)];
    const width = Math.abs(y) === 6 ? 2 : 3;
    box(tool, mats.ironDark, x + width / 2, y, 0, width, 1, 2);
    if (width === 3) box(tool, mats.iron, x + 1.35, y, 0, 1.7, 1, 2.08);
  }
  const tip = joint(tool, 'Tip', 9, -6.5, 0);
  return { tool, tip };
}

function cracks(stage) {
  // A tiny alpha mask keeps the two stages readable on the stone texture.
  const rows = [
    '  1         2', '   1       2', '   1      2', '    11    2   22',
    '      1  2  22', '       12 22', '   222 112', '222   2111',
    '      11  11', '    11   2  1', '   1     2   111', '  1       2',
    '  1      2', ' 2        2', '2         2', '          2',
  ];
  const bytes = new Uint8Array(16 * 16 * 4);
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      if (row[x] !== ' ' && Number(row[x]) <= stage) bytes[4 * (16 * y + x) + 3] = 255;
    }
  });
  const map = new THREE.DataTexture(bytes, 16, 16);
  map.needsUpdate = true;
  return new THREE.MeshBasicMaterial({ map, transparent: true, opacity: 0.68, depthWrite: false });
}

export function createMiner(scene, mats) {
  const steve = joint(scene, 'Steve', -0.7, 0, 0);
  const torso = joint(steve, 'Hips', 0, 0.75, 0);
  box(torso, mats.shirt, 0, 0.375, 0, 0.25, 0.75, 0.5);
  const neck = joint(torso, 'Neck', 0, 0.75, 0);
  box(neck, mats.head, 0, 0.25, 0, 0.5, 0.5, 0.5, 'Head');

  function limb(side, sign) {
    const x = -sign * 0.052, z = sign * 0.126;
    box(steve, mats.pants, x, 0.45, z, 0.25, 0.6, 0.25);
    box(steve, mats.boots, x + 0.012, 0.075, z, 0.274, 0.15, 0.25, side + 'Boot');
    const arm = joint(torso, side + 'Arm', 0, shoulder, sign * 0.384);
    box(arm, mats.sleeve, 0, 0, 0, 0.268, 0.25, 0.268);
    box(arm, mats.skin, 0, -0.375, 0, 0.25, 0.5, 0.25);
    return arm;
  }
  const left = limb('Left', -1), right = limb('Right', 1);
  const { tool, tip } = pickaxe(left, mats);
  const rock = box(scene, mats.stone, 0.7, 0.5, -0.1, 1, 1, 1, 'Rock');
  const masks = [cracks(1), cracks(2)];
  const damage = box(rock, masks[0], 0, 0, 0, 1.002, 1.002, 1.002);
  damage.castShadow = false;
  const chips = Array.from({ length: 18 }, () => box(scene, mats.stone, 0, 0, 0, 1, 1, 1));

  function update(seconds) {
    // Count from the last strike so scrubbing or pausing needs no stored state.
    const elapsed = seconds - impact;
    const hits = Math.floor(elapsed / period + 1e-9);
    const strike = hits % 3;
    const age = Math.max(0, elapsed - hits * period);
    const lift = THREE.MathUtils.smoothstep(age, 0.03, 0.81);
    const swing = Math.max(0, (age - 0.81) / (period - 0.81));
    const up = lift * (1 - swing * swing);
    torso.rotation.z = -lean + 0.21 * up;
    neck.rotation.set(0, -0.28, -0.22 + 0.12 * up, 'YZX');
    right.rotation.z = -0.42 + 0.72 * up;
    left.rotation.set(0, -0.14 * up, Math.PI / 2 + lean + 0.48 * up, 'YZX');
    tool.rotation.z = 1.25 * up - left.rotation.z - torso.rotation.z;

    const broken = strike === 2 && age > 0.025;
    const size = broken ? THREE.MathUtils.smoothstep(age, 0.60, 0.85) : 1;
    rock.visible = size > 0;
    rock.scale.setScalar(size);
    rock.position.y = size / 2;
    damage.visible = strike === 0 || strike === 1;
    damage.material = strike === 1 ? masks[1] : masks[0];

    chips.forEach((chip, i) => {
      const angle = i * 2.4;
      const life = age / (broken ? 0.6 : 0.42);
      chip.visible = hits >= 0 && life > 0 && life < 1 && (broken || i < 7);
      if (!chip.visible) return;
      const radius = (broken ? 0.82 : 0.52) * life;
      const scale = (broken ? 0.15 : 0.05) * (1 + (i % 4) / 4) * (1 - life * life);
      chip.scale.setScalar(scale);
      chip.position.set(
        (broken ? rock.position.x : 0.46) + radius * Math.cos(angle),
        (1 - life) * (1 + (1.7 + i % 4) * life),
        (broken ? rock.position.z : left.position.z) + radius * Math.sin(angle),
      );
      chip.rotation.set(angle, life * 6, angle + life * 4);
    });
  }

  update(0);
  return { update, steve, rock, tip, period, impact };
}
