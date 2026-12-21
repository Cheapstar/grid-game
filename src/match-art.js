import { project, px, modelScale } from './game.js';
import { rules } from './rules.js';
import { roomAt } from './arena.js';

export function matchArt(scene,sprite) {
  const slots=[];
  const stamp=sprite(scene,166,100,50);
  stamp.draw(c=>{
    c.rotate(-.21);
    c.strokeStyle=c.fillStyle='#ff4731';c.lineWidth=4;
    c.strokeRect(-60,-24,120,48);
    c.font='italic 800 38px "Barlow Condensed"';c.textAlign='center';c.fillText('FIRED!',0,13);
  });
  return (game,index,grip)=>{
    const incident=game.match?.incident;
    stamp.mesh.visible=incident?.name==='fired' && incident.age<1.6;
    if(stamp.mesh.visible)stamp.place(project(incident.at),2300);
    for(const s of slots)for(const layer of [s.tag,s.ring,s.hand])layer.mesh.visible=false;
    for(const f of game.fighters){
      const p=project(f.pos);
      const room=roomAt(project({...f.pos,y:0}));
      const hidden=f.respawn>0 || f.absent>0 || (room!=='rooftop' && !game.humans.includes(f) && game.reveal[room]<.35);
      const mesh=index[f.id];
      mesh.visible=!hidden;
      if(!game.match || hidden)continue;
      const color=f.team?'#ff9466':'#84f3ff';
      const slot=slots[f.id]??={tag:sprite(scene,124,47,46),ring:sprite(scene,565,390,195,1),hand:sprite(scene,138,128,64)};
      const {tag,ring,hand}=slot;
      tag.place({x:p.x,y:p.y-115},2140);
      tag.mesh.visible=true;
      const human=game.humans.includes(f);
      const name=game.options.online?(human?'YOU':f.team?'CEO':'DEV'):human?'P'+(f.id+1):'CPU';
      const label=[name,f.hp,f.team,!!f.protection,f.held?.kind].join();
      if(slot.label!==label){
        slot.label=label;
        tag.draw(c=>{
          c.fillStyle='#08131cf2';c.fillRect(-34,-18,68,9);
          c.fillStyle=f.protection?'#ffea83':color;
          c.fillRect(-32,-16,64*f.hp/rules.hp,5);
          c.fill(new Path2D(f.team?'M-6 0H6L0 -8Z':'M-5 -4L0 -8L5 -4L0 0Z'));
          c.font='italic 800 16px "Barlow Condensed"';c.textAlign='center';
          c.strokeStyle='#0b1219'; c.lineWidth=4;
          const title=name+(f.held?' · '+f.held.kind.toUpperCase():'');
          c.strokeText(title,0,-21);c.fillText(title,0,-21);
        });
      }
      if(f.wind || f.protection || f.boost){
        ring.mesh.visible=true;
        ring.place(project({...f.pos,y:0}),p.y-.1);
        ring.draw(c=>{
          const r=f.wind?rules.radius*px:40;
          c.beginPath();c.ellipse(0,0,r,r*2/3,0,0,Math.PI*2);
          c.fillStyle=color+'28';c.fill();
          c.strokeStyle=f.protection?'#ffda75':color;c.lineWidth=2;c.stroke();
          if(f.wind){
            c.setLineDash([12,12]);
            const q=r*(f.team?f.wind/rules.warning:1-f.wind/rules.warning);
            c.beginPath();c.ellipse(0,0,q,q*2/3,0,0,Math.PI*2);c.stroke();
          }
        });
      }
      const tool=f.box?'box':f.move?.accessory??f.move?.gear;
      if(!tool && !f.move?.paper)continue;
      hand.mesh.visible=true;
      hand.place(f.box?{x:p.x,y:p.y-55}:grip?.(f,f.move?.strikeHand==='left'?'offhand':'grip') ?? project(f.grip),1988);
      hand.draw(c=>{
        c.rotate((f.t-.36)*f.dir*2.2);
        if(tool==='tie'){
          c.scale(f.dir,1);
          c.lineWidth=5;c.strokeStyle='#ad2732';c.beginPath();
          c.moveTo(0,0);c.quadraticCurveTo(21,Math.sin(f.t*14)*20,54,0);c.stroke();
        }else if(f.move?.paper){
          c.fillStyle='#fff6d6';
          for(let i=0;i<9;i++){c.rotate(.7);c.fillRect(70*f.t,0,12,9);}
        }else{
          const w=tool==='box'?24:tool==='tablet'?10:15;
          c.fillStyle=tool==='box'?'#d79554':tool==='binder'?'#ba5039':'#343445';
          c.strokeStyle='#13141c';c.lineWidth=2;
          c.fillRect(-w,-15,w*2,30);c.strokeRect(-w,-15,w*2,30);
          c.fillStyle=tool==='tablet'?'#85ddf4':'#ffce89';c.fillRect(-w+2,-12,w*2-4,tool==='tablet'?24:3);
        }
      });
    }
  };
}
