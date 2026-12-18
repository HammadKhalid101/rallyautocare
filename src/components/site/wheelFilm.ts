import { washer,hit } from './wheelWasher';
import { brushPass,route } from './wheelBrush';
const {sin,cos,PI, min,max}=Math;
const clamp=(x:number)=>min(1,max(x,0));
const smooth=(x:number)=>x*x*(3-2*x);
const ramp=(a:number,b:number,p:number)=>smooth(clamp((p-a)/(b-a)));
const tau=2*PI;
export type Point={x:number;y:number};

export async function loadFilm(v3=false){
  return Promise.all(['dust','foam','clean','brush',...(v3?['grip','gun']:[])].map(async name=>{
    const img=new Image();
    img.src='/wheel/'+name+'.webp';
    await img.decode();
    return img;
  }));
}

// All geometry is in wheel coordinates. The camera and pointer share this transform.
export function wheelFilm(canvas:HTMLCanvasElement,[dust,foam,clean,brush,grip,gun]:HTMLImageElement[],v2=false){
  const pass=v2?brushPass(brush,clean,foam,grip):null;
  const jet=gun?washer(gun,clean):null;
  let flowing=false;
  const c=canvas.getContext('2d',{alpha:false})!;
  const scratch=document.createElement('canvas');
  scratch.width=scratch.height=1024;
  const ink=scratch.getContext('2d')!;
  let seed=42;
  const random=()=> (seed=(seed*16807)%2147483647)/2147483647;
  const drops=Array.from({length:1100},()=>[random(),random(),random(),random()]);
  let camera=new DOMMatrix();
  let tip:Point|null=null,painted=false;
  function touch(clientX:number,clientY:number){
    const rect=canvas.getBoundingClientRect();
    const point=camera.inverse().transformPoint(new DOMPoint(
      (clientX-rect.left)*canvas.width/rect.width,(clientY-rect.top)*canvas.height/rect.height));
    if(pass){pass.touch(point);return}
    ink.save();
    ink.scale(1024,1024);
    ink.lineWidth=.092;
    ink.shadowBlur=10;
    ink.shadowColor='black';
    ink.lineCap='round';
    ink.beginPath();
    ink.moveTo(tip?.x??point.x,tip?.y??point.y);
    ink.lineTo(point.x+.0001,point.y);
    ink.stroke();
    ink.shadowBlur=0;
    for(let i=0;i<36;i++){
      const a=i*2.4;
      ink.beginPath();
      ink.arc(point.x+.045*cos(a),point.y+.045*sin(a),.004+.006*(1+sin(4*i)),0,tau);
      ink.fill();
    }
    ink.restore();
    tip=point;painted=true;
  }
  function reset(){pass?.reset();tip=null;painted=false;ink.clearRect(0,0,1024,1024)}
  // Follow the fork of the upper right spoke, working back towards the lug recess.
  function path(t:number){
    const u=clamp(t+.056*sin(t*31));
    return {x:.89-.29*u+.017*sin(t*65),y:.285+.168*u+.026*sin(t*35)};
  }
  function draw(p:number,reduced:boolean,tilt:number,wide=0,manualRinse=false){
    const w=canvas.width,h=canvas.height,phone=w/h<.94;
    const push=reduced?0:ramp(.14,.39,p)-ramp(.54,.77,p);
    const pull=reduced?1:ramp(.74,.98,p);
    const lap=manualRinse?0:clamp((p-.265)/.465);
    const rinse=clamp((p-.773)/.156);
    const aim=hit(rinse);
    const rig=jet&&!reduced?(ramp(.745,.782,p)-ramp(.924,.963,p)):0;
    const lens=jet&&!reduced?(ramp(.679,.77,p)-ramp(.92,.992,p)):0;
    flowing=!!rig&&rinse>0&&rinse<1;
    const angle=-.48+tau*min(1,lap/.285);
    const follow=manualRinse||(jet&&reduced)?0:(ramp(.11,.25,p)-ramp(.387,.506,p))*(1-wide);
    const reveal=ramp(.68,.96,p);
    const full=phone?min(w*1.025,h*.56):min(w*.616,h*.94);
    const wideScale=full*(1+.14*(1-reveal)+(jet?.63:.81)*follow);
    const scale=v2?(reduced?full:wideScale*(1-wide)+full*wide):(phone?w*1.18:Math.min(w*.86,h*1.32))*(1+1.13*push-.23*pull);
    const t=clamp((p-.31)/.29);
    const pos=path(t);
    c.setTransform(1,0,0,1,0,0);
    c.fillStyle='#060709';c.fillRect(0,0,w,h);
    if(v2){
      const frameX=phone?.5:.677;
      const offset=lens*(phone?.112:.087);
      c.translate(w*(frameX-offset),h*(phone?.398:.485));
      if(jet){
        c.translate(-scale*(aim.x-.5)*lens*(phone?.343:.21),-scale*(aim.y-.5)*lens*.18);
        const side=(ramp(.37,.476,p)-ramp(.696,.747,p))*(1-wide)*(reduced?0:1);
        const wrist=(route(lap-.016).x+route(lap+.016).x+route(lap).x)/3;
        c.translate(-scale*side*(.054+max(0,wrist-.5)*(phone?.63:.39)),0);
        c.translate(-scale*(phone?.116:.105)*follow,0);
      }
      c.rotate(reduced?0:(-.031*(1-reveal)+.06*follow+tilt*.012));
      c.scale(scale,scale);
      c.translate(-.5-follow*(.322*cos(angle))+tilt*.006,-.49-follow*(.322*sin(angle)));
    }else{
    c.translate(w*(phone?.5:.705),h*(phone?.455:.49));
    c.rotate(reduced?0:(-.052*(1-pull)+.104*push+tilt*.009));
    c.scale(scale,scale);
    c.translate(-.5-push*(pos.x-.5)*.88+tilt*.009,-.49-push*(pos.y-.49)*.88);
    }
    camera=c.getTransform();
    c.drawImage(dust,0,0,1,1);
    // A ragged wet edge. Downward lobes grow into rivulets between jets.
    function wash(image:HTMLImageElement,f:number,rinse:boolean){
      if(f<=0)return;
      if(f>=1){c.drawImage(image,0,0,1,1);return}
      const head=f*1.44-.22;
      const edge=(x:number)=>head+.09*(x-.5)+.032*sin(x*11+f*14)+.019*sin(x*33-f*5);
      c.save();c.beginPath();c.moveTo(0,0);
      for(let i=0;i<=650;i++){
        const x=i/650;
        c.lineTo(x,edge(x)+.007*sin(i*3)+.014*sin(i*.27)+.057*Math.pow(.5+.5*cos(i*.152),16));
      }
      c.lineTo(1,0);c.closePath();c.clip();c.drawImage(image,0,0,1,1);c.restore();
      c.save();
      c.globalCompositeOperation='screen';
      const jetX=.5+.39*sin(f*13);
      const jetY=edge(jetX);
      const mist=c.createRadialGradient(jetX,jetY,0,jetX,jetY,.25);
      mist.addColorStop(0,'#f5fcfff2');mist.addColorStop(.22,'#daeeff69');mist.addColorStop(1,'#bee2ff00');
      c.fillStyle=mist;c.fillRect(0,0,1,1);
      for(const [a,b,d,s] of drops){
        const life=(b+f*6)%1;
        const x=a+.035*life*sin(s*25);
        const y=edge(x)+life*(d-.45)*.25+.03*life*life;
        c.fillStyle='rgba(232,244,255,'+(1-life)*.88+')';
        c.beginPath();c.arc(x,y,.0004+s*s*(rinse?.0021:.004),0,tau);c.fill();
        if(a<.32){
          const dx=jetX+.95*life,dy=jetY-.47*life+(s-.5)*(.035+life*.25);
          c.strokeStyle=c.fillStyle;c.lineWidth=.0003+d*.0012;
          c.beginPath();c.moveTo(dx,dy);c.lineTo(dx+.065,dy-.031+(s-.5)*.02);c.stroke();
        }
      }
      c.restore();
    }
    wash(foam,v2?ramp(.04,.228,p):ramp(.07,.315,p),false);
    const pressure=manualRinse?0:(ramp(.217,.266,p)-ramp(.73,jet?.755:.777,p))*(1-wide);
    if(pass){
      pass.wake(c,lap,performance.now()/1000,reduced);
    }else{
    if(p>.31&&p<.87){
      c.save();c.beginPath();
      for(let i=0;i<=t*170;i++){
        const {x,y}=path(i/170);
        const r=(.033+.009*sin(i*43))*ramp(0,.055,t);
        c.moveTo(x+r,y);c.arc(x,y,r,0,tau);
      }
      c.clip();c.globalAlpha=.81*ramp(0,.08,t);c.drawImage(clean,0,0,1,1);c.restore();
    }
    if(painted&&p<.86){
      ink.globalCompositeOperation='source-in';
      ink.drawImage(clean,0,0,1024,1024);
      ink.globalCompositeOperation='source-over';
      c.drawImage(scratch,0,0,1,1);
    }
    }
    if(jet)jet.wash(c,rinse);
    else wash(clean,v2?ramp(.76,.916,p):ramp(.613,.87,p),true);
    if(p>.12&&p<.93){
      c.save();
      c.globalAlpha=(ramp(.12,.32,p)-ramp(.77,.93,p))*.78;
      for(const [x,b,s,d] of drops.slice(0,180)){
        const y=(b+p*(.28+1.6*s))%1;
        if(Math.hypot(x-.5,y-.49)>.45)continue;
        const r=.0006+.003*d*d;
        c.beginPath();c.ellipse(x,y,r,r*(1+s),0,0,tau);
        c.fillStyle='#10223360';c.fill();c.strokeStyle='#ffffffa0';c.lineWidth=.00055;c.stroke();
        c.fillStyle='white';c.beginPath();c.arc(x-r*.33,y-r*.6,r*.31,0,tau);c.fill();
      }
      c.restore();
    }
    const edge=c.createRadialGradient(.5,.5,.438,.5,.5,.5);
    edge.addColorStop(0,'#06070900');edge.addColorStop(.46,'#0607092b');edge.addColorStop(1,'#060709');
    c.fillStyle=edge;c.fillRect(-.01,-.01,1.02,1.02);
    if(pass){
      pass.render(c,lap,pressure,reduced);
    }else{
    const contact=ramp(.265,.305,p)-ramp(.565,.625,p);
    if((contact>0||tip)&&p<.86){
      c.save();
      const hand=tip??pos;
      const entry=tip?0:1-contact;
      c.translate(hand.x+entry*.34,hand.y+entry*.13);
      c.rotate(.39+.18*sin(t*31)-.32*t);
      c.globalAlpha=1-entry;
      const shade=c.createRadialGradient(.04,.02,0,.04,.02,.125);
      shade.addColorStop(0,'#000d');shade.addColorStop(1,'#0000');
      c.fillStyle=shade;c.fillRect(-.1,-.11,.3,.3);
      c.drawImage(brush,-.036,-.085,.51+.014*sin(t*67),.17);
      c.restore();
    }
    }
    jet?.spray(c,rinse,rig,performance.now()/1000);
    if(p>(jet?.923:.83)&&!reduced){
      c.save();c.beginPath();c.arc(.5,.5,.45,0,tau);c.clip();c.globalCompositeOperation='screen';
      const x=-.35+1.85*ramp(jet?.923:.83,1,p)+tilt*.2;
      const light=c.createLinearGradient(x-.13,0,x+.13,.066);
      light.addColorStop(0,'#ceeaff00');light.addColorStop(.5,'#e7f6ff55');light.addColorStop(1,'#ceeaff00');
      c.fillStyle=light;c.fillRect(0,0,1,1);c.restore();
    }
  }
  return {draw,touch,reset,moving:()=>flowing||!!pass?.moving(),release(){pass?.release();tip=null}};
}
