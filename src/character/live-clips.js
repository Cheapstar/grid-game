import { workerClips } from '../characters/worker/clips.js';
export { workerClips };
export { createRigProfile as createProfile } from './profile.js';

// Wrist targets are relative to the facing direction. The same two-bone
// solver that supports the palm on the floor positions the idle hands.
export function stance(height, spread, yaw, lean, left, right, open = '') {
  return {
    ...workerClips.guard,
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

export function movesFrom(guard) {
  const clips = { ...workerClips, guard };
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

export function customize(clips, name, skill, time, amateur, i, base) {
  const guard = clips.guard;
  const keys=clips[skill.base].map(([t,pose])=>[t,{...pose}]);
  const contact=keys.findIndex(([t])=>t===time);
  const strike=keys[contact][1];
  const load=keys[contact-1][1];
  if(skill.hook) {
    Object.assign(load,{rightPalmPlant:1,rightPalmTarget:[-.56,1.29,.08],rightElbowPole:[-.82,1.06,-.23]});
    Object.assign(strike,{rightPalmPlant:1,rightPalmTarget:[.1,1.28,.71],rightElbowPole:[-.71,1.32,.45]});
  }
  if(skill.overhead) Object.assign(load,clips.smash[1][1]);
  if(skill.dodge)Object.assign(load,{pelvisPos:[-.16,.54,-.11],spineRot:[38,-12,-25]});
  if(skill.pull)Object.assign(strike,{rightHandOpen:true,leftPalmPlant:1,leftPalmTarget:[.08,1.09,.81]});
  if(skill.throw)Object.assign(strike,{leftPalmPlant:1,leftPalmTarget:[.09,1.54,.6],spineRot:[15,39,15]});
  if(skill.body) Object.assign(strike,{spineRot:[skill.body==='head'?52:24,4,5],headRot:[-18,0,0],
    rightUpperArmRot:[32,14,-56],leftUpperArmRot:[32,-12,56],pelvisPos:[0,.76,.26]});
  if(skill.open)strike[base.strikeHand+'HandOpen']=true;
  if(skill.retreat)keys.at(-2)[1].pelvisPos=[0,.72,-.17];
  if(skill.advance)load.spineRot=[28,-36,10];
  if(skill.double)keys.splice(contact+1,0,[.46,{...load}],[.56,{...strike,spineRot:[11,-28,7]}]);
  if(amateur && !skill.projectile) {
    load.tiePitch=34;
    load.headRot=[-13,16,i===0?12:-12];
    // A whiff carries the upper body past its base of support.
    const miss=keys.map(([t,p])=>[t,{...p}]);
    const at=miss.findIndex(([t])=>t>=.68);
    const catchPose={...guard,pelvisPos:[0,.55,.12],spineRot:[41,16,-17],headRot:[-31,-6,12],
      leftPalmPlant:1,leftPalmTarget:[.36,.55,.64],rightPalmPlant:1,rightPalmTarget:[-.28,.89,.56],tiePitch:71};
    if(skill.base!=='dropKick')miss.splice(at,miss.length-at-1,[.75,catchPose]);
    clips[name+'Miss']=miss;
  }
  clips[name]=keys;
}
