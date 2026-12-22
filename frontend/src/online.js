import './online.css';
import bs58 from 'bs58';
import {Transaction} from '@solana/web3.js';
import {unpackAccount} from '@solana/spl-token';
import {base,er,config,network,checkER,key,read,duel,history as matches,ata,create,join,recovery,receipts} from '../../program/client/chain.js';
import {connectRoom} from './transport.js';

document.body.classList.add('online');
const root=document.createElement('div');
root.id='clock';
document.body.append(root);
root.innerHTML=`
  <div class="network">Devnet • Test tokens only</div>
  <section class="desk">
    <div class="stamp">5:59 PM &nbsp; / &nbsp; AFTER HOURS</div>
    <h1>CLOCK <em>OUT</em></h1>
    <div id="account"></div>
    <div id="details"></div>
    <div id="actions"></div>
    <div id="pending"></div>
    <div id="proof"></div>
    <div id="history"></div>
    <a href="?practice">Practice offline ↗</a>
  </section>
  <div id="fight" hidden>
    <div id="score"></div>
    <div id="controls"></div>
  </div>
  <div class="signals"><span id="link"></span><span id="rollup"></span><span id="notice" role="status"></span></div>`;
const $=id=>root.querySelector('#'+id);
const txt=(id,s)=>{if($(id).textContent!==s)$(id).textContent=s};
const notice=s=>txt('notice',s);
const short=k=>String(k).slice(0,5)+'…'+String(k).slice(-5);
const role=['Developer','CEO'];
const result=['Unresolved','Developer wins','CEO wins','Draw','Void'];
const provider=window.phantom?.solana??window.solana;
const server=import.meta.env.VITE_CLOCK_SERVER||'http://localhost:8787';
const invite=new URLSearchParams(location.search).get('match');
let c,wallet,session,e,match,seat,balance=0n,pending,busy=false,refreshing=false;
let view,channel,connecting=false,snapshot,terminal=false,forceWS=false,subscribed=false,lastTicket=0;
let proof='',historyAt=0,proofBusy=false,proofAt=0,lastBase=0,liveResult;
const now=()=>Math.floor(Date.now()/1000);
function action(id,label,work,primary=false){
  const b=document.createElement('button');
  b.textContent=label;
  if(primary)b.className='primary';
  b.onclick=async()=>{
    if(busy)return;
    busy=true;b.disabled=true;notice('');
    try{await work()}catch(err){notice(err.message||'Action interrupted')}
    finally{busy=false;b.disabled=false;draw()}
  };
  $(id).append(b);
}
function explorer(id,label,type,value){
  const a=document.createElement('a');
  a.target='_blank';a.rel='noopener';a.textContent=label;
  a.href='https://explorer.solana.com/'+type+'/'+value+'?cluster=devnet';
  $(id).append(a);
}
async function api(method,args={}){
  const url=new URL('/api',server);
  if(url.protocol!=='https:'&&url.origin!=='http://localhost:8787')throw Error('Use a secure lobby endpoint');
  const res=await fetch(url,{method:'POST',headers:{'content-type':'application/json'},
    body:JSON.stringify({method,session,...args}),signal:AbortSignal.timeout(45000)});
  if(!res.ok)throw Error('Lobby offline. Base recovery remains available.');
  const data=await res.json();
  if(data.error)throw Error(data.error);
  return data;
}
const sessionKey=()=>['clock',c.program,wallet].join('/');
const pendingKey=()=>sessionKey()+'/pending';
async function authenticate(){
  const {message,nonce}=await api('challenge',{wallet:String(wallet)});
  const lines=message.split('\n');
  const expires=Date.parse(lines[5]);
  if(lines.length!==6||lines[0]!=='Clock Out sign in'||lines[1]!==location.origin||
    lines[2]!=='Solana devnet'||lines[3]!==String(wallet)||lines[4]!==nonce||!/^[a-f0-9]{64}$/.test(nonce)||
    !(expires>Date.now()&&expires<=Date.now()+90000))throw Error('Invalid login challenge');
  const signed=await provider.signMessage(new TextEncoder().encode(message),'utf8');
  ({session}=await api('verify',{nonce,signature:bs58.encode(signed.signature)}));
  sessionStorage.setItem(sessionKey(),session);
  await refresh();
}
async function connect(reuse=false){
  c=await network(config(import.meta.env.VITE_CLOCK_PROGRAM,import.meta.env.VITE_CLOCK_MINT));
  if(!provider)throw Error('Use a compatible Solana wallet with devnet SOL for fees and account rent.');
  const connected=await provider.connect(reuse?{onlyIfTrusted:true}:undefined);
  wallet=key(connected.publicKey);
  session=sessionStorage.getItem(sessionKey());
  if(session){
    try{if((await api('resume')).wallet!==String(wallet))session=null}catch{session=null}
  }
  pending=JSON.parse(localStorage.getItem(pendingKey())||'null');
  match=invite||pending?.match;
  if(match){try{match=String(key(match))}catch{match=null;throw Error('Invalid match address')}}
  await refresh();
  if(!session&&!reuse)await authenticate();
  draw();
}
provider?.on?.('accountChanged',pk=>{
  if(wallet&&String(pk)!==String(wallet)){
    sessionStorage.removeItem(sessionKey());
    session=null;
    if(!pk&&snapshot?.started&&!terminal){
      notice('Wallet disconnected · Combat remains connected');
      return;
    }
    if(pk)sessionStorage.setItem('clock/reconnect','1');
    location.replace(location.pathname);
  }
});
async function checkPending(){
  if(!pending)return;
  const [s]=(await base.getSignatureStatuses([pending.sig],{searchTransactionHistory:true})).value;
  if(!s&&await base.getBlockHeight()<=pending.height||s&&!s.err&&s.confirmationStatus!=='finalized')return;
  const failed=!s||s.err;
  if(failed&&pending.newMatch){match=null;window.history.replaceState({},'',location.pathname)}
  pending=null;localStorage.removeItem(pendingKey());historyAt=0;
  notice(failed?'Transaction failed or expired. Recheck your balance and try again.':'Finalized on Solana devnet');
}
async function transact(ix,id,newMatch=false){
  if(pending)return checkPending();
  const latest=await base.getLatestBlockhash();
  const tx=new Transaction({...latest,feePayer:wallet}).add(...[ix].flat());
  const signed=await provider.signTransaction(tx);
  if(!signed.signature||!signed.verifySignatures())throw Error('Wallet approval required');
  pending={sig:bs58.encode(signed.signature),height:latest.lastValidBlockHeight,match:String(id),newMatch};
  localStorage.setItem(pendingKey(),JSON.stringify(pending));
  match=String(id);
  window.history.replaceState({},'','?match='+match);
  try{await base.sendRawTransaction(signed.serialize(),{preflightCommitment:'finalized'})}
  finally{draw()}
}
async function lock(){
  if(balance<10n)throw Error('Claim free CLOCK first. You also need devnet SOL for fees and rent.');
  await network(c);
  if(match){
    const fresh=await read(c,match);
    if(fresh.state||fresh.join<=now()||fresh.host.equals(wallet))throw Error('This invite is closed');
    await transact(join(c,fresh,wallet),match);
  }else{
    const {id,ix}=create(c,wallet,crypto.getRandomValues(new Uint8Array(16)));
    await transact([ix],id,true);
  }
}
async function recover(){
  await network(c);
  const fresh=await read(c,match);
  const ix=await recovery(c,fresh,wallet);
  if(ix.length)await transact(ix,match);
  else notice('No action due on base yet.');
}
function showProof(){
  const token=[match,e.state,e.refunds].join('/');
  if(proofBusy||proof===token||Date.now()-proofAt<8000)return;
  proofBusy=true;proofAt=Date.now();
  receipts(c,e).then(rows=>{
    txt('proof','');
    for(const item of rows)explorer('proof',role[item.seat]+' · Verified transfer ↗','tx',item.signature);
    proof=token;
  }).catch(err=>txt('proof',err.message)).finally(()=>proofBusy=false);
}
function draw(){
  const fighting=!!snapshot?.started&&!terminal&&e?.state===1&&e.deadline>now();
  root.classList.toggle('in-game',fighting);
  $('fight').hidden=!fighting;
  if(fighting||busy)return;

  $('actions').replaceChildren();
  $('pending').replaceChildren();
  if(!wallet){
    txt('details','One last fight before the shift ends.');
    return action('actions','Connect Wallet',()=>connect(),true);
  }
  txt('account',short(wallet)+'   /   '+balance+' CLOCK');
  if(pending){
    explorer('pending','Pending '+short(pending.sig)+' ↗','tx',pending.sig);
    action('pending','Check status',refresh);
  }
  if(match)explorer('actions','Match '+short(match)+' ↗','address',match);
  const button=(label,work,primary=true)=>{if(!pending)action('actions',label,work,primary)};
  if(match&&!e){txt('details','Checking match on Solana…');return}
  const stake=e?.stake??10;
  const time=e?Math.max(0,(e.deadline||e.join)-now()):0;
  if(!e||(!e.state&&seat===-1&&time)){
    txt('details',(e?'Join '+short(e.host)+'  ·  '+time+'s left\n':'')+
      'You lock '+stake+'  +  opponent '+stake+'  →  winner gets '+stake*2+' CLOCK\n'+
      'First to 3 KOs or lead at 90s. Ties get 20s overtime. Reconnect within 15s or forfeit.\n'+
      '120s to join. Both deposits are refundable if unsettled 10 minutes after funding, even after a provisional win.\n'+
      'The referee can misreport hits or disconnects. No redemption or platform fee. Devnet SOL pays fees and account rent.');
    if(!session)button('Sign in to play',authenticate);
    else{
      button('Lock '+stake+' CLOCK',lock);
      button('Claim 100 free CLOCK',async()=>{
        const data=await api('tap');notice('Faucet finalized · '+short(data.signature));await refresh();
      },false);
    }
  }else if(!e.state){
    txt('details',stake+' CLOCK locked  ·  '+time+'s\nWaiting for a CEO\n'+match);
    if(time)button('Copy invite link',async()=>{await navigator.clipboard.writeText(location.href);notice('Invite copied')});
    if(seat===0||!time)button(time?'Cancel & refund':'Refund host',recover,false);
  }else if(e.state===1){
    const remaining=Math.floor(time/60)+'m '+time%60+'s';
    txt('details','10 + 10 CLOCK locked  ·  '+remaining+' to settle\n'+
      (terminal||liveResult?.phase===2?'ER result · '+(result[liveResult?.outcome]||'pending')+'\nReturning to Solana…':
        seat<0?'Both seats filled':'You are the '+role[seat]+'\n'+(snapshot?'Developer '+(snapshot.ready[0]?'ready':'waiting')+'  /  CEO '+(snapshot.ready[1]?'ready':'waiting'):'Waiting for the game channel')));
    if(!session&&seat>=0&&!terminal)button('Sign in to reconnect',authenticate);
    if(snapshot&&channel&&!terminal&&!snapshot.ready[seat]&&time>180)button('Ready',()=>channel.send({type:'ready'}));
    button(time?'Check & settle on Solana':'Start timeout refunds',recover,false);
  }else{
    const paid=e.state===4;
    const delta=paid?(seat===e.outcome-1?'+10':'−10'):'0';
    txt('details',result[e.outcome]+'  ·  '+e.score.join(' – ')+'\n'+
      (paid?'Paid 20 CLOCK':e.state===2?'Refunding deposits…':'Refunded 10 CLOCK per deposit')+
      (seat<0||e.state===2?'':'\nNet '+delta+' CLOCK  ·  SOL costs separate'));
    if(e.state===2)button('Refund next seat',recover);
    else button('New match',()=>location.assign(location.pathname));
    if(paid||e.refunds)showProof();
  }
}
function receive(msg){
  if(msg.type==='terminal'){
    terminal=true;liveResult=msg.result||liveResult;txt('link','Game complete');draw();return;
  }
  if(msg.type==='checking')txt('link','Awaiting ER confirmation');
  if(!['welcome','state'].includes(msg.type))return;
  const s=msg.snapshot||msg;
  if(msg.type==='state'&&snapshot&&s.frame<=snapshot.frame)return;
  view.accept(s,msg.type==='welcome');
  const changed=!snapshot||snapshot.started!==s.started||String(snapshot.ready)!==String(s.ready);
  snapshot=s;
  txt('link',s.paused?'Paused · 15s reconnect window':s.checking?'Confirming with ER…':'Room connected');
  txt('score','DEV  '+s.players[0][8]+' HP   /   '+s.score.join(' – ')+'   /   '+s.players[1][8]+' HP  CEO');
  txt('controls',(s.phase==='count'?'Overtime assigned · Get ready':s.phase==='overtime'?'Overtime':'20 CLOCK')+'  ·  '+Math.ceil(s.time)+
    's   /   WASD + Shift · Space jump · Hold Tab to squat · J K'+(seat?' L':'')+' fight   ·   C grab / throw   ·   Q smash');
  if(changed)draw();
}
async function room(){
  if(connecting||channel||terminal||!session||seat<0||e?.state>1||Date.now()-lastTicket<1500)return;
  connecting=true;lastTicket=Date.now();
  try{
    if(e.state===1&&!view){
      txt('link','Loading arena…');
      const {presentation}=await import('./duel-view.js');
      view=await presentation(seat,m=>channel?.send(m));
    }
    const data=await api('ticket',{match});
    if(!data.ticket){txt('link',data.status);return}
    if(terminal||!view||e?.state!==1)return;
    let ended=false;
    const link=await connectRoom(server,data.ticket,receive,failed=>{
      ended=true;channel=null;forceWS||=failed;
      if(!terminal){txt('link','Reconnecting…');setTimeout(room,1550)}
    },forceWS);
    if(!ended)channel=link;
  }catch{txt('link','Lobby unavailable · Retry or reload to sign in')}
  finally{connecting=false}
}
async function subscribe(){
  if(subscribed)return;
  subscribed=true;
  try{
    await checkER();
    const show=info=>{
      if(e.state!==1)return;
      const d=duel(c,e,info);
      if(!d.armed||d.seq<(liveResult?.seq??0))return;
      liveResult=d;
      txt('rollup','ER  '+d.score.join(' – ')+'  ·  #'+d.seq+(d.phase===2?'  ·  '+result[d.outcome]:''));
    };
    show(await er.getAccountInfo(e.duel));
    er.onAccountChange(e.duel,info=>{try{show(info)}catch{txt('rollup','ER unavailable')}});
  }catch{subscribed=false;txt('rollup','Checking ER…')}
}
async function refresh(){
  if(!wallet||refreshing)return;
  refreshing=true;
  try{
    if(pending)await checkPending();
    if(match&&!pending?.newMatch){
      e=await read(c,match);
      seat=[e.host,e.guest].findIndex(k=>k.equals(wallet));
      if(e.state===1&&e.delegated)subscribe();
      if(e.state<=1&&(e.deadline||e.join)>now())room();
      if(e.state>1){terminal=true;channel?.close();view?.stop();view=null;txt('link','')}
    }
    if(!snapshot?.started||e?.state>=2){
      const address=ata(wallet,c.mint),info=await base.getAccountInfo(address);
      balance=info?unpackAccount(address,info).amount:0n;
      if(Date.now()-historyAt>30000){
        historyAt=Date.now();
        matches(c,wallet).then(rows=>{
          $('history').replaceChildren();
          for(const row of rows.filter(row=>String(row.id)!==match)){
            const a=document.createElement('a');
            a.href='?match='+row.id;
            a.textContent=['Open','Funded','Refunding','Refunded','Paid'][row.state]+' '+short(row.id);
            $('history').append(a);
          }
        }).catch(()=>txt('history','Match history temporarily unavailable'));
      }
    }
    lastBase=Date.now();
  }catch(err){notice(err.message)}
  finally{refreshing=false;draw()}
}
draw();
if(provider&&Object.keys(sessionStorage).some(k=>k.startsWith('clock/'))){
  sessionStorage.removeItem('clock/reconnect');
  connect(true).catch(()=>draw());
}
setInterval(()=>{
  if(wallet&&Date.now()-lastBase>(pending?1300:3500))refresh();
  if(e?.state===1&&!channel&&!terminal&&e.deadline>now())room();
  if(wallet&&e&&e.state<=1&&(!snapshot?.started||e.deadline<=now()))draw();
},1000);
