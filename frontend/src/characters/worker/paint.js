import * as THREE from 'three';
import { pose3DToSkeleton } from '../../character/rig.js';
import { guard } from './clips.js';

export async function loadWorkerPaint() {
  const url = new URL('../../../../concept/demo/CharacterArt.png', import.meta.url);
  const texture = await new THREE.TextureLoader().loadAsync(url.href);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

// Each row pairs a horizontal span on the posed garment with its painted
// counterpart [height, left, right, artHeight, artLeft, artRight]. Trace
// inside the outlines to exclude the background and overlapping body parts.
const backLeg = [
  [275, 215, 282, 409, 334, 390],
  [311, 176, 271, 468, 301, 439],
  [335, 153, 256, 505, 290, 405],
  [380, 127, 219, 555, 285, 375],
  [421, 117, 199, 591, 268, 356],
  [446, 103, 182, 636, 237, 338],
  [484, 70, 145, 722, 202, 262],
  [503, 49, 126, 772, 170, 240],
  [533, 50, 108, 808, 154, 231],
];
const frontLeg = [
  [263, 261, 322, 409, 474, 489],
  [290, 264, 356, 445, 444, 532],
  [316, 265, 408, 486, 428, 579],
  [341, 302, 437, 534, 452, 618],
  [369, 373, 439, 593, 541, 659],
  [389, 363, 435, 632, 577, 648],
  [424, 365, 430, 684, 562, 628],
  [456, 362, 427, 742, 553, 623],
  [477, 356, 424, 771, 530, 614],
  [499, 366, 416, 797, 539, 600],
];
const hair = [
  [43, 263, 330, 29, 440, 497],
  [61, 243, 345, 47, 410, 508],
  [83, 230, 356, 77, 400, 545],
  [107, 236, 350, 110, 393, 540],
  [135, 250, 289, 122, 407, 455],
];
const patterns = {
  // Only the exposed cloth below the arm. The collar, pocket and tie
  // remain independent so that they can move without leaving an imprint.
  'pelvis skin': [
    [192, 248, 310, 299, 398, 430],
    [226, 218, 309, 326, 370, 424],
    [253, 208, 300, 357, 345, 411],
    [269, 205, 297, 376, 334, 399],
    [278, 206, 297, 383, 360, 389],
  ],
  rightCuff: [
    [180, 169, 224, 260, 303, 338],
    [203, 152, 219, 280, 270, 332],
    [229, 153, 216, 292, 261, 299],
    [248, 172, 210, 304, 258, 275],
  ],
  leftCuff: [
    [188, 335, 391, 262, 535, 566],
    [211, 333, 399, 282, 525, 578],
    [239, 333, 405, 314, 534, 571],
    [255, 349, 391, 340, 559, 574],
  ],
  'rightThigh skin': backLeg, 'rightKnee skin': backLeg,
  'leftThigh skin': frontLeg, 'leftKnee skin': frontLeg,
  leftShoe: [
    [473, 367, 424, 806, 559, 610],
    [488, 364, 464, 824, 533, 663],
    [498, 365, 478, 837, 528, 690],
    [514, 371, 469, 852, 539, 695],
  ],
  rightShoe: [
    [505, 51, 106, 823, 160, 193],
    [533, 50, 103, 855, 140, 198],
    [550, 49, 107, 881, 123, 200],
    [561, 52, 106, 903, 116, 201],
  ],
  'rightUpperArm skin': [
    [137, 215, 251, 171, 335, 386],
    [159, 196, 255, 196, 316, 403],
    [185, 167, 229, 240, 293, 363],
    [213, 151, 220, 280, 272, 337],
    [235, 166, 213, 290, 264, 298],
  ],
  'leftUpperArm skin': [
    [149, 326, 360, 206, 513, 543],
    [192, 330, 390, 255, 531, 571],
    [216, 334, 405, 281, 525, 582],
    [247, 345, 399, 313, 536, 568],
  ],
  'leftElbow skin': [
    [171, 359, 389, 258, 593, 618],
    [206, 355, 394, 295, 585, 626],
    [236, 353, 396, 331, 578, 628],
    [262, 359, 389, 351, 595, 617],
  ],
  // Cross the near arm from elbow to wrist. Here the axes are exchanged.
  'rightElbow skin': [
    [152, 210, 251, 282, 329, 360],
    [181, 200, 252, 310, 303, 360],
    [215, 177, 224, 361, 285, 315],
    [245, 168, 196, 387, 267, 293],
  ],
  crown: hair, locks: hair,
};

function sample(rows, x, y) {
  const index = rows.findIndex(row => row[0] >= y);
  const end = index < 0 ? rows.length - 1 : Math.max(1, index);
  const a = rows[end - 1], b = rows[end];
  const t = THREE.MathUtils.inverseLerp(a[0], b[0], y);
  const at = k => THREE.MathUtils.lerp(a[k], b[k], THREE.MathUtils.clamp(t, 0, 1));
  const u = THREE.MathUtils.clamp(THREE.MathUtils.inverseLerp(at(1), at(2), x), 0, 1);
  return [THREE.MathUtils.lerp(at(4), at(5), u), at(3)];
}

// Bake once in a fixed three-quarter fitting pose, before the actor joins
// the scene. UVs stay on the original vertices through every skeletal pose.
// The local cloth texture covers surfaces hidden in the single painted view.
export function bindWorkerPaint(model, profile, texture) {
  model.applyPose(pose3DToSkeleton(guard, profile));
  model.root.updateMatrixWorld(true);
  const point = new THREE.Vector3();
  const normal = new THREE.Vector3();
  const normalMatrix = new THREE.Matrix3();
  const angle = 23 * Math.PI / 180;
  const sin = Math.sin(angle), cos = Math.cos(angle);
  for (const [name, rows] of Object.entries(patterns)) {
    const mesh = model.root.getObjectByName(name);
    const { geometry } = mesh;
    const count = geometry.attributes.position.count;
    const uv = new THREE.BufferAttribute(new Float32Array(count * 3), 3);
    normalMatrix.getNormalMatrix(mesh.matrixWorld);
    for (let i = 0; i < count; i++) {
      mesh.getVertexPosition(i, point);
      normal.fromBufferAttribute(geometry.attributes.normal, i);
      if (mesh.isSkinnedMesh) {
        // Skin the endpoint of the authored normal, then subtract its
        // skinned origin. This preserves the shared normals on knee seams.
        const position = geometry.attributes.position;
        normal.x += position.getX(i);
        normal.y += position.getY(i);
        normal.z += position.getZ(i);
        mesh.applyBoneTransform(i, normal).sub(point);
      }
      normal.applyNormalMatrix(normalMatrix);
      point.applyMatrix4(mesh.matrixWorld);
      // Fixed 512 x 600 pattern grid, independent of viewport and camera.
      const x = 256 + 346 * point.z;
      const y = 526 - 346 * (cos * point.y + sin * point.x);
      const across = name === 'rightElbow skin';
      const [u, v] = across ? sample(rows, y, x).reverse() : sample(rows, x, y);
      let facing = -cos * normal.x + sin * normal.y;
      if (name === 'pelvis skin') {
        facing *= THREE.MathUtils.smoothstep(y, 181, 224) * (1 - THREE.MathUtils.smoothstep(x, 276, 318));
      }
      uv.setXYZ(i, u / texture.image.width, 1 - v / texture.image.height, facing);
    }
    geometry.setAttribute('artUV', uv);
    const material = mesh.material.clone();
    material.uniforms.uMap = mesh.material.uniforms.uMap;
    material.uniforms.uPaint = { value: texture };
    material.defines.PAINT_LAYER = 1;
    mesh.material = material;
  }
}
