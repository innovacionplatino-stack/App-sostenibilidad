'use strict'
let scopeView=0
const short=v=>v==null?'—':v.toLocaleString('es-CL',{maximumFractionDigits:2})
function prior(p){
 if(p.length===4)return String(+p-1)
 return p.endsWith('-01')?(+p.slice(0,4)-1)+'-12':p.slice(0,5)+String(+p.slice(-2)-1).padStart(2,'0')
}
const atPeriod=p=>a.rows.filter(r=>r.date.startsWith(p)&&(!site||r.site===site))
function calcMetric(m,rr){
 let list=rr.filter(r=>r.metric===m.id)
 return list.length?sum(list,x=>x.value)/(m.agg==='Promedio'?list.length:1):null
}
function compare(v,w){
 if(v==null||w==null||w===0)return 'Sin base comparable'
 let delta=(v-w)*100/Math.abs(w)
 return (delta>0?'+':'')+short(delta)+' % vs. '+prior(period)
}
function tide(){
 return `<svg viewBox="0 0 400 220" preserveAspectRatio="none" aria-hidden="true" class="tide">${Array.from({length:24},(_,i)=>`<path fill="none" stroke="#b8f7cb" opacity=".26" stroke-width=".9" d="M-8 ${162+i*4} C120 ${85+i*5} 205 ${270-i*4} 304 ${130+i*4} S380 ${85+i*5} 413 ${45+i*5}"/>`).join('')}</svg>`
}
function executive(){
 const e=evaluate(a),r=carbon(),pr=atPeriod(prior(period)).filter(x=>x.scope)
 const ms=a.metrics.filter(m=>value(m)!=null),off=ms.filter(m=>!meets(m,value(m)))
 const total=r.length?sum(r,co2):null,previous=pr.length?sum(pr,co2):null
 const overdue=e.items.filter(x=>actionStatus(a.actions?.[x.id]||{},x)==='Vencida')
 const n=e.items.length-e.pending,pct=e.items.length?Math.round(n*100/e.items.length):0
 const first=e.items.find(x=>x.blocked)||e.items.find(x=>x.issue)
 const card=(title,val,unit,ico,color,caption,fn)=>`<button class="stat pulse" onclick="${fn}"><div class="row"><span class="badge" style="--c:${color}">${icon(ico,19)}</span><h3>${title}</h3></div><div><strong>${val}</strong> <small>${unit}</small></div><div class="line tiny">${caption}${icon('arrow-up-right',15)}</div></button>`
 return `<div class="grid">
 ${card('Emisiones brutas',short(total),'tCO₂e','cloud','#00795d',compare(total,previous),'go(2)')}
 ${card('Metas cumplidas',ms.length?Math.round(100*(1-off.length/ms.length)):'—','%','target','#6062c5',(ms.length-off.length)+' de '+ms.length+' indicadores','go(1)')}
 ${card('Controles críticos',e.blocked,'pendientes','shield-check','#bd6e21','Evaluación de la empresa',"issueFilter='Críticas';go(9)")}
 ${card('Acciones vencidas',overdue.length,'','calendar-days','#ab4952','Plan de mejora de la empresa',"issueFilter='Vencidas';go(9)")}</div>
 <div class="split hero"><section class="panel">${activityChart()}</section>
 <section class="maturity">${tide()}<div class="line"><h2>Madurez ESG 4000</h2>${icon('shield-check',21)}</div><p>Empresa · Perfil ${esc(profile(a))}</p>
 <div class="grade">${fixed(e.index)} <span>/ 5</span></div><b>${e.index==null?'Faltan dimensiones por evaluar':esc(e.status)}</b>
 <div class="line"><small>Respaldo revisado</small><small>${n} / ${e.items.length}</small></div><progress max="100" value="${pct}"></progress>
 <div class="triad">${e.axes.map(d=>`<div>${d.d}<b>${fixed(d.score)}</b></div>`).join('')}</div>
 ${btn('Ver evaluación','go(8)','arrow-right')}</section></div>
 <div class="split bottom"><section class="panel"><div class="line"><h2>Indicadores del período</h2>${btn('Ver todos','go(1)','arrow-up-right','ghost')}</div>${table('Indicador|Resultado|Meta|Estado',[...off,...a.metrics.filter(m=>!off.includes(m))].slice(0,6).map(m=>{
 let x=value(m);return `<tr><td><button class="link" onclick="detail(${a.metrics.indexOf(m)})">${esc(m.name)}</button></td><td>${short(x)} ${esc(m.unit)}</td><td>${m.dir} ${num(m.goal)}</td><td>${x==null?pill('Sin datos','gray'):meets(m,x)?pill('En meta'):pill('Fuera de meta','warn')}</td></tr>`
 }))}</section><section class="panel priorities"><h2>Prioridades</h2>
 ${first?`<button onclick="resolveItem(${bank.indexOf(first.q)})"><small>${first.key?'Control crítico':'Revisión'} · ${first.id}</small><b>${esc(first.q[2])}</b><em>Revisar criterio →</em></button>`:''}
 ${off.slice(0,2).map(m=>`<button onclick="detail(${a.metrics.indexOf(m)})"><small>Fuera de meta · ${esc(m.dim)}</small><b>${esc(m.name)}</b><em>Ver mediciones →</em></button>`).join('')}
 ${!first&&!off.length?'<p>No hay criterios pendientes ni metas incumplidas.</p>':''}</section></div>`
}
function chartData(){
 const annual=period.length===4,labels=annual?months:Array.from({length:Math.ceil(new Date(+period.slice(0,4),+period.slice(5),0).getDate()/7)},(_,i)=>'S'+(i+1))
 const r=carbon().filter(x=>!scopeView||scopeView===x.scope)
 return labels.map((label,i)=>{
 let list=r.filter(x=>(annual?+x.date.slice(5,7)-1:Math.floor((+x.date.slice(-2)-1)/7))===i)
 return {label,list,total:list.length?sum(list,co2):null}
 })
}
function activityChart(){
 const d=chartData(),peak=Math.max(...d.map(x=>x.total||0)),step=10**Math.floor(Math.log10((peak||1)/4)),max=4*Math.ceil((peak||1)/4/step)*step
 const pts=d.map((v,i)=>[48+i*514/(d.length-1),184-163*(v.total||0)/max])
 const path=pts.map(([x,y],i)=>d[i].total==null?'':((i===0||d[i-1].total==null)?'M':'L')+x+' '+y).join(' ')
 const fill=pts.slice(1).map(([x,y],i)=>d[i].total!=null&&d[i+1].total!=null?'M'+pts[i][0]+' 184 L'+pts[i].join(' ')+' L'+x+' '+y+' V184 Z':'').join(' ')
 return `<div class="line"><h2>Evolución de emisiones</h2><select aria-label="Alcance del gráfico" onchange="scopeView=+this.value;render()">${opts([[0,'Todos los alcances'],[1,'Alcance 1'],[2,'Alcance 2'],[3,'Alcance 3']],scopeView)}</select></div>
 <p>tCO₂e · ${period.length===4?'Selecciona un mes':'Selecciona una semana'} para ver las actividades</p>
 <svg class="plot" viewBox="0 0 590 217">
 <defs><linearGradient id="areaFill" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#47c69b" stop-opacity=".38"/><stop offset="1" stop-color="#47c69b" stop-opacity=".02"/></linearGradient></defs>
 ${[0,1,2,3,4].map(i=>`<path stroke="#dfebe7" stroke-dasharray="4 4" d="M48 ${184-i*40.75}h515"/><text x="40" y="${188-i*40.75}" text-anchor="end">${(i*max/4).toLocaleString('es-CL',{notation:'compact',maximumSignificantDigits:3})}</text>`).join('')}
 <path d="${fill}" fill="url(#areaFill)"/><path d="${path}" fill="none" stroke="#008667" stroke-linecap="round" stroke-linejoin="round" stroke-width="3"/>
 ${pts.map(([x,y],i)=>`<g tabindex="0" role="button" aria-label="${d[i].label} · ${num(d[i].total)} tCO₂e" onclick="chartDetail(${i})" onkeydown="if(event.key==='Enter')chartDetail(${i})"><title>${d[i].label} · ${num(d[i].total)} tCO₂e</title><rect x="${x-20}" y="5" width="40" height="206" fill="transparent"/><circle cx="${x}" cy="${y}" r="4.2" fill="white" stroke="${d[i].total==null?'#ced8d5':'#008667'}" stroke-width="2.2"/><text x="${x}" y="207" text-anchor="middle">${d[i].label}</text></g>`).join('')}
 </svg>${d.every(x=>!x.list.length)?'<p>Sin actividades para esta selección.</p>':''}`
}
function showPanel(t,content){
 let m=$('modal');m.classList.add('large')
 m.innerHTML=`<div class="line"><h2>${esc(t)}</h2>${btn('',"document.querySelector('dialog').close()",'x','ghost')}</div>${content}`
 m.onclose=()=>{m.classList.remove('large');m.onclose=null}
 m.showModal()
}
function chartDetail(i){
 let d=chartData()[i]
 showPanel(d.label+' · '+period+' · '+(scopeView?'Alcance '+scopeView:'Todos los alcances'),`<div class="number">${num(d.total)} tCO₂e</div>${table('Fecha|Actividad|Contrato|Alcance|tCO₂e|Referencia',d.list.map(r=>`<tr><td>${r.date}</td><td>${esc(r.name)}</td><td>${esc(r.site)}</td><td>${r.scope}</td><td>${num(co2(r))}</td><td>${esc(r.ref)}</td></tr>`))}`)
}
function detail(i){
 const m=a.metrics[i],v=value(m),r=rows().filter(r=>r.metric===m.id)
 showPanel(m.name,`<p>${esc(m.dim)} · ${esc(m.agg)} · ${period} · ${esc(site||'Todos los contratos')}</p><div class="number">${num(v)} ${esc(m.unit)}</div>
 <p>${compare(v,calcMetric(m,atPeriod(prior(period))))} · Meta ${m.dir} ${num(m.goal)} · Responsable ${esc(m.owner||'sin asignar')}</p>
 ${table('Fecha|Contrato|Medición|Referencia',r.map(x=>`<tr><td>${x.date}</td><td>${esc(x.site)}</td><td>${num(x.value)}</td><td>${esc(x.ref)}</td></tr>`))}`)
}
function findPage(){
 showPanel('Buscar en ESG 4000','<input id="lookup" placeholder="Sección, indicador, componente o pregunta" oninput="searchResults()" style="width:100%;margin:14px 0"><div id="found"></div>')
 $('lookup').focus();searchResults()
}
function searchResults(){
 const clean=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
 const list=[...nav.map(([t,k],i)=>[t,'go('+i+')',k]),...a.metrics.map((m,i)=>[m.name,'detail('+i+')','activity']),...components.map(([id,t],i)=>[id+' · '+t,'jumpComponent('+i+')','shield-check']),...bank.map((q,i)=>[q[0]+' · '+q[2],'resolveItem('+i+')','list-checks'])]
 $('found').innerHTML=list.filter(x=>clean(x[0]).includes(clean($('lookup').value))).slice(0,12).map(([t,fn,k])=>btn(esc(t),"document.querySelector('dialog').close();"+fn,k,'ghost')).join('')||'<p>Sin coincidencias</p>'
}
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&!$('modal').open&&a){e.preventDefault();findPage()}if(e.key==='Escape')document.body.classList.remove('open')})

async function team(){
 if(!remote||page!==6)return
 let res=await fetch('/access')
 if(!res.ok){notify('No se pudo leer el acceso. Vuelve a iniciar sesión.');return}
 let {accounts,history}=await res.json()
 if(!$('team'))return
 let list=accounts.filter(x=>x.org===a.id)
 $('team').innerHTML=`<div class="line"><h2>Portal de consulta · ${esc(a.name)}</h2>${btn('Crear acceso','addReader()','users','primary')}</div><p>Acceso de lectura a los indicadores y emisiones de todos los años y contratos de esta empresa, consolidados por año. No incluye referencias, respuestas ni archivos internos.</p>
 ${table('Usuario|Vence al finalizar|Estado|Acceso',list.map(x=>`<tr><td>${esc(x.login)}</td><td>${esc(x.expiry)}</td><td>${x.expiry<today()?pill('Vencido','gray'):pill('Activo')}</td><td>${btn('Revocar',"revoke('"+x.uid+"')",'x','ghost danger')}</td></tr>`))}
 <details style="margin-top:26px"><summary>Actividad reciente de acceso</summary>${table('Fecha y hora local|Usuario|Evento',history.filter(x=>x.org===a.id||!x.org).map(x=>`<tr><td>${new Date(x.stamp).toLocaleString('es-CL')}</td><td>${esc(x.login)}</td><td>${esc(x.action)}</td></tr>`))}</details>`
}
async function manage(body){
 const r=await fetch('/access',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
 if(!r.ok)throw Error(r.status===409?'Este usuario ya existe.':'Revisa el nombre, el vencimiento y tu sesión.')
 return r
}
function addReader(){
 const org=a.id
 form('Crear acceso de consulta',`<p class="wide">Empresa asignada · ${esc(a.name)}<br>Usa un nombre único de 3 a 60 caracteres, sin espacios ni tildes.</p>`+field('Usuario','name','','text',true,'pattern="[a-zA-Z0-9_.@\\-]{3,60}"')+field('Vigente hasta (hora de Chile)','expiry','','date',true,'min="'+today()+'"'),async d=>{
 let submit=$('modal').querySelector('form button.primary');submit.disabled=true
 try{
 let r=await manage({org,name:d.name.toLowerCase(),expiry:d.expiry}),x=await r.json()
 $('modal').innerHTML=`<h2>Acceso creado</h2><p>Copia la clave ahora. Al cerrar tendrás que revocar y crear otro acceso si la pierdes. Compártela por un canal privado.</p><p>${esc(location.origin)} · Consulta · ${esc(d.name.toLowerCase())}</p><input readonly style="width:100%" value="${esc(x.pass)}" onclick="this.select()"><div class="actions" style="margin-top:15px">${btn('Listo',"document.querySelector('dialog').close();document.querySelector('dialog').innerHTML=''","","primary")}</div>`
 if(!$('modal').open)$('modal').showModal();team()
 }catch(e){$('error').textContent=e.message;submit.disabled=false}
 })
}
async function revoke(id){
 if(!confirm('¿Revocar el acceso de consulta? La cuenta dejará de recibir datos.'))return
 try{await manage({revoke:id});team();notify('Acceso revocado')}catch(e){notify(e.message)}
}


const importHeader=['Empresa','Contrato','Fecha','Concepto','Cantidad','Unidad','Alcance','Factor','Fuente','Referencia']
let batch=[]
function importStart(){
 batch=[]
 showPanel('Importar mediciones y emisiones',`<p>Empresa de destino · ${esc(a.name)}. Usa la plantilla CSV en UTF-8 con punto y coma. Fecha AAAA-MM-DD y números sin separador de miles. Hasta 1.000 filas por carga.</p><p>Para una medición indica el nombre y la unidad exactos del indicador. Para emisiones indica además alcance, factor en kgCO₂e por unidad y fuente. Reemplaza los ejemplos de la plantilla.</p>
 ${btn('Descargar plantilla','templateCSV()','download')}<label style="margin:18px 0">Archivo CSV<input type="file" accept=".csv" onchange="previewCSV(this)"></label><div id="preview"></div>`)
}
function templateCSV(){
 let m=a.metrics[0]
 csv('ESG4000-Plantilla',[importHeader,...(m?[[a.name,a.sites[0],today(),m.name,1,m.unit,'','','','EJEMPLO']]:[]),[a.name,a.sites[0],today(),'Diésel',1,'L',1,'','Completar fuente','EJEMPLO']])
}
function splitCSV(line){
 const fields=[];let quoted=false,word=''
 for(let i=0;i<line.length;i++){
  const c=line[i]
  if(c==='"'){if(quoted&&line[i+1]==='"'){word+='"';i++}else quoted=!quoted}
  else if(c===';'&&!quoted){fields.push(word.trim());word=''}else word+=c
 }
 return quoted?[]:[...fields,word.trim()]
}
function checkCSV(text){
 const lines=text.replace(/^\uFEFF/,'').trimEnd().split(/\r?\n/)
 if(splitCSV(lines.shift()).join('|')!==importHeader.join('|'))throw Error('El encabezado no coincide con la plantilla.')
 if(lines.length>1000||!lines.length)throw Error('Selecciona un archivo con 1 a 1.000 registros.')
 const key=r=>JSON.stringify([r.site,r.date,r.metric,r.name,r.ref]).toLowerCase()
 let seen=new Set(a.rows.map(key)),valid=[],errors=[]
 const decimal=s=>/^-?\d+([.,]\d+)?$/.test(s)?Number(s.replace(',','.')):NaN
 lines.forEach((line,i)=>{
  if(!line.trim())return
  let cells=splitCSV(line),[company,site,date,name,qty,unit,scope,factor,source,ref]=cells
  const fail=t=>errors.push([i+2,t])
  if(cells.length!==10||cells.some(x=>x.length>180))return fail('Se requieren 10 campos de hasta 180 caracteres.')
  if(company!==a.name||!a.sites.includes(site))return fail('Verifica la empresa y el contrato.')
  if(!/^\d{4}-\d\d-\d\d$/.test(date)||date<'1900-01-01'||date>'2200-12-31'||isNaN(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date)return fail('Fecha inválida.')
  if(!name||!ref||!unit||ref==='EJEMPLO'||!Number.isFinite(decimal(qty)))return fail('Revisa concepto, cantidad, unidad y referencia. Sustituye las filas de ejemplo.')
  const r={id:uid(),date,site,ref,value:decimal(qty)}
  if(scope){
   if(!/^[123]$/.test(scope)||!source||r.value<0||!(decimal(factor)>=0)||!Number.isFinite(r.value*decimal(factor)))return fail('Revisa alcance, factor, cantidad y fuente.')
   Object.assign(r,{name,unit,scope:+scope,factor:decimal(factor),source})
  }else{
   const m=a.metrics.find(m=>m.name===name&&m.unit===unit)
   if(!m||factor||source)return fail('Comprueba nombre y unidad del indicador o especifica el alcance de la emisión.')
   r.metric=m.id
  }
  if(seen.has(key(r)))return fail('Duplicado por contrato, fecha, concepto y referencia.')
  seen.add(key(r));valid.push(r)
 })
 return {valid,errors}
}
async function previewCSV(input){
 batch=[];const file=input.files[0],out=$('preview')
 out.innerHTML=''
 if(!file)return
 if(file.size>2000000){out.textContent='El archivo supera los 2 MB.';return}
 try{
 const {valid,errors}=checkCSV(await file.text())
 if(input.files[0]!==file)return
 if(errors.length){out.innerHTML=`<p class="danger">${errors.length} filas con problemas. Corrige el archivo antes de importar.</p>${table('Fila|Motivo',errors.slice(0,25).map(([n,t])=>`<tr><td>${n}</td><td class="wrap">${t}</td></tr>`))}`;return}
 if(!valid.length)throw Error('No se encontraron registros.')
 batch=valid
 out.innerHTML=`<p>${batch.length} registros válidos · Vista previa de las primeras 10 filas</p>${table('Fecha|Contrato|Concepto|Cantidad|tCO₂e',batch.slice(0,10).map(r=>`<tr><td>${r.date}</td><td>${esc(r.site)}</td><td>${esc(r.name||metric(r.metric).name)}</td><td>${num(r.value)} ${esc(r.unit||metric(r.metric).unit)}</td><td>${r.scope?num(co2(r)):'—'}</td></tr>`))}<div class="actions" style="margin-top:18px">${btn('Importar '+batch.length+' registros','applyCSV()','upload','primary')}</div>`
 }catch(e){out.textContent=e.message}
}
function applyCSV(){
 if(!batch.length||pending)return
 const n=batch.length
 a.rows.push(...batch);period=batch[0].date.slice(0,4);site=search='';batch=[];save(n+' registros importados')
}

