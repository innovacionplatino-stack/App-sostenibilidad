'use strict'
const edition='ESG 4000 · Piloto 0.1'
const profiles=['General','Minería','Construcción']
const critical=new Set(['P013','P035','P041','P053','P067','P084'])
const mean=xs=>xs.length?xs.reduce((s,x)=>s+x,0)/xs.length:null
const fixed=x=>x==null?'—':x.toFixed(2).replace('.',',')
const today=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'America/Santiago'})
const grade=n=>n>=4.5?'Oro':n>=3?'Plata':'Bronce'
const profile=org=>profiles.includes(org.profile)?org.profile:'General'
function evaluate(org){
 const qs=bank.filter(q=>q[4]==='General'||q[4]===profile(org))
 const items=qs.map(q=>{
  let [id,c,,scale]=q,raw=String(org.answers[id]??''),proof=org.proofs?.[id],key=critical.has(id)
  let score=scale.includes('Likert')?(/^[1-5]$/.test(raw)?+raw:null):raw==='Sí'?5:raw==='No'?1:null
  const reviewed=!!(proof&&proof.answer===raw&&proof.state==='Aceptada'&&proof.ref?.trim()&&proof.who?.trim()&&proof.date)
  const excluded=raw==='No aplica'&&!key&&reviewed
  const blocked=key&&(score===null||score<3||!reviewed)
  let issue=excluded?'':raw==='No aplica'?(key?'Crítico obligatorio':'Justificar exclusión'):score===null?'Sin respuesta':score<3?'Brecha de gestión':proof?.state==='Observada'?'Evidencia observada':!reviewed?'Falta revisar respaldo':''
  return {id,q,c,axis:axis(c),score,excluded,reviewed,key,blocked,issue,raw,proof}
 })
 const groups=components.map(([c,t])=>{
  let members=items.filter(x=>x.c===c),xs=members.filter(x=>x.score!==null)
  return {c,t,d:axis(c),n:members.length,valid:xs.length,score:mean(xs.map(x=>x.score)),pending:members.filter(x=>!x.excluded&&(!x.reviewed||x.score==null)).length}
 }).filter(g=>g.n)
 const axes=dims.map(d=>{let gs=groups.filter(g=>g.d===d);let rated=gs.filter(g=>g.score!=null)
  return {d,score:mean(rated.map(g=>g.score)),n:gs.length,rated:rated.length}})
 const index=axes.every(x=>x.score!=null)?mean(axes.map(x=>x.score)):null
 const pending=items.filter(x=>!x.excluded&&(x.score===null||!x.reviewed)).length
 const blocked=items.filter(x=>x.blocked).length
 const excluded=items.filter(x=>x.excluded).length
 const ready=!!items.length&&index!=null&&!pending&&!blocked
 const status=blocked?'Control crítico pendiente':!ready?'En evaluación':grade(index)
 return {items,groups,axes,index,pending,blocked,excluded,status,ready}
}
function switchProfile(p){
 if(!profiles.includes(p))return
 cursor=0;assessment().profile=p;sector='Perfil';area=component='';onlyOpen=false;save('Perfil actualizado. Se conservaron las respuestas de los otros bloques.')
}
function reviewFields(x){
 let id=x[0],pr=assessment().proofs?.[id]
 return `<div>${critical.has(id)?pill('Crítico','warn'):''}${pr?pill(esc(pr.state),pr.state==='Aceptada'?'':'warn'):''}${btn(pr?'Revisar respaldo':'Añadir respaldo','review('+bank.indexOf(x)+')','file-text','ghost')}</div>`
}
function review(i){
 const q=bank[i],id=q[0],raw=assessment().answers[id],pr=assessment().proofs?.[id]||{}
 if(!raw)return notify('Responde la pregunta antes de revisar el respaldo.')
 if(critical.has(id)&&raw==='No aplica')return notify('Elige una respuesta para este control obligatorio.')
 form('Revisión · '+esc(id),`<div class="wide">${esc(q[2])}<p>Respuesta actual · ${esc(raw)}</p></div>`+
 field(raw==='No aplica'?'Motivo y referencia que justifican la exclusión':'Referencia de evidencia, fecha y ubicación','ref',pr.ref,'text',true)+
 field('Persona que revisa','who',pr.who||'','text',true)+field('Resultado','state',pr.state||'Pendiente',['Pendiente','Aceptada','Observada'],true)+
 '<p class="wide">Aceptar confirma que el respaldo sustenta la respuesta, incluso cuando es negativa. Se guarda la referencia, no el archivo.</p>',d=>{
 assessment().proofs??={};assessment().proofs[id]={...d,date:today(),answer:raw};save('Revisión guardada')
 })
}
function scorePanel(e){
 return `<section class="panel"><div class="line"><div><h2>Índice de madurez · ${esc(profile(assessment()))}</h2><p>${edition} · ${e.ready?'Clasificación interna':'Resultado parcial sin categoría'}</p></div>${pill(e.status,e.ready?'':'warn')}</div>
 <div class="grid rating"><div><small>Índice sobre 5</small><strong>${fixed(e.index)}</strong><small>${e.index==null?'Faltan dimensiones':fixed((e.index-1)*25)+' / 100 puntos'}</small></div>
 ${e.axes.map(d=>`<div><small>${d.d}</small><strong>${fixed(d.score)}</strong><small>${d.rated} de ${d.n} componentes con datos</small></div>`).join('')}</div>
 <p>${e.items.length-e.pending} de ${e.items.length} criterios revisados con respaldo · ${e.excluded} exclusiones aceptadas · ${e.blocked} controles críticos por resolver.</p>
 <p>${e.ready?'Resultado interno del piloto. No acredita certificación ni habilitación contractual.':'Para clasificar, revisa todos los respaldos, cubre las tres dimensiones y resuelve los controles críticos.'}</p>
 <div class="row">${page===8?'':btn('Ver evaluación','go(8)','chart-no-axes-combined','ghost')}${btn('Gestionar brechas','go(9)','clipboard-list','ghost')}</div></section>`
}
function results(){
 let e=evaluate(assessment())
 return scorePanel(e)+`<section class="panel"><div class="line"><h2>Control de requisitos críticos</h2>${btn('Guardar corte','snapshot()','plus')}</div>${table('Criterio|Requisito|Respuesta|Estado|Revisión',e.items.filter(x=>x.key).map(x=>`<tr><td>${x.id}</td><td class="wrap">${esc(x.q[2])}</td><td>${esc(x.raw||'Pendiente')}</td><td>${x.blocked?pill(esc(x.issue),'warn'):pill('Conforme')}</td><td>${btn('Revisar','resolveItem('+bank.indexOf(x.q)+')','','ghost')}</td></tr>`))}</section>
 <section class="panel"><h2>Resultados por componente</h2><p>Se excluyen los criterios sin puntuación del promedio provisional. Un guion indica ausencia de datos puntuables.</p>${table('Componente|Dimensión|Puntuables|Por revisar|Puntaje',e.groups.map(g=>`<tr><td class="wrap">${g.c} · ${esc(g.t)}</td><td>${g.d}</td><td>${g.valid} / ${g.n}</td><td>${g.pending}</td><td>${fixed(g.score)}</td></tr>`))}</section>`+historyPanel()
}
function resolveItem(i){
 let q=bank[i];cursor=0;sector='Perfil';area='';component=q[1];onlyOpen=false;if(q[4]!=='General'&&q[4]!==profile(assessment())){component='';return notify('Selecciona el sector '+q[4]+' en el cuestionario para ver esta pregunta.')}cursor=questions().indexOf(q);go(4)
 let field=document.querySelector('[aria-label="'+q[0]+'"]')
 field?.scrollIntoView({block:'center'});field?.focus()
}
function snapshot(){
 form('Guardar corte del diagnóstico',field('Nombre del corte','name',today(),'text',true)+field('Responsable','owner','','text',true)+'<p class="wide">Conserva el resultado, las respuestas y los respaldos del perfil actual. El diagnóstico activo seguirá abierto.</p>',d=>{
 let e=evaluate(assessment());assessment().cuts??=[];assessment().cuts.unshift({...d,edition,date:today(),profile:profile(assessment()),index:e.index,status:e.status,rows:detailRows(e)});save('Corte guardado')
 })
}
function historyPanel(){
 if(!assessment().cuts?.length)return ''
 return '<section class="panel"><h2>Historial de cortes</h2>'+table('Corte|Fecha|Perfil|Índice|Estado|Detalle',assessment().cuts.map((x,i)=>`<tr><td>${esc(x.name)}</td><td>${esc(x.date)}</td><td>${esc(x.profile)}</td><td>${fixed(x.index)}</td><td>${esc(x.status)}</td><td>${btn('Exportar','exportCut('+i+')','download','ghost')}${btn('Eliminar','deleteCut('+i+')','trash','ghost danger')}</td></tr>`))+'</section>'
}
function exportCut(i){let x=assessment().cuts[i];csv('ESG4000-Corte',[['Corte','Responsable','Fecha','Versión','Perfil','Índice','Estado'],[x.name,x.owner,x.date,x.edition,x.profile,x.index,x.status],[],...x.rows])}
function detailRows(e){
 return [['Empresa','Ámbito','Versión','Perfil','Dimensión','Componente','Código','Criterio','Crítico','Respuesta','Puntaje','Exclusión aceptada','Referencia','Revisor','Fecha','Revisión','Hallazgo','Acción','Responsable','Plazo','Estado','Cierre'],...e.items.map(x=>{
 let p=x.proof||{},t=assessment().actions?.[x.id]||{}
 return [a.name,scopeName(),edition,profile(assessment()),x.axis,x.c,x.id,x.q[2],x.key?'Sí':'No',x.raw,x.score,x.excluded?'Sí':'No',p.ref,p.who,p.date,p.state,x.issue,t.task,t.owner,t.due,actionStatus(t,x),t.close]
 })]
}
function exportEvaluation(){
 let e=evaluate(assessment())
 csv('ESG4000-Evaluacion',[['Empresa','Ámbito','Versión','Perfil','Índice','Clasificación interna','Pendientes','Críticos pendientes'],[a.name,scopeName(),edition,profile(assessment()),e.index,e.status,e.pending,e.blocked],[],['Dimensión','Puntaje'],...e.axes.map(d=>[d.d,d.score]),[],['Componente','Nombre','Puntaje'],...e.groups.map(g=>[g.c,g.t,g.score]),[],...detailRows(e)])
}
function actionStatus(t,x){
 if(!t.task)return x.issue?'Sin plan':''
 if(t.state==='Cerrada')return x.issue?'Reabrir':t.state
 return t.due<today()?'Vencida':t.state
}
let issueFilter='Atención'
function actionPage(){
 const e=evaluate(assessment()),all=e.items.filter(x=>x.issue||assessment().actions?.[x.id]).sort((x,y)=>Number(y.blocked)-Number(x.blocked))
 let list=all.filter(x=>{
 let t=assessment().actions?.[x.id],s=actionStatus(t||{},x)
 return issueFilter==='Todo'||(issueFilter==='Atención'?(x.blocked||x.issue==='Brecha de gestión'||x.proof?.state==='Observada'||t&&s!=='Cerrada'):issueFilter==='Críticas'?x.blocked:issueFilter==='Con plan'?!!t:issueFilter==='Vencidas'?s==='Vencida':x.issue==='Sin respuesta')
 })
 return `<section class="panel"><div class="line"><h2>${list.length} criterios en la selección</h2><select aria-label="Filtrar brechas" onchange="issueFilter=this.value;render()">${opts(['Atención','Críticas','Sin respuesta','Con plan','Vencidas','Todo'],issueFilter)}</select></div><p>Atención incluye controles críticos pendientes, puntajes menores a 3, respaldos observados y acciones abiertas. Selecciona Todo para incluir los demás pendientes.</p>${table('Criterio y hallazgo|Acción|Responsable y plazo|Estado|Gestión',list.map(x=>{
 let t=assessment().actions?.[x.id]||{},i=bank.indexOf(x.q),s=actionStatus(t,x)
 return `<tr><td class="wrap"><b>${x.id} · ${esc(x.issue||'Resuelto')}</b>${x.blocked?' '+pill('Crítico','warn'):''}<p>${esc(x.q[2])}</p></td><td class="wrap">${esc(t.task||'—')}<p>${esc(t.close)}</p></td><td>${esc(t.owner||'—')}<p>${esc(t.due)}</p></td><td>${pill(esc(s),s==='Cerrada'?'':'warn')}</td><td>${btn('Evaluar','resolveItem('+i+')','','ghost')}${btn(t.task?'Editar':'Crear plan','plan('+i+')','pencil','ghost')}</td></tr>`
 }))}</section>`
}
function plan(i){
 let x=evaluate(assessment()).items.find(x=>x.q===bank[i]),t=assessment().actions?.[x.id]||{}
 form('Acción correctiva · '+x.id,'<p class="wide">'+esc(x.q[2])+'</p>'+field('Acción concreta','task',t.task,'text',true)+field('Responsable','owner',t.owner)+field('Fecha límite','due',t.due,'date')+field('Estado','state',x.issue&&t.state==='Cerrada'?'En curso':t.state,['Abierta','En curso','En revisión','Cerrada'],true)+field('Seguimiento o referencia de cierre','close',t.close||'Pendiente','text',true),d=>{
 if(d.state==='Cerrada'&&(x.issue||d.close==='Pendiente'))return 'Resuelve el hallazgo, acepta el respaldo y registra una referencia de cierre.'
 assessment().actions??={};assessment().actions[x.id]={...d,date:today()};save('Acción guardada')
 })
}


function methodNote(){
 return `<details class="panel method"><summary>Reglas de evaluación · Piloto 0.1</summary>
 <h3>Alcance y evidencia</h3><p>El perfil general considera 106 criterios. Minería agrega 99 y construcción agrega 101. Identifica el proceso, el período, la ubicación del respaldo y quién revisó cada respuesta. Si cambia una respuesta se exige una nueva revisión. El nombre del revisor es declarativo.</p>
 <h3>Escala de madurez</h3><p>En criterios binarios, Sí vale 5 y No vale 1. Para las prácticas graduadas, 1 indica ausencia de implementación, 2 una práctica parcial, 3 ejecución documentada, 4 medición y corrección, y 5 mejora demostrada entre períodos. Asigna el nivel más alto con respaldo suficiente.</p>
 <h3>Cálculo</h3><p>Promedia las respuestas puntuables de cada componente. Promedia los componentes puntuados de cada dimensión y asigna un tercio a cada dimensión. Si alguna carece de puntaje, no hay índice global. La escala de 0 a 100 se obtiene restando 1 al índice y multiplicando por 25. Las metas operacionales se informan por separado.</p>
 <h3>Exclusiones y requisitos críticos</h3><p>La opción No aplica requiere justificación aceptada. Las preguntas pendientes y las exclusiones no reciben puntos. Cada criterio crítico exige respaldo aceptado y al menos 3 puntos. La vista Evaluación enumera estos controles. Un incumplimiento crítico impide asignar categoría.</p>
 <h3>Clasificación interna</h3><p>Con todas las revisiones completas y sin bloqueos, Bronce corresponde a un índice menor a 3, Plata desde 3 hasta menos de 4,5 y Oro desde 4,5. Se compara el índice sin redondear. Los resultados orientan la mejora interna y no otorgan un sello ni autorizan contrataciones.</p>
 <h3>Seguimiento</h3><p>Para cerrar una acción, corrige la brecha, actualiza la respuesta y acepta su evidencia. Registra el folio de cierre. Guarda un corte con fecha y responsable antes de la siguiente revisión.</p></details>`
}

