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
 'Registra una actividad, su consumo y su factor para calcular las emisiones.',
 'Ingresa mediciones o importa varias filas desde un archivo CSV.',
 'Elige el perfil de la empresa, responde las preguntas y añade los respaldos.',
 'Elige contrato y período arriba. Descarga los datos o guarda el informe en PDF.',
 'Gestiona tu contraseña y los respaldos del espacio de trabajo.',
 'Consulta los componentes de la norma y las reglas de puntuación.',
 'Revisa el puntaje de cada dimensión y los controles que requieren atención.',
 'Asigna responsables y plazos para resolver las brechas detectadas.',
 'Elige una tarea para comenzar.',
 'Selecciona una empresa para ver y administrar sus contratos.',
 'Da acceso de lectura a los resultados de una empresa.',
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
 ${task('Empresas y contratos','Crear, editar o eliminar empresas y contratos.','factory','go(11)')}
 ${task('Crear usuario','Asignar una empresa, una clave y una fecha de vencimiento.','users',remote?'go(12);addReader()':'go(12)','#6554bc')}
 ${task('Registrar datos','Ingresar mediciones o cargar un archivo CSV.','database','go(3)','#2873b8')}
 ${task('Calcular emisiones','Ingresar el consumo y su factor de emisión.','cloud','go(2)')}
 ${task('Evaluar mi empresa','Responder el cuestionario de la norma ESG 4000.','list-checks','go(4)','#bd6a1f')}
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
 if(!a&&![6,11,13].includes(page))page=11
 $('side').innerHTML=sidebar()
 let years=[...new Set([year,year-1,...(a?.rows||[]).map(x=>+x.date.slice(0,4)),+period.slice(0,4)])].sort((x,y)=>y-x)
 $('bar').innerHTML=`<div class="row">${btn('',"document.body.classList.toggle('open')",'menu','mob')}${icon('factory')}${a?`<select aria-label="Empresa" class="org" onchange="openOrg(+this.value,page)">${opts(data.orgs.map((x,i)=>[i,x.name]),data.orgs.indexOf(a))}</select>${a.demo?pill('Demo','warn'):''}`:'Sin empresa activa'}</div>${[0,1,2,3,5].includes(page)?`<div class="row"><select aria-label="Contrato" onchange="site=this.value;render()">${opts([['','Todos los contratos'],...a.sites],site)}</select><select aria-label="Período" onchange="period=this.value;render()">${opts(years.flatMap(y=>[[y,'Año '+y],...months.map((x,i)=>[y+'-'+String(i+1).padStart(2,'0'),x+' '+y])]),period)}</select></div>`:btn('Cómo usar ESG 4000','guide()','circle-check','ghost')}`
 let actions=[['Nuevo registro','record()'],['Crear indicador','indicator()'],['Registrar emisión','record(null,true)'],['Nuevo registro','record()'],['Exportar','diagnosticCSV()','download'],['Guardar PDF','print()','printer'],null,['Iniciar diagnóstico','go(4);resetFilters()','list-checks'],['Exportar evaluación','exportEvaluation()','download'],['Exportar plan','exportEvaluation()','download'],null,['Nueva empresa','company()'],remote?['Crear usuario','addReader()','users']:null,null]
 let item=actions[page]
 $('screen').innerHTML=`<div class="printonly">ESG 4000 · ${esc(a?.name)} · ${esc(site||'Todos los contratos')} · ${period}</div>${tabs()}<div class="line title"><div><h1>${names[page]}</h1><p>${hints[page]}</p></div>${item?btn(item[0],item[1],item[2]||'plus','primary'):''}</div>`+[executive,indicators,footprint,records,diagnosis,report,account,normPage,results,actionPage,home,companies,users,trashPage][page]()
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
 if(isSite){a.sites[i]=d.name;for(let r of a.rows)if(r.site===old)r.site=d.name;if(site===old)site=d.name}
 else data.orgs[i].name=d.name
 save('Nombre actualizado')
 })
}
function discard(i,isSite=false){
 let o=isSite?a:data.orgs[i],name=isSite?o.sites[i]:o.name,count=isSite?o.rows.filter(x=>x.site===name).length:o.rows.length
 let kind=isSite?'contrato':'empresa'
 showPanel('¿Eliminar '+kind+'?',`<p class="removeText"><b>${esc(name)}</b> se moverá a la papelera con ${count} registros. ${isSite?'Estos registros dejarán de contar en los informes activos.':'Se retirarán sus contratos y evaluaciones, y se suspenderán sus usuarios de consulta.'}</p><p>Podrás recuperar los datos desde Empresas y contratos → Papelera.</p><div class="actions">${btn('Cancelar',"document.querySelector('dialog').close()")}<button id="moveTrash" class="remove">Eliminar ${kind}</button></div>`)
 $('moveTrash').onclick=()=>{
 if(pending)return
 data.bin??=[]
 if(isSite){
  data.bin.unshift({orgId:o.id,date:today(),name,rows:o.rows.filter(x=>x.site===name)})
  o.sites.splice(i,1);o.rows=o.rows.filter(x=>x.site!==name)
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
 else{o.sites.push(d.name);for(let r of x.rows)o.rows.push({...r,site:d.name})}
 a=o;site='';page=11;data.bin.splice(i,1);save('Datos restaurados')
 })
}
function users(){
 if(!remote)return '<section class="panel"><h2>Usuarios en la plataforma en línea</h2><p>La versión descargable es personal. Para administrar accesos entra como administrador en la versión web.</p><a href="https://esg-4000-production.up.railway.app">Abrir ESG 4000</a></section>'
 return `<section class="panel"><h2>Cómo dar acceso a un cliente</h2><div class="steps"><div><b>1 · Crea el usuario</b><p>Elige la empresa, el nombre de usuario y la fecha de vencimiento.</p></div><div><b>2 · Entrega la clave</b><p>Define una clave o genera una. Comparte los datos por un canal privado.</p></div><div><b>3 · Ingreso del cliente</b><p>En la pantalla de ingreso debe elegir Consulta y escribir su usuario y clave.</p></div></div></section><section class="panel" id="team">Cargando usuarios…</section>`
}


function passwordControl(){
 return `<label class="wide">Clave de consulta · mínimo 12 caracteres<input type="password" required name="pass" autocomplete="new-password" minlength="12" maxlength="180" placeholder="Escribe una clave o usa Generar clave"></label><div class="row wide"><button type="button" onclick="this.form.elements.pass.value=crypto.randomUUID();this.form.elements.pass.type='text';this.nextElementSibling.textContent='Ocultar'">Generar clave</button><button type="button" onclick="let p=this.form.elements.pass;p.type=p.type==='text'?'password':'text';this.textContent=p.type==='text'?'Mostrar':'Ocultar'">Mostrar</button></div>`
}
function addReader(reset=''){
 if(!remote||!a)return
 const entry=reset?readerList.find(x=>x.uid===reset):null
 const expiry=new Date(Date.now()+90*86400000).toLocaleDateString('sv-SE',{timeZone:'America/Santiago'})
 form(entry?'Cambiar clave de consulta':'Crear usuario',`<p class="wide">Solo lectura de indicadores y emisiones de la empresa asignada. ${entry?'Al guardar se cerrarán las sesiones de este usuario.':'El cliente ingresará por la opción Consulta.'}</p>`+
 (entry?`<b class="wide">${esc(entry.login)} · ${esc(a.name)}</b>`:field('Empresa','org',a.id,data.orgs.map(x=>[x.id,x.name]),true)+field('Usuario · sin espacios ni tildes','name','','text',true,'autocomplete="off" pattern="[a-zA-Z0-9_.@\\-]{3,60}"'))+passwordControl()+field('Acceso hasta el día (hora de Chile)','expiry',entry&&entry.expiry>=today()?entry.expiry:expiry,'date',true,'min="'+today()+'"'),async d=>{
 const m=$('modal'), submit=m.querySelector('button.primary')
 if(d.pass.length<12){$('error').textContent='La clave necesita al menos 12 caracteres.';return}
 submit.disabled=true;m.inert=true;m.oncancel=e=>e.preventDefault()
 try{
 const name=entry?entry.login:d.name.toLowerCase(),org=entry?entry.org:d.org
 await manage({org,name,expiry:d.expiry,pass:d.pass,reset})
 a=data.orgs.find(x=>x.id===org);site=''
 render()
 m.innerHTML=`<h2>${entry?'Clave actualizada':'Usuario creado'}</h2><p>Comparte estos datos por un canal privado. La clave solo se mostrará esta vez.</p><textarea id="credentials" rows="7" readonly onclick="this.select()" style="width:100%;margin:14px 0">${esc(location.origin)}
Acceso de consulta · ${esc(a.name)}
Selecciona Consulta
Usuario: ${esc(name)}
Clave: ${esc(d.pass)}
Vencimiento: ${esc(d.expiry)}</textarea><div class="actions">${btn('Copiar datos','copyAccess()','clipboard-list')}${btn('Listo',"document.querySelector('dialog').close()","","primary")}</div>`
 m.onclose=()=>{if($('credentials'))m.innerHTML='';m.onclose=null}
 }catch(e){$('error').textContent=e.message;submit.disabled=false}
 finally{m.oncancel=null;m.inert=false}
 })
 $('modal').querySelector('.primary').textContent=entry?'Guardar nueva clave':'Crear usuario'
}
async function copyAccess(){
 let c=$('credentials');c.select()
 try{await navigator.clipboard.writeText(c.value);$('modal').querySelector('.actions button').textContent='Datos copiados'}
 catch{c.focus();c.select();$('modal').querySelector('.actions button').textContent='Usa Ctrl + C'}
}
let readerList=[]

