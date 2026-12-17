import { createRigProfile } from '../../character/rig.js';

export const workerMoves = {
  jump:    { key: 'Space', label: 'Jump', duration: 0.85 },
  vault:   { key: 'KeyE', label: 'Parkour up', duration: 0.84 },
  drop:    { key: 'KeyQ', label: 'Drop down', duration: 0.62 },
  slide:   { key: 'KeyC', label: 'Slide', duration: 0.64 },
  punch:   { key: 'KeyJ', label: 'Punch', duration: 0.50, contact: 0.34, power: 1 },
  kick:    { key: 'KeyK', label: 'Kick', duration: 0.64, contact: 0.36, power: 1.25 },
  special: { key: 'KeyL', label: 'Overtime', duration: 1.48, contact: 0.50, power: 1.75, ultimate: true },
  stamp:   { key: 'KeyU', label: 'Reject', duration: 1.44, contact: 0.51, power: 1.6, ultimate: true },
};

export const workerProfile = createRigProfile({
  id: 'worker',
  name: 'Office Worker',
  moves: workerMoves,
  palette: {
    skin: '#f0b88a',
    skinShadow: '#c77f5b',
    skinDeep: '#8e4c38',
    shirt: '#f4ebd7',
    shirtShadow: '#cfc2ad',
    shirtDeep: '#918475',
    pants: '#42454e',
    pantsShadow: '#2a2d35',
    pantsDeep: '#191b21',
    tie: '#b02b3a',
    tieShadow: '#731723',
    hair: '#26212a',
    hairShadow: '#17131a',
    shoe: '#262024',
    shoeShadow: '#141013',
    belt: '#241b1c',
    gold: '#ebca7d',
    ink: '#130b0f',
  },
});
