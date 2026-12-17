import * as THREE from 'three';
import { createOutlinedMesh, createSlamDunkMaterial } from './cel-shader.js';
import { loft } from './geometry.js';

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

  // Nose shadow and nostrils.
  c.strokeStyle = ink;
  c.lineWidth = 3.2;
  c.beginPath();
  c.moveTo(128, 129);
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

  // Eyebrows.
  const furrow = expression === 'yell' ? 10 : expression === 'grit' ? 7 : 1;
  c.strokeStyle = ink;
  c.lineWidth = 6.5;
  c.beginPath();
  c.moveTo(72, 92 - furrow * 0.4);
  c.lineTo(112, 96 + furrow);
  c.moveTo(184, 92 - furrow * 0.4);
  c.lineTo(144, 96 + furrow);
  c.stroke();

  // Eyes.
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
    const openY = expression === 'impact' ? 17 : 14;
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
    c.arc(cx + dir * 2, 118, 7, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = white;
    c.beginPath();
    c.arc(cx + dir * 3.5, 115.5, 2, 0, Math.PI * 2);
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


// Rounded rectangular frames with actual openings so the eyes stay visible.
function frameGeometry() {
  const points = [];
  for (let i = 0; i < 32; i++) {
    const a = i * Math.PI / 16;
    const round = v => Math.sign(v) * Math.pow(Math.abs(v), 0.68);
    const y = round(Math.sin(a));
    points.push(new THREE.Vector3(round(Math.cos(a)) * (0.035 + y * 0.003), 0.025 * y, 0));
  }
  const curve = new THREE.CatmullRomCurve3(points, true);
  return new THREE.TubeGeometry(curve, 32, 0.0044, 6, true);
}

export function buildHead(head, palette, { skin, hair, fine, ink }) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const faceMat = createSlamDunkMaterial({
    color: palette.skin, shadowColor: palette.skinShadow, deepShadowColor: palette.skinDeep,
    threshold: 0.06, inkColor: palette.ink, hatchStrength: 0.28, map: texture,
  });
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.15, 14), skin);
  neck.position.y = -0.136;
  head.add(neck);

  // A small chin and a forward cheek plane give the same face in profile
  // and three-quarter views. Push the bridge and nose out of that plane.
  const face = loft([
    [-0.111, 0.005, 0.012, 0.052],
    [-0.106, 0.031, 0.035, 0.049],
    [-0.085, 0.061, 0.063, 0.033],
    [-0.057, 0.083, 0.087, 0.012],
    [-0.031, 0.094, 0.1, 0.001],
    [-0.022, 0.097, 0.103],
    [0.012, 0.098, 0.106, -0.004],
    [0.056, 0.096, 0.104, -0.008],
    [0.093, 0.072, 0.074, -0.01],
    [0.12, 0.002, 0.002],
  ], 48, (p, angle, row) => {
    if (Math.cos(angle) > 0) p.z += 0.01 * Math.sin(angle * 2) ** 2;
    if (Math.abs(angle) < 0.06) p.z += [0, 0, 0, 0, 0.005, 0.023, 0.006][row] || 0;
  });
  const uv = face.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    uv.setX(i, (uv.getX(i) - 0.5) * 2.04 + 0.5);
    uv.setY(i, (uv.getY(i) - 0.5) * 0.94 + 0.5);
  }
  head.add(createOutlinedMesh(face, faceMat, fine));

  const glasses = new THREE.Group();
  const frame = new THREE.MeshBasicMaterial({ color: '#18131a' });
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.008, 0.007), frame);
  bridge.position.y = 0.006;
  glasses.add(bridge);
  const rimShape = frameGeometry();
  const glass = new THREE.MeshBasicMaterial({ color: '#bde4ed', transparent: true, opacity: 0.11, depthWrite: false });
  for (const side of [-1, 1]) {
    const ear = createOutlinedMesh(new THREE.SphereGeometry(0.024, 12, 8), skin, fine);
    ear.scale.set(0.76, 1.25, 0.8);
    ear.position.set(side * 0.099, -0.012, -0.012);
    head.add(ear);
    const rim = new THREE.Mesh(rimShape, frame);
    rim.position.set(side * 0.044, 0, 0);
    rim.rotation.y = side * 0.15;
    const lens = new THREE.Mesh(new THREE.PlaneGeometry(0.061, 0.04), glass);
    rim.add(lens);
    const temple = new THREE.Mesh(new THREE.BoxGeometry(0.007, 0.009, 0.124), frame);
    temple.position.set(side * 0.093, 0.011, -0.064);
    temple.rotation.y = -side * 0.21;
    glasses.add(rim, temple);
  }
  head.add(glasses);

  // Sweep the hairline lower over the nape. The fringe and cowlicks use
  // curved, overlapping wedges with their own highlights and silhouettes.
  const cap = loft([
    [-0.014, 0.079, 0.084, -0.021],
    [0.016, 0.114, 0.12, -0.015],
    [0.052, 0.129, 0.135, -0.012],
    [0.099, 0.121, 0.128, -0.014],
    [0.138, 0.089, 0.09, -0.021],
    [0.157, 0.045, 0.052, -0.013, 0.01],
    [0.162, 0.002, 0.002, -0.008, 0.017],
  ], 28, (p, a, i) => {
    p.y += (0.08 * Math.cos(a) + 0.007 * Math.sin(a * 7)) * Math.max(0, 1 - i / 3);
  });
  head.add(createOutlinedMesh(cap, hair, ink));
  function lock(tip, middle, root, width) {
    const ring = ([x, y, z], r) => [y, width * r, width * r * 0.68, z, x];
    const lockGeo = loft([ring(tip, 0.025), ring(middle, 0.95), ring(root, 0.46)], 9);
    head.add(createOutlinedMesh(lockGeo, hair, fine));
  }
  lock([-0.096, 0.023, 0.096], [-0.058, 0.078, 0.105], [0.014, 0.139, 0.044], 0.041);
  lock([-0.053, 0.037, 0.121], [-0.012, 0.087, 0.112], [0.021, 0.144, 0.032], 0.035);
  lock([-0.011, 0.024, 0.123], [0.023, 0.068, 0.108], [0.031, 0.134, 0.052], 0.024);
  lock([0.091, 0.018, 0.089], [0.069, 0.081, 0.106], [0.028, 0.143, 0.037], 0.038);
  lock([0.118, 0.059, 0.117], [0.092, 0.095, 0.081], [0.038, 0.137, 0.032], 0.024);
  lock([0.106, 0.1, 0.02], [0.051, 0.149, -0.002], [0.087, 0.18, 0.001], 0.023);
  for (const s of [-1, 1]) {
    lock([s * 0.101, -0.029, 0.04], [s * 0.107, 0.053, 0.054], [s * 0.075, 0.13, 0.037], 0.025);
    lock([s * 0.154, 0.024, 0.012], [s * 0.108, 0.063, 0.004], [s * 0.083, 0.117, -0.013], 0.029);
    lock([s * 0.121, -0.038, -0.071], [s * 0.095, 0.032, -0.082], [s * 0.063, 0.102, -0.065], 0.032);
    lock([s * 0.052, -0.092, -0.098], [s * 0.039, -0.013, -0.102], [s * 0.025, 0.081, -0.089], 0.05);
  }

  let currentFace;
  return (expression, blink, pop) => {
    glasses.position.set(0, 0.007 + pop * 0.16, 0.115 + pop * 0.14);
    glasses.rotation.set(-pop * 0.38, 0, pop * 0.14);
    const key = expression + blink;
    if (key !== currentFace) {
      drawInoueFaceTexture(canvas, expression, blink);
      texture.needsUpdate = true;
      currentFace = key;
    }
  };
}
