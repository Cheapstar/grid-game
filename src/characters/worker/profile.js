import { createRigProfile } from '../../character/rig.js';

// Times for planting, contact and flight are fractions of the authored clip.
function technique(group, key, label, duration, contact, limb, options = {}) {
  const hand = limb.endsWith('Hand');
  return {
    group, key, label, duration, contact,
    ...(hand ? { strikeHand: limb.slice(0, -4) } : { strikeFoot: limb.slice(0, -4) }),
    power: hand ? 1 : 1.18, plant: .18, stop: .055, ...options,
  };
}

const punches = 'Punches', kicks = 'Ground kicks', turns = 'Rotating kicks', aerial = 'Aerial kicks';

export const workerMoves = {
  jump:    { key: 'Space', label: 'Jump', duration: 0.85 },
  vault:   { key: 'KeyE', label: 'Parkour up', duration: 0.84 },
  drop:    { key: 'KeyQ', label: 'Drop down', duration: 0.62 },
  slide:   { key: 'KeyC', label: 'Slide', duration: 0.64, low: true },
  punch: {
    key: 'KeyJ', label: 'Punch', duration: 0.50, contact: 0.34, power: 1,
    plant: 0.23, strikeHand: 'right', stop: 0.05,
    followUp: { clip: 'hookPunch', duration: 0.54, contact: 0.38, strikeHand: 'left', stop: 0.075 },
  },
  kick: {
    key: 'KeyK', label: 'Kick', duration: 0.76, contact: 0.36, power: 1.25,
    plant: 0.16, strikeFoot: 'left',
    followUp: { clip: 'hookKick', duration: 0.92, contact: 0.42, strikeFoot: 'right', heelFirst: true },
  },
  special: { key: 'KeyL', label: 'Overtime', duration: 1.48, contact: 0.50, power: 1.75, ultimate: true },
  stamp:   { key: 'KeyU', label: 'Reject', duration: 1.44, contact: 0.51, power: 1.6, ultimate: true },
  jab: technique(punches, 'Digit1', 'Jab', .36, .32, 'leftHand', { stop: .033 }),
  bodyCross: technique(punches, 'Digit2', 'Body cross', .58, .39, 'rightHand'),
  uppercut: technique(punches, 'Digit3', 'Uppercut', .7, .46, 'rightHand', { power: 1.3, stop: .075 }),
  frontPush: technique(kicks, 'Digit4', 'Front push', .66, .40, 'leftFoot', { heelFirst: true }),
  sideKick: technique(kicks, 'Digit5', 'Side kick', .73, .41, 'leftFoot', { heelFirst: true }),
  backKick: technique(kicks, 'Digit6', 'Back kick', .81, .46, 'rightFoot', { heelFirst: true }),
  lowSweep: technique(kicks, 'Digit7', 'Low sweep', .89, .50, 'leftFoot', { low: true }),
  lowKick: technique(turns, 'Digit8', 'Low kick', .54, .38, 'leftFoot'),
  crescent: technique(turns, 'Digit9', 'Crescent', .84, .42, 'leftFoot'),
  roundhouse: technique(turns, 'Digit0', 'Roundhouse', .83, .44, 'leftFoot', { power: 1.32 }),
  wheelKick: technique(turns, 'KeyY', 'Wheel kick', 1.08, .52, 'rightFoot', { heelFirst: true, stop: .083 }),
  flyingKick: technique(aerial, 'KeyI', 'Flying side kick', 1, .46, 'leftFoot', { flight: [.21, .67], heelFirst: true }),
  dropKick: technique(aerial, 'KeyO', 'Drop kick', 1.12, .41, 'leftFoot', { flight: [.18, .60], heelFirst: true, power: 1.4 }),
  axeKick: technique(aerial, 'KeyP', 'Axe kick', .96, .51, 'leftFoot', { flight: [.20, .63], heelFirst: true }),
  butterfly: technique(aerial, 'KeyH', 'Butterfly kick', 1.05, .45, 'rightFoot', { flight: [.23, .67] }),
  splitKick: technique(aerial, 'KeyN', 'Split kick', .95, .43, 'leftFoot', { flight: [.19, .66], heelFirst: true }),
  slip: { group: 'Mishaps', key: 'KeyG', label: 'Trip & slip', duration: 1.66, flight: [.25, .50], low: true },
};

export const workerProfile = createRigProfile({
  id: 'worker',
  name: 'Office Worker',
  moves: workerMoves,
  dimensions: { neckLength: 0.082, hipOffsetX: 0.092, shoulderHalfSpan: 0.182 },
  palette: {
    skin: '#ed985f',
    skinShadow: '#bc643e',
    skinDeep: '#743926',
    shirt: '#e3b182',
    shirtShadow: '#ac795b',
    shirtDeep: '#664943',
    pants: '#4d4040',
    pantsShadow: '#30282b',
    pantsDeep: '#1b191d',
    tie: '#792e32',
    tieShadow: '#451b24',
    hair: '#302629',
    hairShadow: '#1c181c',
    shoe: '#382b27',
    shoeShadow: '#1e1a1a',
    belt: '#2c211c',
    gold: '#d6ad85',
    ink: '#130e12',
  },
});
