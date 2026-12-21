// A single plan in artwork pixels, measured from the existing terrace.
// u follows the glass frontage. v measures depth into the office.
export const office = (u,v) => [-510 + u - .65*v, 581 - .204*u - .63*v];
export function local({x,y}) {
  const v = (581 - y - .204*(x + 510)) / .7626;
  return {u:x + 510 + .65*v, v};
}
export const doors = [[545,725],[918,1105]];
export const volumes = {
  office: [0,0,1220,750],
  meeting: [430,455,480,295],
  restroom: [0,466,340,284],
};
export const footprint = ([x,y,w,d]) => [[x,y],[x+w,y],[x+w,y+d],[x,y+d]].map(p=>office(...p));
export const perimeter = [
  office(0,0),office(0,750),office(1220,750),office(1220,0),
  [713,294],[780,300],[781,374],[945,396],[1042,387],[1045,331],
  [1124,339],[1128,364],[1240,378],[1245,408],[1340,416],[1344,441],
  [1460,450],[1601,426],[1603,384],[1650,387],[1650,519],[1060,920],
  [448,920],[442,861],[298,802],[296,757],[12,660],[-510,796],
];
export const walls = [];
function wall(a,b,kind='rail') { walls.push({a,b,kind}); }
function loop(points,kind) {
  points.forEach((a,i)=>wall(a,points[(i+1)%points.length],kind));
}
loop(perimeter,'rail');
let end=0;
for (const [from,to] of doors) {
  wall(office(end,0),office(from,0),'glass');
  end=to;
}
wall(office(end,0),office(1220,0),'glass');
// Intervals leave a privacy turn at the sinks and a wide entrance beside the board.
for(const [kind, segments] of [
  ['restroom', [[0,466,216,466],[340,466,340,750],[150,550,340,550]]],
  ['meeting', [[430,750,430,455],[430,455,684,455],[834,455,910,455],[910,455,910,750]]],
]) for(const [u,v,x,y] of segments) wall(office(u,v),office(x,y),kind);

export const fixtures=[
  ['cubicle',72,70,173,101], ['cubicle',346,48,160,103],
  ['cubicle',237,266,164,102], ['cubicle',524,236,170,106],
  ['cubicle',876,270,158,100], ['printer',773,63,96,80],
  ['table',564,565,166,84], ['stalls',12,665,184,77],
  ['sink',228,698,106,48], ['archive',1022,668,191,74],
].map(([kind,...rect])=>({kind,rect,points:footprint(rect)}));
for(const f of fixtures) loop(f.points,f.kind);
export const pads = [
  [460,191],[803,190],[123,354],[1098,440],[190,210],[972,132],
].map(p=>office(...p));
export const anchors = [
  ['mug',695,540], ['plant',1105,505], ['laptop',972,424],
  ['plant',333,466], ['mug',1380,475], ['laptop',574,773],
  ['plant',1040,832], ['mug',238,607], ['laptop',1485,571],
  ...[['laptop',505,199],['chair',750,191],['plant',67,390],['mug',183,236],
    ['laptop',1090,330],['chair',810,610],['plant',967,677],['mug',625,393],
    ['laptop',300,97],['mug',67,601],['chair',1140,165],['plant',410,415],
  ].map(([kind,u,v])=>[kind,...office(u,v)]),
];

export function roomAt(p, previous='rooftop') {
  const {u,v}=local(p);
  for(const key of Object.keys(volumes).reverse()){
    const [x,y,w,h]=volumes[key];
    const m=key===previous || (key==='office' && previous!=='rooftop') ? -6 : 5;
    if(u>=x+m && u<=x+w-m && v>=y+m && v<=y+h-m)return key;
  }
  return 'rooftop';
}
