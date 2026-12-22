// Screen-space ink follows the projected strike. Angles are measured from
// screen right, clockwise. Keep the fan open on the far side of contact.
const ink='#100f11', paper='#fff9e9', amber='#ff9f28';
const clamp=n=>Math.max(0,Math.min(1,n));
export const impactSeconds=.21;

export function attackAngle(move,dx,dy,dir) {
  const name=move.base??move.clip??move.name;
  const ahead=Math.atan2(dy,dx);
  const bend=dir<0?Math.PI:0;
  switch(name){
    case 'smash': case 'stamp': return Math.PI/2;
    case 'axeKick': return bend+dir*1.18;
    case 'uppercut': return bend-dir*1.12;
    case 'crescent': return bend-dir*.72;
    case 'lowKick': case 'lowSweep': return ahead+dir*.16;
    case 'dropKick': return ahead+dir*.32;
    default: return ahead;
  }
}

// An uneven brush belly and split tips. No per-frame randomness, so the
// bristles stay registered during hit stop and when stepping through a replay.
function brush(c,x,y,length,rise,width,curve,seed,accent=false){
  c.save();
  c.translate(x,y);
  c.rotate(Math.atan2(rise,length));
  const span=Math.hypot(length,rise);
  function blade(start,end,offset,w,color){
    c.beginPath();
    for(const side of [1,-1]){
      for(let j=0;j<=12;j++){
        const u=side===1?j/12:1-j/12;
        const t=start+(end-start)*u;
        const edge=1+.18*Math.sin(71*t+seed+side)+.11*Math.cos(39*t-seed);
        const pressure=Math.sin(Math.PI*u)*(1.48-u);
        c.lineTo(t*span,offset+curve*4*t*(1-t)+side*w*edge*pressure);
      }
    }
    c.closePath();
    c.fillStyle=color;
    c.fill();
  }
  blade(0,1,0,width+.85,paper);
  blade(0,1,0,width,accent?amber:ink);
  if(width>1){
    blade(.07,.84,.45*width,.18,paper);
    blade(-.04,.67,-1.14*width,.36,ink);
    blade(.23,1.06,.77*width,.32,ink);
  }
  c.restore();
}

export function drawImpact(c,{angle,power,age}){
  const t=clamp(age/impactSeconds);
  if(t>=1)return;
  const travel=1-(1-t)**3;
  const scale=Math.min(1.28,.65+.29*Math.abs(power));
  c.save();
  c.rotate(angle);
  c.scale(scale,scale);
  c.globalAlpha=clamp((1-t)*2);
  // Loaded horizontal brush dragged behind the fist, with a clear lane
  // through the middle so the limb itself stays visible.
  for(const [y,length,w] of [[-23,79,1],[-16,99,3.1],[-10,61,.8],[12,82,2],[19,103,1.5]]){
    const l=length*(1-.64*travel);
    brush(c,-l-11,y,l,-y*.23,w,Math.sign(y)*1.4,length);
  }
  // A handful of long, irregular strokes escaping the point of contact.
  for(const [dx,dy,w,bow] of [[32,-39,1,-1],[73,-35,1.7,-2],[91,-16,.95,-.8],
    [71,1,1.55,-1.1],[54,18,.85,-.7],[70,46,1.3,1.2]]){
    const start=.08+.62*travel;
    const stretch=.82+.39*travel-start;
    brush(c,dx*start,dy*start,dx*stretch,dy*stretch,w*(1-.5*t),bow,dx);
  }
  c.globalAlpha=clamp(1-t*2.1);
  for(const [y,len] of [[-8,11],[0,17],[6,8]])brush(c,0,0,len,y,.95,0,len,true);
  c.fillStyle=paper;
  c.beginPath();c.ellipse(0,0,2.7,5.4,-.2,0,Math.PI*2);c.fill();
  c.restore();
}

// Follow the sampled fist or shoe arc with broken strands of ink.
export function brushTrail(c,path,elapsed,kick){
  c.globalAlpha=clamp((.095-elapsed)/.09)*clamp((elapsed+.105)/.065);
  const last=path.length-1;
  const pen=path.map((p,i)=>{
    const a=path[Math.max(0,i-1)],b=path[Math.min(last,i+1)];
    const d=Math.hypot(b.x-a.x,b.y-a.y)||1;
    return {p,nx:(a.y-b.y)/d,ny:(b.x-a.x)/d};
  });
  for(const [offset,w,color,end] of [[-5,3.3,paper,1],[-5,2.5,ink,1],[-9,.72,ink,.82],[4,1,ink,.94],[-4,.42,amber,.74]]){
    c.beginPath();
    const n=Math.floor(last*end);
    for(const side of [1,-1])for(let j=0;j<=n;j++){
      const i=side===1?j:n-j;
      const {p,nx,ny}=pen[i];
      const taper=Math.sin(Math.PI*i/n);
      const r=(kick?1.3:1)*(offset*(.46+.54*taper)+side*w*taper*(1+.18*Math.sin(i*47)));
      c.lineTo(p.x+nx*r,p.y+ny*r);
    }
    c.fillStyle=color;c.fill();
  }
}

export function paperRush(c,x){
  for(const [offset,width] of [[-28,1],[-17,3],[0,5],[13,2.5],[25,1.5]]){
    brush(c,0,offset,x*(1-Math.abs(offset)/108),offset*.44,width,offset*.16,offset);
  }
}
