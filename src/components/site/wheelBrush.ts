import type { Point } from './wheelFilm';

const {sin,cos,PI,hypot,min,max}=Math;
const tau=PI*2;
const limit=(n:number)=>min(1,max(0,n));
function ease(x:number){const u=limit(x);return u*u*(3-2*u)}
const polar=(a:number,r:number)=>({x:.5+cos(a)*r,y:.49+sin(a)*r});

// A lap of the lip, five passes down and back along the split spokes,
// then a smaller circle through the lug pockets and the centre cap.
export function route(t:number){
  const u=limit(t);
  const a=-.48;
  const wave=u*tau*32;
  if(u<.285){
    const k=u/.285;
    return polar(a+tau*k+.034*sin(wave),.432+.015*sin(wave*1.3));
  }
  if(u<.895){
    const k=(u-.285)/.61*5, i=Math.floor(k),f=k-i;
    const angle=i*tau/5-.314;
    const r=.433-.342*Math.pow(sin(PI*f),2);
    const sweep=-.166+.33*ease((f-.36)/.29)+(tau/5-.33)*ease((f-.82)/.18);
    return polar(angle+sweep+.045*sin(wave*1.7),r+.024*sin(wave));
  }
  const f=(u-.895)/.105;
  return polar(a+tau*1.35*f*f,.433-.33*ease(f*3.7)-.1*ease((f-.75)*4));
}

export function brushPass(brush:HTMLImageElement,clean:HTMLImageElement,foam:HTMLImageElement,grip?:HTMLImageElement){
  function surface(n:number){
    const el=document.createElement('canvas');el.width=el.height=n;
    return el.getContext('2d')!;
  }
  const bed=surface(1024),manual=surface(1024),stamp=surface(128);
  let seed=337;
  const random=()=> (seed=seed*16807%2147483647)/2147483647;
  // Irregular wet brush footprint, with a translucent fringe of bubbles.
  const soap=stamp.createRadialGradient(64,64,0,64,64,63);
  soap.addColorStop(0,'#422918d9');soap.addColorStop(.62,'#8965479c');
  soap.addColorStop(.78,'#cbb19160');soap.addColorStop(1,'#fff0');
  stamp.fillStyle=soap;stamp.fillRect(0,0,128,128);
  for(let i=0;i<250;i++){
    const a=random()*tau,r=22+random()*39,x=64+r*cos(a),y=64+r*sin(a);
    stamp.beginPath();stamp.arc(x,y,.4+random()**3*3,0,tau);
    stamp.strokeStyle='#57362885';stamp.stroke();
    stamp.fillStyle='#fff9ef66';stamp.fill();
    stamp.fillStyle='#fff9';stamp.fillRect(x-1,y-1,1.3,1.3);
  }
  // Preserve photographic microtexture underneath the brown lather.
  const slurry=surface(1024);
  slurry.drawImage(foam,0,0,1024,1024);
  slurry.globalCompositeOperation='multiply';slurry.fillStyle='#aa8261';slurry.fillRect(0,0,1024,1024);
  slurry.globalCompositeOperation='source-over';slurry.globalAlpha=.37;
  slurry.drawImage(clean,0,0,1024,1024);
  // Pinprick highlights and dirty suds collect in islands, leaving clear streaks.
  slurry.globalAlpha=1;
  for(let i=0;i<1550;i++){
    const x=random()*1024,y=random()*1024;
    for(let j=0;j<12;j++){
      const px=x+(random()-.5)*28,py=y+(random()-.5)*15;
      const radius=.3+random()**4*3;
      slurry.beginPath();slurry.arc(px,py,radius,0,tau);
      slurry.fillStyle='#e2c69e30';slurry.fill();
      slurry.strokeStyle='#36282152';slurry.lineWidth=.45;slurry.stroke();
      slurry.fillStyle='#fffa';slurry.fillRect(px-radius*.48,py-radius*.5,radius*.65,.8);
    }
  }
  function dab(layer:CanvasRenderingContext2D,q:Point,r:number){
    const x=q.x*1024,y=q.y*1024;
    layer.save();layer.translate(x,y);layer.rotate(sin(x+y));
    layer.globalAlpha=.49;layer.drawImage(stamp.canvas,-r,-r,r*2,r*2);layer.restore();
  }
  const film=surface(1024);
  const path=Array.from({length:1025},(_,i)=>route(i/1024));
  const hairs=Array.from({length:260},()=>[random()*2-1,random(),random(),random()]);
  const runs:{x:number;y:number;born:number;size:number;speed:number}[]=[];
  let next=0,hand:Point|null=null,dx=0,dy=0,previous:Point|null=null;
  let lastStroke=0,oldT=0,travel=0,now=0;
  function drip(q:Point){
    if(hypot(q.x-.5,q.y-.49)>.48)return;
    runs.push({x:q.x+(random()-.5)*.085,y:q.y+random()*.04,born:now,
      size:.002+.005*random()**2,speed:.032+random()*.082});
    if(runs.length>100)runs.shift();
  }
  function touch(q:Point){
    const n=hand?Math.ceil(hypot(q.x-hand.x,q.y-hand.y)*58):1;
    for(let i=1;i<=n;i++){
      const k=i/n;
      dab(manual,hand?{x:hand.x+(q.x-hand.x)*k,y:hand.y+(q.y-hand.y)*k}:q,70);
    }
    if(!hand||now-lastStroke>.038){drip(q);drip(q);lastStroke=now}
    hand=q;
  }
  function wake(c:CanvasRenderingContext2D,t:number,time:number,reduced:boolean){
    now=time;
    const end=Math.floor(t*1024);
    if(next>end+1){bed.clearRect(0,0,1024,1024);next=0;runs.length=0}
    while(next<=end&&t>0){
      dab(bed,path[next],62+7*sin(next*.9));
      if(!reduced&&next%4===0&&next>=end-14)drip(path[next]);
      next++;
    }
    if(hand&&!reduced&&now-lastStroke>.12){drip(hand);lastStroke=now}
    if(t!==oldT){travel=Math.sign(t-oldT);oldT=t}
    film.clearRect(0,0,1024,1024);
    film.drawImage(bed.canvas,0,0);film.drawImage(manual.canvas,0,0);
    film.globalCompositeOperation='source-in';
    film.drawImage(slurry.canvas,0,0);film.globalCompositeOperation='source-over';
    c.save();c.beginPath();c.arc(.5,.49,.472,0,tau);c.clip();
    c.drawImage(film.canvas,0,0,1,1);
    c.globalAlpha=.14;c.drawImage(bed.canvas,0,0,1,1);c.drawImage(manual.canvas,0,0,1,1);
    c.restore();
    while(runs.length&&now-runs[0].born>2.8)runs.shift();
    if(reduced){runs.length=0;return}
    c.save();c.lineCap='round';
    for(const {x,y,born,size:r,speed} of runs){
      const age=now-born,h=speed*age**1.6;
      if(age<0||y+h>1||h<.001)continue;
      const u=x+.006*sin(h*33+x*47),v=y+h;
      c.globalAlpha=(1-ease((age-1.5)/1.3))*.92;
      const grad=c.createLinearGradient(x,y,x,v);
      grad.addColorStop(0,'#95734e00');grad.addColorStop(.74,'#97704bba');grad.addColorStop(1,'#593b27ed');
      c.strokeStyle=grad;c.lineWidth=r*1.22;
      c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x,y+h*.43,u,v-h*.32,u,v);c.stroke();
      c.strokeStyle='#f9dfc290';c.lineWidth=r*.22;
      c.beginPath();c.moveTo(u-r*.4,v-h*.17);c.lineTo(u-r*.4,v);c.stroke();
      c.fillStyle='#846347';c.beginPath();c.ellipse(u,v,r,r*1.65,0,0,tau);c.fill();
      c.strokeStyle='#fff6e48c';c.lineWidth=r*.28;c.stroke();
      c.fillStyle='#ead7bcbe';
      for(let j=0;j<5;j++){
        c.beginPath();c.arc(u+r*cos(j*4)*.9,v-r*(j*.58+.6),r*(.21+.19*sin(x*78+j)),0,tau);c.fill();
      }
      c.fillStyle='#ffffffe0';c.beginPath();c.arc(u-r*.35,v-r*.52,r*.32,0,tau);c.fill();
    }
    c.restore();
  }

  function render(c:CanvasRenderingContext2D,t:number,contact:number,reduced:boolean){
    const q=hand??route(t);
    const force=hand?1:contact;
    if(force<=0){previous=null;return}
    const last=previous??q;
    const vx=q.x-last.x,vy=q.y-last.y;
    const speed=hypot(vx,vy);
    if(speed>.00001){
      const damping=min(1,.029/speed);
      dx=dx*.47+vx*damping*.53;dy=dy*.47+vy*damping*.53;
    }else{dx*=.86;dy*=.86}
    previous=q;
    // Tilt at the ferrule. Tips lag tangent to the stroke and fan out
    // on the raised portions of the wheel.
    const a=Math.atan2(q.y-.49,q.x-.5),r=hypot(q.x-.5,q.y-.49);
    const ridge=max(ease((r-.38)*19),ease((.2-r)*20),Math.abs(cos(5*a))**4);
    const pressure=force*(.56+.33*ridge+.11*sin(t*236));
    const angle=grip?.16+.63*(.49-q.y)+.055*sin(32*t)+dy*2:.29+.43*(.49-q.y)+.13*sin(37*t)+dy*4;
    const lag=reduced?0:-(dy*cos(angle)-dx*sin(angle))*1.65+.008*travel*sin(t*190);
    c.save();c.translate(q.x+(1-force)*.55,q.y+(1-force)*.16);c.rotate(angle);
    c.globalAlpha=force;
    const shade=c.createRadialGradient(.033,.023,0,.033,.023,.115);
    shade.addColorStop(0,'#0a0502ef');shade.addColorStop(1,'#0000');
    c.fillStyle=shade;c.fillRect(-.09,-.1,.25,.25);
    if(grip){
      // One continuous grip from the ferrule to the sleeve. Only the tuft yields.
      const base=.084-.029*pressure;
      const flex=lag*.64;
      const shadow=c.createRadialGradient(.19,.032,.02,.19,.032,.23);
      shadow.addColorStop(0,'#030303b0');shadow.addColorStop(1,'#03030300');
      c.fillStyle=shadow;c.fillRect(-.05,-.205,.48,.48);
      const split=256;
      const start=-.035;
      for(let i=0;i<64;i++){
        const u=i/64,b=(1-u)**2;
        const h=.304*(1+.43*b*pressure);
        const bend=flex*b+.013*pressure*sin(u*PI);
        c.drawImage(grip,i*4,0,5,724,start+(base-start)*u,bend-h*.505,(base-start)/64+.00075,h);
      }
      c.drawImage(grip,split,0,1660,724,base,-.1535,.697,.304);
      // Foreshortening at the cuff keeps the operator outside the crop.
      c.drawImage(grip,1915,0,257,724,base+.696,-.1535,.49,.304);
      for(const [k,l,m,n] of hairs.slice(0,105)){
        c.strokeStyle=m<.55?'#51361d88':'#f9dba780';c.lineWidth=.00052;
        c.beginPath();c.moveTo(base,k*.029);
        c.bezierCurveTo(.022,k*.033,-.008,.04*k+pressure*.01,
          -.025-.009*l+.007*k*k,.044*k*(1+.31*pressure)+flex+.004*(n-.5));
        c.stroke();
      }
      c.restore();return;
    }
    const length=.122-.026*pressure,base=length-.035;
    const split=Math.floor(brush.width*.245);
    // Separate sections along the length of the tuft curve toward the contact patch.
    const strips=60;
    for(let j=0;j<strips;j++){
      const u=j/strips,b=(1-u)**2;
      const half=.082*(1+b*pressure*.21);
      const bend=b*lag+.013*pressure*sin(u*PI);
      c.drawImage(brush,j*split/strips,0,split/strips+1,brush.height,
        -.035+length*u,bend-half,length/strips+.00066,half*2);
    }
    c.drawImage(brush,split,0,brush.width-split,brush.height,base,-.082,.43,.164);
    for(const [k,l,m,n] of hairs){
      const x=-.019-.029*l+.022*k*k+.006*sin(35*k),y=.073*k*(1+.22*pressure)+lag+.008*(n-.5);
      c.strokeStyle=m<.26?'#fce9ba73':m<.67?'#28170d8a':'#a97e5044';
      c.lineWidth=.00018+.00043*n;c.beginPath();c.moveTo(base+.001,k*.031);
      c.bezierCurveTo(base-.034,.029*k,x+.026,.076*k+pressure*.018,x,y);
      c.stroke();
      if(n>.84){
        c.fillStyle=m>.5?'#fff9':'#d1b291b0';c.beginPath();c.arc(x,y,.0006+l*.0017,0,tau);c.fill();
      }
    }
    c.restore();
  }
  return {touch,wake,render,release(){hand=null},moving:()=>!!runs.length||!!hand,
    reset(){hand=null;runs.length=0;manual.clearRect(0,0,1024,1024);previous=null;dx=dy=0}};
}
