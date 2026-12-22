import * as THREE from 'three';
import { rooftop, roofSize } from '../src/rooftop.js';

// Inspect numerical changes on the arena alone, without combat or the HUD.
export async function checkRooftop() {
  const scene = new THREE.Scene();
  const update = await rooftop(scene);
  const { x: w, y: h } = roofSize;
  const camera = new THREE.OrthographicCamera(0, w, 0, -h, .1, 100);
  camera.position.z = 10;
  const renderer = new THREE.WebGLRenderer();
  renderer.setSize(w, h);
  const gl = renderer.getContext();
  const sounds = [];
  const game = { time: 0, hit: 0, effect: event => sounds.push(event) };
  const frame = (time, x = 830) => {
    game.time = time;
    update(game, 0, { x, y: 420 });
    renderer.render(scene, camera);
    const pixels = new Uint8Array(w * h * 4);
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
    return pixels;
  };
  function delta(a, b, x, y, width, height) {
    let total = 0;
    for (let row = y; row < y + height; row++) {
      let k = ((h - 1 - row) * w + x) * 4;
      for (let col = 0; col < width; col++, k += 4) {
        for (let c = k; c < k + 3; c++) total += Math.abs(a[c] - b[c]);
      }
    }
    return total / (width * height * 3);
  }
  try {
    const still = frame(0);
    const moved = frame(0, 915);
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const storm = frame(11.06, 915);
      if (delta(still, storm, 0, 0, w, h) > .001) throw Error('Ambient motion still active');
      return;
    }
    if (delta(still, moved, 850, 76, 305, 129) < 3) throw Error('Skyline lacks parallax');
    if (delta(still, moved, 692, 506, 300, 120) > .01) throw Error('Floor drifted with skyline');
    const later = frame(5);
    for (const [name, ...region] of [
      ['near tree', 26, 466, 188, 109], ['far tree', 1188, 197, 150, 54],
      ['office light', 303, 202, 57, 68], ['traffic', 855, 193, 49, 22],
      ['aircraft', 671, 54, 38, 20], ['paper', 295, 415, 1060, 353],
    ]) {
      if (delta(still, later, ...region) < .08) throw Error('No animation for ' + name);
    }
    const clouds = frame(11);
    const flash = frame(11.06);
    if (delta(clouds, flash, 900, 57, 221, 92) < 25) throw Error('Storm did not light the skyline');
    frame(12.4);
    frame(12.6);
    frame(12.6);
    if (sounds.join() !== 'thunder') throw Error('Expected a single delayed thunder event');
  } finally {
    renderer.dispose();
  }
}
