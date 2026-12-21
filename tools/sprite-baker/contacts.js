// Physics-only calibration. No renderer, frames, atlases or browser.
import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { CharacterAnimator } from '../../src/character/animator.js';
import { strikePoint } from '../../src/character/strike.js';
import { roster } from '../../src/characters/index.js';
import { withKit } from '../../src/characters/kits.js';
import { moveDefinitions } from '../../src/sprites/animation.js';

export function contacts(source) {
  const {profile, clips, moves} = withKit(source);
  const animator = new CharacterAnimator(profile,clips);
  const data = {guard:animator.currentPose.joints};
  for (const [action,move] of Object.entries(moveDefinitions(moves))) {
    const t = move.contact ?? move.eventAt;
    if (t===undefined) continue;
    const pose = animator.evaluateNominal({action,t});
    if (move.eventAt) data[action] = {wrist:pose.joints.rightWrist};
    else if (move.strikeHand || move.strikeFoot || move.body) {
      data[action] = {point:strikePoint(move,pose)};
    }
  }
  return JSON.parse(JSON.stringify(data, (_,v)=>typeof v==='number' ? +v.toFixed(6) : v));
}

export function refreshContacts(selected) {
  const file = new URL('../../src/sprites/contacts.json', import.meta.url);
  const previous = existsSync(file) ? readFileSync(file,'utf8') : '{}';
  const data = JSON.parse(previous);
  for (const c of selected) data[c.id] = contacts(c);
  const next = JSON.stringify(data,null,2)+'\n';
  if (next!==previous) {
    const temp = new URL(file.href+'.tmp');
    writeFileSync(temp,next);
    renameSync(temp,file);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) refreshContacts(roster);
