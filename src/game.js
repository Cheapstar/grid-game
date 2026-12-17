import RAPIER from '@dimforge/rapier3d-compat';
import { COLLISION_GROUPS, interactionGroups } from './character/rig.js';
import { CharacterController } from './character/controller.js';
import { defaultCharacter } from './characters/index.js';

export const dt = 1 / 60;
export const px = 80;
export const elevation = Math.sqrt(5) / 3;
export const start = { x: 754, y: 525 };
const root = Math.SQRT1_2;
const gravity = 23;
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

export function project({ x, y = 0, z }) {
  return {
    x: start.x + (x - z) * px * root,
    y: start.y + ((x + z) * root * 2 / 3 - y * elevation) * px,
  };
}

export function ground(x, y) {
  const u = (x - start.x) * root / px;
  const v = (y - start.y) * 1.5 * root / px;
  return { x: v + u, z: v - u };
}

export const bag = ground(903, 525);
export const ledges = [
  { ...ground(592, 622), w: 1.42, d: 1.42, h: 0.83 },
  { ...ground(507, 565), w: 1.42, d: 1.42, h: 1.66 },
  { ...ground(1216, 598), w: 1.58, d: 1.48, h: 1.05 },
];
const boundary = [
  [246, 406], [388, 289], [547, 393], [606, 365], [541, 292],
  [605, 227], [1083, 493], [1110, 545], [1184, 545],
  [1375, 406], [1440, 476], [1158, 799], [1053, 787],
  [963, 747], [775, 814], [598, 788], [354, 555],
].map(([x, y]) => ground(x, y));

export const moves = defaultCharacter.moves;
export const cooldown = defaultCharacter.profile.movement.cooldown;
export const footprint = (p, o, padding = 0) =>
  Math.abs(p.x - o.x) < o.w / 2 + padding && Math.abs(p.z - o.z) < o.d / 2 + padding;

const WORLD_GROUPS = interactionGroups(COLLISION_GROUPS.WORLD, 0xffff);

function createStreet(world) {
  const box = (x, z, w, d, h, top) => world.createCollider(
    RAPIER.ColliderDesc.cuboid(w / 2, h / 2, d / 2)
      .setTranslation(x, top - h / 2, z)
      .setCollisionGroups(WORLD_GROUPS)
      .setSolverGroups(WORLD_GROUPS),
  );
  box(0, 0, 30, 30, 1, 0);
  ledges.forEach(o => box(o.x, o.z, o.w, o.d, o.h, o.h));
  world.createCollider(
    RAPIER.ColliderDesc.cylinder(0.88, 0.33)
      .setTranslation(bag.x, 0.88, bag.z)
      .setCollisionGroups(WORLD_GROUPS)
      .setSolverGroups(WORLD_GROUPS),
  );
  boundary.forEach((p, i) => {
    const q = boundary[(i + 1) % boundary.length];
    const angle = -Math.atan2(q.z - p.z, q.x - p.x) / 2;
    const wall = box((p.x + q.x) / 2, (p.z + q.z) / 2, distance(p, q) + 0.05, 0.08, 6, 6);
    wall.setRotation({ x: 0, y: Math.sin(angle), z: 0, w: Math.cos(angle) });
  });
}

const arena = {
  px,
  project,
  findPlatform(pos) {
    return ledges.find(o => footprint(pos, o, 0.18) && pos.y > o.h - 0.1);
  },
  findNextLedge(pos, currentPlatform, maxReach) {
    return ledges
      .filter(o => o.h > pos.y + 0.2 && o.h < pos.y + 1.25)
      .filter(o => !currentPlatform || distance(pos, o) < maxReach)
      .sort((a, b) => distance(a, pos) - distance(b, pos))[0];
  },
  findDescent(current) {
    if (!current) return null;
    const lower = ledges.find(o => o.h < current.h && distance(o, current) < 2);
    if (lower) return lower;
    return [[1, 0], [-1, 0], [0, 1], [0, -1]]
      .map(([x, z]) => ({
        x: current.x + x * (current.w / 2 + 0.65),
        z: current.z + z * (current.d / 2 + 0.65),
        h: 0,
      }))
      .filter(p => !ledges.some(o => footprint(p, o, 0.34)) && distance(p, bag) > 0.8)
      .sort((a, b) => distance(a, { x: 0, z: 0 }) - distance(b, { x: 0, z: 0 }))[0];
  },
  findBraceSpot(pos, dir, name) {
    const dx = bag.x - pos.x;
    const dz = bag.z - pos.z;
    const dist = Math.hypot(dx, dz);
    const maxRange = name === 'special' ? 4.8 : 2.15;
    const p = project(pos);
    const b = project(bag);
    const screenDy = Math.abs(b.y - p.y);
    if (dist <= maxRange && screenDy < (name === 'special' ? 90 : 72)) {
      const yaw = Math.atan2(dx, dz);
      const nx = dx / (dist || 1);
      const nz = dz / (dist || 1);
      // Close the gap during the kick load so the extended shoe meets the bag.
      const idealDist = name === 'kick' ? 1.51 : 1.42;
      const brace = dist < idealDist || name === 'stamp' || name === 'kick'
        ? { x: bag.x - nx * idealDist, z: bag.z - nz * idealDist }
        : null;
      return { yaw, brace };
    }
    return null;
  },
  checkStrike(pos, dir, name, yaw = 0) {
    const special = name === 'special';
    const dx = bag.x - pos.x;
    const dz = bag.z - pos.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 0.05 || dist > (special ? 5.1 : 2.25) || pos.y > 0.35) return false;
    const align = (dx / dist) * Math.sin(yaw) + (dz / dist) * Math.cos(yaw);
    if (name === 'kick') return dist < 1.63 && align > 0.94;
    return align > 0.35;
  },
};

export class Game {
  constructor(effect, character = defaultCharacter) {
    this.effect = effect;
    this.character = character;
    this.world = new RAPIER.World({ x: 0, y: -gravity, z: 0 });
    this.world.timestep = dt;
    createStreet(this.world);
    this.player = new CharacterController(this.world, character, arena, effect);
  }

  get keys() { return this.player.keys; }
  get pos() { return this.player.pos; }
  get grounded() { return this.player.grounded; }
  get vy() { return this.player.vy; }
  get stride() { return this.player.stride; }
  get dir() { return this.player.dir; }
  get yaw() { return this.player.yaw; }
  get displayYaw() { return this.player.displayYaw; }
  get back() { return this.player.back; }
  get time() { return this.player.time; }
  get mode() { return this.player.mode; }
  get move() { return this.player.move; }
  get t() { return this.player.t; }
  get hit() { return this.player.hit; }
  get hits() { return this.player.hits; }
  get freeze() { return this.player.freeze; }
  get power() { return this.player.power; }
  get impactDir() { return this.player.impactDir; }
  get impactMove() { return this.player.impactMove; }
  get kickContact() { return this.player.kickContact; }
  get recharge() { return this.player.recharge; }
  get landing() { return this.player.landing; }
  get hint() { return this.player.hint; }
  get hintTime() { return this.player.hintTime; }
  get highlighter() { return this.player.highlighter; }
  get platform() { return this.player.platform; }
  get nextLedge() { return this.player.nextLedge; }
  get skeleton() { return this.player.skeleton; }
  get ragdoll() { return this.player.ragdoll; }
  get recovering() { return this.player.recovering; }
  get rigStats() { return this.player.rigStats; }

  reset() {
    this.player.reset();
  }

  inform(text, ledge = null) {
    this.player.inform(text, ledge);
  }

  trigger(name) {
    this.player.trigger(name);
  }

  triggerImpact(impulse = null) {
    this.player.triggerImpact(impulse);
  }

  step() {
    this.player.step(dt, gravity);
  }
}
