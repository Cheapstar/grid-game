import { Game } from "../frontend/src/game.js";
import { randomBytes } from "node:crypto";
import nacl from "tweetnacl";
import bs58 from "bs58";
import { key } from "../program/client/chain.js";

const token = () => randomBytes(32).toString("hex");
function requireValid(ok) {
  if (!ok) throw Error("Request rejected");
}
export class Sessions {
  constructor(origin) {
    this.origin = origin;
    this.records = new Map();
  }
  issue(kind, data, lifetime) {
    const id = token();
    this.records.set(id, { ...data, kind, expires: Date.now() + lifetime });
    return id;
  }
  prune() {
    for (const [id, item] of this.records)
      if (item.expires <= Date.now()) this.records.delete(id);
  }
  get(kind, id) {
    const item = this.records.get(id);
    requireValid(item?.kind === kind && item.expires > Date.now());
    if (kind !== "session") this.records.delete(id);
    return item;
  }
  challenge(wallet) {
    requireValid(
      typeof wallet === "string" &&
        String(key(wallet)) === wallet &&
        this.records.size < 5000,
    );
    const nonce = this.issue("challenge", { wallet }, 60000);
    const item = this.records.get(nonce);
    const message = [
      "Clock Out sign in",
      this.origin,
      "Solana devnet",
      wallet,
      nonce,
      new Date(item.expires).toISOString(),
    ].join("\n");
    item.message = message;
    return { nonce, message };
  }
  verify(nonce, signature) {
    const { wallet, message } = this.get("challenge", nonce);
    requireValid(
      nacl.sign.detached.verify(
        Buffer.from(message),
        bs58.decode(signature),
        key(wallet).toBytes(),
      ),
    );
    return { session: this.issue("session", { wallet }, 3600000) };
  }
}

export const controls = ["KeyW", "KeyA", "KeyS", "KeyD", "ShiftLeft", "Tab"];
const compact = (n) => Math.round(n * 1000) / 1000;
function pose(f) {
  return [
    f.pos.x,
    f.pos.y,
    f.pos.z,
    f.yaw,
    f.mode,
    f.move?.clip || "",
    f.t,
    f.stride,
    f.hp,
    f.respawn,
    f.protection,
    f.player.vy,
    f.player.grounded,
    f.hit,
    f.impactDir,
    f.power,
  ].map((n) => (typeof n === "number" ? compact(n) : n));
}
export class Room {
  constructor(id, deadline, queue, emit) {
    Object.assign(this, {
      id,
      deadline,
      queue,
      emit,
      seq: 0,
      tick: 0,
      frame: 0,
      started: false,
      closed: false,
    });
    this.clients = [null, null];
    this.epochs = [0, 0];
    this.missing = [null, null];
    this.game = new Game(undefined, undefined, {
      mode: "local",
      incidents: false,
      online: true,
    });
    this.game.match.skip();
    this.game.props.length = 1;
    this.game.fighters.forEach((f, i) => {
      f.gear = null;
      f.spawn(i ? 907 : 754, 525, true);
      f.player.yaw = f.player.targetYaw = i ? -Math.PI / 4 : (3 * Math.PI) / 4;
    });
  }
  connect(id, seat, now = Date.now(), epoch = this.epochs[seat]) {
    requireValid(
      !this.closed && !this.clients[seat] && epoch === this.epochs[seat],
    );
    this.epochs[seat]++;
    const client = {
      id,
      seat,
      seq: 0,
      edge: 0,
      last: now,
      ready: this.started || !!this.pending,
      window: now,
      batches: 0,
    };
    this.clients[seat] = client;
    this.missing[seat] = null;
    this.emit(id, { type: "welcome", seat, snapshot: this.snapshot() });
    return client;
  }
  leave(client, now = Date.now()) {
    if (this.clients[client.seat] !== client) return;
    this.clients[client.seat] = null;
    this.game.fighters[client.seat].keys.clear();
    if (this.started || this.pending) this.missing[client.seat] = now;
  }
  get disconnected() {
    return this.missing.some((t) => t !== null);
  }
  receive(client, msg, now = Date.now()) {
    const { seat } = client;
    if (this.closed || this.clients[seat] !== client) return;
    if (msg.type === "ready") {
      client.ready = true;
      client.last = now;
      return;
    }
    const { seq, mask, edges } = msg;
    if (now - client.window >= 1000) {
      client.window = now;
      client.batches = 0;
    }
    if (
      msg.type !== "input" ||
      ++client.batches > 60 ||
      !Number.isSafeInteger(seq) ||
      seq <= client.seq ||
      !Number.isInteger(mask) ||
      mask < 0 ||
      mask >= 1 << controls.length ||
      !Array.isArray(edges) ||
      edges.length > 6
    )
      return;
    client.seq = seq;
    client.last = now;
    const f = this.game.fighters[seat];
    const active =
      this.started &&
      !this.pending &&
      !this.disconnected &&
      this.game.match.active;
    f.keys.clear();
    if (active)
      controls.forEach((code, i) => {
        if (mask & (1 << i)) f.keys.add(code);
      });
    for (const edge of edges) {
      if (!Array.isArray(edge)) continue;
      const [n, action] = edge;
      if (
        !Number.isSafeInteger(n) ||
        n !== client.edge + 1 ||
        !Number.isInteger(action) ||
        action < 0 ||
        action > 5
      )
        continue;
      client.edge = n;
      if (!active) continue;
      if (action === 5) f.jump();
      else if (action >= 3) this.game.interact(f, action === 4);
      else if (action < 2 || seat === 1) this.game.attack(f, action);
    }
  }
  submit(name, value = 0) {
    this.pending = { name, value, tick: this.tick, seq: this.seq + 1 };
    this.queue(this.id, this.pending);
    this.broadcast({ type: "checking", name });
  }
  ack(d) {
    if (this.closed || d.seq <= this.seq) return;
    requireValid(
      this.pending?.seq === d.seq &&
        d.score.every((n, i) => n === this.game.match.score[i]),
    );
    this.seq = d.seq;
    this.started = true;
    this.pending = null;
    if (d.phase === 2) this.stop(d);
    else this.broadcast({ type: "accepted", seq: this.seq, score: d.score });
  }
  broadcast(msg) {
    for (const c of this.clients) if (c) this.emit(c.id, msg);
  }
  stop(result) {
    if (this.closed) return;
    this.broadcast({ type: "terminal", result });
    this.closed = true;
    this.game.dispose();
  }
  snapshot() {
    const {
      match,
      props: [p],
      fighters,
    } = this.game;
    return {
      type: "state",
      frame: this.frame,
      phase: match.phase,
      time: compact(match.time),
      tick: this.tick,
      players: fighters.map(pose),
      impacts: this.game.impacts.map(({ x, y, angle, power, age }) =>
        [x, y, angle, power, age].map(compact),
      ),
      score: match.score,
      ready: this.clients.map((c) => !!c?.ready),
      ack: this.clients.map((c) => c?.edge || 0),
      started: this.started,
      paused: this.disconnected,
      checking: !!this.pending,
      mug: [
        p.state,
        p.owner?.id ?? -1,
        ...[p.x, p.y, p.z, p.age, p.vx || 0, p.vz || 0].map(compact),
      ],
    };
  }
  step(now) {
    if (this.closed) return;
    for (const c of this.clients)
      if (c && now - c.last > 2500) {
        this.emit(c.id, { type: "stale" });
        this.leave(c, now);
      }
    if (this.frame++ % 3 === 0) this.broadcast(this.snapshot());
    if (this.pending) return;
    if (!this.started) {
      if (this.clients.every((c) => c?.ready) && now < this.deadline - 180000)
        this.submit("start");
      return;
    }
    if (!this.clients.every(Boolean)) {
      if (this.missing.some((t) => t !== null && now - t >= 15000)) {
        this.tick++;
        this.submit(
          "finish",
          !this.game.match.active || !this.clients.some(Boolean)
            ? 3
            : this.clients[0]
              ? 2
              : 1,
        );
      }
      return;
    }
    const { match } = this.game;
    const before = match.log.length,
      active = match.active;
    this.game.step();
    if (active) this.tick++;
    const mask = match.log
      .slice(before)
      .reduce((m, ko) => m | (1 << ko.victim), 0);
    if (mask) this.submit("report_kos", mask);
    else if (match.phase === "result") this.submit("finish");
  }
}
