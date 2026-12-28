import * as THREE from 'three';

const cubeGeometry = new THREE.BoxGeometry();
const SWING_PERIOD = 1.2; // Số giây của một nhịp đào.
const IMPACT_TIME = 0.76; // Thời điểm cúp chạm đá trong nhịp đầu tiên.
const BODY_LEAN = 0.16;
const SHOULDER_HEIGHT = 0.625;
// Chọn kích thước pixel của cúp để răng dưới chạm đúng mặt đá tại y = 1.
const PICKAXE_PIXEL_SIZE = (0.75 + SHOULDER_HEIGHT * Math.cos(BODY_LEAN) - 1) / 6.5;

// Group đóng vai trò khớp: khi cha xoay, các bộ phận con xoay theo.
function createJoint(parent, name, x, y, z) {
  const node = new THREE.Group();
  node.name = name;
  node.position.set(x, y, z);
  parent.add(node);
  return node;
}

// Vị trí (x, y, z) là tâm khối; kích thước là (width, height, depth).
function createBox(parent, material, x, y, z, width, height, depth, name = '') {
  const mesh = new THREE.Mesh(cubeGeometry, material);
  mesh.name = name;
  mesh.position.set(x, y, z);
  mesh.scale.set(width, height, depth);
  mesh.castShadow = mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function createPickaxe(arm, materials) {
  const tool = createJoint(arm, 'Pickaxe', 0, -0.55, 0);
  tool.scale.setScalar(PICKAXE_PIXEL_SIZE);
  createBox(tool, materials.woodDark, 4.5, 0, 0, 18, 2.5, 1.8);
  createBox(tool, materials.wood, 4.5, 0, 0, 17, 1.4, 1.85);
  // Ghép từng hàng lưỡi cúp đối xứng qua cán; phần sắt sáng nhô khỏi viền.
  for (let y = -6; y <= 6; y++) {
    const x = [12, 12, 12, 11, 10, 9, 8][Math.abs(y)];
    const width = Math.abs(y) === 6 ? 2 : 3;
    createBox(tool, materials.ironDark, x + width / 2, y, 0, width, 1, 2);
    if (width === 3) createBox(tool, materials.iron, x + 1.35, y, 0, 1.7, 1, 2.08);
  }
  const tip = createJoint(tool, 'Tip', 9, -6.5, 0);
  return { tool, tip };
}

function createCrackMaterial(stage) {
  // Ký tự 1 là vết nứt sau nhát đầu, 2 là phần nứt thêm sau nhát thứ hai.
  const rows = [
    '  1         2', '   1       2', '   1      2', '    11    2   22',
    '      1  2  22', '       12 22', '   222 112', '222   2111',
    '      11  11', '    11   2  1', '   1     2   111', '  1       2',
    '  1      2', ' 2        2', '2         2', '          2',
  ];
  const bytes = new Uint8Array(16 * 16 * 4);
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      if (row[x] !== ' ' && Number(row[x]) <= stage) {
        const alphaIndex = 4 * (16 * y + x) + 3;
        bytes[alphaIndex] = 255; // Pixel đen hiện rõ; các pixel khác trong suốt.
      }
    }
  });
  const map = new THREE.DataTexture(bytes, 16, 16);
  map.needsUpdate = true;
  return new THREE.MeshBasicMaterial({ map, transparent: true, opacity: 0.68, depthWrite: false });
}

function createSteve(scene, materials) {
  const steve = createJoint(scene, 'Steve', -0.7, 0, 0);
  const torso = createJoint(steve, 'Hips', 0, 0.75, 0);
  createBox(torso, materials.shirt, 0, 0.375, 0, 0.25, 0.75, 0.5);
  const neck = createJoint(torso, 'Neck', 0, 0.75, 0);
  createBox(neck, materials.head, 0, 0.25, 0, 0.5, 0.5, 0.5, 'Head');

  // sign = -1 là bên trái, +1 là bên phải.
  function createLimbs(side, sign) {
    const x = -sign * 0.052;
    const z = sign * 0.126;
    createBox(steve, materials.pants, x, 0.45, z, 0.25, 0.6, 0.25);
    createBox(steve, materials.boots, x + 0.012, 0.075, z, 0.274, 0.15, 0.25, side + 'Boot');
    const arm = createJoint(torso, side + 'Arm', 0, SHOULDER_HEIGHT, sign * 0.384);
    createBox(arm, materials.sleeve, 0, 0, 0, 0.268, 0.25, 0.268);
    createBox(arm, materials.skin, 0, -0.375, 0, 0.25, 0.5, 0.25);
    return arm;
  }
  const leftArm = createLimbs('Left', -1);
  const rightArm = createLimbs('Right', 1);
  const { tool, tip } = createPickaxe(leftArm, materials);
  return { steve, torso, neck, leftArm, rightArm, tool, tip };
}

export function createMiner(scene, materials) {
  const { steve, torso, neck, leftArm, rightArm, tool, tip } = createSteve(scene, materials);
  const rock = createBox(scene, materials.stone, 0.7, 0.5, -0.1, 1, 1, 1, 'Rock');
  const crackMaterials = [createCrackMaterial(1), createCrackMaterial(2)];
  const crackOverlay = createBox(rock, crackMaterials[0], 0, 0, 0, 1.002, 1.002, 1.002);
  crackOverlay.castShadow = false;
  const fragments = Array.from({ length: 18 }, () => createBox(scene, materials.stone, 0, 0, 0, 1, 1, 1));

  function updatePose(timeSinceHit) {
    // Nâng cúp chậm, sau đó hạ nhanh theo bình phương tiến độ.
    const lift = THREE.MathUtils.smoothstep(timeSinceHit, 0.03, 0.81);
    const swing = Math.max(0, (timeSinceHit - 0.81) / (SWING_PERIOD - 0.81));
    const raiseAmount = lift * (1 - swing * swing);
    torso.rotation.z = -BODY_LEAN + 0.21 * raiseAmount;
    neck.rotation.set(0, -0.28, -0.22 + 0.12 * raiseAmount, 'YZX');
    rightArm.rotation.z = -0.42 + 0.72 * raiseAmount;
    leftArm.rotation.set(0, -0.14 * raiseAmount, Math.PI / 2 + BODY_LEAN + 0.48 * raiseAmount, 'YZX');
    // Bù góc của thân và tay để điều khiển hướng cúp trong không gian.
    tool.rotation.z = 1.25 * raiseAmount - leftArm.rotation.z - torso.rotation.z;
  }

  function updateRock(hitInCycle, timeSinceHit, isBroken) {
    // Đá vỡ rồi lớn dần trở lại từ giây 0.60 đến 0.85 sau cú chạm.
    const size = isBroken ? THREE.MathUtils.smoothstep(timeSinceHit, 0.60, 0.85) : 1;
    rock.visible = size > 0;
    rock.scale.setScalar(size);
    rock.position.y = size / 2;
    crackOverlay.visible = hitInCycle === 0 || hitInCycle === 1;
    crackOverlay.material = hitInCycle === 1 ? crackMaterials[1] : crackMaterials[0];
  }

  function updateFragments(hitIndex, timeSinceHit, isBroken) {
    fragments.forEach((fragment, i) => {
      const angle = i * 2.4;
      const lifeProgress = timeSinceHit / (isBroken ? 0.6 : 0.42);
      fragment.visible = hitIndex >= 0 && lifeProgress > 0 && lifeProgress < 1 && (isBroken || i < 7);
      if (!fragment.visible) return;
      const radius = (isBroken ? 0.82 : 0.52) * lifeProgress;
      const scale = (isBroken ? 0.15 : 0.05) * (1 + (i % 4) / 4) * (1 - lifeProgress * lifeProgress);
      fragment.scale.setScalar(scale);
      fragment.position.set(
        (isBroken ? rock.position.x : 0.46) + radius * Math.cos(angle),
        (1 - lifeProgress) * (1 + (1.7 + i % 4) * lifeProgress),
        (isBroken ? rock.position.z : leftArm.position.z) + radius * Math.sin(angle),
      );
      fragment.rotation.set(angle, lifeProgress * 6, angle + lifeProgress * 4);
    });
  }

  function update(seconds) {
    // Tính từ thời gian tuyệt đối nên tạm dừng không làm lệch nhịp.
    // Trước cú chạm đầu tiên, hitIndex = -1: chưa hiện vết nứt hay mảnh đá.
    const elapsed = seconds - IMPACT_TIME;
    const hitIndex = Math.floor(elapsed / SWING_PERIOD + 1e-9);
    const hitInCycle = hitIndex % 3; // 0: nứt ít, 1: nứt nhiều, 2: vỡ.
    const timeSinceHit = Math.max(0, elapsed - hitIndex * SWING_PERIOD);
    const isBroken = hitInCycle === 2 && timeSinceHit > 0.025;

    updatePose(timeSinceHit);
    updateRock(hitInCycle, timeSinceHit, isBroken);
    updateFragments(hitIndex, timeSinceHit, isBroken);
  }

  update(0);
  return { update, steve, rock, tip, period: SWING_PERIOD, impact: IMPACT_TIME };
}
