import plan from '../../concept/Clock-Out-Plan-Art/art/interior.png';
import { building, skyline, skylineBounds, wallBottom } from './exterior.js';
import { office, footprint, walls, fixtures, volumes, doors, pads, anchors } from './arena.js';

function polygon(c, points, fill, stroke, width = 1) {
  c.beginPath();
  points.forEach(([x,y]) => c.lineTo(x,y));
  if (fill) { c.closePath(); c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.stroke(); }
}
function line(c, a, b, stroke, width) { polygon(c, [a,b], null, stroke, width); }
const raised = ([x,y], h) => [x,y-h];
const mid = ([x,y],[a,b],t) => [x+(a-x)*t,y+(b-y)*t];
function glow(c,[x,y],r,light) {
  const grad=c.createRadialGradient(x,y,0,x,y,r);
  grad.addColorStop(0,light); grad.addColorStop(1,'#ef672000');
  c.fillStyle=grad; c.fillRect(x-r,y-r,2*r,2*r);
}
function glass(c,a,b,solid=false,h=144) {
  const A=raised(a,h), B=raised(b,h);
  const grad=c.createLinearGradient(...a,...A);
  grad.addColorStop(0,solid?'#513629':'#0d253759');
  grad.addColorStop(.65,solid?'#94603f':'#618da534');
  grad.addColorStop(1,solid?'#46291b':'#0a213393');
  polygon(c,[a,A,B,b],grad,'#11151b',4);
  const panels=Math.max(1,Math.round(Math.hypot(a[0]-b[0],a[1]-b[1])/71));
  for(let i=0;i<=panels;i++) {
    const at=mid(a,b,i/panels);
    line(c,at,raised(at,h),'#121a22',6);
    line(c,at,raised(at,h),'#626974',1);
    if(!solid && i) {
      const p=mid(a,b,(i-.42)/panels);
      line(c,raised(p,38),raised([p[0]-10,p[1]],h-11),'#ecffff19',9);
    }
  }
  line(c,A,B,'#26313b',9); line(c,raised(A,4),raised(B,4),'#809399',1.4);
  line(c,raised(a,6),raised(b,6),'#ffab51',2);
  line(c,raised(a,h-11),raised(b,h-11),'#fff0a7',2);
}
function lid(c,rect,h) {
  const points=footprint(rect).map(p=>raised(p,h));
  const [a,b,d,e]=points;
  const g=c.createLinearGradient(...a,...d);
  g.addColorStop(0,'#152434');g.addColorStop(.5,'#364150');g.addColorStop(1,'#142431');
  polygon(c,points,g,'#0a171d',10);
  for(let n=1;n<rect[2]/58;n++) {
    const t=n/Math.ceil(rect[2]/58);
    const m=mid(a,b,t),q=mid(e,d,t);
    line(c,m,q,'#101d29',3);line(c,raised(m,2),raised(q,2),'#697078',1);
  }
  polygon(c,[...points,a],null,'#86979d',1.3);
  line(c,a,b,'#17222e',12);line(c,a,b,'#ce9971',1);
}

// Hand-traced texture islands from the supplied illustration. Only fixed
// furniture is sampled. Each piece has its own footprint and depth order.
const islands = {
  cubicle:[[387,575],[389,524],[454,470],[624,496],[622,589],[559,653],[387,613]],
  desk:[[378,404],[378,343],[423,305],[566,332],[565,395],[499,440],[378,421]],
  table:[[489,277],[492,237],[525,226],[631,233],[665,258],[646,317],[534,307]],
  archive:[[731,285],[731,210],[945,245],[939,311]],
  sink:[[275,251],[276,197],[339,208],[339,267]],
};
function bounds(points) {
  const x=points.map(p=>p[0]), y=points.map(p=>p[1]);
  return [Math.min(...x),Math.min(...y),Math.max(...x),Math.max(...y)];
}
function fixture(c,f,art,i) {
  const [l,t,r,b]=bounds(f.points);
  const [u,v,w,d]=f.rect;
  const island=islands[f.kind==='cubicle' && i%2?'desk':f.kind];
  if(island) {
    const [x,y,X,Y]=bounds(island);
    c.save(); c.translate(r,b+7);c.scale(-(r-l)/(X-x),(r-l)/(X-x));c.translate(-x,-Y);
    polygon(c,island,'#302524');
    c.clip(); c.drawImage(art,x,y,X-x,Y-y,x,y,X-x,Y-y);c.restore();
  } else if(f.kind==='stalls') {
    for(let j=0;j<3;j++) {
      const p=office(u+j*w/3,v), q=office(u+(j+1)*w/3,v);
      glass(c,p,q,true,100);
      line(c,raised(p,6),raised(q,6),'#2a1719',7);
      glow(c,raised(mid(p,q,.8),52),4,'#5cfff7');
    }
  } else {
    const [a,p,q,m]=f.points;
    const top=f.points.map(p=>raised(p,67));
    polygon(c,[a,p,top[1],top[0]],'#c8b59e','#27202b',3);
    polygon(c,[a,m,top[3],top[0]],'#665654','#282330',3);
    polygon(c,top,'#ffedcf','#352731',3);
    for(const h of [15,29,54])line(c,raised(a,h),raised(p,h),'#312f38',h===54?12:2);
    line(c,raised(a,63),raised(mid(a,p,.25),63),'#59fff2',3);
    polygon(c,[raised(a,50),raised(p,50),[r+5,b-49],[l+51,b-33]],'#ffeed9');
  }
}

export async function buildFloor(scene,sprite) {
  const art=new Image();
  art.src=plan;
  await art.decode();
  function layer(rect,order,paint,density=1) {
    const [x,y,w,h]=rect;
    const s=sprite(scene,w,h,0,density,0);
    s.place({x,y},order);
    s.draw(c=>{c.translate(-x,-y);paint(c);});
    return s.mesh;
  }
  // One world-space skyline behind the painting. All foreground walls are
  // anchored to the slab, so camera motion cannot open gaps between them.
  layer(skylineBounds,-1100,skyline,.375).material.transparent=false;
  layer([-1010,90,2690,wallBottom-90],-990,building);
  layer([-1050,-350,1780,1200],-980,c=>{
    // Wet paving on the west terrace. Align the tile rows and drains
    // with the glass frontage and let the original surface show through.
    const extension=[office(0,0),office(570,0),[60,655],[0,671],[-510,802]];
    c.save();
    polygon(c,extension,'#333640');c.clip();
    c.transform(1,-.255,0,1,-510,581);
    const wet=c.createLinearGradient(0,0,0,227);
    wet.addColorStop(0,'#141f2a');wet.addColorStop(.5,'#424349');wet.addColorStop(1,'#172736');
    c.fillStyle=wet;c.fillRect(0,0,580,250);
    for(let i=0;i<12;i++) {
      const x=i*51;
      line(c,[x,0],[x,230],'#151b2380',1.8);
      line(c,[x+2,0],[x+2,230],'#c4cde42b');
    }
    for(let y=0;y<250;y+=38)line(c,[0,y],[580,y],'#0c151d7a',1.6);
    for(const x of [67,283,391]){
      glow(c,[x,77],118,'#ff872964');
      for(let y=8;y<220;y+=3){
        const ripple=Math.sin(x*y)*8;
        line(c,[x+ripple-6,y],[x+ripple+7,y+2],'#ffba6238',2);
      }
    }
    c.restore();
    // Feather just the paving overlap before drawing the rail and office.
    c.save();
    c.globalCompositeOperation='destination-out';
    const fade=c.createLinearGradient(0,0,56,0);
    fade.addColorStop(0,'#0000');fade.addColorStop(1,'#000');
    c.fillStyle=fade;c.fillRect(0,390,80,320);
    c.restore();
    glass(c,[-510,801],[0,670],false,66);
    glass(c,office(0,0),[-510,801],false,66);
    polygon(c,footprint(volumes.office),'#795740','#202432',8);
    c.save();c.clip();
    for(let x=0;x<1220;x+=48)for(let y=0;y<750;y+=48){
      const v=Math.sin(x*43+y*105)*5;
      polygon(c,footprint([x,y,48,48]),'hsl(25 33% '+(38+v)+'%)','#503937a8',1);
    }
    for(const [x,y] of [[400,421],[697,350],[1080,172],[156,196],[567,75],[250,677],[713,647]]) {
      glow(c,office(x,y),235,'#ffd98691');
    }
    for(const f of fixtures){
      c.shadowBlur=19;c.shadowColor='#170f15';c.shadowOffsetY=8;
      polygon(c,f.points,'#231c24b3');
    }
    c.restore();
    for(const [from,to] of doors){
      c.save();const a=office(from,0),b=office(to,0);
      c.globalCompositeOperation='lighter';
      glow(c,mid(a,b,.5),99,'#f2742461');
      line(c,a,b,'#ffb766',3);
      for(const p of [a,b])line(c,p,raised(p,121),'#ffe4ad',2);
      c.restore();
    }
    glass(c,office(0,0),office(0,750),true);
    glass(c,office(0,750),office(1220,750),true);
    glass(c,office(1220,750),office(1220,0));
    // Presentation screen and marker board along the back wall.
    c.save(); c.transform(1,-.204,0,1,...office(466,750));
    c.fillStyle='#202538';c.fillRect(0,-109,148,82);
    for(let i=0;i<10;i++){c.fillStyle='#4ccce1';c.fillRect(i*12+14,-36,7,-12-i*5+Math.sin(i)*9);}
    c.fillStyle='#eed7b2';c.fillRect(190,-111,205,90);
    for(let i=0;i<18;i++){c.fillStyle=i%2?'#d59050':'#5f797d';c.fillRect(203+i%6*30,-96+Math.floor(i/6)*19,16,11);}
    c.restore();
  });
  const details=fixtures.map((f,i)=>{
    const [l,t,r,b]=bounds(f.points);
    const mesh=layer([l-15,t-145,r-l+30,b-t+175],b-8,c=>fixture(c,f,art,i),1.5);
    return {mesh,l,t,r,b};
  });
  const panels=[];
  for(const {kind,a,b} of walls){
    if(!volumes[kind] && kind!=='glass')continue;
    const [l,t,r,d]=bounds([a,b]);
    const mesh=layer([l-12,t-160,r-l+24,d-t+180],Math.max(a[1],b[1])+1,c=>glass(c,a,b,kind==='restroom',kind==='glass'?144:112));
    panels.push({mesh,room:kind==='glass'?'office':kind,min:.13});
  }
  for(const [room,rect] of Object.entries(volumes)){
    const [l,t,r,b]=bounds(footprint(rect));
    const h=room==='office'?148:116;
    const mesh=layer([l-14,t-h-14,r-l+28,b-t+28],room==='office'?1210:1200,c=>lid(c,rect,h));
    panels.push({room,mesh,min:0});
  }
  const debug=layer([-1020,-200,2700,1150],2500,c=>{
    for(const {a,b} of walls)line(c,a,b,'#ff514d',3);
    for(const door of doors)line(c,...door.map(x=>office(x,0)),'#54ffab',6);
    for(const [x,y] of pads){c.strokeStyle='#6cffff';c.beginPath();c.arc(x,y,19,0,7);c.stroke();}
    for(const [,x,y] of anchors){c.fillStyle='#ffed76';c.fillRect(x-4,y-4,8,8);}
  });
  return (game,players,show)=>{
    debug.visible=show;
    for(const {mesh,room,min} of panels) {
      mesh.material.opacity=1-(1-min)*game.reveal[room];
      mesh.visible=mesh.material.opacity>.005;
    }
    for(const {mesh,l,t,r,b} of details){
      const hidden=players.some(({x,y})=>x>l-16&&x<r+16&&y>=t-80&&y<b-8);
      mesh.material.opacity=hidden?.38:1;
    }
  };
}
