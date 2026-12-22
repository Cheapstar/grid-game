// The sheet poses are in the same facing space as the guard. The controller
// supplies translation and gravity, so airborne targets are relative to the
// moving root. Keep the stationary pivot through the extension and recoil.
export function techniqueClips({ guard, punchDrive, punchStrike, punchRecoil,
  kickLoad, kickChamber, kickRecoil, turnIn, turnChamber, hook }) {
  const clip = (...keys) => [[0, guard], ...keys, [1, guard]];
  const catchWeight = {
    ...guard, pelvisPos: [0, .65, .046], spineRot: [22, -8, -7],
    headRot: [-25, 17, 4], tiePitch: 34, tieRoll: -19,
  };

  // Punch sheet: keep the rear fist at the cheek on a jab. A body cross
  // drops below that line, while the uppercut travels up from the ribs.
  const jab = {
    ...guard, pelvisPos: [0, .775, .115], pelvisRot: [2, -52, 0],
    spineRot: [5, -15, 3], headRot: [-9, 52, 0],
    rightFootTarget: [-.11, .129, -.374], rightFootRot: [13, -54, 0],
    leftUpperArmRot: [-99, 68, 1], leftElbowBend: 5, leftWristRot: [0, -83, 0],
    rightUpperArmRot: [-55, 25, -41], rightElbowBend: 114, tieRoll: 17,
  };
  const duck = {
    ...punchDrive, pelvisPos: [-.04, .535, -.075], spineRot: [29, -30, -8],
    headRot: [-34, 32, 7], rightUpperArmRot: [30, 7, -27], rightElbowBend: 114,
    leftFootTarget: [.13, .08, .50], leftHandOpen: false, tiePitch: 22,
  };
  const cross = {
    ...punchStrike, pelvisPos: [-.025, .545, .226], pelvisRot: [17, 28, 0],
    spineRot: [22, 34, -7], headRot: [-31, -58, 4],
    rightUpperArmRot: [-120, -10, -50], rightElbowBend: 12,
    leftFootTarget: duck.leftFootTarget, leftUpperArmRot: [45, -21, 26],
    rightFootTarget: [-.16, .147, -.385], rightFootRot: [18, -10, 0], tieRoll: -55,
  };
  const lift = {
    ...punchDrive, pelvisPos: [-.035, .845, .148], pelvisRot: [0, 23, 0],
    spineRot: [-8, 9, -9], headRot: [-17, -32, 2],
    rightFootTarget: [-.157, .181, -.18], rightFootRot: [31, -14, 0],
    rightUpperArmRot: [-77, -31, -8], rightElbowBend: 75, rightWristRot: [0, -15, 0],
    leftUpperArmRot: [38, 10, 32], leftElbowBend: 123, tieRoll: -31,
  };

  // The heel leads a push, the outside edge leads a side kick. Turn the
  // standing shoe outward to allow the hips to open without sliding it.
  const push = {
    ...kickChamber, pelvisPos: [-.052, .897, .052], pelvisRot: [-7, -27, 7],
    spineRot: [-15, 9, 6], headRot: [19, 8, -9],
    leftFootTarget: [.06, 1.11, .923], leftFootRot: [-77, 4, 6],
    leftKneePole: [.15, 1, -.26], leftUpperArmRot: [-113, 20, 9],
    leftElbowBend: 14, leftHandOpen: true, rightUpperArmRot: [14, -11, -31],
    rightElbowBend: 96, tiePitch: 39, tieRoll: 37,
  };
  const side = {
    ...push, pelvisRot: [-7, -80, 15], spineRot: [-9, 23, 8], headRot: [2, 49, -25],
    leftFootTarget: [.005, 1.02, .984], leftFootRot: [-28, 38, -73],
    rightFootRot: [0, -132, 0], rightKneePole: [-1, 0, -.3],
    leftUpperArmRot: [-72, 46, 25], leftHandOpen: false,
    rightUpperArmRot: [-38, 40, -29], rightElbowBend: 130, tieRoll: 48,
  };
  const back = {
    ...hook, pelvisPos: [.075, .925, .146], pelvisRot: [8, -174, -8],
    spineRot: [32, -17, -4], headRot: [-17, -67, 0],
    rightFootTarget: [0, 1.11, 1.01], rightFootRot: [22, -174, -20],
    rightKneePole: [.44, -.8, -.2], leftUpperArmRot: [9, 30, 83],
    rightUpperArmRot: [-23, 0, -53], leftHandOpen: true, tiePitch: 53,
  };
  const low = {
    ...kickLoad, pelvisPos: [-.08, .742, .055], pelvisRot: [5, -48, 7],
    spineRot: [-5, 12, 5], leftFootTarget: [.017, .17, .762],
    leftKneePole: [.15, .85, 1], leftFootRot: [13, 12, -7],
    rightFootRot: [0, -65, 0], rightUpperArmRot: [-57, 36, -41],
    rightElbowBend: 113, leftUpperArmRot: [-46, 14, 36], leftElbowBend: 38, leftHandOpen: false,
  };
  const sweep = {
    ...low, pelvisPos: [-.07, .323, .044], pelvisRot: [13, -47, 0],
    spineRot: [43, 28, -23], headRot: [-39, 13, 14],
    leftFootTarget: [.02, .095, .96], leftFootRot: [0, -6, -12],
    rightFootTarget: [-.115, .08, -.287], rightKneePole: [-1, .38, .48],
    rightPalmPlant: 1, rightPalmTarget: [-.38, .13, .31], rightHandOpen: true,
    leftUpperArmRot: [58, -21, 71], leftElbowBend: 22, tieRoll: -45,
  };
  const round = {
    ...side, pelvisPos: [-.06, .917, .072], pelvisRot: [-6, -93, 18],
    spineRot: [-12, 20, 9], headRot: [12, 52, -32],
    leftFootTarget: [0, 1.31, .951], leftFootRot: [-18, 20, -69],
    leftKneePole: [.35, 1, -.25], rightUpperArmRot: [72, 15, -43],
    rightElbowBend: 17, leftUpperArmRot: [-70, 17, 46], leftElbowBend: 65,
    leftHandOpen: true, rightHandOpen: true, tiePitch: 65, tieRoll: 54,
  };
  const crescent = {
    ...push, pelvisRot: [-12, -44, 17], spineRot: [-8, 17, 5], headRot: [9, 20, -17],
    leftFootTarget: [.02, 1.586, .667], leftKneePole: [1, .17, -.3],
    leftFootRot: [-86, 0, -25], leftUpperArmRot: [-54, 17, 53],
    leftElbowBend: 110, leftHandOpen: false, rightUpperArmRot: [67, 38, -32],
    rightHandOpen: true, rightElbowBend: 22, tieRoll: 52,
  };
  // Inverted cartwheel. Support moves from the lead shoe to the left
  // palm, then back to the rear shoe as the two legs scissor overhead.
  const wheel = {
    ...guard, pelvisPos: [0, 1.01, .035], pelvisRot: [156, -42, 0],
    spineRot: [22, 12, 0], headRot: [-30, 15, 8],
    leftPalmPlant: 1, leftPalmTarget: [.15, .141, .13], leftHandOpen: true,
    rightUpperArmRot: [18, -30, -85], rightElbowBend: 12, rightHandOpen: true,
    rightFootTarget: [-.05, 1.29, .89], rightFootRot: [-21, 9, -35],
    leftFootTarget: [.105, 1.62, -.61], leftFootRot: [12, -149, 0],
    rightKneePole: [-1, .55, 0], leftKneePole: [1, .41, .14], tiePitch: 117,
  };
  const wheelEntry = {
    ...wheel, pelvisPos: [0, .81, .01], pelvisRot: [95, -27, 0], spineRot: [37, 10, 0],
    leftFootTarget: [.115, .08, .33], rightFootTarget: [-.18, 1.09, -.71],
    leftFootRot: [0, 12, 0], rightFootRot: [58, -12, 0], tiePitch: 54,
  };

  // Air sheet. All five moves share the ankle push-off and a low catch.
  const coil = {
    ...catchWeight, pelvisPos: [0, .424, -.07], pelvisRot: [12, -27, 0],
    leftFootTarget: [.16, .08, .236], rightFootTarget: [-.17, .08, -.25],
    spineRot: [26, 19, -6], headRot: [-32, -6, 0],
    leftUpperArmRot: [37, 15, 32], rightUpperArmRot: [49, -24, -37],
    leftElbowBend: 45, rightElbowBend: 38, tiePitch: 11,
  };
  const launch = {
    ...kickChamber, pelvisPos: [0, .947, .04], pelvisRot: [9, -29, 5],
    spineRot: [11, 8, 2], headRot: [-23, 12, -8],
    rightFootTarget: [-.11, .211, -.263], rightFootRot: [31, -21, 0],
    rightUpperArmRot: [50, -9, -39], rightElbowBend: 51, tiePitch: 51,
  };
  const flying = {
    ...side, pelvisPos: [0, .837, .11], pelvisRot: [4, -68, 10],
    spineRot: [11, 21, -9], headRot: [-16, 36, 3],
    rightFootTarget: [-.035, .56, .213], rightKneePole: [-.8, .24, -1],
    rightFootRot: [55, -23, -14], leftFootTarget: [.003, 1.04, 1.05],
    leftFootRot: [-33, 16, -57], tiePitch: 64,
  };
  const landing = {
    ...duck, pelvisPos: [0, .42, .16], pelvisRot: [15, -35, 0],
    leftFootTarget: [.103, .08, .64], rightFootTarget: [-.128, .08, -.484],
    rightPalmPlant: 1, rightPalmTarget: [-.24, .137, .35], rightHandOpen: true,
    spineRot: [39, 22, -21], leftUpperArmRot: [67, 6, 52],
    leftElbowBend: 27, tiePitch: 59, tieRoll: -40,
  };
  const drop = {
    ...push, pelvisPos: [0, .67, .062], pelvisRot: [-22, -7, 0],
    spineRot: [-35, 3, 0], headRot: [38, -9, 0],
    leftFootTarget: [.088, 1.03, .874], rightFootTarget: [-.087, .89, .87],
    rightKneePole: [-.14, 1, -.3], rightFootRot: [-79, -9, 0],
    leftUpperArmRot: [15, 0, 88], leftElbowBend: 21, rightUpperArmRot: [16, 0, -83],
    rightElbowBend: 14, leftHandOpen: true, rightHandOpen: true, tiePitch: 88,
  };
  const axe = {
    ...crescent, pelvisPos: [0, .82, .063], leftFootTarget: [.06, 1.706, .3],
    leftFootRot: [-97, 4, -8], rightKneePole: [-.22, -.1, 1],
    rightFootTarget: [-.18, .28, -.28], rightFootRot: [62, -4, -8],
  };
  const butterfly = {
    ...wheel, pelvisPos: [0, .734, .04], pelvisRot: [75, -180, -9],
    spineRot: [19, -9, -14], headRot: [-43, -48, 0],
    leftPalmPlant: 0, leftUpperArmRot: [13, 0, 94], leftElbowBend: 11,
    rightUpperArmRot: [13, 0, -97], rightElbowBend: 12,
    rightFootTarget: [.04, 1.124, .892], rightFootRot: [8, -319, -4],
    leftKneePole: [-.23, .82, -.37], leftFootTarget: [.714, .871, .128], leftFootRot: [42, -198, 4],
    rightKneePole: [-.17, -.27, 1], tiePitch: 75, tieRoll: -41,
  };
  const split = {
    ...flying, pelvisRot: [0, -90, 0], spineRot: [12, 0, 0], headRot: [-17, 19, 0],
    leftFootTarget: [0, .84, 1.057], rightFootTarget: [0, .84, -.84],
    rightFootRot: [-74, -170, 0], leftFootRot: [-74, 0, 0], rightKneePole: [-.2, 1, .1],
    leftUpperArmRot: [-98, 0, 24], rightUpperArmRot: [-98, 0, -24],
    leftElbowBend: 13, rightElbowBend: 13, tieRoll: 42,
  };

  // Slapstick sheet. The face and both open hands lead the fall, then
  // the heels rebound a beat after the back hits the pavement.
  const trip = {
    ...guard, pelvisPos: [0, .739, .04], pelvisRot: [15, -29, 4], spineRot: [31, 11, 3],
    headRot: [-36, 14, -3], leftFootTarget: [.085, .1, .49], leftFootRot: [-19, 4, 0],
    rightFootTarget: [-.2, .56, -.595], rightFootRot: [77, -22, 0],
    leftUpperArmRot: [-134, 12, 18], rightUpperArmRot: [44, -12, -41],
    leftElbowBend: 18, rightElbowBend: 51, leftHandOpen: true, tiePitch: 67,
  };
  const splat = {
    ...drop, pelvisPos: [0, .146, .035], pelvisRot: [-68, 0, 0],
    spineRot: [-20, 0, 0], headRot: [18, 2, -4],
    leftFootTarget: [.17, .934, .272], rightFootTarget: [-.23, .91, .078],
    leftUpperArmRot: [1, 0, 86], rightUpperArmRot: [1, 0, -86],
    leftElbowBend: 3, rightElbowBend: 3, tiePitch: 8,
    leftPalmPlant: 1, leftPalmTarget: [.748, .152, -.423],
    rightPalmPlant: 1, rightPalmTarget: [-.748, .152, -.423],
  };
  const seated = {
    ...splat, pelvisPos: [0, .195, .02], pelvisRot: [-14, -21, 0],
    spineRot: [-12, 13, 0], leftFootTarget: [.12, .09, .79], rightFootTarget: [-.15, .08, .57],
    leftFootRot: [-31, 9, 0], rightFootRot: [-5, -5, 0],
    leftUpperArmRot: [32, 0, 43], rightUpperArmRot: [32, 0, -43],
    leftPalmTarget: [.4, .163, -.302], rightPalmTarget: [-.37, .163, -.36],
  };

  const turn = (pose, yaw) => ({
    ...pose, pelvisRot: [pose.pelvisRot[0], pose.pelvisRot[1] + yaw, pose.pelvisRot[2]],
    leftFootRot: [pose.leftFootRot[0], pose.leftFootRot[1] + yaw, pose.leftFootRot[2]],
    rightFootRot: [pose.rightFootRot[0], pose.rightFootRot[1] + yaw, pose.rightFootRot[2]],
  });
  const tuck = { ...launch, pelvisPos: [0, .724, 0], rightFootTarget: [-.21, .466, -.15],
    leftFootTarget: [.14, .642, .355], rightFootRot: [44, -32, 0] };
  const catchAir = [[.72, landing], [.86, catchWeight]];
  return {
    jab: clip([.14, { ...guard, leftElbowBend: 133, pelvisPos: [0, .73, -.032] }],
      [.32, jab], [.39, { ...jab, tieRoll: 26 }], [.61, { ...guard, leftElbowBend: 129 }]),
    bodyCross: clip([.20, duck], [.29, { ...duck, pelvisRot: [14, 7, 0] }], [.39, cross],
      [.50, { ...cross, pelvisPos: [0, .496, .27], rightUpperArmRot: [-96, -6, -57], tiePitch: 66 }],
      [.68, punchRecoil], [.85, catchWeight]),
    uppercut: clip([.21, duck], [.31, { ...duck, rightUpperArmRot: [12, -5, -11], rightElbowBend: 66 }],
      [.46, lift], [.56, { ...lift, pelvisPos: [0, .935, .095], leftFootTarget: [.14, .17, .31],
        leftFootRot: [25, 0, 0], rightUpperArmRot: [-134, -26, -11], rightElbowBend: 34, tiePitch: 52 }],
      [.76, { ...punchRecoil, rightUpperArmRot: [-81, -13, -14], rightElbowBend: 91 }], [.86, catchWeight]),
    frontPush: clip([.13, kickLoad], [.265, kickChamber], [.40, push],
      [.485, { ...push, tiePitch: 54 }], [.645, kickRecoil], [.82, catchWeight]),
    sideKick: clip([.12, kickLoad], [.26, { ...kickChamber, leftKneePole: [.83, 1, .18] }],
      [.41, side], [.49, { ...side, leftFootTarget: [.015, 1.11, .972], tiePitch: 46 }],
      [.66, kickRecoil], [.845, catchWeight]),
    backKick: clip([.15, turnIn], [.30, turnChamber], [.46, back],
      [.54, { ...back, spineRot: [42, -18, -2], tiePitch: 78 }],
      [.685, turnChamber], [.83, turnIn]),
    lowSweep: clip([.135, coil], [.3, { ...sweep, leftFootTarget: [.74, .135, .168], leftFootRot: [5, 71, 0] }],
      [.50, sweep], [.635, { ...sweep, pelvisRot: [8, 8, 2], leftFootTarget: [-.462, .14, .696],
        leftFootRot: [0, -43, 4], tieRoll: 26 }], [.795, coil], [.90, catchWeight]),
    lowKick: clip([.16, kickLoad], [.26, { ...low, leftFootTarget: [.31, .347, .27] }],
      [.38, low], [.46, { ...low, leftFootTarget: [-.225, .177, .681] }], [.65, kickLoad], [.8, catchWeight]),
    crescent: clip([.13, kickLoad], [.26, kickChamber],
      [.34, { ...crescent, leftFootTarget: [.492, 1.21, .72] }], [.42, crescent],
      [.5, { ...crescent, leftFootTarget: [-.233, 1.686, .38], tieRoll: -34 }],
      [.63, { ...push, leftFootTarget: [-.406, .925, .581] }], [.77, kickRecoil], [.88, catchWeight]),
    roundhouse: clip([.12, kickLoad], [.265, { ...kickChamber, leftKneePole: [.93, 1, .15] }],
      [.355, { ...round, pelvisRot: [-9, -63, 15], leftFootTarget: [.64, 1.125, .494] }],
      [.44, round], [.535, { ...round, pelvisRot: [-6, -138, 15], leftFootTarget: [-.59, 1.24, .556],
        leftFootRot: [-18, -50, -66], tieRoll: -15 }],
      [.675, { ...round, pelvisPos: [-.044, .755, 0], pelvisRot: [8, -166, 0],
        leftFootTarget: [-.43, .243, .02], leftFootRot: [16, -117, -10], leftKneePole: [-1, 0, -.32] }],
      [.835, kickLoad]),
    wheelKick: [
      [0, guard], [.15, catchWeight], [.29, wheelEntry],
      [.415, { ...wheel, pelvisRot: [131, -33, 0], leftFootTarget: [.14, 1.12, -.8],
        rightFootTarget: [-.06, 1.84, .048], rightFootRot: [-33, 0, 0] }],
      [.52, wheel], [.61, { ...wheel, pelvisPos: [0, .916, .214], pelvisRot: [194, -16, 0], leftFootTarget: [.17, 1.78, .274],
        rightFootTarget: [-.122, .658, .834], leftFootRot: [-11, -42, 0] }],
      [.69, { ...wheel, pelvisPos: [0, .715, .379], pelvisRot: [236, -8, 0], spineRot: [2, 6, 0],
        leftFootTarget: [.19, 1.07, .815], rightFootTarget: [-.137, .085, .458],
        leftFootRot: [-32, -12, 0], rightFootRot: [0, -15, 0] }],
      [.76, { ...wheel, pelvisPos: [0, .69, .115], pelvisRot: [261, -6, 0], spineRot: [2, 6, 0],
        leftFootTarget: [.145, .74, .77], rightFootTarget: [-.18, .08, .36], leftFootRot: [-26, 0, 0],
        rightFootRot: [0, -21, 0], leftPalmPlant: 0, tiePitch: 49 }],
      [.87, { ...catchWeight, pelvisRot: [351, -26, 0] }], [1, { ...guard, pelvisRot: [363, -55, 0] }],
    ],
    flyingKick: clip([.125, coil], [.215, launch], [.322, tuck], [.46, flying],
      [.50, { ...flying, leftFootTarget: [0, 1.106, .984], tiePitch: 83 }], [.59, tuck], [.665, { ...landing, pelvisPos: [0, .583, .12], rightPalmPlant: .43 }], ...catchAir),
    dropKick: clip([.103, coil], [.19, launch], [.298, tuck], [.41, drop],
      [.525, { ...drop, pelvisPos: [0, .316, 0], tieRoll: -27 }], [.608, splat],
      [.73, seated], [.846, coil]),
    axeKick: clip([.12, coil], [.207, launch], [.34, axe],
      [.412, { ...axe, leftFootTarget: [.04, 1.677, .437], tiePitch: 71 }],
      [.51, { ...axe, leftFootTarget: [.04, 1.08, .937], leftFootRot: [-42, 8, -6] }],
      [.608, { ...axe, leftFootTarget: [.09, .274, .563], rightFootTarget: [-.14, .178, -.244],
        rightFootRot: [24, -9, 0], leftFootRot: [5, 4, 0] }], ...catchAir),
    butterfly: [
      [0, guard], [.14, coil], [.21, { ...turnIn, rightFootRot: [22, -90, 0] }], [.337, { ...butterfly, rightKneePole: [-1, -.49, -.15], pelvisRot: [55, -125, 0],
        rightFootTarget: [.74, .834, .22], leftFootTarget: [.35, .325, -.386], rightFootRot: [38, -162, 0] }],
      [.45, butterfly], [.55, { ...butterfly, pelvisRot: [83, -248, 4], leftFootTarget: [.048, 1.113, .856],
        rightFootTarget: [-.677, .625, .231], leftFootRot: [23, -302, 0], tieRoll: 45 }],
      [.68, turn(landing, -360)], [.84, turn(catchWeight, -360)], [1, turn(guard, -360)],
    ],
    splitKick: clip([.115, coil], [.19, launch], [.31, tuck], [.43, split],
      [.487, { ...split, tiePitch: 81, tieRoll: -27 }], [.59, tuck], [.665, { ...landing, pelvisPos: [0, .583, .12], rightPalmPlant: .43 }], ...catchAir),
    // Pedal frantically, pancake, bounce once, then spring back to guard.
    pratfall: clip(
      [.065, {...drop, pelvisPos:[0,.81,0], spineRot:[-12,0,0], tieRoll:58,
        leftFootTarget:[.19,1.37,.48], rightFootTarget:[-.2,.41,.53]}],
      [.15, {...drop, rightFootTarget:[-.16,1.33,.37], leftFootTarget:[.2,.51,.76],
        leftUpperArmRot:[-51,8,124], rightUpperArmRot:[34,-14,-65], tieRoll:-62}],
      [.24, {...drop, pelvisPos:[0,.52,0], leftFootTarget:[.26,1.29,.24],
        rightFootTarget:[-.18,.45,.79], headRot:[23,13,9]}],
      [.32, splat],
      [.405, {...splat, pelvisPos:[0,.34,0], spineRot:[-9,0,0], tiePitch:66,
        rightFootTarget:[-.28,.55,.65], leftFootTarget:[.22,1.08,.33]}],
      [.49, splat],
      [.61, {...splat, leftFootTarget:[.2,.38,.76], rightFootTarget:[-.28,.68,.51]}],
      [.73, seated], [.83, coil], [.93, catchWeight]),
    slip: clip([.09, trip], [.15, { ...trip, rightFootTarget: [-.125, .12, -.285], rightFootRot: [7, -10, 0], pelvisPos: [0, .58, .145], spineRot: [43, 3, 3] }],
      [.25, { ...drop, pelvisPos: [0, .714, -.096], rightKneePole: [-1, .21, .47], rightFootTarget: [-.169, .213, -.267],
        rightFootRot: [30, -2, 0], leftFootTarget: [.24, 1.29, .512], tiePitch: 74 }],
      [.38, { ...drop, rightKneePole: [-.83, .64, .23], leftFootTarget: [.273, 1.32, .454], tieRoll: -51 }],
      [.50, splat], [.56, { ...splat, rightFootTarget: [-.265, .774, .484], tieRoll: 34 }],
      [.655, { ...splat, leftFootTarget: [.176, .592, .496], rightFootTarget: [-.217, .318, .691] }],
      [.757, seated], [.863, coil], [.942, catchWeight]),
  };
}
