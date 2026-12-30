/* Original, articulated 3D rolling-stock models inspired by Indonesian railways.
   Each model uses genuine dimensional surfaces, beveled cross-sections and separate bogies. */
'use strict';
const meshCache=new Map();
const V=(u,y,v)=>[u,y,v];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const sub=(a,b)=>a.map((x,i)=>x-b[i]),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),mean=pts=>pts[0].map((_,i)=>pts.reduce((s,p)=>s+p[i],0)/pts.length);
function createModel(t,lead,open){
 const groups=[[],[],[],[],[],[]];
 const body=t.color,band=t.stripe,roof=t.roof,glass='#203c4f',windowLight='#7aafbf',metal='#99a6ac',dark='#303b42',sill='#465259';
 function face(pts,color,layer=2,normal=null,center=null){let n=normal||cross(sub(pts[1],pts[0]),sub(pts[2],pts[0]));let len=Math.hypot(...n);if(len<.000001)return;n=n.map(x=>x/len);const mid=mean(pts);if(center&&dot(n,sub(mid,center))<0)n=n.map(x=>-x);groups[layer].push({pts,n,color,mid})}
 function solid(u,y,v,l,h,w,color,layer=2,top=color){
  const a=u-l/2,b=u+l/2,c=v-w/2,d=v+w/2,e=y+h,pt=[V(a,y,c),V(b,y,c),V(b,y,d),V(a,y,d),V(a,e,c),V(b,e,c),V(b,e,d),V(a,e,d)],mid=V(u,y+h/2,v);
  for(const f of [[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]])face(f.map(i=>pt[i]),color,layer,null,mid);face([pt[4],pt[5],pt[6],pt[7]],top,layer,null,mid);face([pt[0],pt[3],pt[2],pt[1]],color,layer,null,mid)
 }
 // Tapered and bevelled hull: each ring specifies longitudinal position, bottom, roof and width.
 function hull(rings,color,layer=2,roofCol=color){
  const ringsV=rings.map(([u,b,t,w])=>[[b,-w*.41],[b+.065,-w*.5],[t-.13,-w*.5],[t,-w*.34],[t,w*.34],[t-.13,w*.5],[b+.065,w*.5],[b,w*.41]].map(([y,v])=>V(u,y,v)));
  const center=V((rings[0][0]+rings.at(-1)[0])/2,(rings[0][1]+rings[0][2])/2,0);
  for(let i=0;i<ringsV.length-1;i++)for(let j=0;j<8;j++){let k=(j+1)%8;face([ringsV[i][j],ringsV[i+1][j],ringsV[i+1][k],ringsV[i][k]],j===2||j===3||j===4?roofCol:color,layer,null,center)}
  face(ringsV[0],color,layer,[-1,0,0]);face(ringsV.at(-1),color,layer,[1,0,0]);
 }
 function side(u,y,w,h,sign,color,layer=3,offset=.466,bevel=.025){let x=u-w/2,X=u+w/2,Y=y+h,v=sign*offset,b=Math.min(bevel,w/3,h/3);face([V(x+b,y,v),V(X-b,y,v),V(X,y+b,v),V(X,Y-b,v),V(X-b,Y,v),V(x+b,Y,v),V(x,Y-b,v),V(x,y+b,v)],color,layer,[0,0,sign])}
 function sideWindow(u,y,w,h,sign,offset=.469){side(u,y-.017,w+.034,h+.034,sign,'#75828a',3,offset-.001);side(u,y,w,h,sign,glass,3,offset+.003);side(u,y+h*.70,w*.87,h*.16,sign,windowLight,4,offset+.006,.008)}
 function end(u,y,v,w,h,color,sign=1,layer=3){face([V(u,y,v-w/2),V(u,y,v+w/2),V(u,y+h,v+w/2),V(u,y+h,v-w/2)],color,layer,[sign,0,0])}
 function cylinder(axis,center,r,l,color,layer=1,n=10,cap=color){
  let points=(d)=>Array.from({length:n},(_,i)=>{let a=i*2*Math.PI/n,c=Math.cos(a)*r,s=Math.sin(a)*r;return axis==='x'?V(center[0]+d,center[1]+c,center[2]+s):axis==='y'?V(center[0]+c,center[1]+d,center[2]+s):V(center[0]+c,center[1]+s,center[2]+d)});
  const a=points(-l/2),b=points(l/2);for(let i=0;i<n;i++)face([a[i],a[(i+1)%n],b[(i+1)%n],b[i]],color,layer,null,center);face(a,cap,layer,null,center);face(b,cap,layer,null,center)
 }
 const steam=lead&&t.nose===3,fast=lead&&t.nose===2,diesel=lead&&t.nose===0,commuter=lead&&(t.nose===1),isMetro=t.name.includes('MRT'),electric=t.nose===1||t.nose===2;
 // Chassis and articulated bogies. Real 3D wheels, axle caps, separate suspension.
 if(steam){
  solid(-.1,.29,0,3.45,.17,.72,dark,1);
  for(let u of [-1.27,-.62,.03,.68]){cylinder('z',V(u,.31,0),.25,.71,'#283234',0,10,'#555f60');for(let sign of [-1,1]){cylinder('z',V(u,.31,sign*.38),.175,.075,'#a64d39',1,10,'#9f4437');cylinder('z',V(u,.31,sign*.425),.06,.045,'#b0bfc0',1,8)}}
  for(let sign of [-1,1])solid(-.30,.29,sign*.47,1.97,.075,.055,'#aab9ba',1);
 }else{
  solid(0,.23,0,3.63,.18,.79,sill,1);
  for(let b of [-1.19,1.19]){solid(b,.18,0,.88,.23,.68,dark,0);for(let u of [b-.24,b+.24]){cylinder('z',V(u,.225,0),.17,.76,'#29353b',0,8,'#68767e');for(let sign of [-1,1]){cylinder('z',V(u,.225,sign*.397),.09,.045,'#59686d',1,8,'#a1b0b5');solid(u,.29,sign*.41,.16,.095,.048,'#748086',1)}}
   for(let sign of [-1,1])solid(b,.31,sign*.42,.78,.075,.05,'#303d45',1)
  }solid(0,.30,0,1.1,.2,.55,'#4d575b',1)
 }
 if(steam){
  // Cylindrical boiler, firebox, smokebox, funnel, tender-like passenger livery.
  cylinder('x',V(.38,.81,0),.405,2.46,body,2,14,'#263638');cylinder('x',V(1.62,.81,0),.414,.20,'#243739',3,14,'#1d2f33');
  for(let u of [-.45,.26,1.08])cylinder('x',V(u,.81,0),.42,.05,'#aa9b68',3,12);
  solid(-1.29,.43,0,1.04,.88,.90,body,2,roof);hull([[-1.88,1.27,1.45,.98],[-.72,1.27,1.45,.98]],roof,4,roof);
  for(let sign of [-1,1]){sideWindow(-1.29,.91,.52,.28,sign,.457);side(-1.29,.52,.83,.10,sign,band,3,.46);side(-1.29,.67,.34,.12,sign,'#b99a51',3,.463)}
  cylinder('y',V(1.13,1.42,0),.105,.46,'#273a3b',4,10);cylinder('y',V(1.13,1.67,0),.17,.085,'#263a3b',4,10);
  cylinder('y',V(.28,1.25,0),.17,.2,'#ab9d6e',4,12);cylinder('x',V(1.76,.99,0),.095,.10,'#d6c79d',4,12,'#fff2ae');
  solid(1.75,.30,0,.25,.16,.88,'#b63d36',3);for(const v of [-.3,.3])cylinder('x',V(1.91,.40,v),.068,.13,'#465052',4,8);
 }else if(diesel){
  // Dual cab diesel profile, orange lower band, dark radiator grilles and cab glazing.
  hull([[-1.89,.40,1.31,.86],[-1.60,.40,1.46,.94],[1.60,.40,1.46,.94],[1.89,.40,1.31,.86]],body,2,roof);
  for(let sign of [-1,1]){
   side(0,.45,3.18,.20,sign,band,3,.474,.01);
   for(const u of [-1.31,1.31]){
    sideWindow(u,.94,.47,.27,sign,.476);side(u-.36,.66,.24,.59,sign,'#a1aaac',3,.473);side(u-.36,1.01,.14,.15,sign,glass,4,.479);
   }
   side(0,.77,1.65,.36,sign,'#526269',3,.475);
   for(let j=0;j<13;j++)side(-.74+j*.123,.80,.045,.28,sign,'#283941',4,.481,.003);
   side(0,.70,1.42,.045,sign,'#c1c8c3',4,.479,.003);
   side(.48,.51,.37,.085,sign,'#f7f7e9',4,.481,.004)
  }
  for(let sign of [-1,1]){
   const u=sign*1.895;end(u,1.00,0,.67,.22,glass,sign);end(u+sign*.003,1.035,0,.028,.17,metal,sign,4);
   end(u+sign*.004,.52,0,.74,.15,band,sign);for(const v of [-.26,.26])end(u+sign*.011,.82,v,.115,.10,'#fff0b0',sign,4);
   end(u+sign*.012,.46,0,.31,.062,'#4b565c',sign,4)
  }solid(-.09,1.455,0,1.66,.08,.57,roof,4);for(const u of [-.6,.65])solid(u,1.53,0,.39,.05,.34,'#323e45',4);
 }else if(fast){
  // Streamlined high-speed train: tapered, low nose, swept windshield and long silver body.
  hull([[-1.89,.41,1.41,.90],[.70,.41,1.41,.94],[1.12,.41,1.32,.91],[1.57,.41,.92,.76],[1.92,.43,.66,.47],[2.01,.44,.60,.29]],body,2,roof);
  for(let sign of [-1,1]){
   side(-.52,.52,2.38,.16,sign,band,3,.474,.006);
   for(let u of [-1.45,-.99,-.53,-.07,.39])sideWindow(u,.92,.32,.21,sign,.477);
   side(-1.65,.66,.24,.57,sign,'#a1a9ac',3,.475);side(-1.65,.99,.14,.15,sign,glass,4,.478);
   face([V(.75,.53,sign*.447),V(1.09,.53,sign*.455),V(1.89,.46,sign*.22),V(1.80,.60,sign*.25),V(1.04,.71,sign*.448),V(.75,.71,sign*.467)],band,3,[0,0,sign]);
   // swept side windscreen on upper sloping nose
   face([V(.90,1.25,sign*.433),V(1.14,1.17,sign*.423),V(1.45,.91,sign*.371),V(1.15,1.00,sign*.442)],glass,4,[0,.2,sign]);
   face([V(1.65,.66,sign*.29),V(1.92,.52,sign*.13),V(1.90,.59,sign*.14),V(1.65,.73,sign*.29)],'#ffefb5',4,[.45,.15,sign])
  }
  face([V(.93,1.365,-.28),V(.93,1.365,.28),V(1.43,1.00,.22),V(1.43,1.00,-.22)],glass,4,[.6,1,0]);solid(-.56,1.41,0,.94,.05,.49,roof,4);
 }else{
  // Passenger coach, metro and commuter stock, with visible passenger doors and window reflections.
  const endU=commuter?1.91:1.87;
  hull([[-1.87,.40,1.40,.91],[-1.71,.40,1.46,.94],[1.60,.40,1.46,.94],[endU,.40,commuter?1.32:1.40,commuter?.86:.91]],body,2,roof);
  for(let sign of [-1,1]){
   side(-.025,.51,3.28,.16,sign,band,3,.473,.004);
   const isCommuter=t.nose===1,doorPositions=isCommuter?[-1.27,.0,1.27]:[-1.51,1.51];
   for(let u of doorPositions){if(commuter&&u>1.1)continue;side(u,.67,.36,.59,sign,open?'#253541':'#b6c2c6',3,.477,.012);if(!open){side(u-.008,.68,.02,.55,sign,'#76878d',4,.481,.002);sideWindow(u,.96,.25,.20,sign,.482)}}
   for(const u of (isCommuter?[-.91,-.54,.55,.92]:[-1.02,-.54,-.06,.42,.90]))if(!(commuter&&u>.75))sideWindow(u,.96,.34,.23,sign,.478);
   if(commuter)sideWindow(1.30,.97,.45,.25,sign,.478);
   side(-.45,.48,.38,.055,sign,'#f2f4ed',4,.480,.002)
  }
  if(commuter){end(endU+.002,.87,0,.69,.31,'#1f3b4e');end(endU+.006,.93,0,.026,.23,'#95abb3',1,4);end(endU+.008,.50,0,.70,.18,band,1,4);end(endU+.010,.77,0,.37,.07,'#273640',1,4);for(const v of [-.28,.28])end(endU+.013,.69,v,.1,.085,'#fff2b7',1,4)}
  else for(const sign of [-1,1])end(sign*1.873,.57,0,.40,.66,'#425159',sign,3);
  for(const u of [-.85,.85]){solid(u,1.455,0,.57,.085,.55,'#99a8ae',4,'#b6c2c7');for(let i=0;i<4;i++)solid(u-.19+i*.125,1.54,0,.055,.012,.45,'#738188',4)}
  if(electric&&lead){solid(-.22,1.48,0,.39,.08,.40,'#535e68',4);solid(-.10,1.60,0,.30,.05,.33,'#59666a',4);face([V(-.42,1.55,-.14),V(-.16,1.77,-.14),V(.08,1.55,-.14),V(.04,1.55,-.14),V(-.16,1.72,-.14),V(-.38,1.55,-.14)],'#7c8b91',5,[0,0,-1]);face([V(-.42,1.55,.14),V(-.16,1.77,.14),V(.08,1.55,.14),V(.04,1.55,.14),V(-.16,1.72,.14),V(-.38,1.55,.14)],'#7c8b91',5,[0,0,1]);solid(-.16,1.76,0,.21,.035,.47,'#626e75',5)}
 }
 if(!steam){solid(-1.91,.24,0,.23,.14,.21,'#303b42',2);solid(1.91,.24,0,.22,.14,.21,'#303b42',2)}
 return groups;
}
function modelFor(t,lead,open){const key=[t.name,t.color,t.stripe,t.roof,lead,open].join('|');let m=meshCache.get(key);if(!m){m=createModel(t,lead,open);if(meshCache.size>65)meshCache.clear();meshCache.set(key,m)}return m}
function drawModel(g,model,projector,cam,lighting=1){
 const light=[-.25,.82,.40];for(let layer=0;layer<model.length;layer++){
  const faces=model[layer].filter(f=>dot(f.n,cam)>0.015);
  // Surface groups ensure panes, lettering and grilles stay in front of the body.
  if(layer<3)faces.sort((a,b)=>dot(a.mid,cam)-dot(b.mid,cam));
  for(const f of faces){const p=f.pts.map(projector);const illumination=clamp(.78+dot(f.n,light)*.24,.61,1.08)*lighting;g.fillStyle=shade(f.color,illumination);g.beginPath();g.moveTo(p[0][0],p[0][1]);for(let i=1;i<p.length;i++)g.lineTo(p[i][0],p[i][1]);g.closePath();g.fill()}
 }
}
trainCar=function(p,lead,index){
 const t=trains[trainIndex],a=p.a,c=Math.cos(a),s=Math.sin(a),cam=[sinA*c+cosA*s,tilt,-sinA*s+cosA*c];
 const proj=([u,y,v])=>project(p.x+c*u-s*v,y,p.z+s*u+c*v);
 // Ground contact shadow follows the length of the rail vehicle.
 const q=[];for(let i=0;i<20;i++){let h=i*Math.PI/10,u=Math.cos(h)*2.02,v=Math.sin(h)*.59;q.push([p.x+c*u-s*v,.035,p.z+s*u+c*v])}p3(q,'#15314028');
 drawModel(ctx,modelFor(t,lead,doorOpen),proj,cam,1);
 // Locomotive number and fictional railway name, not copied from an existing operator.
 if(zoom>28&&lead&&t.nose!==3){const sideSign=cam[2]>0?1:-1,pp=proj([-.72,.59,sideSign*.49]);if(Math.abs(cam[2])>.3){ctx.fillStyle='#fff9e9';ctx.font='bold '+Math.max(6,zoom*.13)+'px Arial';ctx.textAlign='center';ctx.fillText('KHAI',pp[0],pp[1])}}
 if(lead&&t.nose===3&&speed>2){for(let i=0;i<3;i++){let xy=local(p.x,p.z,a,1.1-i*.42,0);circleScreen(xy[0],1.8+i*.19,xy[1],.10+i*.045,'#dfeae7a0')}}
};
thumb=function(c,t){
 const g=c.getContext('2d');c.width=260;c.height=142;const gradient=g.createLinearGradient(0,0,0,142);gradient.addColorStop(0,'#e4f5fc');gradient.addColorStop(1,'#c7d9de');g.fillStyle=gradient;g.fillRect(0,0,260,142);
 g.fillStyle='#36505c2c';g.beginPath();g.ellipse(130,107,100,21,-.08,0,7);g.fill();
 const a=.36,ca=Math.cos(a),sa=Math.sin(a),scale=54,tilt=.37;const proj=([u,y,v])=>[130+(u*ca-v*sa)*scale,106+((u*sa+v*ca)*tilt-y)*scale];drawModel(g,modelFor(t,true,false),proj,[sa,tilt,ca]);
};
redrawThumbs();
