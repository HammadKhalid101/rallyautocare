// Longitudinal stations in metres: bonnet/belt height, roof height, half-width.
const stations = [
  [-2.4,.58,.58,.72], [-2.31,.70,.70,.89], [-2.1,.78,.78,.98],
  [-1.55,.87,.87,1], [-1.06,.88,.88,.96], [-.28,.91,1.33,.94],
  [.12,.93,1.39,.94], [.63,.96,1.36,.96], [1.48,1,1.04,1.02],
  [1.8,.97,.97,1], [2.26,.94,.94,.94], [2.36,.87,.87,.84],
];
type Point = [number, number, number];
const {sin, cos, PI, abs, exp, max, min, sqrt} = Math;
const wheel = 1.52;
const count = 100;
const slices = Array.from({length:count+1}, (_,i) => {
  const x = -2.4 + 4.76*i/count;
  const k = stations.findIndex((s,j) => j>0 && s[0]>=x-1e-6);
  const a = stations[k-1], b = stations[k];
  const [,belt,roof,w] = a.map((n,j) => n+(b[j]-n)*(x-a[0])/(b[0]-a[0]));
  const fender = exp(-(((abs(x)-wheel)/.42)**2));
  const cabin = min(1,(roof-belt)*5);
  const bottom = .15 + (abs(abs(x)-wheel)<.455 ? .22+sqrt(.455**2-(abs(x)-wheel)**2) : 0);
  const side:Point[] = [
    [x,bottom,w*.94],[x,max(bottom,.23),w],[x,max(bottom,.48),w*.975],
    [x,max(bottom,belt-.14),w],[x,belt-.045+.08*fender,w*.99],
    [x,belt+.05*fender,w*.89],[x,belt+.035*fender,w*.81],
    [x,roof-.026*cabin,w*(.62-.024*cabin)],[x,roof+.01,w*.52],[x,roof+.026,w*.31]
  ];
  return [...side,[x,roof+.035,0] as Point,...side.slice().reverse().map(([u,v,z]):Point=>[u,v,-z])];
});

export function drawCoupe(c:CanvasRenderingContext2D, t:number) {
  c.clearRect(0,0,1200,840);
  const angle=.68+.49*sin(2*PI*t/3), tilt=.31+.13*sin(2*PI*t/3-.9);
  const ca=cos(angle), sa=sin(angle), ct=cos(tilt), st=sin(tilt);
  const sweep = 1-abs(1-2*(t%1));
  const scan = -2.4+4.76*sweep;
  function project([x,y,z]:Point) {
    const d=z*ca-x*sa, scale=191/(1-(d*ct+(y-.7)*st)/14);
    return [600+(x*ca+z*sa)*scale,392+(d*st-(y-.7)*ct)*scale];
  }
  function path(points:Point[],stroke:string,width=1,fill?:string) {
    c.beginPath();
    for(const p of points) { const [x,y]=project(p); c.lineTo(x,y); }
    if(fill){ c.closePath(); c.fillStyle=fill; c.fill(); }
    c.lineWidth=width; c.strokeStyle=stroke; c.stroke();
  }
  c.save();
  c.beginPath(); c.rect(0,0,1200,840); c.clip();
  for(let i=-12;i<=12;i++){
    const d=i*.45;
    path([[d,0,-5],[d,0,5]],'#ffffff10');
    path([[-5,0,d],[5,0,d]],'#ffffff10');
  }
  for(const r of [2.95,3.05]){
    c.setLineDash(r>3?[2,12]:[]);
    path(Array.from({length:181},(_,i):Point=>[r*cos(i*PI/90),0,r*sin(i*PI/90)]),'#e781864a',2);
  }
  c.setLineDash([]);
  const light=c.createRadialGradient(600,500,10,600,500,520);
  light.addColorStop(0,'#ff1f2c88'); light.addColorStop(1,'#fc111100');
  c.fillStyle=light; c.fillRect(0,0,1200,840);
  function rim(x:number,z:number,r:number):Point[] {
    return Array.from({length:65},(_,i)=>[x+r*cos(i*PI/32),.39+r*sin(i*PI/32),z]);
  }
  for(const x of [-wheel,wheel]) path(rim(x,-.84,.392),'#535056',2,'#09090b');
  // Draw transverse sections back to front so the body occludes the far side.
  for(let i=count;i>=0;i--){
    const section=slices[i], x=section[0][0], dist=abs(x-scan);
    const hot=exp(-dist*dist*18);
    const red=t>=1 || x<scan;
    const ink=red?'#ff404a':'#b9c6cf';
    const glass=x> -1.03 && x<1.44;
    const next=slices[i+1];
    if(next) {
      for(let j=0;j<20;j++){
        const window=glass && (j===6||j===13||((x<-.27||x>.71)&&j>6&&j<13));
        const value=window?8+14*exp(-((x+.7)**2)*14):[12,30,21,43,79,62,40,54,46,40][min(j,19-j)];
        const v=value+hot*(t>=1 && t<2 ? 108 : 45);
        const paint=red&&!window ? `rgb(${v*2.25},${v*.33},${v*.42})` : `rgb(${v},${v+2},${v+8})`;
        path([section[j],section[j+1],next[j+1],next[j]],paint,1.3,paint);
      }
    }
    if(i%2===0) path(section,ink+'54',1.3);
    if(dist<.038) {
      c.shadowColor='#ff2633'; c.shadowBlur=22;
      path(section,'#fff5ea',4);
      c.shadowBlur=0;
    }
  }
  for(const j of [0,1,3,4,5,6,7,9,11]){
    path(slices.map(s=>s[j]),j===4||j===7?'#fff7e9bc':'#eeeef55c',j===4?3:1.5);
  }
  for(const i of [29,45,65,80]) path(slices[i].slice(6,12),'#d9e4edaa',2);
  // Grit lifts ahead of the clay pass. A sealant pass leaves water beading on the hood.
  if(t < 1 || t >= 2){
    const sealed=t>=2;
    const amount=sealed ? sweep : 1-sweep;
    for(let i=0;i<160;i++){
      const index=4+(i*13)%24;
      const [x,y]=project([slices[index][10][0],slices[index][10][1]+.012,.70*sin(i*71.31)]);
      const radius=(1.5+2.8*(1+cos(i*53)))*amount;
      c.beginPath(); c.arc(x,y,radius,0,2*PI);
      c.fillStyle=sealed?'#380408aa':'#ffd6a055'; c.fill();
      if(sealed){
        c.beginPath(); c.arc(x,y,radius,3.5,5.6);
        c.strokeStyle='#ffefdf'; c.lineWidth=radius*.34+.01; c.stroke();
      }
    }
  }
  // Splitter, air intake and paired running lights.
  path(slices[0],'#aaaab0',2,'#17171e');
  path([[-2.41,.21,-.56],[-2.41,.46,-.45],[-2.41,.46,.45],[-2.41,.21,.56]],'#575763',2,'#050508');
  for(const sign of [-1,1]){
    c.shadowColor='#d1edff'; c.shadowBlur=18;
    path([[-2.24,.7,sign*.92],[-2.41,.535,sign*.68],[-2.41,.52,sign*.32]],'#fff',7);
    c.shadowBlur=0;
  }
  for(const x of [-wheel,wheel]){
    for(const [r,color] of [[.41,'#08080a'],[.33,'#27272c'],[.30,'#09090e'],[.235,'#303039']] as const)
      path(rim(x,1.006,r),'#9999a4',2,color);
    for(let j=0;j<14;j++){
      const a=j*PI/7;
      path([[x,.39,1.036],[x+.29*cos(a),.39+.29*sin(a),1.02]],'#a9a9b4',4);
    }
    path(rim(x,1.04,.075),'#fff8',2,'#ce2028');
  }
  const [sx,sy]=project([scan,0,1.36]);
  c.fillStyle='#ff555d'; c.fillRect(sx-5,sy-5,10,10);
  path([[scan,0,1.36],[scan,0,1.1],[scan,.7,1.1]],'#ff626b99',2);
  c.restore();
}
