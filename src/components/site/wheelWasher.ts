const {sin,cos,PI,hypot,min,max}=Math;
const clamp=(n:number)=>min(1,max(0,n));
const ease=(x:number)=>{const k=clamp(x);return k*k*(3-2*k)};

// Sweep in alternating passes. The mask and the spray share the same impact point.
export function hit(f:number){
  const step=clamp(f)*5;
  const row=min(4,Math.floor(step)),u=step-row;
  return {
    x:.5-.465*cos(step*PI),
    y:.096+.2*row+.1*(ease((u-.79)/.21)+ease(u/.21)-1)+.012*sin(step*8)
  };
}

export function washer(gun:HTMLImageElement,clean:HTMLImageElement){
  const layer=document.createElement('canvas');
  layer.width=layer.height=1024;
  const ctx=layer.getContext('2d')!;
  ctx.scale(1024,1024);
  let cursor=-1,seed=8501;
  const random=()=> (seed=seed*16807%2147483647)/2147483647;
  const rain=Array.from({length:940},()=>[random(),random(),random(),random()]);
  const footprint=document.createElement('canvas');
  footprint.width=footprint.height=256;
  const paint=footprint.getContext('2d')!;
  const splash=paint.createRadialGradient(128,128,0,128,128,128);
  splash.addColorStop(0,'white');splash.addColorStop(.74,'#ffffffee');
  splash.addColorStop(.91,'#ffffff42');splash.addColorStop(1,'#fff0');
  paint.fillStyle=splash;paint.fillRect(0,0,256,256);
  for(let i=0;i<300;i++){
    const a=random()*2*PI;
    paint.fillStyle='#ffffff5a';paint.beginPath();
    paint.arc(128+121*cos(a),128+121*sin(a),1+random()*5,0,2*PI);paint.fill();
  }
  function wash(c:CanvasRenderingContext2D,f:number){
    if(f<=0)return;
    if(f>=1){c.drawImage(clean,0,0,1,1);return}
    const end=Math.floor(f*690);
    if(cursor>end){ctx.clearRect(0,0,1,1);cursor=-1}
    if(end>cursor){
      for(let i=cursor+1;i<=end;i++){
        const {x,y}=hit(i/690);
        ctx.save();ctx.translate(x,y);ctx.rotate(.11*sin(i*.1));
        ctx.drawImage(footprint,-.088,-.157,.176,.314);ctx.restore();
      }
      ctx.globalCompositeOperation='source-in';ctx.drawImage(clean,0,0,1,1);
      ctx.globalCompositeOperation='source-over';
      cursor=end;
    }
    c.drawImage(layer,0,0,1,1);
  }
  function spray(c:CanvasRenderingContext2D,f:number,enter:number,time:number){
    if(enter<=0)return;
    const {x,y}=hit(f);
    // The wrist stays on the operator's side as the gun pitches into the wheel.
    const nx=.551+.49*x+.59*(1-enter);
    const ny=.19+.52*y+.013*sin(f*22)+.22*(1-enter);
    const length=hypot(nx-x,ny-y);
    const angle=Math.atan2(ny-y,nx-x);
    const power=ease(f*33)*ease((1-f)*35);
    c.save();c.translate(nx,ny);c.rotate(angle);
    if(power>0){
      c.save();c.globalCompositeOperation='screen';
      c.globalAlpha=power;
      const mist=c.createRadialGradient(-length,0,0,-length,0,.204);
      mist.addColorStop(0,'#e9f9ffdd');mist.addColorStop(.3,'#d3ecff77');mist.addColorStop(1,'#bcdaff00');
      c.fillStyle=mist;c.fillRect(-length-.21,-.21,.42,.42);
      for(let i=0;i<16;i++){
        const age=(time*1.75+i*.37)%1;
        const mx=-length+age*.135*cos(29*i), my=age*.17*sin(19*i);
        const radius=.026+.095*age;
        const haze=c.createRadialGradient(mx,my,0,mx,my,radius);
        haze.addColorStop(0,'rgba(224,242,255,'+(.35*(1-age))+')');haze.addColorStop(1,'#d8edff00');
        c.fillStyle=haze;c.fillRect(mx-radius,my-radius,radius*2,radius*2);
      }
      const water=c.createLinearGradient(0,0,-length,0);
      water.addColorStop(0,'#e6fbfff5');water.addColorStop(.36,'#bcdefd60');water.addColorStop(1,'#d0e9ff10');
      c.fillStyle=water;c.beginPath();c.moveTo(.005,-.003);c.lineTo(-length,-.118);
      c.lineTo(-length,.118);c.lineTo(.005,.003);c.fill();
      c.lineCap='round';
      for(const [a,b,d,s] of rain){
        const k=(time*(3+3*s)+b)%1;
        if(a<.46){
          const spread=(d-.5)*.242;
          const tail=max(0,k-.022-.095*s);
          c.strokeStyle='rgba(219,241,255,'+(.06+.47*s*s)+')';
          c.lineWidth=.00048+.00195*s;
          c.beginPath();c.moveTo(-length*tail,spread*tail);c.lineTo(-length*k,spread*k+.005*sin(57*b+time*26)*k);c.stroke();
        }else{
          const u=(time*(1.5+1.2*d)+b)%1;
          if(b<.24){
            const dist=s*.97;
            c.fillStyle='rgba(231,247,255,'+(.14+.42*u)+')';
            c.beginPath();c.arc(-length*dist,(d-.5)*.235*dist+.003*sin(time*43+a*13),.0004+u*.0025,0,2*PI);c.fill();
          }
          const travel=(.04+.295*s)*u;
          const dir=a*11.62;
          const fx=-length+cos(dir)*travel,fy=(d-.5)*.19+sin(dir)*travel+.084*u*u;
          c.fillStyle='rgba(224,242,255,'+((1-u)*.89)+')';
          c.beginPath();c.ellipse(fx,fy,.0006+.004*s*s,.00045+.0016*s,dir,0,2*PI);c.fill();
        }
      }
      c.restore();
    }
    c.globalAlpha=enter;
    // Hose continues down from the quick connector, behind the hand.
    c.beginPath();c.moveTo(.391,.241);c.bezierCurveTo(.52,.54,.42,.63,.8,1.6);
    c.strokeStyle='#101318';c.lineWidth=.029;c.stroke();
    c.strokeStyle='#343940';c.lineWidth=.004;c.stroke();
    c.drawImage(gun,-.011,-.079,1.065,.355);
    c.restore();
  }
  return {wash,spray};
}
