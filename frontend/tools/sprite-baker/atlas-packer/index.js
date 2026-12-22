// Decreasing-height shelves with one pixel of extruded edge on every side.
// Only descriptors are retained. Each page reads one cropped tile at a time.
export function pack(tiles, limit = 1024) {
  const pages = [];
  const positions = new Map();
  for (const tile of [...tiles].sort((a,b) => b.h-a.h || b.w-a.w)) {
    if (positions.has(tile.key)) continue;
    const w = tile.w+2, h = tile.h+2;
    if (w>limit || h>limit) throw Error('Tile exceeds atlas limit');
    let page, row;
    for (const candidate of pages) {
      row = candidate.rows.find(r=>r.h>=h && r.x+w<=limit);
      if (row || candidate.height+h<=limit) {
        page = candidate;
        break;
      }
    }
    if (!page) {
      page = {id:pages.length, width:0, height:0, rows:[], tiles:[]};
      pages.push(page);
    }
    if (!row) {
      row = {x:0, y:page.height, h};
      page.rows.push(row);
      page.height += h;
    }
    const rect = {page:page.id, x:row.x+1, y:row.y+1, w:tile.w, h:tile.h};
    positions.set(tile.key, rect);
    page.tiles.push({...rect, key:tile.key});
    row.x += w;
    page.width = Math.max(page.width,row.x);
  }
  return {pages, positions};
}

export function pixels(page, readTile) {
  const data = Buffer.alloc(page.width * page.height * 4);
  for (const {key,x,y,w,h} of page.tiles) {
    const tile = readTile(key);
    if (tile.length !== w*h*4) throw Error('Invalid cached tile '+key);
    for (let j=-1; j<=h; j++) {
      const start = Math.max(0,Math.min(j,h-1))*w*4;
      const dest = ((y+j)*page.width+x)*4;
      tile.copy(data, dest, start, start+4*w);
      tile.copy(data, dest-4, start, start+4);
      tile.copy(data, dest+w*4, start+w*4-4, start+w*4);
    }
  }
  return data;
}
