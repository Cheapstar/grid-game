import { atlasBudget, frameAt } from './animation.js';

// Byte accounting includes in-flight pages. Reuse across actors without
// sharing mutable UV transforms. Evict only pages unused in the current draw.
export class Pages {
  constructor(load, budget=atlasBudget) {
    this.load = load;
    this.budget = budget;
    this.entries = new Map();
    this.bytes = this.tick = this.peak = 0;
  }
  get(url, page) {
    let entry = this.entries.get(url);
    if (entry) {
      entry.tick = this.tick;
      this.entries.delete(url);
      this.entries.set(url,entry);
      return entry.texture;
    }
    const bytes = page.width*page.height*4;
    for (const [key,old] of this.entries) {
      if (this.bytes+bytes<=this.budget) break;
      if (old.tick===this.tick || old.loading) continue;
      old.texture?.dispose();
      this.entries.delete(key);
      this.bytes -= old.bytes;
    }
    if (this.bytes+bytes>this.budget) return;
    this.bytes += bytes;
    this.peak = Math.max(this.peak,this.bytes);
    entry = {bytes,tick:this.tick,loading:true};
    this.entries.set(url,entry);
    this.load(url).then(texture=>{
      entry.texture = texture;
    }).catch(error=>console.error('Atlas unavailable',url,error)).finally(()=>{entry.loading=false;});
  }
}

export function library(load) {
  const pages = new Pages(load);
  const json = new Map();
  function lookup(url) {
    if (!json.has(url)) {
      json.set(url,null);
      fetch(url).then(response=>{
        if (!response.ok || !response.headers.get('content-type')?.includes('json')) {
          throw Error('No published sprite data');
        }
        return response.json();
      }).then(data=>json.set(url,data)).catch(error=>console.warn(url,error.message));
    }
    return json.get(url);
  }
  function sample(id,state) {
    const root = import.meta.env.BASE_URL+'sprites/characters/'+id+'/';
    const index = lookup(root+'index.json');
    const path = index?.[state.action+(state.variant ? '-alternate' : '')];
    if (!path) return;
    const clip = lookup(root+path);
    if (!clip) return;
    const folder = root+path.slice(0,path.lastIndexOf('/')+1);
    const frame = frameAt(clip,state);
    const request = page=>pages.get(folder+page.file,page);
    const texture = request(clip.pages[frame.page]);
    const track = clip.directions[state.facing];
    const next = track[track.indexOf(frame)+1] ?? (clip.loop && track[0]);
    if (next && next.page!==frame.page) request(clip.pages[next.page]);
    if (clip.hitAt!=null && state.phase<clip.hitAt) {
      const hit = frameAt(clip,{...state,phase:clip.hitAt});
      if (hit.page!==frame.page) request(clip.pages[hit.page]);
    }
    if (texture) return {frame,clip,texture};
  }
  return {pages,sample};
}
