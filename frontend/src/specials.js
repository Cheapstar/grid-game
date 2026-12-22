import { distance } from './navigation.js';
import { rules } from './rules.js';

export const specials={
  worker:'Rage Quit', intern:'Notice Period', sales:'Production Crash',
  accountant:'Coffee Overdose', support:'Reply All', designer:'Work From Home',
  ceo:'Mandatory Meeting', hr:'Performance Review', project:'Deadline Extension',
  engineering:'Micromanagement', finance:'Cost Cutting', operations:"We're a Family",
};

const buffs=['armor','coffee','haste','boost','minions','remote','family'];
export const timers=[...buffs,'review','meeting'];
export function status(f){
  if(f.wind)return specials[f.character.id];
  return [[f.armor,'Stagger proof'],[f.coffee,'Overdose'],[f.review,'Damage down'],
    [f.family,'Linked'],[f.meeting,'Meeting'],[f.minions,'Minis'],[f.remote,'Remote']]
    .filter(([time])=>time>0).map(([,label])=>label).join(' · ');
}
const active=f=>!f.respawn&&!f.absent;
const allies=(game,f)=>game.fighters.filter(a=>a!==f&&a.team===f.team&&active(a));
function extension(game,f){
  return allies(game,f).filter(a=>buffs.some(k=>a[k]>0))
    .sort((a,b)=>distance(f.pos,a.pos)-distance(f.pos,b.pos))[0];
}
export function unavailable(game,f){
  if(f.character.id==='project'&&!extension(game,f))return 'Needs an ally with a buff';
  if(f.character.id==='operations'&&!allies(game,f).length)return 'Needs a teammate';
}

export function cast(game,f,blocked){
  if(unavailable(game,f)){f.ability=0;return;}
  const nearby=game.fighters.filter(e=>e.team!==f.team&&e.vulnerable&&
    distance(f.pos,e.pos)<=rules.radius&&!blocked(f.pos,e.pos));
  const hit=(e,damage,power)=>game.damage(f,e,damage,power,'faction');
  const create=(kind,extra={})=>game.summons.push({kind,owner:f,pos:{...f.pos,y:0},...extra});
  switch(f.character.id){
    case 'worker':
      game.shock=1;
      for(const e of nearby)hit(e,rules.factionDamage,1.65);
      break;
    case 'intern': f.armor=4;break;
    case 'sales':
      game.shock=1;
      for(const e of nearby)if(e.pos.y<.35)hit(e,28,1.32);
      break;
    case 'accountant': f.coffee=5;break;
    case 'support':
      for(const e of nearby)hit(e,14,.74);
      break;
    case 'designer':
      f.remote=2;
      create('decoy');
      break;
    case 'ceo':
      for(const e of nearby){
        e.meeting=1.35;
        e.meetingAt={...f.pos};
        hit(e,rules.factionDamage,0);
      }
      break;
    case 'hr':
      for(const e of nearby)e.review=5;
      break;
    case 'project': {
      const ally=extension(game,f);
      const key=buffs.find(k=>ally[k]>0);
      if(key==='family'){
        for(const a of game.fighters)if(a.team===ally.team && a.family)a.family+=3;
      }else ally[key]+=3;
      break;
    }
    case 'engineering':
      f.minions=5;
      for(const side of [-1,1])create('mini',{side});
      break;
    case 'finance': {
      const yaw=Math.atan2(f.other.pos.x-f.pos.x,f.other.pos.z-f.pos.z);
      create('scissors',{vx:Math.sin(yaw)*10,vz:Math.cos(yaw)*10,life:1});
      break;
    }
    case 'operations':
      for(const a of [f,...allies(game,f)])a.family=5;
      break;
  }
}

export function tickSummons(game,dt,blocked){
  game.summons=game.summons.filter(s=>{
    const {owner,pos,kind}=s;
    if(owner.respawn)return false;
    if(kind==='decoy')return owner.remote>0;
    const foes=game.fighters.filter(e=>e.team!==owner.team&&e.vulnerable);
    if(kind==='mini'){
      if(!owner.minions)return false;
      const aim=foes.filter(e=>!blocked(pos,e.pos)).sort((a,b)=>distance(pos,a.pos)-distance(pos,b.pos))[0];
      if(!aim)return true;
      const yaw=Math.atan2(aim.pos.x-pos.x,aim.pos.z-pos.z)+s.side*.28;
      s.vx=Math.sin(yaw)*4.6;s.vz=Math.cos(yaw)*4.6;
    }else if((s.life-=dt)<=0)return false;
    const next={x:pos.x+s.vx*dt,y:0,z:pos.z+s.vz*dt};
    if(blocked(pos,next))return kind==='mini';
    s.pos=next;
    const victim=foes.find(e=>distance(next,e.pos)<(kind==='mini'?.5:.73)&&!blocked(next,e.pos));
    if(!victim)return true;
    game.damage(owner,victim,kind==='mini'?7:23,kind==='mini'?.48:1.18,'faction');
    return false;
  });
  for(const f of game.fighters){
    if(f.minions && !game.summons.some(s=>s.owner===f && s.kind==='mini'))f.minions=0;
  }
}
