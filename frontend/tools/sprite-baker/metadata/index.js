import { gravity } from '../../../src/character/profile.js';
import { idleSeconds, moveDefinitions, turn } from '../../../src/sprites/animation.js';

export function animations(character) {
  const {movement, ragdoll} = character.profile;
  const list = {};
  for (const action of ['idle','walk','run']) {
    const duration = action === 'idle' ? idleSeconds :
      turn / (movement[action+'Speed'] * movement[action+'StrideScale']);
    for (const suffix of ['', 'Carry', 'Slump']) {
      list[action+suffix] = {action, duration, loop:true, carrying:suffix==='Carry', slump:suffix==='Slump'};
    }
  }
  list.squat = {action:'squat', duration:.04};
  list.squatCarry = {...list.squat, carrying:true};
  list.airborne = {action:'airborne', duration:2*movement.jumpSpeed/gravity};
  list.ragdoll = {action:'ragdoll', duration:ragdoll.stunDuration};
  list.recovering = {action:'recovering', duration:ragdoll.recoveryDuration};
  for (const [action,move] of Object.entries(moveDefinitions(character.moves))) {
    list[action] = {action, ...move};
    if (character.clips[action+'Miss']) list[action+'Miss'] = {...move, action:action+'Miss'};
  }
  return list;
}

export function timeline(id, def, fps) {
  const {contact, eventAt, flight, duration} = def;
  const events = [];
  const add = (type,t) => {
    if (t != null) events.push({type, t, seconds:t*duration});
  };
  for (const event of def.events ?? []) add(event.type,event.t);
  add('hit',contact);
  add(def.action,eventAt);
  add('takeoff',flight?.[0]);
  add('land',flight?.[1]);
  if (!def.loop) add('recovered',1);
  events.sort((a,b)=>a.t-b.t);
  // Replace nearby samples with the event key to avoid a one-tick flash.
  const count = Math.ceil(duration*fps);
  const points = new Set([0, ...events.map(e=>e.t).filter(t=>t<1)]);
  for (let i=1; i<count; i++) {
    if (!events.some(e=>Math.abs(e.t*count-i)<.5)) points.add(i/count);
  }
  const keys = [...points].sort((a,b)=>a-b);
  const samples = keys.map((t,i)=>({
    t, duration:((keys[i+1] ?? 1)-t)*duration,
  }));
  return {id, duration, loop:!!def.loop, fps, events, hitAt:contact ?? null,
    timing:{hit:contact==null ? null : contact*duration,
      recovery:def.loop ? null : [(def.recoveryAt ?? contact ?? eventAt ?? 0)*duration,duration]}, samples};
}

export function poseAt(animator, id, def, t) {
  const {action, duration, carrying, slump} = def;
  const state = {action, carrying, slump, time:t*duration, stride:t*turn,
    speed:animator.profile.movement[action+'Speed'] ?? 0, airborne:id==='airborne', vy:animator.profile.movement.jumpSpeed*(1-2*t),
    t};
  // Each sample is independent so a resumed clip matches a fresh run.
  animator.reset();
  animator.tiePitch = action==='run' ? 30 : action==='walk' ? 15 : 4;
  return animator.evaluateNominal(state);
}

export function sockets(joints, project) {
  const socket = name => project(joints[name]);
  return {
    leftHand:socket('leftWrist'), rightHand:socket('rightWrist'),
    leftFoot:socket('leftAnkle'), rightFoot:socket('rightAnkle'),
    equipment:{grip:socket('rightWrist'), offhand:socket('leftWrist'),
      chest:socket('chest'), head:socket('head'), shoe:socket('rightAnkle')},
  };
}
