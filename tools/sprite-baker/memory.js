import { readFileSync } from 'node:fs';

// Linux/WSL exposes descendants (including Chromium subprocesses) via procfs.
// RSS double counts shared pages. The sampled peak excludes device memory.
function treeKiB(pid) {
  try {
    const status = readFileSync('/proc/'+pid+'/status','utf8');
    const rss = Number(status.match(/^VmRSS:\s+(\d+)/m)?.[1] ?? 0);
    const children = readFileSync('/proc/'+pid+'/task/'+pid+'/children','utf8');
    return (children.match(/\d+/g) ?? []).reduce((sum,id)=>sum+treeKiB(id),rss);
  } catch (error) {
    if (['ENOENT','ESRCH','EACCES'].includes(error.code)) return 0;
    throw error;
  }
}

export function monitor() {
  let peak = 0;
  function sample() {
    if (process.platform==='linux') peak = Math.max(peak,treeKiB(process.pid));
  }
  const interval = setInterval(sample,1000);
  interval.unref();
  return {
    report() {
      sample();
      const processPeak = Math.ceil(process.resourceUsage().maxRSS/1024);
      return processPeak+' MiB peak Node RSS'+(peak ? ', '+Math.ceil(peak/1024)+' MiB sampled process tree peak' : '');
    },
    stop() { clearInterval(interval); },
  };
}
