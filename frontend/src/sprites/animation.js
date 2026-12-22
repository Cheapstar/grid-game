// Facing zero looks downstage. The actor camera is 45 degrees from +Z.
export const turn = Math.PI * 2;
export const yawFor = facing => (facing + 1) * turn / 8;
export const facingFor = yaw => (Math.round(yaw * 8 / turn - 1) % 8 + 8) % 8;
export const idleSeconds = 2;
export const atlasBudget = 96 * 1024 * 1024;

export const hasWardrobeVariant = kind => ['backpack','tie','shoe'].includes(kind);

export function animationState(f) {
  const moving = f.mode === 'walk' || f.mode === 'run';
  const loop = moving || f.mode === 'idle';
  const state = f.mode==='squat' && f.held ? 'Carry' : loop && (f.held ? 'Carry' : f.player.slump ? 'Slump' : '');
  const action = (f.move?.clip || f.mode) + (state || '');
  const phase = moving ? (f.stride / turn) % 1 : loop ? (f.time / idleSeconds) % 1 : f.t;
  const removed = f.gear && (f.gear.state !== 'equipped' || f.move?.gear === f.gear.kind);
  const variant = hasWardrobeVariant(f.gear?.kind) && (f.gear.kind === 'backpack' ? !removed : removed);
  return {action, variant, phase, facing:facingFor(f.displayYaw)};
}

export function frameAt(clip, state) {
  const track = clip.directions[state.facing];
  return track.findLast(frame => frame.t <= state.phase + 1e-8) ?? track[0];
}

export function moveDefinitions(moves) {
  const result = {...moves};
  for (const move of Object.values(moves)) {
    if (move.followUp) result[move.followUp.clip] = {...move, ...move.followUp};
  }
  return result;
}
