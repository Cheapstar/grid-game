import { crc32, deflateSync } from 'node:zlib';

function chunk(type, bytes) {
  const result = Buffer.alloc(12 + bytes.length);
  result.writeUInt32BE(bytes.length);
  result.write(type, 4);
  bytes.copy(result, 8);
  result.writeUInt32BE(crc32(result.subarray(4, -4)), result.length - 4);
  return result;
}

export function png(width, height, rgba) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width);
  header.writeUInt32BE(height, 4);
  header[8] = 8;
  header[9] = 6;
  const stride = width*4;
  const rows = Buffer.alloc((stride+1)*height);
  for (let y=0; y<height; y++) {
    rgba.copy(rows, y*(stride+1)+1, y*stride, (y+1)*stride);
  }
  return Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'), chunk('IHDR',header),
    chunk('IDAT',deflateSync(rows)), chunk('IEND',Buffer.alloc(0))]);
}
