import assert from 'node:assert/strict';
import { CharacterAnimator } from '../frontend/src/character/animator.js';
import { rotateVec } from '../frontend/src/character/rig.js';
import { roster } from '../frontend/src/characters/index.js';
import { workerCharacter } from '../frontend/src/characters/worker/index.js';

const { profile, clips } = workerCharacter;
const { dimensions: d, movement } = profile;
const animator = new CharacterAnimator(profile, clips);
const sample = (action, phase, turnBank = 0) => animator.evaluateNominal({
  action, stride: phase * 2 * Math.PI, speed: movement[action + 'Speed'], turnBank,
});
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

for (const [action, release] of [['walk', 0.57], ['run', 0.30]]) {
  const travel = 2 * Math.PI / movement[action + 'StrideScale'];
  for (const side of ['left', 'right']) {
    // In world space the heel stays put while the shoe settles. The toe
    // stays put from flat contact through the end of the push.
    const touchdown = side === 'left' ? 0 : 0.5;
    for (const [start, end, pivot] of [[0, 0.08, -0.27], [0.08, release, 1]]) {
      let planted;
      for (let i = 0; i <= 32; i++) {
        const t = start + (end - start) * i / 32;
        const { joints, orientations } = sample(action, touchdown + t);
        const ankle = joints[side + 'Ankle'];
        const sole = rotateVec(orientations[side + 'Foot'], {
          x: 0, y: -d.ankleHeight, z: pivot * d.footLength,
        });
        const point = { x: ankle.x + sole.x, y: ankle.y + sole.y, z: ankle.z + sole.z + t * travel };
        planted ??= point;
        assert.ok(Math.abs(point.y) < 1e-5, action + ' sole meets floor');
        assert.ok(distance(point, planted) < 1e-5, action + ' foot stays planted');
      }
    }
  }
  // The heel fold must remain possible with the same knee limit as the ragdoll.
  const a = d.thighLength, b = d.shinLength;
  const minReach = Math.sqrt(a * a + b * b + 2 * a * b * Math.cos(profile.joints.leftKnee.max));
  for (const bank of [-1, 0, 1]) {
    for (let frame = 0; frame < 200; frame++) {
      const { leftHip, leftAnkle } = sample(action, frame / 200, bank).joints;
      assert.ok(distance(leftHip, leftAnkle) >= minReach, action + ' knee flexion');
    }
  }
}

const push = sample('run', 0.30).joints;
assert.ok(distance(push.leftHip, push.leftAnkle) > (d.thighLength + d.shinLength) * 0.97);
assert.ok(push.rightKnee.y > push.rightHip.y, 'the opposite knee drives up on push-off');


for (const fighter of roster) {
  const rig = new CharacterAnimator(fighter.profile, fighter.clips);
  const step = phase => rig.evaluateNominal({
    action: 'walk', stride: phase * Math.PI * 2, speed: fighter.profile.movement.walkSpeed,
  }).joints;
  for(let i=0;i<32;i++){
    const j=step(i/32);
    assert.ok(j.pelvis.y<.86, fighter.id+' stays low');
    for(const side of ['left','right']){
      const fist=j[side+'Wrist'];
      assert.ok(fist.y>j.chest.y && fist.z>j.chest.z+.1, fighter.id+' keeps guard up');
    }
    assert.ok(j.leftWrist.z>j.rightWrist.z, fighter.id+' holds the lead hand forward');
  }
  assert.ok(step(.25).pelvis.x - step(.75).pelvis.x > .05, fighter.id + ' transfers weight');
  assert.ok(step(.75).leftAnkle.y > .15 && step(.25).rightAnkle.y > .15, fighter.id + ' clears ground');
}
