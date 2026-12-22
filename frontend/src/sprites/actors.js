import * as THREE from 'three';
import { project, px, pitch, modelScale } from '../game.js';
import { animationState } from './animation.js';
import { library } from './pages.js';

const scale = px*modelScale;
const material = () => new THREE.MeshBasicMaterial({
  transparent:true, depthWrite:false, depthTest:false, toneMapped:false,
});

export function layout(clip,frame) {
  const [x,y] = clip.pivot;
  const k = scale/clip.pixelsPerMeter;
  const page = clip.pages[frame.page];
  return {
    width:frame.w*k,height:frame.h*k,
    dx:(frame.left+frame.w/2-x)*k,dy:(frame.top+frame.h/2-y)*k,
    u:frame.x/page.width,v:1-frame.y/page.height,
    du:frame.w/page.width,dv:frame.h/page.height,
    offset:([a,b])=>({x:(a-x)*k,y:(b-y)*k}),
  };
}

// Until an animation is published, keep controls and collision feedback usable
// with a simple ink figure drawn from the gameplay profile's collision points.
function fallback(card,f) {
  const joints = f.skeleton.joints;
  const palette = f.character.profile.palette;
  const a = f.displayYaw-Math.PI/4;
  // Keep the temporary ink figure readable before a clip is published.
  // These display offsets never change collision anchors or held-item sockets.
  const walking=f.mode==='walk';
  const fall=f.recovering ? 1-f.t : Math.min(1,f.t*1.9);
  const pedal=Math.sin(f.t*14)*fall;
  function at(name) {
    let {x,y,z} = joints[name];
    const side=name.startsWith('left')?1:-1;
    if(walking) {
      const step=Math.cos(f.stride)*side;
      if(/Ankle|Toe|Knee/.test(name)){
        z=.29*step+(name.endsWith('Toe')?.17:name.endsWith('Knee')?.14:0);
        y+=.1*Math.max(0,-Math.sin(f.stride)*side);
      }else y+=.028*Math.cos(2*f.stride);
    }else if(f.ragdoll){
      if(name.endsWith('Wrist')){x+=side*.4*fall;y+=side*.34*pedal}
      if(/Ankle|Toe/.test(name)){y+=fall*.36+side*pedal*.26;z+=side*pedal*.32}
    }
    return [scale*(x*Math.cos(a)+z*Math.sin(a)),
      scale*((z*Math.cos(a)-x*Math.sin(a))*Math.sin(pitch)-y*Math.cos(pitch))];
  }
  card.draw(c=>{
    c.lineCap='round';
    c.lineJoin='round';
    if (f.ragdoll) {
      const phase=f.recovering?.61+.39*f.t:.61*f.t;
      const squash=Math.max(0,1-Math.min(Math.abs(phase-.32),Math.abs(phase-.49))*22);
      c.scale(1+.14*squash,1-.48*squash);
      c.rotate(-f.dir*(1.48*fall+.12*squash));
    }
    const stroke = (names,width,color)=>{
      c.beginPath();
      for (const name of names) c.lineTo(...at(name));
      c.lineWidth=width+3;c.strokeStyle=palette.ink;c.stroke();
      c.lineWidth=width;c.strokeStyle=color;c.stroke();
    };
    for (const side of ['left','right']) {
      stroke(['pelvis',side+'Knee',side+'Ankle'],11,palette.pants);
      stroke([side+'Ankle',side+'Toe'],8,palette.shoe);
    }
    stroke(['pelvis','chest'],21,palette.shirt);
    stroke(['chest','head'],13,palette.skin);
    const [x,y] = at('head');
    c.fillStyle=palette.hair;c.beginPath();c.arc(x,y-3,9,Math.PI,Math.PI*2);c.fill();
    for (const side of ['left','right']) {
      stroke([side+'Shoulder',side+'Elbow'],10,palette.shirt);
      stroke([side+'Elbow',side+'Wrist'],7,palette.skin);
    }
  });
}

export function createActors(scene,renderer,sprite) {
  const loader = new THREE.TextureLoader();
  const {pages,sample} = library(async url=>{
    const texture = await loader.loadAsync(url);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.generateMipmaps = false;
    texture.minFilter = THREE.LinearFilter;
    return texture;
  });
  const slots = [];
  let missing = 0, fallbackFrames = 0;
  const debug = sprite(scene,320,300,211,1);
  function slot() {
    const geometry = new THREE.PlaneGeometry(1,1);
    const mesh = new THREE.Mesh(geometry,material());
    const shade = new THREE.Mesh(geometry,material());
    const mirror = new THREE.Mesh(geometry,material());
    shade.material.color.setHex(0x020910);
    scene.add(mesh,shade,mirror);
    return {mesh,shade,mirror};
  }
  function draw(game,showRig,priority) {
    pages.tick++;
    missing = 0;
    debug.mesh.visible = false;
    for (const s of slots) {
      s.mesh.visible = s.shade.visible = s.mirror.visible = false;
      s.grip = s.offhand = s.head = null;
      if (s.card) s.card.mesh.visible=false;
    }
    return game.fighters.map(f=>{
      const s = slots[f.id] ??= slot();
      const {mesh,shade,mirror} = s;
      const p = project(f.pos);
      const floor = project({...f.pos,y:0});
      const order = f.id===0 ? priority+.1 : floor.y+(f.move?.power ? .14 : .08);
      const data = sample(f.character.id,animationState(f));
      if (!data) {
        missing++;
        const card = s.card ??= sprite(scene,300,240,174,1.5);
        card.mesh.visible = true;
        card.place(p,order);
        fallback(card,f);
        return card.mesh;
      }
      const {clip,frame,texture} = data;
      const {width,height,dx,dy,u,v,du,dv,offset} = layout(clip,frame);
      const uv = mesh.geometry.attributes.uv;
      uv.setXY(0,u,v); uv.setXY(1,u+du,v);
      uv.setXY(2,u,v-dv); uv.setXY(3,u+du,v-dv);
      uv.needsUpdate = true;
      for (const layer of [mesh,shade,mirror]) {
        layer.visible = true;
        layer.material.map = texture;
      }
      mesh.scale.set(width,height,1);
      mesh.position.set(p.x+dx,-p.y-dy,0);
      mesh.renderOrder = order;
      const lift = Math.max(0,floor.y-p.y);
      mirror.position.set(p.x+dx,-floor.y+dy*.62-lift*.3,0);
      mirror.scale.set(width,-height*.62,1);
      mirror.material.opacity = (f.indoor ? .12 : .22)*Math.max(0,1-lift/90);
      mirror.renderOrder = floor.y-.12;
      shade.position.set(p.x+dx+dy*.19,-floor.y+dy*.16,0);
      shade.scale.set(width,-height*.16,1);
      shade.material.opacity = Math.max(.16,.58-lift/240);
      shade.renderOrder = floor.y-.1;
      for (const name of ['grip','offhand','head']) {
        const local = offset(frame.sockets.equipment[name]);
        s[name] = {x:p.x+local.x,y:p.y+local.y};
      }
      if (showRig && f.id===0) {
        debug.mesh.visible = true;
        debug.place(p,2020);
        debug.draw(c=>{
          c.fillStyle='#84f3ff';
          for (const socket of Object.values(frame.sockets.equipment)) {
            const {x,y}=offset(socket);
            c.fillRect(x-2,y-2,4,4);
          }
        });
      }
      return mesh;
    });
  }
  function finish() {
    if (missing) fallbackFrames++;
    for (const {mesh,shade,mirror} of slots) {
      shade.visible = mirror.visible = mesh.visible;
      if (!mesh.visible) mesh.material.map = shade.material.map = mirror.material.map = null;
    }
    debug.mesh.visible &&= slots[0].mesh.visible;
  }
  return {draw,finish,grip:(f,name='grip')=>slots[f.id][name],shadows:true,roots:[],
    stats:()=>({backend:'sprites',missing,fallbackFrames,pages:pages.entries.size,
      atlasMiB:pages.bytes/1048576,peakAtlasMiB:pages.peak/1048576})};
}
