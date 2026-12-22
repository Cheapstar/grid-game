import { rules } from './rules.js';
import { distance } from './navigation.js';

export const women = new Set(['hr','operations','project','designer','accountant','support']);
const messages = {
  affair:'Private meeting accepted.',
  week:'Work-life balance has been discontinued. Grab a coffee!',
  fired:'FIRED!  ·  Move out of the stamp zone',
};
function participants(game) {
  const bots=game.fighters.filter(f=>!game.humans.includes(f)&&!f.respawn&&!f.ragdoll);
  for(const a of bots){
    const b=bots.find(b=>a.team!==b.team && women.has(a.character.id)!==women.has(b.character.id));
    if(b)return [a,b];
  }
}

export function cancelEvent(game) {
  const m=game.match;
  if(!m?.incident)return;
  for(const f of game.fighters){
    if(f.absent)f.protection=rules.guard;
    f.date=null;
    f.box=false;
    f.absent=f.haste=f.boost=0;
    f.player.slump=false;
    f.player.speedFactor=1;
  }
  game.props=game.props.filter(p=>p.kind!=='coffee');
  m.incident=null;
}

export function startEvent(game,forced) {
  const m=game.match;
  if(!m || !m.incidents || m.phase!=='fight' || m.incident)return;
  const pair=game.fighters.length>2 && participants(game);
  const available=pair?['week','fired','affair']:['week','fired'];
  const pick=arr=>arr[Math.floor(m.random()*arr.length)];
  if(!m.pool.length)m.pool=[...available];
  const name=forced??pick(m.pool.filter(n=>available.includes(n)));
  if(!name || !available.includes(name))return;
  const target=pick(game.fighters.filter(f=>!f.team&&!f.respawn));
  if(name==='fired' && !target)return;
  m.pool=m.pool.filter(n=>n!==name);
  m.next=m.elapsed+rules.interval;
  const event=m.incident={name,age:0,message:messages[name],length:8};
  m.history.push({name,at:m.elapsed});
  if(name==='affair'){
    event.pair=pair;
    event.length=12;
    for(const f of pair){ f.date=pair.find(a=>a!==f);f.replan=0; }
  }
  if(name==='week'){
    for(const [i,anchor] of game.coffeePads.entries()){
      game.props.push({...anchor,id:'coffee'+i,kind:'coffee',state:'floor',age:0});
    }
  }
  if(name==='fired'){
    event.target=target;
    event.at={...target.pos,y:0};
    event.length=6;
  }
}

export function incidents(game,dt) {
  const m=game.match;
  if(!m?.incidents || m.phase!=='fight')return;
  if(m.next<=m.elapsed)startEvent(game);
  const ev=m.incident;
  if(!ev)return;
  ev.age+=dt;
  if(ev.age>=ev.length)return cancelEvent(game);
  if(ev.name==='week'){
    for(const f of game.fighters){
      if(f.respawn)continue;
      for(const mug of game.props){
        if(mug.kind==='coffee' && mug.state==='floor' && distance(mug,f.pos)<.74){
          mug.state='consumed';
          f.haste=3.6;
        }
      }
      f.player.slump=!f.team && ev.age<4 && !f.haste;
    }
  }else if(ev.name==='affair'){
    const [a,b]=ev.pair;
    if(!ev.depart && distance(a.pos,b.pos)<1.4 && !a.ragdoll&&!b.ragdoll){
      ev.depart=ev.age+.55;
      ev.length=ev.depart+4;
      for(const f of ev.pair){ f.keys.clear(); f.player.slump=true; }
    }
    if(ev.depart && ev.age>=ev.depart)for(const f of ev.pair)f.absent=ev.length-ev.age;
  }else if(ev.name==='fired'){
    const f=ev.target;
    if(ev.age>=1.6 && !ev.stamped){
      ev.stamped=true;
      f.box=f.vulnerable && distance(f.pos,ev.at)<1.04;
      ev.message=f.box?'Exit interview · Drop the box for extra knockback':'Stamp dodged!';
    }
    if(f.box && ev.age>=3){
      f.box=false; f.boost=3;
      ev.message='Severance paid · Knockback up';
    }
  }
}
