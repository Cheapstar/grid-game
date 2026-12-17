import * as THREE from 'three';
import { PHYSICS_BODIES } from './rig.js';
import { createInkOutlineMaterial, createOutlinedMesh, createSlamDunkMaterial } from './cel-shader.js';

function drawInoueFaceTexture(canvas, expression, blink) {
  const c = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  c.clearRect(0, 0, w, h);

  const ink = '#130b0f';
  const cheek = '#b86843';
  const white = '#f7ebd4';
  c.lineCap = 'round';
  c.lineJoin = 'round';

  // Subtle cheekbone & nose bridge manga cross-hatching.
  c.strokeStyle = 'rgba(72, 34, 24, 0.34)';
  c.lineWidth = 1.6;
  for (let i = 0; i < 6; i++) {
    c.beginPath();
    c.moveTo(54 + i * 5, 138);
    c.lineTo(48 + i * 5, 148);
    c.moveTo(166 + i * 5, 138);
    c.lineTo(160 + i * 5, 148);
    c.stroke();
  }

  // Nose bridge & nostrils (realistic Inoue ink shadow).
  c.strokeStyle = ink;
  c.lineWidth = 3.2;
  c.beginPath();
  c.moveTo(128, 108);
  c.lineTo(126, 146);
  c.lineTo(134, 151);
  c.stroke();
  c.fillStyle = cheek;
  c.beginPath();
  c.moveTo(126, 112);
  c.lineTo(116, 148);
  c.lineTo(126, 148);
  c.closePath();
  c.fill();

  // Heavy Takehiko Inoue expressive eyebrows.
  const furrow = expression === 'yell' ? 10 : expression === 'grit' ? 7 : 4;
  c.strokeStyle = ink;
  c.lineWidth = 6.5;
  c.beginPath();
  c.moveTo(72, 92 - furrow * 0.4);
  c.lineTo(112, 96 + furrow);
  c.moveTo(184, 92 - furrow * 0.4);
  c.lineTo(144, 96 + furrow);
  c.stroke();

  // Intense narrow anime eyes.
  const drawEye = (cx, dir) => {
    if (blink) {
      c.strokeStyle = ink;
      c.lineWidth = 4;
      c.beginPath();
      c.moveTo(cx - 16, 114);
      c.lineTo(cx + 16, 114);
      c.stroke();
      return;
    }
    const openY = expression === 'impact' ? 13 : 9;
    c.fillStyle = white;
    c.strokeStyle = ink;
    c.lineWidth = 3.6;
    c.beginPath();
    c.moveTo(cx - 17, 112 - dir * 3);
    c.lineTo(cx + 17, 112 + dir * 2);
    c.lineTo(cx + 13, 112 + openY);
    c.lineTo(cx - 13, 112 + openY);
    c.closePath();
    c.fill();
    c.stroke();

    c.fillStyle = ink;
    c.beginPath();
    c.arc(cx + dir * 2, 115, 5.2, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = white;
    c.beginPath();
    c.arc(cx + dir * 3.5, 113.5, 1.6, 0, Math.PI * 2);
    c.fill();
  };
  drawEye(95, 1);
  drawEye(161, -1);

  // Mouth & jaw grit/yell.
  c.strokeStyle = ink;
  c.lineWidth = 3.4;
  if (expression === 'yell' || expression === 'impact') {
    c.fillStyle = '#471520';
    c.beginPath();
    c.moveTo(104, 174);
    c.quadraticCurveTo(128, 166, 152, 174);
    c.lineTo(146, 194);
    c.quadraticCurveTo(128, 199, 110, 194);
    c.closePath();
    c.fill();
    c.stroke();
    c.fillStyle = white;
    c.fillRect(112, 173, 32, 6);
  } else if (expression === 'grit') {
    c.fillStyle = white;
    c.beginPath();
    c.rect(108, 175, 40, 9);
    c.fill();
    c.stroke();
    c.beginPath();
    c.moveTo(118, 175);
    c.lineTo(118, 184);
    c.moveTo(128, 175);
    c.lineTo(128, 184);
    c.moveTo(138, 175);
    c.lineTo(138, 184);
    c.stroke();
  } else {
    c.beginPath();
    c.moveTo(110, 179);
    c.lineTo(128, 177);
    c.lineTo(146, 176);
    c.stroke();
  }
}

function latheSegment(points, radialSegs = 14) {
  const pts = points.map(([r, y]) => new THREE.Vector2(r, y));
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
    this.lastExpression = '';
    this.lastBlink = false;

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

    const outBody = createInkOutlineMaterial(0.011, pal.ink);
    const outFine = createInkOutlineMaterial(0.007, pal.ink);

    const matSkin = createSlamDunkMaterial({ color: pal.skin, shadowColor: pal.skinShadow, deepShadowColor: pal.skinDeep, inkColor: pal.ink });
    const matShirt = createSlamDunkMaterial({ color: pal.shirt, shadowColor: pal.shirtShadow, deepShadowColor: pal.shirtDeep, inkColor: pal.ink, hatchStrength: 0.78 });
    const matPants = createSlamDunkMaterial({ color: pal.pants, shadowColor: pal.pantsShadow, deepShadowColor: pal.pantsDeep, inkColor: pal.ink, hatchStrength: 0.85 });
    const matTie = createSlamDunkMaterial({ color: pal.tie, shadowColor: pal.tieShadow, inkColor: pal.ink });
    const matHair = createSlamDunkMaterial({ color: pal.hair, shadowColor: pal.hairShadow, deepShadowColor: '#09070a', inkColor: pal.ink, hatchStrength: 0.45 });
    const matShoe = createSlamDunkMaterial({ color: pal.shoe, shadowColor: pal.shoeShadow, inkColor: pal.ink, hatchStrength: 0.5 });
    const matBelt = createSlamDunkMaterial({ color: pal.belt, shadowColor: '#100b0c', inkColor: pal.ink });
    const matGold = createSlamDunkMaterial({ color: pal.gold, shadowColor: '#997538', inkColor: pal.ink, hatchStrength: 0.25 });

    this.faceCanvas = document.createElement('canvas');
    this.faceCanvas.width = 256;
    this.faceCanvas.height = 256;
    drawInoueFaceTexture(this.faceCanvas, 'guard', false);
    this.faceTex = new THREE.CanvasTexture(this.faceCanvas);
    this.faceTex.colorSpace = THREE.SRGBColorSpace;
    const matFace = createSlamDunkMaterial({
      color: pal.skin,
      shadowColor: pal.skinShadow,
      deepShadowColor: pal.skinDeep,
      inkColor: pal.ink,
      hatchStrength: 0.5,
      map: this.faceTex,
    });

    const d = profile.dimensions;
    for (const name of PHYSICS_BODIES) {
      const g = new THREE.Group();
      this.bones[name] = g;
      this.root.add(g);
    }

    // 1. Pelvis + Leather Belt + Brass Buckle
    const pelvisMesh = createOutlinedMesh(
      latheSegment([[0.001, -0.08], [0.125, -0.06], [0.145, 0.0], [0.128, 0.08], [0.001, 0.10]], 16),
      matPants,
      outBody,
    );
    pelvisMesh.scale.set(1.06, 1.0, 0.78);
    this.bones.pelvis.add(pelvisMesh);

    const beltMesh = createOutlinedMesh(new THREE.CylinderGeometry(0.138, 0.142, 0.042, 16), matBelt, outFine);
    beltMesh.scale.set(1.06, 1, 0.78);
    beltMesh.position.y = 0.062;
    this.bones.pelvis.add(beltMesh);

    const buckle = createOutlinedMesh(new THREE.BoxGeometry(0.05, 0.045, 0.025), matGold, outFine);
    buckle.position.set(0, 0.062, 0.112);
    this.bones.pelvis.add(buckle);

    // 2. Chest (V-taper athletic dress shirt + collar + 2-segment dynamic tie)
    const chestGeo = latheSegment([
      [0.001, -0.04],
      [0.122, 0.0],
      [0.138, 0.16],
      [0.172, 0.34],
      [0.162, 0.43],
      [0.072, 0.46],
      [0.001, 0.47],
    ], 16);
    const chestMesh = createOutlinedMesh(chestGeo, matShirt, outBody);
    chestMesh.scale.set(1.14, 1.0, 0.66);
    this.bones.chest.add(chestMesh);

    // Shirt collar & placket seam
    const collar = createOutlinedMesh(new THREE.CylinderGeometry(0.078, 0.095, 0.06, 12), matShirt, outFine);
    collar.position.set(0, 0.455, 0.008);
    this.bones.chest.add(collar);

    const pocket = createOutlinedMesh(new THREE.BoxGeometry(0.062, 0.072, 0.014), matShirt, outFine);
    pocket.position.set(0.085, 0.28, 0.105);
    this.bones.chest.add(pocket);

    // Articulated 2-segment crimson tie hanging from collar
    this.tieUpper = new THREE.Group();
    this.tieUpper.position.set(0, 0.43, 0.108);
    const knot = createOutlinedMesh(new THREE.ConeGeometry(0.028, 0.05, 6), matTie, outFine);
    knot.rotation.x = Math.PI;
    knot.position.set(0, -0.015, 0.01);
    this.tieUpper.add(knot);
    const tieMid = createOutlinedMesh(new THREE.BoxGeometry(0.042, 0.19, 0.012), matTie, outFine);
    tieMid.position.set(0, -0.12, 0.008);
    this.tieUpper.add(tieMid);

    this.tieLower = new THREE.Group();
    this.tieLower.position.set(0, -0.21, 0.008);
    const tieBlade = createOutlinedMesh(new THREE.ConeGeometry(0.032, 0.19, 4), matTie, outFine);
    tieBlade.rotation.y = Math.PI / 4;
    tieBlade.rotation.x = Math.PI;
    tieBlade.scale.set(1.0, 1.0, 0.25);
    tieBlade.position.set(0, -0.09, 0);
    this.tieLower.add(tieBlade);
    this.tieUpper.add(this.tieLower);
    this.bones.chest.add(this.tieUpper);

    // 3. Head (Neck + realistic Takehiko Inoue sculpted jawline, face plate, hair, glasses)
    const neckMesh = createOutlinedMesh(new THREE.CylinderGeometry(0.055, 0.064, 0.13, 12), matSkin, outFine);
    neckMesh.position.set(0, -0.075, 0);
    this.bones.head.add(neckMesh);

    const skullGeo = new THREE.SphereGeometry(0.112, 18, 14);
    const skull = createOutlinedMesh(skullGeo, matSkin, outBody);
    skull.scale.set(0.84, 1.06, 0.96);
    skull.position.set(0, 0.02, -0.005);
    this.bones.head.add(skull);

    // Face front curved patch mapped with the dynamic Inoue ink face texture
    const facePatchGeo = new THREE.SphereGeometry(0.114, 16, 12, -Math.PI * 0.38, Math.PI * 0.76, Math.PI * 0.24, Math.PI * 0.56);
    const facePatch = new THREE.Mesh(facePatchGeo, matFace);
    facePatch.rotation.y = Math.PI * 0.5;
    facePatch.scale.set(0.96, 1.06, 0.84);
    facePatch.position.set(0, 0.015, -0.003);
    this.bones.head.add(facePatch);

    // Ears
    for (const sx of [-1, 1]) {
      const ear = createOutlinedMesh(new THREE.SphereGeometry(0.024, 8, 8), matSkin, outFine);
      ear.scale.set(0.55, 1.35, 0.85);
      ear.position.set(sx * 0.092, 0.01, -0.01);
      this.bones.head.add(ear);
    }

    // Tousled Takehiko Inoue dark hair crown & locks
    const hairCrown = createOutlinedMesh(
      new THREE.SphereGeometry(0.118, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62),
      matHair,
      outBody,
    );
    hairCrown.scale.set(0.90, 1.06, 1.02);
    hairCrown.position.set(0, 0.032, -0.012);
    hairCrown.rotation.x = -0.18;
    this.bones.head.add(hairCrown);

    const hairBack = createOutlinedMesh(new THREE.SphereGeometry(0.104, 12, 10), matHair, outFine);
    hairBack.scale.set(0.95, 1.0, 0.90);
    hairBack.position.set(0, 0.008, -0.032);
    this.bones.head.add(hairBack);
    for (const [nx, ny, nz, rx, rz] of [
      [-0.048, -0.068, -0.082, 0.25, 0.14],
      [0, -0.072, -0.088, 0.28, 0],
      [0.048, -0.068, -0.082, 0.25, -0.14],
    ]) {
      const nape = createOutlinedMesh(new THREE.ConeGeometry(0.030, 0.072, 5), matHair, outFine);
      nape.position.set(nx, ny, nz);
      nape.rotation.set(Math.PI + rx, 0, rz);
      this.bones.head.add(nape);
    }

    for (const [bx, by, bz, rx, rz, s] of [
      [-0.055, 0.085, 0.085, 0.38, 0.25, 1.0],
      [-0.015, 0.095, 0.095, 0.42, 0.05, 1.15],
      [0.032, 0.092, 0.092, 0.40, -0.18, 1.1],
      [0.072, 0.075, 0.076, 0.35, -0.38, 0.9],
      [-0.082, 0.04, 0.03, 0.2, 0.45, 0.85],
      [0.082, 0.04, 0.03, 0.2, -0.45, 0.85],
    ]) {
      const spike = createOutlinedMesh(new THREE.ConeGeometry(0.028 * s, 0.095 * s, 5), matHair, outFine);
      spike.position.set(bx, by, bz);
      spike.rotation.set(rx + Math.PI * 0.5, 0, rz);
      this.bones.head.add(spike);
    }

    // Rectangular Glasses group (pops off along +Z/+Y during heavy impact)
    this.glassesGroup = new THREE.Group();
    this.glassesGroup.position.set(0, 0.026, 0.105);
    const matFrame = createSlamDunkMaterial({ color: '#171115', shadowColor: '#090608', inkColor: pal.ink });
    const matLens = new THREE.MeshBasicMaterial({ color: '#9ed9e8', transparent: true, opacity: 0.26 });
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.008, 0.008), matFrame);
    this.glassesGroup.add(bridge);
    for (const sx of [-1, 1]) {
      const rim = new THREE.Mesh(new THREE.BoxGeometry(0.054, 0.032, 0.009), matFrame);
      rim.position.set(sx * 0.038, 0, 0);
      const lens = new THREE.Mesh(new THREE.PlaneGeometry(0.044, 0.023), matLens);
      lens.position.set(sx * 0.038, 0, 0.0055);
      const temple = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.007, 0.11), matFrame);
      temple.position.set(sx * 0.066, 0.004, -0.052);
      this.glassesGroup.add(rim, lens, temple);
    }
    this.bones.head.add(this.glassesGroup);

    // 4. Arms (Rolled sleeves + forearms + wristwatch + switchable Fist / Open Pak Mei Palm)
    this.hands = {};
    for (const side of ['left', 'right']) {
      const upperGroup = this.bones[`${side}UpperArm`];
      const uLen = d.upperArmLength;
      // Shoulder cap + rolled white shirtsleeve + muscular bicep emerging below cuff
      const sleeveGeo = latheSegment([
        [0.001, 0.05],
        [0.058, 0.025],
        [0.064, -0.04],
        [0.056, -0.17],
        [0.065, -0.19],
        [0.063, -0.22],
        [0.048, -0.225],
      ], 14);
      upperGroup.add(createOutlinedMesh(sleeveGeo, matShirt, outBody));
      const bicepGeo = latheSegment([
        [0.048, -0.215],
        [0.050, -0.26],
        [0.044, -uLen],
        [0.001, -uLen - 0.02],
      ], 12);
      upperGroup.add(createOutlinedMesh(bicepGeo, matSkin, outBody));

      const foreGroup = this.bones[`${side}Forearm`];
      const fLen = d.forearmLength;
      const foreGeo = latheSegment([
        [0.001, 0.035],
        [0.045, 0.015],
        [0.051, -0.07],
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
      const fist = createOutlinedMesh(new THREE.DodecahedronGeometry(0.045, 0), matSkin, outFine);
      fist.scale.set(0.9, 1.15, 1.05);
      fist.position.set(0, -0.042, 0.008);

      const palm = new THREE.Group();
      const palmBase = createOutlinedMesh(new THREE.BoxGeometry(0.036, 0.088, 0.068), matSkin, outFine);
      palmBase.position.set(0, -0.045, 0.012);
      const thumb = createOutlinedMesh(new THREE.BoxGeometry(0.022, 0.042, 0.024), matSkin, outFine);
      thumb.position.set(0, -0.032, 0.054);
      thumb.rotation.x = 0.45;
      palm.add(palmBase, thumb);
      palm.visible = false;

      handRoot.add(fist, palm);
      foreGroup.add(handRoot);
      this.hands[side] = { root: handRoot, fist, palm };
    }

    // 5. Legs (Sculpted thighs, calves, knee caps, and leather dress shoes)
    for (const side of ['left', 'right']) {
      const thighLen = d.thighLength;
      const thighGeo = latheSegment([
        [0.001, 0.07],
        [0.090, 0.04],
        [0.096, -0.06],
        [0.084, -0.24],
        [0.068, -thighLen],
        [0.001, -thighLen - 0.03],
      ], 14);
      this.bones[`${side}Thigh`].add(createOutlinedMesh(thighGeo, matPants, outBody));

      const shinLen = d.shinLength;
      const shinGeo = latheSegment([
        [0.001, 0.05],
        [0.068, 0.02],
        [0.076, -0.14],
        [0.058, -0.32],
        [0.052, -shinLen + 0.02],
        [0.001, -shinLen],
      ], 14);
      this.bones[`${side}Shin`].add(createOutlinedMesh(shinGeo, matPants, outBody));

      const footGroup = this.bones[`${side}Foot`];
      const shoeGeo = latheSegment([
        [0.001, -0.042],
        [0.043, -0.022],
        [0.047, 0.045],
        [0.048, 0.150],
        [0.036, 0.215],
        [0.018, 0.242],
        [0.001, 0.250],
      ], 14);
      shoeGeo.rotateX(Math.PI * 0.5);
      const shoeUpper = createOutlinedMesh(shoeGeo, matShoe, outFine);
      shoeUpper.scale.set(0.95, 0.62, 1.0);
      shoeUpper.position.set(0, -0.038, 0);
      const shoeWelt = createOutlinedMesh(new THREE.CylinderGeometry(0.044, 0.046, 0.018, 12), matBelt, outFine);
      shoeWelt.scale.set(0.98, 1.0, 2.55);
      shoeWelt.position.set(0, -0.064, 0.092);
      const shoeHeel = createOutlinedMesh(new THREE.CylinderGeometry(0.041, 0.039, 0.024, 10), matBelt, outFine);
      shoeHeel.scale.set(1.0, 1.0, 1.15);
      shoeHeel.position.set(0, -0.067, -0.004);
      footGroup.add(shoeUpper, shoeWelt, shoeHeel);
    }

    // 6. Giant "REJECT" Stamp Prop (attached to rightWrist during stamp special)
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

    // 7. 3D Kinetic Strike Ribbon (Inoue tapered sumi-ink & ember-gold slash crescent)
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
    const j = pose.joints;
    const o = pose.orientations;

    const jointForBody = {
      pelvis: 'pelvis',
      chest: 'pelvis',
      head: 'chest',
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

      if (bodyName === 'head') {
        // Head mesh origin is centered at skull center while joint pose.joints.head is skull center.
        group.position.set(j.head.x, j.head.y, j.head.z);
      } else {
        group.position.set(p.x, p.y, p.z);
      }
      group.quaternion.set(q.x, q.y, q.z, q.w);
    }

    // Dynamic 2-segment tie swing in local chest frame.
    const deg = Math.PI / 180;
    this.tieUpper.rotation.set(-(pose.tiePitch || 0) * deg, 0, (pose.tieRoll || 0) * deg);
    this.tieLower.rotation.set(-(pose.tiePitch || 0) * 0.65 * deg, 0, (pose.tieRoll || 0) * 0.55 * deg);

    // Glasses slip/pop on big impacts.
    const pop = pose.glassesPop || 0;
    this.glassesGroup.position.set(0, 0.026 + pop * 0.16, 0.105 + pop * 0.14);
    this.glassesGroup.rotation.set(-pop * 0.38, 0, pop * 0.14);

    // Hand shapes & punch/blast scale.
    for (const side of ['left', 'right']) {
      const h = this.hands[side];
      const open = side === 'left' ? pose.leftHandOpen : pose.rightHandOpen;
      const sc = side === 'left' ? (pose.leftHandScale || 1) : (pose.rightHandScale || 1);
      h.fist.visible = !open;
      h.palm.visible = !!open;
      h.root.scale.setScalar(sc);
    }

    // Face expression texture update only when changed.
    const expr = pose.expression || 'guard';
    const blink = !!pose.blink;
    if (expr !== this.lastExpression || blink !== this.lastBlink) {
      drawInoueFaceTexture(this.faceCanvas, expr, blink);
      this.faceTex.needsUpdate = true;
      this.lastExpression = expr;
      this.lastBlink = blink;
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
    if (action === 'punch' && t > 0.20 && t < 0.46) {
      this.slashGroup.visible = true;
      this.slashGroup.position.set(j.chest.x, j.rightWrist.y, j.chest.z + 0.12);
      this.slashGroup.rotation.set(-0.18, -0.15, 0.24);
      this.slashGroup.scale.set(0.84, 1.0, 0.95);
    } else if (action === 'kick' && t > 0.24 && t < 0.54) {
      this.slashGroup.visible = true;
      this.slashGroup.position.set(j.pelvis.x, j.pelvis.y + 0.18, j.pelvis.z + 0.12);
      this.slashGroup.rotation.set(0.28, -0.22, -1.16);
      this.slashGroup.scale.set(1.08, 1.0, 1.12);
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
