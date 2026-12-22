// WebGL readback is bottom-up. Atlas and socket coordinates are top-down.
export function trim(data, width, height) {
  let left=width, right=-1, bottom=height, top=-1;
  for (let y=0; y<height; y++) {
    for (let x=0; x<width; x++) {
      if (!data[4*(y*width+x)+3]) continue;
      left=Math.min(left,x);
      right=Math.max(right,x);
      bottom=Math.min(bottom,y);
      top=Math.max(top,y);
    }
  }
  if (right<0) throw Error('Empty character frame');
  if (!left || !bottom || right===width-1 || top===height-1) throw Error('Character clipped at camera boundary');
  const w=right-left+1, h=top-bottom+1;
  const bytes = new Uint8Array(w*h*4);
  for (let i=0;i<h;i++) {
    const offset=((top-i)*width+left)*4;
    bytes.set(data.subarray(offset,offset+w*4),i*w*4);
  }
  return {left, top:height-1-top, w,h,bytes};
}
