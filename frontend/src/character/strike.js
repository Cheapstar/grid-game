import { rotateVec } from './rig.js';

// The same point drives the approach, contact test and drawn impact. Local
// space is in metres before the character is turned toward the opponent.
export function strikePoint(move, pose) {
  const { strikeHand, strikeFoot, heelFirst } = move;
  const j = pose.joints;
  if (move.body) {
    const p = j[move.body];
    return { ...p, z: p.z + .16 };
  }
  if (strikeHand) {
    const wrist = j[strikeHand + 'Wrist'];
    const knuckle = rotateVec(pose.orientations[strikeHand + 'Forearm'], {
      x: 0, y: -0.096 * pose[strikeHand + 'HandScale'], z: 0,
    });
    return { x: wrist.x + knuckle.x, y: wrist.y + knuckle.y, z: wrist.z + knuckle.z + (move.reach ?? 0) };
  }
  if (strikeFoot) {
    const heel = j[strikeFoot + 'Ankle'];
    if (heelFirst) return heel;
    const toe = j[strikeFoot + 'Toe'];
    return { x: (heel.x + toe.x) / 2, y: (heel.y + toe.y) / 2, z: (heel.z + toe.z) / 2 };
  }
  return null;
}
