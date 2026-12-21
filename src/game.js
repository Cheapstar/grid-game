import RAPIER from '@dimforge/rapier3d-compat';
import { COLLISION_GROUPS, interactionGroups } from './character/rig.js';
import { CharacterController } from './character/controller.js';
import { defaultCharacter } from './characters/index.js';

export const dt = 1 / 60;
export const px = 80;
// Shared by the body, foot planting and strike contact on the rooftop.
export const modelScale = .84;
// The roof and the silhouette use different orthographic elevations.
export const pitch = 23 * Math.PI / 180;
const depthScale = (2 / 3) / Math.sin(pitch);
const bagRadius = 0.33;
const bagHeight = 1.76;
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
// Floor contacts in RooftopArena.png (1660 x 948). Follow the office
// windows, desk chairs, planter and lounge, then the diagonal glass rail.
export const boundary = [
  [218, 434], [709, 332], [713, 294], [770, 301],
  [774, 389], [965, 416], [1045, 397], [1050, 346],
  [1122, 353], [1126, 369], [1234, 385], [1243, 414],
  [1335, 425], [1342, 446], [1454, 455], [1599, 431],
  [1601, 394], [1630, 399], [1630, 513],
  [1226, 783], [429, 783], [304, 744], [209, 672],
  [251, 604], [268, 531],
].map(([x, y]) => ground(x, y));

export const moves = defaultCharacter.moves;
export const cooldown = defaultCharacter.profile.movement.cooldown;

const WORLD_GROUPS = interactionGroups(COLLISION_GROUPS.WORLD, 0xffff);

function createRooftop(world) {
  const box = (x, z, w, d, h, top) => world.createCollider(
    RAPIER.ColliderDesc.cuboid(w / 2, h / 2, d / 2)
      .setTranslation(x, top - h / 2, z)
      .setCollisionGroups(WORLD_GROUPS)
      .setSolverGroups(WORLD_GROUPS),
  );
  box(0, 0, 30, 30, 1, 0);
  world.createCollider(
    RAPIER.ColliderDesc.cylinder(bagHeight / 2, bagRadius)
      .setTranslation(bag.x, bagHeight / 2, bag.z)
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
  strideDistance({ x, z }) {
    // Convert ground travel to model metres to keep a planted shoe stationary.
    const across = (x - z) * root;
    const depth = (x + z) * root * depthScale;
    return Math.hypot(across, depth) / modelScale;
  },
  findBraceSpot(pos, name, point) {
    const dx = bag.x - pos.x;
    const dz = bag.z - pos.z;
    const dist = Math.hypot(dx, dz);
    const special = name === 'special';
    if (dist < 0.05 || dist > (special ? 4.8 : 2.15)) return null;
    if (Math.abs(project(bag).y - project(pos).y) >= (special ? 90 : 72)) return null;

    // Subtract the angle of the actual knuckles/heel from the target bearing.
    // Leave a few centimetres of follow-through inside the front of the bag.
    const yaw = Math.atan2(dx, dz) - (point ? Math.atan2(point.x, point.z) : 0);
    const reach = point ? Math.hypot(point.x, point.z) * modelScale + bagRadius - 0.04 : 1.42;
    const brace = special && dist >= reach ? null : {
      x: bag.x - dx / dist * reach, z: bag.z - dz / dist * reach,
    };
    return { yaw, brace };
  },
  checkStrike(pos, name, yaw, point, airborneStrike) {
    const dx = bag.x - pos.x;
    const dz = bag.z - pos.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 0.05 || dist > (name === 'special' ? 5.1 : 2.25) || (!airborneStrike && pos.y > 0.35)) return false;
    const sin = Math.sin(yaw), cos = Math.cos(yaw);
    if (point) {
      const x = (cos * point.x + sin * point.z) * modelScale;
      const z = (cos * point.z - sin * point.x) * modelScale;
      const height = pos.y + point.y * modelScale;
      return height >= 0 && height <= bagHeight && Math.hypot(dx - x, dz - z) <= bagRadius;
    }
    return (dx * sin + dz * cos) / dist > 0.35;
  },
};

export class Game {
  constructor(effect, character = defaultCharacter) {
    this.effect = effect;
    this.character = character;
    this.world = new RAPIER.World({ x: 0, y: -gravity, z: 0 });
    this.world.timestep = dt;
    createRooftop(this.world);
    this.player = new CharacterController(this.world, character, arena, effect);
  }

  get keys() { return this.player.keys; }
  get pos() { return this.player.pos; }
  get grounded() { return this.player.grounded; }
  get vy() { return this.player.vy; }
  get stride() { return this.player.stride; }
  get dir() { return this.player.dir; }
  get yaw() { return this.player.yaw; }
  get displayYaw() {
    if (this.mode !== 'walk' && this.mode !== 'run') return this.player.displayYaw;
    // Resolve the stride direction in the same projection as strideDistance.
    const a = this.player.yaw - Math.PI / 4;
    return Math.PI / 4 + Math.atan2(Math.sin(a), Math.cos(a) * depthScale);
  }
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
  get strikeContact() { return this.player.strikeContact; }
  get recharge() { return this.player.recharge; }
  get landing() { return this.player.landing; }
  get hint() { return this.player.hint; }
  get hintTime() { return this.player.hintTime; }
  get skeleton() { return this.player.skeleton; }
  get ragdoll() { return this.player.ragdoll; }
  get recovering() { return this.player.recovering; }
  get rigStats() { return this.player.rigStats; }

  reset() {
    this.player.reset();
  }

  inform(text) {
    this.player.inform(text);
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
