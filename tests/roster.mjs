import assert from 'node:assert/strict';
import { CharacterAnimator } from '../frontend/src/character/animator.js';
import { roster, getCharacter, defaultCharacter } from '../frontend/src/characters/index.js';

assert.equal(roster.length, 12);
assert.equal(defaultCharacter.id, 'worker');
assert.equal(getCharacter('missing'), defaultCharacter);
assert.equal(new Set(roster.map(f => f.name)).size, roster.length);
assert.equal(new Set(roster.map(f => f.portrait.sheet)).size, 4);
assert.equal(new Set(roster.map(f => f.profile.look?.hairdo)).size, roster.length);

for (const fighter of roster) {
  const { id, profile, clips, moves, portrait } = fighter;
  assert.equal(getCharacter(id), fighter);
  assert.ok(portrait.x >= 0 && portrait.y >= 0 &&
    portrait.x + portrait.size <= 1536 && portrait.y + portrait.size <= 1024);
  const animator = new CharacterAnimator(profile, clips);
  const { joints: rest } = animator.evaluateNominal({});
  for (const side of ['left', 'right']) {
    assert.ok(Math.abs(rest[side + 'Ankle'].y - .08) < 1e-5, id + ' planted in guard');
    assert.ok(rest[side + 'Elbow'].y < rest[side + 'Shoulder'].y, id + ' tucked elbow');
  }
  for (const [action, keys] of Object.entries(clips)) {
    if (!Array.isArray(keys)) continue;
    for (const t of [0, .04, .15, moves[action]?.contact ?? .5, .8, .97, 1]) {
      const { joints } = animator.evaluateNominal({ action, t });
      for (const [key, { x, y, z }] of Object.entries(joints)) {
        assert.ok(Number.isFinite(x + y + z), [id, action, t, key].join(' '));
        if (moves[action]?.group && (t === 0 || t === 1)) {
          const start = rest[key];
          assert.ok(Math.hypot(x-start.x, y-start.y, z-start.z) < 1e-5,
            [id, action, t, key, 'matches guard'].join(' '));
        }
      }
    }
  }
}
