// Shared by manual Chromium entry points only. An unclean exit leaves a PID
// so we can distinguish an interrupted bake from another active session.
import { openSync, writeFileSync, closeSync, readFileSync, unlinkSync } from 'node:fs';

export function exclusive(task) {
  const lock = new URL('../../.browser.lock', import.meta.url);
  let fd;
  try {
    fd = openSync(lock, 'wx');
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
    const [pid, owner] = readFileSync(lock, 'utf8').split(' ');
    if (!Number(pid)) throw Error('Browser lock is being initialized');
    try {
      process.kill(Number(pid), 0);
    } catch (check) {
      if (check.code !== 'ESRCH') throw check;
      unlinkSync(lock);
      return exclusive(task);
    }
    throw Error(`Cannot start ${task} during ${owner} (PID ${pid})`);
  }
  writeFileSync(fd, process.pid + ' ' + task);
  closeSync(fd);
  process.once('exit', () => unlinkSync(lock));
}
