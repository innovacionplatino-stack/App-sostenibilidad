'use strict'
const groups=[
 ['Inicio','layout-dashboard',[10,0]],
 ['Datos y metas','chart-no-axes-combined',[3,1,2]],
 ['Evaluación ESG','shield-check',[4,8,9,7]],
 ['Informes','file-text',[5]],
 ['Empresas y contratos','factory',[11,13]],
 ['Usuarios','users',[12]]
]
const names=['Panel ejecutivo','Indicadores','Huella de carbono','Registros','Cuestionario','Informes','Mi cuenta','Norma ESG 4000','Resultados','Plan de mejora','Inicio','Empresas y contratos','Usuarios','Papelera']
const hints=[
 'Revisa los avances de la empresa y abre un indicador para conocer sus mediciones.',
 'Define qué quieres medir, en qué unidad y cuál es la meta.',
 'Revisa las emisiones del período y sus principales fuentes.',
 'Ingresa mediciones o importa varias filas desde un archivo CSV.',
 'Elige qué evaluar y responde una pregunta a la vez.',
 'Elige contrato y período arriba. Descarga los datos o guarda el informe en PDF.',
 'Gestiona tu contraseña y los respaldos del espacio de trabajo.',
 'Guía de la norma y biblioteca de criterios.',
 'Revisa el puntaje de cada dimensión y los controles que requieren atención.',
 'Organiza acciones, compara el avance con los plazos y registra cada revisión.',
 'Elige una tarea para comenzar.',
 'Selecciona una empresa para ver y administrar sus contratos.',
 'Configura perfiles y permisos por empresa y contrato.',
 'Recupera empresas y contratos junto con sus registros.'
]
function task(title,desc,k,fn,color='#08785c'){
 return `<button class="task" onclick="${fn}"><span class="badge" style="--c:${color}">${icon(k,22)}</span><span><b>${title}</b><small>${desc}</small></span>${icon('arrow-right',17)}</button>`
}
function home(){
 const q=evaluate(a),has=a.rows.length>0
 return `<section class="welcome">${tide()}<div><small>${a.demo?'EMPRESA DE DEMOSTRACIÓN':'EMPRESA ACTIVA'}</small><h2>${esc(a.name)}</h2><p>${a.demo?'Explora con datos de ejemplo o crea tu propia empresa para comenzar desde cero.':has?a.sites.length+' contratos · '+a.rows.length+' registros · '+(q.items.length-q.pending)+' criterios revisados':'Comienza por registrar una medición o configurar los indicadores de tu empresa.'}</p><div class="row">${a.demo?btn('Crear mi empresa','company()','plus'):btn('Registrar datos','record()','plus')}${btn('Ver panel ejecutivo','go(0)','arrow-up-right')}</div></div></section>
 <h2 class="whattodo">¿Qué quieres hacer?</h2>
 <div class="tasks">
 ${remote?task('Revisar entregas','Aprobar cargas o solicitar correcciones.','list-checks','openInbox()'):''}
 ${task('Empresas y contratos','Crear, editar o eliminar empresas y contratos.','factory','go(11)')}
 ${task('Crear usuario','Asignar una empresa, una clave y una fecha de vencimiento.','users',remote?'go(12);addReader()':'go(12)','#6554bc')}
 ${task('Registrar datos','Ingresar mediciones o cargar un archivo CSV.','database','go(3)','#2873b8')}
 ${task('Calcular emisiones','Ingresar el consumo y su factor de emisión.','cloud','go(2)')}
 ${task('Evaluar empresa o contrato','Responder el cuestionario de la norma ESG 4000.','list-checks','go(4)','#bd6a1f')}
 ${task('Generar informe','Obtener un PDF o datos para Excel.','file-text','go(5)','#4364a8')}
 </div><div class="line homeEnd"><span>¿Primera vez en ESG 4000?</span>${btn('Guía paso a paso','guide()','circle-check','ghost')}</div>`
}
function guide(){
 const chapters=[[11,12],[1,3,2],[4,8,9,7],[0,5,6,13]]
 showPanel('Guía de ESG 4000',chapters.map((ids,i)=>`<h3 class="guideHeading">${i+1}. ${['Prepara el espacio de trabajo','Carga y mide','Evalúa y mejora','Consulta y administra'][i]}</h3>${ids.map(n=>task(names[n],hints[n],nav[n][1],"document.querySelector('dialog').close();go("+n+")")).join('')}`).join(''))
}
function sidebar(){
 return `<div class="brand"><svg width="34" height="35" viewBox="0 0 36 37"><path fill="#69dcab" d="M2 29V17L17 2v12zM2 35l32-32v12L14 35z"/><path fill="#baf496" d="M20 35l14-14v14z"/></svg><span>ESG <b>4000</b></span>${btn('','go(page)','x','mob')}</div>
 ${a?btn('Buscar','findPage()','globe','quick'):''}
 <nav>${groups.map(([title,k,ids],i)=>(i===4?'<small>ADMINISTRACIÓN</small>':'')+btn(title,'go('+ids[0]+')',k,ids.includes(page)?'active':'')).join('')}</nav>
 <footer>${btn('Ayuda','guide()','circle-check','footbtn')}${btn('Mi cuenta','go(6)','settings','footbtn')}${remote?btn('Cerrar sesión','logout()','arrow-up-right','footbtn'):''}</footer>`
}
function openOrg(i,dest=11){
 a=data.orgs[i];site=area=component='';onlyOpen=false;sector='Perfil';period=String(year);issueFilter='Atención';go(dest)
}
function tabs(){
 const ids=groups.find(g=>g[2].includes(page))?.[2]||[]
 if(ids.length<2)return ''
 return '<div class="subnav">'+ids.map(n=>btn(names[n]+(n===13?' ('+(data.bin?.length||0)+')':''),'go('+n+')',nav[n][1],page===n?'chosen':'')).join('')+'</div>'
}
function draw(){
 if(a&&!a.sites.includes(site))site='';if(!a&&![6,11,13].includes(page))page=11
 $('side').innerHTML=sidebar()
 let years=[...new Set([year,year-1,...(a?.rows||[]).map(x=>+x.date.slice(0,4)),+period.slice(0,4)])].sort((x,y)=>y-x)
 $('bar').innerHTML=`<div class="row">${btn('',"document.body.classList.toggle('open')",'menu','mob')}${icon('factory')}${a?`<select aria-label="Empresa" class="org" onchange="openOrg(+this.value,page)">${opts(data.orgs.map((x,i)=>[i,x.name]),data.orgs.indexOf(a))}</select>${a.demo?pill('Demo','warn'):''}`:'Sin empresa activa'}</div>${[0,1,2,3,5].includes(page)?`<div class="row"><select aria-label="Contrato" onchange="changeSite(this.value)">${opts([['','Todos los contratos'],...a.sites],site)}</select><select aria-label="Período" onchange="period=this.value;render()">${opts(years.flatMap(y=>[[y,'Año '+y],...months.map((x,i)=>[y+'-'+String(i+1).padStart(2,'0'),x+' '+y])]),period)}</select></div>`:btn('Cómo usar ESG 4000','guide()','circle-check','ghost')}`
 let actions=[['Nuevo registro','record()'],['Crear indicador','indicator()'],null,['Nuevo registro','record()'],['Exportar','diagnosticCSV()','download'],['Descargar PDF completo','fullPDF()','download'],null,['Iniciar diagnóstico','go(4);resetFilters()','list-checks'],['Descargar PDF completo','fullPDF()','download'],['Nueva acción','editJob()','plus'],null,['Nueva empresa','company()'],remote?['Crear usuario','addReader()','users']:null,null]
 let item=actions[page]
 if(page===7)item=['Descargar PDF completo','fullPDF()','download']
 $('screen').innerHTML=`<div class="printonly">ESG 4000 · ${esc(a?.name)} · ${esc(site||'Todos los contratos')} · ${period}</div>${tabs()}<div class="line title"><div><h1>${names[page]}</h1><p>${hints[page]}</p></div>${item?btn(item[0],item[1],item[2]||'plus','primary'):''}</div>`+([4,7,8,9].includes(page)?contextBar():``)+[executive,indicators,footprint,records,diagnosis,report,account,normPage,results,actionPage,home,companies,users,trashPage][page]()
 if(page===12&&remote)team()
}
function companies(){
 if(!a)return '<section class="panel empty"><h2>Empecemos con una empresa</h2><p>Crea una empresa o recupera una desde la papelera.</p><div class="row center">'+btn('Crear empresa','company()','plus','primary')+btn('Ver papelera','go(13)','trash')+'</div></section>'
 return `<section class="panel"><h2>Mis empresas</h2>${table('Empresa|Contratos|Acciones',data.orgs.map((o,i)=>`<tr><td class="wrap"><button class="link" onclick="openOrg(${i})">${esc(o.name)}</button>${o===a?pill('Seleccionada'):''}</td><td>${o.sites.length}</td><td>${o===a?'':btn('Ver contratos','openOrg('+i+')','','ghost')}${btn('Editar','renameItem('+i+')','pencil','ghost')}${btn('Eliminar','discard('+i+')','trash','ghost danger')}</td></tr>`))}</section>
 <section class="panel"><div class="line"><h2>Contratos de ${esc(a.name)}</h2>${btn('Agregar contrato','contract()','plus')}</div>${a.sites.length?table('Contrato o instalación|Registros|Acciones',a.sites.map((s,i)=>`<tr><td class="wrap">${esc(s)}</td><td>${a.rows.filter(r=>r.site===s).length}</td><td>${btn('Editar','renameItem('+i+',true)','pencil','ghost')}${btn('Eliminar','discard('+i+',true)','trash','ghost danger')}</td></tr>`)):'<p>No hay contratos activos. Agrega uno para registrar mediciones.</p>'}</section>`
}
function renameItem(i,isSite=false){
 const old=isSite?a.sites[i]:data.orgs[i].name
 form(isSite?'Editar contrato':'Editar empresa',field('Nombre','name',old,'text',true),d=>{
 if((isSite?a.sites:data.orgs.map(o=>o.name)).some((t,j)=>j!==i&&t.toLowerCase()===d.name.toLowerCase()))return 'Ya se utiliza ese nombre.'
 if(isSite){a.sites[i]=d.name;for(let r of a.rows)if(r.site===old)r.site=d.name;for(let t of a.bySite||[])if(t.site===old)t.site=d.name;if(site===old)site=d.name}
 else data.orgs[i].name=d.name
 save('Nombre actualizado')
 })
}
function discard(i,isSite=false){
 let o=isSite?a:data.orgs[i],name=isSite?o.sites[i]:o.name,count=isSite?o.rows.filter(x=>x.site===name).length:o.rows.length
 let kind=isSite?'contrato':'empresa'
 showPanel('¿Eliminar '+kind+'?',`<p class="removeText"><b>${esc(name)}</b> se moverá a la papelera con ${count} registros. ${isSite?'También se moverán la evaluación y el plan de mejora del contrato. Estos registros dejarán de contar en los informes activos.':'Se retirarán sus contratos y evaluaciones, y se suspenderán sus usuarios de consulta.'}</p><p>Podrás recuperar los datos desde Empresas y contratos → Papelera.</p><div class="actions">${btn('Cancelar',"document.querySelector('dialog').close()")}<button id="moveTrash" class="remove">Eliminar ${kind}</button></div>`)
 $('moveTrash').onclick=()=>{
 if(pending)return
 data.bin??=[]
 if(isSite){
  data.bin.unshift({orgId:o.id,date:today(),name,assessment:o.bySite?.find(t=>t.site===name),rows:o.rows.filter(x=>x.site===name)})
  o.bySite=o.bySite?.filter(t=>t.site!==name);o.sites.splice(i,1);o.rows=o.rows.filter(x=>x.site!==name)
 }else{
  data.bin.unshift({date:today(),org:o});data.orgs.splice(i,1)
  if(o===a)a=data.orgs[0]
 }
 site='';page=11;save('Se movió a la papelera')
 }
}
function trashPage(){
 const bin=data.bin||[]
 return `<section class="panel"><h2>Elementos eliminados</h2>${!bin.length?'<p class="empty">La papelera está vacía.</p>':bin.map((x,i)=>{
 let o=data.orgs.find(b=>b.id===x.orgId)
 return `<div class="line binrow"><div><b>${esc(x.org?.name||x.name)}</b><p>${x.org?'Empresa':o?'Contrato de '+esc(o.name):'Contrato · Recupera primero su empresa'} · ${esc(x.date)} · ${(x.org||x).rows.length} registros</p></div>${o||x.org?btn('Restaurar','recover('+i+')','refresh-cw'):''}</div>`
 }).join('')}</section>`
}
function recover(i){
 const x=data.bin[i],o=x.org||data.orgs.find(b=>b.id===x.orgId)
 if(!o)return
 const name=x.org?o.name:x.name
 form(x.org?'Restaurar empresa':'Restaurar contrato',(x.org?'<p class="wide">También se reactivarán las cuentas de consulta vigentes de esta empresa.</p>':'')+field('Nombre al restaurar','name',name,'text',true),d=>{
 if((x.org?data.orgs.map(b=>b.name):o.sites).some(t=>t.toLowerCase()===d.name.toLowerCase()))return 'Ese nombre ya está en uso. Elige otro.'
 if(x.org){o.name=d.name;data.orgs.push(o)}
 else{if(x.assessment)(o.bySite??=[]).push({...x.assessment,site:d.name});o.sites.push(d.name);for(let r of x.rows)o.rows.push({...r,site:d.name})}
 a=o;site='';page=11;data.bin.splice(i,1);save('Datos restaurados')
 })
}
function users(){
 if(!remote)return '<section class="panel"><h2>Usuarios en la plataforma en línea</h2><p>La versión descargable es personal. Para administrar accesos entra como administrador en la versión web.</p><a href="https://esg-4000-production.up.railway.app">Abrir ESG 4000</a></section>'
 return `<section class="panel" id="team">Cargando usuarios…</section>`
}


function passwordControl(){
 return `<label class="wide">Clave · mínimo 12 caracteres<input type="password" required name="pass" autocomplete="new-password" minlength="12" maxlength="180" placeholder="Escribe una clave o usa Generar clave"></label><div class="row wide"><button type="button" onclick="this.form.elements.pass.value=crypto.randomUUID();this.form.elements.pass.type='text';this.nextElementSibling.textContent='Ocultar'">Generar clave</button><button type="button" onclick="let p=this.form.elements.pass;p.type=p.type==='text'?'password':'text';this.textContent=p.type==='text'?'Mostrar':'Ocultar'">Mostrar</button></div>`
}
function addReader(reset=''){
 if(!remote||!a)return
 const entry=reset?readerList.find(x=>x.uid===reset):null
 const expiry=new Date(Date.now()+90*86400000).toLocaleDateString('sv-SE',{timeZone:'America/Santiago'})
 form(entry?'Cambiar clave':'Crear usuario',`<p class="wide">${esc(a.name)} · ${entry?'Al guardar se cerrarán las sesiones de este usuario.':'El perfil determina lo que podrá ver y hacer.'}</p>`+
 (entry?`<b class="wide">${esc(entry.login)}</b>`:profileFields()+field('Usuario · sin espacios ni tildes','name','','text',true,'autocomplete="off" pattern="[a-zA-Z0-9_.@\\-]{3,60}"'))+passwordControl()+field('Acceso hasta el día (hora de Chile)','expiry',entry&&entry.expiry>=today()?entry.expiry:expiry,'date',true,'min="'+today()+'"'),async d=>{
 const m=$('modal'), submit=m.querySelector('button.primary')
 if(d.pass.length<12){$('error').textContent='La clave necesita al menos 12 caracteres.';return}
 submit.disabled=true;m.inert=true;m.oncancel=e=>e.preventDefault()
 try{
 const name=entry?entry.login:d.name.toLowerCase(),org=entry?entry.org:a.id
 await manage({...(entry?{}:accessData(d)),org,name,expiry:d.expiry,pass:d.pass,reset})
 a=data.orgs.find(x=>x.id===org);site=''
 render()
 m.innerHTML=`<h2>${entry?'Clave actualizada':'Usuario creado'}</h2><p>Comparte estos datos por un canal privado. La clave solo se mostrará esta vez.</p><textarea id="credentials" rows="7" readonly onclick="this.select()" style="width:100%;margin:14px 0">${esc(location.origin)}
${esc(entry?.role||d.role)} · ${esc(a.name)}
Usuario: ${esc(name)}
Clave: ${esc(d.pass)}
Vencimiento: ${esc(d.expiry)}</textarea><div class="actions">${btn('Copiar datos','copyAccess()','clipboard-list')}${btn('Listo',"document.querySelector('dialog').close()","","primary")}</div>`
 m.onclose=()=>{if($('credentials'))m.innerHTML='';m.onclose=null}
 }catch(e){$('error').textContent=e.message;submit.disabled=false}
 finally{m.oncancel=null;m.inert=false}
 })
 if(!entry)chooseProfile()
 $('modal').querySelector('.primary').textContent=entry?'Guardar nueva clave':'Crear usuario'
}
async function copyAccess(){
 let c=$('credentials');c.select()
 try{await navigator.clipboard.writeText(c.value);$('modal').querySelector('.actions button').textContent='Datos copiados'}
 catch{c.focus();c.select();$('modal').querySelector('.actions button').textContent='Usa Ctrl + C'}
}
let readerList=[]


function assessment(s=site){
 if(!s)return a
 const list=a.bySite??=[]
 let found=list.find(t=>t.site===s)
 if(!found){found={site:s,answers:{}};list.push(found)}
 return found
}
const storageNote=()=>remote?'Los cambios se guardan en la base de datos de Railway. Descarga una copia en Mi cuenta → Crear respaldo.':'Esta copia guarda los cambios solo en este navegador.'
const scopeName=()=>site?'Contrato · '+site:'Empresa completa'
function changeSite(s){planGroup='';site=s;cursor=0;resetFilters()}
function contextBar(){
 return `<section class="panel context"><div class="line"><label>¿Qué quieres evaluar? <select aria-label="Ámbito de evaluación" onchange="changeSite(this.value)">${opts([['','Empresa completa'],...a.sites.map(s=>[s,'Contrato · '+s])],site)}</select></label><small>${site?'Evaluación independiente de este contrato.':'Evaluación propia de la empresa. Los contratos se evalúan por separado.'}</small></div>${page===4?profileBar():`<details><summary>Sector · ${profile(assessment())} · Cambiar</summary>${profileBar()}</details>`}</section>`
}
function profileBar(){
 let baseCount=bank.filter(q=>q[4]==='General').length
 return `<div class="choices">${profiles.map((p,i)=>{
 let n=bank.filter(q=>q[4]===p).length
 return `<button aria-pressed="${profile(assessment())===p}" onclick="switchProfile(profiles[${i}])"><b>${i?p:'Todos los sectores'}</b><small>${i?baseCount+' comunes + '+n+' de '+p.toLowerCase()+' = '+(baseCount+n):baseCount+' preguntas comunes'}</small></button>`
 }).join('')}</div>`
}
let cursor=0
function diagnosis(){
 const all=evaluate(assessment()).items.map(x=>x.q),qs=questions(),done=doneCount(all)
 cursor=Math.max(0,Math.min(cursor,qs.length-1))
 const q=qs[cursor],raw=q&&assessment().answers[q[0]]
 let menu=`<section class="panel quiz"><div class="line"><h2>${done} de ${all.length} respondidas</h2>${pill((all.length?num(+(100*done/all.length).toFixed(1)):0)+' % completado')}</div><progress max="${all.length||1}" value="${done}"></progress>
 <div class="row"><select aria-label="Dimensión" onchange="area=this.value;component='';stepTo(0)">${opts([['','Todas las dimensiones'],...dims],area)}</select>
 <select aria-label="Componente" onchange="component=this.value;stepTo(0)">${opts([['','Todos los componentes'],...components.filter(([c])=>all.some(t=>t[1]===c)&&(!area||axis(c)===area)).map(([c,t])=>[c,c+' · '+t])],component)}</select>
 <select aria-label="Preguntas" onchange="onlyOpen=this.value==='1';stepTo(0)">${opts([['0','Todas las preguntas'],['1','Solo pendientes']],+onlyOpen)}</select>${btn('Limpiar filtros','resetFilters()','','ghost')}</div>`
 menu+='<div class="line">'+(hasQuiz(assessment())?btn('Eliminar evaluación','clearQuiz()','trash','ghost danger'):'')+(assessment().archived?.length?btn('Evaluaciones eliminadas','quizBin()','refresh-cw','ghost'):'')+'</div>'
 if(!q)return menu+'<p>No quedan preguntas con estos filtros.</p>'+btn('Ver resultados','go(8)')+'</section>'
 let answers=q[3].includes('Likert')?['1','2','3','4','5']:['Sí','No']
 if(!critical.has(q[0]))answers.push('No aplica')
 return menu+`<div class="focusQ" aria-label="${esc(q[0])}" tabindex="-1"><div class="line"><b>${axis(q[1])} · ${esc(q[5])}</b>${pill(q[0]+' · '+(q[4]==='General'?'Común':q[4]),'gray')}</div><h2>${esc(q[2])} ${helpIcon(bank.indexOf(q))}</h2>
 <div class="choices">${answers.map((v,i)=>`<button class="answer ${v==='Sí'?'yes':v==='No'?'no':v==='No aplica'?'na':'scale'}" aria-pressed="${v===raw}"  onclick="markAnswer('${v}')">${v}${+v?'<small>'+['Inicial','Básica','Implementada','Gestionada','Optimizada'][i]+'</small>':''}</button>`).join('')}</div>
 <div class="line">${reviewFields(q)}${raw?btn('Eliminar respuesta','markAnswer(null)','trash','ghost danger'):'<small>Elige una respuesta para guardarla.</small>'}</div></div>
 <div class="line">${cursor?btn('Anterior','stepTo(cursor-1)'):'<span></span>'}<select aria-label="Ir a pregunta" onchange="stepTo(+this.value)">${opts(qs.map((x,i)=>[i,(i+1)+' de '+qs.length+' · '+x[0]+(assessment().answers[x[0]]?' ✓':'')]),cursor)}</select>${cursor+1<qs.length?btn('Siguiente','stepTo(cursor+1)','arrow-right','primary'):btn('Ver resultados','go(8)','','primary')}</div><p>${storageNote()}</p></section>`
}
function stepTo(n){cursor=n;render()}
function markAnswer(v){
 if(pending)return
 const id=questions()[cursor][0],t=assessment()
 if(v===null){
 if(!confirm('¿Eliminar la respuesta '+id+' y su referencia de evidencia de '+scopeName()+'? Se conservan los planes y cortes históricos.'))return
 delete t.answers[id];if(t.proofs)delete t.proofs[id]
 }else{
 if(t.answers[id]===v)return
 if(t.proofs?.[id])t.proofs[id].state='Pendiente'
 t.answers[id]=v
 }
 save(v?'Respuesta guardada · '+scopeName():'Respuesta eliminada')
}
function visibleRows(){
 return rows().filter(x=>(x.site+' '+x.ref+' '+(x.name||metric(x.metric)?.name)).toLowerCase().includes(search.toLowerCase()))
}
function filtered(){
 const list=visibleRows()
 return `<div class="line pickbar"><div class="row">${btn('Seleccionar todos ('+list.length+')','toggleRows(true)','','ghost')}<button id="bulk" disabled class="remove" onclick="removeRows()">Eliminar selección</button>${btn('Eliminar todos ('+list.length+')','removeRows(true)','trash','ghost danger')}</div>${btn('Papelera de registros','removedRows()','refresh-cw')}</div><small>Solo se incluyen los registros visibles. ${storageNote()}</small>${recordsTable(list)}`
}
function filterRecords(){$('records').innerHTML=filtered()}
function toggleRows(on){document.querySelectorAll('.pick').forEach(x=>x.checked=on);countRows()}
function countRows(){
 const n=document.querySelectorAll('.pick:checked').length
 $('pickAll').checked=n>0&&n===document.querySelectorAll('.pick').length
 $('pickAll').indeterminate=n>0&&!$('pickAll').checked
 $('bulk').disabled=!n;$('bulk').textContent='Eliminar selección ('+n+')'
}
function dropRow(i){removeRows(false,[a.rows[i]])}
function removeRows(all=false,selected){
 const set=new Set(selected||(all?visibleRows():Array.from(document.querySelectorAll('.pick:checked'),x=>a.rows[+x.value])))
 if(!set.size)return notify('No hay registros seleccionados.')
 if(!confirm('¿Mover '+set.size+' registro(s) de '+a.name+' a la papelera?\n'+[...new Set([...set].map(x=>x.site))].join(', ')+' · '+period+'\nSe recalcularán los resultados.'))return
 for(const s of a.sites){
 let rr=[...set].filter(x=>x.site===s)
 if(rr.length)(assessment(s).removed??=[]).unshift({date:today(),rows:rr})
 }
 a.rows=a.rows.filter(x=>!set.has(x));save('Registros en la papelera · '+set.size)
}
function hasRemoved(id){
 return [...(a.bySite||[]),...(data.bin||[]).filter(x=>x.orgId===a.id).map(x=>x.assessment)].some(t=>t?.removed?.some(g=>g.rows.some(r=>r.metric===id)))
}
function removedRows(){
 showPanel('Papelera de registros',a.sites.map((s,j)=>(assessment(s).removed||[]).map((g,i)=>`<div class="line binrow"><div><b>${esc(s)} · ${g.rows.length} registros</b><p>${esc(g.date)} · ${esc(g.rows[0].name||metric(g.rows[0].metric)?.name)}</p></div>${btn('Restaurar','restoreRows('+j+','+i+')')}</div>`).join('')).join('')||'<p>Sin registros eliminados en los contratos activos de esta empresa.</p>')
}
function restoreRows(j,i){
 let s=a.sites[j],list=assessment(s).removed,rr=list[i].rows
 if(rr.some(r=>a.rows.some(x=>x.site===s&&x.date===r.date&&x.ref===r.ref&&x.metric===r.metric&&x.name===r.name)))return alert('Hay una medición duplicada. Revisa la fecha y el folio antes de restaurar.')
 a.rows.push(...rr.map(r=>({...r,site:s})));list.splice(i,1);search='';site=s;period=rr[0].date.slice(0,4);save('Restaurados · '+rr.length)
}


function meaning(m){
 return m.description||['Agua utilizada en las operaciones, medida en metros cúbicos.','Electricidad consumida, medida en kilovatios hora.','Porcentaje de residuos que se recupera para darles un nuevo uso.','Horas dedicadas a la formación del personal.','Porcentaje de mujeres en el personal evaluado.','Porcentaje de controles aplicables que se mantienen vigentes.'][catalog.findIndex(c=>c[0]===m.name)]||m.agg+' de las mediciones en '+m.unit+' del período.'
}
let goalView=''
function indicators(){
 const list=a.metrics.filter(m=>!dim||dim===m.dim),state=m=>value(m)==null?'Sin datos':meets(m,value(m))?'En meta':'Fuera de meta'
 return `<div class="line pickbar"><select aria-label="Dimensión" onchange="dim=this.value;render()">${opts([['','Todas las dimensiones'],...dims],dim)}</select><div class="row">${['','En meta','Fuera de meta','Sin datos'].map((t,i)=>`<button aria-pressed="${goalView===t}" onclick="goalView='${t}';render()">${t||'Todos'} · ${list.filter(m=>!t||state(m)===t).length}</button>`).join('')}</div></div>
 <div class="measureGrid">${list.filter(m=>!goalView||state(m)===goalView).map(m=>{
 const v=value(m),t=state(m),i=a.metrics.indexOf(m),gap=Math.abs(m.goal-v),ok=t==='En meta',limit=m.dir==='≤'
 return `<section class="panel measure"><div class="line"><small>${esc(m.dim)} · ${esc(componentOf(m)||'Sin código')}</small>${pill(t,ok?'':v==null?'gray':'warn')}</div>
 <h2>${esc(m.name)}</h2><p>${esc(meaning(m))}</p>
 <small>${esc(m.agg)} del período</small><div class="reading">${num(v)} <small>${esc(m.unit)}</small></div>
 ${meter(m)}
 <p>${v==null?'Agrega una medición para comparar.':gap===0?'Meta exacta':(ok?'Margen a favor':limit?'Exceso':'Faltan')+' · '+num(+gap.toFixed(4))+' '+(m.unit==='%'?'puntos porcentuales':esc(m.unit))}</p>
 <small>Responsable · ${esc(m.owner||'Sin asignar')}</small>${creditView(m)}<div class="row">${btn('Medir','record(null,false,'+i+')','plus','primary')}${btn('Ver detalle','detail('+i+')')}${btn('','indicator('+i+')','pencil','ghost')}${btn('','dropMetric('+i+')','trash','ghost danger')}</div></section>`
 }).join('')||'<p>No hay indicadores con estos filtros.</p>'}</div>`
}
function clearQuiz(){
 const t=assessment()
 if(!confirm('¿Eliminar la evaluación activa de '+a.name+' · '+scopeName()+'? Se retirarán las respuestas, referencias y acciones de todos sus sectores. Se conservan las mediciones y los cortes históricos.'))return
 ;(t.archived??=[]).unshift({date:today(),answers:t.answers,proofs:t.proofs,actions:t.actions,profile:profile(t)})
 t.answers={};delete t.proofs;delete t.actions;cursor=0;onlyOpen=false;sector='Perfil';area=component='';save('Evaluación en la papelera')
}
function quizBin(){
 const t=assessment()
 showPanel('Evaluaciones eliminadas · '+scopeName(),t.archived.map((x,i)=>`<div class="line binrow"><b>${esc(x.date)} · ${esc(x.profile)} · ${Object.keys(x.answers).length} respuestas</b>${btn('Restaurar','recoverQuiz('+i+')')}</div>`).join(''))
}
function recoverQuiz(i){
 const t=assessment()
 if(hasQuiz(t))return alert('Hay una evaluación activa. Muévela a la papelera antes de recuperar otra.')
 const {date,...saved}=t.archived.splice(i,1)[0];Object.assign(t,saved);cursor=0;onlyOpen=false;area=component='';save('Evaluación restaurada')
}
function hasQuiz(t){return !!(Object.keys(t.answers).length||Object.keys(t.actions||{}).length||Object.keys(t.proofs||{}).length)}
function deleteCut(i){
 if(confirm('¿Eliminar definitivamente este corte histórico de '+scopeName()+'? La evaluación activa se conserva.')){
 assessment().cuts.splice(i,1);save('Corte eliminado')
 }
}

function chooseProfile(){
 const role=$('accessRole').value
 $('identityFields').hidden=$('identityFields').disabled=role==='Consulta'
 $('accessSites').hidden=role==='Supervisor'
 $('accessHint').textContent=role==='Consulta'?'Puede consultar resultados y guardar el informe.':role==='Supervisor'?'Puede revisar entregas y proponer indicadores y metas para toda la empresa. Sus entregas requieren otro revisor.':'Puede enviar mediciones, emisiones, respuestas y avances de acciones asignadas. Requiere aprobación.'
}
function profileFields(x={}){
 return `<label class="wide">Perfil<select id="accessRole" name="role" onchange="chooseProfile()">${opts(['Consulta','Colaborador','Supervisor'],x.role||'Consulta')}</select></label><small class="wide" id="accessHint"></small>
 <fieldset class="wide" id="identityFields"><legend>Identificación personal</legend><div class="formgrid">${personFields('idn',x.person)}</div></fieldset>
 <div class="wide" id="accessSites"><b>Acceso a contratos</b><label><input type="checkbox" style="width:18px" id="allAreas" onchange="$('onlyAreas').hidden=this.checked" ${x.sites?.length?'':'checked'}> Toda la empresa y sus contratos</label>
 <div id="onlyAreas" ${x.sites?.length?'':'hidden'}>${a.sites.map((s,i)=>`<label><input type="checkbox" style="width:18px" class="allowedSite" value="${i}" ${x.sites?.includes(s)?'checked':''}> ${esc(s)}</label>`).join('')}</div></div>`
}
function accessData(d){
 const sites=d.role==='Supervisor'||$('allAreas').checked?[]:Array.from(document.querySelectorAll('.allowedSite:checked'),el=>a.sites[el.value])
 if(!sites.length&&d.role!=='Supervisor'&&!$('allAreas').checked)throw Error('Selecciona al menos un contrato.')
 return {role:d.role,person:d.role==='Consulta'?[]:takePerson(d,'idn'),sites}
}
function changeProfile(i){
 const x=readerList[i]
 form('Editar permisos · '+esc(x.login),profileFields(x)+'<small class="wide">Se cerrarán las sesiones de esta cuenta.</small>',async d=>{
 try{await manage({...accessData(d),modify:x.uid,name:x.login,org:x.org});$('modal').close();team();notify('Permisos actualizados')}
 catch(e){$('error').textContent=e.message}
 });chooseProfile()
}
function openInbox(){location.href='/equipo?org='+encodeURIComponent(a.id)}
async function assignments(id){
 if(!remote)return
 const org=a.id,sel=$('assignedUser')
 try{
 const result=await fetch('/access')
 if(!result.ok)throw Error()
 const {accounts}=await result.json()
 if(org!==a.id||sel!==$('assignedUser'))return
 const choices=accounts.filter(x=>x.org===org&&x.role==='Colaborador'&&(!x.sites.length||x.sites.includes(site))&&x.expiry>=today())
 sel.innerHTML=opts([['','Sin asignar'],...choices.map(x=>[x.uid,x.person[0]+' · '+x.login]),...(id&&!choices.some(x=>x.uid===id)?[[id,'Asignación anterior sin acceso']]:[])],id)
 }catch{notify('No se pudo cargar la lista de colaboradores.')}
}
