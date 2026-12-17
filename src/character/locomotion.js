// One revolution of stride is two steps. In the bottom row of
// running_reference.png, the heel folds up before the knee drives through.
// Sample a periodic cubic so velocity carries across the drawing boundaries.
function cycle(values, phase) {
  const n = values.length;
  const frame = (phase % 1) * n;
  const i = Math.floor(frame);
  const u = frame - i;
  const a = values[(i + n - 1) % n], b = values[i];
  const c = values[(i + 1) % n], d = values[(i + 2) % n];
  return b + 0.5 * u * (c - a + u * (2 * a - 5 * b + 4 * c - d + u * (3 * (b - c) + d - a)));
}

// Phase 0 is touchdown. The first third rolls from heel to toe.
// The trailing leg then tucks high and passes under the body in flight.
const ankleZ = [0.29, 0.09, -0.11, -0.36, -0.55, -0.555, -0.325, 0.015, 0.27, 0.49];
const ankleY = [0.09, 0.08, 0.08, 0.17, 0.375, 0.59, 0.645, 0.57, 0.405, 0.205];
const shoePitch = [-9, 0, 0, 24, 58, 83, 76, 51, 26, -9];
const hipHeight = [0.86, 0.79, 0.805, 0.873, 0.922];
const forwardLean = [27, 34, 36, 32, 26];

export function run({ stride, speed, turnBank }, profile) {
  const phase = stride / (2 * Math.PI);
  const drive = Math.max(0.4, Math.min(1, speed / profile.movement.runSpeed));
  const bank = turnBank * 13;
  const lean = cycle(forwardLean, phase * 2) + (1 - drive) * 5;
  const swing = Math.cos((phase + 0.035) * 2 * Math.PI);
  const pose = {
    pelvisPos: [0, cycle(hipHeight, phase * 2), 0],
    pelvisRot: [8, -13 * swing, bank * 0.4 + 3 * swing],
    spineRot: [lean - 8, 33 * swing, bank * 0.6 - 5 * swing],
    headRot: [-lean - 3, -18 * swing, -bank * 0.8],
    tiePitch: 8 * Math.sin(phase * 4 * Math.PI),
    tieRoll: -23 * swing,
  };

  for (const side of ['left', 'right']) {
    const sign = side === 'left' ? 1 : -1;
    const t = side === 'left' ? phase : phase + 0.5;
    const pitch = cycle(shoePitch, t);
    const toe = Math.max(0, Math.sin(pitch * Math.PI / 180));
    const y = Math.max(0.08 + toe * 0.21, cycle(ankleY, t));
    pose[side + 'FootTarget'] = [sign * 0.093, y, cycle(ankleZ, t)];
    pose[side + 'FootRot'] = [pitch, sign * 3, 0];
    // Aim down on the heel fold to keep the knee in the sagittal plane.
    pose[side + 'KneePole'] = [sign * 0.025, pose[side + 'FootTarget'][2], pose.pelvisPos[1] - y];

    // Opposite shoulder drives forward. Open the elbow on the backswing
    // and fold the forearm up alongside the face on the return.
    const arm = sign * swing;
    pose[side + 'UpperArmRot'] = [-lean + 8 + arm * 57, sign * 11, sign * (14 + 5 * arm)];
    pose[side + 'ElbowBend'] = 77 - arm * 25;
  }
  return pose;
}

export function walk({ stride, speed, turnBank }, profile) {
  const amount = Math.max(0.3, Math.min(0.65, speed / profile.movement.walkSpeed * 0.55));
  const swing = Math.sin(stride);
  const bank = turnBank * 14;
  const pose = {
    pelvisPos: [0, 0.861 + 0.024 * Math.cos(2 * stride), 0],
    pelvisRot: [3, -5 * swing, bank * 0.5],
    spineRot: [6, 13 * swing, bank * 0.5],
    headRot: [-12, -7 * swing, -bank * 0.6],
    leftHandOpen: true,
    tiePitch: 0, tieRoll: 0,
  };
  for (const side of ['left', 'right']) {
    const sign = side === 'left' ? 1 : -1;
    const lift = Math.max(0, sign * Math.cos(stride));
    const z = (0.217 + 0.19 * amount) * sign * swing;
    pose[side + 'FootTarget'] = [sign * 0.105, 0.08 + 0.16 * lift, z - 0.06 * lift];
    pose[side + 'FootRot'] = [lift * 26 - 24 * Math.max(0, z), sign * 6, 0];
    pose[side + 'UpperArmRot'] = [-32 + sign * 23 * swing, -sign * 12, sign * 12];
    pose[side + 'ElbowBend'] = 78 - sign * 15 * swing;
  }
  return pose;
}
