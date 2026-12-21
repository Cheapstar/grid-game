import './style.css';
const query=new URLSearchParams(location.search);
if(query.has('practice')||query.has('manual')){
  await import('./main.js');
}else{
  const {Buffer}=await import('buffer');
  globalThis.Buffer=Buffer;
  await import('./online.js');
}
