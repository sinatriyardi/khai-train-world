'use strict';
/* Decorative attachments are part of the actual projected train, not just menu icons. */
const ACCESSORY_DEFS=[
 {id:'star',icon:'⭐',name:'Bintang'},
 {id:'bolt',icon:'⚡',name:'Petir'},
 {id:'flower',icon:'🌸',name:'Bunga'},
 {id:'beacon',icon:'🚨',name:'Lampu atap'},
 {id:'flag',icon:'🇮🇩',name:'Bendera'},
 {id:'glow',icon:'🌈',name:'Lampu warna'}
];
let accessoryData=loadLocal('accessories',{});if(!accessoryData||typeof accessoryData!=='object'||Array.isArray(accessoryData))accessoryData={};
function accessoriesFor(index){return Array.isArray(accessoryData[String(index)])?accessoryData[String(index)].filter(id=>ACCESSORY_DEFS.some(a=>a.id===id)):[]}
function renderAccessories(){
 const holder=$('accessories'),active=accessoriesFor(trainIndex);holder.replaceChildren();
 for(const item of ACCESSORY_DEFS){
  const b=document.createElement('button');const selected=active.includes(item.id);b.className='accessory-option'+(selected?' selected':'');b.setAttribute('aria-pressed',String(selected));b.setAttribute('aria-label',(selected?'Lepas ':'Pasang ')+item.name);
  const icon=document.createElement('span');icon.className='accessory-icon';icon.textContent=item.icon;const name=document.createElement('b');name.textContent=item.name;const state=document.createElement('small');state.textContent=selected?'✓ Terpasang':'Pasang';b.append(icon,name,state);
  b.onclick=()=>{const now=accessoriesFor(trainIndex);const adding=!now.includes(item.id);accessoryData[String(trainIndex)]=adding?[...now,item.id]:now.filter(v=>v!==item.id);saveLocal('accessories',accessoryData);renderAccessories();redrawThumbs();tone(adding?490:340,.12,'sine',.035);toast(item.name+(adding?' terpasang!':' dilepas.'));if(adding)badge('decorator')};holder.append(b)
 }
 $('clearAccessories').disabled=active.length===0
}
$('clearAccessories').onclick=()=>{accessoryData[String(trainIndex)]=[];saveLocal('accessories',accessoryData);renderAccessories();redrawThumbs();toast('Semua aksesori dilepas.')};
badgeList.push(['decorator','✨','Kreasi Kereta','Pasang aksesori kereta pertamamu']);renderBadges();
const accessoryRefresh=refreshGarage;refreshGarage=function(){accessoryRefresh();renderAccessories()};
function drawAccessorySet(g,t,ids,proj,cam,scale,lead){
 if(!ids.length)return;
 const side=cam[2]>=0?1:-1,visibleSide=Math.abs(cam[2])>.10,v=side*.493;
 function polygon(pts,c,stroke=null){const q=pts.map(proj);g.beginPath();g.moveTo(...q[0]);for(let i=1;i<q.length;i++)g.lineTo(...q[i]);g.closePath();g.fillStyle=c;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=Math.max(.5,scale*.018);g.stroke()}}
 function line(pts,c,w){const q=pts.map(proj);g.beginPath();g.moveTo(...q[0]);for(let i=1;i<q.length;i++)g.lineTo(...q[i]);g.strokeStyle=c;g.lineWidth=Math.max(.55,w*scale);g.lineCap='round';g.lineJoin='round';g.stroke()}
 function sidePoly(pts,c,stroke){polygon(pts.map(([u,y])=>[u,y,v]),c,stroke)}
 function disk(u,y,r,c){sidePoly(Array.from({length:14},(_,i)=>[u+r*Math.cos(i*Math.PI/7),y+r*Math.sin(i*Math.PI/7)]),c)}
 if(visibleSide){
  if(ids.includes('star')){const pts=Array.from({length:10},(_,i)=>{const a=-Math.PI/2+i*Math.PI/5,r=i%2?.115:.255;return[-.94+Math.cos(a)*r,.72-Math.sin(a)*r]});sidePoly(pts,'#ffd451','#a76e23')}
  if(ids.includes('bolt'))sidePoly([[-.09,1.00],[.32,.88],[.16,.72],[.43,.72],[-.06,.43],[.05,.68],[-.21,.68]],'#fff255','#2585a0');
  if(ids.includes('flower')){for(let i=0;i<6;i++){const a=i*Math.PI/3;disk(.93+Math.cos(a)*.13,.72+Math.sin(a)*.13,.115,'#ed94bb')}disk(.93,.72,.09,'#ffdb6c')}
  if(ids.includes('glow')){const palette=['#ff78a5','#ffce59','#63dd96','#63c4ff','#a992ee'];for(let j=0;j<5;j++)line([[-1.55+j*.62,.37,v],[ -1.03+j*.62,.37,v]],palette[j],.07)}
 }
 if(!lead)return;
 const roofY=t.nose===3?1.62:1.49;
 if(ids.includes('beacon')){
  const u=.43,w=.15,b=roofY;polygon([[u-.19,b,-.19],[u+.19,b,-.19],[u+.19,b,.19],[u-.19,b,.19]],'#47565b');
  const sideV=side*.145;polygon([[u-.12,b+.02,sideV],[u+.12,b+.02,sideV],[u+.10,b+.25,sideV],[u-.10,b+.25,sideV]],'#f69e36','#c87728');
  polygon([[u-.10,b+.25,-w],[u+.10,b+.25,-w],[u+.10,b+.25,w],[u-.10,b+.25,w]],'#ffdc78');
  const q=proj([u,b+.20,sideV]);g.beginPath();g.arc(q[0],q[1],Math.max(1.5,scale*.047),0,7);g.fillStyle='#fff8ba';g.fill()
 }
 if(ids.includes('flag')){
  const u=1.24,v0=side*.21,b=roofY;line([[u,b,v0],[u,b+.58,v0]],'#d4dee0',.033);
  polygon([[u,b+.57,v0],[u-.46,b+.53,v0],[u-.46,b+.37,v0],[u,b+.41,v0]],'#e95055','#b94b4c');
  polygon([[u,b+.41,v0],[u-.46,b+.37,v0],[u-.46,b+.21,v0],[u,b+.25,v0]],'#fffdf4','#d2d8d7');
 }
}
const plainTrainCar=trainCar;trainCar=function(p,lead,index){plainTrainCar(p,lead,index);const ids=accessoriesFor(trainIndex);if(!ids.length)return;const a=p.a,c=Math.cos(a),s=Math.sin(a),cam=[sinA*c+cosA*s,tilt,-sinA*s+cosA*c];const proj=([u,y,v])=>project(p.x+c*u-s*v,y,p.z+s*u+c*v);drawAccessorySet(ctx,trains[trainIndex],ids,proj,cam,zoom,lead)};
const plainThumb=thumb;thumb=function(c,t){plainThumb(c,t);const ids=accessoriesFor(trains.indexOf(t));if(!ids.length)return;const a=.36,ca=Math.cos(a),sa=Math.sin(a),scale=54,tilt=.37,g=c.getContext('2d');const proj=([u,y,v])=>[130+(u*ca-v*sa)*scale,106+((u*sa+v*ca)*tilt-y)*scale];drawAccessorySet(g,t,ids,proj,[sa,tilt,ca],scale,true)};
renderAccessories();redrawThumbs();
