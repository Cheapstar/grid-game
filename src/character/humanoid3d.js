import * as THREE from 'three';
import { PHYSICS_BODIES } from './rig.js';
import { createInkOutlineMaterial, createOutlinedMesh, createSlamDunkMaterial } from './cel-shader.js';
import { loft, panel } from './geometry.js';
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

// Builds a sculpted 3D cel-shaded humanoid character matching Takehiko Inoue proportions.
export class Humanoid3D {
  constructor(profile) {
    this.profile = profile;
    this.root = new THREE.Group();
    this.bones = {};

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

    const outBody = createInkOutlineMaterial(0.0085, pal.ink);
    const outFine = createInkOutlineMaterial(0.004, pal.ink);

    const matSkin = createSlamDunkMaterial({ color: pal.skin, shadowColor: pal.skinShadow, deepShadowColor: pal.skinDeep, inkColor: pal.ink });
    const matShirt = createSlamDunkMaterial({ color: pal.shirt, shadowColor: pal.shirtShadow, deepShadowColor: pal.shirtDeep, inkColor: pal.ink, hatchStrength: 0.78 });
    const matPants = createSlamDunkMaterial({ color: pal.pants, shadowColor: pal.pantsShadow, deepShadowColor: pal.pantsDeep, inkColor: pal.ink, hatchStrength: 0.85 });
    const matTie = createSlamDunkMaterial({ color: pal.tie, shadowColor: pal.tieShadow, inkColor: pal.ink });
    const matHair = createSlamDunkMaterial({ color: pal.hair, shadowColor: pal.hairShadow, deepShadowColor: '#09070a', inkColor: pal.ink, hatchStrength: 0.45 });
    const matShoe = createSlamDunkMaterial({ color: pal.shoe, shadowColor: pal.shoeShadow, inkColor: pal.ink, hatchStrength: 0.5 });
    const matBelt = createSlamDunkMaterial({ color: pal.belt, shadowColor: '#100b0c', inkColor: pal.ink });
    const matGold = createSlamDunkMaterial({ color: pal.gold, shadowColor: '#997538', inkColor: pal.ink, hatchStrength: 0.25 });

    const d = profile.dimensions;
    for (const name of PHYSICS_BODIES) {
      const g = new THREE.Group();
      this.bones[name] = g;
      this.root.add(g);
    }

    const hips = this.bones.pelvis;
    hips.add(createOutlinedMesh(loft([
      [-0.098, 0.03, 0.052], [-0.079, 0.126, 0.095, -0.012],
      [-0.025, 0.168, 0.127, -0.01], [0.057, 0.155, 0.11], [0.077, 0.114, 0.08],
    ]), matPants, outBody));
    const belt = createOutlinedMesh(new THREE.CylinderGeometry(0.159, 0.162, 0.04, 24), matBelt, outFine);
    belt.scale.z = 0.74;
    belt.position.y = 0.06;
    const buckle = createOutlinedMesh(new THREE.BoxGeometry(0.059, 0.043, 0.012), matGold, outFine);
    buckle.position.set(0, 0.06, 0.121);
    const inset = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.025, 0.014), matBelt);
    inset.position.set(0, 0.06, 0.123);
    hips.add(belt, buckle, inset);

    const shirt = this.bones.chest;
    // Loose cotton tucked at the waistband, with uneven gathers on both sides.
    const chestGeo = loft([
      [0.002, 0.117, 0.084], [0.076, 0.142, 0.101], [0.103, 0.165, 0.117],
      [0.119, 0.152, 0.104], [0.157, 0.164, 0.117], [0.18, 0.157, 0.111],
      [0.33, 0.185, 0.126], [0.406, 0.191, 0.109], [0.445, 0.152, 0.091],
      [0.472, 0.067, 0.072], [0.475, 0.001, 0.001],
    ], 28, (p, a, row) => {
      if (row >= 2 && row <= 5) {
        p.y += 0.017 * Math.sin(3 * a + row * 0.6);
        p.x += 0.009 * Math.cos(5 * a - row * 0.4);
      }
      if (row >= 5 && row <= 7) p.z += 0.005 * Math.sin(7 * a);
    });
    shirt.add(createOutlinedMesh(chestGeo, matShirt, outBody));

    const collar = createOutlinedMesh(new THREE.CylinderGeometry(0.08, 0.1, 0.053, 16), matShirt, outFine);
    collar.position.set(0, 0.455, 0.006);
    shirt.add(collar);
    for (const s of [-1, 1]) {
      const point = createOutlinedMesh(panel([
        [0.004 * s, 0.012], [0.059 * s, 0.048], [0.101 * s, 0.01], [0.061 * s, -0.058],
      ]), matShirt, outFine);
      point.rotation.set(-0.37, s * 0.28, 0);
      point.position.set(0, 0.427, 0.115);
      shirt.add(point);
    }

    const pocket = createOutlinedMesh(panel([
      [-0.038, 0.044], [0.038, 0.044], [0.038, -0.026], [0, -0.044], [-0.038, -0.026],
    ]), matShirt, outFine);
    pocket.rotation.set(0.07, 0.38, 0);
    pocket.position.set(0.09, 0.286, 0.111);
    shirt.add(pocket);

    const knot = createOutlinedMesh(new THREE.CylinderGeometry(0.03, 0.017, 0.043, 6), matTie, outFine);
    knot.position.set(0, 0.415, 0.133);
    shirt.add(knot);
    this.tieUpper = new THREE.Group();
    this.tieUpper.position.set(0, 0.397, 0.138);
    const tieMid = createOutlinedMesh(panel([
      [-0.013, 0], [0.013, 0], [0.025, -0.165], [-0.025, -0.165],
    ]), matTie, outFine);
    this.tieUpper.add(tieMid);
    this.tieLower = new THREE.Group();
    this.tieLower.position.y = -0.162;
    this.tieLower.add(createOutlinedMesh(panel([
      [-0.025, 0], [0.025, 0], [0.034, -0.108], [0, -0.145], [-0.034, -0.108],
    ]), matTie, outFine));
    this.tieUpper.add(this.tieLower);
    shirt.add(this.tieUpper);

    this.updateHead = buildHead(this.bones.head, pal, {
      skin: matSkin, hair: matHair, fine: outFine, ink: outBody,
    });

    // Arms (Rolled sleeves + forearms + wristwatch + switchable Fist / Open Pak Mei Palm)
    this.hands = {};
    for (const side of ['left', 'right']) {
      const upperGroup = this.bones[`${side}UpperArm`];
      const uLen = d.upperArmLength;
      const sleeveGeo = loft([
        [-0.24, 0.049, 0.049], [-0.214, 0.073, 0.071], [-0.178, 0.081, 0.08],
        [-0.161, 0.065, 0.064], [-0.132, 0.073, 0.076], [-0.045, 0.078, 0.085],
        [0.011, 0.075, 0.076], [0.047, 0.051, 0.055], [0.057, 0.001, 0.001],
      ], 16, (p, a, row) => {
        if (row >= 2 && row <= 4) p.y += Math.sin(a * 2 + row) * 0.013;
      });
      const cuff = createOutlinedMesh(new THREE.CylinderGeometry(0.08, 0.073, 0.058, 16), matShirt, outFine);
      cuff.position.y = -0.227;
      cuff.rotation.x = 0.08;
      upperGroup.add(createOutlinedMesh(sleeveGeo, matShirt, outBody), cuff);
      upperGroup.add(createOutlinedMesh(latheSegment([
        [0.049, -0.23], [0.051, -0.258], [0.048, -uLen],
        [0.033, -uLen - 0.031], [0.001, -uLen - 0.042],
      ]), matSkin, outFine));

      const foreGroup = this.bones[`${side}Forearm`];
      const fLen = d.forearmLength;
      const foreGeo = latheSegment([
        [0.001, 0.035],
        [0.048, 0.015],
        [0.055, -0.065],
        [0.041, -0.19],
        [0.034, -fLen],
        [0.001, -fLen - 0.01],
      ], 12);
      foreGroup.add(createOutlinedMesh(foreGeo, matSkin, outBody));

      if (side === 'left') {
        const band = createOutlinedMesh(new THREE.CylinderGeometry(0.039, 0.039, 0.022, 12), matBelt, outFine);
        band.position.y = -fLen + 0.045;
        const dial = createOutlinedMesh(new THREE.CylinderGeometry(0.018, 0.018, 0.012, 10), matGold, outFine);
        dial.rotation.z = Math.PI / 2;
        dial.position.set(0.038, -fLen + 0.045, 0);
        foreGroup.add(band, dial);
      }

      const handRoot = new THREE.Group();
      handRoot.position.y = -fLen;
      const fist = new THREE.Group();
      const palm = new THREE.Group();
      const handSide = side === 'left' ? 1 : -1;
      for (const hand of [palm, fist]) {
        const closed = hand === fist;
        const base = createOutlinedMesh(loft([
          [-0.087, 0.018, 0.04], [-0.072, 0.029, 0.052],
          [-0.031, 0.033, 0.045], [0.008, 0.031, 0.031],
        ], 12), matSkin, outFine);
        const thumb = createOutlinedMesh(new THREE.CapsuleGeometry(0.016, 0.046, 4, 8), matSkin, outFine);
        thumb.position.set(-handSide * 0.031, -0.048, closed ? 0.019 : 0.049);
        thumb.rotation.x = closed ? 1 : -0.64;
        hand.add(base, thumb);
        for (let i = 0; i < 4; i++) {
          const len = closed ? 0.03 : [0.047, 0.064, 0.074, 0.064][i];
          const finger = createOutlinedMesh(new THREE.CapsuleGeometry(closed ? 0.015 : 0.011, len, 3, 6), matSkin, outFine);
          finger.position.set(-handSide * (closed ? 0.016 : 0), closed ? -0.079 : -0.08 - len * 0.5, (i - 1.5) * 0.025);
          finger.rotation.set(closed ? 0 : (1.5 - i) * 0.11, 0, handSide * (closed ? -1.14 : -0.1));
          hand.add(finger);
        }
      }
      palm.rotation.x = -0.48;
      handRoot.add(fist, palm);
      foreGroup.add(handRoot);
      this.hands[side] = { root: handRoot, fist, palm };
    }

    // Legs (Sculpted thighs, calves, knee caps, and leather dress shoes)
    for (const side of ['left', 'right']) {
      const thighLen = d.thighLength;
      // Pleated trousers, rounded knee and a small break above the shoe.
      const thighGeo = loft([
        [-thighLen - 0.065, 0.002, 0.002], [-thighLen - 0.052, 0.052, 0.052],
        [-thighLen, 0.073, 0.082, 0.008], [-0.36, 0.078, 0.084],
        [-0.332, 0.073, 0.08], [-0.22, 0.086, 0.097],
        [-0.071, 0.095, 0.112], [0.019, 0.091, 0.105], [0.061, 0.066, 0.074], [0.076, 0.001, 0.001],
      ], 16, (p, a, row) => {
        if (row === 3 || row === 4) p.y += 0.013 * Math.sin(a * 2);
      });
      this.bones[side + 'Thigh'].add(createOutlinedMesh(thighGeo, matPants, outBody));

      const shinLen = d.shinLength;
      const shinGeo = loft([
        [-shinLen - 0.01, 0.063, 0.074], [-shinLen + 0.014, 0.072, 0.078],
        [-shinLen + 0.04, 0.065, 0.067], [-shinLen + 0.07, 0.074, 0.072],
        [-0.285, 0.068, 0.068], [-0.121, 0.076, 0.084, -0.008],
        [-0.057, 0.07, 0.074], [-0.035, 0.076, 0.081],
        [0.012, 0.07, 0.073], [0.056, 0.04, 0.046], [0.064, 0.002, 0.002],
      ], 16, (p, a, row) => {
        if (row === 2 || row === 3 || row === 7) p.y += 0.016 * Math.cos(2 * a + row);
      });
      this.bones[side + 'Shin'].add(createOutlinedMesh(shinGeo, matPants, outBody));

      const footGroup = this.bones[side + 'Foot'];
      // Cross sections run heel to toe so the instep meets the trouser cuff.
      const shoeGeo = loft([
        [-0.071, 0.001, 0.001, 0.019], [-0.059, 0.046, 0.049, 0.009],
        [-0.01, 0.055, 0.066, -0.004], [0.047, 0.053, 0.065, -0.001],
        [0.091, 0.056, 0.044, 0.017], [0.141, 0.063, 0.033, 0.031],
        [0.193, 0.058, 0.032, 0.033], [0.224, 0.041, 0.022, 0.035], [0.235, 0.001, 0.001, 0.039],
      ], 14);
      shoeGeo.rotateX(Math.PI * 0.5);
      const shoeUpper = createOutlinedMesh(shoeGeo, matShoe, outFine);
      const shoeWelt = createOutlinedMesh(loft([
        [-0.078, 0.001, 0.001, 0.08], [-0.078, 0.059, 0.14, 0.08], [-0.057, 0.065, 0.149, 0.08],
        [-0.052, 0.001, 0.001, 0.08],
      ], 20, (p, a) => {
        p.x *= 1.2 - 0.2 * Math.sin(a) ** 2;
      }), matBelt, outFine);
      const shoeHeel = createOutlinedMesh(new THREE.CylinderGeometry(0.052, 0.049, 0.023, 12), matBelt, outFine);
      shoeHeel.position.set(0, -0.068, -0.013);
      footGroup.add(shoeUpper, shoeWelt, shoeHeel);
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
    this.bones.rightForearm.add(this.stampGroup);

    // 3D Kinetic Strike Ribbon (Inoue tapered sumi-ink & ember-gold slash crescent)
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

    // The kick leaves two thin brush strokes in the hip-to-heel plane.
    this.kickTrail = new THREE.Group();
    for (const [radius, width, span, color] of [
      [1, 0.048, 1.98, '#ffcd78'], [1.012, 0.019, 1.57, '#fff7dc'], [0.926, 0.011, 1.76, '#ffd595'],
    ]) {
      const material = new THREE.MeshBasicMaterial({
        color, transparent: true, side: THREE.DoubleSide, depthWrite: false,
      });
      const arc = new THREE.Mesh(buildTaperedCrescent(radius, width, -span, span), material);
      arc.rotation.z = Math.PI / 2;
      this.kickTrail.add(arc);
    }
    this.root.add(this.kickTrail);
  }

  applyPose(pose) {
    if (!pose?.joints || !pose?.orientations) return;
    const j = pose.joints;
    const o = pose.orientations;

    const jointForBody = {
      pelvis: 'pelvis',
      chest: 'pelvis',
      head: 'head',
      leftThigh: 'leftHip',
      leftShin: 'leftKnee',
      leftFoot: 'leftAnkle',
      rightThigh: 'rightHip',
      rightShin: 'rightKnee',
      rightFoot: 'rightAnkle',
      leftUpperArm: 'leftShoulder',
      leftForearm: 'leftElbow',
      rightUpperArm: 'rightShoulder',
      rightForearm: 'rightElbow',
    };

    for (const bodyName of PHYSICS_BODIES) {
      const group = this.bones[bodyName];
      const p = j[jointForBody[bodyName]];
      const q = o[bodyName];
      if (!group || !p || !q) continue;

      group.position.copy(p);
      group.quaternion.set(q.x, q.y, q.z, q.w);
    }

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
      h.fist.visible = !open;
      h.palm.visible = !!open;
      h.root.scale.setScalar(sc);
    }

    // Giant Stamp prop on right wrist.
    if (pose.sealSize > 0.02) {
      this.stampGroup.visible = true;
      this.stampGroup.position.set(0, -this.profile.dimensions.forearmLength - 0.04, 0.04);
      this.stampGroup.rotation.set((pose.sealAngle || 0) * deg, 0, 0);
      this.stampGroup.scale.setScalar(pose.sealSize);
    } else {
      this.stampGroup.visible = false;
    }

    // 3D tapered kinetic slash trails aligned to active strike limb.
    const action = pose.action;
    const t = pose.t || 0;
    const trail = this.kickTrail;
    const hook = action === 'hookKick';
    const sweepTime = hook ? t - 0.06 : t;
    trail.visible = (action === 'kick' || hook) && sweepTime > 0.29 && sweepTime < 0.54;
    if (trail.visible) {
      const hip = hook ? j.rightHip : j.leftHip;
      const heel = hook ? j.rightAnkle : j.leftAnkle;
      const x = heel.x - hip.x, y = heel.y - hip.y, z = heel.z - hip.z;
      trail.position.copy(hip);
      trail.rotation.set(-Math.atan2(y, Math.hypot(x, z)) + 0.05, Math.atan2(x, z), hook ? 0.74 : 0, 'YXZ');
      trail.scale.setScalar(Math.hypot(x, y, z) * 1.04);
      const opacity = Math.min(1, (sweepTime - 0.29) / 0.06, (0.54 - sweepTime) / 0.12);
      for (const arc of trail.children) arc.material.opacity = opacity;
    }
    if (action === 'punch' && t > 0.20 && t < 0.46) {
      this.slashGroup.visible = true;
      this.slashGroup.position.set(j.chest.x, j.rightWrist.y, j.chest.z + 0.12);
      this.slashGroup.rotation.set(-0.18, -0.15, 0.24);
      this.slashGroup.scale.set(0.84, 1.0, 0.95);
    } else if (action === 'stamp' && t > 0.42 && t < 0.62) {
      this.slashGroup.visible = true;
      this.slashGroup.position.set(0.05, 1.05, 0.14);
      this.slashGroup.rotation.set(0.14, 0.08, Math.PI * 0.5);
      this.slashGroup.scale.set(1.18, 1.0, 1.20);
    } else {
      this.slashGroup.visible = false;
    }
  }
}
