// Runs in the browser because the worker builds painted materials on canvas.
// Sample CPU skinning in model space independently of the camera and GPU.
import { Vector3 } from 'three';
import { Humanoid3D } from '../src/character/humanoid3d.js';
import { CharacterAnimator } from '../src/character/animator.js';
import { workerCharacter } from '../src/characters/worker/index.js';
import { staff } from '../src/characters/roster.js';
import { bindStaffPaint } from '../src/characters/staff-paint.js';
import { bindWorkerPaint, loadWorkerPaint } from '../src/characters/worker/paint.js';
import { desktopZoom } from '../src/render.js';
import { modelScale, px } from '../src/game.js';

export async function checkWardrobe() {
  const images = new Map();
  for (const { id, profile, portrait, clips } of staff) {
    if (!images.has(portrait.sheet)) {
      const image = new Image();
      image.src = portrait.sheet;
      await image.decode();
      if (image.width !== 1536 || image.height !== 1024) throw Error('Unexpected sheet size for ' + id);
      images.set(portrait.sheet, image);
    }
    const model = new Humanoid3D(profile);
    const animator = new CharacterAnimator(profile, clips);
    model.applyPose(animator.evaluateNominal({ action: 'kick', t: .5 }));
    model.root.updateMatrixWorld(true);
    bindStaffPaint(model, id, { image: images.get(portrait.sheet) });
    for (const side of ['left', 'right']) {
      for (const part of ['UpperArm', 'Thigh', 'Knee']) {
        const mesh = model.root.getObjectByName(side + part + ' skin');
        const { artUV, position } = mesh.geometry.attributes;
        if (artUV?.count !== position.count) throw Error('Missing paint on ' + id + ' ' + part);
        for (let i = 0; i < artUV.count; i++) {
          const x = artUV.getX(i), y = artUV.getY(i);
          if (!(x > 0 && x < 1 && y > 0 && y < 1)) throw Error('Invalid paint on ' + id);
        }
      }
    }
    if (profile.look.jacket) {
      const mesh = model.root.getObjectByName('jacket skin');
      const point = new Vector3();
      for (let i = 0; i < mesh.geometry.attributes.position.count; i++) {
        mesh.getVertexPosition(i, point);
        if (!(point.length() < 3)) throw Error('Invalid jacket skin on ' + id);
      }
    }
  }
}

export async function checkSkinning() {
  const { profile, clips } = workerCharacter;
  const model = new Humanoid3D(profile);
  const animator = new CharacterAnimator(profile, clips);
  const { root, rig } = model;
  const paint = await loadWorkerPaint();
  bindWorkerPaint(model, profile, paint);
  // Measure the silhouette in the default three-quarter view, excluding
  // action props and the overlay. Camera zoom has no effect on this ratio.
  let xMin = Infinity, xMax = -Infinity, yMin = Infinity, yMax = -Infinity;
  const point = new Vector3();
  const pitch = 23 * Math.PI / 180;
  for (const name of ['locks', 'pelvis skin', ...['left', 'right'].flatMap(side =>
    ['Shoe', 'Cuff', 'Elbow skin', 'UpperArm skin', 'Thigh skin', 'Knee skin'].map(part => side + part))]) {
    const mesh = root.getObjectByName(name);
    const { artUV, position } = mesh.geometry.attributes;
    if (mesh.material.uniforms.uPaint?.value !== paint || artUV?.count !== position.count) {
      throw Error('Missing paint on ' + name);
    }
    let coverage = 0;
    for (let i = 0; i < artUV.count; i++) {
      const u = artUV.getX(i), v = artUV.getY(i);
      if (!(u > 0 && u < .43 && v > 0 && v < 1)) throw Error('Paint outside worker study on ' + name);
      if (artUV.getZ(i) > .4) coverage++;
      mesh.getVertexPosition(i, point).applyMatrix4(mesh.matrixWorld);
      const height = point.y * Math.cos(pitch) + point.x * Math.sin(pitch);
      xMin = Math.min(xMin, point.z);
      xMax = Math.max(xMax, point.z);
      yMin = Math.min(yMin, height);
      yMax = Math.max(yMax, height);
    }
    if (!coverage) throw Error('No visible paint on ' + name);
  }
  const aspect = (xMax - xMin) / (yMax - yMin);
  if (!(aspect > .78 && aspect < .91)) throw Error('Guard silhouette ratio ' + aspect);
  const guardHeight = (yMax - yMin) * modelScale * px;
  // Check the fighter against the fixed rooftop artwork as well as the screen.
  // A camera-only change cannot correct an oversized worker next to the doors.
  if (!(guardHeight > 97 && guardHeight < 106)) throw Error('Guard height in rooftop ' + guardHeight);
  for (const [width, height] of [[1280, 720], [1440, 900], [1920, 1080], [2558, 1184]]) {
    const zoom = desktopZoom(width, height, false);
    const fraction = guardHeight * zoom / height;
    if (!(fraction > .115 && fraction < .145)) throw Error('Desktop guard height ' + fraction);
    if (width / zoom > 1628 || height / zoom > 930) throw Error('Camera outside rooftop');
    if (desktopZoom(width, height, true) < zoom * 1.8) throw Error('Close-up too small');
  }
  const near = (a, b, message) => {
    if (!(a.distanceTo(b) < 1e-5)) throw Error(message);
  };
  const skins = root.children.filter(m => m.isSkinnedMesh && m.name.endsWith(' skin'));
  if (skins.length !== 11) throw Error('Missing weighted skin surface');
  for (const mesh of skins) {
    const ink = root.getObjectByName(mesh.name.replace(' skin', ' ink'));
    if (ink.geometry !== mesh.geometry || ink.skeleton !== rig.skeleton || mesh.skeleton !== rig.skeleton) {
      throw Error('Detached ink on ' + mesh.name);
    }
    if (!mesh.geometry.attributes.skinWeight.array.some(w => w > 0 && w < 1)) {
      throw Error('Rigid weights on ' + mesh.name);
    }
  }

  root.rotation.y = 1.3;
  root.scale.set(1.25, 1.19, 1.25);
  const a = new Vector3(), b = new Vector3();
  // Both islands must sample the same pigment and blend weight across
  // the knee. UVs are set once and carried by the moving vertices.
  for (const side of ['left', 'right']) {
    const thigh = root.getObjectByName(side + 'Thigh skin').geometry.attributes.artUV;
    const shin = root.getObjectByName(side + 'Knee skin').geometry.attributes.artUV;
    for (let k = 0; k < 17; k++) {
      a.fromBufferAttribute(thigh, k);
      b.fromBufferAttribute(shin, shin.count - 17 + k);
      near(a, b, side + ' knee paint seam');
    }
  }
  const actions = ['idle', 'walk', 'run', ...Object.keys(clips).filter(key => Array.isArray(clips[key]))];
  for (const action of actions) {
    for (let i = 0; i <= 20; i++) {
      const t = i / 20;
      const pose = animator.evaluateNominal({ action, t, stride: t * Math.PI * 2, speed: 5 });
      model.applyPose(pose);
      root.updateMatrixWorld(true);
      for (const bone of rig.skeleton.bones) {
        a.setFromMatrixPosition(bone.matrixWorld);
        b.copy(rig.positions[bone.name]).applyMatrix4(root.matrixWorld);
        near(a, b, action + ' hierarchy ' + bone.name);
      }
      for (const side of ['left', 'right']) {
        const wrist = model.hands[side].root;
        a.setFromMatrixPosition(wrist.matrixWorld);
        b.copy(pose.joints[side + 'Wrist']).applyMatrix4(root.matrixWorld);
        near(a, b, action + ' wrist offset');
        const thigh = root.getObjectByName(side + 'Thigh skin');
        const shin = root.getObjectByName(side + 'Knee skin');
        const start = shin.geometry.attributes.position.count - 17;
        for (let k = 0; k < 17; k++) {
          thigh.getVertexPosition(k, a);
          shin.getVertexPosition(start + k, b);
          near(a, b, action + ' knee seam');
          const r = a.distanceTo(pose.joints[side + 'Knee']);
          if (!(r > .075 && r < .105)) throw Error(action + ' knee volume');
        }
      }
    }
  }
}
