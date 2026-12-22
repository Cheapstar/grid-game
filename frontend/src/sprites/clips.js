import { DEFAULT_DIMENSIONS, DEFAULT_MOVEMENT, DEFAULT_RAGDOLL_TUNING } from '../character/profile.js';

// Keep only the data the capsule controller and fallback drawing need.
export function createProfile({id, name, moves, palette, movement, dimensions}) {
  const {capsuleHeight,capsuleLowHeight,squatHeight,capsuleRadius,ankleHeight} = {...DEFAULT_DIMENSIONS,...dimensions};
  return {id, name, moves, palette, movement:{...DEFAULT_MOVEMENT,...movement},
    ragdoll:DEFAULT_RAGDOLL_TUNING, dimensions:{capsuleHeight,capsuleLowHeight,squatHeight,capsuleRadius,ankleHeight}};
}

// Preserve the controller's miss branch without importing authored keyframes.
export const workerClips = {};
export function stance() {}
export function movesFrom() { return {}; }
export function customize(clips, name, skill, time, amateur) {
  if (amateur && !skill.projectile) clips[name + 'Miss'] = true;
}
