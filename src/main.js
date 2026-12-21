import './style.css';
import RAPIER from '@dimforge/rapier3d-compat';
import { Game, bag, dt, moves, cooldown, project } from './game.js';
import { Sound } from './audio.js';
import { createView } from './render.js';
import { moveIcon } from './move-icons.js';
import { Inspector } from './inspector.js';
import { rosterMenu } from './roster-menu.js';

const $ = selector => document.querySelector(selector);
const menu = $('#menu');
const moveList = $('#move-list');
const moveGroups = new Map();
const audio = new Sound();
const buttons = {};
const bindings = {};
for (const [name, move] of Object.entries(moves)) {
  bindings[move.key] = name;
  const button = document.createElement('button');
  button.dataset.action = name;
  if (move.group) {
    if (!moveGroups.has(move.group)) {
      const group = document.createElement('section');
      const title = document.createElement('h3');
      title.textContent = move.group;
      group.append(title);
      $('#move-groups').append(group);
      moveGroups.set(move.group, group);
    }
    const key = document.createElement('kbd');
    key.textContent = move.key.replace(/^(Key|Digit)/, '');
    button.append(move.label, key);
    moveGroups.get(move.group).append(button);
    continue;
  }
  button.className = name;
  button.innerHTML = '<kbd>' + move.key.replace('Key', '') + '</kbd>' + moveIcon(name)
    + '<b>' + move.label + '</b>';
  button.setAttribute('aria-label', move.label);
  if (move.followUp) button.title = 'Tap twice for a ' + (move.strikeHand ? 'left hook' : 'spinning hook kick');
  $(move.ultimate ? '#specials' : '#combat').append(button);
  buttons[name] = button;
}

function start(game, view) {
  let last = performance.now();
  let accumulator = 0;
  let speed = 1;
  let closeUp = false;
  const ultimates = Object.entries(buttons).filter(([name]) => moves[name].ultimate);
  let sound = false;
  let paused = false;
  const arrows = {
    ArrowUp: 'KeyW', ArrowDown: 'KeyS', ArrowLeft: 'KeyA', ArrowRight: 'KeyD', ShiftRight: 'ShiftLeft',
  };
  const keycaps = [...document.querySelectorAll('[data-code]')];
  const movementKeys = new Set(keycaps.map(key => key.dataset.code));
  const hits = $('#hits');

  const inspector = new Inspector(
    () => { if (!paused) { game.triggerImpact(); draw(); } },
    () => draw(),
  );

  function draw() {
    view.render(game, { showRig: inspector.visible, closeUp });
    inspector.update(game.rigStats);
    for (const [name, b] of Object.entries(buttons)) {
      b.classList.toggle('active', game.mode === name);
    }
    for (const k of keycaps) {
      k.classList.toggle('active', game.keys.has(k.dataset.code) ||
        Object.keys(arrows).some(code => arrows[code] === k.dataset.code && game.keys.has(code)));
    }
    for (const [, b] of ultimates) {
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
  function pauseForSelection(open) {
    game.keys.clear();
    paused = open;
    audio.setEnabled(!open && sound);
    last = performance.now();
  }
  const handleRosterKey = rosterMenu(game.character, pauseForSelection, fighter => {
    const previous = game;
    game = new Game(previous.effect, fighter);
    previous.world.free();
    accumulator = 0;
    draw();
    last = performance.now();
  });
  function showMoves(open) {
    pauseForSelection(open);
    if (open) moveList.showModal();
    else {
      moveList.close();
      $('#open-moves').blur();
    }
  }
  $('#open-moves').onclick = () => showMoves(true);
  $('#close-moves').onclick = () => showMoves(false);
  moveList.oncancel = e => { e.preventDefault(); showMoves(false); };
  moveList.onclick = e => {
    const button = e.target.closest('[data-action]');
    if (!button) return;
    showMoves(false);
    game.trigger(button.dataset.action);
  };
  $('#reset').onclick = () => { game.reset(); draw(); };
  $('#pause').onclick = () => pause(true);
  $('#resume').onclick = () => pause(false);
  menu.oncancel = e => { e.preventDefault(); pause(false); };
  $('#sound').onclick = () => {
    sound = !sound;
    $('#sound').setAttribute('aria-pressed', String(sound));
    audio.setEnabled(sound);
  };
  $('#close-up').onclick = () => {
    closeUp = !closeUp;
    $('#close-up').setAttribute('aria-pressed', String(closeUp));
    draw();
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
  // Preserve button focus for keyboard navigation only.
  document.addEventListener('click', e => {
    if (e.detail > 0) e.target.closest('button')?.blur();
  });
  const commands = { KeyR: '#reset', KeyF: '#full', KeyZ: '#speed', KeyX: '#close-up', KeyM: '#sound', KeyV: '#rig-toggle', Escape: '#pause' };
  window.addEventListener('keydown', e => {
    if (e.metaKey || e.altKey || e.ctrlKey) return;
    const code = e.code;
    if (!menu.open && !moveList.open && handleRosterKey(e)) return;
    if ($('#roster').open) return;
    if (code === 'KeyT' && !menu.open) {
      if (!e.repeat) showMoves(!moveList.open);
      return;
    }
    if (moveList.open && moves[bindings[code]]?.group && !e.repeat) showMoves(false);
    if (paused) return;
    if (bindings[code] || arrows[code] || commands[code] || code === 'KeyB') e.preventDefault();
    if (e.repeat) return;
    if (code === 'KeyB') inspector.impact();
    else if (commands[code]) $(commands[code]).click();
    else if (bindings[code]) game.trigger(bindings[code]);
    else if (arrows[code] || movementKeys.has(code)) game.keys.add(code);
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
    coordinates: 'Metres from spawn, +x down-right, +z down-left, y up. Screen coordinates in rooftop artwork pixels.',
    character: game.character.id,
    characterName: game.character.name,
    team: game.character.team,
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
    closeUp,
    rig: game.rigStats,
    hits: game.hits,
    cooldown: game.recharge,
    paused,
    speed,
    sound,
    bag,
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
  $('#loading').textContent = 'Unable to open Rooftop Arena. Check WebGL and reload.';
}
