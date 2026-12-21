import RAPIER from '@dimforge/rapier3d-compat';
import { moveDefinitions } from './animation.js';
import contacts from './contacts.json' with {type:'json'};
import { COLLISION_GROUPS, interactionGroups } from '../character/profile.js';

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
    const move = this.moves[key];
    let point = hit?.point;
    if (point && move) {
      const limb = move.body ?? (move.strikeHand ? move.strikeHand+'Wrist' : move.strikeFoot+'Ankle');
      const amount = Math.max(0,1-Math.abs(t-move.contact)*2.8);
      point = lerp(guard[limb],point,amount);
      joints[limb] = point;
    }
    if (carrying) joints.rightWrist = {x:-.25,y:1.18+.025*Math.sin(stride),z:.31};
    if (hit?.wrist) {
      const at = move.eventAt;
      const k = t<=at ? t/at : (1-t)/(1-at);
      joints.rightWrist = lerp(joints.rightWrist,hit.wrist,k);
    }
    return {joints,point};
  }
}

// One transient rigid body absorbs impulses and collides with the same world
// during knockdown. The fall and stand-up drawings follow the stun clock.
export class RagdollSimulation {
  constructor(world,profile) {
    this.world = world;
    this.tuning = profile.ragdoll;
    this.radius = profile.dimensions.capsuleRadius;
    this.deactivate();
  }
  get bodyCount() { return Number(this.active); }
  get jointCount() { return 0; }
  get recoveryProgress() { return Math.min(1,this.recoveryAge/this.tuning.recoveryDuration); }
  get worldPosition() {
    const p=this.body.translation();
    return {x:p.x, y:Math.max(0,p.y-this.radius), z:p.z};
  }
  activate(pose, pos, yaw, velocity, force) {
    this.active = true;
    this.age = 0;
    this.yaw = yaw;
    this.body = this.world.createRigidBody(RAPIER.RigidBodyDesc.dynamic()
      .setTranslation(pos.x,pos.y+this.radius,pos.z).setLinvel(velocity.x,velocity.y,velocity.z)
      .lockRotations().setLinearDamping(this.tuning.linearDamping).setCcdEnabled(true));
    const groups = interactionGroups(COLLISION_GROUPS.RAGDOLL,COLLISION_GROUPS.WORLD);
    this.world.createCollider(RAPIER.ColliderDesc.ball(this.radius).setMass(70)
      .setFriction(this.tuning.friction).setRestitution(this.tuning.restitution)
      .setCollisionGroups(groups).setSolverGroups(groups), this.body);
    this.applyImpact(force);
  }
  applyImpact({x=0,y=0,z=0,stun}) {
    this.stunDuration = stun ?? this.tuning.stunDuration;
    this.body.applyImpulse({x:x*1.75, y:y*1.7, z:z*1.75},true);
  }
  beginRecovery() {
    this.recovering = true;
    this.recoveryAge = 0;
  }
  step(dt) {
    this.age += dt;
    if (!this.recovering && this.age >= this.stunDuration) this.beginRecovery();
    if (this.recovering) this.recoveryAge += dt;
    return this.recoveryProgress>=1;
  }
  deactivate() {
    if (this.body) this.world.removeRigidBody(this.body);
    this.body = null;
    this.active = this.recovering = false;
    this.recoveryAge = 0;
  }
}
