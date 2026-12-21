import { elevation, project, px } from './game.js';

const colors = {
  shoe: ['#ffb678','#6e3336','#2d1f2e','#ffd593'],
  backpack: ['#d59963','#63565e','#181520','#c46838'],
  tie: ['#ffb98d','#ae2630','#622030','#ff7231'],
  calculator: ['#cfdee6','#404f65','#201824','#74ebf8'],
  chair: ['#ffce80','#455569','#141b29','#91cedd'],
  mug: ['#fff1ca', '#d14b2c', '#922621', '#ffad52'],
  laptop: ['#a0cada', '#16425b', '#141f2c', '#6af7ff'],
  plant: ['#ffc398', '#a54b35', '#592337', '#65c98d'],
};

function shape(c, d, color, stroke = '#151523', width = 1.35) {
  const path = new Path2D(d);
  c.fillStyle = color;
  c.fill(path);
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = width;
    c.stroke(path);
  }
}

function paint(c, kind) {
  const [light, mid, dark, accent] = colors[kind];
  c.lineJoin = 'round';
  if(kind==='shoe'){
    shape(c,'M-14 -6L-6 -5Q-1 1 11 1L15 6H-12Z',mid);
    shape(c,'M-14 5H15V8H-14Z',dark);
  }else if(kind==='tie'){
    shape(c,'M-15 1L-9 -4L14 4L9 8Z',mid);
  }else if(kind==='calculator'||kind==='backpack'){
    const pack=kind==='backpack';
    c.scale(pack?1.3:.72,pack?1.3:.72);
    shape(c,'M-11 7V-15L-7 -19H8L11 -15V7Z',mid);
    shape(c,'M-8 -14H8V-8H-8Z',accent);
    c.fillStyle=light;
    for(let i=0;i<9;i++)c.fillRect(-7+i%3*5,-5+Math.floor(i/3)*4,3,2);
  }else if (kind === 'chair') {
    shape(c,'M-2 -7H2V4L16 7V10L0 8L-16 10V7L-2 4Z',dark);
    shape(c,'M-17 -5L-9 -16L15 -12L17 -6L9 -2Z',mid);
    shape(c,'M-15 -14L-17 -38Q-8 -44 8 -39L11 -13Z',mid);
    shape(c,'M-13 -16L-14 -37L6 -36L8 -19Z',dark,null);
    shape(c,'M-13 -37L7 -38L7 -35Z',accent,null);
  } else if (kind === 'laptop') {
    shape(c, 'M-16 6L-8 -3H17L11 9L-15 9Z', light);
    shape(c, 'M-12 5L-8 0H12L9 5Z', dark, null);
    c.fillStyle = '#9faabb';
    for (let x = -9; x < 10; x += 3) c.fillRect(x, 2, 1.6, .8);
    shape(c, 'M-10 -1L-13 -18L14 -16L16 0Z', mid);
    shape(c, 'M-8 -3L-11 -16L12 -14L14 -2Z', dark, null);
    c.fillStyle = accent;
    for (let i = 0; i < 4; i++) c.fillRect(-8 + i, -13 + i * 2.6, 5 + i % 2 * 6, .85);
    shape(c, 'M4 -15L12 -14L14 -2L-3 -3Z', '#92ebff4d', null);
    c.fillStyle = accent;
    c.fillRect(-13, 6, 20, .9);
  } else if (kind === 'mug') {
    shape(c, 'M5 -5C18 -9 15 6 5 5V2Q14 0 6 -2Z', light);
    shape(c, 'M-9 -8Q-2 -12 8 -8L6 7Q0 11 -7 7Z', mid);
    shape(c, 'M3 -6L7 -7L5 6L1 8Z', dark, null);
    shape(c, 'M-9 -8Q-2 -13 8 -8Q1 -4 -9 -8Z', dark, light, 1.6);
    shape(c, 'M-4 -4H1L-2 0H1L-5 6L-3 1H-6Z', light, null);
  } else {
    shape(c, 'M-12 -3L12 -3L9 10Q0 14 -9 10Z', mid);
    shape(c, 'M1 11L4 -2H11L9 9Z', dark, null);
    shape(c, 'M-14 -7L14 -7V-2L-13 -1Z', light);
    for (let i = -2; i <= 2; i++) {
      c.save();
      c.translate(0, -6);
      c.rotate(i * .59);
      c.scale(1, i % 2 ? .78 : 1);
      shape(c, 'M0 1Q-12 -13 -2 -24Q9 -12 0 1Z', i < 0 ? '#39866e' : '#205b4e');
      shape(c, 'M0 -3Q-8 -13 -2 -23Z', accent, null);
      c.restore();
    }
  }
}

// Fragments rise from the impact, bounce once, then settle on the tile.
// Their trajectories are sampled from simulation age so pause freezes them.
function debris(c, item) {
  const t = item.age;
  const height = Math.max(0, item.y * px * elevation);
  const palette = colors[item.kind];
  if (t < .17) {
    c.save();
    c.translate(0, -height);
    c.globalAlpha = 1 - t / .17;
    c.strokeStyle = '#fff3b6';
    c.lineWidth = 3;
    for (let i = 0; i < 11; i++) {
      c.rotate(.571);
      c.beginPath();
      c.moveTo(13 + t * 135, 0);
      c.lineTo(24 + t * 155 + (i % 3) * 7, 0);
      c.stroke();
    }
    c.restore();
  }
  for (let i = 0; i < 17; i++) {
    const vx = Math.cos(i * 8) * (28 + 8 * (i % 9));
    const vy = 70 + i * 9;
    const land = (vy + Math.sqrt(vy * vy + 1320 * height)) / 660;
    const bounce = Math.max(0, t - land);
    const h = t < land ? height + vy * t - 330 * t * t : Math.max(0, bounce * (48 - 330 * bounce));
    c.save();
    c.translate(vx * Math.min(land + .13, t), Math.sin(i * 5) * 7 - h);
    c.rotate(i * 3 + Math.min(land + .13, t) * vx * .17);
    c.scale(1 - i / 26, h > 0 ? 1 : .52);
    shape(c, i % 2 ? 'M-6 2L-2 -4L5 1Z' : 'M-4 -2L6 -3L3 3L-5 1Z', palette[i % 4], '#101019', .7);
    c.restore();
  }
}

export function officeProps(scene, sprite) {
  const pool = [];
  return (game, grip) => {
    for (const entry of pool) if(entry) entry.art.mesh.visible = entry.shade.mesh.visible = false;
    const p1 = !game.held && !game.ragdoll && game.nearest(game);
    const p2 = game.local && !game.rival.held && !game.rival.ragdoll && game.nearest(game.rival);
    game.props.forEach((item, i) => {
      if (item.state==='equipped' || item.state==='consumed')return;
      if (!pool[i]) {
        const shade = sprite(scene, 52, 22, 11);
        shade.draw(c => {
          const g = c.createRadialGradient(0, 0, 0, 0, 0, 24);
          g.addColorStop(0, '#01040af5');
          g.addColorStop(1, '#01030900');
          c.scale(1, .35);
          c.fillStyle = g;
          c.fillRect(-26, -26, 52, 52);
        });
        pool[i] = { art: sprite(scene, 260, 246, 220, 1.5), shade };
      }
      const entry = pool[i], { art, shade } = entry;
      const p = project({ ...item, y: 0 });
      const broken = item.state === 'broken';
      const loose = item.state === 'floor';
      const held = item.state === 'held';
      const resting = broken && item.age > 1.4;
      const highlight = item === p1 ? '#85efff' : item === p2 ? '#ff865c' : null;
      const h = item.kind === 'plant' ? 12 : 9;
      shade.place(p, p.y - .15);
      shade.mesh.visible = !held && !broken;
      shade.mesh.material.opacity = loose ? 1 : .42;
      art.mesh.visible = true;
      art.place(broken ? p : (held && grip?.(item.owner)) || project(item), broken ? (resting ? p.y - .13 : 1988) : loose ? p.y + .16 : 1989);
      if (entry.item === item && entry.state === item.state && entry.highlight === highlight &&
          (loose || held || (resting && entry.resting))) return;
      Object.assign(entry, { item, state: item.state, resting, highlight });
      art.draw(c => {
        if (broken) return debris(c, item);
        if (highlight) {
          c.save();
          c.strokeStyle = c.shadowColor = highlight;
          c.shadowBlur = 6;
          c.lineWidth = 1.25;
          c.beginPath();
          c.ellipse(0, 0, 21, 6, 0, 0, Math.PI * 2);
          c.stroke();
          c.restore();
        }
        if (loose) c.translate(0, -h);
        if (item.state === 'flying' && item.kind!=='chair') c.rotate(item.age * 12 * Math.sign(item.vx - item.vz));
        if (held) c.scale(.86, .86);
        if(item.kind==='coffee'){
          c.shadowColor='#8bfff9';c.shadowBlur=14;
          shape(c,'M-2 -29H2V-25H6V-21H2V-17H-2V-21H-6V-25H-2Z','#abfff3');
          paint(c,'mug');
        } else paint(c,item.kind);
      });
    });
  };
}
