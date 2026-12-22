// New ticket and sequence space on each connection. Both transports carry the same JSON.
const encoder=new TextEncoder(),decoder=new TextDecoder();
export async function connectRoom(server,ticket,onMessage,onClose,forceWS){
  let transport,socket,reliable,datagrams,closed=false;
  let last=performance.now(),welcomed=false;
  const watchdog=setInterval(()=>{
    if(performance.now()-last>(welcomed?2400:5000))close();
  },400);
  function close(){
    if(closed)return;
    closed=true;
    clearInterval(watchdog);
    socket?.close();
    transport?.close();
    onClose(!!transport);
  }
  function send(m){
    if(closed||(!welcomed&&m.type!=='hello'))return;
    const json=JSON.stringify(m);
    if(socket){
      if(socket.readyState===1&&socket.bufferedAmount<65536)socket.send(json);
    }else{
      const writer=m.type==='input'?datagrams:reliable;
      if(writer)writer.write(encoder.encode(json+'\n')).catch(close);
    }
  }
  function receive(json){
    if(closed)return;
    const msg=JSON.parse(json);
    if(msg.type==='stale')return close();
    if(msg.type==='welcome')welcomed=true;
    if(welcomed){last=performance.now();onMessage(msg)}
    if(msg.type==='terminal')close();
  }
  async function read(stream,packet){
    const reader=stream.getReader();
    const utf8=new TextDecoder();
    let pending='';
    for(;;){
      const {done,value}=await reader.read();
      if(done)return close();
      if(packet)receive(decoder.decode(value));
      else{
        const lines=(pending+utf8.decode(value,{stream:true})).split('\n');
        pending=lines.pop();
        for(const line of lines)receive(line);
      }
    }
  }
  try{
    const url=new URL('/room',server);
    if(import.meta.env.VITE_CLOCK_FORCE_WS!=='1'&&!forceWS&&url.protocol==='https:'&&window.WebTransport){
      transport=new WebTransport(url.href);
      transport.closed.then(close,close);
      await transport.ready;
      const stream=await transport.createBidirectionalStream();
      reliable=stream.writable.getWriter();
      datagrams=transport.datagrams.writable.getWriter();
      read(stream.readable,false).catch(close);
      read(transport.datagrams.readable,true).catch(close);
      send({type:'hello',ticket});
    }else{
      url.protocol=url.protocol==='https:'?'wss:':'ws:';
      socket=new WebSocket(url);
      socket.onopen=()=>send({type:'hello',ticket});
      socket.onmessage=e=>receive(e.data);
      socket.onclose=socket.onerror=close;
    }
  }catch{close()}
  return {send,close};
}
