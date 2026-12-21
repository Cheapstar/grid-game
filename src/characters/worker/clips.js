import { techniqueClips } from './techniques.js';

// Facing space in metres, +Z forward, +Y up, +X character left.
// Existing action poses inherit from the open stance. Keep those defaults
// independent of the silhouette chosen for the character's resting artwork.
const openGuard = {
  pelvisPos: [0, 0.8, 0],
  pelvisRot: [4, -30, 0],
  spineRot: [6, -18, 2],
  headRot: [-17, 5, 0],
  leftFootTarget: [0.15, 0.08, 0.35],
  leftFootRot: [0, 9, 0],
  leftKneePole: [0.25, 0.08, 1],
  rightFootTarget: [-0.16, 0.08, -0.335],
  rightFootRot: [0, -40, 0],
  rightKneePole: [-1, 0.06, 0.52],
  leftUpperArmRot: [-51, 18, 41],
  leftElbowBend: 95,
  rightUpperArmRot: [-17, 58, -30],
  rightElbowBend: 137,
  leftHandOpen: true,
  rightHandOpen: false,
  tiePitch: 4,
  tieRoll: 0,
};

// Three-quarter guard from the large figure in CharacterArt.png.
export const guard = {
  ...openGuard,
  pelvisPos: [0, .759, 0],
  pelvisRot: [3, -55, 0],
  spineRot: [11, -12, -10],
  headRot: [-24, 16, 6],
  leftFootTarget: [.083, .08, .39],
  leftFootRot: [0, 3, 0],
  rightFootTarget: [-.069, .08, -.52],
  rightFootRot: [0, -85, 0],
  rightKneePole: [-.92, .15, .16],
  leftUpperArmRot: [-70, -46, 41],
  leftElbowBend: 119,
  leftWristRot: [0, -37, 0],
  rightUpperArmRot: [-44, -5, -45],
  rightElbowBend: 134,
  rightWristRot: [0, -47, 0],
  leftHandOpen: false,
};

export const crouch = {
  pelvisPos: [0, 0.66, 0.02],
  pelvisRot: [10, -22, 0],
  spineRot: [14, -4, 0],
  headRot: [-14, 18, 0],
  leftFootTarget: [0.14, 0.085, 0.25],
  rightFootTarget: [-0.15, 0.085, -0.22],
  leftUpperArmRot: [-46, -14, 16],
  leftElbowBend: 86,
  rightUpperArmRot: [-32, 20, -14],
  rightElbowBend: 102,
  leftHandOpen: true,
  rightHandOpen: false,
  tiePitch: 16,
};

export const leap = {
  pelvisPos: [0, 0.90, 0.02],
  pelvisRot: [6, -12, 0],
  spineRot: [10, 14, 0],
  headRot: [-8, -2, 0],
  leftThighRot: [-82, 8, 6],
  leftKneeBend: 104,
  leftFootRot: [34, 0, 0],
  rightThighRot: [20, -6, -6],
  rightKneeBend: 38,
  rightFootRot: [38, 0, 0],
  leftUpperArmRot: [-48, -12, 16],
  leftElbowBend: 92,
  rightUpperArmRot: [-38, 18, -14],
  rightElbowBend: 98,
  leftHandOpen: false,
  rightHandOpen: false,
  tiePitch: 24,
};

export const tuck = {
  pelvisPos: [0, 0.86, 0],
  pelvisRot: [10, -8, 0],
  spineRot: [12, 10, 0],
  headRot: [-10, -2, 0],
  leftThighRot: [-92, 6, 8],
  leftKneeBend: 112,
  leftFootRot: [40, 0, 0],
  rightThighRot: [-48, -8, -8],
  rightKneeBend: 98,
  rightFootRot: [38, 0, 0],
  leftUpperArmRot: [-54, -14, 14],
  leftElbowBend: 98,
  rightUpperArmRot: [-46, 18, -14],
  rightElbowBend: 104,
  tiePitch: 36,
};

export const falling = {
  pelvisPos: [0, 0.89, 0],
  pelvisRot: [6, -10, 0],
  spineRot: [8, 12, 0],
  headRot: [-4, -2, 0],
  leftThighRot: [-44, 6, 8],
  leftKneeBend: 58,
  leftFootRot: [20, 0, 0],
  rightThighRot: [12, -8, -8],
  rightKneeBend: 38,
  rightFootRot: [26, 0, 0],
  leftUpperArmRot: [-46, -18, 22],
  leftElbowBend: 82,
  rightUpperArmRot: [-36, 22, -22],
  rightElbowBend: 88,
  tiePitch: 48,
};

// punch_sketches.png. Turn the hips before the shoulders, then open the
// right elbow over the last few frames. The lead foot stays planted.
const punchCoil = {
  ...openGuard,
  pelvisPos: [-0.02, 0.715, -0.118],
  pelvisRot: [7, -41, 1],
  spineRot: [7, -21, -1],
  headRot: [-18, 27, 0],
  leftUpperArmRot: [-43, 28, 47],
  leftElbowBend: 110,
  rightUpperArmRot: [56, 12, -66],
  rightElbowBend: 106,
  leftHandOpen: false,
  tiePitch: 23,
  tieRoll: 12,
};

const punchDrive = {
  ...openGuard,
  pelvisPos: [-0.015, 0.614, 0.045],
  pelvisRot: [10, -7, 0],
  spineRot: [10, -22, 0],
  headRot: [-25, 2, 0],
  leftUpperArmRot: [-51, -28, 56],
  leftElbowBend: 135,
  rightUpperArmRot: [13, 9, -20],
  rightElbowBend: 138,
  leftHandOpen: false,
  tiePitch: 16,
  tieRoll: 22,
};

const punchStrike = {
  ...punchDrive,
  pelvisPos: [-0.015, 0.747, 0.21],
  pelvisRot: [10, 14, 0],
  spineRot: [15, 24, 3],
  headRot: [-25, -51, 0],
  rightFootTarget: [-0.211, 0.132, -0.351],
  rightFootRot: [14, -26, 0],
  rightKneePole: [-0.2, 0.06, 1],
  leftUpperArmRot: [36, -39, 30],
  leftElbowBend: 138,
  rightUpperArmRot: [-121, 1, -30],
  rightElbowBend: 6,
  rightWristRot: [0, 82, 0],
  tiePitch: 52,
  tieRoll: -37,
};

const punchFollow = {
  ...punchStrike,
  pelvisPos: [-0.015, 0.726, 0.228],
  pelvisRot: [10, 20, -2],
  spineRot: [19, 26, 0],
  headRot: [-22, -61, 0],
  leftUpperArmRot: [38, -30, 54],
  rightUpperArmRot: [-122, 0, -35],
  rightElbowBend: 10,
  tiePitch: 48,
};

const punchRecoil = {
  ...openGuard,
  pelvisPos: [-0.015, 0.757, 0.127],
  pelvisRot: [6, 1, 0],
  spineRot: [14, 12, -1],
  headRot: [-21, -42, 0],
  rightFootTarget: [-0.19, 0.112, -0.346],
  rightFootRot: [8, -32, 0],
  leftUpperArmRot: [-20, -74, 32],
  leftElbowBend: 117,
  rightUpperArmRot: [-68, 25, -45],
  rightElbowBend: 59,
  rightWristRot: [0, 24, 0],
  tiePitch: 32,
  tieRoll: -31,
};

// Duck under the return, then sweep the left fist across the target with
// the elbow raised. The rear hand returns to guard as the chest turns.
const hookLoad = {
  ...openGuard,
  pelvisPos: [0.04, 0.65, 0.07],
  pelvisRot: [7, 8, -3],
  spineRot: [13, 22, -4],
  headRot: [-19, -45, 0],
  leftUpperArmRot: [-39, 6, 73],
  leftElbowBend: 130,
  rightUpperArmRot: [-67, -32, -34],
  rightElbowBend: 100,
  leftHandOpen: false,
  tiePitch: 17,
  tieRoll: -21,
};

const hookTurn = {
  ...hookLoad,
  pelvisPos: [0.02, 0.699, 0.095],
  pelvisRot: [9, -15, -3],
  spineRot: [10, 21, 0],
  headRot: [-23, -26, 0],
  leftUpperArmRot: [-34, -23, 91],
  leftElbowBend: 95,
  rightUpperArmRot: [-28, 25, -46],
  rightElbowBend: 118,
};

const hookStrike = {
  ...hookTurn,
  pelvisPos: [0.02, 0.779, 0.196],
  pelvisRot: [8, -30, 0],
  spineRot: [11, -32, -6],
  headRot: [-25, 49, 0],
  leftUpperArmRot: [-59, -7, 105],
  leftElbowBend: 78,
  rightUpperArmRot: [-21, 11, -22],
  rightElbowBend: 138,
  tiePitch: 33,
  tieRoll: 28,
};

const hookFollow = {
  ...hookStrike,
  pelvisPos: [-0.022, 0.8, 0.175],
  pelvisRot: [1, -51, 1],
  spineRot: [5, -33, -6],
  headRot: [-19, 58, 0],
  leftUpperArmRot: [-47, 8, 88],
  leftElbowBend: 93,
  rightUpperArmRot: [-35, 57, -24],
  rightElbowBend: 123,
  tiePitch: 39,
  tieRoll: 47,
};

// kick_sketches.png, middle row and lower right. Load the back leg, fold
// heel to thigh, then drive the hip through before the heel catches up.
// Keep the support ankle still as its toes pivot away from the target.
const kickLoad = {
  ...openGuard,
  pelvisPos: [-0.045, 0.73, -0.065],
  pelvisRot: [7, -16, 1],
  spineRot: [9, 14, -4],
  headRot: [-19, -23, 2],
  rightFootTarget: [-0.14, 0.08, -0.145],
  rightFootRot: [0, -36, 0],
  leftFootTarget: [0.14, 0.174, 0.23],
  leftFootRot: [18, 4, 0],
  leftUpperArmRot: [-67, -37, 35],
  leftElbowBend: 86,
  rightUpperArmRot: [21, 19, -1],
  rightElbowBend: 138,
  tiePitch: 14,
};

const kickChamber = {
  ...kickLoad,
  pelvisPos: [-0.07, 0.925, 0.01],
  pelvisRot: [-4, -35, 9],
  spineRot: [3, 8, 1],
  headRot: [-5, 4, -7],
  rightFootRot: [0, -60, 0],
  leftFootTarget: [0.12, 0.84, 0.355],
  leftKneePole: [0.28, 1, 0.74],
  leftFootRot: [56, 9, 0],
  leftUpperArmRot: [-41, 17, 58],
  leftElbowBend: 121,
  rightUpperArmRot: [11, 11, -43],
  rightElbowBend: 121,
  leftHandOpen: false,
  tiePitch: 12,
  tieRoll: 21,
};

const kickPeak = {
  ...kickChamber,
  pelvisPos: [-0.047, 0.934, 0.09],
  pelvisRot: [-9, -58, 22],
  spineRot: [-6, 20, 7],
  headRot: [16, 11, -23],
  rightFootRot: [0, -119, 0],
  rightKneePole: [-1, 0, -0.03],
  leftFootTarget: [0.005, 1.421, 0.91],
  leftKneePole: [0.24, 1, -0.4],
  leftFootRot: [-69, -6, -14],
  leftUpperArmRot: [-32, 30, 41],
  rightUpperArmRot: [97, 42, -17],
  rightElbowBend: 23,
  rightHandOpen: true,
  tiePitch: 6,
  tieRoll: 38,
};

const kickRecoil = {
  ...kickChamber,
  pelvisPos: [-0.065, 0.9, 0.045],
  pelvisRot: [-5, -51, 15],
  spineRot: [-5, 15, 0],
  headRot: [5, 23, -10],
  leftFootTarget: [0.17, 0.86, 0.535],
  leftFootRot: [24, 9, -4],
  rightFootRot: [0, -74, 0],
  rightUpperArmRot: [51, 29, -28],
  rightElbowBend: 75,
  leftHandOpen: true,
  tieRoll: -17,
};

// The follow-up uses the turning silhouette at the top of kick_sketches.png.
// The left shoe pivots in place as the right heel sweeps across the target.
// Unwrapped yaw channels keep the turn moving in the same direction.
const afterTurn = ([pitch, yaw, roll]) => [pitch, yaw - 360, roll];

const turnIn = {
  ...openGuard,
  pelvisPos: [0.065, 0.75, 0.145],
  pelvisRot: [12, -79, -3],
  spineRot: [10, -29, -4],
  headRot: [-16, -47, 2],
  leftFootTarget: [0.095, 0.08, 0.195],
  leftFootRot: [0, -56, 0],
  leftKneePole: [-1, 0, 0.4],
  rightFootTarget: [-0.075, 0.222, -0.28],
  rightFootRot: [31, -90, 0],
  rightKneePole: [-1, 0, -0.3],
  leftUpperArmRot: [-38, 12, 54],
  leftElbowBend: 47,
  rightUpperArmRot: [-20, 22, -26],
  rightElbowBend: 86,
  tiePitch: 27,
  tieRoll: 36,
};
const turnChamber = {
  ...turnIn,
  pelvisPos: [0.085, 0.92, 0.19],
  pelvisRot: [11, -144, -14],
  spineRot: [26, -31, -9],
  headRot: [-23, -54, -3],
  leftFootRot: [0, -123, 0],
  leftKneePole: [-0.7, 0, -0.7],
  rightFootTarget: [0.585, 0.8, 0.14],
  rightFootRot: [56, -165, -18],
  rightKneePole: [0.2, 0.3, -1],
  leftUpperArmRot: [-9, 0, 71],
  leftElbowBend: 19,
  rightUpperArmRot: [12, 0, -56],
  rightElbowBend: 32,
  rightHandOpen: true,
};
const hook = {
  ...turnChamber,
  pelvisPos: [0.085, 0.967, 0.235],
  pelvisRot: [16, -197, -21],
  spineRot: [41, -22, -10],
  headRot: [6, -61, -6],
  leftFootRot: [0, -183, 0],
  leftKneePole: [0, 0, -1],
  rightFootTarget: [0.005, 1.44, 1.005],
  rightFootRot: [43, -182, -21],
  rightKneePole: [0, -0.85, 0.2],
  leftUpperArmRot: [19, 17, 104],
  leftElbowBend: 36,
  rightUpperArmRot: [10, 4, -71],
  rightElbowBend: 44,
  tiePitch: 57,
  tieRoll: 26,
};
const turnOut = {
  ...turnChamber,
  pelvisPos: [0.045, 0.852, 0.173],
  pelvisRot: [5, -286, -8],
  spineRot: [12, -21, 6],
  headRot: [-13, -41, 0],
  leftFootRot: [0, -259, 0],
  leftKneePole: [1, 0, -0.2],
  rightFootTarget: [-0.5, 0.42, 0.05],
  rightFootRot: [52, -298, -5],
  rightKneePole: [-0.32, 0.02, -1],
  leftUpperArmRot: [-32, 7, 49],
  leftElbowBend: 56,
  rightUpperArmRot: [8, -7, -65],
  rightElbowBend: 25,
  tiePitch: 27,
  tieRoll: -48,
};
const turnLand = {
  ...openGuard,
  pelvisPos: [0.045, 0.69, 0.075],
  pelvisRot: [9, -360, 0],
  spineRot: [18, -17, 4],
  headRot: [-21, 2, 0],
  leftFootRot: [0, -339, 0],
  rightFootRot: [0, -378, 0],
  rightUpperArmRot: [14, 2, -27],
  rightElbowBend: 64,
  tiePitch: 14,
  tieRoll: -29,
};

// 3D Twin-Palm Fa Jin Charge & Discharge (Overtime).
const palmCharge = {
  pelvisPos: [0, 0.72, -0.04],
  pelvisRot: [6, -24, 0],
  spineRot: [8, 12, 0],
  headRot: [-10, 12, 0],
  leftFootTarget: [0.16, 0.085, 0.28],
  rightFootTarget: [-0.18, 0.085, -0.26],
  leftUpperArmRot: [12, -24, 18],
  leftElbowBend: 102,
  rightUpperArmRot: [10, 24, -18],
  rightElbowBend: 104,
  leftHandOpen: true,
  rightHandOpen: true,
  tiePitch: 12,
};

const palmBlast = {
  pelvisPos: [0, 0.76, 0.14],
  pelvisRot: [8, -8, 0],
  spineRot: [24, 8, 0],
  headRot: [-24, 0, 0],
  leftFootTarget: [0.14, 0.085, 0.42],
  rightFootTarget: [-0.16, 0.17, -0.34],
  rightFootRot: [26, 0, 0],
  leftUpperArmRot: [-88, -10, 10],
  leftElbowBend: 12,
  rightUpperArmRot: [-88, 10, -10],
  rightElbowBend: 12,
  leftHandOpen: true,
  rightHandOpen: true,
  tiePitch: 74,
};

const palmRecoil = {
  ...openGuard,
  pelvisPos: [0, 0.84, -0.02],
  spineRot: [-10, 16, 0],
  headRot: [-8, 0, 0],
  tiePitch: -26,
};

// 3D Overhead Seal Slam (Reject).
const stampUp = {
  pelvisPos: [0, 0.86, -0.02],
  pelvisRot: [2, -20, 0],
  spineRot: [-8, 14, 0],
  headRot: [-10, 6, 0],
  leftFootTarget: [0.14, 0.085, 0.26],
  rightFootTarget: [-0.16, 0.085, -0.24],
  leftUpperArmRot: [-142, -16, 12],
  leftElbowBend: 38,
  rightUpperArmRot: [-148, 14, -12],
  rightElbowBend: 34,
  sealSize: 1,
  sealAngle: -160,
  tiePitch: 18,
};

const stampImpact = {
  pelvisPos: [0, 0.58, 0.20],
  pelvisRot: [12, 14, 0],
  spineRot: [34, -10, 0],
  headRot: [-28, -4, 0],
  leftFootTarget: [0.14, 0.085, 0.36],
  rightFootTarget: [-0.16, 0.17, -0.34],
  rightFootRot: [26, 0, 0],
  leftUpperArmRot: [-24, 8, 22],
  leftElbowBend: 72,
  rightUpperArmRot: [-72, 12, -10],
  rightElbowBend: 24,
  sealSize: 1,
  sealAngle: -16,
  tiePitch: 24,
};

// Keep both shoes planted. The same low wrist position is the pickup
// contact and the bottom of the overhead smash.
const reachDown = {
  ...guard, pelvisPos: [0, .46, .09], pelvisRot: [15, -14, 0],
  spineRot: [46, 17, -8], headRot: [-27, 0, 5],
  rightPalmTarget: [-.09, .13, .57], rightPalmPlant: 1, rightHandOpen: true,
  rightElbowPole: [-.8, .5, -.15], leftUpperArmRot: [35, 0, 48], leftElbowBend: 20,
  tiePitch: 57, tieRoll: 21,
};
const windup = {
  ...guard, pelvisPos: [-.03, .71, -.09], pelvisRot: [-6, -52, 0],
  spineRot: [-7, -21, -8], headRot: [8, 56, 4],
  rightPalmPlant: 1, rightPalmTarget: [-.22, 1.5, -.48], rightElbowPole: [-1, 1.2, -.35],
  leftPalmPlant: 1, leftPalmTarget: [.21, 1.29, .68], leftHandOpen: true,
  tiePitch: 18, tieRoll: -25,
};
const overhead = {
  ...windup, pelvisPos: [0, .82, -.05], pelvisRot: [-5, -16, 0],
  spineRot: [-12, 6, 4], headRot: [18, 8, 0],
  rightPalmTarget: [-.08, 1.83, -.16], leftPalmTarget: [.08, 1.83, -.16],
  leftElbowPole: [.8, 1.35, 0], tiePitch: 6,
};
const slam = {
  ...reachDown, leftPalmTarget: [.1, .14, .58], leftPalmPlant: 1,
  leftElbowPole: [.85, .5, -.16], rightHandOpen: false, tiePitch: 84,
};
export const workerClips = {
  grab: [[0, guard], [.46, reachDown], [.55, { ...reachDown, rightHandOpen: false }],
    [.82, { ...guard, rightPalmPlant: 1, rightPalmTarget: [-.22, 1.14, .33] }], [1, guard]],
  toss: [[0, guard], [.29, windup], [.37, { ...windup, pelvisRot: [2, -8, 2],
    rightPalmTarget: [-.3, 1.62, -.15] }],
    [.48, { ...punchStrike, rightHandOpen: true, rightPalmPlant: 1, rightPalmTarget: [-.08, 1.42, .95] }],
    [.62, { ...punchFollow, spineRot: [39, 42, -15], rightHandOpen: true,
      rightPalmTarget: [.23, .68, .69], rightPalmPlant: 1, tiePitch: 58 }],
    [.8, punchRecoil], [1, guard]],
  smash: [[0, guard], [.26, overhead], [.37, { ...overhead, spineRot: [-18, 0, 4] }],
    [.53, slam], [.61, slam], [.77, { ...slam, pelvisPos: [0, .58, .08], spineRot: [27, 10, -3],
      rightPalmTarget: [-.25, .59, .49], leftPalmTarget: [.23, .56, .52], tiePitch: 26 }], [1, guard]],
  ...techniqueClips({ guard, punchDrive, punchStrike, punchRecoil, kickLoad, kickChamber, kickRecoil, turnIn, turnChamber, hook }),
  guard,
  crouch,
  leap,
  tuck,
  falling,
  punch: [
    [0, guard],
    [0.15, punchCoil],
    [0.23, punchDrive],
    [0.34, punchStrike],
    [0.405, punchFollow],
    // The missed punch carries him down over the leading knee. The
    // free arm swings back and the tie catches up on the rebound.
    [0.55, { ...punchFollow, pelvisPos: [-.015, .58, .22], spineRot: [38, 32, -11],
      rightUpperArmRot: [-76, 8, -32], rightElbowBend: 19, leftElbowBend: 54,
      headRot: [-33, -62, 0], tiePitch: 74, tieRoll: -9 }],
    [0.68, punchRecoil],
    [0.8, { ...guard, pelvisPos: [0, 0.769, 0.031], tiePitch: 15, tieRoll: 9 }],
    [1, guard],
  ],
  hookPunch: [
    [0, guard],
    [0.16, hookLoad],
    [0.26, hookTurn],
    [0.38, hookStrike],
    [0.52, hookFollow],
    [0.75, { ...guard, pelvisPos: [0, 0.74, 0.05], tiePitch: 13, tieRoll: -16 }],
    [1, guard],
  ],
  kick: [
    [0, guard],
    [0.105, kickLoad],
    [0.23, kickChamber],
    [0.29, { ...kickChamber, pelvisRot: [-6, -46, 17], leftFootTarget: [0.13, 1.02, 0.59],
      leftFootRot: [13, 0, -10], leftKneePole: [0.4, 1, -0.2],
      rightUpperArmRot: [46, 28, -29], rightElbowBend: 79 }],
    [0.36, kickPeak],
    [0.48, { ...kickPeak, pelvisRot: [-12, -60, 25], leftFootTarget: [0.02, 1.65, 0.652],
      leftFootRot: [-79, -8, -15], tiePitch: 54, tieRoll: 12 }],
    [0.625, { ...kickRecoil, spineRot: [-16, 19, -4], leftUpperArmRot: [-73, 12, 73],
      leftElbowBend: 22, rightUpperArmRot: [45, 24, -84], rightElbowBend: 15,
      rightHandOpen: true, tiePitch: 42 }],
    [0.745, { ...kickLoad, leftFootTarget: [0.15, 0.23, 0.385], leftFootRot: [12, 5, 0],
      leftUpperArmRot: [-5, 20, 42], leftElbowBend: 46, tiePitch: 26 }],
    [0.83, { ...guard, pelvisPos: [0, 0.695, 0.065], spineRot: [17, -6, 2], tiePitch: 23 }],
    [1, guard],
  ],
  hookKick: [
    [0, guard],
    [0.135, turnIn],
    [0.25, turnChamber],
    [0.35, { ...hook, pelvisRot: [15, -174, -18], rightFootTarget: [0.57, 1.29, 0.82],
      rightKneePole: [0.5, -0.6, -1] }],
    [0.42, hook],
    [0.52, { ...hook, pelvisRot: [14, -225, -18], rightFootTarget: [-0.412, 1.523, 0.678],
      rightKneePole: [-0.12, 0.47, -0.95], rightFootRot: [46, -224, -16], leftFootRot: [0, -216, 0] }],
    [0.67, turnOut],
    [0.83, turnLand],
    [1, { ...guard, pelvisRot: afterTurn(guard.pelvisRot),
      leftFootRot: afterTurn(guard.leftFootRot), rightFootRot: afterTurn(guard.rightFootRot) }],
  ],
  special: [
    [0, guard],
    [0.16, palmCharge],
    [0.38, { ...palmCharge, pelvisPos: [0, 0.67, -0.06], spineRot: [10, 14, 0] }],
    [0.48, palmBlast],
    [0.67, { ...palmBlast, pelvisPos: [0, 0.75, 0.16], tiePitch: 80 }],
    [0.78, palmRecoil],
    [0.90, crouch],
    [1, guard],
  ],
  stamp: [
    [0, { ...guard, sealSize: 0 }],
    [0.12, { ...crouch, sealSize: 0.35, sealAngle: -45 }],
    [0.25, stampUp],
    [0.40, { ...stampUp, spineRot: [-12, 16, 0], sealSize: 1.05, sealAngle: -180 }],
    [0.51, stampImpact],
    [0.64, stampImpact],
    [0.78, { ...crouch, sealSize: 0.55, sealAngle: -20 }],
    [1, { ...guard, sealSize: 0 }],
  ],
};
