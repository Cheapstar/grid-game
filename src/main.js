import './style.css';
import RAPIER from '@dimforge/rapier3d-compat';
import { Game, bag, ledges, dt, moves, cooldown, project } from './game.js';
import { Sound } from './audio.js';
import { createView } from './render.js';
import { moveIcon } from './move-icons.js';
import { Inspector } from './inspector.js';

const $ = selector => document.querySelector(selector);
const menu = $('#menu');
const audio = new Sound();
const buttons = {};
const bindings = {};
for (const [name, move] of Object.entries(moves)) {
  const button = document.createElement('button');
  button.dataset.action = name;
  button.className = name;
  button.innerHTML = '<kbd>' + move.key.replace('Key', '') + '</kbd>' + moveIcon(name)
    + '<b>' + move.label + '</b>';
  button.setAttribute('aria-label', move.label);
  $(move.ultimate ? '#specials' : move.power ? '#combat' : '#parkour').append(button);
  buttons[name] = button;
  bindings[move.key] = name;
}

function start(game, view) {
  let last = performance.now();
  let accumulator = 0;
  let speed = 1;
  let sound = false;
  let paused = false;
  const arrows = {
    ArrowUp: 'KeyW', ArrowDown: 'KeyS', ArrowLeft: 'KeyA', ArrowRight: 'KeyD', ShiftRight: 'ShiftLeft',
  };
  const keycaps = [...document.querySelectorAll('[data-code]')];
  const hits = $('#hits');

  const inspector = new Inspector(
    () => { if (!paused) { game.triggerImpact(); draw(); } },
    () => draw(),
  );

  function draw() {
    view.render(game, { showRig: inspector.visible });
    inspector.update(game.rigStats);
    for (const [name, b] of Object.entries(buttons)) {
      b.classList.toggle('active', game.mode === name);
    }
    for (const k of keycaps) {
      k.classList.toggle('active', game.keys.has(k.dataset.code) ||
        Object.keys(arrows).some(code => arrows[code] === k.dataset.code && game.keys.has(code)));
    }
    for (const b of [buttons.special, buttons.stamp]) {
      b.disabled = game.recharge > 0;
      b.style.setProperty('--charge', (1 - game.recharge / cooldown) * 100 + '%');
    }
    const hint = game.hintTime > 0 ? game.hint : '';
    if ($('#feedback').textContent !== hint) $('#feedback').textContent = hint;
    if (Number(hits.textContent) !== game.hits) {
      hits.textContent = String(game.hits).padStart(2, '0');
      hits.classList.remove('pop');
      if (game.hits) {
        void hits.offsetWidth;
        hits.classList.add('pop');
      }
    }
  }

  function pause(value) {
    paused = value;
    game.keys.clear();
    audio.setEnabled(!paused && sound);
    if (paused) menu.showModal();
    else {
      $('#reference').open = false;
      menu.close();
      $('#pause').blur();
    }
  }

  for (const [name, b] of Object.entries(buttons)) {
    b.onclick = () => { if (!paused) game.trigger(name); };
  }
  $('#reset').onclick = () => { game.reset(); draw(); };
  $('#pause').onclick = () => pause(true);
  $('#resume').onclick = () => pause(false);
  menu.oncancel = e => { e.preventDefault(); pause(false); };
  $('#sound').onclick = () => {
    sound = !sound;
    $('#sound').setAttribute('aria-pressed', String(sound));
    audio.setEnabled(sound);
  };
  $('#speed').onclick = () => {
    speed = speed === 1 ? 0.5 : 1;
    $('#speed').textContent = speed === 1 ? '1×' : '½×';
    $('#speed').setAttribute('aria-pressed', String(speed !== 1));
  };
  $('#full').onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      game.inform('Fullscreen is unavailable in this window');
    }
  };
  document.addEventListener('fullscreenchange', () => {
    $('#full').setAttribute('aria-pressed', String(!!document.fullscreenElement));
  });
  // Restore the Space jump shortcut after pointer clicks. Keyboard navigation
  // keeps normal button focus and Enter/Space activation.
  document.addEventListener('click', e => {
    if (e.detail > 0) e.target.closest('button')?.blur();
  });
  const commands = { KeyR: '#reset', KeyF: '#full', KeyZ: '#speed', KeyM: '#sound', KeyV: '#rig-toggle', Escape: '#pause' };
  window.addEventListener('keydown', e => {
    if (paused || e.metaKey || e.altKey || e.ctrlKey) return;
    const code = e.code;
    if (code === 'Space' && e.target instanceof HTMLButtonElement) return;
    if (bindings[code] || arrows[code] || commands[code] || code === 'KeyB') e.preventDefault();
    if (e.repeat) return;
    if (code === 'KeyB') inspector.impact();
    else if (commands[code]) $(commands[code]).click();
    else if (bindings[code]) game.trigger(bindings[code]);
    else game.keys.add(code);
  });
  window.addEventListener('keyup', e => game.keys.delete(e.code));
  window.addEventListener('blur', () => game.keys.clear());
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && !paused) pause(true);
  });

  function tick(seconds) {
    if (paused) return;
    accumulator += seconds * speed;
    while (accumulator >= dt - 1e-8) {
      game.step();
      accumulator -= dt;
    }
  }
  const snapshot = () => ({
    coordinates: 'Metres from spawn, +x down-right, +z down-left, y up. Screen coordinates in alley artwork pixels.',
    character: game.character.id,
    position: game.pos,
    screen: project(game.pos),
    action: game.move?.name || '',
    clip: game.move?.clip || game.mode,
    mode: game.mode,
    t: game.t,
    facing: game.dir,
    yaw: game.displayYaw,
    vy: game.vy,
    grounded: game.grounded,
    ragdoll: game.ragdoll,
    recovering: game.recovering,
    rigVisible: inspector.visible,
    rig: game.rigStats,
    hits: game.hits,
    cooldown: game.recharge,
    paused,
    speed,
    sound,
    bag,
    ledges,
    hint: game.hintTime > 0 ? game.hint : '',
  });
  window.__versus = {
    getState: snapshot,
    project: (x, y, z) => project({ x, y, z }),
    triggerImpact: impulse => { game.triggerImpact(impulse); draw(); },
  };
  window.render_game_to_text = () => JSON.stringify(snapshot(), (_, v) => (typeof v === 'number' ? +v.toFixed(3) : v));
  window.advanceTime = ms => { tick(ms / 1000); draw(); last = performance.now(); };
  const manual = new URLSearchParams(location.search).has('manual');
  draw();
  $('#loading').remove();
  view.renderer.setAnimationLoop(now => {
    const delta = Math.min(Math.max((now - last) / 1000, 0), 0.1);
    last = now;
    if (!manual && !paused) {
      tick(delta);
      draw();
    }
  });
  window.addEventListener('resize', () => requestAnimationFrame(draw));
}

try {
  const [view] = await Promise.all([
    createView($('#scene')), RAPIER.init(), document.fonts.load('italic 800 19px "Barlow Condensed"'),
  ]);
  start(new Game((event, info) => audio.play(event, info)), view);
} catch (error) {
  console.error(error);
  $('#loading').textContent = 'Unable to open Neon Alley. Check WebGL and reload.';
}
