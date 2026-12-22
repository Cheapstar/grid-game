import assert from 'node:assert/strict';
import { CharacterAnimator } from '../frontend/src/character/animator.js';
import { strikePoint } from '../frontend/src/character/strike.js';
import { workerCharacter } from '../frontend/src/characters/worker/index.js';

const { profile, moves, clips } = workerCharacter;
const animator = new CharacterAnimator(profile, clips);
const pose = (action, t) => animator.evaluateNominal({ action, t });
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const guard = pose('idle', 0).joints;
const shortcuts = Object.values(moves).filter(m => !m.contextual).map(m => m.key);
assert.ok(shortcuts.every(Boolean));
assert.equal(new Set(shortcuts).size, shortcuts.length);

for (const [action, move] of Object.entries(moves)) {
  if (move.contextual) assert.ok(clips[action].some(([t]) => t === move.eventAt), action + ' keyed interaction');
  if (!move.group) continue;
  const clip = clips[action];
  assert.ok(clip?.length >= 5, action + ' has an authored sequence');
  for (let i = 1; i < clip.length; i++) assert.ok(clip[i][0] > clip[i - 1][0], action);
  for (const t of [0, 1]) {
    const joints = pose(action, t).joints;
    for (const key in guard) assert.ok(distance(guard[key], joints[key]) < 1e-5, action + ' returns to guard');
  }
  if (move.contact) {
    assert.ok(clip.some(([t]) => t === move.contact), action + ' keyed contact');
    const point = strikePoint(move, pose(action, move.contact));
    assert.ok(point.z > .5 && point.y > .04, action + ' reaches forward');
    if (move.flight) assert.ok(move.flight[0] < move.contact && move.contact < move.flight[1]);
  }
  let last;
  for (let frame = 0; frame <= 200; frame++) {
    const j = pose(action, frame / 200).joints;
    for (const side of ['left', 'right']) {
      const knee = j[side + 'Knee'];
      const ankle = j[side + 'Ankle'];
      assert.ok(ankle.y > .075 && j[side + 'Toe'].y > .037, action + ' floor clearance');
      assert.ok(j[side + 'Wrist'].y > .12, action + ' wrist above pavement');
      if (last) assert.ok(distance(knee, last[side + 'Knee']) < .105, action + ' continuous knee pole');
      assert.ok(Math.abs(distance(knee, ankle) - profile.dimensions.shinLength) < 1e-5, action);
      assert.ok(Math.abs(distance(j[side + 'Wrist'], j[side + 'Elbow']) - profile.dimensions.forearmLength) < 1e-5, action);
    }
    last = j;
  }
}

const contact = name => pose(name, moves[name].contact).joints;
assert.ok(contact('bodyCross').rightWrist.y < contact('jab').leftWrist.y - .25);
assert.ok(contact('uppercut').rightWrist.y > contact('uppercut').head.y);
assert.ok(contact('lowSweep').leftAnkle.y < .13);
assert.ok(contact('wheelKick').head.y < contact('wheelKick').pelvis.y);
assert.ok(contact('butterfly').head.z < contact('butterfly').pelvis.z - .4);
assert.ok(contact('splitKick').leftAnkle.z - contact('splitKick').rightAnkle.z > 1.8);
assert.ok(contact('dropKick').rightAnkle.z > .8);
assert.ok(pose('axeKick', .34).joints.leftAnkle.y > contact('axeKick').leftAnkle.y + .5);
assert.ok(pose('slip', .5).joints.head.y < .3);
for (const [name, wrist, from, to] of [['lowSweep', 'rightWrist', .30, .50], ['wheelKick', 'leftWrist', .29, .6]]) {
  const hand = pose(name, from).joints[wrist];
  for (let i = 1; i <= 24; i++) {
    assert.ok(distance(pose(name, from + (to - from) * i / 24).joints[wrist], hand) < .015, name + ' hand support');
  }
}
