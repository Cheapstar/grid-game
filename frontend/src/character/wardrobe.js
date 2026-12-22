import * as THREE from 'three';
import { loft, panel } from './geometry.js';
import { createOutlinedMesh, createSlamDunkMaterial } from './cel-shader.js';
import { paintedTexture } from './cloth.js';

export function fabric(color, part, palette, pattern) {
  const tint = s => '#' + new THREE.Color(color).multiplyScalar(s).getHexString();
  const shadowColor = tint(.42), deepShadowColor = tint(.18);
  return createSlamDunkMaterial({
    color, shadowColor, deepShadowColor, inkColor: palette.ink,
    map: part ? paintedTexture(part, {
      ...palette, shirt: color, shirtShadow: shadowColor, shirtDeep: deepShadowColor,
    }, pattern) : null,
  });
}

// Reusable solid trim, in the local coordinates of the chosen socket.
export function details(parent, outline) {
  function add(geometry, mat, position, rotation, ink = outline) {
    const mesh = createOutlinedMesh(geometry, mat, ink);
    mesh.position.set(...position);
    if (rotation) mesh.rotation.set(...rotation);
    parent.add(mesh);
    return mesh;
  }
  return {
    add,
    box: (mat, pos, size, rot, ink) => add(new THREE.BoxGeometry(...size), mat, pos, rot, ink),
    orb(mat, pos, size, rot, ink) {
      const part = add(new THREE.SphereGeometry(1, 16, 10), mat, pos, rot, ink);
      part.scale.set(...size);
      return part;
    },
    cord(mat, radius, points) {
      const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
      return add(new THREE.TubeGeometry(curve, 16, radius, 6), mat, [0, 0, 0], null, null);
    },
  };
}

export function dressTorso(rig, shirt, look, palette, materials, weights) {
  const { fine, ink, leather, metal, cotton, outer, paper } = materials;
  const { width, waist } = look;
  const { box, orb, add, cord } = details(shirt, fine);
  const depth = .14 * waist;
  const buttons = (xs, ys, z, radius, mat) => {
    for (const x of xs) for (const y of ys) {
      orb(mat, [x, y, z], [radius, radius, .008]);
      orb(paper, [x - .003, y + .004, z + .008], [.003, .003, .002], null, null);
    }
  };
  if (look.jacket) {
    // Cut a continuous opening around the front. Waist and hem follow the
    // pelvis, the shoulder seam uses the same weights as the shirt.
    const hem = look.hem;
    const flare = 1 + Math.max(0, -hem) * 1.42;
    const rings = [
      [hem, .205 * waist * flare, .172 * waist * flare, hem * .36],
      [hem + .02, .202 * waist * flare, .17 * waist * flare, hem * .35],
      [.087, .187 * waist, .151 * waist], [.155, .195 * waist, .163 * waist],
      [.249, .201 * width, .158 * waist], [.337, .226 * width, .163 * waist],
      [.422, .216 * width, .14 * waist], [.476, .193 * width, .107 * waist],
      [.506, .078, .084],
    ];
    const jacket = loft(rings, 36, (p, a, i) => {
      let gap = look.doubleBreasted ? .025 : look.pinstripe ? .09 : look.lapels ? .31 : .47;
      if (i >= 5) gap += (i - 4) * .12;
      if (i < 2) gap += look.doubleBreasted ? .07 : .23;
      const theta = Math.PI + a * (1 - gap / Math.PI);
      const [y, rx, rz, cz = 0] = rings[i];
      const fold = (i < 2 ? .012 : .005) * Math.sin(7 * theta + y * 6);
      p.set((rx + fold) * Math.sin(theta), y + fold * .6, (rz + fold) * Math.cos(theta) + cz);
    });
    // The inside is visible through the parted tails.
    outer.side = THREE.DoubleSide;
    rig.skin(jacket, outer, ink, 'pelvis', weights, 'jacket');
    for (const sign of [-1, 1]) {
      const x = sign * width;
      if (look.lapels || look.cardigan) {
        const lapel = add(panel([
          [x * .064, .493], [x * .151, .427], [x * .119, .409],
          [x * .159, .376], [x * (look.doubleBreasted ? .002 : .064), .199],
          [x * .044, .348],
        ]), outer, [0, 0, depth + .02]);
        lapel.rotation.y = sign * .19;
        cord(leather, .003, [[x * .063, .483, depth + .019], [x * .125, .407, depth + .002],
          [x * .067, .215, depth + .024]]);
      } else {
        cord(look.radio || look.quilt ? metal : leather, .006, [
          [x * .098, .458, depth * .73], [x * .111, .355, depth * 1.055],
          [x * .093, .22, depth * 1.04], [x * .1, .072, depth],
        ]);
      }
      if (look.hem < -.08) {
        box(outer, [x * .129, .094, depth], [.094, .034, .018], [0, sign * .43, sign * -.1]);
      }
    }
    if (look.cardigan) buttons([.093], [.12, .20, .28, .36], depth + .019, .01, metal);
    if (look.doubleBreasted) {
      buttons([-.089, .089], [.123, .211, .299], depth + .018, .016, metal);
      add(panel([[.109,.35],[.165,.35],[.171,.381],[.139,.366],[.127,.377]]), paper, [0,0,depth]);
    }
    if (look.pinstripe) {
      buttons([.024], [.112,.176,.24], depth + .025, .008, metal);
      cord(metal, .004, [[.016,.21,depth+.028],[.058,.122,depth+.029],[.127,.14,depth-.009]]);
      for (const side of ['left','right']) {
        details(rig.bones[side+'UpperArm'], fine).add(new THREE.CylinderGeometry(.096,.096,.032,18),
          metal, [0,-.156,0]);
      }
    }
    if (look.quilt || look.cropped) {
      box(outer, [.137 * width, .286, depth], [.09, .071, .023], [0,.4,0]);
      for (let i=0; i<3; i++) box(i === 0 ? fabric('#ce5936', null, palette) : metal,
        [(.115 + i * .016) * width,.335 + i*.011,depth+.012-i*.006], [.011,.055,.01], [0,0,.09], null);
    }
    if (look.radio) {
      const radio = new THREE.Group();
      radio.position.set(.136,.384,depth+.018);
      radio.rotation.z = -.16;
      shirt.add(radio);
      const trim = details(radio, fine);
      trim.box(leather, [0,0,0], [.055,.091,.03]);
      trim.box(leather, [.014,.074,0], [.009,.077,.011], null, null);
      trim.box(metal, [0,.022,.017], [.037,.016,.004], null, null);
      for (let i=0; i<4; i++) trim.box(paper, [0,-.003-i*.008,.017], [.035,.002,.002], null,null);
    }
  }
  if (look.turtleneck) add(new THREE.CylinderGeometry(.076,.088,.089,20), cotton,[0,.487,.025]);
  if (look.headphones) {
    cord(leather, .017, [[-.085,.401,.133],[-.124,.466,.04],[0,.49,-.085],[.124,.466,.04],[.085,.401,.133]]);
    for (const s of [-1,1]) {
      orb(leather, [s*.085,.423,.146], [.048,.058,.038]);
      orb(fabric('#474049', null, palette), [s*.087,.425,.173], [.032,.039,.015]);
    }
  }
  if (look.badge) {
    const strap = fabric(look.badge, null, palette);
    const z = depth + .043;
    for (const s of [-1,1]) cord(strap,.009,[[s*.084,.459,.066],[s*.059,.373,z-.009],[0,.235,z]]);
    box(strap, [0,.189,z], [.078,.102,.013]);
    box(paper, [0,.188,z+.009], [.066,.09,.004], null, null);
    box(metal, [0,.24,z+.013], [.027,.018,.006], null, null);
    orb(leather, [0,.204,z+.014], [.012,.015,.002]);
    box(leather, [0,.183,z+.014], [.035,.013,.002], null, null);
    box(strap, [0,.163,z+.014], [.05,.005,.002], null, null);
  }
}

export function dressLeg(rig, side, look, { fine, trousers, leather, metal }) {
  const sign = side === 'left' ? 1 : -1;
  if (look.cargo) {
    const pocket = new THREE.Group();
    pocket.position.set(sign * .098 * look.legs, -.184, .086 * look.legs);
    pocket.rotation.y = sign * .74;
    rig.bones[side + 'Thigh'].add(pocket);
    const { box, orb } = details(pocket, fine);
    box(trousers, [0,0,0], [.133,.157,.048]);
    box(trousers, [0,.055,.028], [.144,.05,.018]);
    orb(metal, [0,.05,.039], [.008,.008,.004]);
  }
  const shoe = details(rig.bones[side + 'Foot'], fine);
  if (look.boots) {
    shoe.add(new THREE.CylinderGeometry(.088,.079,.153,14), leather,[0,.061,0]);
    for (let i=0; i<5; i++) shoe.box(leather,[0,-.076,.031+i*.042],[.142,.013,.022], null, null);
  } else if (!look.sneakers) {
    shoe.box(metal, [0,.045,.093], [.057,.009,.016], [.57,0,0], null);
  }
}
