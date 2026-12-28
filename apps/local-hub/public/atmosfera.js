import {manualRig} from './lumini-manual.js'
// Local preview only until explicit application. No calls to the lighting output.
export function atmosphere({state,selected,lightIndex,library,send,esc,paintBackground,paintPosters,stripChords,api,toast}) {
 const $=id=>document.getElementById(id)
 const icons={scene:'M3 19V5h18v14H3zM3 16l5-5 4 4 3-3 6 6M16 8h1v1h-1z',light:'M5 8a7 7 0 1 1 14 0c0 4-4 5-4 9H9c0-4-4-5-4-9M9 20h6m-5 3h4',mix:'M3 6h9m4 0h5M3 12h3m4 0h11M3 18h11m4 0h3M12 4h4v4h-4zM6 10h4v4H6zM14 16h4v4h-4z',check:'M4 12l5 5L20 6',display:'M3 4h18v13H3zM12 17v4m-4 0h8'}
 const icon=k=>'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+icons[k]+'"/></svg>'
 const dlg=document.createElement('dialog')
 dlg.id='rvAtmos'; dlg.setAttribute('aria-label','Atmosferă')
 dlg.innerHTML=`<header><strong>${icon('mix')} Atmosferă</strong><select id="atItem" aria-label="Moment din program"></select><span>Previzualizare locală</span></header>
 <main><section><div class="atHeading">${icon('display')} Simulare scenă <small id="atMode">Imagine și lumină</small></div>
 <div id="atStage"><div id="atBeams"></div><div id="atScreen"><div id="atArt"></div><div id="atWords"></div></div><div id="atFloor"></div></div>
 <div class="atPair"><button data-view="scene">${icon('scene')}<span>Fundal<b id="atName"></b></span></button><button data-view="light"><i id="atSwatch"></i><span>Lumină de început<b id="atLamp"></b></span></button></div>
 <p id="atNote"></p></section>
 <aside><nav><button data-view="scene">${icon('scene')} Fundaluri</button><button data-view="light">${icon('light')} Lumini</button></nav>
 <div class="atBrowse"><input type="search" id="atFind" placeholder="Caută în fundaluri" aria-label="Caută în colecție">
 <div id="atFilters"><button data-filter="all">Toate</button><button data-filter="pic">Imagini</button><button data-filter="video">Video</button><button data-filter="viu">Vii</button></div>
 <div id="atList"></div></div></aside></main>
 <footer><span role="status" id="atStatus"></span><button id="atCancel">Renunță</button><button id="atSave">${icon('check')} Aplică momentului</button></footer>`
 document.body.append(dlg)
 const loadRig=manualRig(dlg,()=>state()?.church?.id||'local')
 const fold=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
 const nice=n=>n.replace(/^\d+\s+|\.[^.]+$/g,'').replace(/^(fundal|miscare)-/,'').replace(/-/g,' ')
 const kind=n=>/\.viu$/i.test(n)?'viu':/\.(webm|mov|mp4|m4v)$/i.test(n)?'video':'pic'
 const color=z=>/^#[0-9a-f]{6}$/i.test(z?.color)?z.color:'#121620'
 let draft,files=[],view,filter,wait=false,timer,trigger
 const scenes=()=>state()?.lights?.scenes||[]
 const active=()=>state()?.setlist?.[draft?.index]
 const dirty=()=>draft&&(draft.bg!==draft.base||draft.light!==draft.start)
 function choose(index){
  const it=state().setlist[index]
  if(!it)return
  const base=it.background||'',start=it.light||''
  const token=draft={index,id:it.id,base,start,bg:base,light:start,title:it.title||it.kind}
  $('atItem').value=String(index)
  $('atWords').textContent=draft.title
  $('atNote').textContent='Culoarea este orientativă. Reglajele secțiunilor și ale slide-urilor se păstrează.'
  api('/api/slides/'+index).then(r=>{
   if(draft!==token)return
   const first=(Array.isArray(r)?r:r.slides||[]).find(x=>x.lines?.some(l=>stripChords(l).trim()))
   if(first)$('atWords').textContent=first.lines.slice(0,4).map(l=>stripChords(l)).join('\n')
  }).catch(()=>{})
  preview();list()
 }
 function preview(){
  const z=scenes().find(x=>x.id===draft.light)
  dlg.style.setProperty('--beam',color(z))
  $('atName').textContent=nice(draft.bg)||'Fără fundal fixat'
  $('atLamp').textContent=z?.name||(draft.light?'Scenă indisponibilă':'Implicită')
  paintBackground($('atArt'),draft.bg)
  dlg.querySelectorAll('[data-pick]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.pick===(view==='scene'?draft.bg:draft.light))))
  check()
 }
 function check(){
  if(!draft||!dlg.open)return
  const it=active(),same=it?.id===draft.id&&!!draft.id
  if(wait&&same&&(it.background||'')===draft.bg&&(it.light||'')===draft.light){
    wait=false;dlg.close();toast('Atmosferă salvată în program');return
  }
  const msg=!same?'Program modificat. Redeschide momentul.':state().live.item===draft.index?'Moment LIVE. Alege alt moment pentru salvare.':wait?'Se verifică salvarea…':(it.background||'')!==draft.base||(it.light||'')!==draft.start?'Reglajele s-au schimbat. Redeschide momentul.':''
  $('atStatus').textContent=msg||(dirty()?'Modificări neaplicate':'Alege un fundal sau o scenă de lumină.')
  $('atSave').disabled=!!msg||!dirty()
  $('atItem').disabled=wait||dlg.classList.contains('rigEditing');$('atCancel').disabled=wait
  dlg.querySelector('main').inert=wait
 }
 function list(){
  if(!draft)return
  const bg=view==='scene',q=fold($('atFind').value.trim())
  $('atFilters').hidden=!bg
  dlg.querySelectorAll('nav button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===view)))
  dlg.querySelectorAll('[data-filter]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.filter===filter)))
  $('atList').className=bg?'atGrid':'atLights'
  const results=bg?files.filter(n=>(filter==='all'||filter===kind(n))&&fold(n).includes(q)).map(n=>{
   const media=kind(n),src=(media==='pic'?'/media/':'/api/poster?f=')+encodeURIComponent(n)
   return `<button data-pick="${esc(n)}" title="${esc(n)}"><img alt="" loading="lazy" ${media==='pic'?'src="'+esc(src)+'"':'data-poster="'+esc(n)+'"'}><b>${esc(nice(n))}</b></button>`
  }):scenes().filter(z=>fold(z.name).includes(q)).map(z=>`<button data-pick="${esc(z.id)}"><i style="background:${color(z)}"></i><b>${esc(z.name)}</b></button>`)
  $('atList').innerHTML=results.join('')+(!results.length?'<p>Niciun rezultat disponibil.</p>':'')+(!q&&(!bg||filter==='all')?'<button data-pick="" class="atNone">'+(bg?'Fără fundal fixat':'Lumina implicită')+'</button>':'')
  $('atList').scrollTop=0;paintPosters($('atList'),true);preview();
  $('atList').querySelector('button[aria-pressed=true]:not(.atNone)')?.scrollIntoView({block:'nearest'})
 }
 function tab(key){view=key;$('atFind').value='';$('atFind').placeholder=key==='scene'?'Caută în fundaluri':'Caută o scenă';list()}
 dlg.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>tab(b.dataset.view))
 dlg.querySelectorAll('[data-filter]').forEach(b=>b.onclick=()=>{filter=b.dataset.filter;list()})
 $('atFind').oninput=list
 $('atList').onclick=e=>{const b=e.target.closest('[data-pick]');if(!b||wait)return;draft[view==='scene'?'bg':'light']=b.dataset.pick;preview()}
 $('atItem').onchange=e=>{if(dirty()&&!confirm('Renunți la modificările neaplicate?')){e.target.value=draft.index;return}choose(+e.target.value)}
 // One command for both (28 Dec 2026): the hub saves the background and the light together, or refuses and changes
 // nothing (src/atmosfera.js). The moment goes by its own id, with what this window saw when it opened.
 let req=''
 $('atSave').onclick=()=>{
  check();if(!dlg.open||$('atSave').disabled)return
  const {id,bg,base,light,start}=draft,set={}
  if(bg!==base)set.background=bg
  if(light!==start)set.light=light
  wait=true;req=Date.now().toString(36)+Math.random().toString(36).slice(2,8);check()
  send({type:'itemAtmosphere',id,req,church:state()?.church?.id||'',program:state()?.service?.planId||'',expect:{background:base,light:start},set})
  clearTimeout(timer)
  timer=setTimeout(()=>{if(wait){wait=false;req='';check();$('atStatus').textContent='Salvare neconfirmată. Verifică legătura, apoi programul.'}},4000)
 }
 // the hub's answer to this window's own save
 check.answer=e=>{
  if(!e||!req||e.req!==req)return
  req='';clearTimeout(timer);wait=false
  if(e.ok){if(dlg.open)dlg.close();toast('Atmosferă salvată în program');return}
  check();if(dlg.open)$('atStatus').textContent=e.error||'Nu am putut salva. Nimic nu s-a schimbat.'
 }
 $('atCancel').onclick=()=>dlg.close()
 dlg.onkeydown=e=>e.stopPropagation()
 dlg.oncancel=e=>{if(wait)e.preventDefault()}
 dlg.onclose=()=>{clearTimeout(timer);wait=false;req='';draft=null;paintBackground($('atArt'),'');trigger?.focus()}
 for(const [parent,key] of [['#bgPanel .bgtabs','scene'],['#lvMain .panel-head','light']]){
  const b=document.createElement('button');b.className='atOpen';b.innerHTML=icon('mix')+' Atmosferă'
  const target=document.querySelector(parent)
  if(key==='scene')target.after(b);else target.append(b)
  b.onclick=async()=>{
   const rows=state()?.setlist||[]
   if(!rows.length)return toast('Adaugă întâi un moment în program.')
   trigger=b;filter='all';view=key;files=[]
   const i=key==='light'?lightIndex():selected()
   $('atItem').innerHTML=rows.map((it,j)=>`<option value="${j}">${j+1}. ${esc(it.title||it.kind)}</option>`).join('')
   loadRig();dlg.showModal();choose(rows[i]?i:0);tab(key)
   try{files=await library();if(dlg.open)list()}catch{if(dlg.open)$('atNote').textContent='Biblioteca de fundaluri nu este disponibilă.'}
  }
 }
 return check
}
