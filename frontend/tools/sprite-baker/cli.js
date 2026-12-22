import { parseArgs } from 'node:util';
import { join } from 'node:path';
import { monitor } from './memory.js';
import { exclusive } from '../exclusive.js';
import { refreshContacts } from './contacts.js';
import { bakeClip } from './exporter/index.js';
import { planBakes, complete, discardFrames } from './plan.js';

const string = {type:'string'}, flag = {type:'boolean'};
const {values} = parseArgs({options:{
  character:string, animation:string, all:flag, matches:flag, pair:flag, plan:flag, resolution:string, fps:string,
}});
const resolution = Number(values.resolution ?? 192);
const fps = Number(values.fps ?? 12);
if (![192,256].includes(resolution) || !(Number.isInteger(fps) && fps>=12 && fps<=24)) {
  throw Error('Use --resolution 192|256 and --fps 12..24');
}

const plan = planBakes(values,resolution,fps);
if (values.plan) {
  let total=0, ready=0;
  for (const {source,root,jobs} of plan) {
    const count = jobs.filter(j=>complete(join(root,j.label,j.key))).length;
    console.log(source.id, jobs.length-count, 'to bake,', count, 'cached');
    total+=jobs.length;
    ready+=count;
  }
  console.log(total, 'clips,', total-ready, 'to bake,', ready, 'cached');
} else {
  await bake();
}

async function bake() {
  exclusive('bake');
  let interrupted = false;
  for (const signal of ['SIGINT','SIGTERM']) process.once(signal,()=>{ interrupted=true; });
  function check() {
    if (interrupted) throw Error('Interrupted. Run the same command to resume.');
  }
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
    for (const {source,root,jobs} of plan) {
      check();
      refreshContacts([source]);
      for (const {name,def,variant,key,label} of jobs) {
        check();
        const cache=join('.sprite-cache',key);
        const path=source.id+'/'+label;
        const result = await bakeClip({id:name,def,variant,key,resolution,fps,check,root,cache,
          render:frame=>render(source,frame),
          progress:(done,total)=>console.log(path,done+'/'+total, memory.report())});
        discardFrames(cache);
        console.log(path,result);
      }
    }
  } finally {
    await renderer?.close();
    console.log(memory.report(), '(GPU excluded)');
    memory.stop();
  }
}
