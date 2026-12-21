import RAPIER from '@dimforge/rapier3d-compat';
import {
  COLLISION_GROUPS,
  STAGE_DEPTH,
  STAGE_RIGHT,
  interactionGroups,
} from './profile.js';
import { strikePoint, CharacterAnimator, RagdollSimulation, rigCounts } from '#motion';

const CONTROLLER_GROUPS = interactionGroups(COLLISION_GROUPS.CONTROLLER, COLLISION_GROUPS.WORLD);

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

// Encapsulates 3D capsule locomotion, 360-degree turning, combat, and 3D ragdoll state.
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
      carrying: false,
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
      strikeContact: null,
      recharge: 0,
      landing: 0,
      hint: '',
      hintTime: 0,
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

  inform(text) {
    this.hint = text;
    this.hintTime = 2;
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
      ...rigCounts,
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
      this.ragdollSim.setMotorTone?.('limp');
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
      this.skeleton = this.ragdollSim.readSkeletonPose?.(currentPose) ?? currentPose;
    }

    this.mode = 'ragdoll';
    this.t = 0;
    this.animator.triggerGlassesJolt?.(1.2);
    this.effect('hit', { power: 1.25, dir: -this.dir, name: 'impact' });
  }

  finishRagdoll() {
    const d = this.profile.dimensions;
    const dest = this.arena.constrain(this.ragdollSim.worldPosition || this.pos);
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
    if (!Object.hasOwn(this.profile.moves, name)) return;
    if (this.ragdollSim.active) {
      if (this.ragdollSim.age >= 0.45 && !this.ragdollSim.recovering) {
        this.ragdollSim.beginRecovery();
      }
      return;
    }

    const mv = this.profile.movement;
    if (this.move) {
      const combo = this.move.followUp && this.move.name === name && !this.move.clip;
      // A move picked from the list should still play if the list was
      // opened early in a windup. Keep a single buffered follow-up.
      if (combo || this.profile.moves[name]?.group || this.t > mv.queueWindow) this.queued = name;
      return;
    }
    if (!this.grounded) return;
    const def = { name, ...this.profile.moves[name], ...variant };
    if (def.ultimate && this.recharge > 0) return;

    this.hintTime = 0;
    if (def.low) this.setLow(true);
    if (def.ultimate) this.recharge = mv.cooldown;

    let brace = def.brace ?? null;
    if (def.power && this.pos.y < 0.2) {
      const reach = def.strikeHand || def.strikeFoot
        ? strikePoint(def, this.animator.evaluateNominal({ action: def.clip || name, t: def.contact }))
        : null;
      const result = this.arena.findBraceSpot(this.pos, name, reach);
      if (result) {
        this.targetYaw = result.yaw;
        this.heading = { x: Math.sin(result.yaw), z: Math.cos(result.yaw) };
        brace = result.brace;
      }
    }

    this.move = { ...def, brace, age: 0, trail: [] };
    this.t = 0;
    this.mode = name;
    this.effect(name);
  }

  strike() {
    const { name, power } = this.move;
    this.effect('swing', { power });
    const point = strikePoint(this.move, this.skeleton);
    const hit = this.arena.checkStrike(this.pos, name, this.yaw, point, !!this.move.flight);
    if (!hit) {
      if(this.arena.competitive) {
        if(this.character.clips[name+'Miss'])this.move.clip=name+'Miss';
      } else this.inform('Move closer and line up the strike');
      return;
    }
    this.strikeContact = point ? { origin: this.pos, yaw: this.yaw, point } : null;
    this.impactDir = this.dir;
    this.impactMove = name;
    this.hits++;
    this.hit = 1;
    this.power = power;
    this.freeze = this.move.stop ?? (name === 'special' ? 0.105 : 0.06);
    if (name === 'special') {
      this.animator.triggerGlassesJolt?.(0.95);
    }
    this.effect('hit', { power, dir: this.dir, name });
  }

  step(dt, gravity) {
    if (this.freeze > 0) {
      this.freeze = this.freeze <= dt + 1e-8 ? 0 : this.freeze - dt;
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
      const ragdollPose = this.ragdollSim.readSkeletonPose?.(this.skeleton);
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

    let contact = false;
    if (m) {
      m.age += dt;
      this.t = Math.min(m.age / m.duration, 1);
      if (m.eventAt && !m.fired && this.t >= m.eventAt) this.t = m.eventAt;
      if (m.contact && !m.struck && this.t >= m.contact) {
        m.struck = true;
        // Sample the authored contact exactly even between fixed ticks.
        this.t = m.contact;
        contact = true;
      }
      if (m.flight && !m.launched && this.t >= m.flight[0]) {
        // Semi-implicit integration removes one tick of gravity before
        // moving. Account for it so the landing meets the authored catch.
        const airTime = (m.flight[1] - m.flight[0]) * m.duration;
        this.vy = gravity * (airTime + dt) * .5;
        m.launched = true;
        this.effect('takeoff');
      }
    }

    if (m?.flight && (m.launched || m.name === 'slip') && this.t < m.flight[1]) {
      // Carry a fixed takeoff velocity through the arc. A targeted kick
      // arrives at the bag on the contact tick, then brakes on impact.
      if (!m.flightVelocity) {
        if (m.brace) {
          const seconds = Math.max(dt, m.contact * m.duration - m.age + dt);
          m.flightVelocity = { x: (m.brace.x - this.pos.x) / seconds, z: (m.brace.z - this.pos.z) / seconds };
        } else {
          m.flightVelocity = { x: this.heading.x * 2.2, z: this.heading.z * 2.2 };
        }
      }
      const carry = m.brace && m.struck && !contact ? 0 : 1;
      ux = this.vx = m.flightVelocity.x * carry;
      uz = this.vz = m.flightVelocity.z * carry;
    } else if (m?.brace && !m.flight && !m.struck && !m.fired) {
      // Finish the approach before the worker pivots on the support leg.
      const plant = m.plant ?? m.contact;
      const remaining = Math.max(dt, plant * m.duration - m.age);
      ux = (m.brace.x - this.pos.x) / remaining;
      uz = (m.brace.z - this.pos.z) / remaining;
      this.vx = ux;
      this.vz = uz;
    } else if (!m) {
      const hasInput = dx || dy;
      if (hasInput) {
        const wx = dx * STAGE_RIGHT.x + dy * STAGE_DEPTH.x;
        const wz = dx * STAGE_RIGHT.z + dy * STAGE_DEPTH.z;
        const len = Math.hypot(wx, wz) || 1;
        this.heading = { x: wx / len, z: wz / len };
        this.targetYaw = Math.atan2(this.heading.x, this.heading.z);
      }
      // Work in the same units as the foot path. Matching projected speed
      // keeps depth and diagonal steps at the same cadence as side views.
      const pace = (running ? mv.runSpeed : mv.walkSpeed / this.arena.strideDistance(this.heading)) * (this.speedFactor ?? 1);
      const tx = hasInput ? this.heading.x * pace : 0;
      const tz = hasInput ? this.heading.z * pace : 0;
      if (this.grounded && !running && this.mode !== 'run') {
        const change = this.arena.strideDistance({ x: tx - this.vx, z: tz - this.vz });
        const ramp = hasInput ? mv.walkAccel : mv.walkDecel;
        const blend = change > 0 ? Math.min(1, ramp * dt / change) : 1;
        this.vx += (tx - this.vx) * blend;
        this.vz += (tz - this.vz) * blend;
      } else {
        const rate = this.grounded ? (hasInput ? mv.groundAccel : mv.groundDecel)
          : (hasInput ? mv.airAccel : mv.airDecel);
        this.vx = approach(this.vx, tx, rate * dt);
        this.vz = approach(this.vz, tz, rate * dt);
      }
      ux = this.vx;
      uz = this.vz;
    } else {
      this.vx = approach(this.vx, 0, mv.groundDecel * dt);
      this.vz = approach(this.vz, 0, mv.groundDecel * dt);
    }

    // Smooth 360-degree turning toward targetYaw and banking lean during quick turns.
    const yawDiff = wrapAngle(this.targetYaw - this.yaw);
    // A buffered reversal has to finish by the supporting foot's plant.
    const timeToPlant = m?.power ? (m.plant ?? m.contact) * m.duration - m.age + dt : Infinity;
    const maxStep = Math.max(mv.turnSpeed, Math.abs(yawDiff) / Math.max(dt, timeToPlant)) * dt;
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
    this.body.setNextKinematicTranslation(this.arena.constrain({ x: p.x + delta.x, y: p.y + delta.y, z: p.z + delta.z }));
    this.world.step();

    const next = this.body.translation();
    this.pos = { x: next.x, y: Math.max(0, next.y - d.capsuleHeight - 0.012), z: next.z };

    const landed = this.controller.computedGrounded() && this.vy <= 0;
    if (landed && !this.grounded && this.vy < -3) {
      this.landing = 1;
      this.animator.triggerLandingSquash?.(this.vy);
      this.effect('land');
    }
    this.grounded = landed;
    if (landed) this.vy = 0;

    const travel = this.arena.strideDistance({ x: next.x - p.x, z: next.z - p.z });
    const walkSpeed = travel / dt;

    if (m && this.t >= 1) {
      if (m.low) this.setLow(false);
      this.move = null;
      if (this.queued) {
        const name = this.queued;
        this.queued = null;
        const followUp = name === m.name && !m.clip ? m.followUp : null;
        this.trigger(name, followUp);
      }
    }

    if (!this.move) {
      const wasIdle = this.mode === 'idle';
      this.mode = !landed
        ? 'airborne'
        : travel > .001
          ? (running || walkSpeed > mv.walkSpeed * 1.15 ? 'run' : 'walk')
          : 'idle';
      if (this.mode === 'walk' || this.mode === 'run') {
        // From a settled guard the left foot is already out in front.
        if (wasIdle && this.mode === 'walk' && !this.animator.fromPose) this.stride = 0;
        const cadence = this.mode === 'run' ? mv.runStrideScale : mv.walkStrideScale;
        const step = Math.floor(this.stride / Math.PI);
        this.stride += travel * cadence;
        if (this.mode === 'walk' && Math.floor(this.stride / Math.PI) !== step) {
          this.effect('step', { power: Math.min(1, walkSpeed / mv.walkSpeed) });
        }
      }
      this.t = landed ? 0 : 0.52;
    }

    this.skeleton = this.animator.update(dt, {
      action: this.move?.clip || this.mode,
      t: this.t,
      time: this.time,
      stride: this.stride,
      airborne: !this.grounded,
      vy: this.vy,
      speed: this.mode === 'walk' ? walkSpeed : Math.hypot(delta.x, delta.z) / dt,
      carrying: this.carrying,
      slump: this.slump,
      accelForward,
      accelLateral,
      turnBank: this.turnBank,
    });

    // Collect the strike path at the physics rate. A slow render or a hit
    // pause must not change the length or direction of the brush stroke.
    if (m?.strikeHand || m?.strikeFoot) {
      const age = (this.t - m.contact) * m.duration;
      if (age >= -0.105 && age <= 0.045) {
        m.trail.push({ origin: this.pos, yaw: this.yaw, point: strikePoint(m, this.skeleton) });
      }
    }
    if (contact) this.strike();
  }
}
