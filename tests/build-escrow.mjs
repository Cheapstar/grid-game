// Use disposable public identities and a separate output directory, never the deployment binary.
import {execFileSync} from 'node:child_process';
import {Keypair} from '@solana/web3.js';
import {run} from './escrow.mjs';
const admin=Keypair.generate(),program=Keypair.generate().publicKey;
execFileSync('cargo',['build-sbf','--manifest-path','programs/clock-out/Cargo.toml','--arch','v0',
  '--sbf-out-dir','target/local-test','-j','1'],{
  stdio:'inherit',env:{...process.env,CLOCK_PROGRAM_ID:String(program),CLOCK_ADMIN:String(admin.publicKey)}
});
await run(program,admin);
