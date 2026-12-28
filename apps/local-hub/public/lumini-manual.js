// Plan local în coordonate 1600 × 900. Nu trimite comenzi către hub.
export function manualRig(dlg,church,example=[]){
 const $=s=>dlg.querySelector(s), stage=$('#atStage')
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
 svg.setAttribute('viewBox','0 0 1600 900');svg.id='rigPlot';svg.setAttribute('aria-label','Așezarea luminilor')
 stage.append(svg)
 const palette=document.createElement('div')
 palette.id='rigColors'
 palette.innerHTML='Test <button id="rigEmpty">Scenă goală</button>'
 stage.after(palette)
 for(const [name,c] of Object.entries({Auriu:'#ffdbac',Alb:'#eff6ff',Azur:'#7fcdff',Lavandă:'#b4a1ff',Coral:'#ff9a87'})){
 const b=document.createElement('button');b.title=name;b.setAttribute('aria-label',name);b.style.background=c;b.setAttribute('aria-pressed',String(name==='Auriu'))
 b.onclick=()=>{dlg.style.setProperty('--rigTint',c);dlg.querySelectorAll('#rigColors [aria-pressed]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)))}
 dlg.querySelector('#rigEmpty').before(b)
}

 $('#atMode').innerHTML='<button id="rigOpen">Așază luminile</button>'
 const panel=document.createElement('div')
 panel.id='rigTools'
 panel.innerHTML=`<h3>Adaugă pe scenă</h3>
 <div class="rigRow"><button data-add="bar"><svg viewBox="0 0 24 24"><rect x="2" y="9" width="20" height="6" rx="2"/><path d="M7 9v6m5-6v6m5-6v6"/></svg> Bară LED</button><button data-add="spot"><svg viewBox="0 0 24 24"><path d="M5 4h14l-2 5H7zM7 12l-4 8m14-8 4 8m-9-8v8"/></svg> Spot</button></div>
 <p id="rigHelp" role="status"></p>
 <div id="rigSettings" hidden>
 <h4 id="rigTitle"></h4>
 <label>Lungime <input id="rigSize" type="range" min="60" max="1200" step="5"></label>
 <label>Unghi <input id="rigAngle" type="range" min="-180" max="180" step="1"><output id="rigDeg"></output></label>
 <div class="rigRow"><button id="rigH">Orizontal</button><button id="rigV">Vertical</button></div>
 <div class="rigRow"><button id="rigCopy">Duplică</button><button id="rigMirror">Copie în oglindă</button></div>
 <button id="rigDelete">Elimină lumina</button></div>
 <div class="rigRow"><button id="rigUndo">↶  Anulează ultima modificare</button></div>
 <p id="rigInfo"></p>`
 $('aside').append(panel)
 const foot=document.createElement('footer');foot.id='rigFooter'
 foot.innerHTML='<span>Simulare locală · DMX inactiv</span><button id="rigCancel">Renunță</button><button id="rigSave">Salvează</button>'
 dlg.append(foot)
 let items=[],history=[],sel=-1,tool='',drag=null,key='',stored=null
 const clamp=(n,min,max)=>Math.min(max,Math.max(min,n))
 const editing=()=>dlg.classList.contains('rigEditing')
 const snapshot=()=>JSON.stringify(items)
 const remember=()=>{history.push(snapshot());if(history.length>80)history.shift()}
 const xy=e=>{const r=svg.getBoundingClientRect();return [(e.clientX-r.left)*1600/r.width,(e.clientY-r.top)*900/r.height]}
 function fit(o){
  const a=o.a*Math.PI/180,c=Math.abs(Math.cos(a)),s=Math.abs(Math.sin(a)),bar=o.type==='bar'
  if(!bar){
   o.l=clamp(o.l,60,Math.min(1200,1540/(c||1),840/(s||1)))
   const tx=o.l*Math.cos(a),ty=o.l*Math.sin(a)
   o.x=clamp(o.x,25-Math.min(0,tx),1575-Math.max(0,tx))
   o.y=clamp(o.y,25-Math.min(0,ty),875-Math.max(0,ty))
   return o
  }
  o.l=clamp(o.l,60,Math.min(1200,1540/(c||1),840/(s||1)))
  const dx=bar?o.l*c/2+20:23,dy=bar?o.l*s/2+20:23
  o.x=clamp(o.x,dx,1600-dx);o.y=clamp(o.y,dy,900-dy)
  return o
 }
 function draw(){
  const edit=editing(),touch=svg.clientWidth<600
  stage.classList.toggle('hasRig',edit||stored!==null)
  svg.style.cursor=tool?'crosshair':'default'
  svg.innerHTML='<defs><linearGradient id="rigCone" x2="1" y2="0"><stop stop-color="var(--rigColor)" stop-opacity=".85"/><stop offset="1" stop-color="var(--rigColor)" stop-opacity="0"/></linearGradient></defs>'+items.map((o,i)=>{
   const bar=o.type==='bar',on=edit&&sel===i,L=o.l,x=bar?-L/2:0
   const beam=bar?`<rect x="${x}" y="-13" width="${L}" height="26" rx="10" fill="var(--rigColor)" opacity=".23" style="filter:blur(8px)"/><rect x="${x}" y="-7" width="${L}" height="14" rx="5" fill="var(--rigColor)" stroke="#ffffff70" stroke-width="2"/><path d="M${x} 0h${L}" stroke="#fff9" stroke-width="4" stroke-dasharray="10 4"/>`:`<path d="M0 -9L${L} ${-L*.23}v${L*.46}L0 9Z" fill="url(#rigCone)" pointer-events="none"/><circle r="16" stroke="#fff9" stroke-width="3" fill="var(--rigColor)"/>`
   const h=p=>`<circle data-end="${p}" cx="${p}" r="${touch?45:24}" fill="transparent"/><circle data-end="${p}" cx="${p}" r="${touch?22:14}" fill="white" stroke="#559fba" stroke-width="5" style="cursor:crosshair"/>`
   return `<g data-rig="${i}" transform="translate(${o.x} ${o.y}) rotate(${o.a})" style="cursor:grab"><path d="M${x} 0h${bar?L:36}" stroke="transparent" stroke-width="${touch?94:52}" stroke-linecap="round"/>${beam}${on?`<path d="M${x} 0h${L}" stroke="white" stroke-opacity=".7" stroke-width="2" stroke-dasharray="6 6" pointer-events="none"/>${bar?h(x):''}${h(x+L)}`:''}</g>`
  }).join('')
  if(!edit)return
  const o=items[sel]
  $('#rigSettings').hidden=!o
  $('#rigUndo').disabled=!history.length
  $('#rigHelp').textContent=tool?'Apasă pe scenă pentru a plasa lumina.':o?'Trage de mijloc pentru a muta. Trage de capăt pentru lungime și unghi.':'Alege o lumină de pe scenă sau adaugă una nouă.'
  $('#rigInfo').textContent='Bare LED  '+items.filter(x=>x.type==='bar').length+'     ·     Spoturi  '+items.filter(x=>x.type==='spot').length
  panel.querySelectorAll('[data-add]').forEach(b=>b.setAttribute('aria-pressed',String(tool===b.dataset.add)))
  if(!o)return
  $('#rigTitle').textContent=(o.type==='bar'?'Bară LED':'Spot')+' · '+(sel+1)
  $('#rigSize').value=o.l;$('#rigAngle').value=o.a;$('#rigDeg').textContent=Math.round(o.a)+'°'
 }
 function load(){
  key='reverb.rig.1.'+church()
  try{const a=JSON.parse(localStorage.getItem(key));stored=Array.isArray(a)&&a.every(o=>o&&['bar','spot'].includes(o.type)&&[o.x,o.y,o.a,o.l].every(Number.isFinite))?a:null}catch{stored=null}
  items=JSON.parse(JSON.stringify(stored||example));sel=editing()&&items.length?0:-1;tool='';history=[];drag=null;draw()
 }
 function toggle(on){
  dlg.classList.toggle('rigEditing',on);$('#atItem').disabled=on
  load()
  if(on){svg.setAttribute('tabindex','0');svg.focus({preventScroll:true})}else{svg.removeAttribute('tabindex');$('#rigOpen').focus()}
 }
 $('#rigEmpty').onclick=()=>{if(items.length){remember();items=[];sel=-1;tool='';draw()}}
 $('#rigOpen').onclick=()=>toggle(true)
 $('#rigCancel').onclick=()=>toggle(false)
 $('#rigSave').onclick=()=>{
  if(key!=='reverb.rig.1.'+church())return $('#rigHelp').textContent='Biserica activă s-a schimbat. Redeschide editorul.'
  try{localStorage.setItem(key,snapshot());toggle(false)}catch{$('#rigHelp').textContent='Salvarea locală nu este disponibilă.'}
 }
 panel.querySelectorAll('[data-add]').forEach(b=>b.onclick=()=>{tool=tool===b.dataset.add?'':b.dataset.add;sel=-1;draw()})
 svg.onpointerdown=e=>{
  if(!editing()||drag||e.button!==0||e.isPrimary===false)return
  e.preventDefault();svg.focus({preventScroll:true})
  const [x,y]=xy(e),g=e.target.closest('[data-rig]')
  if(tool){
   remember();items.push(fit({type:tool,x,y,a:90,l:tool==='bar'?280:370}))
   sel=items.length-1;tool='';draw();return
  }
  sel=g?Number(g.dataset.rig):-1
  if(g){
   const o=items[sel],end=Number(e.target.dataset.end)
   drag={id:e.pointerId,x,y,o:{...o},end,moved:false}
   svg.setPointerCapture(e.pointerId)
  }
  draw()
 }
 svg.onpointermove=e=>{
  if(!drag||drag.id!==e.pointerId)return
  const [x,y]=xy(e),d=drag,o=items[sel]
  if(!d.moved){if(Math.hypot(x-d.x,y-d.y)<3)return;remember();d.moved=true}
  if(!d.end){o.x=d.o.x+x-d.x;o.y=d.o.y+y-d.y}
  else{
   const rad=d.o.a*Math.PI/180,bar=o.type==='bar'
   const ax=d.o.x-(bar?d.end*Math.cos(rad):0),ay=d.o.y-(bar?d.end*Math.sin(rad):0)
   let a=Math.atan2(y-ay,x-ax)*180/Math.PI
   const snap=Math.round(a/45)*45;if(Math.abs(a-snap)<3)a=snap
   o.a=a;o.l=Math.hypot(x-ax,y-ay)
   if(bar){o.x=ax+Math.cos(a*Math.PI/180)*o.l/2;o.y=ay+Math.sin(a*Math.PI/180)*o.l/2}
  }
  fit(o);draw()
 }
 svg.onlostpointercapture=svg.onpointercancel=svg.onpointerup=e=>{if(drag?.id===e.pointerId)drag=null}
 function change(fn){if(!items[sel])return;remember();fn(items[sel]);if(items[sel])fit(items[sel]);draw()}
 for(const [id,k] of [['rigSize','l'],['rigAngle','a']]){
  const el=$('#'+id);let moving=false
  el.oninput=()=>{if(!moving)remember();moving=true;const o=items[sel];if(o){o[k]=+el.value;fit(o);draw()}}
  el.onchange=el.onblur=()=>moving=false
 }
 $('#rigH').onclick=()=>change(o=>o.a=0)
 $('#rigV').onclick=()=>change(o=>o.a=90)
 $('#rigDelete').onclick=()=>change(()=>{items.splice(sel,1);sel=-1})
 $('#rigCopy').onclick=()=>change(o=>{items.push({...o,x:o.x+(o.x>800?-56:56),y:o.y+(o.y>450?-40:40)});sel=items.length-1})
 $('#rigMirror').onclick=()=>change(o=>{items.push({...o,x:1600-o.x,a:o.a<0?-180-o.a:180-o.a});sel=items.length-1})
 $('#rigUndo').onclick=()=>{if(history.length){items=JSON.parse(history.pop());sel=-1;tool='';draw()}}
 svg.onkeydown=e=>{
  if(drag)return
  if(e.key==='Delete'||e.key==='Backspace')$('#rigDelete').click()
  const v={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.key]
  if(v){e.preventDefault();change(o=>{o.x+=v[0]*(e.shiftKey?10:1);o.y+=v[1]*(e.shiftKey?10:1)})}
 }
 dlg.addEventListener('cancel',e=>{if(editing()){e.preventDefault();toggle(false)}})
 dlg.addEventListener('close',()=>{dlg.classList.remove('rigEditing');drag=null})
 return load
}
