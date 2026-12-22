import assert from 'node:assert/strict';
import RAPIER from '@dimforge/rapier3d-compat';
import { Game } from '../frontend/src/game.js';
import { roster } from '../frontend/src/characters/index.js';
import { animationState } from '../frontend/src/sprites/animation.js';

await RAPIER.init();
for (const source of roster) {
  const game = new Game(undefined,source);
  try {
    assert.equal(game.rigStats.boneCount,0);
    game.trigger('punch');
    const contact = game.move.contact;
    while (!game.move.struck) game.step();
    assert.equal(game.hits,1,source.id+' contact');
    assert.equal(animationState(game).phase,contact);
    game.step();
    assert.equal(animationState(game).phase,contact,'hit stop');
    game.triggerImpact();
    assert.equal(game.ragdoll,true);
    for (let i=0;i<120;i++) game.step();
    assert.equal(game.ragdoll,false);
    assert.equal(game.world.bodies.len(),1);
    game.triggerImpact();
    game.reset();
    assert.equal(game.world.bodies.len(),1);
  } finally {
    game.dispose();
  }
}
const match = new Game(undefined,undefined,{mode:'local',size:3,seed:1});
try {
  match.match.phase = 'fight';
  match.match.time = 90;
  match.attack(match,0);
  let miss = false;
  for (let i=0;i<90;i++) {
    match.step();
    if (animationState(match).action==='skill0Miss') miss = true;
    for (const f of match.fighters) {
      for (const {point} of f.move?.trail ?? []) assert.ok(Number.isFinite(point.x+point.y+point.z));
    }
  }
  assert.ok(miss);
} finally {
  match.dispose();
}
