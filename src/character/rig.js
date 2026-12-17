export const COLLISION_GROUPS = {
  WORLD: 0x0001,
  CONTROLLER: 0x0002,
  RAGDOLL: 0x0004,
};

export const interactionGroups = (membership, filter) =>
  (((membership & 0xffff) << 16) | (filter & 0xffff)) >>> 0;

const SQRT_HALF = Math.SQRT1_2;
export const STAGE_RIGHT = Object.freeze({ x: SQRT_HALF, y: 0, z: -SQRT_HALF });
export const STAGE_UP = Object.freeze({ x: 0, y: 1, z: 0 });
export const STAGE_DEPTH = Object.freeze({ x: SQRT_HALF, y: 0, z: SQRT_HALF });
export const STAGE_QUAT = Object.freeze({
  x: 0,
  y: Math.sin(Math.PI / 8),
  z: 0,
  w: Math.cos(Math.PI / 8),
});

// Fixed canonical 3D skeleton topology shared by every character.
// Anatomical local space: +Z forward (facing), +Y up, +X character left, -X character right.
export const RIG_JOINTS = Object.freeze([
  'pelvis',
  'chest',
  'head',
  'leftShoulder',
  'leftElbow',
  'leftWrist',
  'rightShoulder',
  'rightElbow',
  'rightWrist',
  'leftHip',
  'leftKnee',
  'leftAnkle',
  'leftToe',
  'rightHip',
  'rightKnee',
  'rightAnkle',
  'rightToe',
]);

export const RIG_BONES = Object.freeze([
  { id: 'spine', from: 'pelvis', to: 'chest', group: 'core', body: 'chest' },
  { id: 'neck', from: 'chest', to: 'head', group: 'core', body: 'head' },
  { id: 'leftClavicle', from: 'chest', to: 'leftShoulder', group: 'core', structural: true },
  { id: 'leftUpperArm', from: 'leftShoulder', to: 'leftElbow', group: 'leftArm', body: 'leftUpperArm' },
  { id: 'leftForearm', from: 'leftElbow', to: 'leftWrist', group: 'leftArm', body: 'leftForearm' },
  { id: 'rightClavicle', from: 'chest', to: 'rightShoulder', group: 'core', structural: true },
  { id: 'rightUpperArm', from: 'rightShoulder', to: 'rightElbow', group: 'rightArm', body: 'rightUpperArm' },
  { id: 'rightForearm', from: 'rightElbow', to: 'rightWrist', group: 'rightArm', body: 'rightForearm' },
  { id: 'leftPelvis', from: 'pelvis', to: 'leftHip', group: 'core', structural: true },
  { id: 'leftThigh', from: 'leftHip', to: 'leftKnee', group: 'leftLeg', body: 'leftThigh' },
  { id: 'leftShin', from: 'leftKnee', to: 'leftAnkle', group: 'leftLeg', body: 'leftShin' },
  { id: 'leftFoot', from: 'leftAnkle', to: 'leftToe', group: 'leftLeg', body: 'leftFoot' },
  { id: 'rightPelvis', from: 'pelvis', to: 'rightHip', group: 'core', structural: true },
  { id: 'rightThigh', from: 'rightHip', to: 'rightKnee', group: 'rightLeg', body: 'rightThigh' },
  { id: 'rightShin', from: 'rightKnee', to: 'rightAnkle', group: 'rightLeg', body: 'rightShin' },
  { id: 'rightFoot', from: 'rightAnkle', to: 'rightToe', group: 'rightLeg', body: 'rightFoot' },
]);

export const PHYSICS_BODIES = Object.freeze([
  'pelvis',
  'chest',
  'head',
  'leftThigh',
  'leftShin',
  'leftFoot',
  'rightThigh',
  'rightShin',
  'rightFoot',
  'leftUpperArm',
  'leftForearm',
  'rightUpperArm',
  'rightForearm',
]);

// Joint specs in meters and radians. Hinges (knees/elbows/ankles) use revolute limits;
// ball joints (hips/shoulders/spine/neck) use spherical joints with swing/twist cone limits.
export const DEFAULT_JOINT_SPECS = Object.freeze({
  spine:         { type: 'spherical', parent: 'pelvis',        child: 'chest',         maxSwing: 0.72, maxTwist: 0.55, stiffness: 105, damping: 14 },
  neck:          { type: 'spherical', parent: 'chest',         child: 'head',          maxSwing: 0.68, maxTwist: 0.65, stiffness: 90,  damping: 11 },
  leftHip:       { type: 'spherical', parent: 'pelvis',        child: 'leftThigh',     maxSwing: 1.75, maxTwist: 0.65, stiffness: 115, damping: 15 },
  leftKnee:      { type: 'revolute',  parent: 'leftThigh',     child: 'leftShin',      min: -0.05, max: 2.40, axis: [1, 0, 0], stiffness: 120, damping: 15 },
  leftAnkle:     { type: 'revolute',  parent: 'leftShin',      child: 'leftFoot',      min: -0.68, max: 0.78, axis: [1, 0, 0], stiffness: 75,  damping: 10 },
  rightHip:      { type: 'spherical', parent: 'pelvis',        child: 'rightThigh',    maxSwing: 1.75, maxTwist: 0.65, stiffness: 115, damping: 15 },
  rightKnee:     { type: 'revolute',  parent: 'rightThigh',    child: 'rightShin',     min: -0.05, max: 2.40, axis: [1, 0, 0], stiffness: 120, damping: 15 },
  rightAnkle:    { type: 'revolute',  parent: 'rightShin',     child: 'rightFoot',     min: -0.68, max: 0.78, axis: [1, 0, 0], stiffness: 75,  damping: 10 },
  leftShoulder:  { type: 'spherical', parent: 'chest',         child: 'leftUpperArm',  maxSwing: 2.35, maxTwist: 1.15, stiffness: 80,  damping: 11 },
  leftElbow:     { type: 'revolute',  parent: 'leftUpperArm',  child: 'leftForearm',   min: -2.45, max: 0.06, axis: [1, 0, 0], stiffness: 75,  damping: 10 },
  rightShoulder: { type: 'spherical', parent: 'chest',         child: 'rightUpperArm', maxSwing: 2.35, maxTwist: 1.15, stiffness: 80,  damping: 11 },
  rightElbow:    { type: 'revolute',  parent: 'rightUpperArm', child: 'rightForearm',  min: -2.45, max: 0.06, axis: [1, 0, 0], stiffness: 75,  damping: 10 },
});

// Realistic ~7.5-head athletic proportions in world meters (total standing height ~1.82 m).
export const DEFAULT_DIMENSIONS = Object.freeze({
  capsuleHeight: 0.93,
  capsuleLowHeight: 0.38,
  capsuleRadius: 0.245,
  pelvisWidth: 0.26,
  hipOffsetX: 0.105,
  hipOffsetY: -0.03,
  shoulderHalfSpan: 0.20,
  spineLength: 0.44,
  neckLength: 0.12,
  headRadius: 0.125,
  headHeight: 0.24,
  thighLength: 0.43,
  shinLength: 0.42,
  footLength: 0.22,
  ankleHeight: 0.08,
  upperArmLength: 0.30,
  forearmLength: 0.28,
});

export const DEFAULT_MASSES = Object.freeze({
  pelvis: 13,
  chest: 16,
  head: 6,
  leftThigh: 6.5,
  leftShin: 4.5,
  leftFoot: 2.5,
  rightThigh: 6.5,
  rightShin: 4.5,
  rightFoot: 2.5,
  leftUpperArm: 4.2,
  leftForearm: 3.0,
  rightUpperArm: 4.2,
  rightForearm: 3.0,
});

export const DEFAULT_RADII = Object.freeze({
  pelvis: 0.125,
  chest: 0.145,
  head: 0.13,
  thigh: 0.082,
  shin: 0.064,
  foot: 0.052,
  upperArm: 0.062,
  forearm: 0.052,
});

export const DEFAULT_MOVEMENT = Object.freeze({
  walkSpeed: 3.1,
  runSpeed: 5.15,
  groundAccel: 40,
  groundDecel: 36,
  airAccel: 11,
  airDecel: 2.5,
  turnSpeed: 14,
  slidePeakSpeed: 7.6,
  jumpVelocity: 7.95,
  dropLaunchVelocity: 3.45,
  vaultMinVelocity: 8.65,
  vaultClearance: 0.38,
  vaultTravel: 0.62,
  dropTravel: 0.36,
  launchDelay: 0.09,
  walkStrideScale: 4.3,
  runStrideScale: 2.55,
  maxVaultReach: 3.65,
  queueWindow: 0.45,
  cooldown: 2.8,
});

export const DEFAULT_RAGDOLL_TUNING = Object.freeze({
  stunDuration: 0.95,
  recoveryDuration: 0.58,
  maxRagdollDuration: 3.0,
  settleSpeedThreshold: 0.85,
  linearDamping: 0.45,
  angularDamping: 2.2,
  recoveryLinearDamping: 1.5,
  recoveryAngularDamping: 2.6,
  friction: 0.72,
  restitution: 0.22,
  headRestitution: 0.34,
  solverIterations: 16,
});

export function createRigProfile(overrides = {}) {
  const joints = {};
  for (const [name, spec] of Object.entries(DEFAULT_JOINT_SPECS)) {
    joints[name] = { ...spec, ...(overrides.joints?.[name] || {}) };
  }
  return {
    id: overrides.id || 'character',
    name: overrides.name || 'Character',
    dimensions: { ...DEFAULT_DIMENSIONS, ...(overrides.dimensions || {}) },
    masses: { ...DEFAULT_MASSES, ...(overrides.masses || {}) },
    radii: { ...DEFAULT_RADII, ...(overrides.radii || {}) },
    movement: { ...DEFAULT_MOVEMENT, ...(overrides.movement || {}) },
    ragdoll: { ...DEFAULT_RAGDOLL_TUNING, ...(overrides.ragdoll || {}) },
    joints,
    moves: overrides.moves || {},
    palette: overrides.palette || {},
  };
}

// Quaternion helpers (plain {x, y, z, w} objects so rig.js stays engine-independent).
export const QUAT_IDENTITY = Object.freeze({ x: 0, y: 0, z: 0, w: 1 });

export function mulQuat(a, b) {
  return {
    x: a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y,
    y: a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x,
    z: a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w,
    w: a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z,
  };
}

export function conjQuat(q) {
  return { x: -q.x, y: -q.y, z: -q.z, w: q.w };
}

export function normQuat(q) {
  const len = Math.hypot(q.x, q.y, q.z, q.w) || 1;
  return { x: q.x / len, y: q.y / len, z: q.z / len, w: q.w / len };
}

export function slerpQuat(a, b, t) {
  let dot = a.x * b.x + a.y * b.y + a.z * b.z + a.w * b.w;
  let bx = b.x, by = b.y, bz = b.z, bw = b.w;
  if (dot < 0) {
    dot = -dot;
    bx = -bx; by = -by; bz = -bz; bw = -bw;
  }
  if (dot > 0.9995) {
    return normQuat({
      x: a.x + (bx - a.x) * t,
      y: a.y + (by - a.y) * t,
      z: a.z + (bz - a.z) * t,
      w: a.w + (bw - a.w) * t,
    });
  }
  const theta = Math.acos(Math.min(1, dot));
  const sinTheta = Math.sin(theta);
  const wa = Math.sin((1 - t) * theta) / sinTheta;
  const wb = Math.sin(t * theta) / sinTheta;
  return {
    x: a.x * wa + bx * wb,
    y: a.y * wa + by * wb,
    z: a.z * wa + bz * wb,
    w: a.w * wa + bw * wb,
  };
}

export function rotateVec(q, v) {
  const tx = 2 * (q.y * v.z - q.z * v.y);
  const ty = 2 * (q.z * v.x - q.x * v.z);
  const tz = 2 * (q.x * v.y - q.y * v.x);
  return {
    x: v.x + q.w * tx + (q.y * tz - q.z * ty),
    y: v.y + q.w * ty + (q.z * tx - q.x * tz),
    z: v.z + q.w * tz + (q.x * ty - q.y * tx),
  };
}

// Intrinsic Y-X-Z Euler (yaw around Y, pitch around X, roll around Z), angles in degrees.
export function eulerDegToQuat(pitch = 0, yaw = 0, roll = 0) {
  const rad = Math.PI / 180;
  const px = pitch * rad * 0.5;
  const py = yaw * rad * 0.5;
  const pz = roll * rad * 0.5;
  const cx = Math.cos(px), sx = Math.sin(px);
  const cy = Math.cos(py), sy = Math.sin(py);
  const cz = Math.cos(pz), sz = Math.sin(pz);
  // qY * qX * qZ
  return {
    x: cy * sx * cz + sy * cx * sz,
    y: sy * cx * cz - cy * sx * sz,
    z: cy * cx * sz - sy * sx * cz,
    w: cy * cx * cz + sy * sx * sz,
  };
}

export function quatFromAxisAngle(axis, rad) {
  const half = rad * 0.5;
  const s = Math.sin(half);
  const len = Math.hypot(axis.x, axis.y, axis.z) || 1;
  return {
    x: (axis.x / len) * s,
    y: (axis.y / len) * s,
    z: (axis.z / len) * s,
    w: Math.cos(half),
  };
}

export function quatFromUnitVectors(from, to) {
  const dot = from.x * to.x + from.y * to.y + from.z * to.z;
  if (dot < -0.999999) {
    let axis = { x: 1, y: 0, z: 0 };
    if (Math.abs(from.x) > 0.9) axis = { x: 0, y: 0, z: 1 };
    const cx = from.y * axis.z - from.z * axis.y;
    const cy = from.z * axis.x - from.x * axis.z;
    const cz = from.x * axis.y - from.y * axis.x;
    return normQuat({ x: cx, y: cy, z: cz, w: 0 });
  }
  const cx = from.y * to.z - from.z * to.y;
  const cy = from.z * to.x - from.x * to.z;
  const cz = from.x * to.y - from.y * to.x;
  return normQuat({ x: cx, y: cy, z: cz, w: 1 + dot });
}

// Analytical 3D 2-bone IK: solves root -> mid -> end with pole vector hint in 3D space.
export function solveTwoBoneIK3D(root, target, len1, len2, poleDir) {
  const dx = target.x - root.x;
  const dy = target.y - root.y;
  const dz = target.z - root.z;
  const rawDist = Math.hypot(dx, dy, dz);
  const maxReach = (len1 + len2) * 0.996;
  const minReach = Math.abs(len1 - len2) + 0.01;
  const dist = Math.min(maxReach, Math.max(minReach, rawDist || minReach));

  const dir = rawDist > 1e-5
    ? { x: dx / rawDist, y: dy / rawDist, z: dz / rawDist }
    : { x: 0, y: -1, z: 0 };
  const end = {
    x: root.x + dir.x * dist,
    y: root.y + dir.y * dist,
    z: root.z + dir.z * dist,
  };

  // Orthonormalize pole vector perpendicular to limb direction.
  const dotPole = poleDir.x * dir.x + poleDir.y * dir.y + poleDir.z * dir.z;
  let px = poleDir.x - dir.x * dotPole;
  let py = poleDir.y - dir.y * dotPole;
  let pz = poleDir.z - dir.z * dotPole;
  const pLen = Math.hypot(px, py, pz);
  if (pLen > 1e-4) {
    px /= pLen; py /= pLen; pz /= pLen;
  } else {
    // A collinear pole leaves the bend plane undefined. Pick a unit vector
    // perpendicular to the limb so a straight-ahead kick keeps its length.
    const horizontal = Math.hypot(dir.x, dir.z);
    if (horizontal > 1e-4) {
      px = -dir.x * dir.y / horizontal;
      py = horizontal;
      pz = -dir.z * dir.y / horizontal;
    } else {
      const length = Math.hypot(dir.y, dir.z);
      px = 0; py = dir.z / length; pz = -dir.y / length;
    }
  }

  const cosA = Math.max(-1, Math.min(1, (len1 * len1 + dist * dist - len2 * len2) / (2 * len1 * dist)));
  const sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));
  const mid = {
    x: root.x + (dir.x * cosA + px * sinA) * len1,
    y: root.y + (dir.y * cosA + py * sinA) * len1,
    z: root.z + (dir.z * cosA + pz * sinA) * len1,
  };
  return { mid, end };
}

// Forward kinematics from a structured 3D pose descriptor into the canonical 17-joint / 13-bone pose.
// Pose descriptor uses degrees: { pelvisPos, pelvisRot, spineRot, headRot,
//   leftUpperArmRot, leftForearmBend, rightUpperArmRot, rightForearmBend,
//   leftThighRot, leftKneeBend, leftFootRot, rightThighRot, rightKneeBend, rightFootRot, ... }
// IK foot targets and optional knee poles are specified in character-facing space.
export function pose3DToSkeleton(pose, profile, extras = {}) {
  const d = profile.dimensions;
  const pPos = pose.pelvisPos || [0, 0.92, 0];
  const pelvis = { x: pPos[0], y: pPos[1], z: pPos[2] };

  const qPelvis = eulerDegToQuat(...(pose.pelvisRot || [0, 0, 0]));
  const qChest = mulQuat(qPelvis, eulerDegToQuat(...(pose.spineRot || [0, 0, 0])));
  const qHead = mulQuat(qChest, eulerDegToQuat(...(pose.headRot || [0, 0, 0])));

  const spineVec = rotateVec(qChest, { x: 0, y: d.spineLength, z: 0 });
  const chest = {
    x: pelvis.x + spineVec.x,
    y: pelvis.y + spineVec.y,
    z: pelvis.z + spineVec.z,
  };

  const neckVec = rotateVec(qHead, { x: 0, y: d.neckLength + d.headHeight * 0.45, z: 0 });
  const head = {
    x: chest.x + neckVec.x,
    y: chest.y + neckVec.y,
    z: chest.z + neckVec.z,
  };

  const addOffset = (origin, quat, local) => {
    const v = rotateVec(quat, local);
    return { x: origin.x + v.x, y: origin.y + v.y, z: origin.z + v.z };
  };

  const leftHip = addOffset(pelvis, qPelvis, { x: d.hipOffsetX, y: d.hipOffsetY, z: 0 });
  const rightHip = addOffset(pelvis, qPelvis, { x: -d.hipOffsetX, y: d.hipOffsetY, z: 0 });
  const leftShoulder = addOffset(chest, qChest, { x: d.shoulderHalfSpan, y: -0.02, z: 0 });
  const rightShoulder = addOffset(chest, qChest, { x: -d.shoulderHalfSpan, y: -0.02, z: 0 });

  // Positive knee flexion curls the shin back around local +X.
  const solveLeg = (side, hipJoint) => {
    const target = pose[`${side}FootTarget`];
    const footRotEuler = pose[`${side}FootRot`] || [0, 0, 0];
    let kneeJoint, ankleJoint, qThigh, qShin;
    if (target) {
      const pole = pose[`${side}KneePole`];
      const poleWorld = pole
        ? { x: pole[0], y: pole[1], z: pole[2] }
        : rotateVec(qPelvis, { x: side === 'left' ? 0.15 : -0.15, y: 0.1, z: 1 });
      const ik = solveTwoBoneIK3D(
        hipJoint,
        { x: target[0], y: target[1], z: target[2] },
        d.thighLength,
        d.shinLength,
        poleWorld,
      );
      kneeJoint = ik.mid;
      ankleJoint = ik.end;
      const thighDir = {
        x: (kneeJoint.x - hipJoint.x) / d.thighLength,
        y: (kneeJoint.y - hipJoint.y) / d.thighLength,
        z: (kneeJoint.z - hipJoint.z) / d.thighLength,
      };
      qThigh = mulQuat(qPelvis, quatFromUnitVectors({ x: 0, y: -1, z: 0 }, rotateVec(conjQuat(qPelvis), thighDir)));
      const shinLen = Math.hypot(ankleJoint.x - kneeJoint.x, ankleJoint.y - kneeJoint.y, ankleJoint.z - kneeJoint.z) || d.shinLength;
      const shinDir = {
        x: (ankleJoint.x - kneeJoint.x) / shinLen,
        y: (ankleJoint.y - kneeJoint.y) / shinLen,
        z: (ankleJoint.z - kneeJoint.z) / shinLen,
      };
      qShin = mulQuat(qThigh, quatFromUnitVectors({ x: 0, y: -1, z: 0 }, rotateVec(conjQuat(qThigh), shinDir)));
    } else {
      const thighEuler = pose[`${side}ThighRot`] || [0, 0, 0];
      const kneeBend = pose[`${side}KneeBend`] || 0; // positive bends knee (shin swings backward = +X rotation in +Z forward frame!)
      qThigh = mulQuat(qPelvis, eulerDegToQuat(...thighEuler));
      qShin = mulQuat(qThigh, eulerDegToQuat(kneeBend, 0, 0));
      kneeJoint = addOffset(hipJoint, qThigh, { x: 0, y: -d.thighLength, z: 0 });
      ankleJoint = addOffset(kneeJoint, qShin, { x: 0, y: -d.shinLength, z: 0 });
    }
    // An IK shoe is oriented in the same facing space as its ankle target.
    // FK clips instead specify an ankle angle relative to the shin.
    const rotation = eulerDegToQuat(...footRotEuler);
    const qFoot = target ? rotation : mulQuat(qShin, rotation);
    const toeJoint = addOffset(ankleJoint, qFoot, { x: 0, y: -d.ankleHeight * 0.4, z: d.footLength });
    return { kneeJoint, ankleJoint, toeJoint, qThigh, qShin, qFoot };
  };

  // Solve arms (resting along -Y, elbow bends forward = -X rotation around local X when +Z is forward).
  const solveArm = (side, shoulderJoint) => {
    const upperEuler = pose[`${side}UpperArmRot`] || [0, 0, 0];
    const elbowBend = pose[`${side}ElbowBend`] || 0; // positive bends forearm forward (-X rotation)
    const wristTwist = pose[`${side}WristRot`] || [0, 0, 0];
    const qUpper = mulQuat(qChest, eulerDegToQuat(...upperEuler));
    const qFore = mulQuat(qUpper, eulerDegToQuat(-elbowBend, wristTwist[1] || 0, wristTwist[2] || 0));
    const elbowJoint = addOffset(shoulderJoint, qUpper, { x: 0, y: -d.upperArmLength, z: 0 });
    const wristJoint = addOffset(elbowJoint, qFore, { x: 0, y: -d.forearmLength, z: 0 });
    return { elbowJoint, wristJoint, qUpper, qFore };
  };

  const leftLeg = solveLeg('left', leftHip);
  const rightLeg = solveLeg('right', rightHip);
  const leftArm = solveArm('left', leftShoulder);
  const rightArm = solveArm('right', rightShoulder);

  return {
    joints: {
      pelvis,
      chest,
      head,
      leftShoulder,
      leftElbow: leftArm.elbowJoint,
      leftWrist: leftArm.wristJoint,
      rightShoulder,
      rightElbow: rightArm.elbowJoint,
      rightWrist: rightArm.wristJoint,
      leftHip,
      leftKnee: leftLeg.kneeJoint,
      leftAnkle: leftLeg.ankleJoint,
      leftToe: leftLeg.toeJoint,
      rightHip,
      rightKnee: rightLeg.kneeJoint,
      rightAnkle: rightLeg.ankleJoint,
      rightToe: rightLeg.toeJoint,
    },
    orientations: {
      pelvis: qPelvis,
      chest: qChest,
      head: qHead,
      leftThigh: leftLeg.qThigh,
      leftShin: leftLeg.qShin,
      leftFoot: leftLeg.qFoot,
      rightThigh: rightLeg.qThigh,
      rightShin: rightLeg.qShin,
      rightFoot: rightLeg.qFoot,
      leftUpperArm: leftArm.qUpper,
      leftForearm: leftArm.qFore,
      rightUpperArm: rightArm.qUpper,
      rightForearm: rightArm.qFore,
    },
    tiePitch: extras.tiePitch ?? pose.tiePitch ?? 0,
    tieRoll: extras.tieRoll ?? pose.tieRoll ?? 0,
    sealSize: extras.sealSize ?? pose.sealSize ?? 0,
    sealAngle: extras.sealAngle ?? pose.sealAngle ?? 0,
    leftHandOpen: extras.leftHandOpen ?? pose.leftHandOpen ?? false,
    rightHandOpen: extras.rightHandOpen ?? pose.rightHandOpen ?? false,
    leftHandScale: extras.leftHandScale ?? 1,
    rightHandScale: extras.rightHandScale ?? 1,
    expression: extras.expression ?? 'guard',
    blink: extras.blink ?? false,
    glassesPop: extras.glassesPop ?? 0,
    action: extras.action ?? 'idle',
    t: extras.t ?? 0,
    ragdoll: extras.ragdoll ?? false,
    recovering: extras.recovering ?? false,
  };
}

export function blendSkeletonPoses3D(a, b, alpha) {
  if (!a) return b;
  if (!b || alpha <= 0) return a;
  if (alpha >= 1) return b;

  const joints = {};
  for (const name of RIG_JOINTS) {
    const ja = a.joints[name];
    const jb = b.joints[name];
    joints[name] = {
      x: ja.x + (jb.x - ja.x) * alpha,
      y: ja.y + (jb.y - ja.y) * alpha,
      z: ja.z + (jb.z - ja.z) * alpha,
    };
  }

  const orientations = {};
  for (const name of PHYSICS_BODIES) {
    orientations[name] = slerpQuat(a.orientations[name], b.orientations[name], alpha);
  }

  return {
    ...b,
    joints,
    orientations,
    tiePitch: a.tiePitch + (b.tiePitch - a.tiePitch) * alpha,
    tieRoll: a.tieRoll + (b.tieRoll - a.tieRoll) * alpha,
    sealSize: a.sealSize + (b.sealSize - a.sealSize) * alpha,
    sealAngle: a.sealAngle + (b.sealAngle - a.sealAngle) * alpha,
    leftHandScale: a.leftHandScale + (b.leftHandScale - a.leftHandScale) * alpha,
    rightHandScale: a.rightHandScale + (b.rightHandScale - a.rightHandScale) * alpha,
    glassesPop: a.glassesPop + (b.glassesPop - a.glassesPop) * alpha,
  };
}
