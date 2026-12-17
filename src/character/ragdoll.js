import RAPIER from '@dimforge/rapier3d-compat';
import {
  COLLISION_GROUPS,
  PHYSICS_BODIES,
  conjQuat,
  interactionGroups,
  mulQuat,
  normQuat,
  quatFromAxisAngle,
  rotateVec,
} from './rig.js';

const RAGDOLL_GROUPS = interactionGroups(COLLISION_GROUPS.RAGDOLL, COLLISION_GROUPS.WORLD);

function bodyWorldPoint(body, localPoint) {
  const t = body.translation();
  const v = rotateVec(body.rotation(), localPoint);
  return { x: t.x + v.x, y: t.y + v.y, z: t.z + v.z };
}

function addAngvelWorld(body, dwx, dwy, dwz) {
  const av = body.angvel();
  body.setAngvel({ x: av.x + dwx, y: av.y + dwy, z: av.z + dwz }, true);
}

// Clamps relative spherical orientation (cone swing + Y twist) and optionally pulls toward a target quat.
function applySphericalConstraintAndDrive(parentBody, childBody, restAxis, spec, dt, targetRel = null, driveGain = 0) {
  const qParent = parentBody.rotation();
  const qChild = childBody.rotation();
  let qRel = mulQuat(conjQuat(qParent), qChild);
  if (qRel.w < 0) qRel = { x: -qRel.x, y: -qRel.y, z: -qRel.z, w: -qRel.w };

  // 1. Cone swing limit between parent and child along restAxis.
  const currentAxis = rotateVec(qRel, restAxis);
  const dot = Math.max(-1, Math.min(1,
    currentAxis.x * restAxis.x + currentAxis.y * restAxis.y + currentAxis.z * restAxis.z));
  const swingAngle = Math.acos(dot);
  if (swingAngle > spec.maxSwing && swingAngle > 1e-4) {
    // Axis perpendicular to currentAxis and restAxis in parent local frame.
    const cx = currentAxis.y * restAxis.z - currentAxis.z * restAxis.y;
    const cy = currentAxis.z * restAxis.x - currentAxis.x * restAxis.z;
    const cz = currentAxis.x * restAxis.y - currentAxis.y * restAxis.x;
    const cLen = Math.hypot(cx, cy, cz);
    if (cLen > 1e-4) {
      const worldCorrAxis = rotateVec(qParent, { x: cx / cLen, y: cy / cLen, z: cz / cLen });
      const excess = swingAngle - spec.maxSwing;
      const spring = Math.min(14, excess * 42) * dt;
      addAngvelWorld(childBody, worldCorrAxis.x * spring, worldCorrAxis.y * spring, worldCorrAxis.z * spring);
    }
  }

  // 2. Twist limit around restAxis.
  const twistDot = qRel.x * restAxis.x + qRel.y * restAxis.y + qRel.z * restAxis.z;
  const twistAngle = 2 * Math.atan2(twistDot, qRel.w);
  if (Math.abs(twistAngle) > spec.maxTwist) {
    const excess = twistAngle - Math.sign(twistAngle) * spec.maxTwist;
    const worldTwistAxis = rotateVec(qParent, restAxis);
    const spring = -Math.max(-12, Math.min(12, excess * 32)) * dt;
    addAngvelWorld(childBody, worldTwistAxis.x * spring, worldTwistAxis.y * spring, worldTwistAxis.z * spring);
  }

  // 3. Recovery PD motor drive toward targetRel quaternion.
  if (targetRel && driveGain > 0) {
    let qErr = mulQuat(targetRel, conjQuat(qRel));
    if (qErr.w < 0) qErr = { x: -qErr.x, y: -qErr.y, z: -qErr.z, w: -qErr.w };
    const sinHalf = Math.hypot(qErr.x, qErr.y, qErr.z);
    if (sinHalf > 1e-4) {
      const angle = 2 * Math.atan2(sinHalf, qErr.w);
      const localAxis = { x: qErr.x / sinHalf, y: qErr.y / sinHalf, z: qErr.z / sinHalf };
      const worldAxis = rotateVec(qParent, localAxis);
      const speed = Math.min(11, angle * driveGain);
      const avP = parentBody.angvel();
      const avC = childBody.angvel();
      const blend = Math.min(1, dt * 14);
      childBody.setAngvel({
        x: avC.x + (avP.x + worldAxis.x * speed - avC.x) * blend,
        y: avC.y + (avP.y + worldAxis.y * speed - avC.y) * blend,
        z: avC.z + (avP.z + worldAxis.z * speed - avC.z) * blend,
      }, true);
    }
  }
}

export class RagdollSimulation {
  constructor(world, profile) {
    this.world = world;
    this.profile = profile;
    this.active = false;
    this.recovering = false;
    this.age = 0;
    this.recoveryAge = 0;
    this.recoveryDuration = profile.ragdoll.recoveryDuration;
    this.stunDuration = profile.ragdoll.stunDuration;
    this.yaw = 0;
    this.bodies = {};
    this.joints = {};
    this.sphericalSpecs = [];
    this.hingeSpecs = [];
    this.bottomExtents = {};
    this.baseY = 0;
    this.lastHeadVel = { x: 0, y: 0, z: 0 };
    this.headShock = 0;
  }

  get bodyCount() {
    return Object.keys(this.bodies).length;
  }

  get jointCount() {
    return Object.keys(this.joints).length;
  }

  activate(localSkeleton, worldOrigin, yaw = 0, initialVel = { x: 0, y: 0, z: 0 }, impulse = null) {
    this.deactivate();

    const d = this.profile.dimensions;
    const m = this.profile.masses;
    const r = this.profile.radii;
    const t = this.profile.ragdoll;

    this.active = true;
    this.recovering = false;
    this.age = 0;
    this.recoveryAge = 0;
    this.stunDuration = impulse?.stun ?? t.stunDuration;
    this.recoveryDuration = t.recoveryDuration;
    this.yaw = yaw;
    this.baseY = worldOrigin.y;
    const impactMag = impulse ? Math.hypot(impulse.x || 0, impulse.y || 0, impulse.z || 0) : 0;
    this.headShock = Math.min(1, impactMag / 140);

    const qYaw = quatFromAxisAngle({ x: 0, y: 1, z: 0 }, yaw);
    const toWorldPos = lp => {
      const rv = rotateVec(qYaw, lp);
      return { x: worldOrigin.x + rv.x, y: worldOrigin.y + rv.y, z: worldOrigin.z + rv.z };
    };
    const toWorldQuat = lq => normQuat(mulQuat(qYaw, lq));

    const j = localSkeleton.joints;
    const o = localSkeleton.orientations;

    const createPart = (name, centerWorld, rotWorld, mass, colliderDesc, halfAxisLocal, radius, ccd = false) => {
      const desc = RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(centerWorld.x, centerWorld.y, centerWorld.z)
        .setRotation(rotWorld)
        .setLinvel(initialVel.x || 0, initialVel.y || 0, initialVel.z || 0)
        .setLinearDamping(t.linearDamping)
        .setAngularDamping(t.angularDamping)
        .setCanSleep(false);
      if (ccd) desc.setCcdEnabled(true);
      const body = this.world.createRigidBody(desc);
      body.setAdditionalSolverIterations(t.solverIterations);
      colliderDesc
        .setMass(mass)
        .setCollisionGroups(RAGDOLL_GROUPS)
        .setSolverGroups(RAGDOLL_GROUPS)
        .setFriction(t.friction)
        .setRestitution(name === 'head' ? t.headRestitution : t.restitution);
      this.world.createCollider(colliderDesc, body);
      body.recomputeMassPropertiesFromColliders();
      this.bodies[name] = body;
      this.bottomExtents[name] = { halfAxisLocal, radius };
      return body;
    };

    const addJoint = (name, anchor1, anchor2) => {
      const spec = this.profile.joints[name];
      const pBody = this.bodies[spec.parent];
      const cBody = this.bodies[spec.child];
      if (spec.type === 'revolute') {
        const axis = { x: spec.axis[0], y: spec.axis[1], z: spec.axis[2] };
        const jd = RAPIER.JointData.revolute(anchor1, anchor2, axis);
        const joint = this.world.createImpulseJoint(jd, pBody, cBody, true);
        joint.setLimits(spec.min, spec.max);
        joint.setContactsEnabled(false);
        this.joints[name] = joint;
        this.hingeSpecs.push({ name, joint, spec });
      } else {
        const jd = RAPIER.JointData.spherical(anchor1, anchor2);
        const joint = this.world.createImpulseJoint(jd, pBody, cBody, true);
        joint.setContactsEnabled(false);
        this.joints[name] = joint;
        const restAxis = (name === 'spine' || name === 'neck') ? { x: 0, y: 1, z: 0 } : { x: 0, y: -1, z: 0 };
        this.sphericalSpecs.push({ name, pBody, cBody, restAxis, spec });
      }
    };

    // 1. Pelvis (origin at pelvis joint, full 6-DOF in 3D world)
    const pelvisWorldPos = toWorldPos(j.pelvis);
    const pelvisWorldRot = toWorldQuat(o.pelvis);
    createPart(
      'pelvis',
      pelvisWorldPos,
      pelvisWorldRot,
      m.pelvis,
      RAPIER.ColliderDesc.capsule(0.035, r.pelvis),
      { x: 0, y: 0.035, z: 0 },
      r.pelvis,
      true,
    );

    // 2. Chest (extends +Y from pelvis along spineLength)
    const chestHalf = d.spineLength * 0.5;
    const chestRot = toWorldQuat(o.chest);
    const chestAxis = rotateVec(chestRot, { x: 0, y: 1, z: 0 });
    const chestCenter = {
      x: pelvisWorldPos.x + chestAxis.x * chestHalf,
      y: pelvisWorldPos.y + chestAxis.y * chestHalf,
      z: pelvisWorldPos.z + chestAxis.z * chestHalf,
    };
    const chestCapHalf = Math.max(0.05, chestHalf - r.chest * 0.55);
    createPart(
      'chest',
      chestCenter,
      chestRot,
      m.chest,
      RAPIER.ColliderDesc.capsule(chestCapHalf, r.chest),
      { x: 0, y: chestCapHalf, z: 0 },
      r.chest,
      true,
    );
    addJoint('spine', { x: 0, y: 0, z: 0 }, { x: 0, y: -chestHalf, z: 0 });

    // 3. Head (hinges at top of chest)
    const chestTopWorld = bodyWorldPoint(this.bodies.chest, { x: 0, y: chestHalf, z: 0 });
    const neckOffset = d.neckLength + d.headHeight * 0.45;
    const headRot = toWorldQuat(o.head);
    const headAxis = rotateVec(headRot, { x: 0, y: 1, z: 0 });
    const headCenter = {
      x: chestTopWorld.x + headAxis.x * neckOffset,
      y: chestTopWorld.y + headAxis.y * neckOffset,
      z: chestTopWorld.z + headAxis.z * neckOffset,
    };
    createPart(
      'head',
      headCenter,
      headRot,
      m.head,
      RAPIER.ColliderDesc.ball(r.head),
      { x: 0, y: 0, z: 0 },
      r.head,
      true,
    );
    addJoint('neck', { x: 0, y: chestHalf, z: 0 }, { x: 0, y: -neckOffset, z: 0 });

    const spawnDownLimb = (name, startWorld, length, radius, mass, localQuat) => {
      const rot = toWorldQuat(localQuat);
      const down = rotateVec(rot, { x: 0, y: -1, z: 0 });
      const half = length * 0.5;
      const center = {
        x: startWorld.x + down.x * half,
        y: startWorld.y + down.y * half,
        z: startWorld.z + down.z * half,
      };
      const capHalf = Math.max(0.03, half - radius * 0.5);
      createPart(
        name,
        center,
        rot,
        mass,
        RAPIER.ColliderDesc.capsule(capHalf, radius),
        { x: 0, y: capHalf, z: 0 },
        radius,
      );
      return {
        half,
        endWorld: {
          x: startWorld.x + down.x * length,
          y: startWorld.y + down.y * length,
          z: startWorld.z + down.z * length,
        },
      };
    };

    // 4. Left & Right Legs
    for (const side of ['left', 'right']) {
      const sign = side === 'left' ? 1 : -1;
      const hipAnchor = { x: sign * d.hipOffsetX, y: d.hipOffsetY, z: 0 };
      const hipWorld = bodyWorldPoint(this.bodies.pelvis, hipAnchor);

      const thigh = spawnDownLimb(`${side}Thigh`, hipWorld, d.thighLength, r.thigh, m[`${side}Thigh`], o[`${side}Thigh`]);
      addJoint(`${side}Hip`, hipAnchor, { x: 0, y: thigh.half, z: 0 });

      const shin = spawnDownLimb(`${side}Shin`, thigh.endWorld, d.shinLength, r.shin, m[`${side}Shin`], o[`${side}Shin`]);
      addJoint(`${side}Knee`, { x: 0, y: -thigh.half, z: 0 }, { x: 0, y: shin.half, z: 0 });

      // Foot extends along +Z forward from ankle
      const footRot = toWorldQuat(o[`${side}Foot`]);
      const footFwd = rotateVec(footRot, { x: 0, y: 0, z: 1 });
      const footHalf = d.footLength * 0.5;
      const footCenter = {
        x: shin.endWorld.x + footFwd.x * (footHalf - 0.03),
        y: shin.endWorld.y + footFwd.y * (footHalf - 0.03) - d.ankleHeight * 0.45,
        z: shin.endWorld.z + footFwd.z * (footHalf - 0.03),
      };
      createPart(
        `${side}Foot`,
        footCenter,
        footRot,
        m[`${side}Foot`],
        RAPIER.ColliderDesc.cuboid(r.foot * 0.85, d.ankleHeight * 0.45, footHalf * 0.95),
        { x: 0, y: d.ankleHeight * 0.45, z: footHalf * 0.95 },
        r.foot * 0.4,
      );
      addJoint(`${side}Ankle`, { x: 0, y: -shin.half, z: 0 }, { x: 0, y: d.ankleHeight * 0.45, z: -(footHalf - 0.03) });
    }

    // 5. Left & Right Arms
    for (const side of ['left', 'right']) {
      const sign = side === 'left' ? 1 : -1;
      const shoulderAnchor = { x: sign * d.shoulderHalfSpan, y: chestHalf - 0.02, z: 0 };
      const shoulderWorld = bodyWorldPoint(this.bodies.chest, shoulderAnchor);

      const upper = spawnDownLimb(`${side}UpperArm`, shoulderWorld, d.upperArmLength, r.upperArm, m[`${side}UpperArm`], o[`${side}UpperArm`]);
      addJoint(`${side}Shoulder`, shoulderAnchor, { x: 0, y: upper.half, z: 0 });

      const fore = spawnDownLimb(`${side}Forearm`, upper.endWorld, d.forearmLength, r.forearm, m[`${side}Forearm`], o[`${side}Forearm`]);
      addJoint(`${side}Elbow`, { x: 0, y: -upper.half, z: 0 }, { x: 0, y: fore.half, z: 0 });
    }

    this.setMotorTone('limp');
    if (impulse) this.applyImpact(impulse);
    this.lastHeadVel = { ...this.bodies.head.linvel() };
    this.updateBaseHeight();
  }

  applyImpact(impulse) {
    if (!this.active) return;
    const { x = 0, y = 0, z = 0, target = 'chest', spin = null } = impulse;
    const primary = this.bodies[target] || this.bodies.chest;
    primary.applyImpulse({ x, y, z }, true);
    this.bodies.pelvis.applyImpulse({ x: x * 0.55, y: y * 0.42, z: z * 0.55 }, true);
    this.bodies.head.applyImpulse({ x: x * 0.2, y: y * 0.28, z: z * 0.2 }, true);

    // 3D rotational whip perpendicular to horizontal impulse (cross product with up).
    const torqueAxis = { x: z, y: 0.35 * (Math.abs(x) + Math.abs(z)), z: -x };
    const tLen = Math.hypot(torqueAxis.x, torqueAxis.y, torqueAxis.z) || 1;
    const spinMag = spin ?? Math.min(9.5, Math.hypot(x, z) * 0.035);
    this.bodies.chest.setAngvel({
      x: (torqueAxis.x / tLen) * spinMag,
      y: (torqueAxis.y / tLen) * spinMag * 0.7,
      z: (torqueAxis.z / tLen) * spinMag,
    }, true);
  }

  setMotorTone(mode) {
    const crouchHinge = {
      leftKnee: 1.15,
      rightKnee: 0.95,
      leftAnkle: -0.3,
      rightAnkle: -0.25,
      leftElbow: -1.25,
      rightElbow: -1.05,
    };

    for (const { name, joint, spec } of this.hingeSpecs) {
      if (mode === 'limp') {
        joint.configureMotor(0, 0, 1.5, 1.2);
      } else if (mode === 'settle') {
        joint.configureMotor(0, 0, 6, 3.2);
      } else if (mode === 'recover') {
        const raw = crouchHinge[name] ?? 0;
        const clamped = Math.max(spec.min, Math.min(spec.max, raw));
        joint.configureMotorPosition(clamped, spec.stiffness, spec.damping);
      }
    }
  }

  beginRecovery() {
    if (!this.active || this.recovering) return;
    this.recovering = true;
    this.recoveryAge = 0;
    const pelvis = this.bodies.pelvis;
    if (pelvis) {
      const fwd = rotateVec(pelvis.rotation(), { x: 0, y: 0, z: 1 });
      const horizLen = Math.hypot(fwd.x, fwd.z);
      if (horizLen > 0.3) {
        this.yaw = Math.atan2(fwd.x, fwd.z);
      }
    }
    this.recoveryYaw = this.yaw;
    const t = this.profile.ragdoll;
    for (const [name, body] of Object.entries(this.bodies)) {
      body.setLinearDamping(t.recoveryLinearDamping);
      body.setAngularDamping(t.recoveryAngularDamping);
      if (name === 'pelvis' || name === 'chest' || name === 'head') {
        body.setGravityScale(0.2, true);
      }
    }
    this.setMotorTone('recover');
  }

  updateBaseHeight() {
    let minBottom = Infinity;
    for (const [name, body] of Object.entries(this.bodies)) {
      const { halfAxisLocal, radius } = this.bottomExtents[name];
      const axis = rotateVec(body.rotation(), halfAxisLocal);
      const y = body.translation().y - Math.abs(axis.y) - radius;
      if (y < minBottom) minBottom = y;
    }
    this.baseY = Math.max(0, Number.isFinite(minBottom) ? minBottom : 0);
  }

  step(dt) {
    if (!this.active) return false;
    this.age += dt;
    this.updateBaseHeight();

    const headVel = this.bodies.head.linvel();
    const dv = Math.hypot(
      headVel.x - this.lastHeadVel.x,
      headVel.y - this.lastHeadVel.y,
      headVel.z - this.lastHeadVel.z,
    );
    this.lastHeadVel = { ...headVel };
    this.headShock = Math.max(Math.min(1, dv / 9.5), Math.max(0, this.headShock - dt * 1.15));

    const pelvis = this.bodies.pelvis;
    const pVel = pelvis.linvel();
    const speed = Math.hypot(pVel.x, pVel.y, pVel.z);

    // Target crouch-recovery orientations for spherical joints.
    const crouchBallTargets = this.recovering ? {
      spine: quatFromAxisAngle({ x: 1, y: 0, z: 0 }, 0.35),
      neck: quatFromAxisAngle({ x: 1, y: 0, z: 0 }, -0.2),
      leftHip: quatFromAxisAngle({ x: 1, y: 0, z: 0 }, -0.75),
      rightHip: quatFromAxisAngle({ x: 1, y: 0, z: 0 }, -0.55),
      leftShoulder: quatFromAxisAngle({ x: 1, y: 0, z: 0 }, -0.6),
      rightShoulder: quatFromAxisAngle({ x: 1, y: 0, z: 0 }, -0.45),
    } : null;

    for (const s of this.sphericalSpecs) {
      applySphericalConstraintAndDrive(
        s.pBody,
        s.cBody,
        s.restAxis,
        s.spec,
        dt,
        crouchBallTargets?.[s.name] || null,
        this.recovering ? 12 : 0,
      );
    }

    if (!this.recovering) {
      if (this.age > 0.35 && this.age < this.stunDuration) {
        this.setMotorTone('settle');
      }
      const settled = this.age >= this.stunDuration && speed < this.profile.ragdoll.settleSpeedThreshold;
      const timedOut = this.age >= this.profile.ragdoll.maxRagdollDuration;
      if (settled || timedOut) {
        this.beginRecovery();
      }
    } else {
      this.recoveryAge += dt;
      const ease = Math.min(1, this.recoveryProgress);
      const smooth = ease * ease * (3 - 2 * ease);

      const targetYaw = this.recoveryYaw ?? this.yaw;
      this.yaw = targetYaw;
      const targetPelvisRot = quatFromAxisAngle({ x: 0, y: 1, z: 0 }, targetYaw);

      const driveUpright = (body, targetRot, targetY, gain = 14) => {
        let qErr = mulQuat(targetRot, conjQuat(body.rotation()));
        if (qErr.w < 0) qErr = { x: -qErr.x, y: -qErr.y, z: -qErr.z, w: -qErr.w };
        const sinH = Math.hypot(qErr.x, qErr.y, qErr.z);
        if (sinH > 1e-4) {
          const ang = 2 * Math.atan2(sinH, qErr.w);
          const av = body.angvel();
          const s = Math.min(11, ang * gain);
          const bl = Math.min(1, dt * 16);
          body.setAngvel({
            x: av.x + ((qErr.x / sinH) * s - av.x) * bl,
            y: av.y + ((qErr.y / sinH) * s - av.y) * bl,
            z: av.z + ((qErr.z / sinH) * s - av.z) * bl,
          }, true);
        }
        const pos = body.translation();
        const lv = body.linvel();
        const desiredVy = Math.max(-5, Math.min(8, (targetY - pos.y) * gain));
        body.setLinvel({
          x: lv.x * 0.88,
          y: lv.y + (desiredVy - lv.y) * Math.min(1, dt * 16),
          z: lv.z * 0.88,
        }, true);
      };

      const targetChestRot = mulQuat(targetPelvisRot, quatFromAxisAngle({ x: 1, y: 0, z: 0 }, 0.32));
      driveUpright(pelvis, targetPelvisRot, this.baseY + 0.42 + 0.34 * smooth, 14);
      driveUpright(this.bodies.chest, targetChestRot, this.baseY + 0.72 + 0.44 * smooth, 16);
      driveUpright(this.bodies.head, targetPelvisRot, this.baseY + 0.92 + 0.56 * smooth, 16);
    }

    return this.recovering && this.recoveryAge >= this.recoveryDuration;
  }

  get recoveryProgress() {
    if (!this.recovering) return 0;
    return Math.min(1, this.recoveryAge / Math.max(0.05, this.recoveryDuration));
  }

  get worldPosition() {
    if (!this.active || !this.bodies.pelvis) return null;
    const p = this.bodies.pelvis.translation();
    return { x: p.x, y: this.baseY, z: p.z };
  }

  // Returns the live 3D skeleton transformed into yaw-local character space so
  // Humanoid3D & CharacterAnimator can seamlessly blend out of ragdoll recovery.
  readSkeletonPose(prevPose = null) {
    if (!this.active || !this.bodies.pelvis) return prevPose;
    const d = this.profile.dimensions;
    const origin = this.worldPosition;
    const qYawInv = conjQuat(quatFromAxisAngle({ x: 0, y: 1, z: 0 }, this.yaw));

    const toLocal = wp => rotateVec(qYawInv, {
      x: wp.x - origin.x,
      y: wp.y - origin.y,
      z: wp.z - origin.z,
    });
    const toLocalQuat = wq => normQuat(mulQuat(qYawInv, wq));

    const chestHalf = d.spineLength * 0.5;
    const thighHalf = d.thighLength * 0.5;
    const shinHalf = d.shinLength * 0.5;
    const footHalf = d.footLength * 0.5;
    const upperHalf = d.upperArmLength * 0.5;
    const foreHalf = d.forearmLength * 0.5;

    const joints = {
      pelvis: toLocal(this.bodies.pelvis.translation()),
      chest: toLocal(bodyWorldPoint(this.bodies.chest, { x: 0, y: chestHalf, z: 0 })),
      head: toLocal(this.bodies.head.translation()),
      leftShoulder: toLocal(bodyWorldPoint(this.bodies.chest, { x: d.shoulderHalfSpan, y: chestHalf - 0.02, z: 0 })),
      leftElbow: toLocal(bodyWorldPoint(this.bodies.leftUpperArm, { x: 0, y: -upperHalf, z: 0 })),
      leftWrist: toLocal(bodyWorldPoint(this.bodies.leftForearm, { x: 0, y: -foreHalf, z: 0 })),
      rightShoulder: toLocal(bodyWorldPoint(this.bodies.chest, { x: -d.shoulderHalfSpan, y: chestHalf - 0.02, z: 0 })),
      rightElbow: toLocal(bodyWorldPoint(this.bodies.rightUpperArm, { x: 0, y: -upperHalf, z: 0 })),
      rightWrist: toLocal(bodyWorldPoint(this.bodies.rightForearm, { x: 0, y: -foreHalf, z: 0 })),
      leftHip: toLocal(bodyWorldPoint(this.bodies.pelvis, { x: d.hipOffsetX, y: d.hipOffsetY, z: 0 })),
      leftKnee: toLocal(bodyWorldPoint(this.bodies.leftThigh, { x: 0, y: -thighHalf, z: 0 })),
      leftAnkle: toLocal(bodyWorldPoint(this.bodies.leftShin, { x: 0, y: -shinHalf, z: 0 })),
      leftToe: toLocal(bodyWorldPoint(this.bodies.leftFoot, { x: 0, y: -d.ankleHeight * 0.4, z: footHalf })),
      rightHip: toLocal(bodyWorldPoint(this.bodies.pelvis, { x: -d.hipOffsetX, y: d.hipOffsetY, z: 0 })),
      rightKnee: toLocal(bodyWorldPoint(this.bodies.rightThigh, { x: 0, y: -thighHalf, z: 0 })),
      rightAnkle: toLocal(bodyWorldPoint(this.bodies.rightShin, { x: 0, y: -shinHalf, z: 0 })),
      rightToe: toLocal(bodyWorldPoint(this.bodies.rightFoot, { x: 0, y: -d.ankleHeight * 0.4, z: footHalf })),
    };

    const orientations = {};
    for (const name of PHYSICS_BODIES) {
      orientations[name] = toLocalQuat(this.bodies[name].rotation());
    }

    const pVel = this.bodies.pelvis.linvel();
    const speed = Math.hypot(pVel.x, pVel.y, pVel.z);

    return {
      joints,
      orientations,
      tiePitch: prevPose?.tiePitch ?? 12,
      tieRoll: prevPose?.tieRoll ?? 0,
      sealSize: 0,
      sealAngle: 0,
      leftHandOpen: this.age < 0.7 || speed > 2.2,
      rightHandOpen: this.age < 0.7 || speed > 2.2,
      leftHandScale: 1,
      rightHandScale: 1,
      expression: this.headShock > 0.28 || speed > 2.8 ? 'yell' : 'grit',
      blink: false,
      glassesPop: Math.min(1, this.headShock * 1.1),
      action: this.recovering ? 'recover' : 'ragdoll',
      t: Math.min(1, this.age / Math.max(0.1, this.stunDuration)),
      ragdoll: true,
      recovering: this.recovering,
    };
  }

  deactivate() {
    if (!this.active && this.bodyCount === 0) return;
    for (const joint of Object.values(this.joints)) {
      if (joint.isValid()) this.world.removeImpulseJoint(joint, true);
    }
    for (const body of Object.values(this.bodies)) {
      if (body.isValid()) this.world.removeRigidBody(body);
    }
    this.joints = {};
    this.bodies = {};
    this.sphericalSpecs = [];
    this.hingeSpecs = [];
    this.bottomExtents = {};
    this.active = false;
    this.recovering = false;
    this.age = 0;
    this.recoveryAge = 0;
    this.headShock = 0;
  }
}
