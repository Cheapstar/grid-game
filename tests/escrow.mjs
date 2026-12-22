// Execute the actual SBF. Only MagicBlock transport is simulated.
import assert from 'node:assert/strict';
import {LiteSVM,FailedTransactionMetadata} from 'litesvm';
import {Transaction, SystemProgram,Keypair} from '@solana/web3.js';
import {createInitializeMintInstruction,createMintToCheckedInstruction,createAssociatedTokenAccountInstruction,
  createTransferCheckedInstruction,createCloseAccountInstruction,TOKEN_PROGRAM_ID} from '@solana/spl-token';
import {mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {worker,Ledger} from '../server/duel/worker.mjs';
import {base,instruction,sign,write,config,create,escrow,join,pay,duel,ata,recovery} from '../program/client/chain.js';
import {MAGIC_PROGRAM_ID,report} from '../server/duel/referee.mjs';
export async function run(program,admin){
const vm=new LiteSVM();
const [host,guest,other,mint,ref]=[1,2,3,4,5].map(()=>Keypair.generate());
const [h,g,x,m,r]=[host,guest,other,mint,ref].map(k=>k.publicKey);
const c=config(program,m);
c.referee=r;
vm.addProgramFromFile(c.program,'target/local-test/clock_out.so');
for(const k of [h,g,x,r,admin.publicKey])vm.airdrop(k,10000000000n);
function send(signer,ix,reject=false,extra=[]){
  vm.expireBlockhash();
  const tx=new Transaction({feePayer:signer.publicKey,recentBlockhash:vm.latestBlockhash()}).add(...[ix].flat());
  tx.sign(signer,...extra);
  const result=vm.sendTransaction(tx);
  if(result instanceof FailedTransactionMetadata){
    if(!reject)throw Error(result.toString()+' '+result.meta().logs().join('\n'));
  }else assert(!reject,'invalid instruction succeeded');
}
send(host,[SystemProgram.createAccount({fromPubkey:h,newAccountPubkey:m,space:82,lamports:2000000,programId:TOKEN_PROGRAM_ID}),
  createInitializeMintInstruction(m,0,r,null)],false,[mint]);
const initialize=payer=>instruction(c.program,'initialize',[sign(payer),m,write(c.id),SystemProgram.programId],r.toBytes());
send(other,initialize(x),true);
send(admin,initialize(admin.publicKey));
send(admin,initialize(admin.publicKey),true);
const wrong=Keypair.generate();
send(other,[SystemProgram.createAccount({fromPubkey:x,newAccountPubkey:wrong.publicKey,space:82,lamports:2000000,programId:TOKEN_PROGRAM_ID}),
  createInitializeMintInstruction(wrong.publicKey,0,r,null)],false,[wrong]);
const wrongLock=create({...c,mint:wrong.publicKey},h,Buffer.alloc(16,99));
send(host,wrongLock.ix,true);
const wallet=k=>ata(k,m);
for(const k of [h,g,x])send(ref,[createAssociatedTokenAccountInstruction(r,wallet(k),k,m),createMintToCheckedInstruction(m,wallet(k),r,100,0)]);
const get=id=>vm.getAccount(id);
const balance=k=>Number(Buffer.from(get(wallet(k)).data).readBigUInt64LE(64));
const read=id=>escrow(c,id,get(id));
const status=e=>duel(c,e,get(e.duel));
const balances=(e,a,b,p,d=100)=>assert.deepEqual([h,g,e.id,x].map(balance),[a,b,p,d]);
let nonce=0;
function open(){
  const {ix,id}=create(c,h,Buffer.alloc(16,++nonce));
  send(host,ix);
  send(host,ix,true);
  return read(id);
}
function edit(id,offset){const info=get(id);info.data[offset]=1;vm.setAccount(id,info)}
function clock(t){const time=vm.getClock();time.unixTimestamp=BigInt(t);vm.setClock(time)}
function event(e,name,seq,tick,value,bad=false,who=ref){
  send(who,report(c,e,{name,seq,tick,value},who.publicKey),bad);
}
function start(e){
  send(guest,join(c,e,g));
  event(e,'start',1,0,0,true);
  // Simulate the two writes immediately before delegation. No validator runs locally.
  edit(e.id,245);edit(e.duel,150);
  event(e,'start',1,0,0,true,other);
  event(e,'start',1);
  event(e,'start',1,0,0,true);
  return read(e.id);
}
const refund=(e,i,bad=false)=>send(other,pay(c,e,x,'refund_seat',i),bad);
const resolve=(e,i,bad=false)=>send(other,pay(c,e,x,'resolve',i),bad);
let e=open();
balances(e,90,100,10);
send(host,join(c,e,h),true);
for(const [index,pubkey] of [[2,wrong.publicKey],[3,wallet(h)]]){
  const ix=join(c,e,g);ix.keys[index].pubkey=pubkey;send(guest,ix,true);
}
send(other,pay(c,e,x,'cancel_open'),true);
send(other,pay(c,e,x,'expire_open'),true);
send(host,pay(c,e,h,'cancel_open'));
send(guest,join(c,e,g),true);
balances(e,100,100,0);
e=open();clock(e.join);send(guest,join(c,e,g),true);send(other,await recovery(c,e,x,e.join));
balances(e,100,100,0);
vm.setAccount(MAGIC_PROGRAM_ID,get(SystemProgram.programId));
e=start(open());balances(e,90,90,20);
send(other,join(c,e,x),true);send(host,pay(c,e,h,'cancel_open'),true);
resolve(e,0,true);
send(other,pay(c,e,x,'expire_funded'),true);
event(e,'report_kos',3,1,1,true);
event(e,'report_kos',2,1,4,true);
event(e,'report_kos',2,1,3);
event(e,'report_kos',2,2,2,true);
event(e,'report_kos',3,1,2,true);
event(e,'finish',3,5400,0,true);
event(e,'finish',3,6600,0);
assert.equal(status(e).outcome,3);
resolve(e,0);refund(e,0);refund(e,0,true);balances(e,100,90,10);refund(e,1);refund(e,1,true);
balances(e,100,100,0);
const old=e;
e=start(open());
const swapped=pay(c,e,x,'resolve');swapped[1].keys[6].pubkey=old.duel;
send(other,swapped,true);
event(e,'finish',2,50,1);
assert.equal(status(e).outcome,2);
clock(e.deadline);
resolve(e,1,true);
const returned=get(e.duel);
vm.setAccount(e.duel,{...returned,owner:x,data:Buffer.alloc(0)});
for(let i=0;i<3;i++)send(other,await recovery(c,read(e.id),x,e.deadline));
vm.setAccount(e.duel,returned);
resolve(e,1,true);balances(e,100,100,0);
e=start(open());
event(e,'finish',2,1,3);resolve(e,0);refund(e,1);refund(e,0);balances(e,100,100,0);
e=start(open());
event(e,'finish',2,100,2);
assert.equal(status(e).outcome,1);
resolve(e,0);balances(e,110,90,0);
e=start(open());
event(e,'finish',2,100,1);resolve(e,1);balances(e,100,100,0);
e=start(open());
for(let i=1;i<=3;i++)event(e,'report_kos',i+1,i*100,2);
assert.deepEqual(status(e).score,[3,0]);
event(e,'finish',5,400,1,true);resolve(e,1,true);
send(host,[createTransferCheckedInstruction(wallet(h),m,wallet(x),h,90,0),createCloseAccountInstruction(wallet(h),h,h)]);
send(other,pay(c,e,x,'resolve')[1],true);
resolve(e,0);
send(other,createTransferCheckedInstruction(wallet(x),m,wallet(h),x,90,0));
balances(e,110,90,0);
send(guest,pay(c,e,g,'resolve'),true);refund(e,1,true);
e=start(open());
event(e,'report_kos',2,100,1);event(e,'finish',3,5400,0);resolve(e,1);
balances(e,100,100,0);
// Lose the RPC reply after the actual SPL payout and restart the settlement worker.
// Redirect all RPC reads and submissions to this process's VM.
clock(Math.floor(Date.now()/1000));
e=start(open());event(e,'finish',2,300,2);
const db=mkdtempSync(tmpdir()+'/clock-')+'/outbox';
const id=String(e.id);
const beforeRestart=new Ledger(db);
beforeRestart.watch(id);
base.getAccountInfo=async k=>get(k);
base.getLatestBlockhash=async()=>({blockhash:vm.latestBlockhash(),lastValidBlockHeight:500});
let attempts=0;
base.sendRawTransaction=async bytes=>{
  attempts++;
  const tx=Transaction.from(bytes);
  const out=vm.sendTransaction(tx);
  assert(!(out instanceof FailedTransactionMetadata),out.toString());
  throw Error('lost confirmation');
};
await assert.rejects(worker(c,ref,beforeRestart).step(id),/lost confirmation/);
beforeRestart.db.close();
const afterRestart=new Ledger(db);
await worker(c,ref,afterRestart).step(id);
assert.equal(attempts,1);
assert.equal(afterRestart.db.prepare('SELECT count(*) AS n FROM watches').get().n,0);
afterRestart.db.close();
balances(e,110,90,0);
e=start(open());event(e,'finish',2,300,1);resolve(e,1);
balances(e,100,100,0);
e=start(open());
send(other,createTransferCheckedInstruction(wallet(x),m,e.vault,x,9,0));
event(e,'report_kos',2,5401,1);resolve(e,1);balances(e,90,110,9,91);
console.log('SBF escrow, referee ordering, timeout, refunds, payout and donation checks passed');
}
