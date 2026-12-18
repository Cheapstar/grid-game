import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { mkdir } from 'node:fs/promises';
import './motion.mjs';
import './gait.mjs';
import './techniques.mjs';

const server = await createServer({ server:{ host:'127.0.0.1', port:0 }, logLevel:'error' });
await server.listen();
const url = server.resolvedUrls.local[0];
let browser;
try {
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
    args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'],
  });
  const page = await browser.newPage({viewport:{width:1440,height:900}});
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', msg => { if (msg.type()==='error') errors.push(msg.text()); });
  await mkdir('test-results',{recursive:true});
  const capture = async name => {
    if (process.env.NO_CAPTURES) return;
    // Allow the offscreen WebGL composite to reach the browser compositor.
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    return page.screenshot({ path: 'test-results/' + name + '.png', animations: 'disabled' });
  };
  const state = () => page.evaluate(() => window.__versus.getState());
  const advance = ms => page.evaluate(n => window.advanceTime(n), ms);
  const press = key => page.keyboard.press(key);
  const hold = async (key,ms) => {
    await page.keyboard.down(key);
    await advance(ms);
    await page.keyboard.up(key);
  };
  const trigger = name => page.click('[data-action="'+name+'"]');
  const reset = () => press('r');

  // A normal visit must animate without the frame-step hook.
  await page.goto(url);
  await page.waitForFunction(() => window.__versus);
  await trigger('punch');
  await page.waitForFunction(() => window.__versus.getState().hits===1);
  await page.goto(url+'?manual');
  await page.waitForFunction(() => window.__versus);
  await advance(100);
  const initial = await state();
  assert.ok(initial.grounded);
  await capture('alley');

  await press('t');
  assert.equal(await page.locator('#move-list').isVisible(), true);
  assert.equal((await state()).paused, true);
  await trigger('flyingKick');
  // The 460ms authored impact is sampled on the 28th fixed tick.
  await advance(480);
  const flyingKick = await state();
  assert.equal(flyingKick.mode, 'flyingKick');
  assert.ok(!flyingKick.grounded && flyingKick.position.y > .45);
  assert.equal(flyingKick.hits, 1);
  await advance(800);
  assert.ok((await state()).grounded);
  await reset();
  await press('g');
  await advance(920);
  assert.equal((await state()).mode, 'slip');
  assert.equal((await state()).hits, 0);
  await advance(850);
  assert.equal((await state()).mode, 'idle');
  await page.click('#open-moves');
  await press('Escape');
  assert.equal((await state()).paused, false);
  await press('3');
  await advance(340);
  assert.equal((await state()).mode, 'uppercut');
  assert.equal((await state()).hits, 1);
  await reset();

  await trigger('jump');
  await advance(400);
  assert.ok((await state()).position.y>1 && !(await state()).grounded);
  await capture('jump');
  await advance(650);
  assert.ok((await state()).grounded);
  await press('q');
  await advance(40);
  assert.ok((await state()).hint.includes('Climb'));
  await trigger('vault');
  await advance(1000);
  const first = await state();
  assert.ok(first.grounded && first.position.y>.7, 'climb first ledge');
  await press('e');
  await advance(1000);
  const top = await state();
  assert.ok(top.grounded && top.position.y>1.55, 'climb upper ledge');
  await capture('upper-ledge');
  for (const expected of [first.position.y,0]) {
    await trigger('drop');
    await advance(870);
    const landed = await state();
    assert.ok(landed.grounded && Math.abs(landed.position.y-expected)<.02,'drop lands on next surface');
  }

  await reset();
  await hold('d',900);
  const beside = await state();
  assert.ok(beside.screen.x > initial.screen.x+60 && beside.screen.x<880,'solid bag blocks player');
  await trigger('punch');
  await advance(330);
  assert.equal((await state()).hits,1,'close punch connects');
  assert.ok((await state()).screen.x<beside.screen.x-50,'windup makes space');
  await capture('punch');
  await advance(500);
  await press('k');
  await advance(345);
  assert.equal((await state()).hits,2);
  await capture('kick');
  await advance(650);
  await trigger('special');
  await advance(1000);
  assert.equal((await state()).hits,3);
  assert.ok(await page.locator('.stamp').isDisabled());
  await capture('overtime');
  await advance(2300);
  await press('u');
  await advance(910);
  assert.equal((await state()).hits,4);
  await capture('reject');
  await advance(230);
  await capture('denied');
  await advance(800);
  await hold('ArrowUp',690);
  assert.ok((await state()).screen.y<initial.screen.y-63,'moves away from target');
  await press('j');
  await advance(750);
  assert.equal((await state()).hits,4,'out-of-range strike misses');
  await press('k');
  await advance(820);
  assert.equal((await state()).hits,4,'out-of-range kick misses');

  // A quick second tap buffers during the load, even before contact.
  await reset();
  await press('x');
  await advance(700);
  assert.equal((await state()).closeUp, true);
  await capture('close-guard');
  await press('j');
  await advance(90);
  await press('j');
  assert.equal((await state()).hits, 0);
  await advance(100);
  const straight = await state();
  assert.equal(straight.t, 0.34);
  assert.equal(straight.hits, 1);
  await capture('close-straight');
  await advance(35);
  assert.equal((await state()).t, straight.t, 'hit stop holds the exact key');
  await advance(560);
  const hook = await state();
  assert.equal(hook.clip, 'hookPunch');
  assert.equal(hook.t, 0.38);
  assert.equal(hook.hits, 2);
  await capture('close-hook');
  await advance(550);
  assert.equal((await state()).mode, 'idle');
  assert.equal((await state()).hits, 2, 'one contact per strike');
  await press('x');

  // Check the two distinct K clips, including hit stop, buffering and return.
  await reset();
  await press('k');
  await advance(183);
  const chamber = await state();
  assert.equal(chamber.hits, 0, 'chamber does not hit');
  await capture('kick-chamber');
  await advance(101);
  const impact = await state();
  assert.equal(impact.hits, 1, 'first kick reaches the bag');
  assert.ok(Math.abs(impact.screen.x - chamber.screen.x) < 1, 'support stays put during extension');
  await press('k');
  await advance(910);
  assert.equal((await state()).clip, 'hookKick', 'second K queues the turning kick');
  assert.equal((await state()).hits, 1);
  await capture('turning-kick');
  await advance(65);
  assert.equal((await state()).hits, 2, 'hook lands once');
  await advance(670);
  assert.equal((await state()).mode, 'idle');
  assert.equal((await state()).hits, 2);
  await reset();
  assert.equal((await state()).hits,0);
  await trigger('slide');
  await advance(293);
  assert.ok((await state()).screen.x>initial.screen.x+40);
  await capture('slide');
  await reset();
  await page.keyboard.down('Shift');
  await hold('a', 234);
  assert.equal((await state()).mode, 'run');
  await capture('run');
  await page.keyboard.up('Shift');
  await reset();
  await hold('s',300);
  const walk = (await state()).screen.y-initial.screen.y;
  await reset();
  await page.keyboard.down('Shift');
  await hold('s',300);
  await page.keyboard.up('Shift');
  assert.ok((await state()).screen.y-initial.screen.y>walk*1.4,'run is faster');
  await hold('s',3000);
  assert.ok((await state()).screen.y<820,'curb stops movement');
  await capture('edge');
  await reset();
  await hold('s',550);
  await hold('d',1360);
  await press('e');
  await advance(1100);
  assert.ok((await state()).position.y>1,'right ledge is reachable');
  await capture('right-ledge');
  await press('q');
  await advance(900);
  assert.ok((await state()).position.y<.02,'right ledge can be left');

  await page.click('#reset');
  // Rig inspector toggle, live skeleton overlay, and ragdoll impact/recovery cycle.
  await press('v');
  await advance(50);
  const rigOn = await state();
  assert.ok(rigOn.rigVisible, 'V toggles rig inspector open');
  assert.equal(rigOn.rig.jointCount, 25);
  assert.equal(rigOn.rig.boneCount, 29);
  assert.equal(await page.locator('#rig-stats').textContent(), '25 joints · 29 bones');
  await capture('rig');

  await press('b');
  await advance(250);
  const flying = await state();
  assert.ok(flying.ragdoll && flying.mode === 'ragdoll', 'B launches active ragdoll');
  assert.equal(flying.rig.physicsBodies, 13);
  assert.equal(flying.rig.physicsJoints, 12);
  await capture('ragdoll');

  // Advance until ragdoll enters recovery and then settles back into idle.
  for (let i = 0; i < 30 && !(await state()).recovering; i++) await advance(100);
  assert.ok((await state()).recovering, 'ragdoll enters active recovery');
  assert.equal(await page.locator('#rig-mode').textContent(), 'Recovering');
  await capture('recovering');

  for (let i = 0; i < 20 && (await state()).ragdoll; i++) await advance(100);
  const recovered = await state();
  assert.ok(!recovered.ragdoll && recovered.grounded && recovered.mode === 'idle', 'ragdoll recovers to idle');

  // Resetting mid-ragdoll must cleanly despawn physics bodies.
  await press('b');
  await advance(150);
  assert.ok((await state()).ragdoll);
  await reset();
  await advance(50);
  const afterReset = await state();
  assert.ok(!afterReset.ragdoll && afterReset.grounded && afterReset.rig.physicsBodies === 1, 'reset cleans up ragdoll');
  await press('v');
  assert.ok(!(await state()).rigVisible, 'V closes rig inspector');

  await page.click('#reset');
  await page.click('#speed');
  await page.click('#sound');
  await press('Space');
  await advance(400);
  assert.ok((await state()).t<.3,'half speed');
  assert.ok((await state()).sound);
  await page.click('#pause');
  const before = await state();
  await advance(750);
  assert.deepEqual(await state(),before,'pause freezes the world');
  await page.click('summary');
  await page.waitForFunction(() => [...document.images].every(img=>img.naturalWidth>0));
  await press('Escape');
  await advance(400);
  assert.ok(!(await state()).paused && (await state()).t>before.t);
  await press('m');
  await press('z');
  await reset();
  await page.setViewportSize({width:1280,height:720});
  await advance(100);
  await capture('laptop');
  // Catch a cleared WebGL buffer on resize even when the DOM HUD still works.
  const variation = await page.evaluate(() => {
    window.advanceTime(0);
    const img = document.querySelector('#scene canvas');
    const c = document.createElement('canvas').getContext('2d');
    c.drawImage(img,320,150,640,350,0,0,64,35);
    const red = c.getImageData(0,0,64,35).data.filter((_,i) => i%4===0);
    return Math.max(...red) - Math.min(...red);
  });
  assert.ok(variation>100, 'gameplay layer repainted after resize');
  await press('Space');
  await advance(350);
  assert.ok((await state()).position.y>1,'space jumps after closing the menu');
  assert.ok(await page.evaluate(()=>[...document.querySelectorAll('.actions button')].every(b=>{
    const r=b.getBoundingClientRect();
    return r.left>=0 && r.right<=innerWidth && r.bottom<=innerHeight;
  })));
  await page.evaluate(async () => {
    const { checkSkinning } = await import('/tests/skinning.mjs');
    await checkSkinning();
    // Run the whole move list through Rapier with no render-time dependency.
    const { Game, moves } = await import('/src/game.js');
    const simulation = new Game(() => {});
    try {
      for (const [name, move] of Object.entries(moves)) {
        if (!move.group) continue;
        simulation.reset();
        simulation.trigger(name);
        let airborneHit = false;
        for (let step = 0; step < 160 && simulation.move; step++) {
          simulation.step();
          if (simulation.hits && !simulation.grounded && simulation.pos.y > .25) airborneHit = true;
        }
        if (simulation.hits !== Number(!!move.contact)) throw Error(name + ' contact count');
        if (move.flight && move.contact && !airborneHit) throw Error(name + ' missed airborne contact');
        if (!simulation.grounded || simulation.mode !== 'idle') throw Error(name + ' did not recover');
      }
    } finally {
      simulation.world.free();
    }
  });
  assert.deepEqual(errors,[]);
  console.log('Passed skinning, gait, move list, airborne contact and recovery, desktop play, parkour, combat, combos, close-up, misses, ragdoll, controls and pause.');
} finally {
  await browser?.close();
  await server.close();
}
