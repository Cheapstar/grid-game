const tau = 2 * Math.PI;
const clamp = x => Math.min(1, Math.max(0, x));

export function ellipse(c, x, y, w, h, color, lineWidth) {
  c.beginPath();
  c.ellipse(x,y,w,h,0,0,tau);
  if (lineWidth) {
    c.strokeStyle = color;
    c.lineWidth = lineWidth;
    c.stroke();
  } else {
    c.fillStyle = color;
    c.fill();
  }
}

function polygon(c, count, outer, inner, fill, variance = 0) {
  c.beginPath();
  for (let i = 0; i < count * 2; i++) {
    const a = i / count * Math.PI;
    const r = (i % 2 ? inner : outer) * (1 + variance * Math.sin(i * 121.7));
    c.lineTo(Math.cos(a)*r,Math.sin(a)*r);
  }
  c.closePath();
  c.fillStyle = fill;
  c.fill();
}

// Project the pose along the overhead light onto the wet ground. Stroke
// overlapping limbs opaquely in one path so joints don't darken twice.
export function castShadow(c, joints, projectFloor, scale, opacity) {
  const project = joint => {
    const p = projectFloor(joint);
    const rise = Math.max(0, joint.y - .06) * scale;
    return [p.x - rise * .19, (p.y + rise * .14) / .42];
  };
  c.save();
  c.scale(1, .42);
  c.beginPath();
  function limb(from, to, radius) {
    const [x, y] = project(from);
    const [u, v] = project(to);
    const r = radius * scale;
    const a = Math.atan2(v - y, u - x) - Math.PI / 2;
    c.moveTo(u + r * Math.cos(a), v + r * Math.sin(a));
    c.arc(u, v, r, a, a + Math.PI);
    c.arc(x, y, r, a + Math.PI, a + tau);
    c.closePath();
  }
  limb(joints.pelvis, joints.chest, .16);
  limb(joints.chest, joints.head, .128);
  for (const side of ['left', 'right']) {
    const j = key => joints[side + key];
    limb(j('Shoulder'), j('Elbow'), .089);
    limb(j('Elbow'), j('Wrist'), .062);
    limb(j('Hip'), j('Knee'), .102);
    limb(j('Knee'), j('Ankle'), .09);
    limb(j('Ankle'), j('Toe'), .073);
  }
  c.fillStyle = '#030d10';
  c.globalAlpha = opacity * .81;
  c.fill();
  c.restore();
}

// The stars follow the fallen worker's head and disappear as he sits up.
export function dizzyStars(c, t) {
  const u = (t - .49) / .27;
  c.globalAlpha = clamp(u * 8) * clamp((1 - u) * 5);
  c.strokeStyle = '#ffd26a';
  c.lineWidth = 1.1;
  c.beginPath();
  c.ellipse(0, 0, 19, 5, -.14, u * tau, u * tau + 4.6);
  c.stroke();
  for (let i = 0; i < 3; i++) {
    const a = tau * (u + i / 3);
    c.save();
    c.translate(19 * Math.cos(a), 6 * Math.sin(a) - 3 * Math.cos(a));
    c.rotate(a * 2);
    polygon(c, 5, 5.4, 2.4, '#ffda61');
    c.restore();
  }
}

export function marker(c, game, scale, showRig) {
  c.scale(scale,scale);
  if (showRig) {
    c.shadowColor = '#16daff';
    c.shadowBlur = 10;
    ellipse(c,0,0,64,24,'#23d4ff15');
    ellipse(c,0,0,64,24,'#6cf4ff',1.8);
    c.shadowBlur = 0;
    c.strokeStyle = '#ecffff';
    c.lineWidth = 3;
    for (let i=0;i<3;i++) {
      const a = game.time*.48+i*tau/3;
      c.beginPath();
      c.ellipse(0,0,64,24,0,a,a+.23);
      c.stroke();
    }
  }
  if (game.landing > 0 || game.mode === 'slide') {
    const motion = game.landing || 1-(game.time*4)%1;
    c.globalAlpha = motion*.85;
    for (let i = 0; i < 16; i++) {
      const d = 11 + Math.abs(Math.cos(67*i))*55;
      const t = 1-motion;
      const x = (i%2 ? -1 : 1) * (10 + d*t);
      const y = -Math.sin(t*3.14)*(8+(i%4)*8) + (i%5)*3;
      ellipse(c,x,y,1+i%3,.95,'#e3ffff');
    }
    ellipse(c,0,1,20+(1-motion)*58,7+(1-motion)*24,'#99edff',1.3);
  }
}

// Contact shadows and small puddle splashes follow the actual projected
// shoe, including the roll onto the toe just before takeoff.
export function footContact(c, heel, toe, clearance, phase, scale) {
  const weight = clamp(1 - clearance / 0.16);
  if (!weight) return;
  const x = heel.x * 0.6 + toe.x * 0.4;
  const y = heel.y * 0.6 + toe.y * 0.4;
  c.save();
  c.translate(x, y);
  c.scale(scale, scale);
  c.save();
  c.rotate(Math.atan2(toe.y - heel.y, toe.x - heel.x));
  c.scale(0.6 + Math.hypot(toe.x - heel.x, toe.y - heel.y) / (40 * scale), 0.35);
  c.globalAlpha = weight;
  const shade = c.createRadialGradient(0, 0, 1, 0, 0, 21);
  shade.addColorStop(0, '#02060a');
  shade.addColorStop(0.5, '#02060ac4');
  shade.addColorStop(1, '#02060a00');
  ellipse(c, 0, 0, 21, 21, shade);
  c.restore();
  if (phase < 0.32) {
    const t = phase / 0.32;
    c.globalAlpha = weight * (1 - t) * 0.9;
    ellipse(c, 0, 1, 8 + 29 * t, 2 + 9 * t, '#b2ecf7', 1.2);
    for (let i = 0; i < 10; i++) {
      const dx = (i % 2 ? 1 : -1) * (5 + t * (14 + i * 2));
      const dy = -Math.sin(t * Math.PI) * (5 + i % 4 * 6);
      ellipse(c, dx, dy, 1 + i % 2, 1.1, '#dcfaff');
    }
  }
  c.restore();
}

// Tapered strips offset along the screen-space normal of the sampled swing.
export function brushTrail(c, path, elapsed, kick) {
  c.globalAlpha = clamp((0.12 - elapsed) / 0.09) * clamp((elapsed + 0.105) / 0.065);
  const last = path.length - 1;
  const pen = path.map((p, i) => {
    const a = path[Math.max(0, i - 1)], b = path[Math.min(last, i + 1)];
    const d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    return { p, nx: (a.y - b.y) / d, ny: (b.x - a.x) / d, taper: Math.sin(Math.PI * i / last) };
  });
  const stroke = (offset, width, color) => {
    c.beginPath();
    for (const side of [1, -1]) {
      for (let i = 0; i <= last; i++) {
        const { p, nx, ny, taper } = pen[side > 0 ? i : last - i];
        const r = offset * (0.52 + 0.48 * taper) + width * side * taper;
        c.lineTo(p.x + nx * r, p.y + ny * r);
      }
    }
    c.fillStyle = color;
    c.fill();
  };
  stroke(-6, 4.5, '#291420c0');
  stroke(-6, 3.2, '#ffad54');
  stroke(-7, 1.7, '#fff7ca');
  stroke(kick ? 4 : 7, 1.2, '#fff3be');
  stroke(-13, 0.8, '#ffdf95');
}

export function burst(c, game) {
  const {hit, power, impactDir} = game;
  const t = 1-hit;
  const stamp = game.impactMove === 'stamp';
  c.save();
  c.scale(impactDir,1);
  if (stamp) c.scale(1.4,.52);
  if (t < .3) {
    c.save();
    c.globalAlpha = clamp(1-t*4);
    const r = (.74 + t * 2.5) * power * (game.strikeContact ? 0.65 : 1);
    c.scale(r,r*.94);
    c.rotate(.13);
    polygon(c, 13, 64, 18, '#ed3919',.51);
    polygon(c, 13, 54, 13, stamp?'#fa3930':'#ffbe32',.52);
    polygon(c, 8, 38, 10, '#fff8c7',.53);
    c.restore();
  }
  for (let i = 0; i < 22; i++) {
    if (t === 0) break;
    c.save();
    const angle = i * 2.4;
    const dist = Math.pow(t,.65) * (82+66*Math.sin(83*i)) * power;
    c.translate(Math.cos(angle)*dist,Math.sin(angle)*dist + t*t*83-26*t);
    c.rotate(angle + (i%3 ? 0 : t*7));
    c.scale(hit,hit);
    if (i%3 === 0) {
      polygon(c, 5, 10, 4.6, '#431e13');
      polygon(c, 5, 8, 3.6, '#ffcd36');
    } else {
      ellipse(c,0,0,3+i%7,1.7,i%2 ? '#fff4b1' : '#ff7831');
    }
    c.restore();
  }
  c.restore();
  if (t < .035 || t > .92) return;
  c.translate(impactDir * (69 + t*35), -68 - 68*t);
  c.rotate(-.14 * impactDir);
  c.globalAlpha = clamp((.92-t)*5);
  const pop = Math.min(1, (t-.035)*14) * (1 + .27*Math.sin(t*25)*Math.exp(-t*4));
  c.scale(pop,pop);
  c.font = 'italic 800 43px "Barlow Condensed", sans-serif';
  c.lineJoin = 'round';
  c.textAlign = 'center';
  if (stamp) {
    c.translate(0,-61);
    c.fillStyle = '#e02d18';
    c.fillRect(-80,-40,160,53);
    c.strokeStyle = '#ffedd6';
    c.lineWidth = 2;
    c.strokeRect(-76,-36,152,45);
    c.fillStyle = '#fff3db';
    c.fillText('DENIED!',0,1);
    return;
  }
  const text = power > 1.5 ? 'OVERTIME!' : power > 1 ? 'WHAM!' : 'POW!';
  c.strokeStyle = '#180e15';
  c.lineWidth = 9;
  c.strokeText(text,0,4);
  c.strokeText(text,0,0);
  c.fillStyle = '#e73921';
  c.fillText(text,0,4);
  c.fillStyle = '#ffedaf';
  c.fillText(text,0,0);
}

function page(c, n) {
  c.fillStyle = '#fff2d0';
  c.strokeStyle = '#341f1e';
  c.lineWidth = 1.5;
  c.beginPath();
  c.moveTo(-10,-14); c.quadraticCurveTo(0,-17,10,-12);
  c.lineTo(10,14); c.quadraticCurveTo(0,10,-10,14);
  c.closePath(); c.fill(); c.stroke();
  c.fillStyle = '#bd4934';
  c.fillRect(-7,-10,9,3);
  c.fillStyle = '#756a62';
  for (let j = 0; j < 4; j++) c.fillRect(-7,-4+j*3,(j+n)%3===1?9:14,1);
}

// The office worker charges a blast and sends a stack of unpaid invoices flying.
export function paperwork(c, t, scale) {
  if (t < .5) {
    const energy = clamp((t-.12)*3.4);
    c.scale(scale, scale);
    c.translate(-29,-75);
    c.rotate(-t*9);
    c.globalAlpha = energy;
    for (let i=0;i<10;i++) {
      c.rotate(tau/10);
      ellipse(c,24+12*Math.sin(t*32+i*41),0,8,1.5,'#fff5c1');
    }
    ellipse(c,0,0,35*energy,35*energy,'#ffd88d',2.3);
    return;
  }
  const u = (t-.5)*2;
  c.translate(97 * scale, -91 * scale);
  c.globalAlpha = clamp((1-u)*2.6);
  if (u < .5) {
    c.save();
    c.globalAlpha = 1-u*2;
    const x = 165+u*490;
    c.fillStyle = '#ffc353';
    c.beginPath();
    c.moveTo(0,0); c.lineTo(x,-60); c.lineTo(x*.89,0); c.lineTo(x,53); c.fill();
    ellipse(c,x/2,0,x*.5,16,'#fffbe7');
    ellipse(c,x*.48,0,16+u*35,54+u*82,'#ffeda3',4);
    c.restore();
  }
  for (let i=0;i<23;i++) {
    const a = clamp((u - (i%6)*.027)*1.32);
    if (a === 0) continue;
    c.save();
    const w = 145 + 141*Math.sin(i*33);
    c.translate(w*Math.sqrt(a), a*(195*Math.sin(i*77) - 90) + a*a*162);
    c.rotate(i*3.31+a*(i%2 ? -6 : 5));
    c.scale(.75,.82*Math.cos(i+a*6));
    page(c,i);
    c.restore();
  }
}
