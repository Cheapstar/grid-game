import assert from 'node:assert/strict';
import RAPIER from '@dimforge/rapier3d-compat';
import { Game, project, ground, blocked, route } from '../src/game.js';
import { office, doors, pads, anchors } from '../src/arena.js';
import { roster } from '../src/characters/index.js';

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
    const wrist=project(g.grip);
    assert.ok(Math.abs(wrist.x-695)<1 && Math.abs(wrist.y-531)<3,character.id+' smash contact');
    assert.ok(g.freeze>0);
  }finally{g.dispose();}
}

const game=new Game();
try{
  game.setLocal(true);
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
