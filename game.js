'use strict';
const $=id=>document.getElementById(id), canvas=$('world'), ctx=canvas.getContext('2d');
const MAP_COLS=10,MAP_ROWS=10,MAP_SPACING=3.2;
const mapWorld=(x,z)=>[(x-(MAP_COLS-1)/2)*MAP_SPACING,(z-(MAP_ROWS-1)/2)*MAP_SPACING];
const trains=[
{name:'Lokomotif Nusantara',sub:'Kereta antarkota',color:'#faf5e9',stripe:'#ef7432',roof:'#59677a',nose:0,max:65},
{name:'KRL Merah',sub:'Kereta komuter',color:'#f0f1ee',stripe:'#d94249',roof:'#69737e',nose:1,max:60},
{name:'Kilat Cepat',sub:'Kereta cepat',color:'#f4f2ea',stripe:'#b82135',roof:'#b4bcc1',nose:2,max:90},
{name:'MRT Biru',sub:'Kereta perkotaan',color:'#eef4f8',stripe:'#148bc0',roof:'#74879a',nose:1,max:65},
{name:'Kereta Uap',sub:'Kereta klasik',color:'#364744',stripe:'#f2b84b',roof:'#192f36',nose:3,max:45}
];
const themes={valley:{name:'Lembah Pelangi',grass:'#96c981',side:'#679a58',hill:'#78b77d',sky:'#b8e4f7'},city:{name:'Kota Ceria',grass:'#9cc78f',side:'#729e71',hill:'#8bc2bd',sky:'#c5e8ff'},mountain:{name:'Gunung Bintang',grass:'#94bf92',side:'#527e66',hill:'#82a5af',sky:'#c5e1f3'},coast:{name:'Pantai Biru',grass:'#d6d49b',side:'#beaf76',hill:'#73bcbc',sky:'#afe9fb'}};
let mode='drive',theme='valley',trainIndex=0,night=0,camera=1,muted=false,testing=false,starCount=0;
try{starCount=Number(localStorage.getItem('khai-train-stars'))||0}catch(e){}
$('starCount').textContent=starCount;
let speed=0,targetSpeed=0,position=0,doorOpen=false,stationIndex=0,waiting=false,served=false,travelled=0,toastTimer,route,customPath=[],customClosed=false;
let W=800,H=480,DPR=1,zoom=20,camX=0,camZ=0,angle=.72,tilt=.57,cosA=1,sinA=0,depthQueue=[];
const defaultCells=[[-12,-8],[-8,-8],[-4,-8],[0,-8],[4,-8],[8,-8],[12,-8],[12,-4],[12,0],[12,4],[12,8],[8,8],[4,8],[0,8],[-4,8],[-8,8],[-12,8],[-12,4],[-12,0],[-12,-4]];
const stationNames=['Stasiun Pelangi','Stasiun Bintang','Stasiun Matahari'];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), lerp=(a,b,t)=>a+(b-a)*t, mod=(a,b)=>((a%b)+b)%b;
function buildRoute(points,closed){
 let samples=[], lengths=[0],n=points.length;
 const push=p=>{if(!samples.length||Math.hypot(p[0]-samples.at(-1)[0],p[1]-samples.at(-1)[1])>.001)samples.push(p)};
 for(let i=0;i<n;i++){
  let p=points[i],prev=points[(i-1+n)%n],next=points[(i+1)%n];
  if(!closed&&(i===0||i===n-1)){push(p);continue}
  const a=[lerp(p[0],prev[0],.25),lerp(p[1],prev[1],.25)],b=[lerp(p[0],next[0],.25),lerp(p[1],next[1],.25)];
  push(a);for(let t=.1;t<=1.001;t+=.1)push([(1-t)**2*a[0]+2*(1-t)*t*p[0]+t*t*b[0],(1-t)**2*a[1]+2*(1-t)*t*p[1]+t*t*b[1]]);
 }
 if(closed)push(samples[0]);for(let i=1;i<samples.length;i++)lengths.push(lengths[i-1]+Math.hypot(samples[i][0]-samples[i-1][0],samples[i][1]-samples[i-1][1]));
 return {samples,lengths,length:lengths.at(-1)||.01,closed};
}
function at(d,r=route){
 if(r.samples.length<2){let p=r.samples[0]||[0,0];return{x:p[0],z:p[1],a:0}}
 d=r.closed?mod(d,r.length):clamp(d,0,r.length-.0001);
 let i=1;while(i<r.lengths.length-1&&r.lengths[i]<d)i++;
 const p=r.samples[i-1],q=r.samples[i],t=(d-r.lengths[i-1])/(r.lengths[i]-r.lengths[i-1]||1);
 return{x:lerp(p[0],q[0],t),z:lerp(p[1],q[1],t),a:Math.atan2(q[1]-p[1],q[0]-p[0])};
}
function resetRoute(custom=false){route=custom?buildRoute(customPath.map(([x,z])=>mapWorld(x,z)),customClosed):buildRoute(defaultCells,true);position=custom?0:3.5;speed=targetSpeed=0;doorOpen=waiting=served=false;stationIndex=0;travelled=0;updateHUD()}
let stations=()=>[.17,.48,.79].map((f,i)=>({d:f*route.length,name:stationNames[i]}));
function speak(s){if(muted||!('speechSynthesis'in window))return;try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.lang='id-ID';u.rate=.9;u.pitch=1.1;const voices=speechSynthesis.getVoices();const voice=voices.find(v=>v.lang.toLowerCase().startsWith('id'));if(voice)u.voice=voice;speechSynthesis.speak(u)}catch(e){}}
let ac,engineOsc,engineGain;
function audioStart(){if(muted)return;try{if(!ac){const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return;ac=new Audio();engineOsc=ac.createOscillator();engineGain=ac.createGain();engineOsc.type='triangle';engineOsc.frequency.value=35;engineGain.gain.value=0;engineOsc.connect(engineGain).connect(ac.destination);engineOsc.start()}if(ac.state==='suspended')ac.resume()}catch(e){}}
function tone(freq,duration=.35,type='sine',volume=.07){if(muted)return;audioStart();if(!ac)return;const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime;o.type=type;o.frequency.setValueAtTime(freq,t);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(volume,t+.03);g.gain.exponentialRampToValueAtTime(.001,t+duration);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+duration+.02)}
function toast(s,voice=false){$('toast').textContent=s;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),2600);if(voice)speak(s)}
function award(){starCount++;$('starCount').textContent=starCount;try{localStorage.setItem('khai-train-stars',starCount)}catch(e){}tone(520,.18);setTimeout(()=>tone(690,.25),140)}
function go(){audioStart();if(mode==='build'&&!testing){startTest();return}if(doorOpen){toast('Tutup pintu dulu, Masinis!',true);return}if(waiting&&!served){toast('Buka pintu untuk penumpang!',true);return}if(waiting){waiting=false;served=false;stationIndex=(stationIndex+1)%Math.max(1,stations().length);toast('Kereta berangkat!',true)}
 if(!route.closed&&position>=route.length-.2){position=0;speed=0;stationIndex=0}
 const max=trains[trainIndex].max;targetSpeed=targetSpeed===0?Math.min(30,max):Math.min(max,targetSpeed+15);if(speed<1)tone(170,.22,'triangle',.025);updateHUD()}
function brake(){audioStart();targetSpeed=0;updateHUD()}
const hornFiles=['diesel','krl','cepat','mrt','uap'];
const hornTracks=hornFiles.map(file=>{try{const a=new Audio('audio/horn-'+file+'.wav?v=8');a.preload='auto';a.volume=.65;return a}catch(e){return null}});
let hornSerial=0,activeHorn=null;
function stopHorn(){hornSerial++;if(activeHorn){try{activeHorn.pause();activeHorn.currentTime=0}catch(e){}activeHorn=null}}
function hornFallback(i,serial){
 if(muted||serial!==hornSerial)return;
 audioStart();
 const play=()=>{if(muted||serial!==hornSerial||!ac||ac.state==='suspended')return;try{tone([155,370,349,280,130][i],.85,'triangle',.15);tone([233,490,440,420,195][i],.85,'triangle',.09)}catch(e){}};
 if(ac&&ac.state==='suspended'){try{Promise.resolve(ac.resume()).then(play).catch(()=>{})}catch(e){}}else play();
}
function horn(){
 if(muted){toast('Suara mati. Sentuh tombol pengeras suara untuk mengaktifkannya.');return}
 stopHorn();const i=trainIndex,serial=hornSerial,a=hornTracks[i];
 if(a){try{activeHorn=a;a.currentTime=0;const result=a.play();if(result&&result.catch)result.catch(()=>hornFallback(i,serial))}catch(e){hornFallback(i,serial)}}else hornFallback(i,serial);
 $('horn').classList.add('engaged');setTimeout(()=>$('horn').classList.remove('engaged'),500);
}
function doors(){audioStart();if(speed>1.5){toast('Kereta harus berhenti dulu.',true);return}targetSpeed=0;doorOpen=!doorOpen;tone(doorOpen?530:400,.22);if(doorOpen&&waiting&&!served&&mode==='drive'){served=true;award();toast('Hebat! Penumpang naik. ⭐',true)}else toast(doorOpen?'Pintu dibuka.':'Pintu ditutup.',true);updateHUD()}
function modeSet(m){if(m===mode&&!(m==='build'&&testing))return;mode=m;testing=false;resetRoute(false);camera=0;document.querySelectorAll('.mode').forEach(b=>b.classList.toggle('active',b.dataset.mode===m));$('builder').classList.toggle('hidden',m!=='build');$('controls').classList.toggle('hidden',m==='build');$('overlay').classList.toggle('hidden',m==='build');$('camera').classList.toggle('hidden',m==='build');$('weather').classList.toggle('hidden',m==='build');$('modeTitle').textContent={drive:'Masinis Cilik',build:'Kota Mini',free:'Jelajah Bebas'}[m];$('camera').textContent='📷 Peta 3D';if(m==='build'){drawGrid();speak('Ayo, buat jalur keretamu!')}else speak(m==='drive'?'Selamat datang, Masinis Khai. Ayo antar penumpang!':'Ayo jelajahi dunia kereta!');updateHUD()}
function updateHUD(){
 $('speed').textContent=Math.round(speed);$('meterFill').style.width=clamp(speed/trains[trainIndex].max*100,0,100)+'%';$('speedState').textContent=doorOpen?'Pintu buka':speed>1?'Berjalan':'Berhenti';$('go').classList.toggle('engaged',targetSpeed>0);$('doors').classList.toggle('engaged',doorOpen);
 if((mode==='drive'||testing)&&stations().length){let st=stations()[stationIndex%stations().length];$('missionIcon').textContent=waiting?(served?'⭐':'🚪'):'🚉';$('missionLabel').textContent=waiting?'KERETA DI STASIUN':'STASIUN TUJUAN';$('mission').textContent=st.name;$('distance').textContent=waiting?(served?(doorOpen?'Tutup pintu, lalu jalan!':'Tekan Jalan!'):'Buka pintu untuk penumpang'):speed<1&&travelled<1?'Ayo berangkat!':Math.round((route.closed?mod(st.d-position,route.length):Math.max(0,st.d-position))*12)+' m lagi'}
 else if(mode==='free'){$('missionIcon').textContent='🌄';$('missionLabel').textContent='JELAJAH BEBAS';$('mission').textContent=themes[theme].name;$('distance').textContent='Jarak: '+Math.round(travelled*12)+' m'}
 else if(testing){$('missionIcon').textContent='🛤️';$('missionLabel').textContent='JALUR BUATANMU';$('mission').textContent='Kereta kreasimu';$('distance').textContent=route.closed?'Jalur melingkar':'Jalur bebas • '+Math.round(position*12)+' m'}
}
function startTest(){if(customPath.length<2){toast('Sambungkan minimal dua kotak!',true);return}testing=true;resetRoute(true);$('builder').classList.add('hidden');$('controls').classList.remove('hidden');$('overlay').classList.remove('hidden');$('camera').classList.remove('hidden');$('modeTitle').textContent='Kota Mini • Kereta beroperasi';camera=0;$('camera').textContent='📷 Peta 3D';targetSpeed=24;award();toast('Jalur Khai siap! ⭐',true);updateHUD()}
function drawGrid(){
 const grid=$('grid');grid.replaceChildren();const last=customPath.at(-1);
 for(let z=0;z<MAP_ROWS;z++)for(let x=0;x<MAP_COLS;x++){
  const i=customPath.findIndex(p=>p[0]===x&&p[1]===z),adj=!last||Math.abs(x-last[0])+Math.abs(z-last[1])===1,cell=document.createElement('button');cell.className='tile'+(i>=0?' rail':'')+(!customClosed&&adj&&i<0?' next':'')+(i>=0&&i===customPath.length-1?' end':'');cell.setAttribute('aria-label','Kotak '+(x+1)+', '+(z+1));
  if(i>=0){
   let dirs=[];if(i>0)dirs.push(customPath[i-1]);else if(customClosed)dirs.push(last);if(i<customPath.length-1)dirs.push(customPath[i+1]);else if(customClosed)dirs.push(customPath[0]);
   const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 100 100');svg.setAttribute('preserveAspectRatio','none');
   function line(x1,y1,x2,y2,color,w){const l=document.createElementNS(svg.namespaceURI,'line');for(const[k,v]of Object.entries({x1,y1,x2,y2,stroke:color,'stroke-width':w,'stroke-linecap':'round'}))l.setAttribute(k,v);svg.append(l)}
   if(!dirs.length){dirs=[[x-1,z],[x+1,z]]}
   for(const p of dirs){let dx=p[0]-x,dz=p[1]-z;line(50,50,50+dx*50,50+dz*50,'#917950',32);for(let j=15;j<=45;j+=15)line(50+dx*j-dz*17,50+dz*j+dx*17,50+dx*j+dz*17,50+dz*j-dx*17,'#6a503b',7);for(const sign of [-1,1])line(50-dz*sign*10,50+dx*sign*10,50+dx*50-dz*sign*10,50+dz*50+dx*sign*10,'#e9edf0',6)}
   cell.append(svg);if(i===0){const a=document.createElement('span');a.textContent='🚂';a.style.cssText='position:relative;font-size:clamp(12px,2vw,26px)';cell.append(a)}
  }else if((x*7+z*3)%13===0){cell.textContent='🌳'}
  cell.onclick=()=>{if(customClosed){toast('Jalur sudah melingkar!');return}if(i===0&&adj&&customPath.length>=4){customClosed=true;drawGrid();tone(550,.2);return}if(adj&&i<0){customPath.push([x,z]);tone(420,.1,'sine',.04);drawGrid()}else if(i<0)toast('Pilih kotak kuning di samping rel.')};grid.append(cell)
 }
 $('tileCount').textContent=customPath.length+' rel';$('buildHint').textContent=customClosed?'Jalur melingkar selesai!':!customPath.length?'Sentuh petak mana saja untuk rel pertama.':'Sentuh kotak kuning untuk menyambungkan rel.';$('test').disabled=customPath.length<2;$('undo').disabled=customPath.length===0;
}
$('undo').onclick=()=>{if(customClosed)customClosed=false;else if(customPath.length)customPath.pop();drawGrid()};$('clear').onclick=()=>{customPath=[];customClosed=false;drawGrid()};$('test').onclick=startTest;
document.querySelectorAll('.mode').forEach(b=>b.onclick=()=>{audioStart();modeSet(b.dataset.mode)});
document.querySelectorAll('[data-theme]').forEach(b=>b.onclick=()=>{theme=b.dataset.theme;document.querySelectorAll('[data-theme]').forEach(x=>x.classList.toggle('selected',x===b));$('viewLabel').textContent=({valley:'🌳 ',city:'🏙️ ',mountain:'⛰️ ',coast:'🏖️ '})[theme]+themes[theme].name;toast(themes[theme].name);updateHUD()});
$('go').onclick=go;$('brake').onclick=brake;$('horn').onclick=horn;$('doors').onclick=doors;
$('camera').onclick=()=>{camera=(camera+1)%3;$('camera').textContent=['📷 Peta 3D','📷 Ikuti kereta','📷 Sisi kereta'][camera]};
$('weather').onclick=()=>{night=(night+1)%3;$('weather').textContent=['☀️ Siang','🌅 Sore','🌙 Malam'][night]};
$('sound').onclick=()=>{muted=!muted;$('sound').textContent=muted?'🔇':'🔊';$('sound').setAttribute('aria-label',muted?'Aktifkan suara':'Matikan suara');if(muted){stopHorn();if('speechSynthesis'in window)speechSynthesis.cancel();if(engineGain)engineGain.gain.value=0}else{audioStart();speak('Suara aktif.')}};
$('help').onclick=()=>$('guide').showModal();$('closeGuide').onclick=$('closeGuide2').onclick=()=>$('guide').close();
window.addEventListener('keydown',e=>{if($('guide').open||e.repeat)return;const keys={ArrowUp:go,w:go,ArrowDown:brake,s:brake,h:horn,' ':horn,d:doors,c:()=>$('camera').click()};if(keys[e.key]){e.preventDefault();keys[e.key]()}});
let padPrev=[],padNotice=false;function gamepad(){let pads;try{pads=navigator.getGamepads?.()||[]}catch(e){pads=[]}let p=Array.from(pads).find(Boolean);$('padStatus').textContent=p?'🎮 Stik Bluetooth: terhubung!':'🎮 Stik Bluetooth: belum terhubung';if(!p){padPrev=[];return}let actions=[[7,go],[0,go],[12,go],[6,brake],[13,brake],[1,horn],[2,doors],[3,()=>$('camera').click()]];for(const[i,fn]of actions){let down=p.buttons[i]?.pressed||p.buttons[i]?.value>.6;if(down&&!padPrev[i])fn();padPrev[i]=down}let y=p.axes[1]||0;if(y<-.65&&!padPrev[20])go();if(y>.65&&!padPrev[21])brake();padPrev[20]=y<-.65;padPrev[21]=y>.65}
function thumb(c,t){let g=c.getContext('2d');c.width=180;c.height=100;g.scale(2,2);g.fillStyle='#dbe9ec';g.beginPath();g.ellipse(46,42,43,6,0,0,Math.PI*2);g.fill();g.fillStyle='#344456';for(let x of [17,34,63,77]){g.beginPath();g.arc(x,38,5,0,Math.PI*2);g.fill()}g.fillStyle=t.roof;g.fillRect(8,15,73,7);g.fillStyle=t.color;g.beginPath();g.moveTo(8,19);g.lineTo(72,19);g.lineTo(t.nose===2?87:82,32);g.lineTo(82,38);g.lineTo(8,38);g.closePath();g.fill();g.fillStyle=t.stripe;g.fillRect(8,31,74,5);g.fillStyle='#21465d';for(let x=13;x<73;x+=13)g.fillRect(x,21,9,8);g.fillStyle='#fce8a0';g.fillRect(79,31,5,3);if(t.nose===3){g.fillStyle='#213a42';g.fillRect(73,10,5,13);g.fillRect(70,9,11,3)}}
trains.forEach((t,i)=>{const b=document.createElement('button');b.className='train-option'+(i===0?' selected':'');b.innerHTML='<canvas></canvas><span><b></b><small></small></span><span class="check">✓</span>';b.querySelector('b').textContent=t.name;b.querySelector('small').textContent=t.sub;thumb(b.querySelector('canvas'),t);b.onclick=()=>{trainIndex=i;targetSpeed=Math.min(targetSpeed,t.max);document.querySelectorAll('.train-option').forEach((el,j)=>el.classList.toggle('selected',i===j));toast(t.name+' siap!',true);updateHUD()};$('trains').append(b)});
function resize(){const b=canvas.getBoundingClientRect();W=b.width||800;H=b.height||480;DPR=Math.min(window.devicePixelRatio||1,window.matchMedia?.("(pointer: coarse)")?.matches?1.5:2);canvas.width=Math.round(W*DPR);canvas.height=Math.round(H*DPR);ctx.setTransform(DPR,0,0,DPR,0,0)}
new ResizeObserver(resize).observe(canvas);resize();
function project(x,y,z){const dx=x-camX,dz=z-camZ;return [W/2+(dx*cosA-dz*sinA)*zoom,H*(mode==='garage'?.37:.52)+((dx*sinA+dz*cosA)*tilt-y)*zoom]}
function depth(x,z){return (x-camX)*sinA+(z-camZ)*cosA}
function poly(points,color,stroke){if(!points.length)return;ctx.beginPath();ctx.moveTo(...points[0]);for(let i=1;i<points.length;i++)ctx.lineTo(...points[i]);ctx.closePath();ctx.fillStyle=color;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=.8;ctx.stroke()}}
function p3(points,color,stroke){poly(points.map(p=>project(...p)),color,stroke)}
function line3(points,color,width){if(points.length<2)return;ctx.beginPath();ctx.moveTo(...project(...points[0]));for(let i=1;i<points.length;i++)ctx.lineTo(...project(...points[i]));ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap='round';ctx.lineJoin='round';ctx.stroke()}
function shade(hex,k){if(hex[0]!=='#'||hex.length!==7)return hex;let v=parseInt(hex.slice(1),16);return 'rgb('+[v>>16,(v>>8)&255,v&255].map(n=>Math.round(clamp(n*k,0,255))).join(',')+')'}
function box(x,y,z,l,h,w,a,color,top=color){let c=Math.cos(a),s=Math.sin(a);const v=(u,v,y0)=>[x+u*c-v*s,y0,z+u*s+v*c];let pts=[v(-l/2,-w/2,y),v(l/2,-w/2,y),v(l/2,w/2,y),v(-l/2,w/2,y),v(-l/2,-w/2,y+h),v(l/2,-w/2,y+h),v(l/2,w/2,y+h),v(-l/2,w/2,y+h)];
 const faces=[[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]];const colors=[.83,.92,.72,.88];faces.map((f,i)=>({f,i,d:f.reduce((d,j)=>d+depth(pts[j][0],pts[j][2]),0)/4})).sort((a,b)=>a.d-b.d).forEach(({f,i})=>p3(f.map(j=>pts[j]),shade(color,colors[i])));p3([pts[4],pts[5],pts[6],pts[7]],top)
}
function ellipseWorld(x,y,z,rx,rz,color){let p=[];for(let i=0;i<24;i++){const a=i*Math.PI/12;p.push([x+Math.cos(a)*rx,y,z+Math.sin(a)*rz])}p3(p,color)}
function circleScreen(x,y,z,r,color){const p=project(x,y,z);ctx.beginPath();ctx.arc(p[0],p[1],r*zoom,0,Math.PI*2);ctx.fillStyle=color;ctx.fill()}
function queue(x,z,fn){depthQueue.push({d:depth(x,z),fn})}
function ridge(x,z,l,h,w,color){p3([[x-l/2,0,z-w/2],[x+l/2,0,z-w/2],[x, h,z]],shade(color,.8));p3([[x+l/2,0,z-w/2],[x+l/2,0,z+w/2],[x,h,z]],shade(color,.91));p3([[x+l/2,0,z+w/2],[x-l/2,0,z+w/2],[x,h,z]],color);p3([[x-l/2,0,z+w/2],[x-l/2,0,z-w/2],[x,h,z]],shade(color,1.08))}
function tree(x,z,scale=1,type=0){ellipseWorld(x,.04,z,.7*scale,.52*scale,'#30533b25');box(x,0,z,.24*scale,.9*scale,.24*scale,0,'#956b49');if(type===0){for(const [dx,dy,dd,r,col] of [[0,.95,0,.67,'#3a9659'],[-.28,1.25,0,.58,'#45aa64'],[.2,1.5,0,.61,'#65bf72'],[0,1.85,0,.41,'#85cf85']])circleScreen(x+dx*scale,dy*scale,z+dd,r*scale,col)}else{for(let i=0;i<3;i++){let y=.6+i*.5,r=(.9-i*.2)*scale;const v=[[x-r,y*scale,z-r],[x+r,y*scale,z-r],[x+r,y*scale,z+r],[x-r,y*scale,z+r]],p=[x,(y+1.2)*scale,z];p3([v[0],v[1],p],'#387f66');p3([v[1],v[2],p],'#2f775f');p3([v[2],v[3],p],'#4ea675');p3([v[3],v[0],p],'#65b88b')}}}
function house(x,z,k=1,color='#ffdd9c'){ellipseWorld(x,.04,z,1.5*k,1.2*k,'#30533b25');box(x,0,z,2.15*k,1.45*k,1.75*k,0,color);let roof='#da7756',a=1.25*k,b=1.05*k,y=1.45*k;p3([[x-a,y,z-b],[x+a,y,z-b],[x+a,y+.75*k,z],[x-a,y+.75*k,z]],shade(roof,1.1));p3([[x-a,y,z+b],[x+a,y,z+b],[x+a,y+.75*k,z],[x-a,y+.75*k,z]],roof);p3([[x+a,y,z-b],[x+a,y,z+b],[x+a,y+.75*k,z]],shade(roof,.82));box(x-.35*k,.35*k,z+.89*k,.48*k,.62*k,.045*k,0,'#5da0b5');box(x+.45*k,0,z+.9*k,.49*k,.9*k,.05*k,0,'#775747');box(x+1.08*k,.55*k,z,.06*k,.55*k,.65*k,0,'#619eb5')}
function tower(x,z,k,color){box(x,0,z,1.8,k,1.9,0,color);for(let h=.6;h<k-.3;h+=.67){for(let d of [-.45,.45]){box(x+d,h,z+.97,.44,.34,.035,0,'#689eb3');box(x+.92,h,z+d,.035,.34,.44,0,'#48768d')}}box(x,k,z,1.95,.16,2.04,0,'#ece8d9')}
function field(x,z){p3([[x-2,.02,z-2],[x+2,.02,z-2],[x+2,.02,z+2],[x-2,.02,z+2]],'#a8bc59');for(let i=-1.7;i<2;i+=.55)line3([[x+i,.03,z-1.9],[x+i,.03,z+1.9]],'#719d46',Math.max(1,zoom*.08))}
function local(x,z,a,u,v){return[x+Math.cos(a)*u-Math.sin(a)*v,z+Math.sin(a)*u+Math.cos(a)*v]}
function trainCar(p,lead,index){
 const t=trains[trainIndex],a=p.a,x=p.x,z=p.z,L=lead?2.65:2.45,ww=.94;
 const B=(u,y,v,l,h,w,color,top)=>{const q=local(x,z,a,u,v);box(q[0],y,q[1],l,h,w,a,color,top)};
 ellipseWorld(x,.055,z,1.5,.7,'#23473835');
 B(0,.15,0,L,.27,ww,'#3c515d');B(0,.42,0,L,.88,ww,t.color);B(0,.53,0,L,.17,ww+.015,t.stripe);B(-.06,1.3,0,L-.13,.18,ww+.01,t.roof,shade(t.roof,1.22));
 for(let v of [-.49,.49]){
  for(let u of [-.9,-.35,.2,.75]){
   if(lead&&u>.5&&t.nose===0)continue;
   B(u,.89,v,.35,.24,.035,'#284b61','#416c82');
  }
  if(lead&&t.nose===0){B(.85,.83,v,.48,.34,.035,'#2e4d60')}
  if(!lead){B(.88,.47,v,.34,.75,.025,doorOpen?'#203d48':'#c0d4db');B(.88,.93,v,.21,.21,.035,'#244c61')}
  for(let u of [-.81,.81]){const q=local(x,z,a,u,v);circleScreen(q[0],.21,q[1],.19,'#283b43');circleScreen(q[0],.21,q[1],.09,'#83979d')}
 }
 if(lead){B(L/2+.01,.88,0,.04,.28,.7,'#23475e');for(let v of [-.32,.32])B(L/2+.035,.6,v,.04,.12,.12,'#ffe9a1');B(L/2+.03,.39,0,.04,.14,.58,t.stripe);if(t.nose===2){B(L/2+.23,.46,0,.45,.44,.7,t.color);B(L/2+.21,.54,0,.46,.13,.71,t.stripe)}if(t.nose===3){B(.65,1.47,0,.23,.42,.22,'#263c42');B(.65,1.85,0,.34,.13,.34,'#152d36');if(speed>3){for(let k=0;k<3;k++){let q=local(x,z,a,-k*.42,0);circleScreen(q[0],2+k*.27,q[1],.12+k*.06,'#e9f0e9aa')}}}}
 if(!lead)B(-L/2-.1,.25,0,.22,.12,.22,'#293d49')
}
function stationDraw(st,i){let p=at(st.d),a=p.a;let q=local(p.x,p.z,a,0,1.8),x=q[0],z=q[1];const B=(u,y,v,l,h,w,col,top)=>{const f=local(x,z,a,u,v);box(f[0],y,f[1],l,h,w,a,col,top)};
 B(0,0,0,6.2,.18,2.1,'#b9a88c','#e1d3b7');B(0,.18,.22,5.5,.1,1.3,'#e9e5d8');for(let u of [-2.25,0,2.25])B(u,.27,.55,.11,1.75,.11,'#536b79');B(0,2.0,.48,5.5,.23,1.7,'#2e9fbe','#6ac5df');B(0,1.42,.62,2.6,.45,.1,'#fef4d4');
 let f=local(x,z,a,0,.62),screen=project(f[0],1.66,f[1]);if(zoom>10){ctx.font='bold '+clamp(zoom*.44,8,13)+'px Arial';ctx.textAlign='center';ctx.fillStyle='#31596b';ctx.fillText(st.name.replace('Stasiun ',''),...screen)}
 for(let j=0;j<3;j++){const f=local(x,z,a,-1.55+j*1.22,-.55);box(f[0],.2,f[1],.21,.37,.21,0,['#f1a74b','#5bb9e5','#d67cb0'][j]);circleScreen(f[0],.73,f[1],.15,'#f4c79d')}
 const q2=local(p.x,p.z,a,-3,.95);box(q2[0],0,q2[1],.12,1.65,.12,0,'#516a69');box(q2[0],1.5,q2[1],.38,.55,.3,0,'#314654');circleScreen(q2[0],1.81,q2[1],.13,mode==='drive'&&waiting&&i===stationIndex?'#fa6558':'#60e69b')
}
function drawTrack(){
 const r=route;const p=r.samples.map((p,i)=>[p[0],.055,p[1]]);line3(p,'#8f8067',zoom*1.25);line3(p,'#c0b39b',zoom*.98);
 for(let d=0;d<r.length;d+=.43){const p=at(d),a=p.a;let q1=local(p.x,p.z,a,0,-.59),q2=local(p.x,p.z,a,0,.59);line3([[q1[0],.09,q1[1]],[q2[0],.09,q2[1]]],'#745840',Math.max(1,zoom*.135))}
 if(testing&&typeof roadCrossingDeck==='function')roadCrossingDeck();
 for(const side of [-1,1]){let pts=[];for(let d=0;d<=r.length;d+=.15){const p=at(d),q=local(p.x,p.z,p.a,0,side*.36);pts.push([q[0],.13,q[1]])}let p=at(r.closed?0:r.length),q=local(p.x,p.z,p.a,0,side*.36);pts.push([q[0],.13,q[1]]);line3(pts,'#506572',Math.max(2,zoom*.12));line3(pts,'#e4e9e9',Math.max(1,zoom*.055))}
}
let decor=[];function random(seed){let x=Math.sin(seed*127.1+311.7)*43758.5453;return x-Math.floor(x)}
for(let i=0;i<115;i++){let x=(random(i*2+3)-.5)*34,z=(random(i*2+4)-.5)*25;decor.push({x,z,k:.65+random(i+145)*.65,r:random(i+237)})}
function nearTrack(x,z,dist){return route.samples.some(p=>Math.hypot(x-p[0],z-p[1])<dist)}
function render(){
 const th=themes[theme],p=at(position);if(camera===0){camX=0;camZ=0;angle=.72;tilt=.55;zoom=testing?Math.min(W/53,H/33):Math.min(W/39,H/27)*1.05}else if(camera===1){camX=p.x;camZ=p.z;angle=.72;tilt=.52;zoom=Math.min(W/12,H/7.5)}else{camX=p.x;camZ=p.z;angle=-p.a+.28;tilt=.34;zoom=Math.min(W/11,H/7)}
 cosA=Math.cos(angle);sinA=Math.sin(angle);ctx.setTransform(DPR,0,0,DPR,0,0);ctx.clearRect(0,0,W,H);
 let sky=ctx.createLinearGradient(0,0,0,H);sky.addColorStop(0,night===2?'#23395d':night===1?'#f2bda0':th.sky);sky.addColorStop(1,night===2?'#607c9e':night===1?'#ffdfb5':'#e0f4e5');ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
 ctx.fillStyle=night===2?'#f4efcb':'#fff4bf';ctx.beginPath();ctx.arc(W*.78,H*.15,Math.max(18,H*.055),0,Math.PI*2);ctx.fill();
 for(let i=0;i<5;i++){let x=(i*.237+.075)*W,y=H*(.11+(i%3)*.042);for(let j=0;j<3;j++){ctx.fillStyle=night===2?'#b0c0d033':'#ffffff90';ctx.beginPath();ctx.ellipse(x+j*20,y-(j%2)*7,24,9+j*2,0,0,7);ctx.fill()}}
 const grass=th.grass,side=th.side,bx=testing?MAP_COLS*MAP_SPACING/2+1.25:18,bz=testing?MAP_ROWS*MAP_SPACING/2+1.25:13;
 p3([[-bx,-.5,-bz],[bx,-.5,-bz],[bx,-.5,bz],[-bx,-.5,bz]],shade(side,.79));
 p3([[-bx,0,bz],[bx,0,bz],[bx,-.5,bz],[-bx,-.5,bz]],side);
 p3([[bx,0,-bz],[bx,0,bz],[bx,-.5,bz],[bx,-.5,-bz]],shade(side,.85));
 p3([[-bx,0,-bz],[bx,0,-bz],[bx,0,bz],[-bx,0,bz]],grass);
 if(!testing&&theme==='coast'){p3([[-18,.015,-13],[18,.015,-13],[18,.015,-10],[-18,.015,-10]],'#60c8e0');for(let j=0;j<5;j++)line3([[-18,.03,-12.8+j*.4],[18,.03,-12.8+j*.4]],'#9ee9ef',1.6)}
 if(!testing&&theme==='city'){p3([[-16,.025,-1],[16,.025,-1],[16,.025,1],[-16,.025,1]],'#829ba4');for(let x=-15;x<16;x+=2)line3([[x,.03,0],[x+.8,.03,0]],'#f9e6b6',2)}
 if(!testing&&theme==='valley'){for(const x of [-5,4])for(const z of [-3,3])if(!nearTrack(x,z,3))field(x,z)}
 for(let i=0;i<170;i++){let x=(random(i+344)-.5)*35,z=(random(i+790)-.5)*25;if((theme==='coast'&&z<-10)||nearTrack(x,z,.85))continue;ellipseWorld(x,.025,z,.11,.07,i%4===0?'#f6e48a':shade(grass,.88))}
 if(testing&&typeof townGround==='function')townGround();drawTrack();depthQueue=[];
 for(const o of decor){if(testing&&Math.abs(o.x)<MAP_COLS*MAP_SPACING/2&&Math.abs(o.z)<MAP_ROWS*MAP_SPACING/2)continue;if(nearTrack(o.x,o.z,1.9)||(theme==='coast'&&o.z<-10))continue;
  if(Math.abs(o.x)<4&&Math.abs(o.z)<4&&theme==='valley')continue;
  if(theme==='city'&&Math.abs(o.z)<1.7)continue;
  if(mode==='drive'&&!testing&&stations().some(st=>{let p=at(st.d),q=local(p.x,p.z,p.a,0,1.8);return Math.hypot(o.x-q[0],o.z-q[1])<3.4}))continue;
  if(theme==='mountain'&&o.r<.15)queue(o.x,o.z,()=>ridge(o.x,o.z,3.8,3.9+o.k,3.8,'#97b2ad'));
  else if(theme==='city'&&o.r<.35)queue(o.x,o.z,()=>tower(o.x,o.z,2.6+o.k*2.3,['#bed4d0','#f6d9af','#d3b9cc'][Math.floor(o.r*8)%3]));
  else if(o.r<.19)queue(o.x,o.z,()=>house(o.x,o.z,o.k,['#ffe0ad','#c9e6e5','#efb4a3'][Math.floor(o.r*20)%3]));
  else if(o.r<.62)queue(o.x,o.z,()=>tree(o.x,o.z,o.k,theme==='mountain'?1:0));
 }
 if(!testing||stations().length){stations().forEach((st,i)=>{const p=typeof stationAnchor==='function'?stationAnchor(st):at(st.d),q=local(p.x,p.z,p.a,0,1.8);queue(q[0],q[1],()=>stationDraw(st,i))})}
 if(testing&&typeof townObjects==='function')townObjects();if(typeof stationPeople==='function')stationPeople();
 for(let i=0;i<(typeof coachNumber!=="undefined"?coachNumber+1:3);i++){let d=position-i*3.95;if(!route.closed&&d<0)continue;let q=at(d),a0=at(d-1.1),a1=at(d+1.1);if(Math.hypot(a1.x-a0.x,a1.z-a0.z)>.02)q.a=Math.atan2(a1.z-a0.z,a1.x-a0.x);queue(q.x,q.z,()=>trainCar(q,i===0,i))}
 depthQueue.sort((a,b)=>a.d-b.d).forEach(o=>o.fn());
 // A clear marker above the moving locomotive.
 const mark=project(p.x,2.25,p.z);ctx.fillStyle='#ffca43';ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(mark[0],mark[1]+9);ctx.lineTo(mark[0]-7,mark[1]-1);ctx.lineTo(mark[0]+7,mark[1]-1);ctx.closePath();ctx.fill();ctx.stroke();ctx.font='bold 11px Arial';ctx.textAlign='center';ctx.fillStyle='#244759';ctx.fillText('KHAI',mark[0],mark[1]-7);
 if(night===2){ctx.fillStyle='#1a2d6136';ctx.fillRect(0,0,W,H)}else if(night===1){ctx.fillStyle='#feaa5b20';ctx.fillRect(0,0,W,H)}
}
let lastTime=performance.now(),frameNo=0;
function loop(t){const dt=clamp((t-lastTime)/1000,0,.05);lastTime=t;gamepad();if(mode!=='build'||testing){const diff=targetSpeed-speed;speed+=Math.sign(diff)*Math.min(Math.abs(diff),dt*(diff<0?42:18));if(speed<.05)speed=0;let step=speed*dt*.105;let next=position+step;
 if((mode==='drive'||testing)&&stations().length&&!waiting){const st=stations()[stationIndex%stations().length],dist=route.closed?mod(st.d-position,route.length):st.d-position;if(step>0&&dist>=-.03&&dist<=step+.03){position=st.d;targetSpeed=speed=0;waiting=true;served=false;step=0;next=position;toast('Tiba di '+st.name+'! Buka pintu.',true)}}
 if(!route.closed&&next>=route.length-.02){next=route.length-.02;targetSpeed=speed=0;if(step>0)toast('Sampai di ujung rel! Tekan Jalan untuk mengulang.',true)}
 position=route.closed?mod(next,route.length):next;travelled+=step;render();if(frameNo%5===0)updateHUD()
 }else if(frameNo%8===0)render();
 if(engineGain&&ac){engineGain.gain.setTargetAtTime(muted?0:Math.min(.025,speed*.00035),ac.currentTime,.12);engineOsc.frequency.setTargetAtTime(30+speed*.85,ac.currentTime,.1)}
 frameNo++;requestAnimationFrame(loop)}
resetRoute();drawGrid();requestAnimationFrame(loop);
