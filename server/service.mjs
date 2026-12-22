// Only the Rust parent accepts network traffic. stdout is a private framed pipe.
import { createInterface } from "node:readline";
import RAPIER from "@dimforge/rapier3d-compat";
import { operator } from "./duel/worker.mjs";
import { read, key } from "../program/client/chain.js";
import { Room, Sessions } from "./room.mjs";
console.log = console.error;
const auth = new Sessions(process.env.CLOCK_ORIGIN);
const rooms = new Map(),
  clients = new Map();
const emit = (id, body) =>
  process.stdout.write(JSON.stringify({ id, body }) + "\n");
await RAPIER.init();
const op = await operator();
async function api({ method, wallet, nonce, signature, session, match }) {
  if (method === "challenge") return auth.challenge(wallet);
  if (method === "verify") return auth.verify(nonce, signature);
  const member = auth.get("session", session);
  if (method === "resume") return { wallet: member.wallet };
  if (method === "tap") return { signature: await op.tap(key(member.wallet)) };
  if (
    method !== "ticket" ||
    typeof match !== "string" ||
    String(key(match)) !== match
  )
    throw Error();
  const e = await read(op.c, match);
  const seat = [e.host, e.guest].findIndex((k) => String(k) === member.wallet);
  if (seat === -1 || e.state > 1) throw Error();
  op.log.watch(match);
  if (!e.state) return { status: "Waiting for a guest" };
  const d = await op.live(e);
  if (!d || d.phase === 2) return { status: "Synchronizing gameplay account" };
  if (!rooms.has(match)) {
    if (
      d.phase !== 0 ||
      op.log.pending(match, 0) ||
      Date.now() >= (e.deadline - 180) * 1000
    )
      return { status: "Awaiting settlement or timeout" };
    rooms.set(
      match,
      new Room(
        match,
        e.deadline * 1000,
        (...args) => op.log.queue(...args),
        emit,
      ),
    );
  }
  const room = rooms.get(match);
  if (room.closed || room.clients[seat])
    return { status: "Seat already connected or closed" };
  return {
    ticket: auth.issue(
      "ticket",
      { seat, match, epoch: room.epochs[seat] },
      12000,
    ),
  };
}
function message({ kind, id, body }) {
  if (kind === "http") {
    api(body).then(
      (data) => emit(id, data),
      () =>
        emit(id, {
          error:
            "Request failed. Check session, faucet limit and devnet status.",
        }),
    );
    return;
  }
  const link = clients.get(id);
  if (kind === "close") {
    link?.room.leave(link.client);
    clients.delete(id);
    return;
  }
  if (link) return link.room.receive(link.client, body);
  if (body?.type !== "hello") throw Error();
  const { seat, match, epoch } = auth.get("ticket", body.ticket);
  const room = rooms.get(match);
  clients.set(id, { room, client: room.connect(id, seat, Date.now(), epoch) });
}
createInterface({ input: process.stdin })
  .on("line", (line) => {
    const msg = JSON.parse(line);
    try {
      message(msg);
    } catch {
      emit(msg.id, { type: "stale" });
    }
  })
  .on("close", () => process.exit());
let last = performance.now(),
  acc = 0;
setInterval(() => {
  const time = performance.now();
  acc += Math.min(100, time - last);
  last = time;
  while (acc >= 1000 / 60) {
    for (const [id, room] of rooms) {
      if (room.closed || Date.now() > room.deadline) {
        room.stop();
        rooms.delete(id);
      } else room.step(Date.now());
    }
    acc -= 1000 / 60;
  }
}, 5);
setInterval(() => {
  op.pump(rooms);
  auth.prune();
}, 2000);
op.pump(rooms);
