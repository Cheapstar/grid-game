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
  squatHeight: 1.06,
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

export const gravity = 23;

export const DEFAULT_MOVEMENT = Object.freeze({
  // Walk speed and its ramps are in model metres, matching the authored
  // heel-to-heel distance even when the camera foreshortens a step.
  jumpSpeed: 7,
  jumpRecovery: .18,
  walkSpeed: 2.56,
  walkAccel: 26,
  walkDecel: 32,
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
  walkStrideScale: 5.05,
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
