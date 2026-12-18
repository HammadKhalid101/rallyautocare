'use client';

import { useEffect, useRef, useState } from 'react';
import { wheelSound } from './wheelSound';
import { Volume2, VolumeX, ArrowDown, ArrowUpRight, RotateCcw, Pause, Play, MoveHorizontal } from 'lucide-react';
import { loadFilm, wheelFilm } from './wheelFilm';
import s from './WheelStudy.module.css';

const original=[
  {name:'Inspect',at:0,start:0,title:['Brake','dust'],copy:'Look closely. Brake dust settles into every spoke and around each lug.'},
  {name:'Foam',at:.266,start:.09,title:['Snow','foam'],copy:'A blanket of foam clings to the alloy and softens the road grime.'},
  {name:'Brush',at:.46,start:.32,title:['Soft','bristles'],copy:'Short strokes work into the tight corners. Drag across the wheel to brush it yourself.'},
  {name:'Rinse',at:.735,start:.618,title:['Pressure','rinse'],copy:'Follow the water as it carries loosened grit away from the wheel.'},
  {name:'Finish',at:1,start:.87,title:['Bare','shine'],copy:'Clean metal, crisp reflections. Book mobile detailing at your driveway or office.'},
];
const second=[
  original[0],
  {...original[1],at:.226,start:.058},
  {...original[2],at:.301,start:.235,title:['Soft','touch'],copy:'Follow the brush around the rim, between the spokes and into each lug recess.'},
  {...original[3],at:.835,start:.753},
  {...original[4],start:.918,title:['Mirror','finish']},
];
const third=[second[0],second[1],
  {...second[2],at:.319,title:['Hand','brushed'],copy:'Soft bristles flex against the alloy, working the foam deep into the lug recesses.'},
  {...second[3],at:.838,copy:'A fan of water sweeps the wheel, lifting dirty foam from each spoke.'},
  {...second[4],start:.938}];
export function WheelStudy({v2=false,v3=false}:{v2?:boolean;v3?:boolean}) {
  const chapters=v3?third:v2?second:original;
  const [manual,setManual]=useState(false);
  const audio=useRef<ReturnType<typeof wheelSound>|null>(null);
  const [sound,setSound]=useState(false);
  function toggleSound(){
    if(audio.current){audio.current.close();audio.current=null}
    else audio.current=wheelSound();
    setSound(!!audio.current);
  }
  const track=useRef<HTMLElement>(null);
  const stage=useRef<HTMLCanvasElement>(null);
  const slider=useRef<HTMLInputElement>(null);
  const [index,setIndex]=useState(0);
  const [playing,setPlaying]=useState(false);
  const [error,setError]=useState(false);
  const [reduced,setReduced]=useState(false);
  const controls=useRef({scrub:()=>{},seek:(_p:number)=>{},play:()=>{}});
  useEffect(()=>{
    const root=track.current!,canvas=stage.current!;
    const motion=matchMedia('(prefers-reduced-motion: reduce)');
    let film:ReturnType<typeof wheelFilm>|undefined;
    let frame=0,active=true,drag=-1,last=0,auto=false,tilt=0,p=0,target=0;
    let free=false,wide=0,manualRinse=false;
    const length=()=>Math.max(1,root.offsetHeight-innerHeight);
    function tick(time:number){
      frame=0;
      const dt=Math.min(64,time-last);last=time;
      if(auto){
        target=Math.min(1,target+dt/(v3&&manualRinse?26500:v3?42000:v2?34500:19000));
        window.scrollTo({top:target*length(),behavior:'instant'});
        if(target===1)stop();
      }
      if(motion.matches||Math.abs(p-target)<.0004)p=target;
      else p+=(target-p)*(1-Math.exp(-dt/(manualRinse&&!v3?580:v2?105:62)));
      const n=manualRinse&&p<(v3?.938:.918)?3:chapters.reduce((i,item,j)=>p>=item.start?j:i,0);
      setIndex(n);
      audio.current?.update(p,drag!==-1);
      root.style.setProperty('--progress',String(p));
      slider.current!.value=String(Math.round(p*1000));
      const zoom=free||manualRinse?1:0;
      wide=motion.matches||Math.abs(wide-zoom)<.003?zoom:wide+(zoom-wide)*(1-Math.exp(-dt/98));
      film?.draw(motion.matches?(v2?[0,.226,.55,.84,1]:[0,.315,.56,.74,1])[n]:p,motion.matches,tilt,wide,manualRinse);
      if(auto||p!==target||wide!==zoom||(!motion.matches&&film?.moving()))request();
    }
    function request(){if(!frame)frame=requestAnimationFrame(tick)}
    function stop(){auto=false;setPlaying(false)}
    function seek(value:number){
      const runRinse=v3&&free&&value===1&&!motion.matches;
      stop();manualRinse=(free||manualRinse)&&value>=.76;if(!v2||value===0)film?.reset();free=false;setManual(false);
      if(manualRinse&&p<.76)p=.76;
      if(runRinse){value=.76;auto=true;last=performance.now();setPlaying(true)}
      target=value;
      window.scrollTo({top:value*length(),behavior:'instant'});
      request();
    }
    controls.current={seek,scrub(){
      stop();
      if(free){free=false;setManual(false);film?.release();target=.229;auto=!motion.matches;last=performance.now();setPlaying(auto)}
      else{seek(.229);free=true;setManual(true);film?.reset()}
      request();
    },play(){
      free=false;setManual(false);
      if(auto){stop();return}
      if(p>.995)seek(0);
      auto=true;last=performance.now();setPlaying(true);request();
    }};
    function scroll(){
      if(!auto){
        const next=Math.max(0,Math.min(1,scrollY/length()));
        if(next<.75)manualRinse=false;
        if(free){target=.229;request();return}
        if(next<.002||(!manualRinse&&next>=.92))film?.reset();
        target=next;request();
      }
    }
    function size(){
      const ratio=Math.min(2,devicePixelRatio,1920/Math.max(innerWidth,innerHeight));
      canvas.width=Math.round(canvas.clientWidth*ratio);
      canvas.height=Math.round(canvas.clientHeight*ratio);
      scroll();request();
    }
    function mode(){stop();setReduced(motion.matches);request()}
    function move(e:PointerEvent){
      if(!film)return;
      if(e.pointerId===drag)film.touch(e.clientX,e.clientY);
      else if(e.pointerType==='mouse'&&!motion.matches)tilt=e.clientX/innerWidth-.5;
      request();
    }
    function down(e:PointerEvent){
      if(!film||p>=(v2?.754:.86)||!e.isPrimary||e.button!==0)return;
      drag=e.pointerId;canvas.setPointerCapture(drag);move(e);
    }
    function up(){drag=-1;film?.release();request()}
    const observer=new ResizeObserver(size);
    observer.observe(canvas);
    mode();size();
    loadFilm(v3).then(images=>{
      if(!active)return;
      film=wheelFilm(canvas,images,v2);request();
    }).catch(()=>{if(active)setError(true)});
    motion.addEventListener('change',mode);
    window.addEventListener('scroll',scroll,{passive:true});
    const events=["wheel","keydown"];
    canvas.addEventListener("pointerdown",stop);
    for(const type of events)window.addEventListener(type,stop,{capture:true,passive:true});
    canvas.addEventListener('pointerdown',down);
    canvas.addEventListener('pointermove',move);
    canvas.addEventListener('lostpointercapture',up);
    return ()=>{
      audio.current?.close();audio.current=null;
      active=false;cancelAnimationFrame(frame);observer.disconnect();
      motion.removeEventListener('change',mode);
      window.removeEventListener('scroll',scroll);
      for(const type of events)window.removeEventListener(type,stop,true);
      canvas.removeEventListener("pointerdown",stop);canvas.removeEventListener("pointerdown",down);
      canvas.removeEventListener('pointermove',move);
      canvas.removeEventListener('lostpointercapture',up);
    };
  },[chapters,v2,v3]);
  const chapter=chapters[index];
  const seek=(p:number)=>controls.current.seek(p);
  return <main className={s.track} data-v2={v2||undefined} data-v3={v3||undefined} ref={track}>
    <section className={s.frame} aria-label="Wheel detailing film">
      <canvas ref={stage} className={s.stage} style={{touchAction:manual?'none':undefined,cursor:index===4||(v2&&index===3)?'default':'crosshair'}} aria-label="Interactive alloy wheel. Scroll through cleaning stages or drag sideways to clean a spot."/>
      <div className={s.shade}/>
      <header className={s.header}>
        <a className={s.logo} href="/" aria-label="Rally Auto Care home">RALLY<small>AUTO CARE</small></a>
        {v2&&<button className={s.scrub} aria-pressed={manual} onClick={()=>controls.current.scrub()}><MoveHorizontal size={16}/>{manual?'Resume film':'Free scrub'}</button>}
        <a className={s.book} href="/book">Book now <ArrowUpRight size={17}/></a>
      </header>
      <div className={s.story} key={index}>
        <div className={s.kicker}>Wheel detail {v3?"Ⅲ":v2?"Ⅱ":""} <i/> 0{index+1} / 05</div>
        <h1>{manual?"Your":chapter.title[0]} <br/>{manual?"turn":chapter.title[1]}<em>.</em></h1>
        <p>{error?'Film unavailable. Refresh to retry.':manual?'Drag anywhere on the wheel. Watch the dirty foam run down the spokes.':chapter.copy}</p>
        <button onClick={()=>seek(manual?1:chapters[index+1]?.at??0)} className={s.next}>
          {index===4?<RotateCcw size={17}/>:index===2?<MoveHorizontal size={18}/>:<ArrowDown size={18}/>}
          {manual?'Rinse wheel':index===4?'Start over':index===0?'Scroll to clean':index===2?'Continue to rinse':'Next stage'}
        </button>
      </div>
      <footer className={s.footer}>
        {!reduced&&<button className={s.play} aria-label={playing?'Pause film':'Play film'} onClick={()=>{controls.current.play()}}>
          {playing?<Pause size={17} fill="currentColor"/>:<Play size={16} fill="currentColor"/>}
        </button>}
        {v3&&<button className={s.sound} onClick={toggleSound} aria-label={sound?'Mute effects':'Enable sound effects'} aria-pressed={sound}>{sound?<Volume2 size={18}/>:<VolumeX size={18}/>}</button>}
        <div className={s.timeline}>
          <input ref={slider} aria-label="Film position" type="range" defaultValue="0" min="0" max="1000" onChange={e=>seek(+e.currentTarget.value/1000)}/>
          <nav aria-label="Wheel cleaning stages">{chapters.map((item,i)=><button key={item.name} aria-current={i===index?'step':undefined} onClick={()=>seek(item.at)}>{item.name}</button>)}</nav>
        </div>
        <span className={s.note}>AI imagery<br/><a href={v3?'/wheel/v2':'/wheel/v3'}>{v3?'View V2':'View V3'} ↗</a>{v2&&!v3&&<> · <a href="/wheel">V1</a></>}</span>
      </footer>
    </section>
  </main>
}
