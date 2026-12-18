// Opt-in foley. Filtered noise separates bristle friction from the water fan.
export function wheelSound(){
  const ctx=new AudioContext();
  const buffer=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate);
  const channel=buffer.getChannelData(0);
  for(let i=0;i<channel.length;i++)channel[i]=Math.random()*2-1;
  function noise(hz:number,quality:number){
    const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),amp=ctx.createGain();
    source.buffer=buffer;source.loop=true;
    filter.type='bandpass';filter.frequency.value=hz;filter.Q.value=quality;
    amp.gain.value=0;
    source.connect(filter).connect(amp).connect(ctx.destination);source.start(0,Math.random());
    return {amp:amp.gain,hz:filter.frequency};
  }
  const brush=noise(1200,.77),spray=noise(4900,.76),pump=noise(165,4);
  let previous=0;
  function update(p:number,drag:boolean){
    const now=ctx.currentTime,velocity=Math.min(1,Math.abs(p-previous)*1750);
    previous=p;
    const water=p>.773&&p<.929?Math.min(1,(p-.773)*180,(.929-p)*180):0;
    const foam=p>.054&&p<.205?velocity*.46:0;
    const rub=drag?.72:p>.263&&p<.73?velocity:0;
    const stroke=.5+.5*Math.sin(p*497+now*(drag?13:0));
    function level(param:AudioParam,value:number){
      param.cancelScheduledValues(now);
      param.setTargetAtTime(value,now,.038);
      param.setTargetAtTime(0,now+.065,.108);
    }
    level(brush.amp,rub*(.034+.096*stroke));
    brush.hz.setTargetAtTime(780+stroke*1200,now,.032);
    level(spray.amp,.094*(water+foam));
    level(pump.amp,.22*water);
    spray.hz.setTargetAtTime(3200+1300*Math.cos(p*184),now,.054);
  }
  return {update,close(){void ctx.close()}};
}
