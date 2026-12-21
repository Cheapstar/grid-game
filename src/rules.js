// All simulation durations in seconds. The clock is advanced in fixed ticks.
export const rules = {
  hp:100, duel:3, teams:7, seconds:90, overtime:20, respawn:3, guard:1, assist:3,
  intro:5, count:3, ability:12, warning:.65, radius:3.45,
  firstIncident:15, interval:22, propDamage:46, chairDamage:55, maxRoll:6.5,
};

const hit=(label,base,damage,options={})=>({label,base,damage,...options});
export const kits={
  worker:[
    hit('Straight','punch',30),hit('Right hook','punch',37,{hook:true}),
    hit('Tie whip','bodyCross',34,{gear:'tie',reach:.68})],
  ceo:[
    hit('Jab','jab',23),hit('Slip counter','bodyCross',36,{dodge:true}),
    hit('Uppercut','uppercut',42,{launch:1.6})],
  designer:[
    hit('Roundhouse','roundhouse',38),hit('Flying side kick','flyingKick',43),
    hit('Chamber return','sideKick',27,{speed:1.28})],
  operations:[
    hit('Grip','bodyCross',25,{pull:true}),hit('Foot sweep','lowSweep',34),
    hit('Shoulder throw','uppercut',47,{launch:2,throw:true})],
  intern:[
    hit('Blind slap','jab',22,{open:true}),hit('Backpack swing','punch',38,{gear:'backpack',reach:.33}),
    hit('Headbutt','bodyCross',39,{body:'head'})],
  hr:[
    hit('Smiling slap','jab',26,{open:true}),hit('Handbag swing','punch',32,{reach:.26,accessory:'bag'}),
    hit('Shoe throw','toss',46,{gear:'shoe',projectile:true})],
  accountant:[
    hit('Backhand','punch',25,{hook:true,open:true}),hit('Calculator','toss',34,{gear:'calculator',projectile:true}),
    hit('Binder slam','uppercut',40,{overhead:true,accessory:'binder'})],
  sales:[
    hit('Haymaker','punch',39,{hook:true}),hit('Belly bump','bodyCross',33,{body:'chest'}),
    hit('Diving splash','dropKick',48,{launch:1.4})],
  support:[
    hit('Double slap','jab',28,{open:true,double:true}),hit('Headset swing','punch',30,{reach:.35,accessory:'headset'}),
    hit('Coffee splash','toss',42,{gear:'mug',projectile:true})],
  engineering:[
    hit('Shove','punch',28,{open:true,launch:1.5}),hit('Shoulder charge','bodyCross',40,{body:'chest'}),
    hit('Chair heave','toss',55,{gear:'chair',projectile:true})],
  finance:[
    hit('Retreating jab','jab',25,{retreat:true}),hit('Briefcase','punch',34,{accessory:'case',reach:.28}),
    hit('Paper storm','bodyCross',21,{reach:.52,paper:true})],
  project:[
    hit('Pointing jab','jab',23,{open:true}),hit('Tablet swing','punch',33,{accessory:'tablet',hook:true}),
    hit('Running slap','bodyCross',36,{open:true,advance:true})],
};
export function randomSource(seed) {
  let state=seed>>>0;
  return ()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
}

export class Round {
  constructor(size,seed,incidents,rematch) {
    this.win=size===1?rules.duel:rules.teams;
    this.phase=rematch?'count':'intro';
    this.time=rematch?rules.count:rules.intro;
    this.score=[0,0];
    this.propKO=[0,0];
    this.elapsed=0;
    this.random=randomSource(seed);
    this.incidents=incidents;
    this.next=rules.firstIncident;
    this.pool=[];
    this.history=[];
    this.log=[];
  }
  get active() { return this.phase==='fight'||this.phase==='overtime'; }
  skip() {
    if(this.phase==='intro'){this.phase='count';this.time=rules.count;}
  }
  tick(dt) {
    if(this.phase==='result')return;
    this.time=Math.max(0,this.time-dt);
    if(this.active){this.elapsed+=dt;return;}
    if(this.time>1e-7)return;
    if(this.phase==='intro')this.skip();
    else {this.phase='fight';this.time=rules.seconds;}
  }
  // Called once, after every victim from this tick has been credited.
  resolve() {
    if(!this.active)return;
    const [a,b]=this.score;
    const sudden=this.phase==='overtime';
    if(this.time>1e-7 && (sudden?a===b:Math.max(a,b)<this.win))return;
    this.incident=null;
    if(!sudden && a===b){
      this.phase='overtime';this.time=rules.overtime;
    }else{
      this.phase='result';
      this.winner=a===b?null:Number(b>a);
    }
  }
}
