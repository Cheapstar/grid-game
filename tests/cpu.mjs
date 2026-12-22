// No renderer, browser, network, images or asset generation.
import RAPIER from '@dimforge/rapier3d-compat';
import {Game} from '../frontend/src/game.js';

await RAPIER.init();
for (const scripted of [true,false]) {
  const game = new Game(undefined, undefined, {mode:'solo', bots:true, seed:1, size:3});
  try {
    game.match.phase = 'fight';
    game.match.time = 90;
    if (scripted) {
      // Same commands, no knockdowns or AI feedback changing the workload.
      game.cpu = f=>{
        f.keys.clear();
        f.keys.add(game.clock % 2 < 1 ? 'KeyD' : 'KeyA');
        if (f.id % 2) f.keys.add('ShiftLeft');
      };
    }
    for (let i=0; i<120; i++) game.step();
    const times = [];
    for (let i=0; i<600; i++) {
      const start = performance.now();
      game.step();
      times.push(performance.now() - start);
    }
    times.sort((a,b) => a-b);
    console.log({mode:process.execArgv.includes('--conditions=sprites') ? 'sprites' : 'live',
      scripted,medianMs:times[300], p95Ms:times[570], score:game.match.score,
      positions:game.fighters.map(f=>[f.pos.x.toFixed(3),f.pos.z.toFixed(3)])});
  } finally {
    game.dispose();
  }
}
