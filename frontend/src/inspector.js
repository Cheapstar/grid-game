export class Inspector {
  constructor(onImpact, onToggle = () => {}) {
    this.onImpact = onImpact;
    this.onToggle = onToggle;
    this.panel = document.querySelector('#rig-panel');
    this.button = document.querySelector('#rig-toggle');
    this.mode = document.querySelector('#rig-mode');
    this.stats = document.querySelector('#rig-stats');
    this.button.onclick = () => this.toggle();
    document.querySelector('#test-impact').onclick = () => this.impact();
  }

  get visible() {
    return !this.panel.hidden;
  }

  toggle() {
    this.panel.hidden = this.visible;
    this.button.setAttribute('aria-pressed', String(this.visible));
    this.button.title = this.visible ? 'Hide rig (V)' : 'Show rig (V)';
    this.onToggle(this.visible);
  }

  impact() {
    this.onImpact();
  }

  update({ mode, jointCount, boneCount, recovering, ragdoll }) {
    const label = recovering ? 'Recovering' : ragdoll ? 'Pratfall' : mode;
    if (this.mode.textContent !== label) this.mode.textContent = label;
    const stats = boneCount ? jointCount + ' joints · ' + boneCount + ' bones' : 'Sprite sockets';
    if (this.stats.textContent !== stats) this.stats.textContent = stats;
  }
}
