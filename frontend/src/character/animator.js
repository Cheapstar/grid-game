import { run, walk } from './locomotion.js';
import {
  blendSkeletonPoses3D,
  pose3DToSkeleton,
} from './rig.js';

const bell = t => Math.sin(Math.PI * t);
const pulse = (t, a, b) => (t > a && t < b ? bell((t - a) / (b - a)) : 0);

const hasLegTargets = pose =>
  pose.leftFootTarget && pose.leftKneePole && pose.rightFootTarget && pose.rightKneePole;

// Preserve velocity through passing poses. At a reversal or a held key,
// flatten the tangent so a planted foot cannot creep past its target.
function channel(clip, i, key, axis, x) {
  const value = frame => {
    const v = clip[frame][1][key];
    return (axis == null ? v : v?.[axis]) ?? 0;
  };
  const slope = j => (value(j) - value(j - 1)) / (clip[j][0] - clip[j - 1][0]);
  const tangent = j => {
    if (!j || j === clip.length - 1) return 0;
    const a = slope(j), b = slope(j + 1);
    return a * b <= 0 ? 0 : 2 * a * b / (a + b);
  };
  const span = clip[i][0] - clip[i - 1][0];
  return value(i - 1) + (value(i) - value(i - 1)) * x * x * (3 - 2 * x)
    + span * x * (1 - x) * ((1 - x) * tangent(i - 1) - x * tangent(i));
}

function evalClip3D(clip, t, profile, extras) {
  const i = clip.findIndex(key => t <= key[0]);
  if (i < 0) return pose3DToSkeleton(clip[clip.length - 1][1], profile, extras);
  if (i === 0) return pose3DToSkeleton(clip[0][1], profile, extras);
  const [start, a] = clip[i - 1];
  const [end, b] = clip[i];
  const span = Math.max(1e-5, end - start);
  const x = Math.max(0, Math.min(1, (t - start) / span));
  const u = x * x * (3 - 2 * x);
  // Interpolate targets before solving planted limbs. Blending solved knees
  // and ankles independently shortens the leg during a fast kick.
  // With implicit knee poles or mixed IK/FK, keep the skeleton cross-fade.
  if (hasLegTargets(a) && hasLegTargets(b)) {
    const pose = {};
    for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
      const av = a[key], bv = b[key];
      if (Array.isArray(av) || Array.isArray(bv)) {
        if ((key.endsWith('PalmTarget') || key.endsWith('ElbowPole')) && (!av || !bv)) pose[key] = av || bv;
        else pose[key] = (av || bv).map((_, j) => channel(clip, i, key, j, x));
      } else if (typeof av === 'number' || typeof bv === 'number') {
        pose[key] = channel(clip, i, key, null, x);
      } else {
        pose[key] = u < 0.5 ? av : bv;
      }
    }
    return pose3DToSkeleton(pose, profile, extras);
  }
  const skelA = pose3DToSkeleton(a, profile, extras);
  const skelB = pose3DToSkeleton(b, profile, extras);
  const blended = blendSkeletonPoses3D(skelA, skelB, u, profile);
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
    this.strikes = {};
    for (const [name, move] of Object.entries(profile.moves)) {
      if (move.strikeHand || move.strikeFoot) this.strikes[name] = move;
      if (move.followUp) this.strikes[move.followUp.clip] = { ...move, ...move.followUp };
    }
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
    this.effectiveGlassesPop = 0;
    this.glassesVel = 0;
    this.squashSpring = 0;
    this.squashVel = 0;
    this.walkDrive = 0;
    this.blendTravel = 0;
    this.currentPose = this.evaluateNominal({ action: 'idle', time: 0 });
  }

  startTransition(fromPose, duration = 0.12) {
    if (!fromPose) return;
    this.fromPose = fromPose;
    this.blendElapsed = 0;
    this.blendTravel = 0;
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

    // Load the chest into the first step and ease it back under braking.
    const drive = action === 'walk' ? Math.max(-1, Math.min(1, accelForward / 8)) : 0;
    this.walkDrive += (drive - this.walkDrive) * (1 - Math.exp(-14 * dt));

    // 1. 3D Crimson Tie pendulum (pitch trails backward during sprint/acceleration, roll banks on turns).
    const targetPitch = action === 'run'
      ? 18 + Math.min(14, speed * 2.4)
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

    // The baker and remote actors share a fall with a seamless recovery cut.
    if (action === 'ragdoll' || action === 'recovering') {
      const phase = action === 'ragdoll' ? .61*t : .61 + .39*t;
      return evalClip3D(this.clips.pratfall, phase, this.profile, {
        action, t, expression:phase<.49?'yell':'grit', blink:phase>.31&&phase<.4,
        glassesPop:Math.max(0,1-phase*2), leftHandScale:1.18, rightHandScale:1.18,
      });
    }
    const guard = this.clips.guard;
    const clip = this.clips[action];

    const strike = this.strikes[action];
    const punchPulse = strike?.strikeHand ? pulse(t, strike.contact - 0.13, strike.contact + 0.13) : 0;
    const blastPulse = action === 'special' ? pulse(t, 0.44, 0.72) : 0;
    const kickPulse = strike?.strikeFoot ? pulse(t, strike.contact - 0.07, strike.contact + 0.20) : 0;
    const slip = action === 'slip' && t > .11 && t < .69;
    const shout = ((action === 'smash' || action === 'toss') && t > .32 && t < .68) || slip || kickPulse || blastPulse || (action === 'stamp' && t > 0.44 && t < 0.66);
    const blink = !shout && !punchPulse && (time % 4.7) > 4.58;
    const expression = shout ? 'yell' : (punchPulse || action === 'run') ? 'grit' : 'guard';

    const accent = this.profile.id === 'worker' ? .26 : .19;
    const extras = {
      action,
      t,
      expression,
      blink,
      glassesPop: Math.max(this.effectiveGlassesPop, slip ? pulse(t, .22, .54) * .42 : 0),
      leftHandScale: 1 + (strike?.strikeHand === 'left' ? punchPulse * accent : 0) + blastPulse * 0.18,
      rightHandScale: 1 + (strike?.strikeHand === 'right' ? punchPulse * accent : 0) + blastPulse * 0.18,
    };

    if (action === 'squat') {
      const low = {
        ...this.clips.crouch, pelvisPos:[0,.49,.015], spineRot:[23,-7,0],
        headRot:[-27,19,0], leftFootTarget:[.18,.08,.21], rightFootTarget:[-.18,.08,-.16],
        leftFootRot:[0,15,0], rightFootRot:[0,-29,0],
        leftKneePole:[.6,.1,1], rightKneePole:[-.7,.1,1],
        leftPalmPlant:1, rightPalmPlant:1, leftHandOpen:false, rightHandOpen:false,
        leftPalmTarget:[.13,.99,.5], rightPalmTarget:state.carrying?[-.25,.85,.48]:[-.2,.96,.36],
        leftElbowPole:[.46,-1,0], rightElbowPole:[-.5,-1,0],
      };
      return pose3DToSkeleton(low, this.profile, extras);
    }
    if (clip) {
      const skel = evalClip3D(clip, t, this.profile, extras);
      if (action === 'special') {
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
          u, this.profile,
        );
      }
      if (vy > -2.5) {
        const u = Math.max(0, Math.min(1, (1.5 - vy) / 4));
        return blendSkeletonPoses3D(
          pose3DToSkeleton(tuck, this.profile, extras),
          pose3DToSkeleton(falling, this.profile, extras),
          u, this.profile,
        );
      }
      return pose3DToSkeleton(falling, this.profile, { ...extras, tiePitch: this.tiePitch });
    }

    const slump = state.slump ? {
      spineRot:[24,-5,-3],headRot:[12,5,1],rightPalmPlant:0,leftPalmPlant:0,
      leftUpperArmRot:[-15,-14,12],rightUpperArmRot:[-16,16,-12],leftElbowBend:20,rightElbowBend:23,
    } : {};
    const carry = state.carrying ? {
      rightPalmPlant: 1, rightPalmTarget: [-.25, 1.18 + .025 * Math.sin(stride), .31],
      rightElbowPole: [-.6, .62, -.2], rightHandOpen: false,
    } : {};
    if (action === 'walk' || action === 'run') {
      const gait = action === 'run' ? run : walk;
      const pose = gait({ stride, speed, turnBank, time, drive: this.walkDrive }, this.profile);
      pose.pelvisPos[1] += this.squashSpring * 0.5;
      return pose3DToSkeleton({ ...pose, ...slump, ...carry }, this.profile, {
        ...extras,
        tiePitch: this.tiePitch + pose.tiePitch,
        tieRoll: this.tieRoll + pose.tieRoll,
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

    return pose3DToSkeleton({ ...idlePose, ...slump, ...carry }, this.profile, {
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
      if (this.currentPose.ragdoll) this.startTransition(this.currentPose, 0.28);
      else if (action === 'walk' && this.lastAction === 'idle') this.startTransition(this.currentPose, .105);
      else if (action === 'idle' && this.lastAction === 'walk') this.startTransition(this.currentPose, .15);
      else if (!isClip) this.startTransition(this.currentPose, wasClip ? 0.08 : 0.11);
      else if (!wasClip) this.startTransition(this.currentPose, 0.06);
      this.lastAction = action;
    }

    this.stepSprings(dt, state);
    const targetPose = this.evaluateNominal(state);

    if (this.blendElapsed < this.blendDuration && this.fromPose) {
      this.blendElapsed = Math.min(this.blendDuration, this.blendElapsed + dt);
      const u = this.blendElapsed / this.blendDuration;
      const smooth = u * u * (3 - 2 * u);
      if (action === 'walk') this.blendTravel += (state.speed || 0) * dt;
      this.currentPose = blendSkeletonPoses3D(this.fromPose, targetPose, smooth, this.profile, this.blendTravel, u);
      if (this.blendElapsed >= this.blendDuration) {
        this.fromPose = null;
      }
    } else {
      this.currentPose = targetPose;
    }

    return this.currentPose;
  }
}
