import { customize } from '#clips';
import { kits } from '../rules.js';

const trained = new Set(['designer','operations','ceo']);
// Reuse the planted feet and contact keys from the reference techniques.
// Add role-specific anticipation and recovery without changing training.
export function withKit(character) {
  const kit=kits[character.id];
  const moves={...character.moves};
  const clips={...character.clips};
  const amateur=!trained.has(character.id);
  const equipment=kit.find(m=>m.gear && !['mug','chair'].includes(m.gear))?.gear;
  kit.forEach((skill,i)=>{
    const name='skill'+i;
    const base=moves[skill.base];
    const time=base.contact??base.eventAt;
    moves[name]={...base, ...skill, duration:base.duration/(skill.speed??1)*(amateur && !skill.projectile?1.18:1),
      followUp:null, contextual:false};
    customize(clips, name, skill, time, amateur, i, base);
  });
  return {...character,kit,equipment,trained:!amateur,clips,moves,profile:{...character.profile,moves}};
}
