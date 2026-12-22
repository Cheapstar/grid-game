import { readFileSync, readdirSync, existsSync, unlinkSync, rmdirSync } from 'node:fs';
import { join } from 'node:path';
import { roster } from '../../src/characters/index.js';
import { withKit } from '../../src/characters/kits.js';
import { animationState, hasWardrobeVariant, moveDefinitions } from '../../src/sprites/animation.js';
import { animations } from './metadata/index.js';
import { hash } from './exporter/index.js';

const pair = ['worker','ceo'];

export function selectCharacters({character,all,matches,pair:pairOnly,animation}) {
  const selected = roster.filter(c=>pairOnly ? pair.includes(c.id) : all || matches || c.id===character);
  if ([character,all,matches,pairOnly].filter(Boolean).length!==1 || !selected.length || (animation && !character)) {
    throw Error('Use --pair, --matches, --all or --character ID [--animation ID]');
  }
  // Finish the default matchup before the rest of the roster.
  return selected.sort((a,b)=>Number(pair.includes(b.id))-Number(pair.includes(a.id)));
}

export function clipPlan(source, options={}) {
  const character = withKit(source);
  const defs = animations(character);
  const training = moveDefinitions(source.moves);
  const jobs = [];
  for (const [name,def] of Object.entries(defs)) {
    if (options.animation && name!==options.animation) continue;
    // Scored games route projectiles through grab/toss or a basic attack.
    if (def.projectile) continue;
    const trainingOnly = Object.hasOwn(training,name) && !def.contextual;
    if (trainingOnly && (options.matches || options.pair)) continue;
    // Training has no gear. For matches use the same wardrobe decision as
    // playback, including the removed tie/pack during its own hit and miss.
    const states = !trainingOnly && hasWardrobeVariant(character.equipment)
      ? ['equipped','removed'] : [null];
    const variants = states.map(state=>animationState({
      mode:name, move:def, player:{}, displayYaw:0, time:0, stride:0,
      gear:state && {kind:character.equipment,state},
    }).variant);
    for (const variant of new Set(variants)) {
      jobs.push({name,def,variant,label:name+(variant ? '-alternate' : '')});
    }
  }
  if (!jobs.length) {
    if (defs[options.animation]?.projectile) throw Error('Projectile skills use grab and toss. Bake those clips instead.');
    throw Error('Unknown animation. Choose '+Object.keys(defs).filter(k=>!defs[k].projectile).join(', '));
  }
  return {character,jobs};
}

const digest = file=>hash(readFileSync(file));
// Retain the original CLI digest in the v1 format so scheduling changes
// don't invalidate finished clips or interrupt/resume frame records.
const originalCLI = '1206232f8ec4d8f2f329ac6d3c869e02ca0a67ea8404d808b11cab7722edf8b8';
function sources(dir) {
  const baker = dir==='frontend/tools/sprite-baker';
  return readdirSync(dir,{recursive:true}).filter(f=>f.endsWith('.js') && !(baker && f==='plan.js')).sort()
    .map(f=>baker && f==='cli.js' ? originalCLI : digest(join(dir,f)));
}

export function planBakes(options,resolution,fps) {
  const selected = selectCharacters(options);
  const common = [resolution,fps,digest('package-lock.json'), ...sources('frontend/tools/sprite-baker'),
    ...sources('frontend/src/character'),digest('frontend/src/sprites/animation.js'),digest('frontend/src/sprites/camera.js')];
  return selected.map(source=>{
    const {character,jobs} = clipPlan(source,options);
    const {id,clips,portrait,equipment} = character;
    const {moves,...profile} = character.profile;
    const worker = id==='worker';
    const inputs = [common, profile, equipment, clips.guard,
      digest(worker ? 'concept/demo/CharacterArt.png' : new URL(portrait.sheet)),
      digest(worker ? 'frontend/src/characters/worker/paint.js' : 'frontend/src/characters/staff-paint.js')];
    const root = join('frontend/public/sprites/characters',id);
    for (const job of jobs) {
      const {name,def,variant} = job;
      const keys = name==='airborne' ? [clips.leap,clips.tuck,clips.falling] : clips[def.action];
      job.key = hash(JSON.stringify([inputs,name,def,keys,variant]));
    }
    return {source,root,jobs};
  });
}

export function complete(dir) {
  const file = join(dir,'clip.json');
  return existsSync(file) && JSON.parse(readFileSync(file,'utf8')).pages.every(p=>existsSync(join(dir,p.file)));
}

// Only after the atlas and index are published. Keep interrupted jobs
// resumable and leave unrecognized files alone.
export function discardFrames(cache) {
  if (!existsSync(cache)) return;
  for (const entry of readdirSync(cache,{withFileTypes:true})) {
    if (entry.isFile() && /^(?:[a-f0-9]{64}\.rgba|[0-7]-\d+\.json)$/.test(entry.name)) {
      unlinkSync(join(cache,entry.name));
    }
  }
  if (!readdirSync(cache).length) rmdirSync(cache);
}
