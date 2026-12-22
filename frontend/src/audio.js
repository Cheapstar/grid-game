// Synthesize the rain bed once. Independent channels scatter the patter across
// the roof, while sparse, short noise bursts suggest drops hitting the ground.
function rainBuffer(ctx) {
  const rate = 22050;
  const rain = ctx.createBuffer(2, rate * 7, rate);
  for (let ch = 0; ch < 2; ch++) {
    const data = rain.getChannelData(ch);
    let low = 0, mid = 0, drop = 0;
    for (let i = 0; i < data.length; i++) {
      const noise = Math.random() * 2 - 1;
      low += .055 * (noise - low);
      mid += .6 * (noise - mid);
      drop *= .993;
      if (Math.random() < .0014) drop = Math.random() ** 2 * .5;
      data[i] = .75 * low + .16 * mid + drop * (noise - low);
    }
  }
  return rain;
}

export class Sound {
  enabled = false;

  setEnabled(flag) {
    if (flag && !this.ctx) {
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!Context) return;
      const ctx = this.ctx = new Context();
      this.master = ctx.createGain();
      this.master.gain.value = 0;
      this.master.connect(ctx.destination);
      this.noise = rainBuffer(ctx);
      const rain = ctx.createBufferSource();
      const level = ctx.createGain();
      level.gain.value = .065;
      rain.buffer = this.noise;
      rain.loop = true;
      rain.connect(level).connect(this.master);
      rain.start();
    }
    if (!this.ctx) return;
    this.enabled = flag;
    clearTimeout(this.sleep);
    if (flag) this.ctx.resume();
    this.master.gain.setTargetAtTime(flag ? 1 : 0, this.ctx.currentTime, flag ? .08 : .025);
    if (!flag) this.sleep = setTimeout(() => this.ctx.suspend(), 200);
  }

  play(event, { power = 1, name } = {}) {
    if (!this.enabled) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const pitch = .965 + Math.random() * .07;

    // Each layer has its own frequency sweep and short attack to avoid clicks.
    const layer = (type, hz, endHz, duration, peak, attack = .004, delay = 0) => {
      const start = now + delay;
      const source = type === 'air' ? ctx.createBufferSource() : ctx.createOscillator();
      const env = ctx.createGain();
      let voice = source;
      if (type === 'air') {
        source.buffer = this.noise;
        voice = ctx.createBiquadFilter();
        voice.type = 'bandpass';
        voice.Q.value = .72;
        source.connect(voice);
      } else source.type = type;
      voice.frequency.setValueAtTime(hz * pitch, start);
      voice.frequency.exponentialRampToValueAtTime(endHz * pitch, start + duration);
      env.gain.setValueAtTime(0, start);
      env.gain.linearRampToValueAtTime(peak, start + attack);
      env.gain.exponentialRampToValueAtTime(.0001, start + duration);
      voice.connect(env).connect(this.master);
      // Leave enough buffer for the full thunder tail, even at a late offset.
      source.start(start, type === 'air' ? Math.random() * (this.noise.duration - duration) : 0);
      source.stop(start + duration);
      return voice.frequency;
    };

    switch (event) {
      case 'step':
        layer('triangle', 118, 49, .11, .05 * power);
        layer('air', 1580, 400, .085, .19 * power);
        break;
      case 'break':
        layer('triangle', 168, 46, .26, .24);
        layer('air', 5100, 550, .38, .96);
        for (let i = 0; i < 6; i++) {
          layer('sine', 1300 + 396 * i, 800 + 376 * i, .17, .026, .002, i * .033);
        }
        break;
      case 'toss':
        layer('air', 1800, 260, .23, .64, .025, .21);
        break;
      case 'thunder':
        layer('air', 157, 52, 2.4, .62, .12);
        layer('air', 95, 46, 3.2, .48, .24, .28);
        break;
      case 'takeoff':
        layer('air', 680, 3300, .27, .48, .043);
        layer('sine', 154, 299, .17, .048, .02);
        break;
      case 'land':
        layer('triangle', 126, 52, .18, .13);
        layer('air', 1350, 410, .2, .52);
        layer('air', 4500, 2300, .12, .31, .008, .045);
        break;
      case 'slip':
        layer('sine', 400, 950, .15, .036, .012, .21);
        layer('air', 3000, 810, .26, .39, .018, .14);
        break;
      case 'stamp':
        layer('air', 275, 1900, .6, .31, .41);
        layer('triangle', 95, 470, .6, .065, .34);
        break;
      case 'special':
        layer('air', 210, 3100, .69, .73, .57);
        layer('triangle', 60, 276, .68, .078, .54);
        layer('sine', 88, 418, .65, .042, .56);
        break;
      case 'swing':
        layer('air', 1700 / power, 250, .24 * power, .59, .022);
        break;
      case 'hit': {
        layer('sine', 149, 38, .24 * power, .21 * power);
        layer('triangle', 273, 66, .095, .098);
        layer('air', 3100, 740, .17, .83, .002);
        // Pitch rebounds just after impact as the bag swings back.
        const spring = layer('sine', 246, 150, .47, .058 * power, .022, .055);
        spring.exponentialRampToValueAtTime(141 * pitch, now + .142);
        spring.exponentialRampToValueAtTime(303 * pitch, now + .235);
        spring.exponentialRampToValueAtTime(192 * pitch, now + .34);
        if (name === 'special') layer('air', 1280, 150, .68, .7, .07, .06);
        if (name === 'stamp') {
          layer('air', 730, 230, .32, .89);
          layer('triangle', 215, 57, .16, .16);
        }
        break;
      }
      case 'reset':
        layer('sine', 392, 392, .18, .05);
        layer('sine', 587, 587, .29, .035, .01, .07);
        break;
    }
  }
}
