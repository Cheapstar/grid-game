import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createOutlinedMesh } from './cel-shader.js';
import { loft } from './geometry.js';

// Local dimensions below are millimetres. Fingers extend down -Y, their
// backs face +X, and the index finger is on the +Z edge before mirroring.
const across = new THREE.Vector3(0, 0, 1);
const thumbAxis = new THREE.Vector3(0, 1, 0);
const angular = x => Math.sign(x) * Math.abs(x) ** 0.72;

// Sweep a slightly squared section through the individual finger joints.
// The wide section across the knuckles flattens where the fist closes.
function digit(rows, axis = across) {
  const centers = rows.map(([x, y, z]) => new THREE.Vector3(x, y, z));
  const frames = centers.map((p, i) => {
    const tangent = (centers[i + 1] || p).clone().sub(centers[i - 1] || p).normalize();
    const normal = new THREE.Vector3().crossVectors(tangent, axis).normalize();
    return [normal, new THREE.Vector3().crossVectors(normal, tangent)];
  });
  return loft(rows.map((_, i) => [i, 1, 1]), 10, (p, a, i) => {
    const [, , , r, width = r] = rows[i];
    const [n, b] = frames[i];
    p.copy(centers[i])
      .addScaledVector(n, angular(Math.sin(a)) * r)
      .addScaledVector(b, angular(Math.cos(a)) * width);
  });
}

function handGeometry(closed, relaxed = false) {
  const parts = [loft([
    [-88, 1, 1], [-79, 22, 44, 2], [-65, 31, 54, 1],
    [-41, 32, 49], [-20, 31, 39], [4, 33, 33],
  ], 16, (p, a, i) => {
    if (i < 4) {
      p.x *= 1.13 - 0.13 * Math.sin(a) ** 2;
      p.z *= 1.14 - 0.14 * Math.cos(a) ** 2;
      p.y -= p.z * 0.08;
    }
  })];
  for (let i = 0; i < 4; i++) {
    const z = [44, 13, -17, -44][i];
    const h = [85, 88, 82, 73][i];
    const r = [16, 16, 15, 13][i];
    const splay = [12, 3, -6, -17][i];
    const length = [78, 87, 80, 65][i];
    if (relaxed) {
      // Let the fingers curl progressively from index to little finger.
      const curl = 26 + i * 7;
      parts.push(digit([
        [3, -55, z * .8, r], [4, -h, z * .94, r - 1],
        [1, -h - length * .39, z, r - 3],
        [-curl * .36, -h - length * .66, z, r - 2],
        [-curl * .71, -h - length * .81, z * .98, r - 4],
        [-curl, -h - length * .86, z * .96, 2],
      ]));
      continue;
    }
    parts.push(digit(closed ? [
      [9, -42, z * 0.75, 7], [18, -61, z * 0.94, r + 1],
      [21, -h + 6, z, r + 1], [17, -h, z, r + 1],
      [-3, -h - 2, z, r], [-25, -h, z, r],
      [-33, -h + 7, z, r - 1], [-35, -h + 22, z, r - 2],
      [-26, -h + 34, z * 0.94, r - 3], [-16, -h + 36, z * 0.91, 2],
    ] : [
      [3, -55, z * 0.8, r], [4, -h, z * 0.94, r - 1],
      [4, -h - length * 0.43, z + splay * 0.43, r - 3],
      [1, -h - length * 0.55, z + splay * 0.55, r - 2],
      [-4, -h - length * 0.78, z + splay * 0.78, r - 4],
      [-9, -h - length * 0.94, z + splay * 0.94, r - 5],
      [-11, -h - length, z + splay, 2],
    ]));
  }
  // The thumb crosses the tucked fingertips, with its tip on the middle finger.
  parts.push(digit(closed ? [
    [-5, -14, 17, 13], [-19, -32, 37, 21], [-32, -47, 46, 20],
    [-46, -59, 46, 17], [-52, -64, 36, 17], [-53, -67, 15, 14],
    [-52, -67, 8, 10], [-50, -66, 4, 2],
  ] : relaxed ? [
    [-3, -13, 16, 14], [-17, -36, 34, 21], [-22, -51, 49, 18],
    [-26, -70, 58, 15], [-31, -88, 62, 12], [-32, -96, 62, 3],
  ] : [
    [-3, -13, 16, 14], [-17, -36, 34, 21], [-19, -52, 54, 18],
    [-23, -63, 69, 16], [-26, -76, 80, 14], [-32, -92, 91, 11],
    [-34, -97, 94, 3],
  ], thumbAxis));
  return mergeGeometries(parts).scale(0.001, 0.001, 0.001);
}

// Short tapered marks on the back of the hand, across the knuckle row and
// under the thumb. Batch the coloured facets into a single two-sided mesh.
function brushMarks(closed, palette) {
  const points = [], colors = [];
  const light = new THREE.Color(palette.skin).lerp(new THREE.Color('#fff1c7'), 0.4);
  const umber = new THREE.Color(palette.skinDeep);
  const crease = umber.clone().lerp(new THREE.Color(palette.ink), 0.77);
  function mark(color, a, b, c) {
    points.push(...a, ...b, ...c);
    for (let i = 0; i < 3; i++) colors.push(color.r, color.g, color.b);
  }

  mark(umber, [29, -12, -17], [32, -45, -10], [32, -50, -14]);
  mark(light, [31, -22, 10], [32, -42, 18], [33, -49, 15]);
  if (closed) {
    for (const [y, z] of [[-85, 44], [-88, 13], [-82, -17], [-73, -44]]) {
      const x = z < -30 ? 35 : 38;
      mark(light, [x, y + 9, z + 7], [x, y + 16, z - 3], [x - 2, y + 7, z - 5]);
      mark(umber, [x - 1, y + 9, z - 7], [x - 6, y + 24, z - 14], [x - 4, y + 8, z - 11]);
    }
    for (const [y, z] of [[-98, 28], [-97, -3], [-88, -32]]) {
      mark(crease, [-28, y + 3, z + 1], [18, y - 1, z - 1], [7, y - 1, z + 3]);
    }
    mark(light, [-69, -61, 18], [-69, -61, 28], [-69, -69, 17]);
    mark(crease, [-64, -55, 32], [-70, -62, 30], [-67, -57, 35]);
  } else {
    mark(umber, [-29, -58, -30], [-32, -65, -2], [-32, -61, 13]);
    mark(crease, [-31, -29, -12], [-33, -43, 10], [-34, -40, 12]);
    mark(umber, [-34, -40, 12], [-33, -53, 16], [-32, -54, 20]);
    mark(light, [-37, -29, 33], [-38, -41, 34], [-37, -42, 42]);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.scale(0.001, 0.001, 0.001);
  return new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }));
}

export function buildHand(side, palette, { skin, fine }) {
  const root = new THREE.Group();
  const fist = createOutlinedMesh(handGeometry(true), skin, fine);
  const palm = createOutlinedMesh(handGeometry(false), skin, fine);
  const relaxed = createOutlinedMesh(handGeometry(false, true), skin, fine);
  fist.add(brushMarks(true, palette));
  palm.add(brushMarks(false, palette));
  relaxed.add(brushMarks(false, palette));
  for (const hand of [fist, palm, relaxed]) hand.scale.x = side === 'left' ? 1 : -1;
  palm.rotation.x = -0.48;
  root.add(fist, palm, relaxed);
  return { root, fist, palm, relaxed };
}
