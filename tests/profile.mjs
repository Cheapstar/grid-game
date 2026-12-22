// Production bundle only. Run npm run build first. No captures.
import {preview} from 'vite';
import {chromium} from 'playwright';
import { exclusive } from '../frontend/tools/exclusive.js';
exclusive('profile');
const server=await preview({preview:{host:'127.0.0.1',port:0}});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.stack));
  page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,150));});
  await page.goto(server.resolvedUrls.local[0]+'?practice');
  await page.waitForSelector('#lineup[open]');
  const size = Number(process.env.TEAM_SIZE ?? 3);
  await page.click('[data-size="'+size+'"]');
  await page.evaluate(()=>{
    const now = Date.now;
    Date.now = ()=>1;
    try { document.querySelector('#start-round').click(); } finally { Date.now = now; }
  });
  await page.keyboard.press('Space');
  await page.waitForFunction(()=>window.__versus.getState().round?.phase==='fight');
  await page.waitForTimeout(3000);
  console.log('warm',await page.evaluate(()=>window.__versus.stats?.()??window.__versus.getState().fighters.length));
  console.log(await page.evaluate(async seconds=>{
    const times=[], start=performance.now();
    const before=window.__versus.stats().fallbackFrames ?? 0;
    let t=start;
    do {
      await new Promise(requestAnimationFrame);
      const now=performance.now();
      times.push(now-t);
      t=now;
    }while(t-start<seconds*1000);
    const fallbackFrames=(window.__versus.stats().fallbackFrames ?? 0)-before;
    times.sort((a,b)=>a-b);
    return {fallbackFrames,frames:times.length,median:times[Math.floor(times.length*.5)],p95:times[Math.floor(times.length*.95)],
      fps:times.length*1000/(t-start),stats:window.__versus.stats?.()};
  },Number(process.env.SECONDS_TO_RUN??60)));
  console.log('restarts',await page.evaluate(()=>{
    for(let i=0;i<10;i++)document.querySelector('#reset').click();
    return window.__versus.stats?.();
  }));
  if(errors.length)throw Error(errors.join('\n'));
}finally{
  await browser.close();
  server.httpServer.close();
}
