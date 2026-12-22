import { paperRush } from './impact.js';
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
  if (game.landing > 0) {
    const motion = game.landing;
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
    paperRush(c,x);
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
