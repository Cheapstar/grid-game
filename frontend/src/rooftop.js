import * as THREE from 'three';
import { roofPapers } from './roof-papers.js';
import fragmentShader from './rooftop.frag?raw';
import arenaUrl from '../../concept/demo/RooftopArena.png';
import floorUrl from './rooftop-floor.png';

export const roofSize = new THREE.Vector2(1660, 948);

// Use simulation time throughout. Pausing and frame stepping leave the city
// in sync with the loose pages, skyline and delayed thunder.
function weather(time) {
  const cycle = Math.floor(time / 26);
  const seed = Math.sin(cycle * 48.73);
  const age = time % 26 - (11 + 5 * seed);
  const flash = age < 0 ? 0 : (1 - Math.exp(-age * 43)) * Math.exp(-age * 5.3);
  return { flash, x: 1022 + seed * 276, age };
}

export async function rooftop(scene, connected = false) {
  const loader = new THREE.TextureLoader();
  const [plate, floor] = await Promise.all([loader.loadAsync(arenaUrl), loader.loadAsync(floorUrl)]);
  // The shader works directly in the illustration's display colours.
  const uniforms = {
    connected: { value: connected }, plate: { value: plate }, floorPatch: { value: floor }, size: { value: roofSize },
    clock: { value: 0 }, breeze: { value: 0 }, pan: { value: new THREE.Vector2() },
    lightning: { value: new THREE.Vector2() }, windup: { value: 0 }, hit: { value: 0 },
  };
  const material = new THREE.ShaderMaterial({
    uniforms, depthWrite: false, transparent: connected, fragmentShader,
    vertexShader: `
      varying vec2 coords;
      void main() {
        coords = vec2(uv.x, 1. - uv.y);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
  });
  const roof = new THREE.Mesh(new THREE.PlaneGeometry(roofSize.x, roofSize.y), material);
  roof.position.set(roofSize.x / 2, -roofSize.y / 2, -1);
  roof.renderOrder = -1050;
  scene.add(roof);
  const papers = roofPapers(scene);
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let lastTime = 0;

  return (game, windup, camera) => {
    const reduced = game.reduced ?? motion.matches;
    const time = reduced ? 0 : game.time;
    const breeze = .65 * Math.sin(time * 1.63) + .35 * Math.sin(time * 2.81 + .7);
    const storm = weather(time);
    if (storm.age >= 1.5 && storm.age - (time - lastTime) < 1.5 && time - lastTime < .5) {
      game.effect('thunder');
    }
    lastTime = game.time;
    uniforms.clock.value = time;
    uniforms.breeze.value = breeze;
    uniforms.lightning.value.set(storm.x, storm.flash);
    uniforms.windup.value = windup;
    uniforms.hit.value = Math.max(0, (game.hit - .93) / .07);
    uniforms.pan.value.set(
      20 * Math.tanh((camera.x - roofSize.x / 2) / 96),
      8 * Math.tanh((camera.y - 420) / 72),
    );
    if (reduced) uniforms.pan.value.set(0, 0);
    papers(time, breeze, storm.flash, reduced);
  };
}
