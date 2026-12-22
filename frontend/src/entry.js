import workerStudy from '../../concept/demo/CharacterArt.png';
import roofStudy from '../../concept/demo/RooftopArena.png';
import './style.css';
document.querySelector('[data-study=worker]').src=workerStudy;
document.querySelector('[data-study=roof]').src=roofStudy;
const query=new URLSearchParams(location.search);
if(query.has('practice')||query.has('manual')){
  await import('./main.js');
}else{
  const {Buffer}=await import('buffer');
  globalThis.Buffer=Buffer;
  await import('./online.js');
}
