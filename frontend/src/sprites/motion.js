import { moveDefinitions } from './animation.js';
import contacts from './contacts.json' with {type:'json'};

export const rigCounts = {jointCount:0,boneCount:0};

// Collision anchors never depend on network state, selected FPS or facing bins.
// Only the displayed sprite and cosmetic attachments use the atlas sockets.
export function strikePoint(move, pose) {
  return pose.point ?? null;
}

function lerp(a,b,k) {
  return {x:a.x+(b.x-a.x)*k, y:a.y+(b.y-a.y)*k, z:a.z+(b.z-a.z)*k};
}

export class CharacterAnimator {
  constructor(profile) {
    this.data = contacts[profile.id];
    this.moves = moveDefinitions(profile.moves);
    this.reset();
  }
  reset() { this.currentPose = {joints:this.data.guard}; }
  update(dt,state) {
    this.currentPose = this.evaluateNominal(state);
    return this.currentPose;
  }
  evaluateNominal({action, t=0, stride=0, carrying}) {
    const guard = this.data.guard;
    // A miss diverges only in recovery. The controller still samples its
    // outgoing trail for 45 ms after the strike.
    const key = action.replace(/Miss$/, '');
    const hit = this.data[key];
    const joints = {...guard};
    if(action==='squat'||action==='airborne'){
      const squat=action==='squat';
      const lift=squat?0:Math.sin(Math.PI*t);
      for(const [name,p] of Object.entries(guard)){
        const foot=/Ankle|Toe/.test(name), knee=name.endsWith('Knee');
        const y = squat ? (foot ? 0 : knee ? -.11 : -.31) : (foot ? .32 : knee ? .28 : 0)*lift;
        joints[name]={...p,y:p.y+y,z:p.z+(knee ? (squat ? .19 : .22*lift) : 0)};
      }
    }
    const move = this.moves[key];
    let point = hit?.point;
    if (point && move) {
      const limb = move.body ?? (move.strikeHand ? move.strikeHand+'Wrist' : move.strikeFoot+'Ankle');
      const amount = Math.max(0,1-Math.abs(t-move.contact)*2.8);
      point = lerp(guard[limb],point,amount);
      joints[limb] = point;
    }
    if (carrying) joints.rightWrist = {x:-.25,y:(action==='squat' ? .85 : 1.18)+.025*Math.sin(stride),z:.31};
    if (hit?.wrist) {
      const at = move.eventAt;
      const k = t<=at ? t/at : (1-t)/(1-at);
      joints.rightWrist = lerp(joints.rightWrist,hit.wrist,k);
    }
    return {joints,point};
  }
}
