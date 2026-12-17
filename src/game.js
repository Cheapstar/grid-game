import RAPIER from '@dimforge/rapier3d-compat';

export const dt = 1 / 60;
export const px = 80;
export const elevation = Math.sqrt(5) / 3;
export const start = { x: 754, y: 525 };
const root = Math.SQRT1_2;
const height = .93;
const radius = .245;
const gravity = 23;
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

export function project({ x, y = 0, z }) {
  return {
    x: start.x + (x - z) * px * root,
    y: start.y + ((x + z) * root * 2 / 3 - y * elevation) * px,
  };
}

function ground(x, y) {
  const u = (x - start.x) * root / px;
  const v = (y - start.y) * 1.5 * root / px;
  return { x: v + u, z: v - u };
}

export const bag = ground(903, 525);
export const ledges = [
  { ...ground(592, 622), w: 1.42, d: 1.42, h: .83 },
  { ...ground(507, 565), w: 1.42, d: 1.42, h: 1.66 },
  { ...ground(1216, 598), w: 1.58, d: 1.48, h: 1.05 },
];
const boundary = [
  [246, 406], [388, 289], [547, 393], [606, 365], [541, 292],
  [605, 227], [1083, 493], [1110, 545], [1184, 545],
  [1375, 406], [1440, 476], [1158, 799], [1053, 787],
  [963, 747], [775, 814], [598, 788], [354, 555],
].map(([x, y]) => ground(x,y));

export const moves = {
  jump:    { key: 'Space', label: 'Jump', duration: .85 },
  vault:   { key: 'KeyE', label: 'Parkour up', duration: .88 },
  drop:    { key: 'KeyQ', label: 'Drop down', duration: .65 },
  slide:   { key: 'KeyC', label: 'Slide', duration: .65 },
  punch:   { key: 'KeyJ', label: 'Punch', duration: .57, contact: .355, power: 1 },
  kick:    { key: 'KeyK', label: 'Kick', duration: .72, contact: .42, power: 1.25 },
  special: { key: 'KeyL', label: 'Overtime', duration: 1.54, contact: .53, power: 1.75, ultimate:true },
  stamp:   { key: 'KeyU', label: 'Reject', duration: 1.48, contact: .535, power: 1.6, ultimate:true },
};

export const cooldown = 2.8;
export const footprint = (p, o, padding = 0) =>
  Math.abs(p.x - o.x) < o.w / 2 + padding && Math.abs(p.z - o.z) < o.d / 2 + padding;

function createStreet(world) {
  const box = (x, z, w, d, h, top) => world.createCollider(
    RAPIER.ColliderDesc.cuboid(w / 2, h / 2, d / 2).setTranslation(x, top - h / 2, z)
  );
  box(0, 0, 30, 30, 1, 0);
  ledges.forEach(o => box(o.x, o.z, o.w, o.d, o.h, o.h));
  world.createCollider(RAPIER.ColliderDesc.cylinder(.88, .33).setTranslation(bag.x, .88, bag.z));
  // Trace the curb, food stall, building and cars in the same projection as the floor.
  boundary.forEach((p, i) => {
    const q = boundary[(i + 1) % boundary.length];
    const angle = -Math.atan2(q.z - p.z, q.x - p.x) / 2;
    const wall = box((p.x + q.x) / 2, (p.z + q.z) / 2, distance(p, q) + .05, .08, 6, 6);
    wall.setRotation({ x: 0, y: Math.sin(angle), z: 0, w: Math.cos(angle) });
  });
}

export class Game {
  constructor(effect) {
    this.effect = effect;
    this.world = new RAPIER.World({ x: 0, y: -gravity, z: 0 });
    this.world.timestep = dt;
    createStreet(this.world);
    this.body = this.world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased());
    this.collider = this.world.createCollider(RAPIER.ColliderDesc.capsule(height - radius, radius), this.body);
    this.controller = this.world.createCharacterController(.012);
    this.controller.enableSnapToGround(.09);
    this.keys = new Set();
    this.reset();
  }

  reset() {
    this.keys.clear();
    this.body.setTranslation({ x: 0, y: height + .012, z: 0 }, true);
    this.setLow(false);
    this.world.step();
    Object.assign(this, {
      pos: { x: 0, y: 0, z: 0 }, grounded: true, vy: 0, stride: 0, dir: 1, back: false,
      heading: { x: root, z: -root }, time: 0, mode: 'idle', move: null, t: 0,
      queued: null, hit: 0, hits: 0, freeze: 0, power: 1, impactDir: 1, recharge: 0,
      impactMove: '', landing: 0, hint: '', hintTime: 0, highlighter: null,
    });
    this.effect('reset');
  }

  setLow(low) {
    this.collider.setHalfHeight((low ? .38 : height) - radius);
    this.collider.setTranslationWrtParent({ x: 0, y: low ? .38 - height : 0, z: 0 });
  }

  inform(text, ledge = null) {
    this.hint = text;
    this.hintTime = 2;
    this.highlighter = ledge;
  }

  get platform() {
    return ledges.find(o => footprint(this.pos, o, .18) && this.pos.y > o.h - .1);
  }

  get nextLedge() {
    return ledges.filter(o => o.h > this.pos.y + .2 && o.h < this.pos.y + 1.25)
      .filter(o => !this.platform || distance(this.pos,o) < 3.65)
      .sort((a,b) => distance(a, this.pos) - distance(b, this.pos))[0];
  }

  descent() {
    const current = this.platform;
    if (!current) return null;
    const lower = ledges.find(o => o.h < current.h && distance(o, current) < 2);
    if (lower) return lower;
    // Choose a clear edge towards the street, even if the last input faced a wall.
    return [[1,0],[-1,0],[0,1],[0,-1]]
      .map(([x, z]) => ({ x: current.x + x * (current.w / 2 + .65),
        z: current.z + z * (current.d / 2 + .65), h: 0 }))
      .filter(p => !ledges.some(o => footprint(p,o,.34)) && distance(p, bag) > .8)
      .sort((a,b) => distance(a, {x:0,z:0}) - distance(b, {x:0,z:0}))[0];
  }

  trigger(name) {
    if (this.move) {
      if (this.t > .45) this.queued = name;
      return;
    }
    if (!this.grounded) return;
    const def = moves[name];
    if (def.ultimate && this.recharge > 0) return;
    let target;
    if (name === 'vault') {
      target = this.nextLedge;
      if (!target) return this.inform('At the top  ·  Q to drop down');
      if (distance(this.pos, target) > 3.65) return this.inform('Move closer to the marked crate', target);
    }
    if (name === 'drop') {
      target = this.descent();
      if (!target) return this.inform('Climb a crate with E first', this.nextLedge);
    }
    this.hintTime = 0;
    this.highlighter = null;
    this.back = false;
    if (target) this.dir = Math.sign(project(target).x - project(this.pos).x) || this.dir;
    if (name === 'slide') this.setLow(true);
    if (def.ultimate) this.recharge = cooldown;
    let brace;
    if (def.power && this.pos.y < .2) {
      const p = project(this.pos), b = project(bag);
      const dx = Math.abs(b.x-p.x), dy = Math.abs(b.y-p.y);
      if (dx <= (name === 'special' ? 405 : 173) && dy < (name === 'special' ? 79 : 50)) {
        this.dir = Math.sign(b.x - p.x) || this.dir;
        // At point blank range, step back as the arm winds up, so contact
        // falls at the bag instead of passing the fist straight through it.
        if (dx < 141 || name==='stamp') brace = ground(b.x - this.dir*141, b.y);
      }
    }
    this.move = { name, ...def, target, brace, age: 0 };
    this.t = 0;
    this.mode = name;
    this.effect(name);
  }

  strike() {
    const { name, power } = this.move;
    const special = name === 'special';
    const p = project({ ...this.pos, y: 0 });
    const b = project(bag);
    const dx = (b.x - p.x) * this.dir;
    const dy = Math.abs(b.y - p.y);
    this.effect('swing', { power });
    if (dx < 0 || dx > (special ? 405 : 173) || dy > (special ? 79 : 50) || this.pos.y > .35) {
      this.inform('Line up beside the red bag to hit it');
      return;
    }
    this.impactDir = this.dir;
    this.impactMove = name;
    this.hits++;
    this.hit = 1;
    this.power = power;
    this.freeze = special ? .105 : .06;
    this.effect('hit', { power, dir: this.dir, name });
  }

  step() {
    if (this.freeze > 0) {
      this.freeze = Math.max(0, this.freeze - dt);
      return;
    }
    this.time += dt;
    this.recharge = Math.max(0, this.recharge - dt);
    this.hit = Math.max(0, this.hit - dt / .85);
    this.hintTime = Math.max(0, this.hintTime - dt);
    this.landing = Math.max(0, this.landing - dt / .16);
    const held = (...codes) => codes.some(k => this.keys.has(k));
    const dx = held('ArrowRight', 'KeyD') - held('ArrowLeft', 'KeyA');
    const dy = held('ArrowDown', 'KeyS') - held('ArrowUp', 'KeyW');
    const running = held('ShiftLeft', 'ShiftRight');
    const m = this.move;
    let ux = 0, uz = 0;
    if (m) {
      m.age += dt;
      this.t = Math.min(m.age / m.duration, 1);
      if (m.contact && !m.struck && this.t >= m.contact) {
        m.struck = true;
        this.strike();
      }
      if (!m.launched && m.age >= .09 && (m.target || m.name === 'jump')) {
        this.vy = m.name === 'vault' ? 8.85 : m.name === 'drop' ? 3.45 : 7.95;
        m.launched = true;
        this.effect('takeoff');
      }
    }
    if (m?.target && m.launched) {
      // Lead with the vertical hop so a nearby crate face cannot snag the capsule.
      const travel = m.name === 'drop' ? .36 : .62;
      const remaining = Math.max(dt, travel - (m.age - .09));
      ux = (m.target.x - this.pos.x) / remaining;
      uz = (m.target.z - this.pos.z) / remaining;
      const limit = Math.max(1, Math.hypot(ux,uz) / 6.8);
      ux /= limit;
      uz /= limit;
    } else if (m?.brace && !m.struck) {
      const remaining = Math.max(dt, m.contact*m.duration - m.age);
      ux = (m.brace.x - this.pos.x)/remaining;
      uz = (m.brace.z - this.pos.z)/remaining;
    } else if (m?.name === 'slide') {
      const speed = 7.6 * Math.sin(Math.PI * Math.pow(this.t,.72));
      ux = this.heading.x * speed;
      uz = this.heading.z * speed;
      this.dir = Math.sign(ux - uz) || this.dir;
    } else if ((!m || m.name === 'jump') && (dx || dy)) {
      const length = Math.hypot(dx,dy);
      this.heading = { x: (dx + dy) * root / length, z: (dy - dx) * root / length };
      this.dir = dx || this.dir;
      this.back = dy < 0 && !m;
      const speed = running ? 5.15 : 3.1;
      ux = this.heading.x * speed;
      uz = this.heading.z * speed;
    }
    this.vy -= gravity * dt;
    this.controller.computeColliderMovement(this.collider, { x: ux * dt, y: this.vy * dt, z: uz * dt });
    const delta = this.controller.computedMovement();
    const p = this.body.translation();
    this.body.setNextKinematicTranslation({ x: p.x + delta.x, y: p.y + delta.y, z: p.z + delta.z });
    this.world.step();
    const next = this.body.translation();
    this.pos = { x: next.x, y: Math.max(0, next.y - height - .012), z: next.z };
    const landed = this.controller.computedGrounded() && this.vy <= 0;
    if (landed && !this.grounded && this.vy < -3) {
      this.landing = 1;
      this.effect('land');
    }
    this.grounded = landed;
    if (landed) this.vy = 0;
    const travel = Math.hypot(delta.x,delta.z);
    this.stride += travel * (running ? 3.4 : 4.3);
    if (m && this.t >= 1) {
      if (m.name === 'slide') this.setLow(false);
      this.move = null;
      if (this.queued) {
        const name = this.queued;
        this.queued = null;
        this.trigger(name);
      }
    }
    if (!this.move) {
      this.mode = !landed ? 'drop' : travel > .004 ? (running ? 'run' : 'walk') : 'idle';
      this.t = landed ? 0 : .52;
      if (this.mode === 'idle') this.back = false;
    }
  }
}
