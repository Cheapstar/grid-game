import { specials, timers, unavailable, cast, tickSummons } from './specials.js';
import { attackAngle, impactSeconds } from './impact.js';
import { pitch } from './sprites/camera.js';
import { perimeter, walls, roomAt, anchors, volumes, pads } from './arena.js';
import { navigation, distance } from './navigation.js';
import { withKit } from './characters/kits.js';
import { incidents, cancelEvent, women } from './incidents.js';
import { rules, Round, kits } from './rules.js';
import RAPIER from '@dimforge/rapier3d-compat';
import { COLLISION_GROUPS, interactionGroups, gravity } from './character/profile.js';
import { CharacterController } from './character/controller.js';
import { defaultCharacter, characters, roster } from './characters/index.js';

export const dt = 1 / 60;
export const px = 80;
// Shared by the body, foot planting and strike contact on the rooftop.
export const modelScale = .84;
// The roof and the silhouette use different orthographic elevations.
export { pitch };
const depthScale = (2 / 3) / Math.sin(pitch);
const bagRadius = 0.33;
const bagHeight = 1.76;
export const elevation = Math.sqrt(5) / 3;
export const start = { x: 754, y: 525 };
const root = Math.SQRT1_2;


export function project({ x, y = 0, z }) {
  return {
    x: start.x + (x - z) * px * root,
    y: start.y + ((x + z) * root * 2 / 3 - y * elevation) * px,
  };
}

// Project both the authored strike path and contact flashes through
// the same lowered character camera as the on-screen rig.
export function characterOffset({x,y,z},yaw,floor=false){
  const a=yaw-Math.PI/4, sin=Math.sin(a), cos=Math.cos(a);
  return {x:(cos*x+sin*z)*px*modelScale,
    y:((cos*z-sin*x)*Math.sin(pitch)-(floor?0:y*Math.cos(pitch)))*px*modelScale};
}

export function contactPixel({origin,yaw,point}){
  const p=project(origin), offset=characterOffset(point,yaw);
  return {x:p.x+offset.x,y:p.y+offset.y};
}

export function ground(x, y) {
  const u = (x - start.x) * root / px;
  const v = (y - start.y) * 1.5 * root / px;
  return { x: v + u, z: v - u };
}

export const bag = ground(903, 525);
export const boundary = perimeter.map(p => ground(...p));
const edges = walls.map(({ a, b }) => [ground(...a), ground(...b)]);
export const {blocked,route} = navigation(edges,bag);

export const moves = defaultCharacter.moves;
export const cooldown = defaultCharacter.profile.movement.cooldown;

const WORLD_GROUPS = interactionGroups(COLLISION_GROUPS.WORLD, 0xffff);

function createRooftop(world) {
  const box = (x, z, w, d, h, top) => world.createCollider(
    RAPIER.ColliderDesc.cuboid(w / 2, h / 2, d / 2)
      .setTranslation(x, top - h / 2, z)
      .setCollisionGroups(WORLD_GROUPS)
      .setSolverGroups(WORLD_GROUPS),
  );
  box(0, 0, 60, 60, 1, 0);
  const target = world.createCollider(
    RAPIER.ColliderDesc.cylinder(bagHeight / 2, bagRadius)
      .setTranslation(bag.x, bagHeight / 2, bag.z)
      .setCollisionGroups(WORLD_GROUPS)
      .setSolverGroups(WORLD_GROUPS),
  );
  function wallBetween(p, q) {
    const angle = -Math.atan2(q.z - p.z, q.x - p.x) / 2;
    const wall = box((p.x + q.x) / 2, (p.z + q.z) / 2, distance(p, q) + 0.05, 0.08, 6, 6);
    wall.setRotation({ x: 0, y: Math.sin(angle), z: 0, w: Math.cos(angle) });
  }
  for (const [a,b] of edges) wallBetween(a,b);
  return target;
}

const arena = {
  strideDistance({ x, z }) {
    // Convert ground travel to model metres to keep a planted shoe stationary.
    const across = (x - z) * root;
    const depth = (x + z) * root * depthScale;
    return Math.hypot(across, depth) / modelScale;
  },
  findBraceSpot(pos, name, point, target) {
    const dx = target.x - pos.x;
    const dz = target.z - pos.z;
    const dist = Math.hypot(dx, dz);
    const special = name === 'special';
    if (dist < 0.05 || dist > (special ? 4.8 : 2.15)) return null;
    if (Math.abs(project(target).y - project(pos).y) >= (special ? 90 : 72)) return null;

    // Subtract the angle of the actual knuckles/heel from the target bearing.
    // Leave a few centimetres of follow-through inside the front of the target.
    const yaw = Math.atan2(dx, dz) - (point ? Math.atan2(point.x, point.z) : 0);
    const reach = point ? Math.hypot(point.x, point.z) * modelScale + bagRadius - 0.04 : 1.42;
    const brace = special && dist >= reach ? null : {
      x: target.x - dx / dist * reach, z: target.z - dz / dist * reach,
    };
    return { yaw, brace };
  },
  checkStrike(pos, name, yaw, point, airborneStrike, target) {
    const dx = target.x - pos.x;
    const dz = target.z - pos.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 0.05 || dist > (name === 'special' ? 5.1 : 2.25) || (!airborneStrike && pos.y > 0.35)) return false;
    const sin = Math.sin(yaw), cos = Math.cos(yaw);
    if (point) {
      const x = (cos * point.x + sin * point.z) * modelScale;
      const z = (cos * point.z - sin * point.x) * modelScale;
      const height = pos.y + point.y * modelScale;
      return height >= 0 && height <= bagHeight && Math.hypot(dx - x, dz - z) <= bagRadius;
    }
    return (dx * sin + dz * cos) / dist > 0.35;
  },
};

class Fighter {
  constructor(effect, character = defaultCharacter) {
    this.effect = effect;
    this.character = character;
    this.world = new RAPIER.World({ x: 0, y: -gravity, z: 0 });
    this.world.timestep = dt;
    this.bagCollider = createRooftop(this.world);
    this.player = new CharacterController(this.world, character, {
      strideDistance: arena.strideDistance,
      constrain: p => p,
      findBraceSpot: (pos, name, point) => {
        this.aim = this.game.match || distance(pos,this.other.pos)<distance(pos,bag) ? this.other : null;
        if(this.aim?.remote){
          const decoy=this.game.summons.find(s=>s.owner===this.aim && s.kind==='decoy');
          return decoy && !blocked(pos,decoy.pos) ? arena.findBraceSpot(pos,name,point,decoy.pos) : null;
        }
        if (blocked(pos,this.aim?.pos ?? bag)) return null;
        return arena.findBraceSpot(pos, name, point, this.aim?.pos ?? bag);
      },
      checkStrike: (pos, name, yaw, point, air) => {
        if(this.aim?.remote){
          const decoy=this.game.summons.find(s=>s.owner===this.aim && s.kind==='decoy');
          if(!decoy || blocked(pos,decoy.pos) || !arena.checkStrike(pos,name,yaw,point,air,decoy.pos))return false;
          const at=project(decoy.pos);
          this.game.impact(this,{x:at.x,y:at.y-64},at,this.move,this.move.power);
          this.game.summons.splice(this.game.summons.indexOf(decoy),1);
          return true;
        }
        if ((this.aim && !this.aim.vulnerable) || blocked(pos, this.aim?.pos ?? bag)) return false;
        // Test the actual contact height so low strikes can pass under a jump.
        // Rising punches cross a crouched guard on their way up.
        if (this.aim && point) {
          const height = pos.y + point.y * modelScale - this.aim.pos.y;
          const rising = (this.move.base ?? name) === 'uppercut';
          if (height < 0 || (this.aim.player.squatting && !rising && height > this.aim.player.profile.dimensions.squatHeight)) return false;
        }
        const hit = arena.checkStrike(pos, name, yaw, point, air, this.aim?.pos ?? bag);
        if (hit) {
          this.hitBag = !this.aim;
          const target=project(this.aim?.pos??bag);
          const at=point?contactPixel({origin:pos,yaw,point}):
            {x:target.x,y:target.y-(name==='stamp'?35:88)};
          this.game.impact(this,at,target,this.move,this.move.power);
          if (this.aim) this.game.damage(this,this.aim,this.move.damage??kits.worker[0].damage,this.move.power,'melee');
        }
        return hit;
      },
    }, effect);
  }

  get vulnerable() {
    return !this.remote && !this.ragdoll && !this.absent && !this.protection && !this.respawn &&
      !(this.move?.dodge && this.t>.06 && this.t<.32);
  }
  get ready() {
    return !this.absent && !this.respawn && (!this.game.match || this.game.match.active);
  }
  get indoor() { return this.room !== 'rooftop'; }
  get keys() { return this.player.keys; }
  get pos() { return this.player.pos; }
  get grounded() { return this.player.grounded; }
  get vy() { return this.player.vy; }
  get stride() { return this.player.stride; }
  get dir() { return this.player.dir; }
  get yaw() { return this.player.yaw; }
  get displayYaw() {
    if (this.mode !== 'walk' && this.mode !== 'run') return this.player.displayYaw;
    // Resolve the stride direction in the same projection as strideDistance.
    const a = this.player.yaw - Math.PI / 4;
    return Math.PI / 4 + Math.atan2(Math.sin(a), Math.cos(a) * depthScale);
  }
  get back() { return this.player.back; }
  get time() { return this.player.time; }
  get mode() { return this.player.mode; }
  get move() { return this.player.move; }
  get t() { return this.player.t; }
  get hit() { return this.player.hit; }
  get hits() { return this.player.hits; }
  get freeze() { return this.player.freeze; }
  get power() { return this.player.power; }
  get impactDir() { return this.player.impactDir; }
  get impactMove() { return this.player.impactMove; }
  get strikeContact() { return this.player.strikeContact; }
  get recharge() { return this.player.recharge; }
  get landing() { return this.player.landing; }
  get hint() { return this.player.hint; }
  get hintTime() { return this.player.hintTime; }
  get skeleton() { return this.player.skeleton; }
  get ragdoll() { return this.player.ragdoll; }
  get recovering() { return this.player.recovering; }
  get rigStats() { return this.player.rigStats; }

  spawn(x, y, fresh = false) {
    const { hits, recharge } = this.player;
    this.player.reset({ ...ground(x, y), y: 0 });
    if (!fresh) Object.assign(this.player, { hits, recharge });
    this.room = roomAt({x,y});
    Object.assign(this,{ hp:rules.hp,respawn:0,protection:0,ability:0,wind:0,boost:0,haste:0,absent:0,
      reaction:.42,plan:[],replan:0,lastHit:null,shot:0 });
    for(const key of timers)this[key]=0;
    this.date=null;
    this.box=false;
    this.player.speedFactor=1;
    this.player.slump=false;
    this.hitBag = false;
    this.held = null;
    this.aim = null;
  }

  knockDown(power, other=this.other, launch=1) {
    const scale = 145 * power / Math.max(.1, distance(this.pos, other.pos));
    other.triggerImpact({
      x: (other.pos.x - this.pos.x) * scale, y: 97 * Math.abs(power) * launch,
      z: (other.pos.z - this.pos.z) * scale, target: 'chest', stun: .76,
    });
  }

  inform(text) { this.player.inform(text); }

  jump() {
    if (this.ready) this.player.jump();
  }

  trigger(name) {
    if (!this.ready || this.game.match) return;
    if (!this.held && !moves[name]?.contextual) this.player.trigger(name);
    else if (this.held) this.inform('Throw or smash the item first');
  }

  triggerImpact(impulse = null) {
    this.player.triggerImpact(impulse);
  }

  // Convert the wrist to the same ground and height units as a projectile,
  // compensating for the different elevations of the stage and actor cameras.
  get grip() {
    const { x, y, z } = this.skeleton.joints.rightWrist;
    const a = this.displayYaw - Math.PI / 4;
    const view = pitch;
    const forward = (z * Math.cos(a) - x * Math.sin(a)) * Math.sin(view) * 1.5;
    const side = x * Math.cos(a) + z * Math.sin(a);
    return {
      x: this.pos.x + (forward + side) * root * modelScale,
      z: this.pos.z + (forward - side) * root * modelScale,
      y: this.pos.y + y * modelScale * Math.cos(view) / elevation,
    };
  }
}

const floor = (kind, x, y) => ({ kind, ...ground(x, y), y: 0, state: 'floor', age: 0 });

export class Game extends Fighter {
  constructor(effect = () => {}, character = defaultCharacter, options = {}) {
    const scored=!!options.mode;
    const pick=c=>scored?withKit(c):c;
    super(effect,pick(character));
    const opposite = character.team==='Employees' ? characters.ceo : defaultCharacter;
    const partner = scored ? (options.opponent??opposite) : character.id==='ceo'?defaultCharacter:characters.ceo;
    this.rival=new Fighter(effect,pick(partner));
    this.options=options;
    this.local=options.mode==='local';
    this.fighters=[this,this.rival];
    const size=options.size??1;
    for(let i=1;i<size;i++)for(const leader of [character,partner]){
      const options=roster.filter(c=>c.team===leader.team&&!this.fighters.some(f=>f.character.id===c.id));
      const next=options.find(c=>women.has(c.id)!==women.has(leader.id))??options[0];
      this.fighters.push(new Fighter(effect,pick(next)));
    }
    this.fighters.forEach((f,id)=>{
      f.game=this;
      f.id=id;
      f.team=scored?Number(f.character.team==='Management'):id;
      f.other=this.fighters[id%2?0:1];
      f.bagCollider.setEnabled(!scored);
      f.player.arena.competitive=scored;
    });
    this.reset(false);
  }

  dispose() { for(const f of this.fighters) f.world.free(); }

  reset(rematch=true) {
    const {mode,size=1,seed=1,incidents=true}=this.options;
    this.match=mode ? new Round(size,seed,incidents,rematch) : null;
    this.clock=0;
    this.pending=[];
    this.summons=[];
    this.declarations=[];
    this.impacts=[];
    this.coffeePads=pads.slice(2).map(p=>({...ground(...p),y:0}));
    this.props=anchors.map((args,id)=>({...floor(...args),id,owner:null,durability:args[0]==='chair'?5:1}));
    this.reveal={office:mode?1:0,meeting:0,restroom:0};
    for(const f of this.fighters) {
      const pad=mode?pads[f.id]:f.id===0?[start.x,start.y]:[1160,515];
      f.spawn(...pad,true);
      f.other=this.fighters[f.id%2?0:1];
      f.player.yaw=f.player.targetYaw=f.id%2?-Math.PI/4:3*Math.PI/4;
      f.gear=null;
      const kind=f.character.equipment;
      if(kind) {
        f.gear={kind,id:this.props.length,owner:f,state:'equipped',age:0,durability:4,
          socket:kind==='shoe'?'rightFoot':'chest'};
        this.props.push(f.gear);
      }
    }
    this.engaged=false;
    this.shock=0;
  }

  get humans() { return this.options.bots ? [] : this.local ? [this, this.rival] : [this]; }
  setLocal(value) {
    if(this.match)return;
    this.local=value;
    for(const f of this.fighters)f.keys.clear();
  }

  equip(f) {
    if(!f.ready || f.wind || f.remote || !f.gear || f.held || f.move || f.ragdoll || f.gear.state!=='equipped')return;
    f.held=f.gear;
    f.player.carrying=true;
    Object.assign(f.gear,f.grip,{state:'held',socket:'rightWrist'});
  }

  attack(f,index) {
    if(!f.ready || f.wind || f.remote || f.move || f.ragdoll || !f.grounded || !this.match)return;
    let skill=f.character.kit[index];
    if(!skill)return;
    if(skill.projectile){
      if(!f.held && f.gear?.state==='equipped')this.equip(f);
      if(f.held?.kind===skill.gear)return this.interact(f);
      if(this.nearest(f)?.kind===skill.gear)return this.interact(f);
      index=0;
    }
    if(f.held)return this.interact(f);
    if(skill.gear && f.gear?.state!=='equipped')index=0;
    f.protection=0;
    f.player.trigger('skill'+index);
  }

  faction(f) {
    if(!this.match || !f.ready || f.ability || f.ragdoll || f.move || f.held)return;
    const reason=unavailable(this,f);
    if(reason)return f.inform(reason);
    if(f.character.id==='sales'){
      if(!f.grounded)return;
      // Keep the overhead smash contact aligned with the radial ground hit.
      f.player.trigger('smash',{duration:rules.warning/moves.smash.eventAt,eventAt:null});
    }
    f.wind=rules.warning;
    f.ability=rules.ability;
    f.protection=0;
    this.effect('swing');
  }

  impact(f,at,target,move,power) {
    const origin=project(f.pos);
    const dx=target.x-origin.x, dy=target.y-origin.y;
    const angle=attackAngle(move,dx,dy,Math.sign(dx)||f.dir);
    this.impacts.push({x:at.x,y:at.y,angle,power,age:0});
  }

  damage(source,target,amount,power,kind) {
    if(!target.vulnerable || source?.team===target.team)return;
    if(kind==='faction'&&source){
      const at=project(target.pos);
      this.impact(source,{x:at.x,y:at.y-72},at,{},power);
    }
    if(source?.review)amount=Math.max(1,Math.round(amount*.6));
    const linked=target.family ? this.fighters.filter(a=>a!==target && a.team===target.team &&
      a.family && a.vulnerable) : [];
    const share=Math.floor(amount/(1+linked.length));
    for(const ally of linked)if(share)this.pending.push({source,target:ally,amount:share,power:0,kind,shared:true});
    this.pending.push({source,target,amount:amount-share*linked.length,power,kind});
  }

  resolveHits() {
    // Collect first, then apply. A reciprocal KO must survive either update order.
    const impacts=new Map();
    for(const hit of this.pending){
      const {target,source,amount,kind}=hit;
      if(target.hp<=0)continue;
      if(source)target.lastHit={source,time:this.clock,kind};
      if(this.match)target.hp=Math.max(0,target.hp-amount);
      if(!hit.shared || !impacts.has(target))impacts.set(target,hit);
    }
    this.pending.length=0;
    for(const [f,{source,power,kind,shared}] of impacts){
      if(f.hp>0 && (shared || f.armor || (kind==='faction' && !power)))continue;
      const move=kind==='melee'?source?.move:null;
      if(f.held)this.drop(f.held,f.pos);
      f.held=null;
      f.player.carrying=false;
      f.wind=0;
      if(source)source.knockDown(power*(move?.pull?-.45:1)*(source.boost?1.35:1),f,move?.launch);
      else f.triggerImpact();
      if(f.hp>0)continue;
      if(f.gear?.state==='equipped')this.drop(f.gear,f.pos);
      cancelEvent(this);
      f.respawn=rules.respawn;
      f.keys.clear();
      const last=f.lastHit;
      if(last && this.clock-last.time<=rules.assist){
        const side=last.source.team;
        this.match.score[side]++;
        if(last.kind==='prop')this.match.propKO[side]++;
        this.match.log.push({time:this.clock,source:last.source.id,victim:f.id,kind:last.kind});
      }
    }
    if(this.match && (this.match.time<1e-7 || Math.max(...this.match.score)>=this.match.win))cancelEvent(this);
    if (!(this.options.online && this.match.phase==="fight" && this.match.time>1e-7 && this.match.score[0]===this.match.score[1]))this.match?.resolve();
    if(this.match?.phase==='result')for(const f of this.fighters){f.wind=0;f.keys.clear();}
  }

  revive(f) {
    const enemies=this.fighters.filter(a=>a.team!==f.team&&!a.respawn);
    const safe=p=>Math.min(...enemies.map(e=>distance(ground(...p),e.pos)));
    const pad=pads.slice().sort((a,b)=>safe(b)-safe(a))[0];
    f.spawn(...pad);
    f.protection=rules.guard;
  }

  drop(item,pos) {
    Object.assign(item,{x:pos.x,z:pos.z,y:0,state:'floor',age:0,owner:null,socket:null});
  }

  nearest(f) {
    let best, range = 1.17;
    for (const prop of this.props) {
      const d = distance(f.pos, prop);
      if (prop.kind!=='coffee' && prop.state === 'floor' && d < range && !blocked(f.pos, prop)) {
        best = prop;
        range = d;
      }
    }
    return best;
  }

  interact(f, smash = false) {
    if (!f.ready || f.wind || f.remote || f.move || f.ragdoll || !f.grounded) return;
    const item = f.held || this.nearest(f);
    if (!item) return this.inform('Move closer to a mug, plant or laptop');
    const name = smash ? 'smash' : f.held ? 'toss' : 'grab';
    if (name==='toss') f.protection=0;
    const target = f.held ? f.other.pos : item;
    f.player.targetYaw = Math.atan2(target.x - f.pos.x, target.z - f.pos.z);
    // Step into reach before the arm comes down. Solve in image space
    // because the ground and the arm use different camera elevations.
    let brace;
    if (!f.held) {
      const action = moves[name];
      const pose = f.player.animator.evaluateNominal({ action: name, t: action.eventAt });
      const wrist = pose.joints.rightWrist;
      const a = f.player.targetYaw - Math.PI / 4;
      const tilt = pitch;
      const side = wrist.x * Math.cos(a) + wrist.z * Math.sin(a);
      const depth = wrist.z * Math.cos(a) - wrist.x * Math.sin(a);
      const at = project(target);
      brace = ground(at.x - side * px * modelScale, at.y - depth * Math.sin(tilt) * px * modelScale);
    }
    f.player.trigger(name, { item, brace, plant: moves[name].eventAt * .85 });
  }

  breakItem(item) {
    Object.assign(item, { state: 'broken', age: 0, owner:null, durability:0 });
    this.shock = 1;
    this.effect('break');
  }

  contact(f) {
    const { name, item } = f.move;
    if (item.state !== 'floor' && item !== f.held) return;
    if (!f.held && distance(f.grip, item) > .49) return;
    if (name === 'grab') {
      f.held = item;
      f.player.carrying = true;
      Object.assign(item, f.grip, { state: 'held', owner:f, socket:'rightWrist' });
      return;
    }
    f.held = null;
    f.player.carrying = false;
    if (name === 'smash') {
      this.impact(f,project(f.grip),project(item),f.move,1.3);
      this.breakItem(item);
      f.player.freeze = .075;
      return;
    }
    // Aim once at release. Moving out of the flight path dodges the throw.
    const from = f.grip;
    if (blocked(f.pos,from))return this.land(item,f.pos);
    const dest = f.other.pos;
    const duration = Math.max(.18, distance(from, dest) / 10);
    Object.assign(item, from, {
      state: 'flying', age: 0, owner: f, socket:null, struck:new Set(),
      vx: (dest.x - from.x) / duration, vz: (dest.z - from.z) / duration,
      vy: (1.12 - from.y) / duration + 7 * Math.min(.86, duration),
    });
    if(item.kind==='chair'){
      const speed=rules.maxRoll/Math.max(.1,distance(from,dest));
      Object.assign(item,{y:.14,vy:0,vx:(dest.x-from.x)*speed,vz:(dest.z-from.z)*speed});
    }
    this.engaged = true;
  }

  land(item,at=item) {
    if(--item.durability>0)this.drop(item,at);
    else this.breakItem(item);
  }

  updateProp(item) {
    if(item.state==='broken'){item.age=Math.min(2,item.age+dt);return;}
    if(item.state!=='flying')return;
    const rolling=item.kind==='chair';
    const old={x:item.x,z:item.z};
    item.age+=dt;
    item.x+=item.vx*dt;
    item.z+=item.vz*dt;
    if(rolling){
      item.vx*=.98;item.vz*=.98;
    }else{
      item.y+=item.vy*dt-7*dt*dt;
      item.vy-=14*dt;
    }
    if(blocked(old,item,.055))return this.land(item,old);
    const attacker=item.owner;
    for(const target of this.fighters){
      if(target.team===attacker.team || !target.vulnerable || item.struck.has(target.id))continue;
      if(distance(item,target.pos)>.5 || item.y<target.pos.y || item.y>target.pos.y+(target.player.squatting?target.player.profile.dimensions.squatHeight:1.94) || blocked(item,target.pos))continue;
      item.struck.add(target.id);
      const travel=project({x:item.vx,y:item.vy,z:item.vz});
      this.impacts.push({...project(item),angle:Math.atan2(travel.y-start.y,travel.x-start.x),power:1.28,age:0});
      this.damage(attacker,target,rolling?rules.chairDamage:rules.propDamage,1.28,'prop');
      attacker.player.hits++;
      attacker.player.freeze=.05;
      this.shock=1;
      if(!rolling)return this.land(item);
    }
    if(item.y<.12 || item.age>1.65)this.land(item);
  }

  cpu(f) {
    f.keys.clear();
    const decoy=this.summons.find(s=>s.kind==='decoy' && s.owner===f.other && s.owner.remote);
    if(f.remote || (f.other.remote && !decoy && !f.date))return;
    const target=f.date??decoy??f.other;
    if(!f.ready || f.ragdoll || f.move || target.respawn || target.absent)return;
    if(!this.match && !this.engaged)return;
    f.reaction-=dt;
    if(f.reaction>0 || target.ragdoll)return;
    const rand=this.match?.random??(()=>.5);
    const d=distance(f.pos,target.pos);
    if(f.date && (d<1.1 || this.match.incident?.depart))return;
    if(target===decoy && !f.wind && d<1.55 && !blocked(f.pos,target.pos)){
      f.player.trigger('skill0');
      f.reaction=.64;
      return;
    }
    if(!decoy && !f.date && !blocked(f.pos,target.pos)){
      if(this.match && !f.held && !f.ability && d<2.7 && rand()<.16)this.faction(f);
      if(f.held && d<7.3 || !f.held && d>2 && this.nearest(f)){
        this.interact(f);
        f.reaction=.24+rand()*.3;
        return;
      }
      if(d<1.59 && Math.abs(project(target.pos).y-project(f.pos).y)<67){
        if(this.match)this.attack(f,Math.floor(rand()*3));
        else f.trigger('kick');
        f.reaction=.44+rand()*.54;
        return;
      }
    }
    f.replan-=dt;
    if(f.replan<=0 || !f.plan.length){
      f.plan=route(f.pos,target.pos,!this.match);
      f.replan=.46;
    }
    while(f.plan.length>1 && distance(f.pos,f.plan[0])<.22)f.plan.shift();
    const next=f.plan[0];
    if(!next)return;
    const x=next.x-f.pos.x,z=next.z-f.pos.z;
    const m=Math.hypot(x,z);
    if(Math.abs(x-z)>m*.52)f.keys.add(x>z?'KeyD':'KeyA');
    if(Math.abs(x+z)>m*.52)f.keys.add(x+z>0?'KeyS':'KeyW');
    if(m>1.05 && d>2.1)f.keys.add('ShiftLeft');
  }

  tickFighter(f) {
    if(f.respawn){
      f.respawn=Math.max(0,f.respawn-dt);
      if(!f.respawn)this.revive(f);
      else if(f.ragdoll)f.player.step(dt,gravity);
      return;
    }
    if(f.absent)return;
    for(const key of ['ability','protection',...timers])f[key]=Math.max(0,f[key]-dt);
    if(f.wind){
      f.wind=Math.max(0,f.wind-dt);
      if(!f.wind){
        cast(this,f,blocked);
        if(f.ability)this.declarations.push({id:f.id,team:f.team,actor:f.character.name,
          move:specials[f.character.id],until:this.clock+1.65});
      }
    }
    f.player.pull=f.meeting && !f.armor ? f.meetingAt : null;
    f.player.attackRate=f.coffee?1.35:1;
    const limp=f.gear?.kind==='shoe' && f.gear.state!=='equipped';
    f.player.speedFactor=f.haste||f.coffee?1.35:f.player.slump?.78:limp?.88+.11*Math.sin(f.stride):1;
    f.player.step(dt,gravity);
    f.room=roomAt(project({...f.pos,y:0}),f.room);
    if(f.held) {
      Object.assign(f.held,f.grip);
      if(f.ragdoll){
        this.drop(f.held,f.pos); f.held=null; f.player.carrying=false;
      }
    }
    if(f.move?.eventAt && !f.move.fired && f.t>=f.move.eventAt){
      f.move.fired=true;
      this.contact(f);
    }
  }

  step() {
    for(const impact of this.impacts)impact.age+=dt;
    while(this.impacts[0]?.age>=impactSeconds)this.impacts.shift();
    if(this.match?.phase==='result')return;
    this.clock+=dt;
    while(this.declarations[0]?.until<=this.clock)this.declarations.shift();
    this.match?.tick(dt);
    if(this.match && !this.match.active){
      for(const f of this.fighters)f.player.step(dt,gravity);
      return;
    }
    incidents(this,dt);
    this.shock=Math.max(0,this.shock-dt*6);
    if(this.move?.power && (this.indoor || this.aim===this.rival))this.engaged=true;
    for(const f of this.fighters){
      if(this.fighters.length>2){
        const foes=this.fighters.filter(e=>e.team!==f.team && !e.absent && !e.respawn);
        const weight=e=>distance(f.pos,e.pos)+(blocked(f.pos,e.pos)?3:0)+
          this.fighters.filter(a=>a!==f && a.team===f.team && a.aim===e && a.move).length*1.4;
        f.other=foes.sort((a,b)=>weight(a)-weight(b))[0]??f.other;
      }
      if(!this.humans.includes(f))this.cpu(f);
    }
    for(const f of this.fighters)this.tickFighter(f);
    if(this.summons.length)tickSummons(this,dt,blocked);
    for(const item of this.props)this.updateProp(item);
    this.resolveHits();
    for(const key of Object.keys(volumes)) {
      const occupied=this.humans.some(f=>key==='office'?f.indoor:f.room===key);
      this.reveal[key]=Math.min(1,Math.max(0,this.reveal[key]+(occupied?1:-1)*dt/.3));
    }
  }
}
