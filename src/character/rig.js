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

// Physics and authored controls are deliberately coarser than the skin.
// Facing space uses +Z forward, +Y up and +X character left.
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
  // Walk speed and its ramps are in model metres, matching the authored
  // heel-to-heel distance even when the camera foreshortens a step.
  walkSpeed: 1.68,
  walkAccel: 11,
  walkDecel: 13.5,
  walkLean: 7,
  walkSwing: 23,
  walkElbow: 21,
  walkChin: -2,
  runSpeed: 5.15,
  groundAccel: 40,
  groundDecel: 36,
  airAccel: 11,
  airDecel: 2.5,
  turnSpeed: 14,
  walkStrideScale: 4.08,
  runStrideScale: 2.55,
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

function offset(origin, q, x, y, z) {
  const v = rotateVec(q, { x, y, z });
  return { x: origin.x + v.x, y: origin.y + v.y, z: origin.z + v.z };
}

function hipPosition(pelvis, rotation, side, d) {
  return offset(pelvis, rotation, (side === 'left' ? 1 : -1) * d.hipOffsetX, d.hipOffsetY, 0);
}

// One length-preserving chain for keyframes, cross-fades and physics. Independent
// joint lerps cut across the swing arc, visibly detaching the hands and shoes.
export function solveJoints(pelvis, q, d) {
  const chest = offset(pelvis, q.chest, 0, d.spineLength, 0);
  const head = offset(chest, q.head, 0, d.neckLength + d.headHeight * 0.45, 0);
  const j = { pelvis, chest, head };
  for (const side of ['left', 'right']) {
    const sign = side === 'left' ? 1 : -1;
    const shoulder = offset(chest, q.chest, sign * d.shoulderHalfSpan, -0.02, 0);
    j[side + 'Shoulder'] = shoulder;
    j[side + 'Elbow'] = offset(shoulder, q[side + 'UpperArm'], 0, -d.upperArmLength, 0);
    j[side + 'Wrist'] = offset(j[side + 'Elbow'], q[side + 'Forearm'], 0, -d.forearmLength, 0);
    j[side + 'Hip'] = hipPosition(pelvis, q.pelvis, side, d);
    j[side + 'Knee'] = offset(j[side + 'Hip'], q[side + 'Thigh'], 0, -d.thighLength, 0);
    j[side + 'Ankle'] = offset(j[side + 'Knee'], q[side + 'Shin'], 0, -d.shinLength, 0);
    j[side + 'Toe'] = offset(j[side + 'Ankle'], q[side + 'Foot'], 0, -d.ankleHeight * 0.4, d.footLength);
  }
  return j;
}

function aimDown(parent, from, to) {
  const length = Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z);
  const direction = {
    x: (to.x - from.x) / length, y: (to.y - from.y) / length, z: (to.z - from.z) / length,
  };
  const local = rotateVec(conjQuat(parent), direction);
  return mulQuat(parent, quatFromUnitVectors({ x: 0, y: -1, z: 0 }, local));
}

// Clip rotations are local Euler degrees. IK ankle targets, poles and shoe
// angles are in character-facing space. FK ankle angles are relative to the shin.
export function pose3DToSkeleton(pose, profile, extras = {}) {
  const d = profile.dimensions;
  const [x, y, z] = pose.pelvisPos ?? [0, 0.92, 0];
  const pelvis = { x, y, z };
  const rotation = key => eulerDegToQuat(...(pose[key] ?? [0, 0, 0]));
  const q = { pelvis: rotation('pelvisRot') };
  q.chest = mulQuat(q.pelvis, rotation('spineRot'));
  q.head = mulQuat(q.chest, rotation('headRot'));

  for (const side of ['left', 'right']) {
    const arm = mulQuat(q.chest, rotation(side + 'UpperArmRot'));
    const [, twist, tilt] = pose[side + 'WristRot'] ?? [0, 0, 0];
    const bend = pose[side + 'ElbowBend'] ?? 0;
    q[side + 'UpperArm'] = arm;
    // Roll about the bent forearm so pronation never displaces the fist.
    const forearm = mulQuat(arm, eulerDegToQuat(-bend, 0, tilt));
    q[side + 'Forearm'] = twist ? mulQuat(forearm, eulerDegToQuat(0, twist, 0)) : forearm;

    // Ground support for the sweep, wheel and three-point landings.
    // Solve the wrist in facing space, blending into the authored arm.
    const plant = pose[side + 'PalmPlant'];
    if (plant > 0) {
      const sign = side === 'left' ? 1 : -1;
      const chest = offset(pelvis, q.chest, 0, d.spineLength, 0);
      const shoulder = offset(chest, q.chest, sign * d.shoulderHalfSpan, -.02, 0);
      const [x, y, z] = pose[side + 'PalmTarget'];
      // Floor supports flare the elbows. Standing guards can tuck them in
      // or direct a bend independently of the wrist target.
      const [px, py, pz] = pose[side + 'ElbowPole'] ?? [sign, .25, -.55];
      const { mid, end } = solveTwoBoneIK3D(shoulder, { x, y, z },
        d.upperArmLength, d.forearmLength, { x: px, y: py, z: pz });
      const lifted = aimDown(q.chest, shoulder, mid);
      q[side + 'UpperArm'] = slerpQuat(arm, lifted, plant);
      q[side + 'Forearm'] = slerpQuat(q[side + 'Forearm'], aimDown(lifted, mid, end), plant);
    }

    const target = pose[side + 'FootTarget'];
    const shoe = rotation(side + 'FootRot');
    if (target) {
      const pole = pose[side + 'KneePole'];
      const direction = pole
        ? { x: pole[0], y: pole[1], z: pole[2] }
        : rotateVec(q.pelvis, { x: side === 'left' ? 0.15 : -0.15, y: 0.1, z: 1 });
      const hip = hipPosition(pelvis, q.pelvis, side, d);
      const ankle = { x: target[0], y: target[1], z: target[2] };
      const { mid, end } = solveTwoBoneIK3D(hip, ankle, d.thighLength, d.shinLength, direction);
      q[side + 'Thigh'] = aimDown(q.pelvis, hip, mid);
      q[side + 'Shin'] = aimDown(q[side + 'Thigh'], mid, end);
      q[side + 'Foot'] = shoe;
    } else {
      const knee = eulerDegToQuat(pose[side + 'KneeBend'] ?? 0, 0, 0);
      q[side + 'Thigh'] = mulQuat(q.pelvis, rotation(side + 'ThighRot'));
      q[side + 'Shin'] = mulQuat(q[side + 'Thigh'], knee);
      q[side + 'Foot'] = mulQuat(q[side + 'Shin'], shoe);
    }
  }

  return {
    joints: solveJoints(pelvis, q, d),
    orientations: q,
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

function soleHeight(foot, d) {
  const height = z => -rotateVec(foot, { x: 0, y: -d.ankleHeight, z }).y;
  return Math.max(height(-.27 * d.footLength), height(d.footLength));
}

function clearance(pose, side, d) {
  return Math.max(0, pose.joints[side + 'Ankle'].y - soleHeight(pose.orientations[side + 'Foot'], d));
}

// Step out of guard over the planted front shoe. When braking, land the
// swinging foot first, then bring the supporting foot back into stance.
function guardStep(a, b, side, progress, travel, orientations, d) {
  const entering = b.action === 'walk';
  const first = entering ? 'right'
    : clearance(a, 'left', d) > clearance(a, 'right', d) ? 'left' : 'right';
  const moving = side === first;
  const t = entering ? progress : moving ? Math.min(1, progress / .59) : Math.max(0, (progress - .41) / .59);
  const u = t * t * (3 - 2 * t);
  const foot = side + 'Foot';
  orientations[foot] = slerpQuat(a.orientations[foot], b.orientations[foot], u);
  const from = a.joints[side + 'Ankle'], to = b.joints[side + 'Ankle'];
  const z = from.z - travel;
  const reach = Math.hypot(to.x - from.x, to.z - z);
  const liftPhase = entering ? (moving ? t : 0)
    : Math.min(1, Math.max(0, progress * 2 - (moving ? 0 : 1)));
  const lift = Math.min(.06, .14 * reach) * Math.sin(liftPhase * Math.PI) ** 2;
  return {
    x: from.x + (to.x - from.x) * u,
    y: soleHeight(orientations[foot], d) + lift
      + (1 - u) * clearance(a, side, d) + u * clearance(b, side, d),
    z: z + (to.z - z) * u,
  };
}

export function blendSkeletonPoses3D(a, b, alpha, profile, walkTravel = 0, progress = alpha) {
  if (!a) return b;
  if (!b || alpha <= 0) return a;
  if (alpha >= 1) return b;

  const start = a.joints.pelvis, end = b.joints.pelvis;
  const pelvis = {
    x: start.x + (end.x - start.x) * alpha,
    y: start.y + (end.y - start.y) * alpha,
    z: start.z + (end.z - start.z) * alpha,
  };
  const orientations = {};
  for (const name of PHYSICS_BODIES) {
    orientations[name] = slerpQuat(a.orientations[name], b.orientations[name], alpha);
  }

  const d = profile.dimensions;
  let joints = solveJoints(pelvis, orientations, d);
  // The shortest rotation to standing can sweep a shoe through the floor.
  // For walk transitions, solve both feet along their separate step arcs.
  if (['idle', 'walk', 'run'].includes(b.action)) {
    const changingStance = (a.action === 'walk' && b.action === 'idle')
      || (a.action === 'idle' && b.action === 'walk');
    for (const side of ['left', 'right']) {
      const ankle = changingStance ? guardStep(a, b, side, progress, walkTravel, orientations, d)
        : joints[side + 'Ankle'];
      const foot = orientations[side + 'Foot'];
      const floor = ankle.y - soleHeight(foot, d);
      if (!changingStance && floor >= -1e-6) continue;
      const hip = joints[side + 'Hip'], knee = joints[side + 'Knee'];
      const pole = changingStance ? rotateVec(foot, { x: 0, y: 0, z: 1 })
        : { x: knee.x - hip.x, y: knee.y - hip.y, z: knee.z - hip.z };
      const target = { ...ankle, y: ankle.y - Math.min(0, floor) };
      const { mid, end } = solveTwoBoneIK3D(hip, target, d.thighLength, d.shinLength, pole);
      orientations[side + 'Thigh'] = aimDown(orientations.pelvis, hip, mid);
      orientations[side + 'Shin'] = aimDown(orientations[side + 'Thigh'], mid, end);
      joints = solveJoints(pelvis, orientations, d);
    }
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
