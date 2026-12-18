// One revolution is two steps. Both gaits start at left heel strike, so changing
// speed keeps the supporting foot. The controller advances phase by distance.
const tau = 2 * Math.PI;
const radians = Math.PI / 180;
const clamp = x => Math.max(0, Math.min(1, x));
// The keys use a 0.85 m leg and an ankle 0.08 m above the sole.
const legLength = 0.85;
const ankleHeightAtRest = 0.08;

// Uniform cubic interpolation carries velocity through the key poses.
function cubic(a, b, c, d, u) {
  return b + 0.5 * u * (c - a + u * (2 * a - 5 * b + 4 * c - d + u * (3 * (b - c) + d - a)));
}

function cycle(values, phase) {
  const n = values.length;
  const f = (phase % 1) * n;
  const i = Math.floor(f);
  return cubic(values[(i + n - 1) % n], values[i], values[(i + 1) % n], values[(i + 2) % n], f - i);
}

// Sprint sheet: heel contact, compression, passing knee, suspended split.
// Swing keys are 5% of a cycle apart, from toe-off to the next heel
// strike [forward, height, pitch°].
const sprint = {
  underHip: 0.081,
  toeRoll: 0.155,
  release: 0.30,
  launchPitch: 30,
  heelPitch: -8,
  hipHeight: [0.86, 0.771, 0.706, 0.735, 0.816, 0.87, 0.92, 0.971, 0.99, 0.943],
  forwardLean: [31, 37, 44, 43, 37, 32, 28, 25, 24, 27],
  swing: [
    [-0.59, 0.30, 47], [-0.665, 0.402, 67], [-0.66, 0.545, 88],
    [-0.59, 0.68, 97], [-0.49, 0.71, 93], [-0.37, 0.615, 84],
    [-0.205, 0.448, 73], [-0.06, 0.455, 64], [0.058, 0.515, 57],
    [0.19, 0.584, 42], [0.396, 0.601, 22], [0.584, 0.423, -10], [0.35, 0.204, -15],
  ],
};

const stroll = {
  underHip: 0.22,
  toeRoll: 0.40,
  release: 0.55,
  launchPitch: 22,
  heelPitch: -12,
  hipHeight: [0.856, 0.842, 0.85, 0.87, 0.889, 0.898, 0.891, 0.884, 0.878, 0.868],
  forwardLean: [9, 12, 11, 8, 8],
  swing: [
    [-0.433, 0.222, 35], [-0.352, 0.25, 40], [-0.24, 0.245, 32], [-0.113, 0.218, 21],
    [0.05, 0.181, 12], [0.207, 0.159, 1], [0.32, 0.14, -10], [0.37, 0.12, -15],
  ],
};

function footPath(gait, phase, distance, d, scale, yaw) {
  const { ankleHeight, footLength } = d;
  const { toeRoll, release, launchPitch, heelPitch } = gait;
  // Subtract the exact character travel during support. Roll the ankle about
  // the heel or toe so a pitched shoe cannot drag its tip along the ground.
  function support(t) {
    const settling = Math.max(0, 1 - t / 0.08);
    const roll = clamp((t - toeRoll) / (release - toeRoll));
    const pitch = heelPitch * settling ** 2 + launchPitch * roll ** 1.5;
    const s = Math.sin(pitch * radians), c = Math.cos(pitch * radians);
    const pivot = pitch < 0 ? -footLength * 0.27 : footLength;
    const shift = pivot * (1 - c) + ankleHeight * s;
    const z = (gait.underHip - t) * distance + shift * Math.cos(yaw * radians);
    return [shift * Math.sin(yaw * radians), ankleHeight * c + pivot * s, z, pitch];
  }
  if (phase <= release) return support(phase);
  const n = gait.swing.length;
  const step = (1 - release) / (n + 1);
  const u = (phase - release) / step;
  const k = Math.min(n, Math.floor(u));
  function key(i) {
    if (i <= 0) return support(release + i * step);
    if (i > n) return support((i - n - 1) * step);
    const [z, y, pitch] = gait.swing[i - 1];
    return [0, ankleHeight + (y - ankleHeightAtRest) * scale, z * scale, pitch];
  }
  const a = key(k - 1), b = key(k), c = key(k + 1), e = key(k + 2);
  return b.map((v, axis) => cubic(a[axis], v, c[axis], e[axis], u - k));
}

function gaitPose(gait, { stride = 0, speed = 0, turnBank = 0 }, profile) {
  const d = profile.dimensions, mv = profile.movement;
  const running = gait === sprint;
  const phase = ((stride / tau) % 1 + 1) % 1;
  const distance = tau / (running ? mv.runStrideScale : mv.walkStrideScale);
  const scale = (d.thighLength + d.shinLength) / legLength;
  const bank = turnBank * 13;
  const lean = cycle(gait.forwardLean, phase * 2) + (running ? 5 * (1 - clamp(speed / mv.runSpeed)) : 0);
  // Lead the leg with the opposite arm and counter-rotate the rib cage.
  const swing = Math.cos((phase + (running ? 0.11 : 0.025)) * tau);
  const hipPitch = running ? 8 : 3;
  const twist = running ? 17 : 7;
  const pose = {
    pelvisPos: [0, d.ankleHeight + scale * (cycle(gait.hipHeight, phase * 2) - ankleHeightAtRest), 0],
    pelvisRot: [hipPitch, -twist * swing, bank * 0.4 + 3 * swing],
    spineRot: [lean - hipPitch, twist * 2.15 * swing, bank * 0.6 - 6 * swing],
    headRot: [-lean - 3, -twist * 1.15 * swing, -bank * 0.8],
    leftHandOpen: !running,
    rightHandOpen: !running,
    tiePitch: (running ? 17 : 3) * Math.sin(phase * 2 * tau - (running ? .62 : 0)),
    tieRoll: -(running ? 32 : 10) * swing,
  };
  for (const side of ['left', 'right']) {
    const sign = side === 'left' ? 1 : -1;
    const t = (phase + (sign < 0 ? 0.5 : 0)) % 1;
    const yaw = sign * (running ? 2 : 6);
    const [x, height, z, pitch] = footPath(gait, t, distance, d, scale, yaw);
    const y = Math.max(d.ankleHeight, height);
    pose[side + 'FootTarget'] = [sign * d.hipOffsetX + x, y, z];
    pose[side + 'FootRot'] = [pitch, yaw, 0];
    // Sagittal pole follows the ankle back through the heel fold.
    pose[side + 'KneePole'] = [sign * 0.025, z, pose.pelvisPos[1] - y];
    const arm = sign * swing;
    if (running) {
      pose[side + 'UpperArmRot'] = [11 - lean + 76 * arm, sign * 11, sign * (17 + 7 * arm)];
      pose[side + 'ElbowBend'] = 82 - 22 * arm + 7 * sign * Math.sin(phase * tau);
    } else {
      pose[side + 'UpperArmRot'] = [-lean + 29 * arm, sign * 5, sign * 12];
      pose[side + 'ElbowBend'] = 36 - 13 * arm;
    }
  }
  return pose;
}

export const run = (state, profile) => gaitPose(sprint, state, profile);
export const walk = (state, profile) => gaitPose(stroll, state, profile);
