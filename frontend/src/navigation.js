// Search a clearance graph in horizontal world metres. Both navigation
// and projectile occlusion use the same segments as the Rapier stage.
export const distance = (a,b) => Math.hypot(a.x-b.x,a.z-b.z);
const side = (a,b,p) => (b.x-a.x)*(p.z-a.z)-(b.z-a.z)*(p.x-a.x);
function separation(a,b,p) {
  const x=b.x-a.x,z=b.z-a.z;
  const t=Math.max(0,Math.min(1,((p.x-a.x)*x+(p.z-a.z)*z)/(x*x+z*z||1)));
  return (p.x-a.x-x*t)**2+(p.z-a.z-z*t)**2;
}
export function navigation(edges,bag) {
  function blocked(a,b,r=0) {
    for(const [c,d] of edges){
      if(Math.max(c.x,d.x)+r<Math.min(a.x,b.x)||Math.max(c.z,d.z)+r<Math.min(a.z,b.z)||
        Math.min(c.x,d.x)-r>Math.max(a.x,b.x)||Math.min(c.z,d.z)-r>Math.max(a.z,b.z))continue;
      if(side(a,b,c)*side(a,b,d)<0 && side(c,d,a)*side(c,d,b)<0)return true;
      if(r && Math.min(separation(a,b,c),separation(a,b,d),separation(c,d,a),separation(c,d,b))<r*r)return true;
    }
    return false;
  }
  const clear=(a,b,training)=> !blocked(a,b,.324) && (!training || separation(a,b,bag)>.68**2);
  const nodes=[];
  function add(p) {
    if(nodes.some(q=>distance(p,q)<.32)||!clear(p,p,false))return;
    p.links=[];
    for(const q of nodes)if(distance(p,q)<7 && clear(p,q,false)){
      p.links.push(q);q.links.push(p);
    }
    nodes.push(p);
  }
  for(const [p] of edges.concat(edges.map(([a,b])=>[b]))){
    for(let i=0;i<8;i++)add({x:p.x+.55*Math.cos(i*Math.PI/4),z:p.z+.55*Math.sin(i*Math.PI/4)});
  }
  for(let i=0;i<8;i++)add({x:bag.x+Math.cos(i*Math.PI/4),z:bag.z+Math.sin(i*Math.PI/4)});
  // A* with temporary endpoints. A fighter pressed against a wall may
  // back away from it even when the origin has less than route clearance.
  function route(start,end,training=false) {
    if(clear(start,end,training))return [end];
    const open=new Set(),cost=new Map(),prev=new Map();
    const canReach=(a,b)=>clear(a,b,training)||(!blocked(a,b,.24)&&distance(a,b)<2);
    for(const p of nodes)if(canReach(start,p)){
      cost.set(p,distance(p,start));open.add(p);
    }
    while(open.size){
      let p,min=Infinity;
      for(const q of open){
        const f=cost.get(q)+distance(q,end);
        if(f<min){p=q;min=f;}
      }
      open.delete(p);
      if(canReach(p,end)){
        const path=[end];
        while(p){path.unshift(p);p=prev.get(p);}
        return path;
      }
      for(const q of p.links){
        const n=cost.get(p)+distance(p,q);
        if(n>=(cost.get(q)??Infinity) || (training && separation(p,q,bag)<.68**2))continue;
        cost.set(q,n);prev.set(q,p);open.add(q);
      }
    }
    return [];
  }
  return {blocked,route};
}
