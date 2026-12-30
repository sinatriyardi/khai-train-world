'use strict';
const loadLocal=(key,fallback)=>{try{return JSON.parse(localStorage.getItem('ktw2-'+key))??fallback}catch(e){return fallback}};
const saveLocal=(key,val)=>{try{localStorage.setItem('ktw2-'+key,JSON.stringify(val))}catch(e){}};
let coachNumber=clamp(Number(loadLocal('coaches',2)),0,4), paintChoice=loadLocal('paint',{}), rainOn=false, passengers=Number(loadLocal('passengers',0))||0, badgesEarned=new Set(loadLocal('badges',[])), visited=new Set(), quizKind='countColor', quizAnswer=null, quizDone=false, quizText='', quizTurns=0;
const originalColors=trains.map(t=>({color:t.color,stripe:t.stripe}));
const colors=[{name:'Asli',value:null},{name:'Merah',value:'#df5255'},{name:'Biru',value:'#2598da'},{name:'Hijau',value:'#38ac76'},{name:'Kuning',value:'#edb736'},{name:'Ungu',value:'#985ace'},{name:'Merah muda',value:'#e77eaa'}];
function applyPaint(i){const p=paintChoice[i];trains[i].color=p||originalColors[i].color;trains[i].stripe=p?shadeHex(p,.62):originalColors[i].stripe}
function shadeHex(c,f){const n=parseInt(c.slice(1),16);return '#'+[n>>16,n>>8&255,n&255].map(x=>Math.round(x*f).toString(16).padStart(2,'0')).join('')}
trains.forEach((t,i)=>applyPaint(i));function redrawThumbs(){document.querySelectorAll('.train-option').forEach((el,i)=>thumb(el.querySelector('canvas'),trains[i]))}redrawThumbs();
const badgeList=[['station','🚉','Masinis Baik','Jemput penumpang pertama'],['builder','🛤️','Ahli Rel','Jalankan rel buatanmu'],['paint','🎨','Seniman Kereta','Pilih warna kereta'],['wash','🫧','Kereta Kinclong','Cuci kereta'],['quiz','🧩','Kereta Pintar','Jawab satu pertanyaan'],['explore','🌍','Penjelajah','Jelajahi 100 meter'],['five','🌟','Bintang Khai','Kumpulkan lima bintang'],['all','🏅','Sahabat Kereta','Kunjungi tiga stasiun']];
function badge(id){if(badgesEarned.has(id))return;badgesEarned.add(id);saveLocal('badges',[...badgesEarned]);const b=badgeList.find(x=>x[0]===id);if(b){toast('Lencana baru: '+b[1]+' '+b[2]);}renderBadges()}
function renderBadges(){const e=$('badges');e.replaceChildren();for(const [id,icon,name,desc]of badgeList){const el=document.createElement('div');el.className='badge-card'+(badgesEarned.has(id)?' unlocked':'');el.innerHTML='<span>'+ (badgesEarned.has(id)?icon:'🔒')+'</span><b>'+name+'</b><small>'+desc+'</small>';e.append(el)}}
$('albumBtn').onclick=()=>{renderBadges();$('album').showModal()};$('closeAlbum').onclick=$('closeAlbum2').onclick=()=>$('album').close();renderBadges();
const oldAward=award;award=function(){oldAward();if(starCount>=5)badge('five')};
const oldDoors=doors;doors=function(){const was=served;oldDoors();if(!was&&served&&mode==='drive'){passengers+=3;saveLocal('passengers',passengers);visited.add(stationIndex);badge('station');if(visited.size===3)badge('all');updateHUD()}};
$('doors').onclick=()=>doors();
const oldTest=startTest;startTest=function(){const was=testing;oldTest();if(testing&&!was){badge('builder');syncModes()}};
$('test').onclick=()=>startTest();
const oldGrid=drawGrid;drawGrid=function(){oldGrid();saveLocal('path',{path:customPath,closed:customClosed})};
const savedPath=loadLocal('path',null);if(savedPath&&Array.isArray(savedPath.path)&&savedPath.path.length<=MAP_COLS*MAP_ROWS){customPath=savedPath.path;customClosed=customPath.length>=4&&!!savedPath.closed;drawGrid()}
$('preset').onclick=()=>{customPath=[[2,1],[3,1],[4,1],[5,1],[6,1],[6,2],[6,3],[6,4],[6,5],[5,5],[4,5],[3,5],[2,5],[2,4],[2,3],[2,2]];customClosed=true;drawGrid();toast('Rel melingkar siap dimainkan!',true)};
function refreshGarage(){const sw=$('swatches');sw.replaceChildren();for(const c of colors){const b=document.createElement('button');b.className='swatch'+((paintChoice[trainIndex]||null)===c.value?' selected':'');b.setAttribute('aria-label','Warna '+c.name);b.title=c.name;b.style.background=c.value||'linear-gradient(145deg,#faf3de 0 48%,#ef773b 49% 64%,#dfe4e3 65%)';b.textContent=(paintChoice[trainIndex]||null)===c.value?'✓':'';b.onclick=()=>{paintChoice[trainIndex]=c.value;applyPaint(trainIndex);saveLocal('paint',paintChoice);redrawThumbs();refreshGarage();tone(420,.16);badge('paint');speak(c.name)};sw.append(b)}$('coachCount').textContent=coachNumber;$('coachMinus').disabled=coachNumber<=0;$('coachPlus').disabled=coachNumber>=4}
function coachChange(n){coachNumber=clamp(coachNumber+n,0,4);saveLocal('coaches',coachNumber);refreshGarage();tone(390,.1);speak(coachNumber+' gerbong')}
$('coachMinus').onclick=()=>coachChange(-1);$('coachPlus').onclick=()=>coachChange(1);let washing=false;
$('wash').onclick=()=>{if(washing)return;washing=true;$('wash').disabled=true;$('wash').textContent='🫧 Sedang dicuci…';let b=$('bubbles');b.replaceChildren();for(let i=0;i<30;i++){const e=document.createElement('i');e.className='bubble';e.style.setProperty('--x',Math.random()*100+'%');e.style.setProperty('--sz',(23+Math.random()*53)+'px');e.style.setProperty('--delay',Math.random()*.65+'s');b.append(e)}tone(320,.4,'sine',.04);speak('Ayo cuci kereta!');setTimeout(()=>{washing=false;$('wash').disabled=false;$('wash').textContent='🫧 Cuci kereta';b.replaceChildren();if(!badgesEarned.has('wash'))award();badge('wash');toast('Kereta bersih dan berkilau! ✨',true)},2000)};
document.querySelectorAll('.train-option').forEach(b=>{const prev=b.onclick;b.onclick=()=>{prev();if(mode==='garage')refreshGarage()}});
function shuffle(arr){for(let i=arr.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[arr[i],arr[j]]=[arr[j],arr[i]]}return arr}
let colorCountTurns=0;
function newQuiz(){quizDone=false;quizTurns++;$('quizFeedback').textContent='Pilih jawaban yang benar!';$('nextQuiz').classList.add('hidden');$('countMode').classList.toggle('selected',quizKind==='count');$('colorMode').classList.toggle('selected',quizKind==='color');$('countColorMode').classList.toggle('selected',quizKind==='countColor');$('quizTarget').classList.add('hidden');const cars=$('quizTrain'),opts=$('quizOptions');cars.replaceChildren();opts.replaceChildren();const locomotive=document.createElement('span');locomotive.className='quiz-loco';locomotive.textContent='🚂';cars.append(locomotive);
 let amount=quizKind==='count'?1+Math.floor(Math.random()*5):3,paint=colors[1+Math.floor(Math.random()*6)],choices,carPaints=[];
 if(quizKind==='count'){
  quizAnswer=amount;quizText='Ada berapa gerbong?';choices=shuffle([amount,...shuffle([1,2,3,4,5].filter(i=>i!==amount)).slice(0,2)]);carPaints=Array.from({length:amount},(_,i)=>colors[1+i%6])
 }else if(quizKind==='countColor'){
  if(colorCountTurns++===0)paint=colors[3];amount=4+Math.floor(Math.random()*3);let count=1+Math.floor(Math.random()*(amount-1));quizAnswer=count;quizText='Berapa jumlah gerbong berwarna '+paint.name.toLowerCase()+'?';choices=shuffle([count,...shuffle([1,2,3,4,5,6].filter(i=>i!==count&&i<=amount)).slice(0,2)]);
  const other=colors.slice(1).filter(c=>c!==paint);carPaints=shuffle([...Array(count).fill(paint),...Array.from({length:amount-count},()=>other[Math.floor(Math.random()*other.length)])]);
  $('quizTarget').classList.remove('hidden');$('quizTarget').style.backgroundColor=paint.value;$('quizTarget').setAttribute('aria-label',paint.name);
 }else{quizAnswer=paint.name;quizText='Apa warna gerbong ini?';choices=shuffle([paint,...shuffle(colors.slice(1).filter(c=>c!==paint)).slice(0,2)]);carPaints=Array(amount).fill(paint)}
 $('question').textContent=quizText;if(quizKind==='countColor')$('quizFeedback').textContent='Ketuk gerbong untuk menandai, lalu pilih jumlahnya.';
 for(const c of carPaints){const e=document.createElement(quizKind==='countColor'?'button':'span');e.className='quiz-car';e.style.setProperty('--car',c.value);e.setAttribute('aria-label','Gerbong '+c.name.toLowerCase());e.dataset.color=c.name;e.innerHTML='<i></i><i></i>';if(quizKind==='countColor'){e.setAttribute('aria-pressed','false');let marked=false;e.onclick=()=>{if(quizDone)return;marked=!marked;e.classList.toggle('marked',marked);e.setAttribute('aria-pressed',String(marked))}}cars.append(e)}
 for(const choice of choices){const b=document.createElement('button');const answer=typeof choice==='number'?choice:choice.name;b.textContent=answer;if(typeof choice==='object'){b.className='color-choice';b.style.setProperty('--choice',choice.value)}b.onclick=()=>{if(quizDone)return;if(answer===quizAnswer){quizDone=true;b.classList.add('correct');$('quizFeedback').textContent='Hebat, Khai! Jawabannya benar! ⭐';speak('Hebat, Khai! Jawabannya benar!');award();badge('quiz');$('nextQuiz').classList.remove('hidden');for(const x of opts.children)x.disabled=true}else{b.classList.add('retry');$('quizFeedback').textContent=quizKind==='countColor'?'Hitung hanya gerbong '+paint.name.toLowerCase()+', ya!':'Tidak apa-apa. Coba lagi, ya!';speak('Coba lagi, ya!');setTimeout(()=>b.classList.remove('retry'),500)}};opts.append(b)}
 speak(quizText);
}
$('countMode').onclick=()=>{quizKind='count';newQuiz()};$('colorMode').onclick=()=>{quizKind='color';newQuiz()};$('countColorMode').onclick=()=>{quizKind='countColor';newQuiz()};$('readQuiz').onclick=()=>speak(quizText);$('nextQuiz').onclick=newQuiz;
function syncModes(){const driving=mode==='drive'||mode==='free'||testing,build=mode==='build'&&!testing;
 $('builder').classList.toggle('hidden',!build);$('garage').classList.toggle('hidden',mode!=='garage');$('quiz').classList.toggle('hidden',mode!=='quiz');$('controls').classList.toggle('hidden',!driving);$('overlay').classList.toggle('hidden',!driving);$('routeProgress').classList.toggle('hidden',mode!=='drive');$('camera').classList.toggle('hidden',!driving);$('weather').classList.toggle('hidden',!driving);$('rain').classList.toggle('hidden',!driving);$('cabBadge').classList.toggle('hidden',!(driving&&camera===3));$('viewLabel').classList.toggle('hidden',!driving);
 document.querySelectorAll('.mode').forEach(b=>b.classList.toggle('active',b.dataset.mode===mode));document.querySelector('.compass').classList.toggle('hidden',!driving||camera===3)}
const oldMode=modeSet;modeSet=function(m){if(m===mode&&m!=='build')return;if(m==='garage'||m==='quiz'){mode=m;testing=false;speed=targetSpeed=0;doorOpen=false;camera=0;$('modeTitle').textContent=m==='garage'?'Bengkel Kereta':'Kereta Pintar';if(m==='garage'){refreshGarage();speak('Ayo hias kereta kesukaanmu!')}else{quizKind='countColor';colorCountTurns=0;newQuiz()}}else{if(m==='drive')visited.clear();oldMode(m);if(m==='drive'||m==='free'){camera=1;$('camera').textContent='📷 Ikuti kereta'}else $('camera').textContent='📷 Peta 3D'}syncModes();updateHUD()};
document.querySelectorAll('.mode').forEach(b=>b.onclick=()=>{audioStart();modeSet(b.dataset.mode)});
const oldHUD=updateHUD;updateHUD=function(){oldHUD();$('passengerCount').textContent='👥 '+passengers+' penumpang';Array.from($('routeStops').children).forEach((b,i)=>{b.classList.toggle('current',i===stationIndex);b.classList.toggle('done',visited.has(i))});if(mode==='free'&&travelled*12>=100)badge('explore')};
$('camera').onclick=()=>{camera=(camera+1)%4;$('camera').textContent=['📷 Peta 3D','📷 Ikuti kereta','📷 Sisi kereta','📷 Kabin'][camera];syncModes()};
$('rain').onclick=()=>{rainOn=!rainOn;$('rain').classList.toggle('engaged',rainOn);$('rain').textContent=rainOn?'🌈':'🌧️';$('rain').setAttribute('aria-label',rainOn?'Hentikan hujan':'Aktifkan hujan');toast(rainOn?'Hujan turun!':'Langit cerah kembali.',true)};
$('fullscreen').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.querySelector('.game-card').requestFullscreen()}catch(e){toast('Layar penuh belum didukung perangkat ini.')}};
const normalGo=go;go=function(){if(mode==='garage'||mode==='quiz')return;normalGo()};$('go').onclick=()=>go();
function drawGarage(){
 ctx.setTransform(DPR,0,0,DPR,0,0);const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#afe0f4');g.addColorStop(.62,'#dff1ea');g.addColorStop(1,'#d0c3ac');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
 camX=-(coachNumber*3.95)/2;camZ=0;angle=.45;tilt=.45;zoom=Math.min(W/(coachNumber*3.95+6),H/6.5)*.95;if(typeof garageTab!=='undefined'&&garageTab==='repair'){camX=selectedPart==='door'&&coachNumber>0?-2.45:0;zoom=Math.min(W/7.2,H/6.4)*.96}cosA=Math.cos(angle);sinA=Math.sin(angle);
 p3([[-18,0,-6],[12,0,-6],[12,0,6],[-18,0,6]],'#a9c3ce');
 for(let z=-6;z<7;z++)line3([[-18,.01,z],[12,.01,z]],'#bfd3d9',1);
 for(let x=-18;x<=12;x+=1.5)line3([[x,.01,-6],[x,.01,6]],'#bfd3d9',1);
 box(-2,0,-4,18,3,.35,0,'#94aebd','#d1e9ed');for(let x=-10;x<=6;x+=3){box(x,.5,-3.79,1.85,1.6,.06,0,'#7ab2d1');box(x,2.2,-3.7,1.95,.12,.14,0,'#e5f7fa')}
 line3([[-18,.06,0],[10,.06,0]],'#9a896d',zoom*1.2);for(let x=-18;x<10;x+=.5)line3([[x,.08,-.6],[x,.08,.6]],'#6b5a45',zoom*.13);
 for(const z of [-.36,.36]){line3([[-18,.12,z],[10,.12,z]],'#e0e8ec',zoom*.10)}
 depthQueue=[];for(let i=0;i<=coachNumber;i++){const p={x:-i*3.95,z:0,a:0};queue(p.x,p.z,()=>trainCar(p,i===0,i))}depthQueue.sort((a,b)=>a.d-b.d).forEach(o=>o.fn());if(washing){for(let i=0;i<8;i++){const x=-coachNumber*3.95*Math.random();circleScreen(x,1.4+Math.random()*.7,Math.random()*.7,.13,'#fffefb')}}
}
function drawCab(){
 const p=at(position),dir=p.a,ex=Math.cos(dir),ez=Math.sin(dir),cx=p.x+ex*.7,cz=p.z+ez*.7,horizon=H*.38,F=Math.min(W,H)*.93,eye=2.05;
 function pp(x,y,z){let dx=x-cx,dz=z-cz,f=dx*ex+dz*ez,l=-dx*ez+dz*ex;if(f<.35)return null;return [W*.5+l*F/f,horizon+(eye-y)*F/f,f]}
 ctx.setTransform(DPR,0,0,DPR,0,0);
 let sky=ctx.createLinearGradient(0,0,0,H);sky.addColorStop(0,night===2?'#203853':night===1?'#ffcb9f':'#91daf9');sky.addColorStop(.49,night===2?'#4f708f':'#e1f6ff');sky.addColorStop(1,'#9bc891');ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
 ctx.fillStyle=night===2?'#fff4c8':'#fff2a2';ctx.beginPath();ctx.arc(W*.82,H*.18,27,0,7);ctx.fill();
 for(let i=0;i<9;i++){let x=(i-1)*W/7;poly([[x-W*.2,horizon],[x+W*.05,horizon-H*(.10+(i%3)*.05)],[x+W*.23,horizon]],i%2?'#89b89b':'#a3cbb1')}
 ctx.fillStyle=themes[theme].grass;ctx.fillRect(0,horizon,W,H-horizon);
 if(testing&&typeof cabRoadSurface==='function')cabRoadSurface(pp);
 // All rails are projected from the actual active route, in travel order.
 let segments=[];for(let d=.3;d<Math.min(route.length,40);d+=.23){let q=at(position+d),q2=at(position+d+.25);let a=local(q.x,q.z,q.a,0,-.62),b=local(q.x,q.z,q.a,0,.62),c=local(q2.x,q2.z,q2.a,0,.62),d2=local(q2.x,q2.z,q2.a,0,-.62);let pts=[pp(a[0],0,a[1]),pp(b[0],0,b[1]),pp(c[0],0,c[1]),pp(d2[0],0,d2[1])];if(pts.every(Boolean))segments.push({pts,d:pts[0][2],q,q2})}
 segments.sort((a,b)=>b.d-a.d);for(const seg of segments){poly(seg.pts.map(p=>p.slice(0,2)),'#a58e71');for(const side of [-.36,.36]){let a=local(seg.q.x,seg.q.z,seg.q.a,0,side),b=local(seg.q2.x,seg.q2.z,seg.q2.a,0,side),x=pp(a[0],.07,a[1]),y=pp(b[0],.07,b[1]);if(x&&y){ctx.beginPath();ctx.moveTo(x[0],x[1]);ctx.lineTo(y[0],y[1]);ctx.lineWidth=clamp(F/seg.d*.065,1,12);ctx.strokeStyle='#eff6f7';ctx.stroke()}}if(Math.floor(seg.d*3)%2===0){let [a,b]=seg.pts;ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.strokeStyle='#68523d';ctx.lineWidth=clamp(F/seg.d*.08,1,12);ctx.stroke()}}
 let objs=[];for(const o of decor){if(testing&&Math.abs(o.x)<MAP_COLS*MAP_SPACING/2&&Math.abs(o.z)<MAP_ROWS*MAP_SPACING/2)continue;if(o.r>.6||nearTrack(o.x,o.z,1.7))continue;const a=pp(o.x,0,o.z),b=pp(o.x,1.9*o.k,o.z);if(a&&b&&a[2]>2&&a[2]<36)objs.push({a,b,o})}
 objs.sort((a,b)=>b.a[2]-a.a[2]);for(const {a,b,o}of objs){const size=clamp(F/a[2]*o.k,2,110);if(a[0]<-size||a[0]>W+size)continue;ctx.fillStyle='#8f6a48';ctx.fillRect(a[0]-size*.085,b[1]+size*.4,size*.17,a[1]-b[1]-size*.4);for(let j=0;j<3;j++){ctx.fillStyle=['#397e54','#58a66a','#78c486'][j];ctx.beginPath();ctx.arc(a[0]+Math.sin(j*2)*size*.17,b[1]+(2-j)*size*.18,size*(.43-j*.06),0,7);ctx.fill()}}
 if(testing&&typeof cabTown==='function')cabTown(pp);
 if(testing&&typeof cabRoadObjects==='function')cabRoadObjects(pp);
 if(!testing||stations().length)for(const st of stations()){const q=typeof stationAnchor==='function'?stationAnchor(st):at(st.d),r=local(q.x,q.z,q.a,0,1.8),a=pp(r[0],0,r[1]),b=pp(r[0],2.1,r[1]);if(a&&b&&a[2]>1.5&&a[2]<27){let w=clamp(F/a[2]*2,12,W*.5);ctx.fillStyle='#e6d7b4';ctx.fillRect(a[0]-w*.5,a[1]-w*.22,w,w*.22);ctx.fillStyle='#50b9de';ctx.fillRect(b[0]-w*.5,b[1],w,w*.15);ctx.fillStyle='#174c64';ctx.font='bold '+clamp(w*.11,9,21)+'px Arial';ctx.textAlign='center';ctx.fillText(st.name,b[0],b[1]+w*.12)}}
 // Thick colorful windshield frame and a driver's dashboard.
 poly([[0,0],[W,0],[W,H*.08],[0,H*.08]],'#214756');poly([[0,0],[W*.07,0],[W*.12,H*.78],[0,H*.83]],'#254e62');poly([[W,0],[W*.93,0],[W*.88,H*.78],[W,H*.83]],'#254e62');
 poly([[0,H*.79],[W*.23,H*.73],[W*.77,H*.73],[W,H*.79],[W,H],[0,H]],'#234957');poly([[0,H*.79],[W*.24,H*.745],[W*.76,H*.745],[W,H*.79],[W,H*.84],[0,H*.84]],'#416d7d');
 const r=Math.min(H*.073,46);for(const x of [.36,.5,.64]){ctx.fillStyle='#102d3c';ctx.beginPath();ctx.arc(W*x,H*.88,r,0,7);ctx.fill();ctx.strokeStyle='#9ebdcc';ctx.lineWidth=3;ctx.stroke()}
 ctx.fillStyle='#8af0bb';ctx.font='bold '+Math.max(15,r*.65)+'px Arial';ctx.textAlign='center';ctx.fillText(Math.round(speed),W*.5,H*.89);ctx.font='bold 10px Arial';ctx.fillText('km/jam',W*.5,H*.92);ctx.fillStyle='#ffdf75';ctx.font='bold '+r*.8+'px Arial';ctx.fillText('◉',W*.36,H*.89);ctx.fillStyle=doorOpen?'#ffc96b':'#74dbad';ctx.fillText('●',W*.64,H*.89);
}
const normalRender=render;let rainT=0;render=function(){
 if(mode==='garage'){drawGarage();return}if(mode==='quiz')return;if(camera===3){drawCab()}else normalRender();
 if(rainOn){rainT+=1;ctx.fillStyle='#31596e1f';ctx.fillRect(0,0,W,H);ctx.strokeStyle='#d6f1ffab';ctx.lineWidth=1.6;ctx.beginPath();for(let i=0;i<85;i++){let x=mod(i*83+rainT*2.1,W+55)-25,y=mod(i*59+rainT*10,H+40)-20;ctx.moveTo(x,y);ctx.lineTo(x-7,y+17)}ctx.stroke()}
 if(camera!==3&&mode!=='build'){let t=performance.now()*.0003;let x=mod(t*80,W+100)-50,y=H*.16+Math.sin(t)*12;ctx.fillStyle='#f29e65';ctx.beginPath();ctx.ellipse(x,y,17,23,0,0,7);ctx.fill();ctx.fillStyle='#ffcf53';ctx.beginPath();ctx.ellipse(x,y,7,23,0,0,7);ctx.fill();ctx.strokeStyle='#956c44';ctx.beginPath();ctx.moveTo(x-9,y+18);ctx.lineTo(x-5,y+29);ctx.moveTo(x+9,y+18);ctx.lineTo(x+5,y+29);ctx.stroke();ctx.fillStyle='#856447';ctx.fillRect(x-6,y+27,12,10)}
};
syncModes();refreshGarage();updateHUD();
