// Offline feasibility checks for the proposal in solana-blitz-v11.md.
// Playback uses the current game. The draw and bids are offline models.
import assert from 'node:assert/strict';
import RAPIER from '@dimforge/rapier3d-compat';
import { Game, dt } from '../frontend/src/game.js';

// Each of the three distinct crates should have the same chance at every color.
const colors = [0, 1, 2, 3, 4, 5];
const boards = [];
for (const low of colors) {
  for (const upper of colors) {
    for (const right of colors) {
      const board = [low, upper, right];
      if (new Set(board).size === 3) boards.push(board);
    }
  }
}
assert.equal(boards.length, 120);
const counts = boards.map(() => 0);
for (let byte = 0; byte < 256; byte++) {
  if (byte < 240) counts[byte % boards.length]++;
}
assert.ok(counts.every(count => count === 2));
for (const slot of [0, 1, 2]) {
  for (const color of colors) {
    assert.equal(boards.filter(board => board[slot] === color).length, 20);
  }
}
console.log('Balanced draw across', boards.length, 'ordered boards');

const orders = ['123', '132', '213', '231', '312', '321'];
const wins = (a, b) => [...a].filter((rank, i) => rank > b[i]).length;
const outcomes = new Map();
const counter = { 1: '2', 2: '3', 3: '1' };
let totalWins = 0;
for (const a of orders) {
  for (const b of orders) {
    const pair = [wins(a, b), wins(b, a)].join('–');
    outcomes.set(pair, (outcomes.get(pair) ?? 0) + 1);
    totalWins += wins(b, a);
  }
  const reply = [...a].map(rank => counter[rank]).join('');
  assert.ok(orders.includes(reply));
  assert.equal(wins(reply, a), 2);
}
assert.equal(totalWins, orders.length ** 2);
console.log('Outcomes (A–B)', Object.fromEntries(outcomes));
console.log('Mean B wins with uniform independent orders', totalWins / orders.length ** 2);
console.log('B wins with the counter to each visible A order', 2);

await RAPIER.init();
const game = new Game(() => {});
try {
  for (const finisher of ['stamp', 'special']) {
    const moves = { 1: 'punch', 2: 'kick', 3: finisher };
    for (const order of orders) {
      game.reset();
      let frames = 0;
      for (const rank of order) {
        const before = game.hits;
        game.trigger(moves[rank]);
        assert.equal(game.move?.name, moves[rank]);
        while (game.move && frames * dt < 6) {
          game.step();
          frames++;
        }
        assert.ok(!game.move, 'playback exceeded six seconds');
        assert.equal(game.hits, before + 1, 'expected one hit per move');
      }
      console.log(finisher, order, game.hits, 'hits', frames, 'ticks', (frames * dt).toFixed(3), 's');
    }
  }
} finally {
  game.world.free();
}
