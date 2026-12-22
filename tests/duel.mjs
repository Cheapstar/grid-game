import assert from 'node:assert/strict';
import RAPIER from '@dimforge/rapier3d-compat';
import {Keypair} from '@solana/web3.js';
import nacl from 'tweetnacl';
import bs58 from 'bs58';
import {Sessions,Room} from '../server/room.mjs';
import {Ledger} from '../server/duel/worker.mjs';
import {mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';

const sessions=new Sessions('http://localhost:5173');
const owner=Keypair.generate();
const {message,nonce}=sessions.challenge(String(owner.publicKey));
const signature=bs58.encode(nacl.sign.detached(Buffer.from(message),owner.secretKey));
const {session}=sessions.verify(nonce,signature);
assert.throws(()=>sessions.verify(nonce,signature));
assert.equal(sessions.get('session',session).wallet,String(owner.publicKey));
const ticket=sessions.issue('ticket',{seat:0},100);
assert.equal(sessions.get('ticket',ticket).seat,0);
assert.throws(()=>sessions.get('ticket',ticket));
assert.throws(()=>sessions.get('ticket',sessions.issue('ticket',{},-1)));
const db=mkdtempSync(tmpdir()+'/clock-')+'/outbox';
const first=new Ledger(db);
first.queue('match',{seq:1,name:'start'});
first.db.close();
const restarted=new Ledger(db);
assert.equal(restarted.pending('match',0).name,'start');
assert.equal(restarted.pending('match',1),undefined);
assert.throws(()=>restarted.queue('match',{seq:1}));
assert.equal(restarted.pending('rematch',0),undefined);
assert(restarted.allow('a',10));assert(!restarted.allow('a',11));restarted.db.close();
await RAPIER.init();
let now=Date.now(),events=[],packets=[];
function setup(){
  const room=new Room('demo',now+600000,(_,e)=>events.push(e),(_,m)=>packets.push(m));
  const a=room.connect(1,0,now),b=room.connect(2,1,now);
  assert.throws(()=>room.connect(3,1,now));
  for(const c of [a,b])room.receive(c,{type:'ready'},now);
  room.step(now);
  assert.equal(events.at(-1).name,'start');
  room.step(now);
  assert.equal(room.tick,0);
  room.ack({seq:1,phase:1,score:[0,0]});
  return {room,a,b};
}
function advance(room,n){
  for(let i=0;i<n;i++){
    now+=1000/60;
    if(i%20===0)for(const c of room.clients)if(c)room.receive(c,{type:'input',seq:c.seq+1,mask:0,edges:[]},now);
    room.step(now);
  }
}
let {room,a,b}=setup();
advance(room,181);
assert.equal(room.tick,1);
const input=(c,seq,mask,edges=[])=>room.receive(c,{type:'input',seq,mask,edges,winner:1,damage:500},now);
input(a,20,64);assert(a.seq<20);
input(a,21,0,[[1,3]]);input(a,22,0,[[1,3]]);
assert.equal(a.edge,1);assert.equal(room.game.hp,100);
assert.equal(room.game.mode,'grab');
advance(room,65);
assert.equal(room.game.held?.kind,'mug');
assert(!room.game.rival.held);
input(a,40,0,[[2,3]]);
advance(room,80);
assert.equal(room.game.rival.hp,74,'mug deals 26 HP');
room.leave(a,now);
advance(room,300);
assert.throws(()=>room.connect(3,0,now,0));
const fresh=room.connect(3,0,now);
assert.equal(packets.at(-1).snapshot.players.length,2);
input(a,80,2);assert.equal(fresh.seq,0);
advance(room,5);room.leave(b,now);advance(room,905);
assert.equal(events.at(-1).value,2);room.stop();
({room,a,b}=setup());
advance(room,181);room.leave(a,now);advance(room,650);room.leave(b,now);
room.connect(3,0,now);
advance(room,300);assert.equal(room.pending,null,'Each seat needs its own grace period');
room.leave(room.clients[0],now);advance(room,610);
assert.equal(events.at(-1).value,3);room.stop();
({room,a,b}=setup());
advance(room,180+6600);
assert.deepEqual(events.at(-1),{seq:2,name:'finish',tick:6600,value:0});
assert(JSON.stringify(room.snapshot()).length<1100);
room.stop();
// The room accepts held squat and deduplicated jump intent, never client heights.
({room,a,b}=setup());
advance(room,181);
input(a,20,32);
room.step(++now);
assert.equal(room.snapshot().players[0][4],'squat');
input(a,21,0,[[1,5]]);
advance(room,18);
assert(room.snapshot().players[0][1]>.9);
advance(room,40);
input(a,45,0,[[1,5]]);
room.step(++now);
assert(room.game.grounded,'replayed jump edge ignored');
room.stop();
// A real contact event must freeze the simulation until the referee sequence is acknowledged.
({room,a,b}=setup());
advance(room,180);
room.game.rival.hp=room.game.character.kit[0].damage;
input(a,20,0,[[1,0]]);
advance(room,60);
assert.equal(room.pending.name,'report_kos');
assert.equal(room.pending.value,2);
const [contact]=room.snapshot().impacts;
assert.ok(contact.every(Number.isFinite),'both clients receive the impact position and direction');
assert.ok(JSON.stringify(room.snapshot()).length<1100);
const frozen=room.tick;
advance(room,30);
assert.equal(room.tick,frozen);
room.ack({seq:2,phase:1,score:[1,0]});
advance(room,1);
assert.equal(room.tick,frozen+1);
room.stop();
console.log('Signed sessions, tickets, restart, authoritative combat, mug, reconnect, forfeit and overtime passed');

// Receipt reconstruction must skip unrelated transfers to the same vault account.
const {base,receipts,tag,ata}=await import('../program/client/chain.js');
const {TOKEN_PROGRAM_ID}=await import('@solana/spl-token');
const pub=()=>Keypair.generate().publicKey;
const c={program:pub(),mint:pub()};
const e={id:pub(),host:pub(),guest:pub(),vault:pub(),state:4,outcome:1,stake:10};
const destination=String(ata(e.host,c.mint));
base.getSignaturesForAddress=async()=>['wrong-amount','wrong-seat','paid'].map(signature=>({signature}));
base.getParsedTransaction=async sig=>({
  transaction:{message:{instructions:[{programId:c.program,accounts:[pub(),e.id],data:bs58.encode(tag('global:resolve'))}]}},
  meta:{innerInstructions:[{index:0,instructions:[{programId:TOKEN_PROGRAM_ID,parsed:{type:'transferChecked',info:{
    source:String(e.vault),authority:String(e.id),mint:String(c.mint),
    destination:sig==='wrong-seat'?String(ata(e.guest,c.mint)):destination,
    tokenAmount:{amount:sig==='wrong-amount'?'10':'20',decimals:0}
  }}}]}]}
});
assert.deepEqual(await receipts(c,e),[{seat:0,signature:'paid'}]);
base.getSignaturesForAddress=async()=>[{signature:'wrong-seat'}];
await assert.rejects(receipts(c,e),/unavailable/);
console.log('Finalized receipt filtering passed');
