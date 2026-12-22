import assert from 'node:assert/strict';
import RAPIER from '@dimforge/rapier3d-compat';
import { Game, project, ground, blocked, route, moves, contactPixel } from '../frontend/src/game.js';
import { office, doors, pads, anchors, perimeter } from '../frontend/src/arena.js';
import { eastCorner, faces, front, railBase, railTop, skylineBounds, wallBottom } from '../frontend/src/exterior.js';
import { roster } from '../frontend/src/characters/index.js';

// Check the projection without loading artwork or creating a renderer.
assert.deepEqual(faces[0][0],office(0,750));
for(const [i,[start,end]] of faces.entries()){
  assert.ok(end[0]>start[0]);
  if(i)assert.equal(faces[i-1][1][0],start[0],'gap between adjacent building sides');
}
assert.ok(perimeter.some(([x,y])=>x===eastCorner && y<=railTop(x)));
assert.deepEqual(faces.at(-2)[1],[eastCorner,front]);
assert.deepEqual(faces.at(-1)[0],[eastCorner,railBase(eastCorner)]);
assert.deepEqual(faces.at(-1)[1],[1660,railBase(1660)]);
for(let x=eastCorner;x<=1660;x++){
  assert.ok(railTop(x)<railBase(x));
  assert.ok(railTop(x)<948,'painted roof must reach the glass');
}
const [left,top,width,height]=skylineBounds;
assert.ok(left<=-1070-1450 && left+width>=1710+1450);
assert.ok(top<=-490-555 && top+height>=1150+555 && wallBottom>=1150+555);

await RAPIER.init();
const tick=(g,n)=>{for(let i=0;i<n;i++)g.step();};
function walk(game,f,key,n){
  f.keys.add(key);f.keys.add('ShiftLeft');tick(game,n); f.keys.clear();tick(game,12);
}
for(const character of roster){
  const g=new Game(undefined,character);
  try{
    const mug=g.nearest(g);
    g.interact(g,true);
    tick(g,26);
    assert.equal(mug.state,'floor');
    g.step();
    assert.equal(mug.state,'broken');
    assert.equal(g.impacts.length,1);
    assert.equal(g.impacts[0].angle,Math.PI/2);
    const wrist=project(g.grip);
    assert.ok(Math.abs(wrist.x-695)<1 && Math.abs(wrist.y-531)<3,character.id+' smash contact');
    assert.ok(g.freeze>0);
  }finally{g.dispose();}
}

const game=new Game();
try{
  game.setLocal(true);
  // Exercise every training attack on both the live and sprite contact paths.
  for(const [name,move] of Object.entries(moves)){
    if(!move.contact)continue;
    game.reset();
    game.trigger(name);
    for(let i=0;i<90&&!game.hits;i++)game.step();
    assert.equal(game.impacts.length,1,name+' creates one contact');
    const [hit]=game.impacts;
    assert.equal(hit.age,0);
    assert.ok(Object.values(hit).every(Number.isFinite));
    if(game.strikeContact){
      const {x,y}=contactPixel(game.strikeContact);
      assert.deepEqual([hit.x,hit.y],[x,y],name+' follows striking limb');
    }
    if(name==='uppercut')assert.ok(hit.angle<-.8);
    if(name==='axeKick')assert.ok(hit.angle>.8);
    tick(game,14);
    assert.equal(game.impacts.length,0,name+' clears ink');
  }
  game.reset();
  game.spawn(500,620);
  game.trigger('punch');
  tick(game,12);
  assert.equal(game.hits,0);
  assert.equal(game.impacts.length,0,'a miss has no contact flash');
  game.reset();
  game.spawn(460,620);game.rival.spawn(608,620);
  game.trigger('punch');game.rival.trigger('punch');
  tick(game,11);
  assert.equal(game.impacts.length,2,'simultaneous hits retain both contacts');
  assert.ok(Math.cos(game.impacts[0].angle)*Math.cos(game.impacts[1].angle)<0);

  for(const [a,b] of doors){
    game.reset();
    const [x,y]=office((a+b)/2,0);
    game.spawn(x,y+65);
    game.rival.spawn(x,y+145);
    const mug=game.props[0];
    Object.assign(mug,ground(x-55,y+62));
    game.interact(game);tick(game,40);
    assert.equal(game.held,mug);
    const outside=project(game.rival.pos);
    for(let i=0;i<3;i++){
      walk(game,game,'KeyW',26);
      assert.equal(game.room,'office');
      assert.equal(game.rival.room,'rooftop');
      assert.equal(game.held,mug);
      assert.ok(game.grounded && game.pos.y<.01);
      assert.ok(Math.abs(project(game.rival.pos).x-outside.x)<1);
      if(i<2)walk(game,game,'KeyS',26);
    }
    tick(game,18);
    assert.ok(game.reveal.office>.99);
    game.interact(game);tick(game,48);
    assert.equal(game.hits,1);
    assert.equal(mug.state,'broken');
    assert.equal(game.rival.ragdoll,true);
  }
  game.reset();
  const p=office(800,0);
  game.spawn(p[0],p[1]-96);
  game.rival.spawn(p[0],p[1]+74);
  assert.ok(blocked(game.pos,game.rival.pos));
  walk(game,game,'KeyS',50);
  assert.equal(game.room,'office');
  game.spawn(...office(790,520));
  game.rival.spawn(...office(75,498));
  tick(game,20);
  assert.deepEqual(game.reveal,{office:1,meeting:1,restroom:1});
  game.setLocal(false);tick(game,20);
  assert.equal(game.reveal.restroom,0,'bots never reveal a room');
  for(const end of [...pads,...anchors.map(a=>a.slice(1)),office(75,603),office(780,570)]){
    const path=route(ground(775,540),ground(...end),true);
    assert.ok(path.length,'reachable '+end);
  }
  game.reset();game.setLocal(true);
  game.interact(game);tick(game,42);game.interact(game);tick(game,21);
  walk(game,game.rival,'ArrowDown',75);
  assert.equal(game.hits,0,'moving off the throw line dodges');
  assert.equal(game.props[0].state,'broken');
}finally{game.dispose();}

// Check stance changes on the real controller, with either actor implementation.
const mobile=new Game();
try {
  mobile.setLocal(true);
  const p=mobile.player;
  const standing=p.collider.halfHeight();
  const head=mobile.skeleton.joints.head.y;
  mobile.keys.add('Tab');
  for(let i=0;i<40;i++){
    mobile.step();
    assert.equal(mobile.mode,'squat');
    assert(mobile.grounded);
  }
  assert(p.collider.halfHeight()<standing);
  assert(mobile.skeleton.joints.head.y<head-.2);
  mobile.jump();
  mobile.keys.clear();
  mobile.keys.add('KeyA');
  tick(mobile,18);
  assert.equal(mobile.mode,'airborne');
  assert(mobile.pos.y>.95&&mobile.pos.y<1.1);
  const vy=mobile.vy;
  mobile.jump();
  assert.equal(mobile.vy,vy,'no midair jump');
  mobile.trigger('punch');
  assert(!mobile.move);
  tick(mobile,21);
  assert(mobile.grounded&&mobile.pos.y<.01);
  assert.equal(p.collider.halfHeight(),standing);
  mobile.jump();assert(mobile.grounded,'landing recovery');
  tick(mobile,15);mobile.jump();assert(!mobile.grounded);
  mobile.reset();
  assert(mobile.grounded&&!p.squatting);

  for(const [move,stance,hits] of [['jab','squat',0],['bodyCross','squat',1],
    ['uppercut','squat',1],['lowSweep','squat',1],['lowSweep','jump',0]]){
    mobile.reset();
    mobile.spawn(460,620);mobile.rival.spawn(608,620);
    if(stance==='squat')mobile.rival.keys.add('Delete');
    else mobile.rival.jump();
    mobile.trigger(move);
    tick(mobile,32);
    assert.equal(mobile.hits,hits,move+' versus '+stance);
  }
} finally {mobile.dispose()}

const duel=new Game(undefined,undefined,{mode:'local',incidents:false});
try {
  duel.match.skip();
  tick(duel,181);
  // Restage at punching range after each recovery, keeping the lost HP.
  for(let n=1;n<=6;n++){
    const hp=duel.rival.hp;
    duel.spawn(460,620);duel.rival.spawn(608,620);
    duel.rival.hp=hp;
    duel.attack(duel,0);
    tick(duel,20);
    assert.equal(duel.rival.hp,Math.max(0,100-18*n));
    assert.equal(duel.match.score[0],Number(n===6));
    tick(duel,130);
  }
} finally {duel.dispose()}

// Specials run in the same fixed-tick game with either animation backend.
for(const character of roster){
  const g=new Game(undefined,character,{mode:'local',size:2,incidents:false});
  try{
    g.match.phase='fight';
    g.match.time=90;
    const [,enemy,ally,second]=g.fighters;
    g.spawn(780,620);enemy.spawn(940,620);ally.spawn(780,740);second.spawn(600,620);
    ally.reaction=second.reaction=100;
    if(character.id==='project'){
      g.faction(g);assert.equal(g.ability,0);
      ally.boost=4;
    }
    g.faction(g);
    assert(g.wind>0);
    tick(g,41);
    assert.equal(g.declarations.length,1);
    assert.equal(g.declarations[0].actor,character.name);
    assert(g.ability>0);
    g.faction(g);assert.equal(g.wind,0);
    switch(character.id){
      case 'worker':
        assert(enemy.ragdoll&&second.ragdoll);
        assert(project(enemy.pos).x>940 && project(second.pos).x<600);
        break;
      case 'intern':
        g.damage(enemy,g,20,1,'melee');g.resolveHits();
        assert.equal(g.hp,80);assert(!g.ragdoll);break;
      case 'sales':assert.equal(enemy.hp,72);assert.equal(second.hp,72);break;
      case 'accountant':
        g.attack(g,0);
        assert(g.move.duration<g.character.moves.skill0.duration && g.player.speedFactor>1);
        break;
      case 'support':assert.equal(enemy.hp,86);assert.equal(second.hp,86);break;
      case 'designer':
        assert(!g.vulnerable);assert.equal(g.summons[0].kind,'decoy');
        g.keys.add('KeyS');tick(g,14);
        assert(project(g.pos).y>project(g.summons[0].pos).y+5);
        tick(g,115);assert(g.vulnerable && !g.summons.length);break;
      case 'ceo':
        enemy.keys.add('KeyD');tick(g,24);
        assert(project(enemy.pos).x<840 && project(second.pos).x>720);break;
      case 'hr':
        g.damage(enemy,g,20,1,'melee');g.resolveHits();
        assert.equal(g.hp,88);break;
      case 'project':assert(ally.boost>6);break;
      case 'engineering':
        assert.equal(g.summons.length,2);tick(g,32);
        assert(enemy.hp<100 || second.hp<100);break;
      case 'finance':
        assert.equal(g.summons[0].kind,'scissors');tick(g,14);
        assert.equal(enemy.hp,77);assert.equal(second.hp,100);break;
      case 'operations':
        g.damage(enemy,g,21,1,'melee');g.resolveHits();
        assert.equal(g.hp,89);assert.equal(ally.hp,90);assert(!ally.ragdoll);break;
      default:assert.fail(character.id);
    }
    tick(g,102);assert.equal(g.declarations.length,0);
    g.reset();assert.equal(g.summons.length,0);
  }finally{g.dispose();}
}

const fall=new Game();
try{
  fall.triggerImpact();
  assert.equal(fall.world.bodies.len(),1);
  assert.equal(fall.rigStats.physicsJoints,0);
  tick(fall,12);assert(fall.pos.y>.5);
  tick(fall,18);assert(fall.pos.y<.05);
  tick(fall,8);assert(fall.pos.y>.12);
  tick(fall,60);assert(fall.grounded&&!fall.ragdoll);
}finally{fall.dispose()}

const calls=new Game(undefined,undefined,{mode:'local',incidents:false});
try{
  calls.match.phase='fight';
  calls.match.time=90;
  calls.faction(calls);
  calls.faction(calls.rival);
  tick(calls,41);
  assert.deepEqual(calls.declarations.map(c=>c.move),['Rage Quit','Mandatory Meeting']);
  calls.reset();
  assert.equal(calls.declarations.length,0);
  calls.match.phase='fight';
  calls.match.time=90;
  calls.faction(calls);
  tick(calls,10);
  calls.damage(calls.rival,calls,14,1,'melee');
  calls.resolveHits();
  tick(calls,40);
  assert.equal(calls.declarations.length,0,'a cancelled cast has no callout');
}finally{calls.dispose()}
