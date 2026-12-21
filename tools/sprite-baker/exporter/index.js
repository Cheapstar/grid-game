import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pack, pixels } from '../atlas-packer/index.js';
import { png } from './png.js';
import { timeline } from '../metadata/index.js';

export const hash = value => createHash('sha256').update(value).digest('hex');
function publish(path, value) {
  writeFileSync(path+'.tmp', Buffer.isBuffer(value) ? value : JSON.stringify(value));
  renameSync(path+'.tmp',path);
}

const disk = {
  exists:existsSync,
  read:readFileSync,
  mkdir:path=>mkdirSync(path,{recursive:true}),
  publish,
};

export async function bakeClip({root,cache,key,id,def,fps,resolution,variant,render,check,progress}, storage=disk) {
  const {exists, read, mkdir, publish} = storage;
  const json = path=>JSON.parse(read(path,'utf8'));
  const name = id + (variant ? '-alternate' : '');
  const index = join(root,'index.json');
  const manifest = exists(index) ? json(index) : {};
  const dir = join(root,name,key);
  const metadata = join(dir,'clip.json');
  const url = name+'/'+key+'/clip.json';
  mkdir(dir);
  mkdir(cache);
  if (exists(metadata) && json(metadata).pages.every(p=>exists(join(dir,p.file)))) {
    if (manifest[name]!==url) publish(index,{...manifest,[name]:url});
    return 'cached';
  }
  const {samples,...clip} = timeline(id,def,fps);
  const directions = [];
  const tiles = [];
  const tilePath = key=>join(cache,key+'.rgba');
  for (let facing=0; facing<8; facing++) {
    const frames = [];
    for (const [i,sample] of samples.entries()) {
      check();
      const record = join(cache,facing+'-'+i+'.json');
      let tile = exists(record) && json(record);
      if (!tile || !exists(tilePath(tile.key))) {
        const {rgba,crop,sockets} = await render({id, t:sample.t, facing,variant});
        const bytes = Buffer.from(rgba,'base64');
        const key = hash(crop.w+'x'+crop.h+':'+hash(bytes));
        tile = {...crop,key,sockets};
        if (!exists(tilePath(key))) publish(tilePath(key),bytes);
        publish(record,tile);
      }
      tiles.push(tile);
      frames.push({...sample,...tile});
    }
    directions.push(frames);
    progress(facing+1,8);
  }
  const {pages,positions} = pack(tiles);
  const info = [];
  for (const page of pages) {
    check();
    const {width,height} = page;
    const file = page.id+'.png';
    const data = png(width,height,pixels(page,key=>read(tilePath(key))));
    publish(join(dir,file),data);
    info.push({file,width,height,bytes:data.length});
  }
  for (const frames of directions) {
    for (const frame of frames) {
      Object.assign(frame, positions.get(frame.key));
      delete frame.key;
    }
  }
  publish(metadata,{version:1,...clip, variant, resolution, pixelsPerMeter:resolution/1.5,
    original:[resolution*3,resolution*3], pivot:[resolution*1.5,resolution*2],
    pages:info,directions});
  publish(index,{...manifest,[name]:url});
  const mib = n=>(n/1048576).toFixed(2);
  return `${positions.size}/${tiles.length} unique, ${mib(info.reduce((n,p)=>n+p.bytes,0))} MiB PNG, `+
    `${mib(info.reduce((n,p)=>n+p.width*p.height*4,0))} MiB decoded across ${pages.length} pages`;
}
