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

// Walk from left heel strike through weight acceptance, passing, rise and
// double support. Height and lean repeat per step. The arms take a full
// stride to return and briefly hang at the back of the swing.
const stroll = {
  underHip: .224,
  toeRoll: .37,
  release: .57,
  launchPitch: 34,
  heelPitch: -15,
  hipHeight: [.895, .883, .894, .916, .93, .935, .928, .917, .904, .895],
  forwardLean: [0, 1.5, 2.1, 1.1, 0, -.65, -1.1, -1.05, -.55, -.32],
  arm: [.97, 1, .91, .72, .46, .13, -.25, -.6, -.87, -.985,
    -.96, -.89, -.76, -.58, -.35, -.09, .23, .52, .75, .89],
  swing: [
    [-.435, .237, 45], [-.378, .246, 47], [-.278, .222, 38], [-.135, .18, 24],
    [.035, .138, 11], [.204, .112, -2], [.326, .116, -12], [.38, .11, -18],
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
  // Match support velocity at both ends of the walk's swing. A free
  // spline tangent here makes the heel skate forward on its last frame.
  if (gait === stroll && (k === 0 || k === n)) {
    const h = .0001;
    const edge = support(k === 0 ? release - h : h);
    for (let j = 0; j < 4; j++) {
      if (k === 0) a[j] = c[j] - 2 * step * (b[j] - edge[j]) / h;
      else e[j] = b[j] + 2 * step * (edge[j] - c[j]) / h;
    }
  }
  return b.map((v, axis) => cubic(a[axis], v, c[axis], e[axis], u - k));
}

function legPose(pose, side, gait, t, profile) {
  const d = profile.dimensions, mv = profile.movement;
  const running = gait === sprint;
  const sign = side === 'left' ? 1 : -1;
  const scale = (d.thighLength + d.shinLength) / legLength;
  const distance = tau / (running ? mv.runStrideScale : mv.walkStrideScale);
  const yaw = sign * (running ? 2 : 5);
  const [x, height, z, pitch] = footPath(gait, t, distance, d, scale, yaw);
  const y = Math.max(d.ankleHeight, height);
  // Track a little inside the hip. The swinging foot arcs around the
  // supporting ankle and returns to its line before accepting weight.
  const swing = clamp((t - gait.release) / (1 - gait.release));
  const track = running ? d.hipOffsetX : d.hipOffsetX * .75 + .022 * Math.sin(Math.PI * swing) ** 2;
  pose[side + 'FootTarget'] = [sign * track + x, y, z];
  pose[side + 'FootRot'] = [pitch, yaw, 0];
  pose[side + 'KneePole'] = [sign * (running ? .025 : .057), z - pose.pelvisPos[2], pose.pelvisPos[1] - y];
}

function pelvisHeight(gait, phase, d) {
  const scale = (d.thighLength + d.shinLength) / legLength;
  return d.ankleHeight + scale * (cycle(gait.hipHeight, phase * 2) - ankleHeightAtRest);
}

const phaseOf = stride => ((stride / tau) % 1 + 1) % 1;

export function walk({ stride = 0, turnBank = 0, drive = 0, time = 0 }, profile) {
  const d = profile.dimensions, mv = profile.movement;
  const phase = phaseOf(stride);
  const angle = phase * tau;
  const shift = Math.sin(angle - .13);
  const pelvisYaw = -10 * Math.cos(angle + .21);
  const pelvisRoll = 3.6 * Math.sin(angle + .28) - 3 * turnBank;
  const shoulderYaw = 8.4 * Math.cos(angle - .15) + 5 * turnBank;
  const shoulderRoll = -2.7 * Math.sin(angle - .08) - 8 * turnBank;
  const breath = Math.sin(3.1 * time);
  const lean = mv.walkLean + cycle(stroll.forwardLean, phase * 2) + 4.5 * drive + .55 * breath;
  const pitch = 3 + 1.2 * Math.sin(2 * angle);
  // The pelvis leads the turn of the ribs. Keep the eyes on the horizon
  // as the head looks into a change of direction before the shoulders.
  const pose = {
    pelvisPos: [
      shift * Math.min(.05, d.hipOffsetX * .47),
      pelvisHeight(stroll, phase, d),
      -.011 * Math.sin(2 * angle - .34),
    ],
    pelvisRot: [pitch, pelvisYaw, pelvisRoll],
    spineRot: [lean - pitch, shoulderYaw - pelvisYaw, shoulderRoll - pelvisRoll],
    headRot: [
      mv.walkChin - lean + 1.4 * Math.sin(2 * angle - .72) + .5 * breath,
      17 * turnBank - shoulderYaw + 1.6 * Math.sin(angle),
      -.86 * shoulderRoll,
    ],
    leftHandOpen: true, rightHandOpen: true,
    tiePitch: 4 * Math.sin(2 * angle - .9),
    tieRoll: -12 * Math.cos(angle - .63) - 5 * turnBank,
  };
  for (const side of ['left', 'right']) {
    const sign = side === 'left' ? 1 : -1;
    const t = (phase + (sign < 0 ? .5 : 0)) % 1;
    legPose(pose, side, stroll, t, profile);
    const arm = cycle(stroll.arm, t);
    const trail = cycle(stroll.arm, t + .94);
    // The elbow opens on the way back. The forearm and palm follow the
    // shoulder through its reversal, with a slight offset between sides.
    pose[side + 'UpperArmRot'] = [
      -lean + 7 + mv.walkSwing * arm + sign * (1.3 + .7 * breath),
      -sign * (6 - arm * 5),
      sign * (9 + 2 * arm + 3 * Math.abs(turnBank)),
    ];
    pose[side + 'ElbowBend'] = mv.walkElbow - 9 * trail + 2 * sign;
    pose[side + 'WristRot'] = [0, sign * (-12 + 10 * trail), -sign * (4 - 3 * arm)];
  }
  return pose;
}

export function run({ stride = 0, speed = 0, turnBank = 0 }, profile) {
  const phase = phaseOf(stride);
  const bank = turnBank * 13;
  const lean = cycle(sprint.forwardLean, phase * 2) + 5 * (1 - clamp(speed / profile.movement.runSpeed));
  const swing = Math.cos((phase + .11) * tau);
  const pose = {
    pelvisPos: [0, pelvisHeight(sprint, phase, profile.dimensions), 0],
    pelvisRot: [8, -17 * swing, bank * .4 + 3 * swing],
    spineRot: [lean - 8, 17 * 2.15 * swing, bank * .6 - 6 * swing],
    headRot: [-lean - 3, -17 * 1.15 * swing, -bank * .8],
    leftHandOpen: false, rightHandOpen: false,
    tiePitch: 17 * Math.sin(phase * 2 * tau - .62),
    tieRoll: -32 * swing,
  };
  for (const side of ['left', 'right']) {
    const sign = side === 'left' ? 1 : -1;
    legPose(pose, side, sprint, (phase + (sign < 0 ? .5 : 0)) % 1, profile);
    const arm = sign * swing;
    pose[side + 'UpperArmRot'] = [11 - lean + 76 * arm, sign * 11, sign * (17 + 7 * arm)];
    pose[side + 'ElbowBend'] = 82 - 22 * arm + 7 * sign * Math.sin(phase * tau);
  }
  return pose;
}
