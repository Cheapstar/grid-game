import { DatabaseSync } from "node:sqlite";
import { mkdirSync, readFileSync, realpathSync } from "node:fs";
import { setTimeout as delay } from "node:timers/promises";
import { Keypair, Transaction } from "@solana/web3.js";
import {
  createMintToCheckedInstruction,
  createAssociatedTokenAccountIdempotentInstruction,
} from "@solana/spl-token";
import bs58 from "bs58";
import {
  base,
  er,
  read,
  duel,
  config,
  network,
  recovery,
  checkER,
  ata,
} from "../../program/client/chain.js";
import { delegate, DELEGATION_PROGRAM_ID, report, commit } from "./referee.mjs";

export function secret(name) {
  const path = realpathSync(process.env[name] || "");
  if (path.startsWith(realpathSync(".") + "/"))
    throw Error("Use an external key directory");
  try {
    return Keypair.fromSecretKey(
      Uint8Array.from(JSON.parse(readFileSync(path, "utf8"))),
    );
  } catch {
    throw Error("Invalid test key file for " + name);
  }
}
export const settings = () =>
  config(process.env.VITE_CLOCK_PROGRAM, process.env.VITE_CLOCK_MINT);
export async function send(conn, payer, ix, record = () => {}, extra = []) {
  const commitment = conn === er ? "confirmed" : "finalized";
  const latest = await conn.getLatestBlockhash(commitment);
  const tx = new Transaction({ ...latest, feePayer: payer.publicKey }).add(
    ...[ix].flat(),
  );
  tx.sign(payer, ...extra);
  const sig = bs58.encode(tx.signature);
  record(sig, latest.lastValidBlockHeight);
  await conn.sendRawTransaction(tx.serialize(), {
    preflightCommitment: commitment,
    maxRetries: 3,
  });
  for (let i = 0; i < 50; i++) {
    const [s] = (await conn.getSignatureStatuses([sig])).value;
    if (s?.err) throw Error("Transaction rejected");
    if (
      s?.confirmationStatus === "finalized" ||
      (conn === er && s?.confirmationStatus === "confirmed")
    )
      return sig;
    await delay(700);
  }
  throw Error("Confirmation pending");
}
export function faucet(c, wallet) {
  const dest = ata(wallet, c.mint);
  return [
    createAssociatedTokenAccountIdempotentInstruction(
      c.referee,
      dest,
      wallet,
      c.mint,
    ),
    createMintToCheckedInstruction(c.mint, dest, c.referee, 100, 0),
  ];
}
export class Ledger {
  constructor(path) {
    this.db = new DatabaseSync(path);
    this.db.exec(`PRAGMA synchronous=FULL;
      CREATE TABLE IF NOT EXISTS watches(id TEXT PRIMARY KEY);
      CREATE TABLE IF NOT EXISTS reports(id TEXT, seq INTEGER, body TEXT, accepted INTEGER DEFAULT 0, PRIMARY KEY(id,seq));
      CREATE TABLE IF NOT EXISTS attempts(id TEXT, op TEXT, sig TEXT PRIMARY KEY, height INTEGER,status TEXT);
      CREATE TABLE IF NOT EXISTS taps(wallet TEXT PRIMARY KEY, until INTEGER);`);
  }
  run(sql, ...args) {
    return this.db.prepare(sql).run(...args);
  }
  watch(id) {
    this.run("INSERT OR IGNORE INTO watches VALUES(?)", id);
  }
  queue(id, event) {
    this.watch(id);
    this.run(
      "INSERT INTO reports(id,seq,body) VALUES(?,?,?)",
      id,
      event.seq,
      JSON.stringify(event),
    );
  }
  pending(id, seq) {
    this.run("UPDATE reports SET accepted=1 WHERE id=? AND seq<=?", id, seq);
    const row = this.db
      .prepare("SELECT body FROM reports WHERE id=? AND seq=?")
      .get(id, seq + 1);
    return row && JSON.parse(row.body);
  }
  allow(wallet, now) {
    return !!this.run(
      "INSERT INTO taps VALUES(?,?) ON CONFLICT(wallet) DO UPDATE SET until=excluded.until WHERE taps.until<=?",
      wallet,
      now + 3600000,
      now,
    ).changes;
  }
}
export async function operator() {
  const c = await network(settings()),
    payer = secret("CLOCK_REFEREE_KEY");
  if (!c.referee.equals(payer.publicKey)) throw Error("Incorrect referee");
  mkdirSync(".clock", { recursive: true, mode: 0o700 });
  const log = new Ledger(".clock/" + c.program + ".sqlite");
  return worker(c, payer, log);
}
export function worker(c, payer, log) {
  const busy = new Set();
  async function submit(id, op, conn, ix) {
    const last = log.db
      .prepare(
        "SELECT * FROM attempts WHERE id=? AND op=? ORDER BY rowid DESC LIMIT 1",
      )
      .get(id, op);
    if (last && last.status === "sent") {
      const [s] = (
        await conn.getSignatureStatuses([last.sig], {
          searchTransactionHistory: true,
        })
      ).value;
      if (!s?.err && (await conn.getBlockHeight()) <= last.height) return;
      log.run(
        "UPDATE attempts SET status=? WHERE sig=?",
        s?.err ? "failed" : "expired",
        last.sig,
      );
    }
    if (
      op === "return" &&
      last?.status === "confirmed" &&
      (await conn.getBlockHeight()) <= last.height
    )
      return;
    const sig = await send(conn, payer, ix, (sig, height) =>
      log.run(
        "INSERT INTO attempts VALUES(?,?,?,?,'sent')",
        id,
        op,
        sig,
        height,
      ),
    );
    log.run("UPDATE attempts SET status='confirmed' WHERE sig=?", sig);
  }
  async function live(e) {
    const info = await base.getAccountInfo(e.duel);
    if (!e.delegated || !info?.owner.equals(DELEGATION_PROGRAM_ID)) return;
    await checkER();
    const d = duel(c, e, await er.getAccountInfo(e.duel));
    if (d.armed) return d;
  }
  async function step(id, room) {
    const e = await read(c, id);
    if (e.state >= 3) {
      log.run("DELETE FROM watches WHERE id=?", id);
      room?.stop();
      return;
    }
    if (e.state === 0 && Date.now() < e.join * 1000) return;
    const ix = await recovery(c, e, payer.publicKey);
    if (ix.length)
      return submit(id, "base-" + e.state + "-" + e.refunds, base, ix);
    if (e.state !== 1) return;
    if (!e.delegated)
      return submit(id, "delegate", base, delegate(c, e, payer.publicKey));
    const d = await live(e);
    if (!d) return;
    room?.ack(d);
    let next = log.pending(id, d.seq);
    if (d.phase === 2) return submit(id, "return", er, commit(c, e));
    // An active simulation cannot be reconstructed after process loss.
    if (!next && d.phase === 1 && !room) {
      next = { name: "finish", seq: d.seq + 1, tick: d.tick + 1, value: 3 };
      log.queue(id, next);
    }
    if (next) await submit(id, "report-" + next.seq, er, report(c, e, next));
  }
  function pump(rooms) {
    for (const { id } of log.db.prepare("SELECT id FROM watches").all()) {
      if (busy.has(id)) continue;
      busy.add(id);
      step(id, rooms.get(id))
        .catch(() => console.error("Retrying chain reconciliation", id))
        .finally(() => busy.delete(id));
    }
  }
  return {
    c,
    log,
    live,
    pump,
    step,
    async tap(wallet) {
      if (!log.allow(String(wallet), Date.now()))
        throw Error("Faucet limited to once per hour");
      return send(base, payer, faucet(c, wallet));
    },
  };
}
