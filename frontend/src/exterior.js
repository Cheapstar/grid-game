import { office } from './arena.js';

// The painted near rail exits the east edge at y=520. Its lower channel
// follows a steeper perspective line. Continue both to the front corner.
export const eastCorner = 1060;
export const railTop = x => 520 + (1660-x)*.695;
export const railBase = x => 596 + (1660-x)*.79;
export const front = railBase(eastCorner);
export const wallBottom = 2100;
export const skylineBounds = [-3100,-1600,6800,3800];

// Each edge is a projected slab. The west balcony and the planted corner
// have independent setbacks, joined by full-height structural piers.
export const faces = [
  [office(0,750),office(0,0),54],
  [[-510,801],[0,670],58],
  [[0,770],[440,964],61],
  [[440,front],[eastCorner,front],74],
  [[eastCorner,front],[1660,railBase(1660)],54],
];

function randomStream(seed) {
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
}
function wash(c,x,y,w,h,colors,horizontal=false) {
  const g=c.createLinearGradient(x,y,x+(horizontal?w:0),y+(horizontal?0:h));
  colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));
  c.fillStyle=g;
  c.fillRect(x,y,w,h);
}
function rect(c,x,y,w,h,color){
  c.fillStyle=color;
  c.fillRect(x,y,w,h);
}

// One continuous, seeded city. Towers are placed once, with different
// silhouettes, setbacks and lighting on each side of the playable building.
export function skyline(c) {
  const [x,y,w,h]=skylineBounds;
  const random=randomStream(3751);
  wash(c,x,y,w,h,['#020d1c','#05243b','#16465a','#082336','#03121e']);
  for(let depth=0;depth<3;depth++){
    let left=x-30;
    while(left<x+w){
      const width=(42+random()*119)*(1+depth*.4);
      const roof=-400+depth*315+random()*560;
      const face=['#10374c','#0b2a40','#071c2d'][depth];
      const step=10+depth*5;
      const edge=left+width*.72;
      rect(c,left,roof,width,y+h-roof,face);
      rect(c,edge,roof,width*.28,y+h-roof,'#020a187d');
      rect(c,left+width*.18,roof-17,width*.38,18,face);
      rect(c,left,roof,width,2,'#88d5e64a');
      if(random()<.45){
        const mast=24+random()*75;
        rect(c,left+width*.31,roof-mast,2,mast,face);
        rect(c,left+width*.31-1,roof-mast,4,4,'#ed5c49');
      }
      for(let row=roof+8;row<y+h;row+=step){
        if(random()<.35)continue;
        const color=random()<.4?'#ffbb746e':'#7bcdea52';
        for(let col=left+5;col<left+width-step;col+=step*.8){
          if(random()<.56)continue;
          rect(c,col,row,step*.4,step*.34,color);
        }
      }
      left+=width+random()*33-8;
    }
  }
  wash(c,x,-450,w,2650,['#08608719','#06436135','#021021a8','#020913']);
}

function suite(c,x,y,w,random) {
  const lit=random();
  const warm=lit>.48;
  const glass=warm?['#63311c','#d37935','#ffc066','#7c3920']:
    lit>.25?['#122535','#255368','#537581','#163346']:['#08111c','#142a37','#1b303c','#091420'];
  rect(c,x-2,y-3,w+4,93,'#070f17');
  wash(c,x,y,w,86,glass);
  // Recessed ceiling, strip lights and the silhouette of a desk or cabinet.
  rect(c,x,y,w,9,'#10121d66');
  if(warm)rect(c,x+4,y+12,w*.65,1.8,'#ffdf9d');
  const cabinet=random()*w*.38;
  rect(c,x+cabinet,y+64,w*.48,22,'#10121f80');
  rect(c,x+cabinet+3,y+53,w*.27,10,'#141e28ae');
  if(random()<.33){
    const length=10+random()*46;
    for(let i=0;i<length;i+=4)rect(c,x,y+i,w,2,'#11162388');
  }
  const bar=x+w*.54;
  rect(c,bar,y,3,86,'#101721');
  rect(c,bar+3,y,1,86,'#cde7ee44');
  rect(c,x,y+42,w,3,'#0b121bca');
  wash(c,x,y,w,86,['#04091599','#050d1400','#c8ffff19','#09101c79'],true);
  rect(c,x-2,y+87,w+4,2,warm?'#915932':'#40515b');
}

function facade(c,[a,b,bay],index) {
  const width=b[0]-a[0], slope=(b[1]-a[1])/width;
  const depth=wallBottom-Math.min(a[1],b[1]);
  const columns=Math.round(width/bay), span=width/columns;
  const random=randomStream(945+index*789);
  c.save();
  c.transform(1,slope,0,1,...a);
  rect(c,-1,0,width+2,depth,'#111b26');
  for(let row=0;row<depth;row+=127){
    wash(c,0,row,width,127,['#101923','#303841','#17212b','#080f19']);
    for(let i=0;i<columns;i++){
      const x=i*span;
      const pier=i%4===0?14:8;
      if(row>0||index!==0) suite(c,x+pier,row+33,span-pier-5,random);
      wash(c,x,row,pier,127,['#090f16','#34404a','#1f2832','#0c1520'],true);
      rect(c,x+1,row,1,127,'#76889455');
      rect(c,x+pier,row,span-pier,1,'#53606a');
      if(random()<.2)rect(c,x+pier+2,row+10,span-pier-6,2,'#e7b57754');
    }
    rect(c,0,row+123,width,4,'#0b131c');
  }
  // Projecting coping, drip edge and warm reflected light under the rail.
  wash(c,0,0,width,54,['#0a111ae6','#131d2ac2','#080e1700']);
  wash(c,0,0,width,18,['#8c8175','#39414b','#53606c','#111823']);
  rect(c,0,18,width,4,'#070d16');
  rect(c,0,1,width,1.4,'#f6bc797d');
  for(let i=1;i<columns;i++)rect(c,i*span,0,1.4,18,'#151b24');
  wash(c,0,0,width,depth,['#07102300','#06132164','#030d1bee']);
  c.restore();
}

function safetyGlass(c,x,end,top,base) {
  const n=Math.ceil((end-x)/78);
  for(let i=0;i<n;i++){
    const l=x+(end-x)*i/n,r=x+(end-x)*(i+1)/n;
    const a=top(l), b=top(r), h=base(l)-a;
    c.save();
    c.transform(1,(b-a)/(r-l),0,1,l,a);
    const w=r-l;
    const g=c.createLinearGradient(0,0,0,h);
    g.addColorStop(0,'#1b3542'); g.addColorStop(.52,'#1b4251');
    g.addColorStop(.93,'#475361');g.addColorStop(1,'#151d28');
    c.beginPath();c.moveTo(0,0);c.lineTo(w,0);c.lineTo(w,base(r)-b+1);c.lineTo(0,h+1);
    c.closePath();c.fillStyle=g;c.fill();c.clip();
    // Place reflected lights in world coordinates so they cross pane joints.
    for(const light of [478,652,701,952,1185,1280,1488,1521,1632]){
      const dx=light-l;
      if(dx < -65 || dx > w+65)continue;
      const center=base(light)-top(light)-18;
      const glow=c.createRadialGradient(dx,center,0,dx,center,65);
      glow.addColorStop(0,'#ffad4edf');glow.addColorStop(.32,'#ed852d73');
      glow.addColorStop(1,'#fba04600');
      c.fillStyle=glow;c.fillRect(0,0,w,h);
      rect(c,dx,center-28,4,41,'#ffbf5c47');
    }
    c.save();c.transform(1,0,-.29,1,0,0);
    rect(c,w*.65,0,10,h+1,'#a0dfed14');rect(c,w*.65+13,0,3,h,'#a0dfed13');
    c.restore();
    rect(c,0,0,3,h,'#0e1721');rect(c,3,0,1,h,'#bac8c880');
    rect(c,0,0,w,4,'#0b151d');rect(c,0,1,w,1.3,'#eebd86');
    for(const y of [9,h-15])rect(c,5,y,3,5,'#d69658');
    c.restore();
  }
}

export function building(c) {
  // Back the panes with a single silhouette, including the short stone
  // return where the planted slope meets the front rail.
  const top=railTop(eastCorner);
  c.beginPath();
  for(const point of [[389,top],[eastCorner,top],[1660,railTop(1660)],
    [1660,railBase(1660)+5],[eastCorner,front+5],[440,front+5],[389,950]]){
    c.lineTo(...point);
  }
  c.closePath();c.fillStyle='#182734';c.fill();
  wash(c,389,top,51,30,['#837e75','#41464a','#18212a']);
  safetyGlass(c,440,eastCorner,()=>top,()=>front);
  safetyGlass(c,eastCorner,1660,railTop,railBase);
  faces.forEach((edge,i)=>facade(c,edge,i));
  // Vertical corner returns close the two changes in slab elevation.
  for(const [x,y] of [[-510,578],[0,665],[440,top-2],[eastCorner,top-2],[1658,306]]){
    wash(c,x-6,y,13,wallBottom-y,['#070f18','#56616a','#253747','#0a121e'],true);
    rect(c,x-4,y,1,wallBottom-y,'#f0b27059');
    rect(c,x-7,y,15,4,'#78808a');
  }
}
