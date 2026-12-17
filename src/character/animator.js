import {
  blendSkeletonPoses3D,
  pose3DToSkeleton,
} from './rig.js';

const bell = t => Math.sin(Math.PI * t);
const pulse = (t, a, b) => (t > a && t < b ? bell((t - a) / (b - a)) : 0);

function evalClip3D(clip, t, profile, extras) {
  const i = clip.findIndex(key => t <= key[0]);
  if (i < 0) return pose3DToSkeleton(clip[clip.length - 1][1], profile, extras);
  if (i === 0) return pose3DToSkeleton(clip[0][1], profile, extras);
  const [start, a] = clip[i - 1];
  const [end, b] = clip[i];
  const span = Math.max(1e-5, end - start);
  const x = Math.max(0, Math.min(1, (t - start) / span));
  const u = x * x * (3 - 2 * x);
  const skelA = pose3DToSkeleton(a, profile, extras);
  const skelB = pose3DToSkeleton(b, profile, extras);
  const blended = blendSkeletonPoses3D(skelA, skelB, u);
  blended.leftHandOpen = u < 0.5 ? !!a.leftHandOpen : !!b.leftHandOpen;
  blended.rightHandOpen = u < 0.5 ? !!a.rightHandOpen : !!b.rightHandOpen;
  return blended;
}

// Evaluates 3D character keyframes, 3D locomotion with IK + torso twist + turn banking,
// spherical quaternion cross-fades, and 3D secondary spring physics.
export class CharacterAnimator {
  constructor(profile, clips) {
    this.profile = profile;
    this.clips = clips;
    this.reset();
  }

  reset() {
    this.lastAction = 'idle';
    this.fromPose = null;
    this.blendElapsed = 1;
    this.blendDuration = 0.08;
    this.tiePitch = 4;
    this.tiePitchVel = 0;
    this.tieRoll = 0;
    this.tieRollVel = 0;
    this.glassesSpring = 0;
    this.glassesVel = 0;
    this.squashSpring = 0;
    this.squashVel = 0;
    this.currentPose = this.evaluateNominal({ action: 'idle', time: 0 });
  }

  startTransition(fromPose, duration = 0.12) {
    if (!fromPose) return;
    this.fromPose = fromPose;
    this.blendElapsed = 0;
    this.blendDuration = Math.max(0.02, duration);
  }

  triggerLandingSquash(impactSpeed) {
    const strength = Math.min(1, Math.max(0.25, Math.abs(impactSpeed) / 14));
    this.squashVel -= strength * 3.8;
    if (impactSpeed < -9.5) {
      this.glassesVel += strength * 4.5;
    }
  }

  triggerGlassesJolt(strength = 1) {
    this.glassesVel += strength * 6.5;
  }

  stepSprings(dt, state) {
    const {
      action,
      speed = 0,
      accelForward = 0,
      accelLateral = 0,
      vy = 0,
      t = 0,
      ragdoll = false,
    } = state;

    // 1. 3D Crimson Tie pendulum (pitch trails backward during sprint/acceleration, roll banks on turns).
    const targetPitch = action === 'run'
      ? 36 + Math.min(26, speed * 4)
      : action === 'walk'
        ? 12 + speed * 2
        : 4;
    const drivePitch = accelForward * 3.5 + Math.max(-35, Math.min(35, -vy * 2.5));
    const stiff = ragdoll ? 40 : 75;
    const damp = ragdoll ? 5.5 : 8.5;
    this.tiePitchVel += ((targetPitch - this.tiePitch) * stiff + drivePitch - this.tiePitchVel * damp) * dt;
    this.tiePitch = Math.max(-85, Math.min(95, this.tiePitch + this.tiePitchVel * dt));

    const driveRoll = -accelLateral * 3.8;
    this.tieRollVel += ((-this.tieRoll) * stiff + driveRoll - this.tieRollVel * damp) * dt;
    this.tieRoll = Math.max(-65, Math.min(65, this.tieRoll + this.tieRollVel * dt));

    // 2. Glasses slip/pop spring.
    const clipPop = action === 'special' ? pulse(t, 0.72, 0.94) : 0;
    this.glassesVel += (-this.glassesSpring * 140 - this.glassesVel * 12) * dt;
    this.glassesSpring = Math.max(0, Math.min(1, this.glassesSpring + this.glassesVel * dt));
    this.effectiveGlassesPop = Math.max(clipPop, this.glassesSpring);

    // 3. Landing squash spring.
    this.squashVel += (-this.squashSpring * 180 - this.squashVel * 16) * dt;
    this.squashSpring = Math.max(-0.18, Math.min(0.12, this.squashSpring + this.squashVel * dt));
  }

  evaluateNominal(state) {
    const {
      action = 'idle',
      t = 0,
      time = 0,
      stride = 0,
      airborne = false,
      vy = 0,
      speed = 0,
      turnBank = 0,
    } = state;

    const guard = this.clips.guard;
    const clip = this.clips[action];

    const punchPulse = action === 'punch' ? pulse(t, 0.22, 0.48) : 0;
    const blastPulse = action === 'special' ? pulse(t, 0.44, 0.72) : 0;
    const kickPulse = action === 'kick' ? pulse(t, 0.26, 0.50) : 0;
    const shout = kickPulse || blastPulse || (action === 'stamp' && t > 0.44 && t < 0.66);
    const blink = (time % 4.7) > 4.58;
    const expression = shout ? 'yell' : (punchPulse || action === 'run') ? 'grit' : 'guard';

    const extras = {
      action,
      t,
      expression,
      blink,
      glassesPop: this.effectiveGlassesPop || 0,
      leftHandScale: 1 + punchPulse * 0.14 + blastPulse * 0.18,
      rightHandScale: 1 + punchPulse * 0.14 + blastPulse * 0.18,
    };

    if (clip) {
      const skel = evalClip3D(clip, t, this.profile, extras);
      if (action === 'special' || action === 'slide') {
        skel.tiePitch = skel.tiePitch * 0.5 + this.tiePitch * 0.5;
        skel.tieRoll = skel.tieRoll * 0.5 + this.tieRoll * 0.5;
      }
      return skel;
    }

    if (airborne) {
      const leap = this.clips.leap || guard;
      const tuck = this.clips.tuck || guard;
      const falling = this.clips.falling || guard;
      if (vy > 1.5) {
        const u = Math.min(1, (vy - 1.5) / 6.5);
        return blendSkeletonPoses3D(
          pose3DToSkeleton(tuck, this.profile, extras),
          pose3DToSkeleton(leap, this.profile, extras),
          u,
        );
      }
      if (vy > -2.5) {
        const u = Math.max(0, Math.min(1, (1.5 - vy) / 4));
        return blendSkeletonPoses3D(
          pose3DToSkeleton(tuck, this.profile, extras),
          pose3DToSkeleton(falling, this.profile, extras),
          u,
        );
      }
      return pose3DToSkeleton(falling, this.profile, { ...extras, tiePitch: this.tiePitch });
    }

    if (action === 'run' || action === 'walk') {
      const run = action === 'run';
      const mv = this.profile.movement;
      const runFactor = run
        ? Math.max(0.45, Math.min(1.08, speed / mv.runSpeed))
        : Math.max(0.3, Math.min(0.65, (speed / mv.walkSpeed) * 0.55));

      const strideZ = 0.28 + 0.24 * runFactor;
      const liftY = 0.14 + 0.24 * runFactor;
      const bob = Math.cos(2 * stride);
      const pelvisY = (0.91 - 0.06 * runFactor) - (0.02 + 0.025 * runFactor) * bob + this.squashSpring * 0.5;

      const footCycle = (phase, sideSign) => {
        const s = Math.sin(stride + phase);
        const c = Math.cos(stride + phase);
        const lift = Math.max(0, c);
        const z = strideZ * s - (0.06 + 0.10 * runFactor) * lift;
        const y = 0.085 + liftY * lift;
        return {
          target: [sideSign * 0.105, y, z],
          footRot: [lift * (38 + 24 * runFactor) - Math.max(0, s) * 16, 0, 0],
        };
      };

      const leftFoot = footCycle(0, 1);
      const rightFoot = footCycle(Math.PI, -1);
      const swing = Math.sin(stride);

      const spineTwist = swing * (run ? 16 : 8);
      const pelvisTwist = -swing * (run ? 10 : 5);
      const bankDeg = Math.max(-18, Math.min(18, turnBank * 18));

      const pose = {
        pelvisPos: [0, pelvisY, 0],
        pelvisRot: [run ? 6 + 6 * runFactor : 3, pelvisTwist, bankDeg],
        spineRot: [run ? 10 + 14 * runFactor : 6, spineTwist, bankDeg * 0.5],
        headRot: [run ? -8 - 6 * runFactor : -4, -spineTwist * 0.7, -bankDeg * 0.6],
        leftFootTarget: leftFoot.target,
        leftFootRot: leftFoot.footRot,
        rightFootTarget: rightFoot.target,
        rightFootRot: rightFoot.footRot,
        leftUpperArmRot: run
          ? [-24 - 46 * swing, -8, 12]
          : [-36 - 10 * swing, -14, 10],
        leftElbowBend: run ? 95 + 16 * swing : 82,
        rightUpperArmRot: run
          ? [-24 + 46 * swing, 8, -12]
          : [-32 + 12 * swing, 16, -10],
        rightElbowBend: run ? 95 - 16 * swing : 88,
        leftHandOpen: !run,
        rightHandOpen: false,
      };

      return pose3DToSkeleton(pose, this.profile, {
        ...extras,
        tiePitch: this.tiePitch,
        tieRoll: this.tieRoll,
      });
    }

    // Idle Pak Mei coiled breathing stance.
    const sway = Math.sin(time * 3.1);
    const breath = Math.sin(time * 4.2);
    const sq = this.squashSpring;
    const idlePose = {
      ...guard,
      pelvisPos: [
        guard.pelvisPos[0] + 0.015 * sway,
        Math.max(0.55, guard.pelvisPos[1] + 0.014 * breath + sq * 0.6),
        guard.pelvisPos[2],
      ],
      spineRot: [
        guard.spineRot[0] + 1.5 * breath - sq * 35,
        guard.spineRot[1] + 2.2 * sway,
        guard.spineRot[2],
      ],
      headRot: [
        guard.headRot[0] - 1.2 * breath + sq * 20,
        guard.headRot[1] - 2 * sway,
        guard.headRot[2],
      ],
      leftUpperArmRot: [
        guard.leftUpperArmRot[0] + 2 * breath,
        guard.leftUpperArmRot[1],
        guard.leftUpperArmRot[2],
      ],
      rightUpperArmRot: [
        guard.rightUpperArmRot[0] - 2 * breath,
        guard.rightUpperArmRot[1],
        guard.rightUpperArmRot[2],
      ],
    };

    return pose3DToSkeleton(idlePose, this.profile, {
      ...extras,
      tiePitch: this.tiePitch,
      tieRoll: this.tieRoll,
    });
  }

  update(dt, state) {
    const { action = 'idle', ragdollPose = null } = state;

    if (ragdollPose) {
      this.stepSprings(dt, { ...state, ragdoll: true });
      this.currentPose = {
        ...ragdollPose,
        tiePitch: ragdollPose.tiePitch * 0.5 + this.tiePitch * 0.5,
        tieRoll: ragdollPose.tieRoll * 0.5 + this.tieRoll * 0.5,
        glassesPop: Math.max(ragdollPose.glassesPop || 0, this.effectiveGlassesPop || 0),
      };
      this.lastAction = action;
      return this.currentPose;
    }

    if (action !== this.lastAction) {
      const wasClip = !!this.clips[this.lastAction];
      const isClip = !!this.clips[action];
      if (!isClip && !wasClip) {
        this.startTransition(this.currentPose, 0.11);
      } else if (wasClip && !isClip) {
        this.startTransition(this.currentPose, 0.08);
      }
      this.lastAction = action;
    }

    this.stepSprings(dt, state);
    const targetPose = this.evaluateNominal(state);

    if (this.blendElapsed < this.blendDuration && this.fromPose) {
      this.blendElapsed = Math.min(this.blendDuration, this.blendElapsed + dt);
      const u = this.blendElapsed / this.blendDuration;
      const smooth = u * u * (3 - 2 * u);
      this.currentPose = blendSkeletonPoses3D(this.fromPose, targetPose, smooth);
      if (this.blendElapsed >= this.blendDuration) {
        this.fromPose = null;
      }
    } else {
      this.currentPose = targetPose;
    }

    return this.currentPose;
  }
}
