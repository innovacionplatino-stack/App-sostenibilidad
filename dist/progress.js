'use strict'
const level=v=>v==null?'Sin evaluar':v<3?'Requiere mejora':v<4.5?'En desarrollo':'Avanzado'
const paint=v=>v==null?'#829598':v<3?'#bc503e':v<4.5?'#ac690d':'#007b62'
const subjects=['Uso de recursos, contaminación y protección del entorno.','Condiciones laborales, seguridad y relación con las personas.','Responsabilidades, políticas, transparencia y controles internos.']
const pct=(x,y)=>y?Math.round(100*x/y):0
const track=(p,color,mark=null)=>`<span class="track"><i style="width:${Math.max(0,Math.min(100,p))}%;background:${color}"></i>${mark==null?'':'<u style="left:'+mark+'%"></u>'}</span>`
function interpretation(d){
 if(!d.rated)return 'Todavía no hay respuestas puntuables.'
 let missing=d.n-d.rated
 return level(d.score)+' en lo evaluado. '+(missing?'Faltan '+missing+' componentes por puntuar. No se puede generalizar a toda el área.':'Todos los componentes tienen datos. Comprueba las evidencias.')
}
function conclusion(e){
 let low=e.groups.filter(g=>g.score!=null&&g.score<3).sort((a,b)=>a.score-b.score)[0]
 let gap=e.axes.filter(d=>!d.rated||d.rated<d.n).sort((a,b)=>a.rated/a.n-b.rated/b.n)[0]
 return [e.index==null?'Faltan datos en al menos una dimensión para calcular la madurez global.':level(e.index)+' · '+fixed(e.index)+' de 5. '+(e.ready?'Categoría interna '+grade(e.index)+'.':'El resultado es provisional. No corresponde asignar categoría.'),
 gap?'Completa '+gap.d+': solo '+gap.rated+' de '+gap.n+' componentes tienen puntaje.':'',
 low?'Revisa primero '+low.t+' ('+fixed(low.score)+'/5), el componente con menor puntaje observado.':'',
 e.blocked?'Hay '+e.blocked+' controles críticos pendientes. Responde y valida sus evidencias antes de cerrar la evaluación.':'',
 e.pending?'Quedan '+e.pending+' criterios sin resolver o sin evidencia aceptada.':''].filter(Boolean)
}
function timeline(){
 const t=assessment()
 return (t.cuts||[]).filter(x=>x.profile===profile(t)&&x.edition===edition&&x.index!=null).slice().reverse().map(x=>[x.date,x.index,x.name]).concat([[today(),evaluate(t).index,'Actual']]).filter(x=>x[1]!=null)
}
function lineChart(points){
 if(points.length<2)return '<p>Para ver una tendencia necesitas dos valores. Guarda un corte y compara el resultado después de una nueva revisión.</p>'
 const sub=points.slice(-8),x=i=>40+550*i/(sub.length-1),y=v=>160-28*v
 return `<svg viewBox="0 0 630 194" style="width:100%" role="img" aria-label="Evolución de madurez">${[1,2,3,4,5].map(n=>`<path d="M25 ${y(n)}H608" stroke="#d8e4e2"/><text x="6" y="${y(n)+4}">${n}</text>`).join('')}<polyline fill="none" stroke="#00765c" stroke-width="3" points="${sub.map((p,i)=>x(i)+','+y(p[1])).join(' ')}"/>${sub.map((p,i)=>`<g text-anchor="middle"><circle cx="${x(i)}" cy="${y(p[1])}" r="5" fill="${paint(p[1])}"><title>${esc(p[2])}</title></circle><text x="${x(i)}" y="${y(p[1])-9}">${fixed(p[1])}</text><text x="${x(i)}" y="164" font-size="11">${esc(p[0])}</text><text x="${x(i)}" y="181" font-size="11">${esc(p[2].slice(0,10))}</text></g>`).join('')}</svg><p>Mismo perfil y versión. Los cambios de cobertura también pueden mover la línea.</p>`
}
function scorePanel(e){
 const done=e.items.length-e.pending
 return `<section class="panel"><div class="line"><h2>Madurez ESG · ${esc(scopeName())}</h2>${pill(e.ready?e.status:'Resultado provisional',e.ready?'':'warn')}</div>
 <div class="insight"><div class="bigscore"><small>Madurez global</small><strong>${fixed(e.index)} <small>/ 5</small></strong>${e.index==null?'Faltan dimensiones':fixed((e.index-1)*25)+' puntos sobre 100'}<p>Promedio de las tres dimensiones. Cada una pesa un tercio. La escala de 100 puntos expresa el mismo índice, no el porcentaje de cumplimiento.</p></div><div><h2>¿Qué significa el resultado?</h2>${conclusion(e).map(x=>'<p>'+esc(x)+'</p>').join('')}${btn('Abrir plan de mejora','go(9)','arrow-right','ghost')}${btn('Evaluación CSV','exportEvaluation()','download','ghost')}</div></div>
 <div class="line"><h2>Puntaje y cobertura por dimensión</h2><small>Selecciona una barra para ver los componentes.</small></div>
 <p>Menos de 3 requiere mejora · Desde 3 hasta menos de 4,5 está en desarrollo · Desde 4,5 es avanzado. Son referencias internas para orientar la revisión.</p>
 ${e.axes.map((d,i)=>`<button class="axisRow" onclick="axisPanel(${i})"><span><b>${d.d}</b><small>${subjects[i]}</small></span><span><b style="color:${paint(d.score)}">${fixed(d.score)} / 5</b>${track(20*d.score,paint(d.score),60)}<small>${level(d.score)}</small></span><span><b>${d.rated} de ${d.n} componentes</b>${track(pct(d.rated,d.n),'#47759f')}<small>${interpretation(d)}</small></span></button>`).join('')}
 <p>La marca vertical indica 3 sobre 5. La barra azul mide cuántos componentes tienen algún puntaje. Un componente puede tener preguntas pendientes.</p>
 <b>Revisión con evidencia · ${done} de ${e.items.length} criterios resueltos</b>${track(pct(done,e.items.length),'#00785f')}<small>Incluye ${e.excluded} exclusiones justificadas. Un control crítico requiere al menos 3 puntos y evidencia aceptada.</small></section>
 <section class="panel"><div class="line"><h2>Evolución de la madurez</h2>${btn('Guardar corte','snapshot()','plus')}</div>${lineChart(timeline())}</section>${operating()}`
}
function axisPanel(i){
 const gs=evaluate(assessment()).groups.filter(g=>g.d===dims[i])
 showPanel(dims[i]+' · componentes',gs.map(g=>`<button class="axisRow" onclick="document.querySelector('dialog').close();jumpComponent(${components.findIndex(c=>c[0]===g.c)})"><b>${esc(g.t)}</b><span>${fixed(g.score)} / 5 ${track(g.score*20,paint(g.score))}</span><span>${level(g.score)} · ${g.pending} por revisar →</span></button>`).join(''))
}
function targetText(m){
 const v=value(m)
 if(v==null)return 'Sin medición. No se puede evaluar.'
 const delta=Math.abs(v-m.goal)
 return (meets(m,v)?'En meta':'Fuera de meta')+(delta?' · '+(meets(m,v)?'margen':m.dir==='≤'?'exceso':'faltan')+' '+num(delta)+' '+(m.unit==='%'?'puntos porcentuales':m.unit):' · valor exacto')
}
function meter(m){
 const v=value(m),max=Math.max(1,Math.abs(v||0),Math.abs(m.goal))*1.12
 return `<small>${m.dir==='≤'?'Máximo permitido':'Mínimo esperado'} · ${num(m.goal)} ${esc(m.unit)}</small>${v!=null&&v>=0&&m.goal>=0?track(100*v/max,meets(m,v)?'#008567':'#ba523b',100*m.goal/max):''}`
}
function carbonRead(){
 const r=carbon(),old=atPeriod(prior(period)).filter(x=>x.scope),v=sum(r,co2),w=sum(old,co2)
 return !r.length?'Sin emisiones registradas. La ausencia de datos no equivale a cero.':!w?'No hay datos comparables del período anterior.':(v===w?'Sin cambio':(v>w?'Subieron ':'Bajaron ')+num(Math.abs(v-w)*100/w)+' %')+' respecto de '+prior(period)+'. Verifica que se informaron las mismas fuentes y un volumen de actividad comparable.'
}
function operating(){
 return `<section class="panel"><div class="line"><h2>Resultados operativos · ${esc(period)}</h2>${page===5?'':btn('Cambiar período','go(5)','','ghost')}</div><p>La línea vertical marca la meta. Las mediciones del período se analizan aparte del cuestionario.</p>${a.metrics.map((m,i)=>`<button class="axisRow" onclick="detail(${i})"><span><b>${esc(m.name)}</b><small>${esc(meaning(m))}</small></span><span>${esc(m.agg)} · ${num(value(m))} ${esc(m.unit)}${meter(m)}</span><b>${esc(targetText(m))}</b></button>`).join('')}<h3>Huella de carbono · ${carbon().length?num(sum(carbon(),co2)):'—'} tCO₂e</h3><p>${carbonRead()}</p></section>`
}
function normGuide(){
 return `<section class="panel"><h2>¿Para qué sirve la norma ESG 4000?</h2><p>Es el marco propio que define qué se evalúa, qué evidencia revisar y cómo se calcula la madurez. Usa esta biblioteca para localizar un requisito, entender su peso y abrir su pregunta. La clasificación es interna y no acredita una certificación externa.</p>
 <div class="tasks">${task('1 · Requisitos','Cada componente agrupa preguntas sobre una práctica. Revisa las que corresponden al sector.','list-checks','go(4)')}${task('2 · Puntuación','El resultado combina las dimensiones ambiental, social y de gobernanza.','chart-no-axes-combined','go(8)')}${task('3 · Corrección','Asigna medidas, plazos y evidencias a los hallazgos.','clipboard-list','go(9)')}</div><p>Por ejemplo, medir el agua indica cuánto consumiste. Evaluar la gestión del agua permite verificar si existen responsables y controles documentados.</p></section>`
}


const dayMs=86400000
const addDays=(date,n)=>new Date(Date.parse(date)+n*dayMs).toISOString().slice(0,10)
const days=(s,d)=>Math.round((Date.parse(d)-Date.parse(s))/dayMs)
function jobs(e=evaluate(assessment())){
 const dict=assessment().actions||{}
 return Object.entries(dict).map(([id,t])=>{
 const x=e.items.find(x=>x.id===id)
 if(!x&&!id.startsWith('manual-'))return null
 let start=t.start||[t.date||today(),t.due].sort()[0],progress=+(t.progress??(t.state==='Cerrada'?100:0))
 const expected=Math.round(100*Math.max(0,Math.min(1,(days(start,today())+1)/(days(start,t.due)+1))))
 return {...t,id,x,start,progress,expected,status:actionStatus(t,x||{}),group:t.group||'Plan de mejora',priority:t.priority||(x?.blocked?'Alta':'Media')}
 }).filter(Boolean)
}
function suggest(){
 const e=evaluate(assessment()),taken=assessment().actions||{}
 const candidates=e.items.filter(x=>x.issue&&!taken[x.id]).sort((a,b)=>priority(b)-priority(a))
 function priority(x){return x.blocked?5:x.proof?.state==='Observada'?4:x.issue==='Brecha de gestión'?3:x.raw?2:1}
 const items=candidates.slice(0,6).map(x=>{
 const missing=!x.raw,weak=x.score!=null&&x.score<3
 return {id:x.id,task:(missing?'Levantar antecedentes y evaluar ':weak?'Corregir la práctica y verificar ':x.blocked?'Validar el control crítico de ':x.raw==='No aplica'?'Justificar la exclusión de ':'Validar la evidencia de ')+x.q[5],objective:x.q[2],owner:['Encargado ambiental','Gestión de personas','Control interno'][dims.indexOf(x.axis)],priority:x.blocked?'Alta':'Media',target:missing?'Respuesta documentada, responsable y evidencia revisada':weak?'Puntaje de al menos 3 con evidencia aceptada':'Evidencia revisada con referencia verificable',reason:x.blocked?'Control crítico · '+x.issue:x.issue}
 })
 for(const m of a.metrics){
 if(items.length>=9)break
 if(value(m)==null||meets(m,value(m))||jobs(e).some(j=>j.metric===m.id&&j.period===period))continue
 items.push({metric:m.id,period,task:(m.dir==='≤'?'Reducir ':'Aumentar ')+m.name,objective:'Analizar causas y verificar la siguiente medición de '+m.name+' · '+period,owner:m.owner||'Operaciones',priority:'Media',target:m.dir+' '+m.goal+' '+m.unit,reason:targetText(m)})
 }
 return weeklyTasks(items.map(t=>({...t,procedure:procedureSteps(t).join('\n'),group:'Mejora ESG · '+today(),state:'Abierta',progress:0})))
}
function mondayOf(date){return addDays(date,-((new Date(date).getUTCDay()+6)%7))}
function nextMonday(date){return mondayOf(addDays(date,6))}
function firstFreeMonday(group){
 const last=jobs().filter(t=>t.group===group).map(t=>t.due).sort().at(-1)
 return nextMonday(last&&last>=today()?addDays(last,1):today())
}
function weeklyTasks(list,first=list.length?firstFreeMonday(list[0].group):nextMonday(today())){
 return list.map((t,i)=>({...t,start:addDays(first,7*i),due:addDays(first,7*i+6)}))
}
const shortDay=date=>date.slice(8)+'/'+date.slice(5,7)
function weeksOf(list){
 const start=mondayOf(list.map(t=>t.start).sort()[0])
 const end=addDays(mondayOf(list.map(t=>t.due).sort().at(-1)),6)
 const span=days(start,end)+1
 return {start,end,span,count:span/7}
}
function weekName(t,start){
 const a=1+Math.floor(days(start,t.start)/7),b=1+Math.floor(days(start,t.due)/7)
 return a===b?'Semana '+a:'Semanas '+a+' a '+b
}
function gantt(list){
 if(!list.length)return '<p>Aún no hay actividades programadas.</p>'
 list=list.slice().sort((a,b)=>a.start.localeCompare(b.start))
 const {start,end,span,count}=weeksOf(list),now=days(start,today())
 const headers=Array.from({length:count},(_,i)=>{
 const mon=addDays(start,7*i),sun=addDays(mon,6)
 return `<div><b>Semana ${i+1}</b><small>${shortDay(mon)} – ${shortDay(sun)}</small></div>`
 }).join('')
 return `<p>Lunes a domingo · ${start} al ${end}</p><div class="scroll"><div class="schedule" style="--weeks:${count};min-width:${Math.max(575,240+count*112)}px"><div class="gRow"><b>Acción · avance</b><div class="weekHead">${headers}</div></div>
 ${list.map((t,i)=>`<div class="gRow"><span><b>${weekName(t,start)} · ${t.progress}%</b><br>${esc(t.task)}<small>${shortDay(t.start)} – ${shortDay(t.due)} · ${esc(t.owner)}</small></span><div class="lane"><span style="left:${100*days(start,t.start)/span}%;width:${100*(days(t.start,t.due)+1)/span}%"><i style="width:${t.progress}%"></i></span>${now>=0&&now<span?'<u style="left:'+100*now/span+'%"></u>':''}</div></div>`).join('')}</div></div><p>Azul claro · plazo programado &nbsp; Verde · avance informado &nbsp; Rojo · hoy, si está dentro del calendario.</p>`
}
let draft=[],planGroup=''
function proposal(){
 draft=suggest()
 if(!draft.length)return notify('No hay hallazgos o metas fuera de rango sin acción asignada.')
 showPanel('Propuesta de mejora · '+scopeName(),`<p>Se priorizan hasta seis criterios pendientes, empezando por los críticos, y hasta tres metas incumplidas de ${esc(period)}. Cada actividad ocupa una semana completa. Si quitas una, las siguientes se adelantan siete días.</p><div id="preview"></div>${draft.map((t,i)=>`<div class="binrow"><label><input type="checkbox" class="acceptTask" checked onchange="previewPlan()"> ${esc(t.id||'Indicador')} · ${esc(t.task)}</label><p>${esc(t.reason)} · ${esc(t.objective)}</p><small>Objetivo · ${esc(t.target)}</small>${procedureView(t)}</div>`).join('')}<div class="actions">${btn('Incorporar selección','acceptPlan()','plus','primary')}</div>`)
 previewPlan()
}
const chosenTasks=()=>weeklyTasks(draft.filter((t,i)=>document.querySelectorAll('.acceptTask')[i]?.checked),draft[0].start)
function previewPlan(){$('preview').innerHTML=gantt(chosenTasks())}
function acceptPlan(){
 const list=chosenTasks()
 if(!list.length)return notify('Selecciona al menos una acción.')
 const dict=assessment().actions??={}
 for(const t of list){const id=t.id||'manual-'+uid();if(!dict[id])dict[id]={...t,date:today(),logs:[{date:today(),progress:0,note:'Propuesta incorporada',state:t.state,owner:t.owner,start:t.start,due:t.due}]}}
 planGroup=list[0].group;issueFilter='Todo';save('Propuesta incorporada. Confirma responsables y plazos en Editar.')
}
function actionPage(){
 const e=evaluate(assessment()),list=jobs(e),groups=[...new Set(list.map(t=>t.group))]
 if(!groups.includes(planGroup))planGroup=''
 const set=list.filter(t=>!planGroup||t.group===planGroup)
 const overdue=set.filter(t=>t.status==='Vencida').length
 const active=set.filter(t=>t.status!=='Cerrada')
 const gaps=e.items.filter(x=>x.issue&&!assessment().actions?.[x.id])
 const shown=gaps.filter(x=>issueFilter==='Críticas'?x.blocked:issueFilter==='Sin respuesta'?!x.raw:issueFilter==='Atención'?x.blocked||x.raw:true)
 return `<section class="panel"><div class="line"><h2>Plan de trabajo</h2><div class="row">${btn('Proponer plan con Gantt','proposal()','calendar-days','primary')}${btn('Crear plan manual','editJob(-1,true)','plus')}${btn('Exportar CSV','planCSV()','download')}</div></div>
 <p>La propuesta parte de los criterios sin resolver y de las metas incumplidas en ${esc(period)}. También puedes crear un plan propio y agrupar varias acciones bajo el mismo nombre.</p>
 <select aria-label="Plan" onchange="planGroup=this.value;render()">${opts([['','Todos los planes'],...groups],planGroup)}</select>
 <div class="grid">${[['Acciones',set.length],['Cerradas',set.length-active.length],['Vencidas',overdue],['Avance medio',set.length?Math.round(mean(set.map(t=>t.progress)))+' %':'—']].map(([k,v])=>`<div class="mini">${k}<b>${v}</b></div>`).join('')}</div><h2>Carta Gantt</h2>${gantt(set)}</section>
 <section class="panel"><div class="line"><h2>Seguimiento</h2><select aria-label="Estado del plan" onchange="issueFilter=this.value;render()">${opts([['Todo','Todas las acciones'],'Vencidas','En curso','Abierta','En revisión','Cerrada','Reabrir'],['Atención','Críticas','Sin respuesta'].includes(issueFilter)?'Todo':issueFilter)}</select></div>
 <p>El avance previsto distribuye el trabajo de forma uniforme entre las fechas programadas. La diferencia se expresa en puntos porcentuales.</p>
 ${set.filter(t=>issueFilter==='Vencidas'?t.status==='Vencida':['En curso','Abierta','En revisión','Cerrada','Reabrir'].includes(issueFilter)?issueFilter===t.status:true).map(t=>{
 const n=list.indexOf(t),diff=t.progress-t.expected
 return `<div class="binrow"><div class="line"><b>${esc(t.group)} · ${esc(t.task)}</b>${pill(esc(t.status),t.status==='Cerrada'?'':'warn')}</div><p>${esc(t.owner)} · Prioridad ${esc(t.priority)} · Hasta ${esc(t.due)} ${t.status==='Vencida'?' · '+days(t.due,today())+' días de atraso':''}</p><p>${esc(t.target||t.x?.q[2])}</p>${t.next?`<p>Siguiente paso · ${esc(t.next)}</p>`:''}
 ${procedureView(t)}
 ${track(t.progress,'#008267',t.expected)}<p>Real ${t.progress}% · Previsto ${t.expected}% · ${diff>0?'+':''}${diff} puntos</p>
 <div class="row">${btn('Registrar avance','logProgress('+n+')','pencil','primary')}${btn('Editar','editJob('+n+')')}${btn('Historial','jobHistory('+n+')')}${t.x?btn('Ver criterio','resolveItem('+bank.indexOf(t.x.q)+')'):''}</div></div>`
 }).join('')||'<p>No hay acciones con esta selección.</p>'}</section>
 <section class="panel"><div class="line"><h2>Hallazgos sin acción · ${gaps.length}</h2><select aria-label="Filtrar hallazgos" onchange="issueFilter=this.value;render()">${opts([['Todo','Todos'],'Atención','Críticas','Sin respuesta'],issueFilter)}</select></div>${table('Criterio|Motivo|Acciones',shown.map(x=>`<tr><td class="wrap">${x.id} · ${esc(x.q[2])}</td><td>${esc(x.issue)}</td><td>${btn('Evaluar','resolveItem('+bank.indexOf(x.q)+')','','ghost')}${btn('Crear acción','editJob(-1,false,'+bank.indexOf(x.q)+')','plus')}</td></tr>`))}</section>`
}
function editJob(n=-1,newGroup=false,q=-1){
 const t=jobs()[n]||{},x=t.x||evaluate(assessment()).items.find(x=>x.q===bank[q]),id=t.id||x?.id||'manual-'+uid()
 const opt=optionalJobField,first=t.start||firstFreeMonday(newGroup?null:planGroup||'Plan de mejora')
 form(n>=0?'Actualizar acción':newGroup?'Nuevo plan · primera acción':'Nueva acción',
 (x?'<p class="wide">'+esc(x.q[2])+'</p>':'')+field('Nombre del plan','group',newGroup?'':t.group||planGroup||'Plan de mejora','text',true)+field('Acción concreta','task',t.task,'text',true)+opt('Problema o causa','objective',t.objective||x?.issue)+field('Resultado verificable','target',t.target||x?.q[5]||t.task,'text',true)+field('Responsable','owner',t.owner)+(remote?`<label>Cuenta para registrar avances<select id="assignedUser" name="assignee"><option value="${esc(t.assignee)}">Sin cambiar</option></select></label>`:'')+field('Prioridad','priority',t.priority||'Media',['Alta','Media','Baja'])+field('Inicio · lunes','start',first,'date',false,`onchange="if(this.value){this.value=mondayOf(this.value);this.form.elements.due.value=addDays(this.value,6)}"`)+field('Término · domingo','due',t.due||addDays(first,6),'date',false,'readonly')+field('Avance real (%)','progress',t.progress||0,'number',false,'min="0" max="100"')+field('Estado','state',t.status==='Reabrir'?'En curso':t.state,['Abierta','En curso','En revisión','Cerrada'])+`<label class="wide">Procedimiento y evidencia de cierre · un paso por línea<textarea name="procedure" rows="6" maxlength="1200">${esc(t.procedure||(x||t.metric?procedureSteps({...t,id,x}).join('\n'):''))}</textarea></label>`+opt('Recursos o presupuesto','resources',t.resources)+opt('Obstáculos y siguiente paso','next',t.next)+opt('Referencia de evidencia o folio de cierre','close',t.close)+field('Comentario para el historial','note',n<0?'Inicio de acción':'','text',true),d=>{
 if((d.start!==t.start||d.due!==t.due)&&(mondayOf(d.start)!==d.start||addDays(d.start,6)!==d.due))return 'Selecciona una semana completa de lunes a domingo.'
 if((d.start!==t.start||d.due!==t.due||d.group!==t.group)&&jobs().some(j=>j.id!==id&&j.group===d.group&&j.start<=d.due&&j.due>=d.start))return 'Esta semana ya tiene una actividad en el mismo plan. Selecciona otro lunes.'
 if(d.start>d.due)return 'La fecha de término debe ser posterior o igual al inicio.'
 d.progress=+d.progress
 if(d.state==='Cerrada'&&(d.progress!==100||!d.close||d.close==='Pendiente'||x?.issue))return 'Para cerrar, registra 100 %, identifica la evidencia y resuelve el criterio vinculado con su evidencia aceptada.'
 if(d.state==='Abierta'&&d.progress)d.state='En curso'
 const logs=[...(t.logs||[]),{...d,date:today()}]
 ;(assessment().actions??={})[id]={...d,logs,date:today(),metric:t.metric,period:t.period}
 planGroup=d.group;issueFilter='Todo';save('Acción guardada en el historial')
 })
 if(remote)assignments(t.assignee)
}
function jobHistory(i){
 const t=jobs()[i]
 showPanel(t.task,`<p>${esc(t.objective)} · ${esc(t.target)}</p>${(t.logs||[]).slice().reverse().map(l=>`<div class="binrow"><b>${esc(l.date)} · ${esc(l.state)} · ${esc(l.progress)}%</b><p>${esc(l.note)} · ${esc(l.owner)} · ${esc(l.start)} → ${esc(l.due)}</p><p>${esc(l.next)} ${esc(l.close)}</p></div>`).join('')||'<p>Sin actualizaciones registradas.</p>'}`)
}
function planCSV(){csv('Plan-ESG',[['Empresa','Ámbito','Plan','Acción','Responsable','Inicio','Plazo','Estado','Real %','Previsto %','Objetivo','Evidencia','Procedimiento'],...jobs().map(t=>[a.name,scopeName(),t.group,t.task,t.owner,t.start,t.due,t.status,t.progress,t.expected,t.target,t.close,procedureSteps(t).join(" / ")])])}


function optionalJobField(label,key,v){return field(label,key,v,'text',true).replace(' required','')}
function logProgress(i){
 const t=jobs()[i],old=assessment().actions[t.id]
 form('Seguimiento · '+esc(t.task),`<p class="wide">${esc(t.owner)} · Plazo ${esc(t.due)} · Previsto ${t.expected}% · Último avance ${t.progress}%</p>`+
 field('Avance acumulado (%)','progress',t.progress,'number',false,'min="0" max="100"')+
 field('Estado','state',t.status==='Reabrir'?'En curso':t.state,['Abierta','En curso','En revisión','Cerrada'])+
 field('¿Qué se completó?','note','','text',true)+optionalJobField('Bloqueos y próximo paso','next',t.next)+optionalJobField('Referencia de evidencia o folio de cierre','close',t.close),d=>{
 d.progress=+d.progress
 if(d.state==='Cerrada'&&(d.progress!==100||!d.close||d.close==='Pendiente'||t.x?.issue))return 'Para cerrar, registra 100 %, identifica la evidencia y resuelve el criterio vinculado.'
 if(d.state==='Abierta'&&d.progress)d.state='En curso'
 const date=today(),logs=[...(old.logs||[]),{...d,date,start:t.start,due:t.due,owner:t.owner}]
 assessment().actions[t.id]={...old,start:t.start,...d,date,logs}
 issueFilter='Todo';save('Avance registrado')
 })
}

