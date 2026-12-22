import { project, px, modelScale } from './game.js';
import { rules } from './rules.js';
import { roomAt } from './arena.js';

// Miniatures reuse the owner's current frame, UVs and material in both renderers.
function specialArt(scene,sprite){
  const miniatures=[], props=[];
  return (game,index)=>{
    for(const m of miniatures)m.visible=false;
    for(const s of props)s.mesh.visible=false;
    let count=0,items=0;
    for(const s of game.summons){
      const at=project(s.pos), room=roomAt(at);
      if(room!=='rooftop' && game.reveal[room]<.35)continue;
      if(s.kind==='mini'){
        const source=index[s.owner.id];
        if(!source.visible)continue;
        let m=miniatures[count];
        if(!m || m.type!==source.type){
          if(m)scene.remove(m);
          m=miniatures[count]=source.clone(false);
          scene.add(m);
        }
        count++;
        m.visible=true;
        m.material=source.material;
        m.geometry=source.geometry;
        if(m.center)m.center.copy(source.center);
        m.scale.copy(source.scale).multiplyScalar(.46);
        const origin=project(s.owner.pos);
        const hop=4*Math.abs(Math.sin(game.clock*14+s.side));
        m.position.set(at.x+(source.position.x-origin.x)*.46,-at.y+(source.position.y+origin.y)*.46+hop,0);
        m.renderOrder=at.y+.2;
        continue;
      }
      const item=props[items++]??=sprite(scene,170,170,85);
      item.mesh.visible=true;
      item.place({x:at.x,y:at.y-60},at.y+.16);
      item.draw(c=>{
        c.lineWidth=3;c.strokeStyle='#17121b';
        if(s.kind==='decoy'){
          c.fillStyle='#865333';c.fillRect(-26,52,52,8);
          const board=new Path2D('M-21 55L-18 7L-32 22L-41 10L-25 -23L-10 -27L-16 -51L0 -60L16 -51L10 -27L25 -23L41 10L32 22L18 7L21 55L5 55L0 20L-5 55Z');
          c.fillStyle='#d49a55';c.fill(board);c.stroke(board);
          c.fillStyle='#312227';c.fillRect(-8,-43,4,5);c.fillRect(4,-43,4,5);
          c.fillRect(-5,-35,10,2);
          c.fillStyle='#f9db9b';c.fillRect(-23,-10,46,17);
          c.fillStyle='#633725';c.font='bold 12px sans-serif';c.textAlign='center';c.fillText('WFH',0,3);
          return;
        }
        c.rotate(Math.atan2((s.vx+s.vz)*2/3,s.vx-s.vz));
        for(const sign of [-1,1]){
          c.save();c.rotate(sign*(.27+.17*Math.sin(game.clock*24)));
          const blade=new Path2D('M-35 -4L62 -4Q57 5 12 7L-35 4Z');
          c.fillStyle='#e6faff';c.fill(blade);c.stroke(blade);
          c.beginPath();c.ellipse(-44,0,15,10,0,0,2*Math.PI);
          c.lineWidth=10;c.stroke();c.strokeStyle='#ff4c28';c.lineWidth=5;c.stroke();
          c.restore();
        }
        c.fillStyle='#182734';c.beginPath();c.arc(0,0,5,0,Math.PI*2);c.fill();
      });
    }
  };
}

export function matchArt(scene,sprite) {
  const drawSpecials=specialArt(scene,sprite);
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
      const hidden=(f.respawn>0 && (!game.match?.active || !f.ragdoll || f.recovering)) || f.absent>0 || (room!=='rooftop' && !game.humans.includes(f) && game.reveal[room]<.35);
      const mesh=index[f.id];
      mesh.visible=!hidden && !f.remote;
      if(!game.match || hidden || f.respawn || (f.remote && !game.humans.includes(f)))continue;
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
      if(f.wind || f.protection || f.boost || f.armor || f.coffee || f.family || f.review || f.remote || f.meeting){
        ring.mesh.visible=true;
        ring.place(project(f.meeting?f.meetingAt:{...f.pos,y:0}),p.y-.1);
        ring.draw(c=>{
          const r=f.wind?rules.radius*px:f.meeting?64:40;
          c.beginPath();c.ellipse(0,0,r,r*2/3,0,0,Math.PI*2);
          c.fillStyle=color+'28';c.fill();
          c.strokeStyle=f.protection||f.armor?'#ffda75':f.review?'#ff4731':color;c.lineWidth=2;c.stroke();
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
    drawSpecials(game,index);
  };
}
