import { parseArgs } from 'node:util';
import { join } from 'node:path';
import { readFileSync, readdirSync } from 'node:fs';
import { monitor } from './memory.js';
import { exclusive } from '../exclusive.js';
import { roster } from '../../src/characters/index.js';
import { withKit } from '../../src/characters/kits.js';
import { hasWardrobeVariant } from '../../src/sprites/animation.js';
import { refreshContacts } from './contacts.js';
import { animations } from './metadata/index.js';
import { hash, bakeClip } from './exporter/index.js';

const string = {type:'string'};
const {values} = parseArgs({options:{
  character:string, animation:string, all:{type:'boolean'}, resolution:string, fps:string,
}});
const resolution = Number(values.resolution ?? 192);
const fps = Number(values.fps ?? 12);
const selected = roster.filter(c=>values.all || c.id===values.character);
if (!!values.all === !!values.character || !selected.length || (values.all && values.animation) ||
    ![192,256].includes(resolution) || !(Number.isInteger(fps) && fps>=12 && fps<=24)) {
  throw Error('Use --character ID [--animation ID] or --all, with --resolution 192|256 and --fps 12..24');
}

exclusive('bake');
let interrupted = false;
for (const signal of ['SIGINT','SIGTERM']) process.once(signal,()=>{ interrupted=true; });
function check() {
  if (interrupted) throw Error('Interrupted. Run the same command to resume.');
}
const digest = file=>hash(readFileSync(file));
const sources = dir=>readdirSync(dir,{recursive:true}).filter(f=>f.endsWith('.js')).sort()
  .map(f=>digest(join(dir,f)));
const common = [resolution,fps,digest('package-lock.json'), ...sources('frontend/tools/sprite-baker'),
  ...sources('frontend/src/character'),digest('frontend/src/sprites/animation.js'),digest('frontend/src/sprites/camera.js')];

let renderer, current;
async function render(character,frame) {
  check();
  if (!renderer) renderer = await (await import('./renderer/session.js')).session();
  if (current !== character.id) {
    await renderer.select({id:character.id,resolution});
    current = character.id;
  }
  check();
  return renderer.frame(frame);
}

const memory = monitor();
try {
  for (const source of selected) {
    const character = withKit(source);
    const {id,clips,portrait,equipment} = character;
    const {moves,...profile} = character.profile;
    const defs = animations(character);
    const names = values.animation ? [values.animation] : Object.keys(defs);
    if (names.some(name=>!Object.hasOwn(defs,name))) throw Error('Unknown animation. Choose '+Object.keys(defs).join(', '));
    refreshContacts([source]);
    const worker = id==='worker';
    const inputs = [common, profile, equipment, clips.guard,
      digest(worker ? 'concept/demo/CharacterArt.png' : new URL(portrait.sheet)),
      digest(worker ? 'frontend/src/characters/worker/paint.js' : 'frontend/src/characters/staff-paint.js')];
    for (const name of names) {
      const def = defs[name];
      const keys = name==='airborne' ? [clips.leap,clips.tuck,clips.falling] : clips[def.action];
      const variants = hasWardrobeVariant(equipment) ? [false,true] : [false];
      for (const variant of variants) {
        check();
        const key = hash(JSON.stringify([inputs,name,def,keys,variant]));
        const label = id+'/'+name+(variant ? ' alternate' : '');
        const result = await bakeClip({id:name,def,variant,key,resolution,fps,check,
          root:join('frontend/public/sprites/characters',id),cache:join('.sprite-cache',key),
          render:frame=>render(character,frame),
          progress:(done,total)=>console.log(label,done+'/'+total, memory.report())});
        console.log(label,result);
      }
    }
  }
} finally {
  await renderer?.close();
  console.log(memory.report(), '(GPU excluded)');
  memory.stop();
}
