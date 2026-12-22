import * as THREE from 'three';

// Trace a strip of unobstructed cloth on each design sheet. Rows are
// [centre x, y, half width] in source pixels from shoulder to cuff and
// from belt to knee to ankle. Both legs share the same knee row.
const patterns = {
  intern: {
    sleeve: [[679,182,10], [668,224,23], [663,265,28], [652,307,19]],
    legs: [[709,408,26], [695,511,37], [682,607,33], [660,708,34], [659,788,28]],
  },
  designer: {
    sleeve: [[1315,343,17], [1315,365,34], [1312,389,38], [1315,419,20]],
    legs: [[1190,510,27], [1128,571,48], [1068,644,48], [1040,705,43], [1018,788,26]],
  },
  accountant: {
    sleeve: [[166,240,12], [161,270,18], [154,305,21], [158,351,21]],
    legs: [[206,425,14], [181,518,32], [157,626,38], [138,725,39], [119,831,42]],
  },
  sales: {
    sleeve: [[632,201,19], [625,231,29], [616,260,41], [597,287,31]],
    legs: [[652,453,34], [626,527,41], [595,620,40], [549,721,42], [513,832,29]],
  },
  support: {
    sleeve: [[1213,214,10], [1209,230,17], [1204,249,20], [1201,268,12]],
    legs: [[1220,418,25], [1200,503,39], [1168,600,31], [1123,686,28], [1087,756,20]],
  },
  engineering: {
    sleeve: [[460,247,10], [464,273,26], [476,313,41], [491,347,41]],
    legs: [[413,552,40], [416,593,62], [453,642,57], [469,734,49], [479,825,35]],
  },
  hr: {
    sleeve: [[749,218,12], [748,236,18], [747,258,11], [738,283,9]],
    legs: [[856,415,25], [867,493,33], [858,614,29], [859,731,23], [860,829,29]],
  },
  ceo: {
    sleeve: [[1351,212,8], [1365,273,10], [1382,328,16], [1396,375,14]],
    legs: [[1253,484,43], [1232,546,43], [1206,628,37], [1175,736,32], [1138,844,30]],
  },
  operations: {
    sleeve: [[395,208,11], [403,235,21], [411,265,33], [432,299,14]],
    legs: [[208,425,31], [213,477,44], [190,566,26], [152,660,33], [123,758,32]],
  },
  finance: {
    sleeve: [[667,249,11], [654,278,14], [646,308,19], [624,354,20]],
    legs: [[791,479,30], [816,552,25], [853,633,24], [885,716,21], [905,809,20]],
  },
  project: {
    sleeve: [[1176,207,13], [1177,236,23], [1183,278,25], [1169,306,14]],
    legs: [[1274,396,31], [1253,488,35], [1208,589,31], [1168,698,37], [1135,802,38]],
  },
};

// Wrap the painted planes over the front and feather them into the
// procedural paint at the sides. Coordinates stay attached during skinning.
function wrap(mesh, texture, rows, mirror) {
  const { geometry } = mesh;
  const { uv } = geometry.attributes;
  const paint = new THREE.BufferAttribute(new Float32Array(uv.count * 3), 3);
  for (let i = 0; i < uv.count; i++) {
    const angle = (uv.getX(i) - .5) * Math.PI * 2;
    const t = (1 - uv.getY(i)) * (rows.length - 1);
    const j = Math.min(Math.floor(t), rows.length - 2);
    const at = k => THREE.MathUtils.lerp(rows[j][k], rows[j + 1][k], t - j);
    const x = at(0) + mirror * Math.sin(angle) * at(2);
    const coverage = .34 * THREE.MathUtils.smoothstep(Math.cos(angle), -.35, .55);
    paint.setXYZ(i, x / texture.image.width, 1 - at(1) / texture.image.height, coverage);
  }
  geometry.setAttribute('artUV', paint);
  const material = mesh.material;
  material.uniforms.uPaint = { value: texture };
  material.defines.PAINT_LAYER = 1;
  material.needsUpdate = true;
}

export function bindStaffPaint(model, id, texture) {
  const pattern = patterns[id];
  if (!pattern) return;
  for (const side of ['left', 'right']) {
    const mesh = part => model.root.getObjectByName(side + part + ' skin');
    const sleeve = mesh('UpperArm');
    const cuff = model.root.getObjectByName(side + 'Cuff');
    const mirror = side === 'left' ? -1 : 1;
    wrap(sleeve, texture, pattern.sleeve, mirror);
    if (sleeve.material === cuff.material) wrap(cuff, texture, pattern.sleeve.slice(-2), mirror);
    // The leg meshes already mirror their cloth coordinates.
    wrap(mesh('Thigh'), texture, pattern.legs.slice(0, 3), 1);
    wrap(mesh('Knee'), texture, pattern.legs.slice(2), 1);
  }
}
