import * as THREE from 'three';
import { drawWorker } from './worker.js';
import { drawCrate, drawDummy } from './props.js';
import { project, elevation, px, ledges, bag, start, cooldown } from './game.js';
import { street } from './street.js';
import { marker, burst, paperwork, ellipse } from './effects.js';

// An orthographic stage with billboard art anchored to Rapier contact points.
// Canvas textures are only repainted for animated objects.
function sprite(scene, width, height, baseline, density = 2, anchor = .5) {
  const surface = document.createElement('canvas');
  surface.width = width*density;
  surface.height = height*density;
  const ctx = surface.getContext('2d');
  const map = new THREE.CanvasTexture(surface);
  map.colorSpace = THREE.SRGBColorSpace;
  map.minFilter = THREE.LinearFilter;
  map.generateMipmaps = false;
  const mesh = new THREE.Sprite(new THREE.SpriteMaterial({map, depthTest: false, depthWrite: false}));
  mesh.scale.set(width, height, 1);
  mesh.center.set(anchor,1-baseline/height);
  scene.add(mesh);
  return {
    mesh, surface,
    place(p, order) {
      mesh.position.set(p.x,-p.y,0);
      mesh.renderOrder = order;
    },
    draw(paint) {
      ctx.resetTransform();
      ctx.clearRect(0,0,surface.width,surface.height);
      ctx.save();
      ctx.scale(density,density);
      ctx.translate(width*anchor,baseline);
      paint(ctx);
      ctx.restore();
      map.needsUpdate = true;
    },
  };
}

function cameraTrack(camera) {
  const center = {x: 826, y: 448};
  const clamp = THREE.MathUtils.clamp;
  let zoom = 1, last = 0, previousWidth = 0, previousHeight = 0;
  return (w,h,game,player,charge) => {
    const dt = game.time - last;
    const resized = w !== previousWidth || h !== previousHeight;
    const follow = resized || game.time < .02 || dt < 0 ? 1 : 1-Math.exp(-dt*7);
    previousWidth = w;
    previousHeight = h;
    last = game.time;
    const nextZoom = Math.max(w/1500,h/884,Math.min(h/720,w/1260));
    zoom += (nextZoom*(1+charge*.095) - zoom) * follow;
    const sizeX = w*.5/zoom, sizeY = h*.5/zoom;
    const ground = project({...game.pos,y:0});
    const x = clamp(826+(player.x-start.x)*.77, sizeX+22, 1650-sizeX);
    const y = clamp(448+(ground.y-start.y)*.89-(ground.y-player.y)*.48, sizeY+4, 1036-sizeY);
    center.x += (x-center.x)*follow;
    center.y += (y-center.y)*follow;
    const shake = Math.pow(Math.max(0, (game.hit-.72)/.28),2)*game.power*4.3;
    camera.position.set(center.x + shake*Math.cos(game.time*130),-center.y + shake*Math.sin(game.time*114),10);
    Object.assign(camera, { left:-sizeX, right:sizeX, top:sizeY, bottom:-sizeY });
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  };
}

export async function createView(host) {
  const scene = new THREE.Scene();
  const renderer = new THREE.WebGLRenderer({ alpha:false, antialias:true });
  renderer.setClearColor('#02090d');
  renderer.domElement.setAttribute('aria-label','Office worker in a rainy alley with a punching bag and climbable crates');
  host.append(renderer.domElement);
  const camera = new THREE.OrthographicCamera(-1,1,1,-1,.1,100);
  const track = cameraTrack(camera);
  const background = await street(scene);
  let resized = true;
  new ResizeObserver(() => { resized = true; }).observe(host);
  const target = sprite(scene,300,249,220);
  const targetPos = project(bag);
  target.place(targetPos, targetPos.y);
  const regular = sprite(scene,378,260,226);
  const stamping = sprite(scene,520,344,310);
  const shadow = sprite(scene,208,117,56);
  const reflection = sprite(scene,310,160,5,1);
  const nameplate = sprite(scene,120,52,51);
  const impact = sprite(scene,530,427,232,1.5);
  const blast = sprite(scene,712,464,317,1.25,.25);
  const focus = sprite(scene,58,44,42);
  focus.draw(c => {
    c.shadowBlur = 8;
    c.shadowColor = 'black';
    c.fillStyle = '#ffdf83';
    c.fill(new Path2D('M-15 -26 L0 -13 L15 -26 L15 -18 L0 -5 L-15 -18Z'));
  });
  const crates = ledges.map(o => {
    const p = project(o);
    const layer = sprite(scene,286,276,185);
    layer.draw(c => drawCrate(c, {w:o.w*px, d:o.d*px, h:o.h*px*elevation, time:0}));
    layer.place(p,p.y);
    return layer;
  });
  let lastHit = -1, lastTime = -1, lastCharge = -1;
  function render(game) {
    const p = project(game.pos);
    const ground = project({...game.pos,y:0});
    const support = game.platform;
    const feet = project({ ...game.pos,y:support?.h || 0 });
    const charge = game.move?.ultimate ? Math.max(0,Math.sin(game.t*Math.PI*1.83)) : 0;
    // Changing the backing buffer clears it. Keep resize and paint in the same
    // frame even when paused or stepping manually through the animation.
    if (resized || renderer.domElement.clientWidth !== host.clientWidth ||
        renderer.domElement.clientHeight !== host.clientHeight) {
      renderer.setPixelRatio(Math.min(devicePixelRatio,2));
      renderer.setSize(host.clientWidth,host.clientHeight);
      resized = false;
    }
    track(host.clientWidth,host.clientHeight,game,p,charge);
    background(game,charge);
    const order = support ? project(support).y+1 : ground.y;
    const priority = game.move?.power ? Math.max(order,targetPos.y+1) : order;
    const scale = .91;
    const squash = Math.sin(game.landing*Math.PI)*.105;
    const under = Math.max(0,feet.y-p.y);
    shadow.place(feet,order+.05);
    shadow.draw(c => {
      const alpha = Math.max(.28,1-under/140);
      c.save();
      c.globalAlpha = alpha;
      const grad = c.createRadialGradient(0,0,1,0,0,67);
      grad.addColorStop(0,'#00070ae5');
      grad.addColorStop(.55,'#01090c98');
      grad.addColorStop(1,'#05080900');
      c.scale(1,.29);
      ellipse(c,-4,0,72,67,grad);
      c.restore();
      marker(c,game,support ? .78 : 1);
    });

    if (lastHit !== game.hit) {
      target.draw(c => {
        const stamped = game.impactMove==='stamp' && game.hit>0;
        if (stamped) {
          const age = Math.max(0,1-game.hit-.17);
          const squash = .755*Math.cos(19*age)*Math.exp(-6.6*age);
          c.scale(1+.48*squash,1-squash);
        }
        drawDummy(c,{time:game.time,hit:stamped?0:game.hit,power:game.power,dir:game.impactDir});
      });
      lastHit = game.hit;
    }
    crates.forEach((layer,i) => {
      const base = project(ledges[i]);
      // Fade a tall crate when it would conceal the worker standing behind it.
      const overlap = base.y-ground.y;
      const near = Math.abs(base.x-p.x) < 119 && overlap > 0 && overlap < 154;
      layer.mesh.material.opacity = near && ledges[i]!==support && game.pos.y < ledges[i].h-.18 ? .55 : 1;
    });
    target.mesh.material.opacity = Math.abs(p.x-targetPos.x)<55 && ground.y < targetPos.y ? .55 : 1;
    const worker = game.mode === 'stamp' ? stamping : regular;
    stamping.mesh.visible = worker === stamping;
    regular.mesh.visible = worker === regular;
    worker.place(p, priority+.1);
    if (lastTime !== game.time || game.time === 0) {
      worker.draw(c => {
        c.scale(game.dir*scale*(1+squash*.5),scale*(1-squash));
        drawWorker(c,{time:game.time, action:game.mode,t:game.t,stride:game.stride,
          airborne:!game.grounded,vy:game.vy,back:game.back});
      });
      reflection.mesh.visible = !support && under < 90;
      if (reflection.mesh.visible) {
        reflection.place(ground,ground.y-.1);
        reflection.draw(c => {
          c.globalAlpha = .21*(1-under/90);
          const tex = worker.surface;
          const base = worker === stamping ? 310 : 226;
          for (let i=0;i<172;i+=3) {
            const dx = Math.sin(i*45+game.time*4)*(1+i*.027);
            c.drawImage(tex,0,(base-i-3)*2,tex.width,6,dx-tex.width/4,under*.46+i*.62,tex.width/2,2);
          }
        });
      }
      lastTime = game.time;
    }
    // The cyan player marker and segmented charge indicator follow the actor.
    nameplate.place({x:p.x, y:p.y-(game.mode==='slide'?94:158)},2010);
    nameplate.mesh.visible = !game.move?.power && game.grounded;
    const ready = Math.floor((1-game.recharge/cooldown)*5);
    if (ready !== lastCharge || !lastTime) {
      nameplate.draw(c => {
        c.shadowColor = '#000';
        c.shadowBlur = 4;
        c.fillStyle = '#8ff3ff';
        c.font = 'italic 800 19px "Barlow Condensed", sans-serif';
        c.textAlign = 'center';
        c.lineWidth = 3;
        c.strokeStyle = '#091317';
        c.strokeText('P1',0,-22);
        c.fillText('P1',0,-22);
        c.fillStyle = '#061416';
        c.fillRect(-39,-17,78,8);
        for(let i=0;i<5;i++){
          c.fillStyle = i<ready?'#a4eb70':'#3d4c48';
          c.fillRect(-37+i*15,-15,14,4);
        }
        c.fillStyle = '#78eefa';
        c.fill(new Path2D('M-6 -6 H6 L0 0Z'));
      });
      lastCharge = ready;
    }
    focus.mesh.visible = !!game.highlighter && game.hintTime>0;
    if (focus.mesh.visible) {
      const pos = project({...game.highlighter,y:game.highlighter.h});
      focus.place({...pos,y:pos.y+4*Math.sin(game.time*6)},1990);
    }
    impact.mesh.visible = game.hit > 0;
    if (impact.mesh.visible) {
      const stamp = game.impactMove === 'stamp';
      impact.place({x:targetPos.x-game.impactDir*(stamp?0:24), y:targetPos.y-(stamp?35:96)},1991);
      impact.draw(c => burst(c,game));
    }
    blast.mesh.visible = game.mode === 'special';
    if (blast.mesh.visible) {
      blast.mesh.center.x = game.dir>0 ? .25 : .75;
      blast.place(p,1990);
      blast.draw(c => {
        c.translate(game.dir>0 ? 0 : 356,0);
        c.scale(game.dir,1);
        paperwork(c,game.t);
      });
    }
    renderer.render(scene,camera);
  }
  return {render, renderer};
}
