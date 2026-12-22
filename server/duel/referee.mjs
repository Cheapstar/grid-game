import { SystemProgram } from "@solana/web3.js";
import {
  delegateBufferPdaFromDelegatedAccountAndOwnerProgram as buffer,
  delegationRecordPdaFromDelegatedAccount as record,
  delegationMetadataPdaFromDelegatedAccount as metadata,
  DELEGATION_PROGRAM_ID,
  MAGIC_PROGRAM_ID,
  MAGIC_CONTEXT_ID,
} from "@magicblock-labs/ephemeral-rollups-sdk";
import { instruction, write, sign } from "../../program/client/chain.js";
export { DELEGATION_PROGRAM_ID, MAGIC_PROGRAM_ID };
const u32 = (n) => {
  const b = Buffer.alloc(4);
  b.writeUInt32LE(n);
  return b;
};
export function delegate(c, e, payer) {
  return instruction(c.program, "delegate_duel", [
    sign(payer),
    write(e.id),
    write(buffer(e.duel, c.program)),
    write(record(e.duel)),
    write(metadata(e.duel)),
    write(e.duel),
    c.program,
    DELEGATION_PROGRAM_ID,
    SystemProgram.programId,
  ]);
}
export function report(c, e, { name, seq, tick, value }, referee = c.referee) {
  return instruction(
    c.program,
    name,
    [sign(referee), write(e.duel), MAGIC_PROGRAM_ID],
    u32(seq),
    ...(name === "start" ? [] : [u32(tick), [value]]),
  );
}
export function commit(c, e) {
  return instruction(c.program, "return_duel", [
    sign(c.referee),
    write(e.duel),
    MAGIC_PROGRAM_ID,
    write(MAGIC_CONTEXT_ID),
  ]);
}
