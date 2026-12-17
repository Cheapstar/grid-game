import { createRigProfile } from '../../character/rig.js';

export const workerMoves = {
  jump:    { key: 'Space', label: 'Jump', duration: 0.85 },
  vault:   { key: 'KeyE', label: 'Parkour up', duration: 0.84 },
  drop:    { key: 'KeyQ', label: 'Drop down', duration: 0.62 },
  slide:   { key: 'KeyC', label: 'Slide', duration: 0.64 },
  punch:   { key: 'KeyJ', label: 'Punch', duration: 0.50, contact: 0.34, power: 1 },
  kick: {
    key: 'KeyK', label: 'Kick', duration: 0.76, contact: 0.36, power: 1.25,
    plant: 0.16, strikeFoot: 'left',
    followUp: { clip: 'hookKick', duration: 0.92, contact: 0.42, strikeFoot: 'right', heelFirst: true },
  },
  special: { key: 'KeyL', label: 'Overtime', duration: 1.48, contact: 0.50, power: 1.75, ultimate: true },
  stamp:   { key: 'KeyU', label: 'Reject', duration: 1.44, contact: 0.51, power: 1.6, ultimate: true },
};

export const workerProfile = createRigProfile({
  id: 'worker',
  name: 'Office Worker',
  moves: workerMoves,
  dimensions: { neckLength: 0.082, hipOffsetX: 0.092, shoulderHalfSpan: 0.182 },
  palette: {
    skin: '#f0b88a',
    skinShadow: '#c77f5b',
    skinDeep: '#8e4c38',
    shirt: '#f1dfc5',
    shirtShadow: '#c5ab91',
    shirtDeep: '#87705e',
    pants: '#383c48',
    pantsShadow: '#2a2d35',
    pantsDeep: '#191b21',
    tie: '#982332',
    tieShadow: '#731723',
    hair: '#24232b',
    hairShadow: '#17131a',
    shoe: '#25242a',
    shoeShadow: '#141013',
    belt: '#241b1c',
    gold: '#ebca7d',
    ink: '#100e14',
  },
});
