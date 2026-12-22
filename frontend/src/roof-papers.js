import * as THREE from 'three';

// Each loose page follows a gust down the terrace, briefly touching the
// tiles between lifts. The front row travels faster than the distant one.
const paths = [
  // seconds, phase, depth, lift, width
  [13, .14, 492, 51, 14], [13, .09, 519, 76, 15],
  [17, .52, 692, 89, 19], [17, .56, 731, 54, 18],
  [14, .81, 566, 63, 16], [19, .36, 430, 39, 13],
  [12, .97, 639, 85, 18], [15, .66, 760, 64, 20],
];

export function pageMotion(path, time, breeze) {
  const [period, phase, depth, height] = path;
  const t = (time / period + phase) % 1;
  const angle = time * 2 * Math.PI / period + phase * 31;
  const lift = Math.max(0, Math.sin(angle * 3) + .2 * Math.sin(angle * 7) + .1);
  const rise = (height + breeze * 10) * lift * lift;
  const x = 215 + t * (depth > 650 ? 1040 : 1340) + 26 * Math.sin(angle * 3) + breeze * 12;
  const y = depth + Math.sin(angle * 2) * 22 + 44 * (t - .5);
  const alpha = THREE.MathUtils.smoothstep(t, 0, .09) * (1 - THREE.MathUtils.smoothstep(t, .91, 1));
  return { x, y, rise, alpha, angle };
}

function stationery() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 180;
  const c = canvas.getContext('2d');
  c.fillStyle = '#fff1d6';
  c.fillRect(0, 0, 128, 180);
  c.fillStyle = '#cc4826';
  c.fillRect(12, 14, 27, 11);
  c.fillStyle = '#656579';
  c.fillRect(50, 17, 65, 5);
  for (let i = 0; i < 11; i++) c.fillRect(13, 44 + i * 10, 99 - (i * 17 % 37), 3);
  c.strokeStyle = '#c14b2e';
  c.lineWidth = 4;
  c.beginPath();
  c.arc(91, 137, 17, 0, Math.PI * 2);
  c.stroke();
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function roofPapers(scene) {
  const map = stationery();
  const shadowShape = new THREE.CircleGeometry(1, 16);
  const pages = paths.map(path => {
    const paper = new THREE.Mesh(new THREE.PlaneGeometry(path[4], path[4] * 1.41, 3, 8),
      new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide, transparent: true,
        depthWrite: false, depthTest: false, forceSinglePass: true }));
    const shadow = new THREE.Mesh(shadowShape, new THREE.MeshBasicMaterial({
      color: 0x071321, transparent: true, depthWrite: false, depthTest: false,
    }));
    scene.add(shadow, paper);
    return { path, paper, shadow };
  });

  return (time, breeze, light, reduced) => {
    for (const { path, paper, shadow } of pages) {
      paper.visible = shadow.visible = !reduced;
      if (reduced) continue;
      const { x, y, rise, alpha, angle } = pageMotion(path, time, breeze);
      const width = path[4];
      const airborne = THREE.MathUtils.smoothstep(rise, 0, 34);
      const flutter = 5 * angle + Math.sin(angle * 4);
      // Curl the leading edge and propagate a bend down the sheet.
      const { position, uv } = paper.geometry.attributes;
      for (let i = 0; i < position.count; i++) {
        const v = uv.getY(i) - .5;
        const curl = .12 * Math.sin(6 * v + flutter * 2) + v * v * Math.cos(flutter);
        position.setZ(i, width * (.15 + airborne) * curl);
      }
      position.needsUpdate = true;
      paper.rotation.set(-.96 + airborne * 1.46 * Math.sin(flutter),
        airborne * 1.8 * Math.cos(flutter * .73), angle * 2 + .33 * Math.sin(flutter), 'ZXY');
      paper.position.set(x, -y + rise + 2, 0);
      paper.renderOrder = y + .5;
      paper.material.opacity = alpha * .94;
      const shade = .58 + .22 * Math.cos(flutter) * airborne + .15 * light;
      paper.material.color.setRGB(shade, shade, shade * 1.08);
      // Shadows and the paper sort independently behind props and feet.
      shadow.position.set(x - rise * .23, -y, 0);
      shadow.scale.set(width * (.55 + airborne * .24), width * .22, 1);
      shadow.renderOrder = y - 1;
      shadow.material.opacity = alpha * (.39 - airborne * .32);
    }
  };
}
