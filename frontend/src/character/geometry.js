import * as THREE from 'three';

// Elliptical cross sections [height, half width, half depth, center Z, center X].
// The seam runs down the back so the expression can wrap over the cheekbones.
export function loft(rings, sides = 20, deform) {
  const positions = [], indices = [], uv = [];
  const bottom = rings[0][0], height = rings.at(-1)[0] - bottom;
  for (let j = 0; j < rings.length; j++) {
    const [y, rx, rz, cz = 0, cx = 0] = rings[j];
    for (let i = 0; i <= sides; i++) {
      const a = (i / sides - 0.5) * 2 * Math.PI;
      const p = new THREE.Vector3(cx + rx * Math.sin(a), y, cz + rz * Math.cos(a));
      if (deform) deform(p, a, j);
      positions.push(p.x, p.y, p.z);
      uv.push(i / sides, (y - bottom) / height);
      if (i < sides && j > 0) {
        const k = j * (sides + 1) + i;
        indices.push(k - sides - 1, k - sides, k, k, k - sides, k + 1);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const normal = geometry.attributes.normal;
  for (let i = 0; i < normal.count; i += sides + 1) {
    const n = new THREE.Vector3().fromBufferAttribute(normal, i)
      .add(new THREE.Vector3().fromBufferAttribute(normal, i + sides)).normalize();
    normal.setXYZ(i, n.x, n.y, n.z);
    normal.setXYZ(i + sides, n.x, n.y, n.z);
  }
  return geometry;
}

// Cut a shallow solid from a 2D pattern for collars, pocket and tie.
export function panel(points, depth = 0.005) {
  const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  return new THREE.ExtrudeGeometry(shape, {
    depth, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.002, bevelSegments: 1,
  });
}
