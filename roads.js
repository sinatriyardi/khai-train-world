'use strict';
/* Roads share one connectivity graph in the editor, the 3D town and traffic AI. */
const ROAD_DIRS=[[0,-1],[1,0],[0,1],[-1,0]];
function permittedRoadDirs(x,z){
 const i=tileAt(x,z);if(i<0)return [0,1,2,3];if(!straightTile(i))return [];
 const prev=customPath[i-1]||customPath.at(-1);return prev[0]===x?[1,3]:[0,2];
}
function isRoad(x,z){return townProps[townKey(x,z)]==='road'}
function roadDirs(x,z){if(!isRoad(x,z))return [];return permittedRoadDirs(x,z).filter(i=>{const d=ROAD_DIRS[i],nx=x+d[0],nz=z+d[1];return isRoad(nx,nz)&&permittedRoadDirs(nx,nz).includes((i+2)%4)})}
function roadCrossing(x,z){return isRoad(x,z)&&straightTile(tileAt(x,z))}
function visualDirs(x,z){return roadCrossing(x,z)?permittedRoadDirs(x,z):roadDirs(x,z)}
function roadPaths(directions,extent=1.6){
 const ends=directions.map(i=>[ROAD_DIRS[i][0]*extent,ROAD_DIRS[i][1]*extent]);
 if(!ends.length)return [];
 if(ends.length===2){let [a,b]=ends;let out=[];for(let i=0;i<=12;i++){let t=i/12;out.push([(1-t)**2*a[0]+t*t*b[0],(1-t)**2*a[1]+t*t*b[1]])}return [out]}
 return ends.map(p=>[[0,0],p])
}
function svgRoadElement(tag,attrs){const e=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const[k,v]of Object.entries(attrs))e.setAttribute(k,v);return e}
function paintRoadTile(cell,x,z){
 const dirs=visualDirs(x,z),junction=roadDirs(x,z).length>=3,cross=roadCrossing(x,z),svg=svgRoadElement('svg',{viewBox:'0 0 100 100',preserveAspectRatio:'none',class:'road-sketch','aria-hidden':'true'});
 const paths=roadPaths(dirs,50),strings=paths.map(p=>p.map((q,i)=>(i?'L':'M')+(q[0]+50)+','+(q[1]+50)).join(' '));
 if(!dirs.length)svg.append(svgRoadElement('rect',{x:23,y:23,width:54,height:54,rx:9,fill:'#7b8991',stroke:'#bdc7c5','stroke-width':4}));
 for(const [color,width]of [['#c2ceca',62],['#74858e',54]])for(const d of strings)svg.append(svgRoadElement('path',{d,fill:'none',stroke:color,'stroke-width':width,'stroke-linejoin':'round','stroke-linecap':'butt'}));
 if(dirs.length!==2&&dirs.length>0)svg.append(svgRoadElement('circle',{cx:50,cy:50,r:27,fill:'#74858e'}));
 for(const d of strings)svg.append(svgRoadElement('path',{d,fill:'none',stroke:'#fff9e5','stroke-width':3.7,'stroke-linecap':'round','stroke-linejoin':'round'}));
 cell.prepend(svg);cell.classList.toggle('road-crossing',cross);cell.classList.toggle('road-junction',junction);
 if(cross||junction){const mark=document.createElement('span');mark.className='road-marker';mark.textContent=cross?'🚧':'🚦';cell.append(mark)}
}
function ribbon(x,z,path,width,y,color){
 if(path.length<2)return;const L=[],R=[];
 for(let i=0;i<path.length;i++){
  const a=path[Math.max(0,i-1)],b=path[Math.min(path.length-1,i+1)],p=path[i],dx=b[0]-a[0],dz=b[1]-a[1],n=Math.hypot(dx,dz)||1;
  L.push([x+p[0]-dz/n*width/2,y,z+p[1]+dx/n*width/2]);R.push([x+p[0]+dz/n*width/2,y,z+p[1]-dx/n*width/2]);
 }p3(L.concat(R.reverse()),color)
}
function renderRoadGround(){
 for(const[k,pr]of Object.entries(townProps)){if(pr!=='road')continue;const[gx,gz]=k.split(',').map(Number),{x,z}=townXY(gx,gz),dirs=visualDirs(gx,gz),paths=roadPaths(dirs);
  if(!dirs.length){square(x,z,1.83,1.83,'#b6c4c1',.028);square(x,z,1.68,1.68,'#73858e',.032);continue}
  for(const path of paths)ribbon(x,z,path,1.97,.026,'#c2ceca');
  if(dirs.length!==2)ellipseWorld(x,.027,z,.985,.985,'#c2ceca');
  for(const path of paths)ribbon(x,z,path,1.73,.031,'#74858e');
  if(dirs.length!==2)ellipseWorld(x,.033,z,.865,.865,'#74858e');
  for(const p of paths)line3(p.map(q=>[x+q[0],.036,z+q[1]]),'#fff8e8',Math.max(1,zoom*.047));
 }
}
function roadCrossingDeck(){
 for(const[k,pr]of Object.entries(townProps)){if(pr!=='road')continue;const[gx,gz]=k.split(',').map(Number);if(!roadCrossing(gx,gz))continue;
  const{x,z}=townXY(gx,gz),axis=permittedRoadDirs(gx,gz)[0],h=axis===1||axis===3;
  // Flush asphalt panel covering the sleepers; the steel rails are drawn above it.
  square(x,z,h?1.50:1.73,h?1.73:1.50,'#6f818a',.109);
  line3(h?[[x-.75,.114,z],[x+.75,.114,z]]:[[x,.114,z-.75],[x,.114,z+.75]],'#fff8e8',Math.max(1,zoom*.047))
 }
}
let trafficRoute=null,graph=new Map(),cars=[],trafficClock=0,trafficNow=0,barriers=new Map();
function graphKey(x,z){return townKey(x,z)}
function graphNode(key){return graph.get(key)}
function buildTraffic(){
 graph=new Map();cars=[];barriers=new Map();trafficRoute=route;trafficClock=performance.now();trafficNow=trafficClock/1000;
 for(const[k,pr]of Object.entries(townProps)){if(pr!=='road')continue;const[gx,gz]=k.split(',').map(Number),{x,z}=townXY(gx,gz),dirs=roadDirs(gx,gz),cross=roadCrossing(gx,gz);
  const node={key:k,gx,gz,x,z,dirs,cross,junction:dirs.length>=3,neighbors:dirs.map(d=>graphKey(gx+ROAD_DIRS[d][0],gz+ROAD_DIRS[d][1])),offset:(gx*3+gz*5)%5,d:cross?nearestD(x,z):null};graph.set(k,node);if(cross)barriers.set(k,{fraction:0,closed:false});
 }
 const available=[...graph.values()].filter(n=>n.neighbors.length>0&&!n.cross);
 const count=Math.min(7,Math.ceil(available.length/3));const used=new Set();
 for(let i=0;i<count;i++){const n=available[Math.floor(i*available.length/count)];if(!n||used.has(n.key))continue;const target=n.neighbors[i%n.neighbors.length];used.add(n.key);cars.push({from:n.key,to:target,p:.08+i%3*.08,color:['#e9826c','#efc452','#55aacc','#87c48a','#e1edf0','#986ead','#f29d54'][i],id:i})}
}
function crossingClosed(node){
 if(!node?.cross)return false;
 const d=node.d,len=route.length,forward=route.closed?mod(d-position,len):d-position,behind=route.closed?mod(position-d,len):position-d;
 const trainLength=coachNumber*3.95+2.5,lookAhead=Math.max(5.5,Math.max(speed,targetSpeed)*.105*2.7+2.6);
 return (behind>=0&&behind<=trainLength)||(forward>=0&&forward<=2.5)||((speed>1||targetSpeed>1)&&forward>=0&&forward<=lookAhead);
}
function lightGreen(node,dir,t=trafficNow){if(!node?.junction)return true;const phase=mod(t+node.offset,10);return (dir===1||dir===3)?phase<4.4:phase>=5&&phase<9.4}
function approachDir(from,to){let dx=from.gx-to.gx,dz=from.gz-to.gz;return ROAD_DIRS.findIndex(d=>dx===d[0]&&dz===d[1])}
function trafficStep(now){
 if(!testing)return;if(trafficRoute!==route)buildTraffic();
 let dt=clamp((now-trafficClock)/1000,0,.07);trafficClock=now;trafficNow=now/1000;
 for(const [k,bar]of barriers){bar.closed=crossingClosed(graphNode(k));const goal=bar.closed?1:0;bar.fraction=clamp(bar.fraction+Math.sign(goal-bar.fraction)*Math.min(Math.abs(goal-bar.fraction),dt*2.1),0,1)}
 for(const c of cars){const from=graphNode(c.from),to=graphNode(c.to);if(!from||!to)continue;
  let permitted=(!to.cross||(!crossingClosed(to)&&barriers.get(to.key)?.fraction<.12))&&lightGreen(to,approachDir(from,to));
  let maxP=permitted||c.p>=.76?1:.63;
  // Queue behind a car on the same lane instead of passing through it.
  for(const other of cars)if(other!==c&&other.from===c.from&&other.to===c.to&&other.p>c.p)maxP=Math.min(maxP,other.p-.24);
  c.p=Math.max(c.p,Math.min(maxP,c.p+dt*.64));
  if(c.p>=.999){const links=to.neighbors.filter(k=>k!==from.key),choices=links.length?links:to.neighbors;if(!choices.length)continue;
   const prefer=choices.filter(k=>!cars.some(o=>o!==c&&o.from===to.key&&o.to===k&&o.p<.32));
   const pool=prefer.length?prefer:choices,nxt=pool[Math.floor(random(c.id*31+Math.floor(trafficNow/2)+to.gx*5+to.gz)*pool.length)%pool.length];
   c.from=to.key;c.to=nxt;c.p=0;
  }
 }
}
function drawTrafficSignal(node){
 for(const d of node.dirs){
  const [dx,dz]=ROAD_DIRS[d],x=node.x+dx*1.03-dz*.91,z=node.z+dz*1.03+dx*.91;
  // The pole has a separate red, amber, green face for each approach.
  box(x,0,z,.078,.92,.078,0,'#53666e');box(x,.78,z,.19,.40,.19,0,'#2e424b');
  const green=lightGreen(node,d),phase=mod(trafficNow+node.offset,10),amber=(d===1||d===3)?phase>=4.4&&phase<5:phase>=9.4;
  const l=[amber?'#4f4037':green?'#593c3a':'#ff504f',amber?'#ffc447':'#504b36',green?'#67ed8d':'#365449'];
  for(let j=0;j<3;j++)circleScreen(x,.78+.32-j*.125,z,.056,l[j]);
 }
}
function drawCrossing(node){
 const h=permittedRoadDirs(node.gx,node.gz).includes(1),a=h?0:Math.PI/2;
 const state=barriers.get(node.key)||{fraction:0,closed:false},f=state.fraction;
 const P=(u,y,v)=>{const p=local(node.x,node.z,a,u,v);return[p[0],y,p[1]]};
 // Two red-white gates stand behind the stop lines on either road approach.
 for(const side of [-1,1]){
  const u=side*1.10,v=side*.97;let q=P(u,0,v);
  box(q[0],0,q[2],.22,.13,.22,0,'#6f7b7d');box(q[0],.10,q[2],.12,.58,.12,0,'#c4cdcc');box(q[0],.52,q[2],.20,.20,.20,0,'#b75b4e');
  const angle=(1-f)*Math.PI/2;
  for(let j=0;j<8;j++){const d0=j*.225,d1=(j+1)*.225;const a0=P(u,.65+Math.sin(angle)*d0,v-side*Math.cos(angle)*d0),a1=P(u,.65+Math.sin(angle)*d1,v-side*Math.cos(angle)*d1);line3([a0,a1],j%2?'#f3f4ed':'#db514d',Math.max(2,zoom*.105))}
  box(q[0],.69,q[2],.075,.56,.075,0,'#6e7d80');box(q[0],1.12,q[2],.25,.14,.13,0,'#303f44');
  const flash=state.closed&&Math.floor(trafficNow*3)%2===0;circleScreen(q[0],1.21,q[2],.076,flash?'#ff5b50':'#693a3c');
  line3([P(side*1.28,.045,-.80),P(side*1.28,.045,.80)],'#fff8ec',Math.max(1.5,zoom*.085));
 }
}
function renderRoadObjects(){
 if(trafficRoute!==route)buildTraffic();
 for(const node of graph.values()){if(node.cross)queue(node.x,node.z,()=>drawCrossing(node));if(node.junction)queue(node.x,node.z,()=>drawTrafficSignal(node))}
 for(const c of cars){const a=graphNode(c.from),b=graphNode(c.to);if(!a||!b)continue;
  const dir=Math.atan2(b.z-a.z,b.x-a.x),x=lerp(a.x,b.x,c.p)-Math.sin(dir)*.30,z=lerp(a.z,b.z,c.p)+Math.cos(dir)*.30;
  queue(x,z,()=>car(x,z,dir,c.color));
 }
}
const trafficRender=render;render=function(){if(testing)trafficStep(performance.now());trafficRender()};
// Mobile settings drawer and a fullscreen fallback for browsers without Fullscreen API.
let settingsOpen=false;
function setSettings(open){settingsOpen=open;$('settingsPanel').classList.toggle('mobile-open',open);$('settingsBackdrop').classList.toggle('hidden',!open);$('mobileSettings').setAttribute('aria-expanded',String(open));}
$('mobileSettings').onclick=()=>setSettings(!settingsOpen);$('closeSettings').onclick=()=>setSettings(false);$('settingsBackdrop').onclick=()=>setSettings(false);
const gameCard=document.querySelector('.game-card');let simulatedFullscreen=false;
$('fullscreen').onclick=async()=>{
 if(simulatedFullscreen){gameCard.classList.remove('mobile-fullscreen');simulatedFullscreen=false;$('fullscreen').setAttribute('aria-label','Layar penuh');return}
 try{if(document.fullscreenElement){await document.exitFullscreen();return}if(!gameCard.requestFullscreen)throw Error('unsupported');await gameCard.requestFullscreen()}catch(e){simulatedFullscreen=true;gameCard.classList.add('mobile-fullscreen');$('fullscreen').setAttribute('aria-label','Keluar layar penuh')}
};
drawGrid();
// The same gates, junction lights and road lines are visible from the cab camera.
function cabRoadSurface(pp){
 for(const [k,pr] of Object.entries(townProps)){if(pr!=='road')continue;const[gx,gz]=k.split(',').map(Number),{x,z}=townXY(gx,gz);
  for(const path of roadPaths(visualDirs(gx,gz))){
   for(let i=0;i<path.length-1;i++){const a=path[i],b=path[i+1],dx=b[0]-a[0],dz=b[1]-a[1],n=Math.hypot(dx,dz)||1,ox=-dz/n*.865,oz=dx/n*.865;
    const quad=[[a[0]+ox,a[1]+oz],[b[0]+ox,b[1]+oz],[b[0]-ox,b[1]-oz],[a[0]-ox,a[1]-oz]].map(q=>pp(x+q[0],.032,z+q[1]));if(quad.every(Boolean))poly(quad.map(q=>q.slice(0,2)),'#74858e');
    const v=pp(x+a[0],.038,z+a[1]),w=pp(x+b[0],.038,z+b[1]);if(v&&w){ctx.beginPath();ctx.moveTo(v[0],v[1]);ctx.lineTo(w[0],w[1]);ctx.lineWidth=clamp(16/v[2],.6,6);ctx.strokeStyle='#fff8e8';ctx.stroke()}
   }
  }
 }
}
function cabRoadObjects(pp){
 const line=(a,b,col,width)=>{const v=pp(...a),w=pp(...b);if(v&&w){ctx.beginPath();ctx.moveTo(v[0],v[1]);ctx.lineTo(w[0],w[1]);ctx.strokeStyle=col;ctx.lineWidth=clamp(width/Math.min(v[2],w[2]),1,16);ctx.lineCap='round';ctx.stroke()}};
 const light=(x,y,z,color)=>{const q=pp(x,y,z);if(!q)return;ctx.beginPath();ctx.arc(q[0],q[1],clamp(15/q[2],1.3,10),0,Math.PI*2);ctx.fillStyle=color;ctx.fill()};
 for(const node of graph.values()){
  if(node.cross){const h=permittedRoadDirs(node.gx,node.gz).includes(1),a=h?0:Math.PI/2,state=barriers.get(node.key)||{fraction:0,closed:false},ang=(1-state.fraction)*Math.PI/2;
   const P=(u,y,v)=>{const q=local(node.x,node.z,a,u,v);return[q[0],y,q[1]]};
   for(const side of [-1,1]){const u=side*1.1,v=side*.97;line(P(u,0,v),P(u,1.23,v),'#6f7d80',28);const q=P(u,1.22,v);light(q[0],q[1],q[2],state.closed?'#ff5b50':'#693a3c');for(let j=0;j<8;j++){let d=j*.225,e=(j+1)*.225;line(P(u,.65+Math.sin(ang)*d,v-side*Math.cos(ang)*d),P(u,.65+Math.sin(ang)*e,v-side*Math.cos(ang)*e),j%2?'#f5f4e9':'#dc4e48',36)}}
  }
  if(node.junction)for(const d of node.dirs){const[dx,dz]=ROAD_DIRS[d],x=node.x+dx*1.03-dz*.91,z=node.z+dz*1.03+dx*.91;line([x,0,z],[x,1.19,z],'#43575f',24);for(let j=0;j<3;j++)light(x,1.12-j*.12,z,j===0&&!lightGreen(node,d)?'#ff5350':j===2&&lightGreen(node,d)?'#62e98a':'#394b50')}
 }
}
