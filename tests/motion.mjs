import assert from 'node:assert/strict';
import { solveTwoBoneIK3D } from '../frontend/src/character/rig.js';
import { CharacterAnimator } from '../frontend/src/character/animator.js';
import { workerCharacter } from '../frontend/src/characters/worker/index.js';

const { profile, moves, clips } = workerCharacter;
const animator = new CharacterAnimator(profile, clips);
const sample = (action, t) => animator.evaluateNominal({
  action, t, stride: t * 2 * Math.PI, speed: profile.movement.runSpeed,
}).joints;
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const near = (a, b, tolerance = 1e-5) => assert.ok(Math.abs(a - b) < tolerance, `${a} vs ${b}`);

const origin = { x: 0, y: 0, z: 0 };
const forward = { x: 0, y: 0, z: 1 };
const straight = solveTwoBoneIK3D(origin, forward, 0.43, 0.42, forward);
near(distance(origin, straight.mid), 0.43);
near(distance(straight.mid, straight.end), 0.42);

for (const action of ['run', 'kick', 'hookKick']) {
  let previous;
  for (let frame = 0; frame <= 200; frame++) {
    const pose = sample(action, frame / 200);
    for (const side of ['left', 'right']) {
      const hip = pose[side + 'Hip'], knee = pose[side + 'Knee'], ankle = pose[side + 'Ankle'];
      near(distance(hip, knee), profile.dimensions.thighLength);
      near(distance(knee, ankle), profile.dimensions.shinLength);
      assert.ok(ankle.y >= 0.079 && pose[side + 'Toe'].y > 0.04, action + ' shoe above ground');
      if (previous) assert.ok(distance(previous[side + 'Knee'], knee) < 0.1, action + ' knee continuity');
    }
    previous = pose;
  }
  const start = sample(action, 0);
  for (const key in start) near(distance(start[key], previous[key]), 0);
}

const chamber = sample('kick', 0.23);
assert.ok(chamber.leftKnee.y > 1.18 && chamber.leftAnkle.z < 0.4);
for (const [action, contact, leg, support] of [
  ['kick', moves.kick.contact, 'left', 'right'],
  ['hookKick', moves.kick.followUp.contact, 'right', 'left'],
]) {
  const pose = sample(action, contact);
  const heel = pose[leg + 'Ankle'];
  assert.ok(heel.z > 0.85 && heel.y > 1.35, action + ' extends toward bag at contact');
  assert.ok(distance(pose[leg + 'Hip'], heel) > 0.83, action + ' straightens at contact');
  const plant = pose[support + 'Ankle'];
  near(plant.y, 0.08);
  for (const time of [0.23, 0.33, 0.48, 0.6]) {
    near(distance(sample(action, time)[support + 'Ankle'], plant), 0);
  }
}

const landing = sample('run', 0);
assert.ok(landing.rightAnkle.y > 0.5 && landing.leftAnkle.y < 0.1, 'trailing heel folds');
assert.ok(landing.rightWrist.z > landing.leftWrist.z, 'arms oppose leading foot');
const flight = sample('run', 0.4);
assert.ok(flight.leftToe.y > 0.15 && flight.rightToe.y > 0.15, 'both feet leave the ground');
assert.ok(flight.rightAnkle.z - flight.leftAnkle.z > 1, 'split stride');
assert.ok(flight.pelvis.y - sample('run', 0.1).pelvis.y > 0.1, 'compression and rebound');
for (let frame = 0; frame < 20; frame++) {
  const t = frame / 40;
  const a = sample('run', t), b = sample('run', t + 0.5);
  near(a.leftAnkle.y, b.rightAnkle.y);
  near(a.leftAnkle.z, b.rightAnkle.z);
}
