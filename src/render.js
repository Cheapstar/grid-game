import * as THREE from 'three';
import { bindWorkerPaint, loadWorkerPaint } from './characters/worker/paint.js';
import { bindStaffPaint } from './characters/staff-paint.js';
import { Humanoid3D } from './character/humanoid3d.js';
import { RigOverlay3D } from './character/rig-overlay.js';
import { STAGE_DEPTH } from './character/rig.js';
import { drawDummy } from './props.js';
import { project, px, pitch, modelScale, bag, start, cooldown } from './game.js';
import { rooftop, roofSize } from './rooftop.js';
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

// The horizontal limit keeps the camera inside the painted rooftop on wide displays.
export function desktopZoom(w, h, closeUp) {
  if (closeUp) return 1.72 * Math.max(w / 1500, h / 884, Math.min(h / 624, w / 975));
  return Math.max(w / 1596, h / 824);
}

function cameraTrack(camera) {
  const center = { x: roofSize.x / 2, y: 420 };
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
    const x = closeUp ? player.x + 32 * game.dir : roofSize.x / 2 + (player.x - start.x) * .77;
    const y = closeUp ? player.y - 67
      : start.y - sizeY * .27 + (ground.y - start.y) * .89 - (ground.y - player.y) * .48;
    // Clamp after easing too, including the transition out of close-up.
    const margin = 9;
    center.x = clamp(center.x + (x - center.x) * follow, sizeX + margin, roofSize.x - sizeX - margin);
    center.y = clamp(center.y + (y - center.y) * follow, sizeY + margin, roofSize.y - sizeY - margin);
    const shake = Math.pow(Math.max(0, (game.hit - 0.72) / 0.28), 2) * game.power * 4.3;
    camera.position.set(center.x + shake * Math.cos(game.time * 130), -center.y + shake * Math.sin(game.time * 114), 10);
    Object.assign(camera, { left: -sizeX, right: sizeX, top: sizeY, bottom: -sizeY });
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    return center;
  };
}

export async function createView(host) {
  const scene = new THREE.Scene();
  const renderer = new THREE.WebGLRenderer({ alpha: false, antialias: true });
  renderer.setClearColor('#02090d', 1);
  host.append(renderer.domElement);
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
  const track = cameraTrack(camera);
  const [background, workerPaint] = await Promise.all([rooftop(scene), loadWorkerPaint()]);
  let resized = true;
  new ResizeObserver(() => { resized = true; }).observe(host);

  // Keep the roof azimuth but lower the character camera to show the face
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

  // GPU wet-tile reflection sampling the live 3D character texture directly.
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
  let lastHit = -1;
  let lastTime = -1;
  let lastCharge = -1;
  let lastRigVisible = false;

  function ensureCharacter(character) {
    if (humanoid && currentCharId === character.id) return;
    if (humanoid) {
      charScene.remove(humanoid.root);
      // Outlines share geometry with their fill. Only the developer atlas
      // belongs to the view and needs to survive character changes.
      const resources = new Set([humanoid.rig.skeleton]);
      humanoid.root.traverse(part => {
        if (!part.isMesh) return;
        resources.add(part.geometry);
        resources.add(part.material);
        for (const { value } of Object.values(part.material.uniforms ?? {})) {
          if (value?.isTexture && value !== workerPaint) resources.add(value);
        }
      });
      for (const resource of resources) resource.dispose();
    }
    humanoid = new Humanoid3D(character.profile);
    if (character.id === 'worker') bindWorkerPaint(humanoid, character.profile, workerPaint);
    else if (character.portrait) {
      // Keep procedural cloth visible while the selected sheet decodes.
      const model = humanoid;
      new THREE.TextureLoader().load(character.portrait.sheet, texture => {
        if (model !== humanoid) return texture.dispose();
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.anisotropy = 4;
        bindStaffPaint(model, character.id, texture);
        lastTime = -1;
      });
    }
    charScene.add(humanoid.root);
    currentCharId = character.id;
    lastTime = lastHit = lastCharge = -1;
    renderer.domElement.setAttribute('aria-label', character.name + ' training on a rooftop with a punching bag');
  }

  function render(game, options = {}) {
    const { showRig = false, closeUp = false } = options;
    ensureCharacter(game.character);

    const p = project(game.pos);
    const groundPos = project({ ...game.pos, y: 0 });
    const charge = game.move?.ultimate ? Math.max(0, Math.sin(game.t * Math.PI * 1.83)) : 0;

    if (resized || renderer.domElement.clientWidth !== host.clientWidth ||
        renderer.domElement.clientHeight !== host.clientHeight) {
      renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
      renderer.setSize(host.clientWidth, host.clientHeight);
      resized = false;
    }

    const center = track(host.clientWidth, host.clientHeight, game, p, charge, closeUp);
    background(game, charge, center);
    const order = groundPos.y;
    const priority = game.move?.power ? Math.max(order, targetPos.y + 1) : order;
    const under = Math.max(0, groundPos.y - p.y);

    shadow.place(groundPos, order + 0.05);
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
      marker(c, game, effectScale, showRig);
      c.restore();
      if (game.grounded && !game.ragdoll) {
        for (const side of ['left', 'right']) {
          const ankle = game.skeleton.joints[side + 'Ankle'];
          const toe = game.skeleton.joints[side + 'Toe'];
          const phase = (game.stride / (2 * Math.PI) + (side === 'left' ? 0 : 0.5)) % 1;
          const height = game.character.profile.dimensions.ankleHeight;
          const clearance = Math.min(ankle.y - height, toe.y - height * 0.6);
          footContact(c, onFloor(ankle), onFloor(toe), clearance, game.mode === 'run' ? phase : 1, effectScale);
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

    reflectionMesh.visible = under < 90;
    if (reflectionMesh.visible) {
      reflectionMesh.position.set(groundPos.x, -groundPos.y - (charHeightPx * 0.31) - under * 0.3, 0);
      reflectionMesh.renderOrder = groundPos.y - 0.1;
      reflectionUniforms.uTime.value = game.time;
      reflectionUniforms.uAlpha.value = 0.24 * (1 - under / 90);
    }

    const labelHeight = 1.70 * actorPixels;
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

    // Reproject recorded origins too, so an approaching fist leaves its
    // trail on the terrace even if the player turns during the wind-up.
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
