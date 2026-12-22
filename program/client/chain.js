// Shared by the wallet, operator and the offline SBF tests. All token amounts are raw units.
import {
  Connection,
  PublicKey,
  SystemProgram,
  TransactionInstruction,
} from "@solana/web3.js";
import {
  TOKEN_PROGRAM_ID as token,
  ASSOCIATED_TOKEN_PROGRAM_ID as associated,
  getAssociatedTokenAddressSync,
  createAssociatedTokenAccountIdempotentInstruction,
  getMint,
} from "@solana/spl-token";
import { Buffer } from "buffer";
import { sha256 } from "@noble/hashes/sha256";
import bs58 from "bs58";

export const BASE = "https://api.devnet.solana.com",
  ER = "https://devnet-us.magicblock.app";
export const validator = "MUS3hc9TCw4cGC12vHNoYcCGzJG1txjgQLZWVoeNHNd";
export const base = new Connection(BASE, "finalized"),
  er = new Connection(ER, "confirmed");
export const key = (x) => new PublicKey(x);
export const tag = (name) =>
  Buffer.from(sha256(Buffer.from(name))).subarray(0, 8);
export const ata = (owner, mint) =>
  getAssociatedTokenAddressSync(mint, owner, true);
const sys = SystemProgram.programId;
const meta = (pubkey, isWritable = false, isSigner = false) => ({
  pubkey,
  isSigner,
  isWritable,
});
export const write = (k) => meta(k, true),
  sign = (k) => meta(k, true, true);
export function instruction(programId, name, keys, ...args) {
  return new TransactionInstruction({
    programId,
    keys: keys.map((k) => (k.pubkey ? k : meta(k))),
    data: Buffer.concat([
      tag("global:" + name),
      ...args.map((a) => Buffer.from(a)),
    ]),
  });
}
function valid(ok) {
  if (!ok) throw Error("Unexpected Clock Out account or network");
}
function data(info, c, name, len) {
  valid(info?.owner.equals(c.program) && info.data.length === len);
  const b = Buffer.from(info.data);
  valid(b.subarray(0, 8).equals(tag("account:" + name)));
  return b;
}
const address = (b, i) => key(b.subarray(i, i + 32));
export function config(program, mint) {
  if (!program || !mint)
    throw Error("Devnet deployment pending. Practice is available.");
  const c = { program: key(program), mint: key(mint) };
  c.pda = (seed, ...keys) =>
    PublicKey.findProgramAddressSync(
      [Buffer.from(seed), ...keys.map((k) => k.toBuffer?.() ?? k)],
      c.program,
    )[0];
  c.id = c.pda("config");
  return c;
}
export async function network(c, setup = false) {
  valid(
    (await base.getGenesisHash()) ===
      "EtWTRABZaYq6iMfeYKouRu166VU2xqa1wcaWoxPkrZBG",
  );
  const [program, info] = await base.getMultipleAccountsInfo([c.program, c.id]);
  valid(program?.executable);
  if (setup) {
    valid(!info);
    return;
  }
  const b = data(info, c, "Config", 74);
  valid(address(b, 8).equals(c.mint) && b.readUInt16LE(72) === 1);
  const mint = await getMint(base, c.mint, "finalized");
  valid(mint.isInitialized && mint.decimals === 0 && !mint.freezeAuthority);
  c.referee = address(b, 40);
  valid(mint.mintAuthority?.equals(c.referee));
  return c;
}
export async function checkER() {
  const response = await fetch(ER, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "getIdentity" }),
    signal: AbortSignal.timeout(8000),
  });
  valid((await response.json()).result?.identity === validator);
}
export function create(c, host, nonce) {
  valid(nonce.length === 16);
  const id = c.pda("escrow", host, nonce);
  return {
    id,
    ix: instruction(
      c.program,
      "create_and_lock",
      [
        sign(host),
        c.id,
        c.mint,
        write(id),
        write(ata(id, c.mint)),
        write(ata(host, c.mint)),
        token,
        associated,
        sys,
      ],
      nonce,
    ),
  };
}
export function join(c, e, guest) {
  return instruction(c.program, "join_and_lock", [
    sign(guest),
    write(e.id),
    c.mint,
    write(e.vault),
    write(ata(guest, c.mint)),
    write(e.duel),
    token,
    sys,
  ]);
}
export function pay(c, e, payer, name, seat = 0) {
  const keys = [sign(payer), write(e.id)];
  if (name === "expire_funded") return [instruction(c.program, name, keys)];
  valid([0, 1].includes(seat));
  const owner = seat ? e.guest : e.host,
    dest = ata(owner, c.mint);
  return [
    createAssociatedTokenAccountIdempotentInstruction(
      payer,
      dest,
      owner,
      c.mint,
    ),
    instruction(
      c.program,
      name,
      [
        ...keys,
        c.mint,
        write(e.vault),
        write(dest),
        token,
        name === "resolve" ? e.duel : c.program,
      ],
      name === "refund_seat" ? [seat] : [],
    ),
  ];
}
export function escrow(c, id, info) {
  id = key(id);
  const b = data(info, c, "Escrow", 248);
  const e = {
    id,
    host: address(b, 8),
    guest: address(b, 40),
    mint: address(b, 72),
    referee: address(b, 104),
    vault: address(b, 136),
    duel: address(b, 168),
    stake: Number(b.readBigUInt64LE(216)),
    join: Number(b.readBigInt64LE(224)),
    deadline: Number(b.readBigInt64LE(232)),
    state: b[242],
    refunds: b[243],
    outcome: b[244],
    delegated: !!b[245],
    score: [b[246], b[247]],
  };
  valid(
    e.mint.equals(c.mint) &&
      e.referee.equals(c.referee) &&
      e.stake === 10 &&
      b.readUInt16LE(240) === 1 &&
      id.equals(c.pda("escrow", e.host, b.subarray(200, 216))) &&
      e.duel.equals(c.pda("duel", id)) &&
      e.vault.equals(ata(id, c.mint)),
  );
  return e;
}
export const read = async (c, id) =>
  escrow(c, id, await base.getAccountInfo(key(id)));
export function duel(c, e, info) {
  const b = data(info, c, "Duel", 151);
  valid(
    [e.id, e.host, e.guest, c.referee].every((k, i) =>
      k.equals(address(b, 8 + 32 * i)),
    ) && b.readUInt16LE(136) === 1,
  );
  return {
    phase: b[138],
    seq: b.readUInt32LE(139),
    tick: b.readUInt32LE(143),
    score: [b[147], b[148]],
    outcome: b[149],
    armed: !!b[150],
  };
}
export async function history(c, wallet) {
  const rows = [];
  for (const offset of [8, 40]) {
    const filters = [
      { dataSize: 248 },
      { memcmp: { offset, bytes: String(wallet) } },
    ];
    for (const { pubkey, account } of await base.getProgramAccounts(c.program, {
      filters,
    }))
      rows.push(escrow(c, pubkey, account));
  }
  return rows.sort((a, b) => b.join - a.join);
}
// Decide from finalized base state only, even if the ER or referee is unreachable.
export async function recovery(
  c,
  e,
  payer,
  now = Math.floor(Date.now() / 1000),
) {
  if (e.state === 0) {
    if (now >= e.join) return pay(c, e, payer, "expire_open");
    if (e.host.equals(payer)) return pay(c, e, payer, "cancel_open");
  }
  if (e.state === 1) {
    if (now >= e.deadline) return pay(c, e, payer, "expire_funded");
    if (e.delegated) {
      const info = await base.getAccountInfo(e.duel);
      if (info?.owner.equals(c.program)) {
        const d = duel(c, e, info);
        if (d.phase === 2 && d.armed)
          return pay(c, e, payer, "resolve", Number(d.outcome === 2));
      }
    }
  }
  if (e.state === 2) return pay(c, e, payer, "refund_seat", e.refunds & 1);
  return [];
}
export async function receipts(c, e) {
  const paid = e.state === 4,
    found = new Map();
  if (!paid && !e.refunds) return [];
  const seats = paid
    ? [e.outcome - 1]
    : [0, 1].filter((i) => e.refunds & (1 << i));
  const names = paid
    ? ["resolve"]
    : ["refund_seat", "expire_open", "cancel_open"];
  let before;
  for (;;) {
    const rows = await base.getSignaturesForAddress(e.id, {
      before,
      limit: 25,
    });
    for (const row of rows) {
      if (row.err) continue;
      const tx = await base.getParsedTransaction(row.signature, {
        commitment: "finalized",
        maxSupportedTransactionVersion: 0,
      });
      if (!tx?.meta || tx.meta.err) continue;
      for (const { index, instructions } of tx.meta.innerInstructions ?? []) {
        const ix = tx.transaction.message.instructions[index];
        if (
          !ix.programId.equals(c.program) ||
          !ix.accounts?.[1]?.equals(e.id) ||
          !names.some((n) =>
            tag("global:" + n).equals(
              Buffer.from(bs58.decode(ix.data)).subarray(0, 8),
            ),
          )
        )
          continue;
        for (const seat of seats) {
          const destination = String(ata(seat ? e.guest : e.host, c.mint));
          if (
            instructions.some(({ programId, parsed }) => {
              const p = parsed?.info;
              return (
                programId.equals(token) &&
                parsed?.type === "transferChecked" &&
                p.authority === String(e.id) &&
                p.mint === String(c.mint) &&
                p.source === String(e.vault) &&
                p.destination === destination &&
                p.tokenAmount.amount === String(e.stake * (paid ? 2 : 1)) &&
                p.tokenAmount.decimals === 0
              );
            })
          )
            found.set(seat, { seat, signature: row.signature });
        }
      }
      if (found.size === seats.length) return [...found.values()];
    }
    if (rows.length < 25)
      throw Error(
        "Finalized transfer history unavailable. Retry verification.",
      );
    before = rows.at(-1).signature;
  }
}
