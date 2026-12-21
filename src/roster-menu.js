import { roster } from './characters/index.js';

export function showPortrait(target, { sheet, x, y, size }) {
  target.style.backgroundImage = 'url("' + sheet + '")';
  target.style.backgroundSize = (1536 / size * 100) + '% auto';
  target.style.backgroundPosition = (x / (1536 - size) * 100) + '% ' + (y / (1024 - size) * 100) + '%';
}

export function rosterMenu(initial, onPause, onSelect) {
  const dialog = document.querySelector('#roster');
  const open = document.querySelector('#open-roster');
  const teams = new Map();
  const options = [];
  let current = initial;

  function highlight() {
    open.setAttribute('aria-label', 'Choose fighter, currently ' + current.name);
    document.querySelector('#fighter-name').textContent = current.name;
    showPortrait(open.querySelector('.portrait'), current.portrait);
    for (const button of options) {
      button.setAttribute('aria-pressed', String(button.dataset.fighter === current.id));
    }
  }
  function toggle(visible) {
    onPause(visible);
    if (visible) {
      dialog.showModal();
      options[roster.indexOf(current)].focus();
    } else {
      dialog.close();
      if (document.activeElement instanceof HTMLButtonElement) document.activeElement.blur();
    }
  }
  function choose(fighter) {
    if (dialog.open) toggle(false);
    if (fighter === current) return;
    onSelect(fighter);
    current = fighter;
    highlight();
  }
  for (const fighter of roster) {
    if (!teams.has(fighter.team)) {
      const section = document.createElement('section');
      const title = document.createElement('h3');
      title.textContent = fighter.team;
      section.append(title);
      document.querySelector('#teams').append(section);
      teams.set(fighter.team, section);
    }
    const button = document.createElement('button');
    button.dataset.fighter = fighter.id;
    const art = document.createElement('span');
    art.className = 'portrait';
    showPortrait(art, fighter.portrait);
    const label = document.createElement('strong');
    label.textContent = fighter.name;
    button.append(art, label);
    button.onclick = () => choose(fighter);
    teams.get(fighter.team).append(button);
    options.push(button);
  }
  highlight();
  open.onclick = () => toggle(true);
  document.querySelector('#close-roster').onclick = () => toggle(false);
  dialog.oncancel = e => { e.preventDefault(); toggle(false); };
  const handle = e => {
    if (dialog.open && e.code === 'Escape') {
      toggle(false);
    } else if (e.code === 'Backquote') {
      if (!e.repeat) toggle(!dialog.open);
    } else if (e.code === 'BracketLeft' || e.code === 'BracketRight') {
      const step = e.code === 'BracketLeft' ? -1 : 1;
      if (!e.repeat) choose(roster[(roster.indexOf(current) + step + roster.length) % roster.length]);
    } else if (dialog.open && ['ArrowUp','ArrowDown','ArrowRight','ArrowLeft'].includes(e.code)) {
      const step = { ArrowUp: -6, ArrowDown: 6, ArrowRight: 1, ArrowLeft: -1 }[e.code];
      options[(options.indexOf(document.activeElement) + step + options.length) % options.length].focus();
    } else return false;
    e.preventDefault();
    return true;
  };
  handle.sync = fighter => { current = fighter; highlight(); };
  return handle;
}
