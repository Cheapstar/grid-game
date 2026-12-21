import * as THREE from 'three';
import { createActors } from '#actors';
import { drawDummy } from './props.js';
import { matchArt } from './match-art.js';
import { buildFloor } from './floor-art.js';
import { officeProps } from './office-props.js';
import { project, px, pitch, modelScale, bag, start, cooldown } from './game.js';
import { rooftop, roofSize } from './rooftop.js';
import { castShadow, marker, footContact, brushTrail, burst, paperwork, ellipse } from './effects.js';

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
    const dt = game.clock - last;
    const resized = w !== previousWidth || h !== previousHeight;
    const follow = resized || game.clock < 0.02 || dt < 0 ? 1 : 1 - Math.exp(-dt * 7);
    previousWidth = w;
    previousHeight = h;
    last = game.clock;
    const rival = project(game.rival.pos);
    const span = Math.abs(player.x - rival.x), rise = Math.abs(player.y - rival.y);
    const pair = game.local;
    const desired = desktopZoom(w,h,closeUp) * (closeUp ? 1 : (game.indoor || game.match ? 1.32 : 1) + charge*.095);
    const fit = Math.min(w/(span+214),h/(rise+380));
    const nextZoom = pair ? Math.min(desired,fit) : desired;
    zoom += (nextZoom-zoom)*follow;
    if(pair) zoom = Math.min(zoom,fit);
    const sizeX=w*.5/zoom, sizeY=h*.5/zoom;
    const near = pair ? .5 : Math.max(0,1-Math.hypot(span,rise)/550)*.34;
    const x=player.x+(rival.x-player.x)*near;
    const y=player.y+(rival.y-player.y)*near - (pair ? 85 : sizeY*.26);
    const dead=pair||resized||!last ? 0 : 38;
    center.x += (clamp(center.x,x-dead,x+dead)-center.x)*follow;
    center.y += (clamp(center.y,y-dead*.5,y+dead*.5)-center.y)*follow;
    const mx=pair?Math.max(0,sizeX-span*.5-78):sizeX*.3;
    const my=pair?Math.max(0,sizeY-rise*.5-170):sizeY*.28;
    center.x=clamp(center.x,x-mx,x+mx);
    center.y=clamp(center.y,y-my,y+my);
    center.x=clamp(center.x,-1070+Math.min(sizeX*.55,390),1710-Math.min(sizeX*.55,350));
    center.y=clamp(center.y,-490+Math.min(sizeY*.55,245),1150-Math.min(sizeY*.55,200));
    const shake = game.reduced ? 0 : Math.max(game.shock*3.6,...game.fighters.map(f=>
      Math.pow(Math.max(0,(f.hit-.72)/.28),2)*f.power*4.3));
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
  const terrace = new THREE.Group();
  scene.add(terrace);
  const [background,actors,floorArt] = await Promise.all([
    rooftop(terrace),createActors(scene,renderer,sprite),buildFloor(scene,sprite),
  ]);
  const drawMatch = matchArt(scene,sprite);
  const drawItems = officeProps(scene, sprite);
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

  const rivalShadow = sprite(scene, 288, 162, 77);
  const rivalTag = sprite(scene, 110, 36, 35);
  const rivalImpact = sprite(scene, 530, 427, 232, 1.5);
  let tagText;
  const target = sprite(scene, 300, 249, 220);
  const targetPos = project(bag);
  target.place(targetPos, targetPos.y);
  const shadow = sprite(scene, 288, 162, 77);
  const nameplate = sprite(scene, 120, 52, 51);
  // Canvas effects were drawn around a 100px-per-metre figure. The joint
  // coordinates already include the current model scale.
  const actorPixels = px * modelScale;
  const effectScale = actorPixels / 100;
  nameplate.mesh.scale.multiplyScalar(Math.sqrt(effectScale));
  const streak = sprite(scene, 416, 324, 244);
  const impact = sprite(scene, 530, 427, 232, 1.5);
  const blast = sprite(scene, 712, 464, 317, 1.25, 0.25);
  let lastHit = -1;
  let lastCharge = -1;
  function drawRival(game) {
    const f = game.rival;
    const p = project(f.pos);
    const floor = project({ ...f.pos, y: 0 });
    rivalShadow.place(floor, floor.y + .04);
    rivalShadow.draw(c => {
      c.save();
      c.scale(effectScale, effectScale * .23);
      ellipse(c, 0, 0, 61, 60, '#04071082');
      c.restore();
      if (!actors.shadows) castShadow(c, f.skeleton.joints, point => characterOffset(point, f.displayYaw, true), actorPixels, .84);
    });
    const text = game.local ? 'P2' : 'CPU';
    if (tagText !== text) {
      tagText = text;
      rivalTag.draw(c => {
        c.font = 'italic 800 17px "Barlow Condensed"';
        c.textAlign = 'center';
        c.strokeStyle = '#10171b';
        c.lineWidth = 3;
        c.fillStyle = '#ff885f';
        c.strokeText(text, 0, -12);
        c.fillText(text, 0, -12);
        c.fill(new Path2D('M-6 -7 H6 L0 0Z'));
      });
    }
    rivalTag.place({ x: p.x, y: p.y - 119 }, 2009);
    rivalTag.mesh.visible = !f.ragdoll && !f.move;
    rivalImpact.mesh.visible = f.hit > (f.impactMove==='stamp'?0:.78);
    if (rivalImpact.mesh.visible) {
      const at = f.hitBag ? targetPos : project(game.pos);
      rivalImpact.place({ x: at.x, y: at.y - 74 }, 1990);
      rivalImpact.draw(c => burst(c, f));
    }
  }

  let split=false;
  function render(game, options = {}) {
    renderer.info.reset();
    renderer.info.autoReset=false;
    const { showRig = false, closeUp = false } = options;
    const description = game.character.name + ' versus ' + game.rival.character.name +
      (game.indoor ? ' in the office' : ' on the rooftop');
    if (renderer.domElement.getAttribute('aria-label') !== description) renderer.domElement.setAttribute('aria-label', description);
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
    target.mesh.visible = !game.match;
    background(game,charge,center);
    floorArt(game,game.fighters.map(f=>project(f.pos)),options.debug);
    drawRival(game);
    const order = groundPos.y;
    const priority = game.move?.power && !game.indoor && !game.match ? Math.max(order, targetPos.y + 1) : order;
    const under = Math.max(0, groundPos.y - p.y);

    const meshes = actors.draw(game,showRig,priority);
    drawItems(game,actors.grip);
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
      if (!actors.shadows) castShadow(c, game.skeleton.joints, onFloor, actorPixels, alpha);
      c.save();
      marker(c, game, effectScale, showRig);
      c.restore();
      if (!actors.shadows && game.grounded && !game.ragdoll) {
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

    const hitter = game.rival.hitBag && game.rival.hit > (game.hitBag ? game.hit : 0) ? game.rival : game;
    const bagHit = hitter.hitBag ? hitter.hit : 0;
    if (lastHit !== bagHit) {
      target.draw(c => {
        const stamped = hitter.impactMove === 'stamp' && bagHit > 0;
        if (stamped) {
          const age = Math.max(0, 1 - bagHit - 0.17);
          const s = 0.755 * Math.cos(19 * age) * Math.exp(-6.6 * age);
          c.scale(1 + 0.48 * s, 1 - s);
        }
        drawDummy(c, { time: game.time, hit: stamped ? 0 : bagHit, power: hitter.power, dir: hitter.impactDir });
      });
      lastHit = bagHit;
    }

    target.mesh.material.opacity = Math.abs(p.x - targetPos.x) < 55 && groundPos.y < targetPos.y ? 0.55 : 1;

    const labelHeight = (game.indoor ? 1.81 : 1.70) * actorPixels;
    nameplate.place({ x: p.x, y: p.y - labelHeight }, 2010);
    nameplate.mesh.visible = (!closeUp || game.recharge > 0) && !game.move?.power && !game.ragdoll && game.grounded && game.mode !== 'slip';
    const ready = Math.floor((1 - game.recharge / cooldown) * 5);
    if (ready !== lastCharge || !game.time) {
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
    impact.mesh.visible = game.hit > (game.impactMove==='stamp'?0:.78);
    if (impact.mesh.visible) {
      const stamp = game.impactMove === 'stamp';
      if (game.strikeContact) {
        impact.place(contactPixel(game.strikeContact), 1991);
      } else {
        const at = game.hitBag ? targetPos : project(game.rival.pos);
        impact.place({ x: at.x - game.impactDir * (stamp ? 0 : 24), y: at.y - (stamp ? 35 : 96) }, 1991);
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
    if(game.match)nameplate.mesh.visible=rivalTag.mesh.visible=false;
    drawMatch(game,meshes,actors.grip);
    actors.finish();
    shadow.mesh.visible=meshes[0].visible;
    rivalShadow.mesh.visible=meshes[1].visible;
    const width=host.clientWidth,height=host.clientHeight;
    split=game.local && camera.top*2>(split?995:1110);
    host.classList.toggle('split',split);
    if(split){
      renderer.setScissorTest(true);
      const half=width/2;
      const h=350,w=h*half/height;
      for(const f of game.humans){
        const view=camera.clone();
        const at=project(f.pos);
        Object.assign(view,{left:-w,right:w,top:h,bottom:-h});
        view.position.set(at.x,65-at.y,10);
        view.updateProjectionMatrix();
        renderer.setViewport(half*f.id,0,half,height);
        renderer.setScissor(half*f.id,0,half,height);
        renderer.render(scene,view);
      }
      renderer.setScissorTest(false);
      renderer.setViewport(0,0,width,height);
    }else renderer.render(scene,camera);
  }
  function textureMiB(){
    // Approximate RGBA storage. Driver padding, depth and MSAA buffers are excluded.
    const maps=new Set();
    for(const root of [scene,...actors.roots])root.traverse(part=>{
      const material=part.material;
      if(material?.map)maps.add(material.map);
      for(const {value} of Object.values(material?.uniforms??{}))if(value?.isTexture)maps.add(value);
    });
    let bytes=0;
    for(const map of maps)if(map.image?.width)bytes+=map.image.width*map.image.height*4*(map.generateMipmaps?4/3:1);
    return Math.round(bytes/1048576);
  }
  return { render, renderer, textureMiB, actorStats:actors.stats, framing: () => ({
    split, x: camera.position.x, y: -camera.position.y, width: camera.right * 2, height: camera.top * 2,
  }) };
}
