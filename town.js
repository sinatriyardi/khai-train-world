'use strict';
/* Khai's miniature town: the editor and simulation share the same tile coordinates. */
const TYPES=[['rail','🛤️','Rel'],['station','🚉','Stasiun'],['bridge','🌉','Jembatan'],['house','🏠','Rumah'],['road','🛣️','Jalan'],['park','🌳','Taman'],['pond','💧','Kolam'],['erase','🧹','Hapus']];
const typeMap=Object.fromEntries(TYPES.map(v=>[v[0],v]));
const townKey=(x,z)=>x+','+z, townXY=(x,z)=>({x:mapWorld(x,z)[0],z:mapWorld(x,z)[1]}), tileAt=(x,z)=>customPath.findIndex(p=>p[0]===x&&p[1]===z);
let townProps=loadLocal('town-props',{});if(!townProps||typeof townProps!=='object'||Array.isArray(townProps))townProps={};
let tool='rail',history=[],lastTownRoute=null,lastTownCoaches=-1,townStations=[],onboard=0,transfer=null,exiting=[],stationVisits=0;
const townSnapshot=()=>JSON.stringify({path:customPath,closed:customClosed,props:townProps});
function remember(){history.push(townSnapshot());if(history.length>35)history.shift()}
function saveTown(){saveLocal('town-props',townProps);saveLocal('path',{path:customPath,closed:customClosed});lastTownRoute=null}
function straightTile(i){if(i<0)return false;let p=customPath[i],a=customPath[i-1]||(customClosed?customPath.at(-1):null),b=customPath[i+1]||(customClosed?customPath[0]:null);return !!(a&&b&&a[0]+b[0]===2*p[0]&&a[1]+b[1]===2*p[1])}
function makePreset(){
 customPath=[];for(let x=1;x<=8;x++)customPath.push([x,1]);for(let z=2;z<=8;z++)customPath.push([8,z]);for(let x=7;x>=1;x--)customPath.push([x,8]);for(let z=7;z>=2;z--)customPath.push([1,z]);customClosed=true;
 townProps={'4,1':'station','5,8':'station','8,5':'bridge','1,4':'road','0,4':'road','2,4':'road','3,4':'road','4,4':'road','5,4':'road','6,4':'road','7,4':'road','4,3':'road','4,5':'road','4,6':'road','6,3':'road','6,2':'road','2,0':'house','4,0':'house','6,0':'house','8,0':'park','0,2':'house','0,6':'house','2,2':'house','3,2':'park','5,2':'house','7,2':'house','2,3':'park','3,5':'pond','5,5':'house','6,5':'park','7,6':'house','2,6':'house','3,7':'park','7,7':'house','9,2':'house','9,5':'pond','9,7':'house','1,9':'park','3,9':'house','6,9':'house','8,9':'park','9,9':'house'};tool='rail';saveTown()
}
// A new town begins empty; keep existing built towns and the optional example.
if(!loadLocal('free-first-rel-v8',false)){if(customPath.length===1&&customPath[0][0]===2&&customPath[0][1]===3&&!Object.keys(townProps).length){customPath=[];customClosed=false}saveLocal('free-first-rel-v8',true)}
const originalGrid=drawGrid;
function buildToolBar(){const p=$('palette');p.replaceChildren();for(const [id,ico,label]of TYPES){const b=document.createElement('button');b.className=id===tool?'active':'';b.innerHTML='<span>'+ico+'</span>'+label;b.setAttribute('aria-label','Pilih '+label);b.setAttribute('aria-pressed',String(id===tool));b.onclick=()=>{tool=id;drawGrid();tone(450,.085,'sine',.025)};p.append(b)}}
const instructions={rail:'Pilih petak kuning untuk menyambung rel. Sentuh awal rel untuk membuat lingkaran.',station:'Sentuh rel lurus untuk membangun stasiun penumpang.',bridge:'Sentuh rel lurus untuk membuat jembatan di atas air.',house:'Sentuh petak kosong untuk membangun rumah.',road:'Sentuh petak kosong atau rel lurus. Palang dan lampu lalu lintas muncul otomatis.',park:'Sentuh petak kosong untuk membuat taman.',pond:'Sentuh petak kosong untuk membuat kolam.',erase:'Sentuh objek untuk menghapusnya. Rel dihapus dari ujung.'};
drawGrid=function(){originalGrid();buildToolBar();const list=Array.from($('grid').children);
 for(let z=0;z<MAP_ROWS;z++)for(let x=0;x<MAP_COLS;x++){
  const cell=list[z*MAP_COLS+x];if(!cell)continue;const key=townKey(x,z),pr=townProps[key],idx=tileAt(x,z);const base=cell.onclick;
  if(pr&&typeMap[pr]){cell.dataset.prop=pr;if(pr!=='road'){const s=document.createElement('span');s.className='object-emoji';s.textContent=typeMap[pr][1];cell.append(s)}}
  if(pr==='road'&&typeof paintRoadTile==='function')paintRoadTile(cell,x,z);
  if(tool!=='rail'||(pr&&idx<0))cell.classList.toggle('next',false);
  cell.setAttribute('aria-label','Petak '+(x+1)+', '+(z+1)+(pr==='road'&&idx>=0?', perlintasan jalan dan rel':pr?', '+typeMap[pr][2]:idx>=0?', rel':', kosong'));
  cell.onclick=()=>{
   const k=townKey(x,z),i=tileAt(x,z),prop=townProps[k];
   if(tool==='rail'){
    if(prop&&i<0){toast('Hapus objek ini dulu, ya.');return}
    const before=townSnapshot();base();if(before!==townSnapshot()){history.push(before);saveTown();drawGrid()}return
   }
   if(tool==='erase'){
    if(prop){remember();delete townProps[k]}else if(i>=0&&i===customPath.length-1){remember();customClosed=false;customPath.pop()}else{toast(i>=0?'Hapus rel dari ujungnya.':'Petak ini sudah kosong.');return}
   }else if(tool==='station'||tool==='bridge'){
    if(!straightTile(i)){toast('Pilih bagian rel yang lurus.',true);return}
    remember();townProps[k]=tool;
   }else{
    if(tool==='road'&&i>=0){if(!straightTile(i)){toast('Pilih rel lurus untuk membuat perlintasan.',true);return}if(prop&&prop!=='road'){toast('Hapus stasiun atau jembatan lebih dulu.',true);return}}
    else if(i>=0){toast('Pilih petak yang tidak ada relnya.',true);return}
    remember();townProps[k]=tool;
   }
   tone(tool==='erase'?310:490,.12,'sine',.035);saveTown();drawGrid();
  }
 }
 $('tileCount').textContent='10×10 · '+customPath.length+' rel · '+Object.keys(townProps).length+' objek';$('buildHint').textContent=tool==='rail'&&customClosed?'Jalur melingkar siap! Pilih objek untuk mengisi kota.':tool==='rail'&&!customPath.length?'Sentuh petak kosong mana saja untuk rel pertama.':instructions[tool];$('undo').disabled=!history.length;$('test').disabled=customPath.length<2;saveTown()
};
$('preset').onclick=()=>{remember();makePreset();drawGrid();toast('Kota contoh siap dimainkan!',true)};
$('clear').onclick=()=>{remember();customPath=[];customClosed=false;townProps={};tool='rail';saveTown();drawGrid();toast('Ayo bangun kota baru!')};
$('undo').onclick=()=>{if(!history.length)return;const prev=JSON.parse(history.pop());customPath=prev.path;customClosed=prev.closed;townProps=prev.props;saveTown();drawGrid()};
const baseStations=stations;
function nearestD(x,z){let best=Infinity,d=0;route.samples.forEach((p,i)=>{let dist=(p[0]-x)**2+(p[1]-z)**2;if(dist<best){best=dist;d=route.lengths[i]}});return d}
stations=function(){
 if(!testing)return baseStations();
 if(lastTownRoute===route&&lastTownCoaches===coachNumber)return townStations;
 lastTownRoute=route;lastTownCoaches=coachNumber;let n=0;
 townStations=Object.entries(townProps).filter(([k,v])=>v==='station'&&straightTile(tileAt(...k.split(',').map(Number)))).map(([k])=>{
  const {x,z}=townXY(...k.split(',').map(Number)),anchor=nearestD(x,z),d=route.closed?mod(anchor+(coachNumber>0?3.95:0),route.length):clamp(anchor+(coachNumber>0?3.95:0),.05,route.length-.035);
  return {d,anchor,name:'Stasiun '+['Pelangi','Bintang','Matahari','Melati','Kencana','Ceria','Khai'][n++%7],key:k}
 }).sort((a,b)=>a.d-b.d);return townStations
};
function stationAnchor(st){const d=st.anchor??(st.d-(coachNumber>0?3.95:0));return at(d)}
function passengerDoor(st){let d=st.d-(coachNumber>0&& (route.closed||st.d>=3.95)?3.95:0),p=at(d);const a0=at(d-1.1),a1=at(d+1.1);if(Math.hypot(a1.x-a0.x,a1.z-a0.z)>.02)p.a=Math.atan2(a1.z-a0.z,a1.x-a0.x);let u=trains[trainIndex].nose===1?0:1.51;if(coachNumber===0||!route.closed&&st.d<3.95)u=trains[trainIndex].nose===0?.95:trains[trainIndex].nose===3?-1.3:0;const q=local(p.x,p.z,p.a,u,.49);return {x:q[0],z:q[1],y:.48,a:p.a}}
const baseMode=modeSet;modeSet=function(m){if(m===mode&&m!=='build')return;transfer=null;exiting=[];onboard=0;stationVisits=0;doorOpen=false;baseMode(m);if(m==='build'&&!testing){$('modeTitle').textContent='Kota Mini';drawGrid()}townUI()};
document.querySelectorAll('.mode').forEach(b=>b.onclick=()=>{audioStart();modeSet(b.dataset.mode)});
const baseTest=startTest;startTest=function(){if(customPath.length<2){toast('Sambungkan minimal dua petak rel!',true);return}transfer=null;exiting=[];onboard=0;visited.clear();saveTown();baseTest();if(testing){camera=0;$('camera').textContent='📷 Peta 3D';$('viewLabel').textContent='🏘️ Kota buatan Khai';$('modeTitle').textContent='Kota Mini · Kereta beroperasi';townUI();updateHUD()}};
$('test').onclick=()=>startTest();$('editTown').onclick=()=>modeSet('build');
let routeListKey='';
function townUI(){
 $('editTown').classList.toggle('hidden',!testing);$('routeProgress').classList.toggle('hidden',!(mode==='drive'||testing));if(testing)$('viewLabel').textContent='🏘️ Kota buatan Khai';
 const stops=(mode==='drive'||testing)?stations():[],key=stops.map(s=>s.name).join('|');if(key!==routeListKey){routeListKey=key;const e=$('routeStops');e.replaceChildren();for(const st of stops){const d=document.createElement('div');d.innerHTML='<i></i>'+st.name.replace('Stasiun ','');e.append(d)}if(!stops.length&&testing){const d=document.createElement('div');d.textContent='Belum ada stasiun';e.append(d)}}
}
const townSync=syncModes;syncModes=function(){townSync();townUI()};
const townHUD=updateHUD;updateHUD=function(){townHUD();townUI();$('passengerCount').textContent='👥 '+onboard+' di kereta · '+passengers+' naik';Array.from($('routeStops').children).forEach((b,i)=>{b.classList.toggle('current',i===stationIndex);b.classList.toggle('done',visited.has(i))});if(transfer&&!transfer.done){$('missionIcon').textContent='👥';$('missionLabel').textContent='PENUMPANG NAIK & TURUN';$('distance').textContent='Tunggu sampai semua penumpang masuk.'}};
function beginTransfer(){
 const st=stations()[stationIndex%stations().length];if(!st)return;
 const p=stationAnchor(st),door=passengerDoor(st),leave=Math.min(onboard,2),enter=3,people=[];
 const atPlatform=(u,v)=>{const xy=local(p.x,p.z,p.a,u,v);return{x:xy[0],z:xy[1],y:.25}};
 for(let i=0;i<leave;i++){people.push({kind:'out',start:{...door},end:atPlatform(-2.05+i*.75,2.23),delay:i*.45,duration:1.55,seed:i+8})}
 for(let i=0;i<enter;i++){people.push({kind:'in',start:atPlatform(-1.3+i*1.2,1.75),end:{...door},delay:leave*.49+.25+i*.53,duration:1.75,seed:i+1})}
 const duration=Math.max(...people.map(a=>a.delay+a.duration))+.22;
 transfer={st,people,started:performance.now(),duration,done:false,leave,enter,priorCamera:camera};if(camera===0||camera===3){camera=1;$('camera').textContent='📷 Ikuti kereta';syncModes()}toast('Penumpang turun dan naik. Tunggu sebentar, ya!',true)
}
function finishTransfer(){
 if(!transfer||transfer.done)return;transfer.done=true;onboard=Math.max(0,onboard-transfer.leave)+transfer.enter;passengers+=transfer.enter;saveLocal('passengers',passengers);visited.add(stationIndex);stationVisits++;served=true;award();badge('station');if(visited.size>=3)badge('all');toast('Penumpang selesai! Tutup pintu, lalu berangkat. ⭐',true);updateHUD()
}
doors=function(){
 audioStart();if(speed>1.5){toast('Kereta harus berhenti dulu.',true);return}if(transfer&&!transfer.done&&doorOpen){toast('Tunggu penumpang selesai naik dan turun.',true);return}
 targetSpeed=0;doorOpen=!doorOpen;tone(doorOpen?530:400,.22);
 if(doorOpen&&waiting&&!served&&(mode==='drive'||testing)&&stations().length){beginTransfer()}else toast(doorOpen?'Pintu dibuka.':'Pintu ditutup.',true);updateHUD()
};
$('doors').onclick=()=>doors();
const townGo=go;go=function(){if(transfer&&!transfer.done){toast('Tunggu penumpang selesai naik dan turun.');return}if(waiting&&served&&!doorOpen){if(transfer&&camera===1&&(transfer.priorCamera===0||transfer.priorCamera===3)){camera=transfer.priorCamera;$('camera').textContent=['📷 Peta 3D','📷 Ikuti kereta','📷 Sisi kereta','📷 Kabin'][camera];syncModes()}if(transfer)for(const m of transfer.people.filter(p=>p.kind==='out'))exiting.push({start:m.end,end:{x:m.end.x+Math.cos(m.seed)*.7,z:m.end.z+Math.sin(m.seed)*.7,y:.25},seed:m.seed,t:performance.now()/1000});transfer=null}townGo()};$('go').onclick=()=>go();
// Detailed gabled houses, layered trim, roof shingles, gardens and porches.
house=function(x,z,k=1,color='#ffe0b0'){
 const B=(u,y,v,l,h,w,c,t=c)=>box(x+u*k,y*k,z+v*k,l*k,h*k,w*k,0,c,t);
 const P=(pts,c)=>p3(pts.map(([u,y,v])=>[x+u*k,y*k,z+v*k]),c);
 const line=(pts,c,w)=>line3(pts.map(([u,y,v])=>[x+u*k,y*k,z+v*k]),c,Math.max(.6,w*k*zoom));
 ellipseWorld(x,.008,z,1.44*k,1.24*k,'#315c3b32');
 B(0,0,0,2.45,.13,2.02,'#a0af8f','#c9ccb0');B(0,.13,0,2.12,1.23,1.64,color,shadeHexSafe(color,.95));B(0,.13,0,2.14,.15,1.67,'#9b998b');
 P([[-1.06,1.36,-.82],[-1.06,1.36,.82],[-1.06,2.06,0]],'#c7b99f');P([[1.06,1.36,-.82],[1.06,1.36,.82],[1.06,2.06,0]],shadeHexSafe(color,.85));
 const roofColor= ['#a34f3b','#a76045','#6e858c','#a96b36'][Math.floor(random(Math.round((x+31)*7+z*13))*4)];
 P([[-1.23,1.37,-1.01],[1.23,1.37,-1.01],[1.23,2.08,0],[-1.23,2.08,0]],shadeHexSafe(roofColor,1.14));P([[-1.23,2.08,0],[1.23,2.08,0],[1.23,1.37,1.01],[-1.23,1.37,1.01]],roofColor);
 for(let i=1;i<5;i++){let v=i*.2;for(let sign of [-1,1])line([[-1.23,2.086-.71*v,sign*v],[1.23,2.086-.71*v,sign*v]],shadeHexSafe(roofColor,.80),.017)}
 for(let i=0;i<8;i++){let u=-1.1+i*.30;for(let sign of [-1,1])line([[u,2.08,0],[u,1.38,sign*1.0]],shadeHexSafe(roofColor,.88),.012)}
 line([[-1.25,2.095,0],[1.25,2.095,0]],shadeHexSafe(roofColor,.79),.06);
 B(.68,1.70,-.34,.24,.49,.25,'#bd8063','#9a6553');B(.68,2.17,-.34,.31,.09,.32,'#8b6656');
 // Front glazing, solid door, awning, steps and decorative planter.
 for(let u of [-.62,.62]){B(u,.61,.829,.53,.48,.055,'#f9f0db');B(u,.66,.865,.40,.37,.024,night===2?'#fce6a4':'#416e87');B(u,.66,.881,.035,.37,.011,'#e6eae2');B(u,.83,.884,.40,.032,.011,'#e6eae2');B(u,.57,.88,.59,.09,.10,'#b0987e');B(u,.54,.96,.53,.09,.14,'#b5724d');for(let j=0;j<3;j++){B(u-.13+j*.13,.63,.98,.065,.09,.065,'#629b58')}}
 B(0,.17,.84,.42,.80,.046,'#f8e1c3');B(0,.20,.872,.33,.74,.035,'#73534b');B(.1,.52,.901,.05,.055,.015,'#e6bd6d');
 B(0,.12,1.02,.73,.10,.44,'#bfbcb0');B(0,.02,1.20,.85,.11,.38,'#d8d2c1');
 P([[-.45,1.12,.81],[.45,1.12,.81],[.50,.98,1.25],[-.50,.98,1.25]],shadeHexSafe(roofColor,1.03));
 for(let side of [-1,1]){B(side*1.067,.64,0,.055,.48,.53,'#f5ecd6');B(side*1.101,.69,0,.022,.37,.42,night===2?'#ffe5a2':'#4e7c90');B(side*1.117,.69,0,.011,.37,.035,'#e9e2d3')}
};
function shadeHexSafe(c,k){if(!c||c[0]!=='#'||c.length!==7)return c;return shade(c,k)}
function square(x,z,w,h,col,y=.02){p3([[x-w/2,y,z-h/2],[x+w/2,y,z-h/2],[x+w/2,y,z+h/2],[x-w/2,y,z+h/2]],col)}
function bridgeDirection(key){let i=tileAt(...key.split(',').map(Number)),p=customPath[i],a=customPath[i-1]||customPath.at(-1),b=customPath[i+1]||customPath[0];return Math.atan2(b[1]-a[1],b[0]-a[0])}
function bridgeDeck(x,z,key){
 const a=bridgeDirection(key),Q=(u,y,v)=>{let p=local(x,z,a,u,v);return[p[0],y,p[1]]};
 p3([Q(-1.6,.029,-1.6),Q(1.6,.029,-1.6),Q(1.6,.029,1.6),Q(-1.6,.029,1.6)],'#4ab7d1');
 for(let i=-1.3;i<1.5;i+=.52)line3([Q(i,.034,-1.5),Q(i+.24,.034,-.85)],'#b3e9ee',Math.max(1,zoom*.045));
 p3([Q(-1.6,.043,-.70),Q(1.6,.043,-.70),Q(1.6,.043,.70),Q(-1.6,.043,.70)],'#9c9b91')
}
function bridgeRails(x,z,k){const a=bridgeDirection(k),Q=(u,y,v)=>{let p=local(x,z,a,u,v);return[p[0],y,p[1]]};
 for(const v of [-.86,.86]){line3([Q(-1.58,.21,v),Q(1.58,.21,v)],'#657d87',Math.max(1.2,zoom*.12));line3([Q(-1.5,1.02,v),Q(1.5,1.02,v)],'#8399a1',Math.max(1.4,zoom*.12));for(let u=-1.5;u<1.6;u+=.75){line3([Q(u,.18,v),Q(u,1.04,v)],'#657c84',Math.max(1.2,zoom*.08));if(u<1.4)line3([Q(u,1.02,v),Q(Math.min(1.5,u+.75),.22,v)],'#7b929a',Math.max(1,zoom*.065))}}
}
function townGround(){
 if(typeof renderRoadGround==='function')renderRoadGround();
 for(const[k,pr]of Object.entries(townProps)){const [gx,gz]=k.split(',').map(Number),{x,z}=townXY(gx,gz);
  if(pr==='pond'){square(x,z,3.02,3.02,'#c6d9a0');ellipseWorld(x,.028,z,1.35,1.18,'#56bacc');ellipseWorld(x-.2,.032,z,.95,.73,'#76d5df');for(let j=0;j<3;j++)line3([[x-.65+j*.25,.04,z-.35+j*.25],[x-.15+j*.25,.04,z-.35+j*.25]],'#c9f7f1',Math.max(1,zoom*.035))}

  if(pr==='bridge'&&straightTile(tileAt(gx,gz)))bridgeDeck(x,z,k);
  if(pr==='park')square(x,z,2.95,2.95,'#83bf70');
 }
}
function car(x,z,a,color){box(x,.07,z,.70,.26,.40,a,color);box(x-.035,.33,z,.38,.19,.36,a,'#7797aa','#b3cbd6');for(let u of [-.25,.25])for(let v of [-.205,.205]){const q=local(x,z,a,u,v);circleScreen(q[0],.08,q[1],.085,'#33444b')}}
function townObjects(){
 if(typeof renderRoadObjects==='function')renderRoadObjects();
 const t=performance.now()/1000;
 for(const[k,pr]of Object.entries(townProps)){const [gx,gz]=k.split(',').map(Number),{x,z}=townXY(gx,gz);
  if(pr==='house'){const palette=['#ffe3b6','#d9e4ec','#f3c5b6','#f7f0d1','#d5e2c2'];const c=palette[Math.floor(random(gx*31+gz*17)*palette.length)];queue(x,z,()=>house(x,z,.88,c));
   // A resident strolling around their front garden, without stepping onto the railway.
   const qx=x+Math.sin(t*.7+gx)*.72,qz=z+1.22;queue(qx,qz,()=>person(qx,qz,.02,t*5+gz,gx+gz,0,true,.70));
  }else if(pr==='park'){queue(x,z,()=>{tree(x-.68,z-.55,.75);tree(x+.69,z+.35,.7);box(x,.015,z-.52,1.1,.08,.48,0,'#b5a989','#dad0aa');box(x,.10,z-.52,.86,.11,.29,0,'#977654');box(x,.21,z-.66,.86,.20,.07,0,'#b58d61')})}
  else if(pr==='bridge'&&straightTile(tileAt(gx,gz)))queue(x,z,()=>bridgeRails(x,z,k));

 }
}
// 3D station terminal and passenger platform.
stationDraw=function(st,i){const p=stationAnchor(st),a=p.a,q=local(p.x,p.z,a,0,1.67),x=q[0],z=q[1];
 const B=(u,y,v,l,h,w,c,top=c)=>{const xy=local(x,z,a,u,v);box(xy[0],y,xy[1],l,h,w,a,c,top)};
 B(0,0,0,4.5,.24,2.13,'#b3ab9b','#e5dbbf');B(0,.24,-.93,4.43,.035,.10,'#ddba43');B(0,.24,.74,4.30,.025,.38,'#cbd1c9');
 B(0,.24,.69,2.92,.95,1.13,'#e5d6ae','#eee7d2');B(0,1.19,.69,3.13,.16,1.31,'#577c86','#92bbc0');B(0,.24,.10,.37,.72,.045,'#566c75');for(let u of [-.87,.87]){B(u,.67,.10,.56,.35,.048,'#587b92');B(u,.67,.072,.027,.35,.013,'#e4e8df')}
 for(let u of [-1.92,1.92])B(u,.25,-.50,.10,1.19,.10,'#667e86');
 B(0,1.44,-.32,4.25,.17,1.51,'#366b87','#72b7c9');B(0,1.27,-1.08,2.28,.31,.07,'#f8f4e6');
 const sign=local(x,z,a,0,-1.12),s=project(sign[0],1.41,sign[1]);ctx.font='bold '+clamp(zoom*.28,8,15)+'px Arial';ctx.textAlign='center';ctx.fillStyle='#214c61';ctx.fillText(st.name.replace('Stasiun ',''),s[0],s[1]);
 for(let u of [-1.42,1.42]){B(u,.25,.09,.53,.13,.26,'#b4aa89');B(u,.38,.09,.53,.09,.26,'#7d6952');B(u,.48,.25,.54,.23,.055,'#8e785c')}
 const signal=local(p.x,p.z,a,-2.4,.84);box(signal[0],0,signal[1],.075,1.38,.075,0,'#708184');box(signal[0],1.24,signal[1],.27,.42,.23,0,'#354b53');circleScreen(signal[0],1.48,signal[1],.078,waiting&&i===stationIndex?'#f4715c':'#77e9a9');
};
// People with articulated legs, arms, body, face and walking motion.
const shirts=['#ed9966','#529ac7','#ecbe55','#60b58d','#b582c3','#ee887a'],skins=['#e5b388','#d79e70','#b77f58','#f2c8a1'];
function person(x,z,y,phase,seed,angle=0,walking=false,k=.88){
 const c=shirts[mod(seed,shirts.length)],skin=skins[mod(seed,skins.length)],swing=walking?Math.sin(phase)*.12:0,shift=walking?Math.abs(Math.sin(phase))*.02:0;
 const pt=(u,h,v)=>{const q=local(x,z,angle,u*k,v*k);return[q[0],y+h*k+shift,q[1]]};
 const L=(u,h,v,l,hh,w,col)=>{const q=local(x,z,angle,u*k,v*k);box(q[0],y+h*k+shift,q[1],l*k,hh*k,w*k,angle,col)};
 ellipseWorld(x,y+.003,z,.14*k,.11*k,'#21453622');
 for(const sign of [-1,1]){const hip=pt(0,.38,sign*.064),foot=pt(sign*swing,.055,sign*.067);line3([hip,foot],'#405261',Math.max(1.3,zoom*.072*k));L(sign*swing,.015,sign*.068,.13,.055,.075,'#343f42')}
 L(0,.34,0,.17,.23,.22,c);for(const sign of [-1,1]){const shoulder=pt(0,.53,sign*.139),hand=pt(-sign*swing,.34,sign*.14);line3([shoulder,hand],skin,Math.max(1.2,zoom*.06*k))}
 circleScreen(x,y+.69*k+shift,z,.108*k,skin);const head=pt(-.018,.743,0);circleScreen(head[0],head[1],head[2],.079*k,'#4e3e37');
}
function stationPeople(){
 const time=performance.now()/1000;
 if(transfer&&!transfer.done&&time-transfer.started/1000>=transfer.duration)finishTransfer();
 if(!testing&&(mode==='garage'||mode==='quiz'))return;
 exiting=exiting.filter(m=>time-m.t<4);for(const m of exiting){const f=clamp((time-m.t)/3,0,1),x=lerp(m.start.x,m.end.x,f),z=lerp(m.start.z,m.end.z,f);queue(x,z,()=>person(x,z,.25,time*10,m.seed,Math.atan2(m.end.z-m.start.z,m.end.x-m.start.x),f<1,.87))}
 const stops=stations();
 for(let i=0;i<stops.length;i++){const st=stops[i],a=stationAnchor(st),active=transfer&&transfer.st.name===st.name&&waiting;
  if(!active){for(let j=0;j<3;j++){let q=local(a.x,a.z,a.a,-1.24+j*1.16,1.35+Math.sin(time+j)*.05);queue(q[0],q[1],()=>person(q[0],q[1],.25,time*3,j+i*3,a.a,false,.85))}}
 }
 if(transfer){
  const elapsed=time-transfer.started/1000;
  for(const m of transfer.people){const t=clamp((elapsed-m.delay)/m.duration,0,1);if(m.kind==='in'&&t>=1||m.kind==='out'&&t===0)continue;if(m.kind==='out'&&elapsed>m.delay+m.duration+5)continue;
   const x=lerp(m.start.x,m.end.x,t),z=lerp(m.start.z,m.end.z,t),y=lerp(m.start.y,m.end.y,t),a=Math.atan2(m.end.z-m.start.z,m.end.x-m.start.x);queue(x,z,()=>person(x,z,y,elapsed*12+m.seed,m.seed,a,t>0&&t<1,.87))
  }
 }
}
function cabTown(pp){const objs=[];for(const[k,pr]of Object.entries(townProps)){const {x,z}=townXY(...k.split(',').map(Number));let a=pp(x,0,z);if(a&&a[2]>1&&a[2]<30)objs.push({x,z,pr,a})}objs.sort((a,b)=>b.a[2]-a.a[2]);for(const {x,z,pr,a}of objs){const face=(pts,c)=>{const q=pts.map(p=>pp(...p));if(q.every(Boolean))poly(q.map(p=>p.slice(0,2)),c)};
 if(pr==='house'){face([[x-1,0,z+.8],[x+1,0,z+.8],[x+1,1.3,z+.8],[x-1,1.3,z+.8]],'#e4d5b3');face([[x+1,0,z-.8],[x+1,0,z+.8],[x+1,1.3,z+.8],[x+1,1.3,z-.8]],'#c6b899');face([[x-1.2,1.3,z-.9],[x+1.2,1.3,z-.9],[x+1.2,2,z],[x-1.2,2,z]],'#b87554');face([[x-1.2,2,z],[x+1.2,2,z],[x+1.2,1.3,z+.9],[x-1.2,1.3,z+.9]],'#ad624d');for(let u of [-.55,.55])face([[x+u-.18,.6,z+.81],[x+u+.18,.6,z+.81],[x+u+.18,.96,z+.81],[x+u-.18,.96,z+.81]],'#49758e')}
 else if(pr==='park'){let b=pp(x,1.7,z);if(b){ctx.fillStyle='#4f9c61';ctx.beginPath();ctx.arc(b[0],b[1],clamp(170/a[2],4,55),0,7);ctx.fill()}}
 else if(pr==='bridge'){const key=Object.keys(townProps).find(k=>{const p=townXY(...k.split(',').map(Number));return p.x===x&&p.z===z});if(!key||!straightTile(tileAt(...key.split(',').map(Number))))continue;let dir=bridgeDirection(key);for(const v of [-.83,.83]){const Q=(u,y)=>{const r=local(x,z,dir,u,v);return[r[0],y,r[1]]};for(let u=-1.5;u<1.5;u+=.75)face([Q(u,.13),Q(u+.72,.13),Q(u+.72,.87),Q(u+.65,.87),Q(u+.65,.26),Q(u,.26)],'#819ba4')}}
 }}
const previousWorldRender=render;render=function(){if(transfer&&!transfer.done&&performance.now()-transfer.started>=transfer.duration*1000)finishTransfer();previousWorldRender()};
modeSet('build');drawGrid();townUI();
