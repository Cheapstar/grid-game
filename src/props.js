// Local coordinates are screen pixels, with the origin at the base of the prop.
const ink = '#0d1316';
const paths = new Map();

function paint(ctx, path, fill, stroke, width = 1) {
  if (typeof path === 'string') {
    if (!paths.has(path)) paths.set(path, new Path2D(path));
    path = paths.get(path);
  }
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill(path);
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.stroke(path);
  }
}

function oval(ctx, x, y, rx, ry, fill, stroke, width) {
  const p = new Path2D();
  p.ellipse(x, y, rx, ry, 0, 0, 2 * Math.PI);
  paint(ctx, p, fill, stroke, width);
}

function shade(ctx, x1, y1, x2, y2, stops) {
  const grad = ctx.createLinearGradient(x1, y1, x2, y2);
  for (const [offset, color] of stops) grad.addColorStop(offset, color);
  return grad;
}

function drawStand(ctx) {
  // A cast iron foot with a rubber skirt and a bolted spring socket.
  for (let i = 4; i >= 0; i--) {
    oval(ctx, 1 + i, -2, 28 + i * 3, 9 + i * 1.25, '#050e1236');
  }
  paint(ctx, 'M-28 -6 Q-28 -12 -23 -14 H23 Q28 -12 28 -6 L28 -4 C27 7 -27 7 -28 -4 Z',
    shade(ctx, -28, 0, 28, 0, [[0, '#4a3931'], [.17, '#282627'], [.75, '#0d1619'], [1, '#24383c']]), ink, 2);
  paint(ctx, 'M-27 -7 C-26 3 26 3 27 -7 M-17 -1 L-17 1 M-14 0 L-14 2 M10 1 L10 3 M14 0 L14 2',
    null, '#090e11', 1.3);
  paint(ctx, 'M-26 -7 L-25 -4 L-19 -2 M18 -1 L24 -3', null, '#aa957f', .65);
  oval(ctx, 0, -11, 25, 8.4, '#1e292b', ink, 1.6);
  paint(ctx, 'M-24 -11 Q-22 -18 -2 -18 L-11 -14 L-14 -8 L-21 -8 L-17 -6 Q-24 -8 -24 -11Z', '#654537');
  paint(ctx, 'M-24 -12 Q-19 -17 -8 -17 M-22 -8 L-17 -6', null, '#f0b987', 1.1);
  paint(ctx, 'M7 -4 Q24 -6 24 -11 M23 -12 L20 -15 M19 -15 L17 -16', null, '#68958e', 1.2);
  for (const [x, y] of [[-19, -11], [-9, -6], [14, -8], [17, -14]]) {
    oval(ctx, x, y, 1.8, 1.2, '#111a1c', ink);
    oval(ctx, x, y - .8, 1.4, .75, x < 0 ? '#c89872' : '#829d96');
  }
  paint(ctx, 'M-12 -11 L-10 -18 H10 L12 -11 C12 -6 -12 -6 -12 -11 Z',
    '#141e20', ink, 1.2);
  paint(ctx, 'M-10 -11 L-8 -17 L-4 -16 L-4 -9 L-6 -9 L-7 -13 L-8 -10 Z', '#92674c');
  oval(ctx, 0, -17, 10, 3.6, '#626b64', ink, 1.2);
}

function drawSpring(ctx, tilt, stretch) {
  // World-space coil centers follow a circular arc as the top bends away.
  const turn = (t) => {
    const a = t * tilt;
    const length = 27 * stretch * t;
    return [Math.sin(a / 2) * length, -17 - Math.cos(a / 2) * length, a];
  };
  ctx.save();
  ctx.translate(0, -17);
  ctx.rotate(tilt * .5);
  ctx.fillStyle = '#0d181a';
  ctx.fillRect(-4, -27 * stretch, 8, 27 * stretch);
  ctx.restore();
  for (let i = 0; i < 6; i++) {
    const [x, y, a] = turn((i + .5) / 6);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a - .15);
    oval(ctx, 0, 0, 7.4, 2.8, '#273032', ink, 1.3);
    paint(ctx, 'M-6 0 Q-6 -2 1 -2 L-3 0 L-1 1 L-4 1 Z', '#e4ae7a');
    paint(ctx, 'M2 -2 Q6 -2 6 0', null, '#72928e', .95);
    ctx.restore();
  }
  const [x, y] = turn(1);
  ctx.translate(x, y);
  ctx.rotate(tilt);
}

function drawLeather(ctx, time) {
  // Local origin is at the top of the spring. The bag hangs over the socket.
  paint(ctx, 'M-11 -9 H11 L10 0 Q0 6 -10 0Z', '#322628', ink, 1.5);
  oval(ctx, 0, -2, 10.4, 2.7, '#553b32', ink);
  const leather = shade(ctx, -24, -64, 25, -52, [
    [0, '#ec6236'], [.18, '#ce3820'], [.52, '#a62626'], [.8, '#701e25'], [1, '#391e27'],
  ]);
  paint(ctx, 'M-23 -86 C-23 -95 -14 -97 -2 -97 Q23 -97 23 -86 L23 -68 L22 -65 L23 -62 L22 -31 L20 -15 C20 1 -19 1 -20 -15 L-22 -38 L-21 -41 L-22 -44 Z',
    leather, '#130f15', 2.1);
  // Side panel, cold rim light, lantern reflection and a few leather creases.
  paint(ctx, 'M11 -87 Q18 -75 16 -68 L13 -66 L17 -65 L16 -52 L12 -21 L6 -14 L13 -15 L7 -6 Q21 -8 20 -21 L22 -63 L21 -66 L22 -86 Z',
    '#301c27aa');
  paint(ctx, 'M21 -84 L19 -67 L22 -69 L22 -84 Z M22 -63 L19 -61 L20 -53 L18 -36 L21 -43 Z M20 -34 L20 -22 L17 -19Z',
    '#638586');
  paint(ctx, 'M-22 -86 L-20 -45 L-18 -56 L-16 -35 L-13 -42 L-12 -72 L-8 -77 L-10 -80 L-6 -84Z',
    '#f45928aa');
  paint(ctx, 'M-21 -82 L-20 -49 L-19 -52 L-18 -71 L-16 -78 L-17 -85 Z M-20 -37 L-19 -26 L-18 -32Z', '#ff9b51');
  paint(ctx, 'M-16 -79 L-9 -78 L-15 -76 M-17 -75 L-12 -74 L-17 -73 M11 -70 L20 -68 L18 -66 M-21 -43 L-15 -40 L-20 -41 M-21 -39 L-12 -41 L-20 -37 M6 -33 L17 -36 L13 -33 M11 -32 L17 -34 L15 -31', '#540f1e9e');
  paint(ctx, 'M13 -86 Q17 -68 13 -46 L10 -22 M-15 -84 Q-14 -64 -12 -31', null, '#381720', .9);
  ctx.setLineDash([1.4, 2.4]);
  paint(ctx, 'M15 -84 Q19 -67 15 -46 L12 -22 M-17 -84 L-14 -32', null, '#f69666a1', .75);
  ctx.setLineDash([]);
  // Raised top cap and piped seam.
  oval(ctx, 0, -87, 22.9, 8.9, '#94211e', '#241319', 1.5);
  oval(ctx, 0, -88, 21, 7, '#d74b2a', '#f48c52', .7);
  paint(ctx, 'M-20 -88 Q-20 -93 1 -95 L-4 -93 L6 -94 L-5 -90 L-2 -89 L-12 -89 L-8 -87 L-15 -86 L-14 -84 Q-21 -85 -20 -88', '#ff9350');
  paint(ctx, 'M-19 -89 Q-16 -93 -7 -93 M-13 -89 L-9 -90 M3 -82 Q16 -83 19 -86', null, '#ffe2ae', 1);
  paint(ctx, 'M-20 -80 Q-5 -72 16 -78', null, '#4c1920', 1.05);
  paint(ctx, 'M-17 -78 Q-11 -75 -4 -75', null, '#ffd68b', .65);
  // Painted bull's-eye wraps toward the side facing the player.
  ctx.save();
  ctx.translate(-5, -54);
  ctx.transform(.84, .12, 0, 1, 0, 0);
  oval(ctx, 0, 0, 16, 16, '#f5d3a0', '#471620', 1.2);
  oval(ctx, 0, 0, 12.2, 12.2, '#962426');
  oval(ctx, 0, 0, 8.5, 8.5, '#ffda9e');
  oval(ctx, 0, 0, 4.7, 4.7, '#b2281e');
  paint(ctx, 'M-12 -10 L-8 -8 L-13 -9 M-15 -4 L-12 -3 L-15 -3 M5 7 L10 5 L7 7 M9 11 L15 5 L13 10 M-9 12 L-6 12 L-11 14', '#8c2821');
  ctx.restore();
  paint(ctx, 'M-21 -29 Q-2 -19 21 -29 L20 -17 Q-1 -6 -20 -17Z', '#211f25', '#211219', 1.25);
  paint(ctx, 'M-20 -28 Q0 -18 20 -28 M-19 -18 Q-1 -8 18 -17', null, '#b09469', .75);
  paint(ctx, 'M-20 -26 L-16 -24 L-16 -17 L-19 -19Z M17 -24 L20 -26 L19 -19 L17 -18Z', '#637170');
  paint(ctx, 'M-4 -22 L-2.6 -19 L1 -18.7 L-1.7 -16.5 L-1 -13.6 L-4 -15.2 L-6.9 -13.6 L-6.3 -16.8 L-9 -19 L-5.5 -19Z', '#ffdd9a');
  paint(ctx, 'M-17 -13 Q-10 -8 -4 -9 M-16 -11 L-14 -9', null, '#ef6d3d', 1.1);
  const glint = Math.pow(Math.max(0, Math.sin(time * 2.3)), 12);
  if (glint > .02) {
    ctx.globalAlpha *= glint;
    paint(ctx, 'M-16 -96 L-15 -92 L-10 -91 L-15 -90 L-16 -86 L-17 -90 L-22 -91 L-17 -92Z', '#fffbd4');
  }
}

export function drawDummy(ctx, { time = 0, hit = 0, power = 1, dir = 1 } = {}) {
  ctx.save();
  ctx.lineCap = ctx.lineJoin = 'round';
  drawStand(ctx);
  const age = 1 - hit;
  const tilt = dir * Math.sin(age * 6.5 * Math.PI) * hit ** 3 * power * .7;
  const squish = Math.cos(age * 7 * Math.PI) * hit ** 5 * power;
  drawSpring(ctx, tilt, 1 - squish * .23);
  ctx.scale(1 - .14 * squish, 1 + .1 * squish);
  drawLeather(ctx, time);
  ctx.restore();
}

const isoX = Math.SQRT1_2;
const isoY = Math.SQRT2 / 3;

function rect(ctx, x, y, w, h, fill, stroke, width = 1) {
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w, h);
  if (stroke) {
    ctx.lineWidth = width;
    ctx.strokeStyle = stroke;
    ctx.strokeRect(x, y, w, h);
  }
}

// Keep wear and knots fixed to their boards while the camera moves.
function grain(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function planks(ctx, w, h, colors, seed) {
  const random = grain(seed);
  const count = Math.max(2, Math.round(h / 18));
  const pitch = h / count;
  for (let i = 0; i < count; i++) {
    const y = i * pitch;
    rect(ctx, 0, y, w, pitch, colors[i % colors.length], '#162325', 1.5);
    rect(ctx, 0, y + 1, w, 1.1, '#ffdeac35');
    rect(ctx, 0, y + pitch - 2.5, w, 1.7, '#1613162b');
    for (let k = 0; k < w / 7; k++) {
      const x = random() * (w - 18);
      const v = y + 2 + random() * (pitch - 4);
      const length = Math.min(w - x, 3 + random() ** 3 * 50);
      const p = new Path2D();
      p.moveTo(x, v);
      p.lineTo(x + length, v + random() - .5);
      p.lineTo(x + length * .4, v + random() * 1.7);
      paint(ctx, p, random() > .35 ? '#090f193d' : '#fedf9a39');
    }
    const knot = .25 * w + random() * w * .5;
    oval(ctx, knot, y + pitch / 2, 4.5, 1.4, '#24171963', '#f4b57929', 1);
    oval(ctx, knot + 1, y + pitch / 2, 1.8, .8, '#17161b77');
  }
}

function hazard(ctx, x, y, length, size, lit) {
  ctx.save();
  ctx.translate(x, y);
  rect(ctx, 0, 0, length, size, '#162225', '#0d171d');
  ctx.beginPath();
  ctx.rect(0, 0, length, size);
  ctx.clip();
  const pitch = 15;
  const random = grain(Math.round(length * 17));
  for (let i = -pitch; i < length; i += pitch) {
    const p = new Path2D();
    p.moveTo(i, 0);
    p.lineTo(i + pitch / 2, 0);
    p.lineTo(i + pitch / 2 + size, size);
    p.lineTo(i + size, size);
    paint(ctx, p, lit ? '#edb557' : '#b68b47');
  }
  for (let i = 0; i < length / 3; i++) {
    rect(ctx, random() * length, random() * size, random() * 3, random() * 2, '#14252ac0');
  }
  rect(ctx, 0, 0, length, .9, '#fbd99e99');
  ctx.restore();
}

function bolt(ctx, x, y, lit) {
  oval(ctx, x, y, 1.9, 1.9, '#122025', '#101317', .8);
  oval(ctx, x - .3, y - .65, 1.15, .86, lit ? '#f4c89b' : '#a2b6a9');
}

function drawSide(ctx, w, h, lit) {
  planks(ctx, w, h, lit
    ? ['#745342', '#67483b', '#785541', '#543e35']
    : ['#334244', '#273538', '#354141', '#263538'], lit ? 11 : 18);
  const trim = lit ? '#56443a' : '#1e2f32';
  const rim = lit ? '#c58f64' : '#627575';
  const beam = Math.min(w * .105, 12);
  const rail = Math.min(h * .15, 9);
  // Recessed panels, corner posts and a riveted steel strap at each end.
  rect(ctx, 0, 0, w, h, shade(ctx, 0, 0, 0, h, [
    [0, '#090b1255'], [.44, '#13121e00'], [.85, '#0c0f1844'], [1, '#010d13be'],
  ]));
  rect(ctx, 0, h - rail, w, rail, trim, ink, 1.5);
  rect(ctx, 0, h - rail + .5, w, 1, rim);
  rect(ctx, 0, h - 3, w, 3, '#10171ac9');
  rect(ctx, 0, 0, w, rail, trim, ink, 1.5);
  rect(ctx, 0, rail, w, 2.5, '#16161c85');
  for (const u of [beam * 2, w - beam * 3]) {
    rect(ctx, u + 2, rail, beam, h - 2 * rail, '#0b0e1855');
    rect(ctx, u, rail, beam, h - 2 * rail, trim, '#211f1e');
    rect(ctx, u, rail, 1.4, h - 2 * rail, rim);
    for (const v of [rail + 4, h - rail - 4]) bolt(ctx, u + beam / 2, v, lit);
  }
  hazard(ctx, beam, .5, w - 2 * beam, rail - 1.3, lit);
  for (const u of [0, w - beam]) {
    rect(ctx, u, 0, beam, h, lit ? '#3f3a34' : '#203337', ink, 1.4);
    rect(ctx, u + 1, .7, 1.5, h - 2, lit ? '#ab7153' : '#52716e');
    rect(ctx, u + beam - 2, 1, 1.4, h - 1, '#121e22');
    rect(ctx, u, h - 8, beam, 2, '#080e1499');
    for (const v of [6, h - 6]) bolt(ctx, u + beam / 2, v, lit);
  }
  // Upright freight stencil with chipped paint.
  ctx.save();
  ctx.translate(w / 2, h * .52);
  const s = Math.min(h / 57, w / 130, 1.3);
  ctx.scale(s, s);
  ctx.globalAlpha *= lit ? .86 : .64;
  paint(ctx, 'M-13 12 H13 V14 H-13Z M-10 10 V-4 H-14 L-7 -13 L0 -4 H-4 V10Z M4 10 V-4 H0 L7 -13 L14 -4 H10 V10Z', '#f6d8a6');
  paint(ctx, 'M-11 4 L-6 3 L-9 5 M8 -1 L11 -2 L11 0 M4 9 L7 8 L4 10 M-8 -11 L-6 -9 L-10 -10', '#423934');
  ctx.restore();
  ctx.strokeStyle = '#0d171b';
  ctx.lineWidth = 1.7;
  ctx.strokeRect(0, 0, w, h);
}

function drawLid(ctx, w, d) {
  planks(ctx, w, d, ['#856950', '#937559', '#806956', '#836650', '#856e5a'], 73);
  // Warm spill from the string lights and cooler reflected light from the alley.
  rect(ctx, 0, 0, w, d, shade(ctx, 0, d, w, .3 * d, [
    [0, '#ec7a405c'], [.4, '#b07e5b12'], [1, '#0f394274'],
  ]));
  for (const x of [0, w - 11]) {
    rect(ctx, x, 0, 11, d, '#534a3f', '#1c2423', 1.4);
    rect(ctx, x + .7, 0, 1.5, d, '#eeaf74');
    rect(ctx, x + 8, 0, 2, d, '#302d2b');
  }
  for (const y of [0, d - 11]) {
    rect(ctx, 0, y, w, 11, '#54473d', '#142628', 1.3);
    rect(ctx, 0, y + 1, w, 1.7, '#b29878');
    rect(ctx, 0, y + 9, w, 1.4, '#312c2a');
  }
  for (const x of [0, w - 12]) {
    for (const y of [0, d - 12]) {
      rect(ctx, x, y, 12, 12, '#3c4744', '#192526');
      rect(ctx, x, y, 1.5, 12, '#bf9373');
      rect(ctx, x, y, 12, 1.4, '#84918a');
      bolt(ctx, x + 6, y + 6, true);
    }
  }
  // Thin wet specular breaks on the upper surface.
  const random = grain(127);
  for (let i = 0; i < w * d / 270; i++) {
    const x = 12 + random() * (w - 26);
    const y = 12 + random() * (d - 26);
    rect(ctx, x, y, Math.min(w - x - 8, 1 + random() * 9), .4 + random(), '#ffd29351');
  }
  ctx.strokeStyle = '#151a1c';
  ctx.lineWidth = 1.7;
  ctx.strokeRect(0, 0, w, d);
}

export function drawCrate(ctx, { w, d, h }) {
  ctx.save();
  ctx.lineJoin = 'round';
  const front = (w + d) / 2;
  const offset = (w - d) / 2;
  ctx.save();
  ctx.transform(isoX, isoY, -isoX, isoY, -offset * isoX, -front * isoY);
  for (const pad of [12, 7, 4, 1]) {
    rect(ctx, -pad + 3, -pad, w + 2 * pad, d + 2 * pad, '#0612163a');
  }
  ctx.restore();

  for (const direction of [-1, 1]) {
    ctx.save();
    ctx.transform(direction * isoX, -isoY, 0, 1, offset * isoX, front * isoY - h);
    drawSide(ctx, direction < 0 ? w : d, h, direction < 0);
    ctx.restore();
  }
  ctx.transform(isoX, isoY, -isoX, isoY, -offset * isoX, -front * isoY - h);
  drawLid(ctx, w, d);
  ctx.restore();
}
