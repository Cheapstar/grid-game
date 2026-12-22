import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { setImmediate } from 'node:timers/promises';
import { roster } from '../frontend/src/characters/index.js';
import { withKit } from '../frontend/src/characters/kits.js';
import { CharacterAnimator } from '../frontend/src/character/animator.js';
import { CharacterAnimator as Collision } from '../frontend/src/sprites/motion.js';
import { animationState, frameAt, facingFor, yawFor } from '../frontend/src/sprites/animation.js';
import { layout } from '../frontend/src/sprites/actors.js';
import { Pages } from '../frontend/src/sprites/pages.js';
import { contacts } from '../frontend/tools/sprite-baker/contacts.js';
import { animations, poseAt, timeline, sockets } from '../frontend/tools/sprite-baker/metadata/index.js';
import { pack, pixels } from '../frontend/tools/sprite-baker/atlas-packer/index.js';
import { trim } from '../frontend/tools/sprite-baker/renderer/trim.js';
import { hash, bakeClip } from '../frontend/tools/sprite-baker/exporter/index.js';

const near = (a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' vs '+b);
for (let facing=0;facing<8;facing++) {
  for (const delta of [-.39,0,.39]) {
    assert.equal(facingFor(yawFor(facing)+delta-2*Math.PI),facing);
  }
}
const fighter = {displayYaw:yawFor(1),mode:'run',stride:Math.PI,player:{},held:{}};
assert.equal(animationState(fighter).phase,.5);
assert.equal(animationState(fighter).action,'runCarry');
fighter.gear = {kind:'shoe',state:'floor'};
assert.ok(animationState(fighter).variant);
fighter.gear.kind='calculator';
assert.ok(!animationState(fighter).variant);

const committed = JSON.parse(readFileSync(new URL('../frontend/src/sprites/contacts.json',import.meta.url)));
for (const source of roster) {
  const c = withKit(source);
  const defs = animations(c);
  const animator = new CharacterAnimator(c.profile,c.clips);
  const collision = new Collision(c.profile);
  assert.deepEqual(contacts(source),committed[c.id],'Refresh gameplay anchors with npm run contacts');
  for (const id of ['idle','walk','run','squat','squatCarry','airborne','hookPunch','hookKick','ragdoll','recovering','skill0','skill1','skill2']) {
    assert.ok(defs[id]);
  }
  for (const [id,def] of Object.entries(defs)) {
    for (const fps of [12,18,24]) {
      const clip = timeline(id,def,fps);
      const {samples} = clip;
      near(samples.reduce((n,f)=>n+f.duration,0),def.duration);
      assert.ok(samples.every(f=>f.duration>0));
      for (const event of clip.events.filter(e=>e.t<1)) {
        const chosen = frameAt({directions:[samples]},{facing:0,phase:event.t});
        near(chosen.t,event.t);
      }
    }
    const t = def.contact ?? def.eventAt ?? .5;
    const pose = poseAt(animator,id,def,t);
    const points = sockets(pose.joints,({x,y})=>[x,y]);
    for (const key of ['leftHand','rightHand','leftFoot','rightFoot']) assert.ok(points[key].every(Number.isFinite));
    if (def.eventAt) {
      const wrist = collision.evaluateNominal({action:id,t}).joints.rightWrist;
      for (const k of ['x','y','z']) near(wrist[k],pose.joints.rightWrist[k]);
    }
    if (def.contact && (def.strikeHand || def.strikeFoot)) {
      const {point} = collision.evaluateNominal({action:id,t});
      for (const k of ['x','y','z']) near(point[k],committed[c.id][id.replace(/Miss$/,'')].point[k]);
    }
  }
}

// Synthetic bytes only. Exercise bottom-up readback, padding, page splitting,
// duplicate references, variable tiles and pivot offsets without any renderer.
const raw = new Uint8Array(4*5*4);
raw.set([1,2,3,255],4*(4+1));
raw.set([4,5,6,255],4*(8+1));
const {left,top,w,h,bytes} = trim(raw,4,5);
assert.deepEqual([left,top,w,h],[1,2,1,2]);
assert.deepEqual([...bytes],[4,5,6,255,1,2,3,255]);
assert.throws(()=>trim(new Uint8Array(4),1,1),/Empty/);
const a = {key:hash(bytes),w,h};
const b = {key:'b',w:2,h:2};
const packed = pack([a,a,b],5);
assert.equal(packed.positions.size,2);
assert.equal(packed.pages.length,2);
const page = packed.pages[packed.positions.get(a.key).page];
const data = pixels(page,()=>Buffer.from(bytes));
assert.deepEqual([...data.slice(0,4)],[4,5,6,255]);
assert.deepEqual([...data.slice(-4)],[1,2,3,255]);
const box = layout({pivot:[12,19],pixelsPerMeter:67.2,pages:packed.pages},
  {...packed.positions.get(a.key),left,top});
near(box.dx,-10.5);
near(box.dy,-16);
near(box.offset([14,20]).x,2);
near(box.offset([14,20]).y,1);

const released = [];
const pages = new Pages(async key=>({dispose:()=>released.push(key)}),32);
const tile = {width:2,height:2};
pages.get('a',tile);
pages.get('b',tile);
await setImmediate();
assert.ok(pages.get('a',tile));
assert.equal(pages.get('c',tile),undefined);
assert.equal(pages.entries.size,2);
pages.tick++;
pages.get('a',tile);
pages.get('c',tile);
assert.deepEqual(released,['b']);
assert.equal(pages.peak,32);

// A single synthetic 4-byte value per direction exercises the exporter in
// memory. No filesystem output, game assets, browser or WebGL context.
const files = new Map();
const storage = {
  exists:key=>files.has(key), read:key=>files.get(key), mkdir:()=>{},
  publish:(key,value)=>files.set(key,Buffer.isBuffer(value) ? value : JSON.stringify(value)),
};
let reads=0;
const job = {
  root:'out',cache:'cache',id:'fixture',key:'first',def:{duration:1/12},
  resolution:192, fps:12, variant:false, progress:()=>{},
  check(){ if (reads===3) throw Error('interrupted'); },
  render(){
    reads++;
    return {rgba:'AQID/w==',crop:{left:1,top:2,w:1,h:1},sockets:{}};
  },
};
await assert.rejects(bakeClip(job,storage), /interrupted/);
assert.ok(!files.has('out/index.json'));
job.check=()=>{};
await bakeClip(job,storage);
assert.equal(reads,8,'interrupted records were reused');
const manifest = JSON.parse(files.get('out/index.json'));
const published = JSON.parse(files.get('out/'+manifest.fixture));
assert.equal(published.directions.length,8);
assert.equal(published.pages.length,1);
assert.equal(published.pages[0].width,3,'duplicate pixels share a single padded tile');
assert.equal(await bakeClip(job,storage),'cached');
assert.equal(reads,8);
await bakeClip({...job,key:'second',cache:'other'},storage);
assert.equal(reads,16,'new content invalidates the selected clip');
