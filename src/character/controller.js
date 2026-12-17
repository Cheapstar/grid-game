import RAPIER from '@dimforge/rapier3d-compat';
import {
  COLLISION_GROUPS,
  RIG_BONES,
  RIG_JOINTS,
  STAGE_DEPTH,
  STAGE_RIGHT,
  interactionGroups,
} from './rig.js';
import { CharacterAnimator } from './animator.js';
import { RagdollSimulation } from './ragdoll.js';

const CONTROLLER_GROUPS = interactionGroups(COLLISION_GROUPS.CONTROLLER, COLLISION_GROUPS.WORLD);
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

function approach(current, target, maxDelta) {
  const diff = target - current;
  if (Math.abs(diff) <= maxDelta) return target;
  return current + Math.sign(diff) * maxDelta;
}

function wrapAngle(rad) {
  let a = rad;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

// Encapsulates 3D capsule locomotion, 360-degree turning, parkour, combat, and 3D ragdoll state.
export class CharacterController {
  constructor(world, character, arena, effect = () => {}) {
    this.world = world;
    this.character = character;
    this.profile = character.profile;
    this.arena = arena;
    this.effect = effect;

    const d = this.profile.dimensions;
    this.body = world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased());
    this.collider = world.createCollider(
      RAPIER.ColliderDesc.capsule(d.capsuleHeight - d.capsuleRadius, d.capsuleRadius)
        .setCollisionGroups(CONTROLLER_GROUPS)
        .setSolverGroups(CONTROLLER_GROUPS),
      this.body,
    );
    this.controller = world.createCharacterController(0.012);
    this.controller.enableSnapToGround(0.09);

    this.animator = new CharacterAnimator(this.profile, character.clips);
    this.ragdollSim = new RagdollSimulation(world, this.profile);
    this.keys = new Set();
    this.reset();
  }

  reset(spawn = { x: 0, y: 0, z: 0 }) {
    const d = this.profile.dimensions;
    this.keys.clear();
    this.ragdollSim.deactivate();
    this.collider.setEnabled(true);
    this.body.setTranslation({ x: spawn.x, y: spawn.y + d.capsuleHeight + 0.012, z: spawn.z }, true);
    this.setLow(false);
    this.world.step();

    // Default facing right (+STAGE_RIGHT -> yaw = 3*pi/4).
    const startYaw = Math.atan2(STAGE_RIGHT.x, STAGE_RIGHT.z);

    Object.assign(this, {
      pos: { ...spawn },
      grounded: true,
      vx: 0,
      vy: 0,
      vz: 0,
      yaw: startYaw,
      targetYaw: startYaw,
      turnBank: 0,
      stride: 0,
      heading: { x: STAGE_RIGHT.x, z: STAGE_RIGHT.z },
      time: 0,
      mode: 'idle',
      move: null,
      t: 0,
      queued: null,
      hit: 0,
      hits: 0,
      freeze: 0,
      power: 1,
      impactDir: 1,
      impactMove: '',
      kickContact: null,
      recharge: 0,
      landing: 0,
      hint: '',
      hintTime: 0,
      highlighter: null,
    });

    this.animator.reset();
    this.skeleton = this.animator.currentPose;
    this.effect('reset');
  }

  // Screen-horizontal direction sign (+1 right, -1 left) derived from 3D yaw.
  get dir() {
    const fx = Math.sin(this.yaw);
    const fz = Math.cos(this.yaw);
    const dotR = fx * STAGE_RIGHT.x + fz * STAGE_RIGHT.z;
    return dotR >= -0.05 ? 1 : -1;
  }

  get back() {
    const fx = Math.sin(this.yaw);
    const fz = Math.cos(this.yaw);
    return (fx * STAGE_DEPTH.x + fz * STAGE_DEPTH.z) < -0.25;
  }

  get displayYaw() {
    return this.ragdollSim.active ? this.ragdollSim.yaw : this.yaw;
  }

  setLow(low) {
    const d = this.profile.dimensions;
    const h = low ? d.capsuleLowHeight : d.capsuleHeight;
    this.collider.setHalfHeight(h - d.capsuleRadius);
    this.collider.setTranslationWrtParent({ x: 0, y: low ? d.capsuleLowHeight - d.capsuleHeight : 0, z: 0 });
  }

  inform(text, ledge = null) {
    this.hint = text;
    this.hintTime = 2;
    this.highlighter = ledge;
  }

  get platform() {
    return this.arena.findPlatform(this.pos);
  }

  get nextLedge() {
    return this.arena.findNextLedge(this.pos, this.platform, this.profile.movement.maxVaultReach);
  }

  get ragdoll() {
    return this.ragdollSim.active;
  }

  get recovering() {
    return this.ragdollSim.recovering;
  }

  get rigStats() {
    return {
      mode: this.mode,
      jointCount: RIG_JOINTS.length,
      boneCount: RIG_BONES.length,
      physicsBodies: this.ragdollSim.active ? this.ragdollSim.bodyCount : 1,
      physicsJoints: this.ragdollSim.active ? this.ragdollSim.jointCount : 0,
      recovering: this.recovering,
      ragdoll: this.ragdoll,
    };
  }

  triggerImpact(impulse = null) {
    const currentPose = this.skeleton || this.animator.currentPose;
    const fwdX = Math.sin(this.yaw);
    const fwdZ = Math.cos(this.yaw);
    const force = impulse || {
      x: -fwdX * 230,
      y: 170,
      z: -fwdZ * 230,
      target: 'chest',
      stun: this.profile.ragdoll.stunDuration,
    };

    if (this.ragdollSim.active) {
      this.ragdollSim.recovering = false;
      this.ragdollSim.age = 0;
      this.ragdollSim.setMotorTone('limp');
      this.ragdollSim.applyImpact(force);
    } else {
      this.move = null;
      this.queued = null;
      this.setLow(false);
      this.collider.setEnabled(false);
      this.ragdollSim.activate(
        currentPose,
        this.pos,
        this.yaw,
        { x: this.vx, y: this.vy, z: this.vz },
        force,
      );
      this.skeleton = this.ragdollSim.readSkeletonPose(currentPose);
    }

    this.mode = 'ragdoll';
    this.t = 0;
    this.animator.triggerGlassesJolt(1.2);
    this.effect('hit', { power: 1.25, dir: -this.dir, name: 'impact' });
  }

  finishRagdoll() {
    const d = this.profile.dimensions;
    const finalPose = this.ragdollSim.readSkeletonPose(this.skeleton);
    const dest = this.ragdollSim.worldPosition || this.pos;
    this.yaw = this.ragdollSim.yaw;
    this.targetYaw = this.yaw;
    this.heading = { x: Math.sin(this.yaw), z: Math.cos(this.yaw) };

    this.ragdollSim.deactivate();
    this.collider.setEnabled(true);
    this.setLow(false);
    this.body.setTranslation({ x: dest.x, y: dest.y + d.capsuleHeight + 0.012, z: dest.z }, true);
    this.world.step();

    const p = this.body.translation();
    this.pos = { x: p.x, y: Math.max(0, p.y - d.capsuleHeight - 0.012), z: p.z };
    this.vx = 0;
    this.vy = 0;
    this.vz = 0;
    this.grounded = true;
    this.mode = 'idle';
    this.t = 0;
    this.animator.startTransition(finalPose, 0.28);
    this.skeleton = this.animator.update(0, {
      action: 'idle',
      time: this.time,
      stride: this.stride,
      airborne: false,
      vy: 0,
      speed: 0,
    });
  }

  trigger(name, variant = null) {
    if (this.ragdollSim.active) {
      if (this.ragdollSim.age >= 0.45 && !this.ragdollSim.recovering) {
        this.ragdollSim.beginRecovery();
      }
      return;
    }

    const mv = this.profile.movement;
    if (this.move) {
      const combo = this.move.followUp && this.move.name === name && this.move.struck;
      if (combo || this.t > mv.queueWindow) this.queued = name;
      return;
    }
    if (!this.grounded) return;
    const def = this.profile.moves[name];
    if (!def) return;
    if (def.ultimate && this.recharge > 0) return;

    let target;
    if (name === 'vault') {
      target = this.nextLedge;
      if (!target) return this.inform('At the top  ·  Q to drop down');
      if (distance(this.pos, target) > mv.maxVaultReach) {
        return this.inform('Move closer to the marked crate', target);
      }
    }
    if (name === 'drop') {
      target = this.arena.findDescent(this.platform);
      if (!target) return this.inform('Climb a crate with E first', this.nextLedge);
    }

    this.hintTime = 0;
    this.highlighter = null;
    if (target) {
      const tx = target.x - this.pos.x;
      const tz = target.z - this.pos.z;
      if (Math.hypot(tx, tz) > 0.05) {
        this.yaw = Math.atan2(tx, tz);
        this.targetYaw = this.yaw;
        this.heading = { x: Math.sin(this.yaw), z: Math.cos(this.yaw) };
      }
    }
    if (name === 'slide') this.setLow(true);
    if (def.ultimate) this.recharge = mv.cooldown;

    let brace = null;
    if (def.power && this.pos.y < 0.2) {
      const result = this.arena.findBraceSpot(this.pos, this.dir, name);
      if (result) {
        if (result.yaw !== undefined) {
          this.yaw = result.yaw;
          this.targetYaw = result.yaw;
          this.heading = { x: Math.sin(this.yaw), z: Math.cos(this.yaw) };
        }
        brace = result.brace;
      }
    }

    this.move = { name, ...def, ...variant, target, brace, age: 0 };
    this.t = 0;
    this.mode = name;
    this.effect(name);
  }

  strike() {
    const { name, power } = this.move;
    this.effect('swing', { power });
    const hit = this.arena.checkStrike(this.pos, this.dir, name, this.yaw);
    if (!hit) {
      this.inform('Line up beside the red bag to hit it');
      return;
    }
    this.impactDir = this.dir;
    this.impactMove = name;
    this.hits++;
    this.hit = 1;
    this.power = power;
    this.freeze = name === 'special' ? 0.105 : 0.06;
    if (name === 'special') {
      this.animator.triggerGlassesJolt(0.95);
    }
    this.effect('hit', { power, dir: this.dir, name });
  }

  step(dt, gravity) {
    if (this.freeze > 0) {
      this.freeze = Math.max(0, this.freeze - dt);
      return;
    }

    this.time += dt;
    this.recharge = Math.max(0, this.recharge - dt);
    this.hit = Math.max(0, this.hit - dt / 0.85);
    this.hintTime = Math.max(0, this.hintTime - dt);
    this.landing = Math.max(0, this.landing - dt / 0.16);

    const held = (...codes) => codes.some(k => this.keys.has(k));
    const dx = held('ArrowRight', 'KeyD') - held('ArrowLeft', 'KeyA');
    const dy = held('ArrowDown', 'KeyS') - held('ArrowUp', 'KeyW');
    const running = held('ShiftLeft', 'ShiftRight');

    if (this.ragdollSim.active) {
      this.world.step();
      const finished = this.ragdollSim.step(dt);
      const wp = this.ragdollSim.worldPosition;
      if (wp) this.pos = wp;
      this.mode = this.ragdollSim.recovering ? 'recovering' : 'ragdoll';
      this.t = this.ragdollSim.recovering
        ? this.ragdollSim.recoveryProgress
        : Math.min(1, this.ragdollSim.age / Math.max(0.1, this.ragdollSim.stunDuration));
      const ragdollPose = this.ragdollSim.readSkeletonPose(this.skeleton);
      this.skeleton = this.animator.update(dt, {
        action: this.mode,
        time: this.time,
        t: this.t,
        ragdollPose,
      });

      if (finished) {
        this.finishRagdoll();
      }
      return;
    }

    const d = this.profile.dimensions;
    const mv = this.profile.movement;
    const m = this.move;
    const prevVx = this.vx;
    const prevVz = this.vz;
    let ux = 0;
    let uz = 0;

    if (m) {
      m.age += dt;
      this.t = Math.min(m.age / m.duration, 1);
      if (m.contact && !m.struck && this.t >= m.contact) {
        m.struck = true;
        this.strike();
      }
      if (!m.launched && m.age >= mv.launchDelay && (m.target || m.name === 'jump')) {
        if (m.name === 'vault' && m.target) {
          const deltaH = m.target.h - this.pos.y;
          const ballistic = (deltaH + 0.5 * gravity * mv.vaultTravel * mv.vaultTravel) / mv.vaultTravel;
          this.vy = Math.max(mv.vaultMinVelocity, ballistic + mv.vaultClearance);
        } else if (m.name === 'drop') {
          this.vy = mv.dropLaunchVelocity;
        } else {
          this.vy = mv.jumpVelocity;
        }
        m.launched = true;
        this.effect('takeoff');
      }
    }

    if (m?.target && m.launched) {
      const travel = m.name === 'drop' ? mv.dropTravel : mv.vaultTravel;
      const remaining = Math.max(dt, travel - (m.age - mv.launchDelay));
      ux = (m.target.x - this.pos.x) / remaining;
      uz = (m.target.z - this.pos.z) / remaining;
      const limit = Math.max(1, Math.hypot(ux, uz) / 6.8);
      ux /= limit;
      uz /= limit;
      this.vx = ux;
      this.vz = uz;
    } else if (m?.brace && !m.struck) {
      // Finish the approach before the worker pivots on the support leg.
      const plant = m.plant ?? m.contact;
      const remaining = Math.max(dt, plant * m.duration - m.age);
      ux = (m.brace.x - this.pos.x) / remaining;
      uz = (m.brace.z - this.pos.z) / remaining;
      this.vx = ux;
      this.vz = uz;
    } else if (m?.name === 'slide') {
      const speed = mv.slidePeakSpeed * Math.sin(Math.PI * Math.pow(this.t, 0.72));
      ux = this.heading.x * speed;
      uz = this.heading.z * speed;
      this.vx = ux;
      this.vz = uz;
      this.yaw = Math.atan2(this.heading.x, this.heading.z);
    } else if (!m || m.name === 'jump') {
      const hasInput = dx || dy;
      if (hasInput) {
        const wx = dx * STAGE_RIGHT.x + dy * STAGE_DEPTH.x;
        const wz = dx * STAGE_RIGHT.z + dy * STAGE_DEPTH.z;
        const len = Math.hypot(wx, wz) || 1;
        this.heading = { x: wx / len, z: wz / len };
        this.targetYaw = Math.atan2(this.heading.x, this.heading.z);

        const targetSpeed = running ? mv.runSpeed : mv.walkSpeed;
        const rate = this.grounded ? mv.groundAccel : mv.airAccel;
        this.vx = approach(this.vx, this.heading.x * targetSpeed, rate * dt);
        this.vz = approach(this.vz, this.heading.z * targetSpeed, rate * dt);
      } else {
        const rate = this.grounded ? mv.groundDecel : mv.airDecel;
        this.vx = approach(this.vx, 0, rate * dt);
        this.vz = approach(this.vz, 0, rate * dt);
      }
      ux = this.vx;
      uz = this.vz;
    } else {
      this.vx = approach(this.vx, 0, mv.groundDecel * dt);
      this.vz = approach(this.vz, 0, mv.groundDecel * dt);
    }

    // Smooth 360-degree turning toward targetYaw and banking lean during quick turns.
    const yawDiff = wrapAngle(this.targetYaw - this.yaw);
    const maxStep = mv.turnSpeed * dt;
    const yawStep = Math.abs(yawDiff) <= maxStep ? yawDiff : Math.sign(yawDiff) * maxStep;
    this.yaw = wrapAngle(this.yaw + yawStep);
    const targetBank = Math.max(-1, Math.min(1, yawDiff * 0.9));
    this.turnBank += (targetBank - this.turnBank) * Math.min(1, dt * 12);

    // Local forward & lateral acceleration for 3D tie dynamics.
    const ax = (ux - prevVx) / dt;
    const az = (uz - prevVz) / dt;
    const fwdX = Math.sin(this.yaw);
    const fwdZ = Math.cos(this.yaw);
    const leftX = Math.cos(this.yaw);
    const leftZ = -Math.sin(this.yaw);
    const accelForward = ax * fwdX + az * fwdZ;
    const accelLateral = ax * leftX + az * leftZ;

    const wasGrounded = this.grounded && this.vy <= 0 && !m?.launched;
    if (!wasGrounded) {
      this.vy -= gravity * dt;
    }
    this.controller.computeColliderMovement(this.collider, { x: ux * dt, y: this.vy * dt, z: uz * dt });
    const delta = this.controller.computedMovement();
    const p = this.body.translation();
    this.body.setNextKinematicTranslation({ x: p.x + delta.x, y: p.y + delta.y, z: p.z + delta.z });
    this.world.step();

    const next = this.body.translation();
    this.pos = { x: next.x, y: Math.max(0, next.y - d.capsuleHeight - 0.012), z: next.z };

    const landed = this.controller.computedGrounded() && this.vy <= 0;
    if (landed && !this.grounded && this.vy < -3) {
      this.landing = 1;
      this.animator.triggerLandingSquash(this.vy);
      this.effect('land');
    }
    this.grounded = landed;
    if (landed) this.vy = 0;

    const travel = Math.hypot(delta.x, delta.z);
    const speed = Math.hypot(this.vx, this.vz);
    this.stride += travel * (running ? mv.runStrideScale : mv.walkStrideScale);

    if (m && this.t >= 1) {
      if (m.name === 'slide') this.setLow(false);
      this.move = null;
      if (this.queued) {
        const name = this.queued;
        this.queued = null;
        const followUp = name === m.name && !m.clip ? m.followUp : null;
        this.trigger(name, followUp);
      }
    }

    if (!this.move) {
      this.mode = !landed
        ? 'airborne'
        : travel > 0.004
          ? (running || speed > mv.walkSpeed * 1.15 ? 'run' : 'walk')
          : 'idle';
      this.t = landed ? 0 : 0.52;
    }

    this.skeleton = this.animator.update(dt, {
      action: this.move?.clip || this.mode,
      t: this.t,
      time: this.time,
      stride: this.stride,
      airborne: !this.grounded,
      vy: this.vy,
      speed,
      accelForward,
      accelLateral,
      turnBank: this.turnBank,
    });

    // Store the exact contact frame even if a render skips across hit stop.
    if (m?.strikeFoot && m.struck && this.hit === 1) {
      const ankle = this.skeleton.joints[m.strikeFoot + 'Ankle'];
      const toe = this.skeleton.joints[m.strikeFoot + 'Toe'];
      const point = m.heelFirst ? ankle : {
        x: (ankle.x + toe.x) / 2,
        y: (ankle.y + toe.y) / 2,
        z: (ankle.z + toe.z) / 2,
      };
      this.kickContact = { origin: this.pos, yaw: this.yaw, point };
    }
  }
}
