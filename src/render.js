import * as THREE from 'three';
import { bindWorkerPaint, loadWorkerPaint } from './characters/worker/paint.js';
import { Humanoid3D } from './character/humanoid3d.js';
import { RigOverlay3D } from './character/rig-overlay.js';
import { STAGE_DEPTH } from './character/rig.js';
import { drawCrate, drawDummy } from './props.js';
import { project, elevation, px, pitch, modelScale, ledges, bag, start, cooldown } from './game.js';
import { street } from './street.js';
import { castShadow, marker, footContact, brushTrail, burst, paperwork, ellipse, dizzyStars } from './effects.js';

function sprite(scene, width, height, baseline, density = 2, anchor = 0.5) {
  const surface = document.createElement('canvas');
  surface.width = width * density;
  surface.height = height * density;
  const ctx = surface.getContext('2d');
  const map = new THREE.CanvasTexture(surface);
  map.colorSpace = THREE.SRGBColorSpace;
  map.minFilter = THREE.LinearFilter;
  map.generateMipmaps = false;
  const mesh = new THREE.Sprite(new THREE.SpriteMaterial({ map, depthTest: false, depthWrite: false }));
  mesh.scale.set(width, height, 1);
  mesh.center.set(anchor, 1 - baseline / height);
  scene.add(mesh);
  return {
    mesh,
    surface,
    baseline,
    place(p, order) {
      mesh.position.set(p.x, -p.y, 0);
      mesh.renderOrder = order;
    },
    draw(paint) {
      ctx.resetTransform();
      ctx.clearRect(0, 0, surface.width, surface.height);
      ctx.save();
      ctx.scale(density, density);
      ctx.translate(width * anchor, baseline);
      paint(ctx);
      ctx.restore();
      map.needsUpdate = true;
    },
  };
}

// The horizontal limit keeps the camera inside the painted alley on wide displays.
export function desktopZoom(w, h, closeUp) {
  if (closeUp) return 1.72 * Math.max(w / 1500, h / 884, Math.min(h / 624, w / 975));
  return Math.max(w / 1596, h / 824);
}

function cameraTrack(camera) {
  const center = { x: 826, y: 448 };
  const clamp = THREE.MathUtils.clamp;
  let zoom = 1;
  let last = 0;
  let previousWidth = 0;
  let previousHeight = 0;
  return (w, h, game, player, charge, closeUp) => {
    const dt = game.time - last;
    const resized = w !== previousWidth || h !== previousHeight;
    const follow = resized || game.time < 0.02 || dt < 0 ? 1 : 1 - Math.exp(-dt * 7);
    previousWidth = w;
    previousHeight = h;
    last = game.time;
    const nextZoom = desktopZoom(w, h, closeUp) * (closeUp ? 1 : 1 + charge * .095);
    zoom += (nextZoom - zoom) * follow;
    const sizeX = w * 0.5 / zoom;
    const sizeY = h * 0.5 / zoom;
    const ground = project({ ...game.pos, y: 0 });
    const x = clamp(closeUp ? player.x + 32 * game.dir : 826 + (player.x - start.x) * 0.77, sizeX + 22, 1650 - sizeX);
    const y = clamp(closeUp ? player.y - 67 : 448 + (ground.y - start.y) * 0.89 - (ground.y - player.y) * 0.48, sizeY + 4, 1036 - sizeY);
    center.x += (x - center.x) * follow;
    center.y += (y - center.y) * follow;
    const shake = Math.pow(Math.max(0, (game.hit - 0.72) / 0.28), 2) * game.power * 4.3;
    camera.position.set(center.x + shake * Math.cos(game.time * 130), -center.y + shake * Math.sin(game.time * 114), 10);
    Object.assign(camera, { left: -sizeX, right: sizeX, top: sizeY, bottom: -sizeY });
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  };
}

export async function createView(host) {
  const scene = new THREE.Scene();
  const renderer = new THREE.WebGLRenderer({ alpha: false, antialias: true });
  renderer.setClearColor('#02090d', 1);
  renderer.domElement.setAttribute('aria-label', 'Office worker in a rainy alley with a punching bag and climbable crates');
  host.append(renderer.domElement);
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
  const track = cameraTrack(camera);
  const [background, workerPaint] = await Promise.all([street(scene), loadWorkerPaint()]);
  let resized = true;
  new ResizeObserver(() => { resized = true; }).observe(host);

  // Keep the alley azimuth but lower the character camera to show the face
  // and separate the limbs in a stride, as in the worker study.
  // Pixel offset from the player's origin in the character camera.
  function characterOffset({ x, y, z }, yaw, floor = false) {
    const angle = yaw - Math.PI / 4;
    const sin = Math.sin(angle), cos = Math.cos(angle);
    const scale = px * modelScale;
    return {
      x: (cos * x + sin * z) * scale,
      y: ((cos * z - sin * x) * Math.sin(pitch) - (floor ? 0 : y * Math.cos(pitch))) * scale,
    };
  }

  const charScene = new THREE.Scene();
  const charCamera = new THREE.OrthographicCamera(-2.25, 2.25, 2.9, -0.85, 0.1, 30);
  const camBack = {
    x: STAGE_DEPTH.x * Math.cos(pitch) * 10,
    y: Math.sin(pitch) * 10,
    z: STAGE_DEPTH.z * Math.cos(pitch) * 10,
  };
  charCamera.position.set(camBack.x, camBack.y, camBack.z);
  charCamera.up.set(0, 1, 0);
  charCamera.lookAt(0, 0, 0);
  charCamera.updateProjectionMatrix();
  charCamera.updateMatrixWorld();

  const charRT = new THREE.WebGLRenderTarget(1080, 900, {
    // Filter fine ink and facial features as the camera pulls back.
    generateMipmaps: true,
    minFilter: THREE.LinearMipmapLinearFilter,
    magFilter: THREE.LinearFilter,
    format: THREE.RGBAFormat,
    samples: renderer.capabilities.isWebGL2 ? 4 : 0,
  });
  charRT.texture.colorSpace = THREE.SRGBColorSpace;

  const charWidthPx = 4.5 * px;  // 360 px
  const charHeightPx = 3.75 * px; // 300 px
  const charBaselinePx = 2.9 * px; // 232 px
  const workerMesh = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: charRT.texture, transparent: true, depthTest: false, depthWrite: false }),
  );
  workerMesh.scale.set(charWidthPx, charHeightPx, 1);
  workerMesh.center.set(0.5, 1 - charBaselinePx / charHeightPx);
  scene.add(workerMesh);

  // GPU wet-pavement reflection sampling the live 3D character texture directly.
  const reflectionUniforms = {
    uTex: { value: charRT.texture },
    uTime: { value: 0 },
    uAlpha: { value: 0.24 },
  };
  const reflectionMat = new THREE.ShaderMaterial({
    uniforms: reflectionUniforms,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform sampler2D uTex;
      uniform float uTime, uAlpha;
      varying vec2 vUv;
      void main() {
        float yFromFoot = 1.0 - vUv.y;
        float srcY = mix(68.0 / 300.0, 290.0 / 300.0, yFromFoot);
        float ripple = sin(yFromFoot * 52.0 + uTime * 4.5) * (0.004 + yFromFoot * 0.012);
        vec4 c = texture2D(uTex, vec2(vUv.x + ripple, srcY));
        float fade = (1.0 - smoothstep(0.15, 0.95, yFromFoot)) * uAlpha;
        gl_FragColor = vec4(c.rgb * 0.85, c.a * fade);
      }`,
  });
  const reflectionMesh = new THREE.Mesh(new THREE.PlaneGeometry(charWidthPx, charHeightPx * 0.62), reflectionMat);
  scene.add(reflectionMesh);

  let currentCharId = null;
  let humanoid = null;
  const rigOverlay = new RigOverlay3D();
  charScene.add(rigOverlay.group);

  const target = sprite(scene, 300, 249, 220);
  const targetPos = project(bag);
  target.place(targetPos, targetPos.y);
  const shadow = sprite(scene, 288, 162, 77);
  const nameplate = sprite(scene, 120, 52, 51);
  const stars = sprite(scene, 60, 36, 18);
  // Canvas effects were drawn around a 100px-per-metre figure. The joint
  // coordinates already include the current model scale.
  const actorPixels = px * modelScale;
  const effectScale = actorPixels / 100;
  nameplate.mesh.scale.multiplyScalar(Math.sqrt(effectScale));
  const streak = sprite(scene, 416, 324, 244);
  const impact = sprite(scene, 530, 427, 232, 1.5);
  const blast = sprite(scene, 712, 464, 317, 1.25, 0.25);
  const focus = sprite(scene, 58, 44, 42);
  focus.draw(c => {
    c.shadowBlur = 8;
    c.shadowColor = 'black';
    c.fillStyle = '#ffdf83';
    c.fill(new Path2D('M-15 -26 L0 -13 L15 -26 L15 -18 L0 -5 L-15 -18Z'));
  });
  const crates = ledges.map(o => {
    const p = project(o);
    const layer = sprite(scene, 286, 276, 185);
    layer.draw(c => drawCrate(c, { w: o.w * px, d: o.d * px, h: o.h * px * elevation, time: 0 }));
    layer.place(p, p.y);
    return layer;
  });

  let lastHit = -1;
  let lastTime = -1;
  let lastCharge = -1;
  let lastRigVisible = false;

  function ensureCharacter(character) {
    if (humanoid && currentCharId === character.id) return;
    if (humanoid) charScene.remove(humanoid.root);
    humanoid = new Humanoid3D(character.profile);
    if (character.id === 'worker') bindWorkerPaint(humanoid, character.profile, workerPaint);
    charScene.add(humanoid.root);
    currentCharId = character.id;
  }

  function render(game, options = {}) {
    const { showRig = false, closeUp = false } = options;
    ensureCharacter(game.character);

    const p = project(game.pos);
    const groundPos = project({ ...game.pos, y: 0 });
    const support = game.platform;
    const feet = project({ ...game.pos, y: support?.h || 0 });
    const charge = game.move?.ultimate ? Math.max(0, Math.sin(game.t * Math.PI * 1.83)) : 0;

    if (resized || renderer.domElement.clientWidth !== host.clientWidth ||
        renderer.domElement.clientHeight !== host.clientHeight) {
      renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
      renderer.setSize(host.clientWidth, host.clientHeight);
      resized = false;
    }

    track(host.clientWidth, host.clientHeight, game, p, charge, closeUp);
    background(game, charge);
    const order = support ? project(support).y + 1 : groundPos.y;
    const priority = game.move?.power ? Math.max(order, targetPos.y + 1) : order;
    const under = Math.max(0, feet.y - p.y);

    shadow.place(feet, order + 0.05);
    shadow.draw(c => {
      const alpha = Math.max(0.28, 1 - under / 140);
      c.save();
      c.globalAlpha = alpha;
      const grad = c.createRadialGradient(0, 0, 1, 0, 0, 67);
      grad.addColorStop(0, '#00070ae5');
      grad.addColorStop(0.55, '#01090c98');
      grad.addColorStop(1, '#05080900');
      c.scale(effectScale, .29 * effectScale);
      ellipse(c, -4, 0, 72, 67, grad);
      c.restore();
      const onFloor = point => characterOffset(point, game.displayYaw, true);
      castShadow(c, game.skeleton.joints, onFloor, actorPixels, alpha);
      c.save();
      marker(c, game, effectScale * (support ? .78 : 1), showRig);
      c.restore();
      if (game.grounded && !game.ragdoll) {
        for (const side of ['left', 'right']) {
          const ankle = game.skeleton.joints[side + 'Ankle'];
          const toe = game.skeleton.joints[side + 'Toe'];
          const phase = (game.stride / (2 * Math.PI) + (side === 'left' ? 0 : 0.5)) % 1;
          const height = game.character.profile.dimensions.ankleHeight;
          const clearance = Math.min(ankle.y - height, toe.y - height * 0.6);
          footContact(c, onFloor(ankle), onFloor(toe), clearance, game.mode === 'run' && !support ? phase : 1, effectScale);
        }
      }
    });

    if (lastHit !== game.hit) {
      target.draw(c => {
        const stamped = game.impactMove === 'stamp' && game.hit > 0;
        if (stamped) {
          const age = Math.max(0, 1 - game.hit - 0.17);
          const s = 0.755 * Math.cos(19 * age) * Math.exp(-6.6 * age);
          c.scale(1 + 0.48 * s, 1 - s);
        }
        drawDummy(c, { time: game.time, hit: stamped ? 0 : game.hit, power: game.power, dir: game.impactDir });
      });
      lastHit = game.hit;
    }

    crates.forEach((layer, i) => {
      const base = project(ledges[i]);
      const overlap = base.y - groundPos.y;
      const near = Math.abs(base.x - p.x) < 119 && overlap > 0 && overlap < 154;
      layer.mesh.material.opacity = near && ledges[i] !== support && game.pos.y < ledges[i].h - 0.18 ? 0.55 : 1;
    });
    target.mesh.material.opacity = Math.abs(p.x - targetPos.x) < 55 && groundPos.y < targetPos.y ? 0.55 : 1;

    workerMesh.position.set(p.x, -p.y, 0);
    workerMesh.renderOrder = priority + 0.1;

    if (lastTime !== game.time || game.time === 0 || lastRigVisible !== showRig) {
      const squash = Math.sin(game.landing * Math.PI) * 0.055;
      humanoid.root.rotation.y = game.displayYaw;
      humanoid.root.scale.set(modelScale * (1 + squash * 0.35), modelScale * (1 - squash), modelScale * (1 + squash * 0.35));
      humanoid.applyPose(game.skeleton);

      rigOverlay.group.rotation.y = game.displayYaw;
      rigOverlay.group.scale.copy(humanoid.root.scale);
      rigOverlay.update(humanoid.rig.positions, {
        visible: showRig,
        ragdoll: game.ragdoll,
        recovering: game.recovering,
      });

      const prevTarget = renderer.getRenderTarget();
      const prevAlpha = renderer.getClearAlpha();
      renderer.setRenderTarget(charRT);
      renderer.setClearColor(0x000000, 0);
      renderer.clear();
      renderer.render(charScene, charCamera);
      renderer.setRenderTarget(prevTarget);
      renderer.setClearColor('#02090d', prevAlpha);

      lastTime = game.time;
      lastRigVisible = showRig;
    }

    reflectionMesh.visible = !support && under < 90;
    if (reflectionMesh.visible) {
      reflectionMesh.position.set(groundPos.x, -groundPos.y - (charHeightPx * 0.31) - under * 0.3, 0);
      reflectionMesh.renderOrder = groundPos.y - 0.1;
      reflectionUniforms.uTime.value = game.time;
      reflectionUniforms.uAlpha.value = 0.24 * (1 - under / 90);
    }

    const labelHeight = (game.mode === 'slide' ? 1.06 : 1.70) * actorPixels;
    nameplate.place({ x: p.x, y: p.y - labelHeight }, 2010);
    nameplate.mesh.visible = (!closeUp || game.recharge > 0) && !game.move?.power && !game.ragdoll && game.grounded && game.mode !== 'slip';
    stars.mesh.visible = game.mode === 'slip' && game.t > .49 && game.t < .76;
    if (stars.mesh.visible) {
      const head = characterOffset(game.skeleton.joints.head, game.displayYaw);
      stars.place({ x: p.x + head.x, y: p.y + head.y - 19 }, priority + .2);
      stars.draw(c => dizzyStars(c, game.t));
    }
    const ready = Math.floor((1 - game.recharge / cooldown) * 5);
    if (ready !== lastCharge || !lastTime) {
      nameplate.draw(c => {
        c.shadowColor = '#000';
        c.shadowBlur = 4;
        c.fillStyle = '#8ff3ff';
        c.font = 'italic 800 19px "Barlow Condensed", sans-serif';
        c.textAlign = 'center';
        c.lineWidth = 3;
        c.strokeStyle = '#091317';
        c.strokeText('P1', 0, -22);
        c.fillText('P1', 0, -22);
        c.fillStyle = '#061416';
        c.fillRect(-39, -17, 78, 8);
        for (let i = 0; i < 5; i++) {
          c.fillStyle = i < ready ? '#a4eb70' : '#3d4c48';
          c.fillRect(-37 + i * 15, -15, 14, 4);
        }
        c.fillStyle = '#78eefa';
        c.fill(new Path2D('M-6 -6 H6 L0 0Z'));
      });
      lastCharge = ready;
    }

    focus.mesh.visible = !!game.highlighter && game.hintTime > 0;
    if (focus.mesh.visible) {
      const pos = project({ ...game.highlighter, y: game.highlighter.h });
      focus.place({ ...pos, y: pos.y + 4 * Math.sin(game.time * 6) }, 1990);
    }
    // Reproject recorded origins too, so an approaching fist leaves its
    // trail in the alley even if the player turns during the wind-up.
    function contactPixel({ origin, yaw, point }) {
      const base = project(origin);
      const offset = characterOffset(point, yaw);
      return { x: base.x + offset.x, y: base.y + offset.y };
    }
    const trail = game.move?.trail;
    const elapsed = game.move && (game.t - game.move.contact) * game.move.duration;
    streak.mesh.visible = trail?.length > 1 && elapsed < 0.12;
    if (streak.mesh.visible) {
      const points = trail.map(sample => {
        const point = contactPixel(sample);
        return new THREE.Vector2(point.x - p.x, point.y - p.y);
      });
      const path = new THREE.SplineCurve(points).getPoints(24);
      streak.place(p, priority + 0.08);
      streak.draw(c => brushTrail(c, path, elapsed, !!game.move.strikeFoot));
    }
    impact.mesh.visible = game.hit > 0;
    if (impact.mesh.visible) {
      const stamp = game.impactMove === 'stamp';
      if (game.strikeContact) {
        impact.place(contactPixel(game.strikeContact), 1991);
      } else {
        impact.place({ x: targetPos.x - game.impactDir * (stamp ? 0 : 24), y: targetPos.y - (stamp ? 35 : 96) }, 1991);
      }
      impact.draw(c => burst(c, game));
    }
    blast.mesh.visible = game.mode === 'special';
    if (blast.mesh.visible) {
      blast.mesh.center.x = game.dir > 0 ? 0.25 : 0.75;
      blast.place(p, 1990);
      blast.draw(c => {
        c.translate(game.dir > 0 ? 0 : 356, 0);
        c.scale(game.dir, 1);
        paperwork(c, game.t, effectScale);
      });
    }
    renderer.render(scene, camera);
  }
  return { render, renderer };
}
