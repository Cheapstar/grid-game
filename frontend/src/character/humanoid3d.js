import * as THREE from 'three';
import { CharacterSkeleton } from './skeleton.js';
import { createInkOutlineMaterial, createOutlinedMesh, createSlamDunkMaterial } from './cel-shader.js';
import { loft, panel } from './geometry.js';
import { paintedTexture } from './cloth.js';
import { buildHand } from './hands.js';
import { dressTorso, dressLeg, fabric } from './wardrobe.js';
import { buildHead } from './head.js';

function latheSegment(points, radialSegs = 14) {
  const pts = points.map(([r, y]) => new THREE.Vector2(r, y));
  // Three builds outward-facing triangles from bottom to top.
  if (pts[0].y > pts.at(-1).y) pts.reverse();
  return new THREE.LatheGeometry(pts, radialSegs);
}

function buildTaperedCrescent(radius, maxWidth, startAng, sweep, segs = 28) {
  const positions = [];
  const indices = [];
  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    const ang = startAng + u * sweep;
    const taper = Math.sin(Math.PI * Math.pow(u, 0.72));
    const hw = maxWidth * 0.5 * taper;
    const s = Math.sin(ang);
    const c = Math.cos(ang);
    const rIn = radius - hw;
    const rOut = radius + hw;
    positions.push(rIn * s, 0, rIn * c);
    positions.push(rOut * s, 0, rOut * c);
    if (i < segs) {
      const base = i * 2;
      indices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// Mesh groups use the same local coordinate system as the shared rig.
export class Humanoid3D {
  constructor(profile) {
    this.root = new THREE.Group();
    this.rig = new CharacterSkeleton(this.root, profile);
    this.bones = this.rig.bones;

    const { look } = profile;
    // Narrow the worker's cloth silhouette without shortening the IK chains.
    const { width, waist, legs, arms } = look ?? { width: .96, waist: .91, legs: .92, arms: .92 };
    const pal = {
      skin: '#ebb182',
      skinShadow: '#b0694b',
      skinDeep: '#7d4131',
      shirt: '#efe5d0',
      shirtShadow: '#b6a791',
      shirtDeep: '#7f7264',
      pants: '#3b3d44',
      pantsShadow: '#23252b',
      pantsDeep: '#15161b',
      tie: '#9e2634',
      tieShadow: '#641520',
      hair: '#1e1a20',
      hairShadow: '#120f14',
      shoe: '#1e191c',
      shoeShadow: '#100c0f',
      belt: '#201819',
      gold: '#e4be73',
      ink: '#130b0f',
      ...(profile.palette || {}),
    };

    const outBody = createInkOutlineMaterial(look ? .0105 : .009, pal.ink);
    const outFine = createInkOutlineMaterial(look ? .0048 : .004, pal.ink);

    const matSkin = createSlamDunkMaterial({ color: pal.skin, shadowColor: pal.skinShadow, deepShadowColor: pal.skinDeep, inkColor: pal.ink });
    const matShirt = createSlamDunkMaterial({ color: pal.shirt, shadowColor: pal.shirtShadow, deepShadowColor: pal.shirtDeep, inkColor: pal.ink, hatchStrength: 0.78 });
    const matPants = createSlamDunkMaterial({ color: pal.pants, shadowColor: pal.pantsShadow, deepShadowColor: pal.pantsDeep, inkColor: pal.ink, hatchStrength: 0.85 });
    const painted = (material, part) => {
      const result = material.clone();
      result.uniforms.uUseMap.value = 1;
      result.uniforms.uMap.value = paintedTexture(part, pal, look?.pinstripe && ['thigh', 'shin'].includes(part) ? 'pinstripe' : look?.radio ? 'piping' : null);
      return result;
    };
    const cotton = painted(matShirt, 'shirt');
    const outer = look?.jacket && fabric(look.jacket, 'shirt', pal, look.pinstripe ? 'pinstripe' : look.quilt ? 'quilt' : null);
    const sleeves = outer && !look.vest ? fabric(look.jacket, 'sleeve', pal) : painted(matShirt, 'sleeve');
    const trousers = painted(matPants, 'thigh');
    const calves = painted(matPants, 'shin');
    const matTie = createSlamDunkMaterial({ color: pal.tie, shadowColor: pal.tieShadow, inkColor: pal.ink, threshold: .08 });
    const matHair = createSlamDunkMaterial({ color: pal.hair, shadowColor: pal.hairShadow, deepShadowColor: '#09070a', inkColor: pal.ink, hatchStrength: 0.45 });
    const matShoe = createSlamDunkMaterial({ color: pal.shoe, shadowColor: pal.shoeShadow, inkColor: pal.ink, hatchStrength: 0.5 });
    const forearm = look?.longSleeve ? fabric(look.longSleeve, 'sleeve', pal) : painted(matSkin, 'forearm');
    const leather = painted(matShoe, 'shoe');
    const matBelt = createSlamDunkMaterial({ color: pal.belt, shadowColor: '#100b0c', inkColor: pal.ink });
    const matGold = createSlamDunkMaterial({ color: pal.gold, shadowColor: '#997538', inkColor: pal.ink, hatchStrength: 0.25 });

    const matUnder = createSlamDunkMaterial({ color: '#593224', shadowColor: '#2c1917' });
    const matInner = look ? matSkin : createSlamDunkMaterial({ color: '#aa5937', shadowColor: '#663220', deepShadowColor: '#441e18' });
    const matStitch = createSlamDunkMaterial({ color: '#765044', shadowColor: '#382425' });
    const matRoll = look ? (look.polo ? fabric('#eed5aa', null, pal) : sleeves) : createSlamDunkMaterial({ color: '#e2ac81', shadowColor: '#916b55', deepShadowColor: '#55403b' });
    const paper = fabric('#ffe5c2', null, pal);
    const trim = { fine: outFine, ink: outBody, leather: matBelt, metal: matGold,
      cotton: matShirt, outer, paper, trousers: matPants };
    const d = profile.dimensions;
    const smooth = THREE.MathUtils.smoothstep;
    const pair = (a, b, t) => [[a, 1 - t], [b, t]];

    const hips = this.bones.pelvis;
    const seat = loft([
      [-0.098, 0.03, 0.052], [-0.079, 0.126, 0.095, -0.012],
      [-0.025, 0.168, 0.127, -0.01], [0.057, 0.155, 0.11], [0.077, 0.114, 0.08],
    ]);
    seat.scale(waist, 1, waist);
    this.rig.skin(seat, matPants, outBody, 'pelvis', (y, x) => {
      const flex = .38 * smooth(-y, -.045, .085) * smooth(Math.abs(x), .018, .095);
      return pair('pelvis', x > 0 ? 'leftThigh' : 'rightThigh', flex);
    }, 'seat');
    const belt = createOutlinedMesh(new THREE.CylinderGeometry(0.159, 0.162, 0.04, 24), matBelt, outFine);
    belt.scale.z = 0.74;
    belt.position.y = 0.06;
    const buckle = createOutlinedMesh(new THREE.BoxGeometry(0.072, 0.049, 0.012), matGold, outFine);
    buckle.position.set(0, 0.06, 0.121);
    const inset = new THREE.Mesh(new THREE.BoxGeometry(0.059, 0.035, 0.014), matBelt);
    inset.position.set(0, 0.06, 0.123);
    hips.add(belt, buckle, inset);

    for (const x of [-0.092, 0.092]) {
      const loop = createOutlinedMesh(new THREE.BoxGeometry(0.017, 0.062, 0.027), matPants, outFine);
      loop.position.set(x, 0.057, 0.096);
      loop.rotation.y = Math.sign(x) * 0.53;
      hips.add(loop);
    }

    for (const accessory of hips.children.filter(part => !part.isBone)) {
      accessory.position.x *= waist;
      accessory.position.z *= waist;
      accessory.scale.x *= waist;
      accessory.scale.z *= waist;
    }

    // Rigid collar and tie share the chest frame, with their pattern origin
    // at the waist. The shirt itself bends through three spine influences.
    const shirt = new THREE.Group();
    shirt.position.y = -this.rig.rest.chest.y;
    this.bones.chest.add(shirt);
    // Loose cotton tucked at the waistband, with uneven gathers on both sides.
    const chestGeo = loft([
      [0.002, 0.117, 0.084], [0.076, 0.142, 0.101], [0.103, 0.174, 0.118],
      [0.119, 0.152, 0.104], [0.157, 0.177, 0.122], [0.18, 0.157, 0.111],
      [0.33, 0.199, 0.135], [0.414, 0.199, 0.121], [0.464, 0.171, 0.097],
      [0.498, 0.078, 0.076], [0.501, 0.001, 0.001],
    ], 28, (p, a, row) => {
      p.x *= THREE.MathUtils.lerp(waist, width, smooth(p.y, .16, .34));
      p.z *= waist;
      if (row >= 2 && row <= 5) {
        p.y += 0.017 * Math.sin(3 * a + row * 0.6);
        p.x += 0.009 * Math.cos(5 * a - row * 0.4);
      }
      if (row >= 5 && row <= 7) p.z += 0.005 * Math.sin(7 * a);
      if (row >= 8) p.y -= .064 * Math.max(0, 1 - Math.abs(a) / .93);
    });
    const chestWeights = (y, x) => {
      if (y < .16) return pair('pelvis', 'spine', smooth(y, .05, .16));
      const shoulder = smooth(y, .28, .43) * smooth(Math.abs(x), .07, .18) * .55;
      const chest = smooth(y, .16, .32);
      return [['spine', 1 - chest], ['chest', chest - shoulder],
        [x > 0 ? 'leftClavicle' : 'rightClavicle', shoulder]];
    };
    this.rig.skin(chestGeo, cotton, outBody, 'pelvis', chestWeights);

    // Open shirt, with the shaded neck visible through the V. The two
    // triangular collar points turn back over the knot.
    const throat = loft([
      [.392, .004, .008, .14], [.426, .035, .022, .113],
      [.445, .056, .041, .064], [.478, .052, .046, .014],
      [.505, .044, .042, .004], [.526, .02, .02],
    ], 16);
    shirt.add(createOutlinedMesh(throat, matInner, outFine));
    for (const s of [-1, 1]) {
      const point = createOutlinedMesh(panel([
        [.011 * s, -.006], [.047 * s, .056], [.047 * s, .123],
        [.077 * s, .108], [.097 * s, .051], [.127 * s, -.032],
        [.059 * s, .008], [.037 * s, -.013],
      ]), look ? matShirt : matRoll, outFine);
      point.rotation.set(-.68, s * .42, s * .05);
      point.position.set(0, .446, .154);
      point.position.z *= waist;
      point.visible = !look?.turtleneck && !look?.cropped;
      shirt.add(point);
    }

    const pocket = createOutlinedMesh(panel([
      [-0.038, 0.044], [0.038, 0.044], [0.038, -0.026], [0, -0.044], [-0.038, -0.026],
    ]), matShirt, outFine);
    pocket.rotation.set(0.07, 0.38, 0);
    pocket.position.set(0.09, 0.286, 0.12);
    const welt = new THREE.Mesh(new THREE.BoxGeometry(.074, .0025, .002), matStitch);
    welt.position.set(0, .027, .009);
    pocket.add(welt);
    pocket.visible = !look || !!look.pocket;
    pocket.position.z *= waist;
    shirt.add(pocket);

    const knot = createOutlinedMesh(new THREE.CylinderGeometry(0.036, 0.02, 0.047, 6), matTie, outFine);
    knot.position.set(0, 0.426, 0.163);
    this.knot = knot;
    shirt.add(knot);
    if (profile.id === 'intern') {
      this.pack = createOutlinedMesh(new THREE.BoxGeometry(.31,.39,.17), matBelt, outFine);
      this.pack.position.set(0,.245,-.202);
      const pocket = createOutlinedMesh(new THREE.BoxGeometry(.25,.16,.066), matStitch, outFine);
      pocket.position.set(0,-.07,-.093);
      this.pack.add(pocket);
      shirt.add(this.pack);
    }
    this.tieUpper = new THREE.Group();
    this.tieUpper.position.set(0, 0.407, 0.163);
    const tieMid = createOutlinedMesh(panel([
      [-.017, 0], [.017, 0], [.008, -.167], [-.043, -.167],
    ]), matTie, outFine);
    const crease = new THREE.Mesh(panel([
      [-.011, 0], [.005, 0], [-.003, -.057], [-.003, -.021],
    ], .001), matUnder);
    crease.position.z = .008;
    // Asymmetric facets on the satin fold below the knot.
    const glint = new THREE.Mesh(panel([
      [.006, -.006], [.014, -.002], [.008, -.093], [-.004, -.121],
    ], .001), createSlamDunkMaterial({ color: '#a14643', shadowColor: '#66252a' }));
    glint.position.z = .007;
    this.tieUpper.add(tieMid, crease, glint);
    this.tieLower = new THREE.Group();
    this.tieLower.position.set(-.021, -.162, .003);
    this.tieLower.add(createOutlinedMesh(panel([
      [-.022, 0], [.029, 0], [.021, -.134], [-.022, -.178], [-.057, -.123],
    ]), matTie, outFine));
    this.tieUpper.add(this.tieLower);
    knot.visible = this.tieUpper.visible = !look || !!look.tie;
    knot.position.z = this.tieUpper.position.z = .163 * waist;
    if (look?.stripedTie) {
      for (let i = 0; i < 6; i++) {
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(.042 + .004 * i, .021, .003), i % 2 ? paper : fabric('#223446', null, pal));
        stripe.rotation.z = .49;
        stripe.position.set(-.005 * (i % 3), -.035 - .048 * (i % 3), .011);
        (i < 3 ? this.tieUpper : this.tieLower).add(stripe);
      }
    }
    shirt.add(this.tieUpper);
    if (look) dressTorso(this.rig, shirt, look, pal, trim, chestWeights);

    this.updateHead = buildHead(this.rig, pal, { look,
      skin: matSkin, hair: matHair, fine: outFine, ink: outBody,
    });

    // Rolled cotton sleeves and exposed forearms.
    this.hands = {};
    for (const side of ['left', 'right']) {
      const upperGroup = this.bones[`${side}UpperArm`];
      const uLen = d.upperArmLength;
      const sleeveGeo = loft([
        [-.264, .058, .056], [-.226, .089, .088], [-.203, .11, .108],
        [-.165, .081, .079], [-.142, .098, .098], [-.045, .097, .102],
        [0.011, 0.089, 0.089], [0.057, 0.055, 0.059], [0.069, 0.001, 0.001],
      ], 16, (p, a, row) => {
        if (row >= 1 && row <= 4) {
          p.y += Math.sin(a * 2 + row) * .023;
          p.x += .009 * Math.cos(4 * a - row);
        }
      });
      const sleeveLength = look?.polo ? .69 : 1;
      const sleeveWidth = Math.max(.9, arms);
      sleeveGeo.scale(sleeveWidth, uLen / .30 * sleeveLength, sleeveWidth);
      const cuff = createOutlinedMesh(loft([
        [-0.032, 0.067, 0.069], [-0.028, 0.079, 0.083], [0.007, 0.08, 0.084],
        [0.012, 0.074, 0.078], [0.019, 0.084, 0.085], [0.03, 0.081, 0.084],
      ], 16, (p, a) => {
        p.y += .012 * Math.cos(a * 3);
        p.z += .008 * Math.sin(5 * a);
      }), matRoll, outFine);
      cuff.scale.set(1.23, 1.16, 1.17);
      cuff.children[0].name = side + 'Cuff';
      cuff.scale.x *= sleeveWidth;
      cuff.scale.z *= sleeveWidth;
      if (look?.polo) cuff.scale.y = .39;
      cuff.position.y = -.838 * uLen * sleeveLength;
      cuff.rotation.x = -0.39;
      upperGroup.add(cuff);
      this.rig.skin(sleeveGeo, sleeves, outBody, side + 'UpperArm', y =>
        pair(side + 'UpperArm', side + 'Clavicle', .57 * smooth(y, -.112, .054)));
      // A single surface from under the cuff to the wrist. The elbow
      // centre follows the bisector to keep its volume in a tight guard.
      const wrist = this.bones[side + 'Hand'];
      const fLen = d.forearmLength;
      const foreGeo = loft([
        [-fLen - .009, .016, .017], [-fLen, .034, .033], [-fLen * .79, .037, .041],
        [-fLen * .53, .045, .046, .005], [-fLen * .32, .054, .055, .007],
        [-.055, .055, .057, .006], [-.029, .053, .053, .002],
        [0, .052, .053, -.004], [.029, .05, .052], [.053, .049, .051],
        [uLen * (look?.polo ? .57 : .32), .047, .049],
      ], 16);
      const foreWidth = look?.longSleeve ? arms * 1.29 : arms;
      foreGeo.scale(foreWidth, 1, foreWidth);
      this.rig.skin(foreGeo, forearm, outBody, side + 'Elbow', y => {
        if (y >= 0) return pair(side + 'Elbow', side + 'UpperArm', smooth(y, 0, .054));
        if (y > -.055) return pair(side + 'Elbow', side + 'Forearm', smooth(-y, 0, .055));
        const t = smooth(-y, .055, fLen);
        return t < .5 ? pair(side + 'Forearm', side + 'Twist', t * 2)
          : pair(side + 'Twist', side + 'Hand', t * 2 - 1);
      });

      if (side === 'left' && (!look || look.watches)) {
        const band = createOutlinedMesh(new THREE.CylinderGeometry(0.045, 0.045, 0.036, 16), matBelt, outFine);
        band.position.y = 0.045;
        const dial = createOutlinedMesh(new THREE.CylinderGeometry(0.024, 0.024, 0.012, 12), matGold, outFine);
        dial.rotation.z = -Math.PI / 2;
        dial.rotation.y = .32;
        dial.position.set(.045, .045, -.014);
        const glass = new THREE.Mesh(new THREE.CylinderGeometry(.018, .018, .014, 12), matBelt);
        glass.rotation.copy(dial.rotation);
        glass.position.copy(dial.position);
        wrist.add(band, dial, glass);
      }

      const hand = buildHand(side, pal, { skin: matSkin, fine: outFine, ink: outBody });
      hand.fist.scale.multiplyScalar(look ? 1.13 * Math.sqrt(arms) : 1.14);
      hand.palm.scale.multiplyScalar(Math.sqrt(arms));
      hand.relaxed.scale.multiplyScalar(Math.sqrt(arms));
      wrist.add(hand.root);
      this.hands[side] = hand;
    }

    // Legs (Sculpted thighs, calves, knee caps, and leather dress shoes)
    for (const side of ['left', 'right']) {
      const thighLen = d.thighLength;
      // Pleated trousers, rounded knee and a small break above the shoe.
      const thighGeo = loft([
        [-thighLen, .097, .098, .005], [-thighLen + .034, .103, .106, .004],
        [-thighLen + .07, .111, .11], [-thighLen + .098, .102, .106],
        [-thighLen * .51, .114, .122],
        [-.071, .118, .129], [0.019, 0.098, 0.109], [0.061, 0.066, 0.074], [0.076, 0.001, 0.001],
      ], 16, (p, a, row) => {
        if (row === 2 || row === 3) p.y += .015 * Math.sin(a * 2);
        if (row) p.x += .007 * Math.cos(4 * a + row * .16);
      });


      const shinLen = d.shinLength;
      const shinGeo = loft([
        [-shinLen - .009, .085, .09], [-shinLen + .02, .098, .105],
        [-shinLen + .053, .084, .082], [-shinLen + .092, .099, .102],
        [-shinLen * .68, .085, .089], [-shinLen * .29, .098, .104, -.012],
        [-.065, .087, .089], [-.039, .103, .103],
        [0, .097, .098, .005],
      ], 16, (p, a, row) => {
        if (row <= 3 || row === 6) {
          p.y += .017 * Math.cos(2 * a + row) + .01 * Math.sin(3 * a);
          p.x += .007 * Math.sin(6 * a + row);
        }
        if (row !== 8) p.z += .007 * Math.cos(4 * a + row * .22);
      });
      {
        thighGeo.scale(legs, 1, legs);
        shinGeo.scale(legs, 1, legs);
        const p = shinGeo.attributes.position;
        for (let i = 0; i < p.count; i++) {
          const taper = 1 - smooth(p.getY(i), -shinLen, -.085);
          const k = 1 + taper * (look?.wideHem ? .46 : look?.cargo ? .12 : -.11);
          p.setXYZ(i, p.getX(i)*k, p.getY(i), p.getZ(i)*k);
        }
        shinGeo.computeVertexNormals();
        if (look) dressLeg(this.rig, side, look, trim);
      }
      if (side === 'left') {
        for (const { attributes: { uv } } of [thighGeo, shinGeo]) {
          for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i));
        }
      }
      // Both UV islands share the exact same knee ring and normals. The
      // material boundary stays sealed even at maximum knee flexion.
      const top = shinGeo.attributes.normal, bottom = thighGeo.attributes.normal;
      for (let i = 0; i <= 16; i++) {
        const k = top.count - 17 + i;
        const n = new THREE.Vector3().fromBufferAttribute(top, k)
          .add(new THREE.Vector3().fromBufferAttribute(bottom, i)).normalize();
        top.setXYZ(k, n.x, n.y, n.z);
        bottom.setXYZ(i, n.x, n.y, n.z);
      }
      this.rig.skin(thighGeo, trousers, outBody, side + 'Thigh', y => {
        if (y < -thighLen + .085) return pair(side + 'Knee', side + 'Thigh', smooth(y + thighLen, 0, .085));
        return pair(side + 'Thigh', 'pelvis', .85 * smooth(y, -.1, .065));
      });
      this.rig.skin(shinGeo, calves, outBody, side + 'Knee', y =>
        pair(side + 'Knee', side + 'Shin', smooth(-y, 0, .082)));

      const footGroup = this.bones[side + 'Foot'];
      // Cross sections run heel to toe so the instep meets the trouser cuff.
      const shoeGeo = loft([
        [-0.071, 0.001, 0.001, 0.019], [-0.059, 0.046, 0.049, 0.009],
        [-0.01, 0.055, 0.066, -0.004], [0.047, 0.053, 0.065, -0.001],
        [0.091, 0.056, 0.044, 0.017], [0.141, 0.063, 0.033, 0.031],
        [0.193, 0.058, 0.032, 0.033], [0.224, 0.041, 0.022, 0.035], [0.235, 0.001, 0.001, 0.039],
      ], 14);
      shoeGeo.rotateX(Math.PI * 0.5);
      shoeGeo.scale(1.31, 1.1, 1.07);
      const shoeUpper = createOutlinedMesh(shoeGeo, leather, outFine);
      shoeUpper.children[0].name = side + 'Shoe';
      const shoeWelt = createOutlinedMesh(loft([
        [-0.078, 0.001, 0.001, 0.08], [-0.078, 0.059, 0.14, 0.08], [-0.057, 0.065, 0.149, 0.08],
        [-0.052, 0.001, 0.001, 0.08],
      ], 20, (p, a) => {
        p.x *= 1.52 - .22 * Math.sin(a) ** 2;
      }), look?.sneakers ? paper : matBelt, outFine);
      const shoeHeel = createOutlinedMesh(new THREE.CylinderGeometry(0.052, 0.049, 0.023, 12), matBelt, outFine);
      shoeHeel.position.set(0, -0.068, -0.013);
      shoeWelt.scale.z = 1.07;
      footGroup.add(shoeUpper, shoeWelt, shoeHeel);
      for (let i = 0; i < 3; i++) {
        const lace = createOutlinedMesh(new THREE.BoxGeometry(.078, .006, .008), look?.sneakers ? paper : matStitch, outFine);
        lace.position.set(0, .047 - .014 * i, .071 + i * .016);
        lace.rotation.set(.63, i % 2 ? .19 : -.19, 0);
        if (!look || look.boots || look.sneakers || look.pinstripe) footGroup.add(lace);
      }
      if (profile.id === 'hr' && side === 'right') {
        this.footwear = footGroup.children.filter(node=>!node.isBone);
        this.sock = createOutlinedMesh(new THREE.SphereGeometry(.064,10,8), matBelt, outFine);
        this.sock.scale.z=2; this.sock.position.set(0,-.015,.056);
        this.sock.visible=false;
        footGroup.add(this.sock);
      }
    }

    // Giant "REJECT" Stamp Prop (attached to rightWrist during stamp special)
    this.stampGroup = new THREE.Group();
    const matStampRed = createSlamDunkMaterial({ color: '#cf2a24', shadowColor: '#7a161c', inkColor: pal.ink });
    const handle = createOutlinedMesh(
      latheSegment([[0.001, 0], [0.05, 0.04], [0.04, 0.14], [0.11, 0.24], [0.10, 0.31], [0.001, 0.33]], 12),
      matStampRed,
      outBody,
    );
    handle.position.y = 0.06;
    const ferrule = createOutlinedMesh(new THREE.CylinderGeometry(0.085, 0.075, 0.06, 12), matGold, outFine);
    ferrule.position.y = 0.04;
    const block = createOutlinedMesh(new THREE.BoxGeometry(0.42, 0.12, 0.42), matStampRed, outBody);
    block.position.y = -0.04;
    const pad = createOutlinedMesh(new THREE.BoxGeometry(0.38, 0.05, 0.38), matBelt, outFine);
    pad.position.y = -0.11;
    this.stampGroup.add(handle, ferrule, block, pad);
    this.stampGroup.visible = false;
    this.bones.rightHand.add(this.stampGroup);

    // The overhead stamp has a separate graphic arc.
    this.slashGroup = new THREE.Group();
    const slashMat = new THREE.MeshBasicMaterial({
      color: '#ffea9f',
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const slashRimMat = new THREE.MeshBasicMaterial({
      color: '#ff7030',
      transparent: true,
      opacity: 0.88,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const slashInkMat = new THREE.MeshBasicMaterial({
      color: pal.ink,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.slashOuter = new THREE.Mesh(buildTaperedCrescent(0.68, 0.14, -1.05, 1.55, 28), slashMat);
    this.slashInner = new THREE.Mesh(buildTaperedCrescent(0.69, 0.07, -0.95, 1.45, 24), slashRimMat);
    this.slashInner.position.y = 0.008;
    this.slashInk = new THREE.Mesh(buildTaperedCrescent(0.73, 0.05, -0.85, 1.35, 24), slashInkMat);
    this.slashInk.position.y = -0.008;
    this.slashGroup.add(this.slashInk, this.slashOuter, this.slashInner);
    this.slashGroup.visible = false;
    this.root.add(this.slashGroup);
  }

  applyPose(pose) {
    if (!pose?.joints || !pose?.orientations) return;
    this.rig.pose(pose);

    // Dynamic 2-segment tie swing in local chest frame.
    const deg = Math.PI / 180;
    this.tieUpper.rotation.set(-(pose.tiePitch || 0) * deg, 0, (pose.tieRoll || 0) * deg);
    this.tieLower.rotation.set(-(pose.tiePitch || 0) * 0.65 * deg, 0, (pose.tieRoll || 0) * 0.55 * deg);

    this.updateHead(pose.expression || 'guard', !!pose.blink, pose.glassesPop || 0);

    // Hand shapes & punch/blast scale.
    for (const side of ['left', 'right']) {
      const h = this.hands[side];
      const open = side === 'left' ? pose.leftHandOpen : pose.rightHandOpen;
      const sc = side === 'left' ? (pose.leftHandScale || 1) : (pose.rightHandScale || 1);
      h.relaxed.visible = pose.action === 'walk';
      h.fist.visible = !open && !h.relaxed.visible;
      h.palm.visible = !!open && !h.relaxed.visible;
      h.root.scale.setScalar(sc);
    }

    // Prop is parented directly to the wrist socket.
    if (pose.sealSize > 0.02) {
      this.stampGroup.visible = true;
      this.stampGroup.position.set(0, -0.04, 0.04);
      this.stampGroup.rotation.set((pose.sealAngle || 0) * deg, 0, 0);
      this.stampGroup.scale.setScalar(pose.sealSize);
    } else {
      this.stampGroup.visible = false;
    }

    const { action, t } = pose;
    if (action === 'stamp' && t > 0.42 && t < 0.62) {
      this.slashGroup.visible = true;
      this.slashGroup.position.set(0.05, 1.05, 0.14);
      this.slashGroup.rotation.set(0.14, 0.08, Math.PI * 0.5);
      this.slashGroup.scale.set(1.18, 1.0, 1.20);
    } else {
      this.slashGroup.visible = false;
    }
  }
}
