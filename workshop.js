'use strict';
/* Playful virtual workshop. Every locomotive has its own saved service checklist. */
const PARTS=[
 {id:'wheel',icon:'⚙️',name:'Roda',action:'Servis roda',hint:'Buat roda berputar dengan lancar.',point:[1.18,.24,.48]},
 {id:'lamp',icon:'💡',name:'Lampu',action:'Servis lampu',hint:'Bantu lampu depan menyala kembali.',point:[1.89,.88,.22]},
 {id:'door',icon:'🚪',name:'Pintu',action:'Servis pintu',hint:'Buat pintu penumpang kembali lancar.',point:[.9,.87,.49]},
 {id:'window',icon:'🪟',name:'Jendela',action:'Servis jendela',hint:'Buat jendela kereta bening kembali.',point:[1.27,1.06,.49]},
 {id:'motor',icon:'🔩',name:'Mesin',action:'Servis mesin',hint:'Bantu mesin kereta siap berangkat.',point:[-.15,.92,.48]},
 {id:'horn',icon:'📣',name:'Klakson',action:'Servis klakson',hint:'Bantu klakson kembali berbunyi.',point:[1.10,1.48,.22]}
];
let repairData=loadLocal('repairs',{});if(!repairData||typeof repairData!=='object'||Array.isArray(repairData))repairData={};
let garageTab='decorate',selectedPart='wheel',repairGlowUntil=0;
function selectedRepairState(){const k=String(trainIndex);if(!repairData[k]||typeof repairData[k]!=='object')repairData[k]={};return repairData[k]}
function partProgress(id){return clamp(Number(selectedRepairState()[id])||0,0,3)}
function currentPart(){return PARTS.find(p=>p.id===selectedPart)||PARTS[0]}
function renderRepair(){
 const state=selectedRepairState(),p=currentPart(),progress=partProgress(p.id),done=PARTS.filter(el=>partProgress(el.id)===3).length;
 $('repairSummary').textContent=done+' dari '+PARTS.length+' komponen selesai';
 const list=$('repairParts');list.replaceChildren();
 for(const part of PARTS){const value=partProgress(part.id),btn=document.createElement('button');btn.className='repair-part'+(part.id===p.id?' selected':'')+(value===3?' repaired':'');btn.setAttribute('aria-pressed',String(part.id===p.id));btn.setAttribute('aria-label',part.name+', '+(value===3?'selesai':value+' dari 3'));
  const icon=document.createElement('span');icon.className='part-icon';icon.textContent=part.icon;const name=document.createElement('b');name.textContent=part.name;const status=document.createElement('small');status.textContent=value===3?'✓ Selesai':value?value+'/3':'Periksa';btn.append(icon,name,status);
  btn.onclick=()=>{selectedPart=part.id;renderRepair();speak(part.name+'. '+part.hint)};list.append(btn)
 }
 $('repairName').textContent=p.icon+' '+p.name;$('repairHint').textContent=progress===3?'Komponen sudah siap! Pilih komponen lainnya.':p.hint+' Ketuk '+(3-progress)+' kali lagi.';
 const bar=$('repairProgress');bar.replaceChildren();for(let i=0;i<3;i++){const e=document.createElement('span');e.className=i<progress?'filled':'';bar.append(e)}
 bar.setAttribute('aria-label',progress+' dari 3 langkah selesai');$('repairDo').textContent=progress===3?'✓ Sudah diperbaiki':'🔧 '+p.action;$('repairDo').disabled=progress===3;$('repairReset').disabled=done===0&&!PARTS.some(p=>partProgress(p.id)>0)
}
function selectGarageTab(tab){garageTab=tab;$('decorateTab').classList.toggle('selected',tab==='decorate');$('repairTab').classList.toggle('selected',tab==='repair');$('decorateTab').setAttribute('aria-pressed',String(tab==='decorate'));$('repairTab').setAttribute('aria-pressed',String(tab==='repair'));$('garageDecorate').classList.toggle('hidden',tab!=='decorate');$('repairPanel').classList.toggle('hidden',tab!=='repair');if(tab==='repair')renderRepair()}
function repairTap(){
 if(mode!=='garage'||garageTab!=='repair')return;
 const p=currentPart(),value=partProgress(p.id);if(value>=3)return;
 selectedRepairState()[p.id]=value+1;saveLocal('repairs',repairData);repairGlowUntil=performance.now()+520;tone(290+value*130,.16,'triangle',.045);
 if(value+1===3){award();if(p.id==='horn'){setTimeout(()=>horn(),220)}else if(p.id==='lamp'){tone(640,.16,'sine',.03)}toast(p.name+' berhasil diperbaiki! ⭐',true);if(PARTS.every(part=>partProgress(part.id)===3)){badge('mechanic');toast('Hebat! Semua komponen kereta siap! 🏅',true)}}
 renderRepair()
}
$('decorateTab').onclick=()=>selectGarageTab('decorate');$('repairTab').onclick=()=>{selectGarageTab('repair');speak('Ayo servis komponen kereta!')};
$('repairDo').onclick=repairTap;$('repairReset').onclick=()=>{repairData[String(trainIndex)]={};saveLocal('repairs',repairData);selectedPart='wheel';renderRepair();toast('Servis baru siap dimulai.')};
badgeList.push(['mechanic','🔧','Mekanik Cilik','Selesaikan semua enam komponen kereta']);renderBadges();
const previousRefreshGarage=refreshGarage;refreshGarage=function(){previousRefreshGarage();selectGarageTab(garageTab)};
const originalGarageDraw=drawGarage;
drawGarage=function(){
 const priorDoors=doorOpen;if(garageTab==='repair'&&selectedPart==='door'&&partProgress('door')===3&&performance.now()<repairGlowUntil)doorOpen=true;originalGarageDraw();doorOpen=priorDoors;if(garageTab!=='repair')return;
 const p=currentPart(),progress=partProgress(p.id),glowing=performance.now()<repairGlowUntil,[u,y,v]=p.point,localX=p.id==='door'&&coachNumber>0?-3.95+1.5:u;
 // The marker sits on the chosen component of the model itself.
 const q=project(localX,y,v),r=clamp(zoom*.20,11,24);ctx.beginPath();ctx.arc(q[0],q[1],r+4,0,Math.PI*2);ctx.strokeStyle=progress===3?'#29c27d':'#fff8dc';ctx.lineWidth=4;ctx.stroke();
 ctx.beginPath();ctx.arc(q[0],q[1],r,0,Math.PI*2);ctx.strokeStyle=progress===3?'#1b9564':'#e7ad36';ctx.lineWidth=2.5;ctx.stroke();
 if(glowing||progress===3){ctx.fillStyle=progress===3?'#52e1aa44':'#fff2a45c';ctx.beginPath();ctx.arc(q[0],q[1],r+8,0,7);ctx.fill()}
 if(glowing){for(let i=0;i<5;i++){const a=(i*2*Math.PI/5)+(performance.now()/120),x=q[0]+Math.cos(a)*(r+12),y=q[1]+Math.sin(a)*(r+12);ctx.fillStyle='#ffe26a';ctx.beginPath();ctx.arc(x,y,3.2,0,7);ctx.fill()}}
 if(p.id==='lamp'&&progress===3){const light=project(1.89,.88,.22);ctx.fillStyle='#fff5bfaa';ctx.beginPath();ctx.arc(light[0],light[1],Math.max(3,zoom*.09),0,7);ctx.fill()}
};
selectGarageTab('decorate');renderRepair();
