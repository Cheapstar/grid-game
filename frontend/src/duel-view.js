import {strikePoint} from '#motion';
import RAPIER from '@dimforge/rapier3d-compat';
import {Game,project} from './game.js';
import {characters} from './characters/index.js';
import {roomAt,volumes} from './arena.js';
import {createView} from './render.js';

const movement=['KeyW','KeyA','KeyS','KeyD','ShiftLeft','Tab'];
const actions=['KeyJ','KeyK','KeyL','KeyC','KeyQ','Space'];
const aliases={ArrowUp:'KeyW',ArrowDown:'KeyS',ArrowLeft:'KeyA',ArrowRight:'KeyD',ShiftRight:'ShiftLeft'};
export async function presentation(seat,send){
  const [view]=await Promise.all([createView(document.querySelector('#scene')),RAPIER.init()]);
  const game=new Game(undefined,seat?characters.ceo:characters.worker,{mode:'duel',incidents:false,online:true});
  game.props.length=1;
  const actors=seat?[game.rival,game]:game.fighters;
  for(const f of actors){
    f.gear=null;
    // Presentation follows the network stun clock, with no local physics impulses.
    Object.defineProperties(f,{
      ragdoll:{get:()=>['ragdoll','recovering'].includes(f.mode)},
      recovering:{get:()=>f.mode==='recovering'}
    });
  }
  let mask=0,edges=[],edge=0,seq=0,latest,previous,received=0,last=performance.now();
  window.addEventListener('keydown',e=>{
    if(e.altKey||e.metaKey||e.ctrlKey||!latest?.started)return;
    if(e.code==='Space'||e.code==='Tab')e.preventDefault();
    if(e.repeat)return;
    const move=movement.indexOf(aliases[e.code]||e.code),action=actions.indexOf(e.code);
    if(move>=0){mask|=1<<move;e.preventDefault()}
    if(action>=0&&edges.length<6)edges.push([++edge,action]);
  });
  window.addEventListener('keyup',e=>{mask&=~(1<<movement.indexOf(aliases[e.code]||e.code))});
  window.addEventListener('blur',()=>{mask=0});
  const timer=setInterval(()=>send({type:'input',seq:++seq,mask,edges}),1000/30);
  function accept(s,reconnect=false){
    if(reconnect){seq=0;edge=0;edges=[];mask=0;latest=null}
    if(latest&&s.frame<=latest.frame)return;
    previous=latest||s;
    latest=s;received=performance.now();
    edges=edges.filter(([n])=>n>s.ack[seat]);
  }
  view.renderer.setAnimationLoop(now=>{
    const dt=Math.max(0,Math.min(.08,(now-last)/1000));last=now;
    if(!latest)return;
    const s=latest;
    const blend=Math.max(0,Math.min(1,(now-received)/50));
    game.clock+=dt;
    game.impacts=(s.impacts??[]).map(([x,y,angle,power,age])=>({
      x,y,angle,power,age:age+Math.max(0,now-received)/1000,
    }));
    Object.assign(game.match,{phase:s.phase,time:s.time,score:s.score});
    const [state,owner,x,y,z,age,vx,vz]=s.mug;
    const mug=game.props[0];
    Object.assign(mug,{state,owner:actors[owner],x,y,z,age,vx,vz});
    actors.forEach((f,i)=>{
      const [x,y,z,yaw,mode,clip,t,stride,hp,respawn,protection,vy,grounded,hit,impactDir,power]=s.players[i];
      const p=f.player;
      const old=previous.players[i];
      let pos={x,y,z};
      if(i!==seat){
        for(const [j,k] of ['x','y','z'].entries())pos[k]=old[j]+(pos[k]-old[j])*blend;
      }else if(Math.hypot(p.pos.x-x,p.pos.z-z)<.85){
        // Predict horizontal locomotion only. Ease back to each authoritative position.
        const dx=!!(mask&8)-!!(mask&2),dy=!!(mask&4)-!!(mask&1);
        const moving=!(mask&32)&&s.started&&!s.checking&&!s.paused&&!respawn&&['fight','overtime'].includes(s.phase)&&
          ['idle','walk','run'].includes(mode)&&now-received<160;
        const speed=moving?(mask&16?p.profile.movement.runSpeed:p.profile.movement.walkSpeed):0;
        const k=dt*speed/(Math.SQRT2*(Math.hypot(dx,dy)||1));
        const correction=Math.exp(-dt*15);
        pos.x+=(p.pos.x+(dx+dy)*k-x)*correction;
        pos.z+=(p.pos.z+(dy-dx)*k-z)*correction;
      }
      const held=state==='held'&&owner===i?mug:null;
      Object.assign(f,{hp,respawn,protection,held,room:roomAt(project({...pos,y:0}),f.room)});
      const move=f.character.moves[mode];
      const trail=p.mode===mode&&t>=p.t?p.move?.trail??[]:[];
      Object.assign(p,{pos,yaw,mode,t,stride,vy,grounded,hit,impactDir,power,time:game.clock,carrying:!!held,
        move:move?{...move,name:mode,trail,clip:clip||mode}:null});
      const down=mode==='ragdoll'||mode==='recovering';
      p.skeleton=p.animator.update(dt,{action:clip||mode,t,
        stride,vy,airborne:!down&&!grounded,
        time:game.clock,carrying:!!held,speed:p.profile.movement[mode+'Speed']??0});
      if(move?.strikeHand||move?.strikeFoot){
        const elapsed=(t-move.contact)*move.duration;
        if(elapsed>=-.105&&elapsed<=.045&&trail.at(-1)?.frame!==s.frame){
          const point=strikePoint(p.move,p.skeleton);
          if(point)trail.push({origin:pos,yaw,point,frame:s.frame});
          if(trail.length>6)trail.shift();
        }
      }
    });
    for(const k of Object.keys(volumes)){
      const inside=k==='office'?game.indoor:game.room===k;
      game.reveal[k]=Math.max(0,Math.min(1,game.reveal[k]+(inside?1:-1)*dt/.3));
    }
    view.render(game);
  });
  return {accept,stop(){clearInterval(timer);view.renderer.setAnimationLoop(null);game.dispose()}};
}
