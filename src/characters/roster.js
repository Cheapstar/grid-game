import { workerCharacter } from './worker/index.js';
import { createRigProfile } from '../character/rig.js';

// The portrait crops are square regions in the original 1536 x 1024 sheets.
// The two management filenames are numbered in reverse on the artwork.
const e1 = new URL('../../concept/Employees01.png', import.meta.url).href;
const e2 = new URL('../../concept/Employees02.png', import.meta.url).href;
const m3 = new URL('../../concept/Management02.png', import.meta.url).href;
const m4 = new URL('../../concept/Management01.png', import.meta.url).href;
const employees = 'Employees', management = 'Management';
const portrait = (sheet, x, y, size) => ({ sheet, x, y, size });

export const developer = { ...workerCharacter, team: employees, portrait: portrait(e1, 274, 167, 212) };

// Wrist targets are relative to the facing direction. The same two-bone
// solver that supports the palm on the floor positions the idle hands.
function stance(height, spread, yaw, lean, left, right, open = '') {
  return {
    ...workerCharacter.clips.guard,
    pelvisPos: [0, height, 0], pelvisRot: [3, yaw, 0], spineRot: [lean, -7, -3],
    headRot: [-lean - 6, -yaw - 22, 2],
    leftFootTarget: [.115, .08, spread], rightFootTarget: [-.125, .08, -spread],
    leftFootRot: [0, 4, 0], rightFootRot: [0, -66, 0],
    leftKneePole: [.38, .05, 1], rightKneePole: [-1, .05, .24],
    leftElbowPole: [.52, -1, -.36], rightElbowPole: [-.64, -1, -.43],
    leftPalmTarget: left, leftPalmPlant: 1, rightPalmTarget: right, rightPalmPlant: 1,
    leftHandOpen: open.includes('L'), rightHandOpen: open.includes('R'),
  };
}

function movesFrom(guard) {
  const clips = { ...workerCharacter.clips, guard };
  for (const [name, keys] of Object.entries(clips)) {
    if (!Array.isArray(keys)) continue;
    clips[name] = keys.map(([t, pose]) => {
      if (t !== 0 && t !== 1) return [t, pose];
      // Keep the final revolution of a spin when substituting the guard.
      const end = { ...guard };
      for (const key of ['pelvisRot', 'leftFootRot', 'rightFootRot']) {
        end[key] = guard[key].map((v, i) => v + 360 * Math.round((pose[key][i] - v) / 360));
      }
      return [t, end];
    });
  }
  return clips;
}

function shades(base, dark = .68) {
  const rgb = base.match(/[a-f\d]{2}/gi).map(v => parseInt(v, 16));
  return '#' + rgb.map(c => Math.round(c * dark).toString(16).padStart(2, '0')).join('');
}

function fighter(id, name, photo, guard, { walk, ...look }) {
  const { skin, shirt, pants, hair, shoe, tie = '#7d2931', width, hips } = look;
  const profile = createRigProfile({
    id, name, moves: workerCharacter.moves, movement: walk,
    dimensions: { ...workerCharacter.profile.dimensions, shoulderHalfSpan: .182 * width, hipOffsetX: hips },
    palette: {
      skin, skinShadow: shades(skin, .73), skinDeep: shades(skin, .48),
      shirt, shirtShadow: shades(shirt), shirtDeep: shades(shirt, .44),
      pants, pantsShadow: shades(pants), pantsDeep: shades(pants, .42),
      hair, hairShadow: shades(hair, .53), shoe, shoeShadow: shades(shoe, .55),
      tie, tieShadow: shades(tie, .54), ink: '#140d13', gold: '#e6ac54', belt: '#2c2020',
    },
  });
  profile.look = look;
  return { id, name, team: [e1, e2].includes(photo.sheet) ? employees : management,
    portrait: photo, profile, clips: movesFrom(guard), moves: profile.moves };
}

export const staff = [
  fighter('intern', 'Unpaid Intern', portrait(e1, 665, 59, 210),
    stance(.87, .19, -32, 14, [.01, 1.38, .37], [-.25, 1.35, .235]), {
      walk: { walkLean: 13, walkSwing: 16, walkElbow: 36, walkChin: 5 },
      skin: '#ef995f', hair: '#382823', shirt: '#9995ab', pants: '#ba8b5e', shoe: '#b89372',
      width: .84, hips: .078, waist: .82, legs: .82, arms: .73, hairdo: 'part', face: 'nervous',
      badge: '#13666b', sneakers: true, pocket: true, stubble: true,
    }),
  fighter('designer', 'Graphic Designer', portrait(e1, 1065, 174, 237),
    stance(.694, .49, -60, -7, [.025, 1.135, .656], [-.285, 1.086, .066], 'LR'), {
      walk: { walkLean: 6, walkSwing: 25, walkElbow: 19, walkChin: -4 },
      skin: '#eb965e', hair: '#241d21', shirt: '#ffe3bf', pants: '#443a39', shoe: '#72615a',
      width: .94, hips: .105, waist: .85, legs: 1.24, arms: .81, hairdo: 'fringe', face: 'smile',
      jacket: '#27605b', hem: .004, cropped: true, cargo: true, headphones: true, hoops: true, sneakers: true,
    }),
  fighter('accountant', 'Accountant', portrait(e2, 137, 63, 218),
    stance(.888, .255, -47, 2, [.135, .82, .324], [.006, 1.20, .263]), {
      walk: { walkLean: 4, walkSwing: 15, walkElbow: 24, walkChin: 0 },
      skin: '#dd9259', hair: '#362725', shirt: '#f2d2a5', pants: '#804831', shoe: '#4b291c',
      width: .88, hips: .105, waist: .84, legs: .97, arms: .8, hairdo: 'bun', face: 'stern',
      jacket: '#626935', hem: -.16, cardigan: true, watches: true, glasses: true, wideHem: true,
    }),
  fighter('sales', 'Sales Executive', portrait(e2, 677, 65, 233),
    stance(.776, .431, -41, 12, [.14, 1.28, .417], [-.335, 1.16, .237]), {
      walk: { walkLean: 8, walkSwing: 28, walkElbow: 25, walkChin: -4 },
      skin: '#d88a4a', hair: '#452921', shirt: '#e68b6a', pants: '#393844', shoe: '#75432b',
      width: 1.19, hips: .109, waist: 1.16, legs: 1.1, arms: 1.23, hairdo: 'quiff', face: 'grin',
      moustache: true, tie: '#8c2d23', stripedTie: true, watches: true, pocket: true,
    }),
  fighter('support', 'Customer Support', portrait(e2, 1137, 42, 247),
    stance(.798, .391, -49, 3, [.06, 1.356, .384], [-.313, 1.163, .18]), {
      walk: { walkLean: 6, walkSwing: 19, walkElbow: 18, walkChin: -3 },
      skin: '#b36539', hair: '#291d20', shirt: '#24615b', pants: '#4b3e36', shoe: '#e4c6a1',
      width: .9, hips: .102, waist: .85, legs: .95, arms: .81, hairdo: 'ponytail', face: 'cool',
      polo: true, headset: true, hoops: true, longSleeve: '#31292c', sneakers: true,
    }),
  fighter('engineering', 'Engineering Manager', portrait(m3, 190, 58, 262),
    stance(.677, .47, -43, 14, [.17, .962, .479], [-.391, 1.177, .23], 'LR'), {
      walk: { walkLean: 11, walkSwing: 19, walkElbow: 29, walkChin: 1 },
      skin: '#cc7841', hair: '#3c302d', shirt: '#9496b4', pants: '#403948', shoe: '#68503f',
      width: 1.36, hips: .135, waist: 1.4, legs: 1.29, arms: 1.42, hairdo: 'wave', face: 'grit',
      beard: true, glasses: true, jacket: '#302e44', hem: -.024, vest: true, quilt: true,
      boots: true, badge: '#242332', watches: true,
    }),
  fighter('hr', 'HR Manager', portrait(m3, 667, 62, 241),
    stance(.889, .226, -54, -5, [.208, .985, .154], [-.382, 1.296, .315], 'R'), {
      walk: { walkLean: 3, walkSwing: 17, walkElbow: 20, walkChin: -4 },
      skin: '#f2a46f', hair: '#2d2021', shirt: '#802e31', pants: '#e9bd8b', shoe: '#772f25',
      width: .92, hips: .108, waist: .83, legs: .94, arms: .82, hairdo: 'bob', face: 'smile',
      jacket: '#f4cb99', hem: -.139, lapels: true, pearl: true, badge: '#be7830', watches: true, wideHem: true,
    }),
  fighter('ceo', 'CEO', portrait(m3, 1146, 9, 210),
    stance(.906, .181, -53, -6, [.12, .906, .146], [-.355, 1.264, .302], 'R'), {
      walk: { walkLean: 2, walkSwing: 15, walkElbow: 16, walkChin: -8 },
      skin: '#cf7b43', hair: '#d1bdab', shirt: '#fff0d5', pants: '#3d3331', shoe: '#241c1e',
      width: 1.16, hips: .097, waist: 1, legs: .95, arms: .97, hairdo: 'swept', face: 'smirk',
      jacket: '#393039', hem: -.144, longSleeve: '#393039', lapels: true, doubleBreasted: true, tie: '#d9871b',
    }),
  fighter('operations', 'Operations Manager', portrait(m4, 174, 38, 218),
    stance(.851, .322, -51, 1, [-.073, 1.177, .279], [-.178, 1.168, .159]), {
      walk: { walkLean: 8, walkSwing: 24, walkElbow: 28, walkChin: 0 },
      skin: '#e59256', hair: '#302124', shirt: '#dccdb8', pants: '#413849', shoe: '#47342b',
      width: 1.11, hips: .117, waist: .99, legs: 1.19, arms: 1.13, hairdo: 'braid', face: 'stern',
      jacket: '#393147', hem: -.044, cargo: true, boots: true, radio: true, badge: '#282332', hoops: true, watches: true,
    }),
  fighter('finance', 'Finance Director', portrait(m4, 648, 108, 212),
    stance(.798, .415, -50, 13, [.154, 1.251, .626], [-.277, .965, .127], 'LR'), {
      walk: { walkLean: 12, walkSwing: 14, walkElbow: 33, walkChin: 3 },
      skin: '#e1a062', hair: '#857064', shirt: '#f6d5b5', pants: '#453537', shoe: '#483028',
      width: .84, hips: .079, waist: .8, legs: .73, arms: .76, hairdo: 'receding', face: 'stern',
      jacket: '#3e3334', hem: -.062, vest: true, pinstripe: true, glasses: true, tie: '#44612d',
    }),
  fighter('project', 'Project Manager', portrait(m4, 1126, 21, 248),
    stance(.892, .248, -47, -4, [-.024, 1.135, .335], [-.167, 1.195, .267], 'R'), {
      walk: { walkLean: 4, walkSwing: 21, walkElbow: 21, walkChin: -5 },
      skin: '#ac5a30', hair: '#312024', shirt: '#30272a', pants: '#493834', shoe: '#362221',
      width: 1.02, hips: .115, waist: .85, legs: 1.03, arms: .84, hairdo: 'curls', face: 'cool',
      jacket: '#e89420', hem: -.405, lapels: true, turtleneck: true, badge: '#533529', hoops: true, watches: true, wideHem: true,
    }),
];
