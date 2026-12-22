// Deliberately manual. No deployment, key generation, airdrop or cluster switches.
import assert from "node:assert/strict";
import { setTimeout as delay } from "node:timers/promises";
import { SystemProgram } from "@solana/web3.js";
import {
  createInitializeMintInstruction,
  TOKEN_PROGRAM_ID,
  MINT_SIZE,
  getAccount,
} from "@solana/spl-token";
import { settings, secret, send, faucet, operator } from "./worker.mjs";
import {
  network,
  base,
  create,
  join,
  read,
  receipts,
  recovery,
  ata,
  instruction,
  sign,
  write,
} from "../../program/client/chain.js";

const [command, arg] = process.argv.slice(2);
const c = settings();
if (command === "initialize") {
  await network(c, true);
  const admin = secret("CLOCK_ADMIN_KEY"),
    mint = secret("CLOCK_MINT_KEY"),
    ref = secret("CLOCK_REFEREE_KEY");
  assert(mint.publicKey.equals(c.mint));
  assert(admin.publicKey.toString() === process.env.CLOCK_ADMIN);
  const lamports = await base.getMinimumBalanceForRentExemption(MINT_SIZE);
  console.log(
    await send(
      base,
      admin,
      [
        SystemProgram.createAccount({
          fromPubkey: admin.publicKey,
          newAccountPubkey: c.mint,
          programId: TOKEN_PROGRAM_ID,
          space: MINT_SIZE,
          lamports,
        }),
        createInitializeMintInstruction(c.mint, 0, ref.publicKey, null),
        instruction(
          c.program,
          "initialize",
          [sign(admin.publicKey), c.mint, write(c.id), SystemProgram.programId],
          ref.publicKey.toBytes(),
        ),
      ],
      undefined,
      [mint],
    ),
  );
  await network(c);
} else if (command === "recover" || command === "verify") {
  await network(c);
  let e = await read(c, arg);
  if (command === "recover") {
    const payer = secret("CLOCK_PAYER_KEY");
    for (let i = 0; i < 3 && e.state < 3; i++) {
      const ix = await recovery(c, e, payer.publicKey);
      if (!ix.length) throw Error("No base action available yet");
      console.log("Base action", await send(base, payer, ix));
      e = await read(c, arg);
    }
  }
  console.log(
    "Match",
    String(e.id),
    "state",
    e.state,
    "score",
    e.score,
    "outcome",
    e.outcome,
    await receipts(c, e),
  );
} else if (
  command === "rehearse" &&
  ["win", "draw", "forfeit", "timeout"].includes(arg)
) {
  const op = await operator();
  const host = secret("CLOCK_HOST_KEY"),
    guest = secret("CLOCK_GUEST_KEY"),
    ref = secret("CLOCK_REFEREE_KEY");
  assert(!host.publicKey.equals(guest.publicKey));
  const balances = () =>
    Promise.all(
      [host, guest].map(async (k) =>
        Number(
          (await getAccount(base, ata(k.publicKey, c.mint), "finalized"))
            .amount,
        ),
      ),
    );
  for (const k of [host, guest])
    console.log(
      "Test allocation",
      await send(base, ref, faucet(op.c, k.publicKey)),
    );
  const before = await balances();
  const { id, ix } = create(
    c,
    host.publicKey,
    crypto.getRandomValues(new Uint8Array(16)),
  );
  console.log("Match", String(id), "lock", await send(base, host, ix));
  let e = await read(op.c, id);
  console.log(
    "Vault",
    String(e.vault),
    "join",
    await send(base, guest, join(c, e, guest.publicKey)),
  );
  assert.deepEqual(
    await balances(),
    before.map((v) => v - 10),
  );
  assert.equal((await getAccount(base, e.vault, "finalized")).amount, 20n);
  e = await read(op.c, id);
  const events = [
    ["start", 0, 0],
    ...{
      win: [
        ["report_kos", 120, 2],
        ["report_kos", 360, 2],
        ["report_kos", 600, 2],
      ],
      draw: [
        ["report_kos", 300, 3],
        ["finish", 6600, 0],
      ],
      forfeit: [["finish", 1200, 1]],
      timeout: [],
    }[arg],
  ];
  if (arg === "timeout") {
    console.log("Waiting for hard deadline with no ER");
    await delay(Math.max(0, e.deadline * 1000 - Date.now() + 5000));
  } else {
    events.forEach(([name, tick, value], i) =>
      op.log.queue(String(id), { name, tick, value, seq: i + 1 }),
    );
  }
  const room = { ack: (d) => console.log("ER", d), stop() {} };
  while (e.state < 3) {
    assert(Date.now() < (e.deadline + 120) * 1000, "Recovery needed");
    try {
      await op.step(String(id), room);
    } catch {
      console.error("Retrying from chain state");
    }
    await delay(2000);
    e = await read(op.c, id);
  }
  const delta = arg === "win" ? 10 : arg === "forfeit" ? -10 : 0;
  assert.deepEqual(await balances(), [before[0] + delta, before[1] - delta]);
  assert.equal(e.outcome, { win: 1, draw: 3, forfeit: 2, timeout: 4 }[arg]);
  console.log("Finalized", await receipts(op.c, e));
} else
  throw Error(
    "Use initialize, recover MATCH, verify MATCH or rehearse win|draw|forfeit|timeout",
  );
