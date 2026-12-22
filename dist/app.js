'use strict'
const $=id=>document.getElementById(id),esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),num=x=>x==null?'—':x.toLocaleString('es-CL',{maximumFractionDigits:4}),uid=()=>crypto.randomUUID()
const icon=(k,n=18)=>`<svg aria-hidden="true" width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${paths[k]||paths.activity}</svg>`
const btn=(t,fn,k='',cls='')=>`<button class="${cls}" onclick="${fn}" title="${esc(t||({pencil:'Editar',trash:'Eliminar',x:'Cerrar'}[k]||k))}">${k?icon(k):''}${t}</button>`
const opts=(a,v)=>a.map(i=>{let [k,t]=Array.isArray(i)?i:[i,i];return `<option value="${esc(k)}" ${v==k?'selected':''}>${esc(t)}</option>`}).join('')
const pill=(t,c='')=>`<span class="pill ${c}">${t}</span>`,months='Ene Feb Mar Abr May Jun Jul Ago Sep Oct Nov Dic'.split(' '),colors=['#008769','#59bca8','#e6aa4d'],dims=['Ambiental','Social','Gobernanza']
const year=new Date().getFullYear(),catalog=[['Consumo de agua','m³',11000,0],['Energía eléctrica','kWh',37000,0],['Residuos valorizados','%',80,0,1],['Horas de capacitación','h',600,1,1],['Participación femenina','%',35,1,1],['Controles vigentes','%',95,2,1]]
const base=(name,demo=false)=>({id:uid(),name,demo,sites:['General'],metrics:catalog.map(([name,unit,goal,d,up])=>({name,unit,goal,dim:dims[d],dir:up?'≥':'≤',agg:unit==='%'?'Promedio':'Suma',owner:'',id:uid()})),rows:[],answers:{}})
function seed(){
 let a=base('Andes Minería',true);a.sites=['Faena Norte','Planta Copiapó']
 let trend=[88,103,95,112,86,101,90,78,87,72,81,66]
 for(let m=0;m<12;m++) a.sites.forEach((site,j)=>{
 let date=year+'-'+String(m+1).padStart(2,'0')+'-15'
 ;[860+m*5,2760+m*55,68+m+j*2,50+m*2,34+j,98].forEach((x,i)=>a.rows.push({id:uid(),date,site,metric:a.metrics[i].id,value:i<2||i===3?Math.round(x*(j?.42:.58)):x,ref:'Registro simulado'}))
 ;[['Diésel','L',2.68,210],['Electricidad','kWh',.24,650],['Transporte externo','km',.16,350]].forEach(([name,unit,factor,n],i)=>a.rows.push({id:uid(),site,date,name,unit,scope:i+1,factor,value:Math.round(n*trend[m]*(j?.42:.58)),ref:'Ejemplo ilustrativo',source:'Factor simulado • '+year}))
 })
 return {orgs:[a],rev:0}
}
let data,a,site='',period=String(year),page=0,dim='',sector='Perfil',component='',area='',onlyOpen=false,search='',timer
const remote=window.ESG_SERVER===true
function notify(t){$('toast').textContent=t;clearTimeout(timer);timer=setTimeout(()=>$('toast').textContent='',4800)}
async function start(){
 let response=remote?await fetch('/api'):null;if(response?.status===401){location.reload();return}if(remote&&!response.ok)throw Error('Error de lectura');let raw=remote?await response.json():JSON.parse(localStorage.getItem('esg4000')||'null')
 data=raw||seed();a=data.orgs[0];last=JSON.stringify(data);if(!raw)await save();render()
}
let pending=false,last
async function save(msg){
 if(pending)return
 pending=true;document.body.inert=true
 try{
 let str=JSON.stringify(data)
 if(remote){
 let r=await fetch('/api',{method:'POST',body:str,headers:{'Content-Type':'application/json'}})
 if(r.status===401){alert('La sesión expiró. Vuelve a ingresar.');location.reload();return}if(!r.ok)throw Error(r.status===409?'Hay cambios desde otra sesión. Recarga la página.':'No se pudo guardar. Revisa la sesión y el tamaño del respaldo.')
 }else{
 let old=JSON.parse(localStorage.getItem('esg4000')||'null')
 if(old&&old.rev!==data.rev)throw Error('Cambios en otra pestaña. Recarga antes de continuar.')
 localStorage.setItem('esg4000',JSON.stringify({...data,rev:data.rev+1}))
 }
 data.rev++;last=JSON.stringify(data);$('modal').close();if(msg)notify(msg);render()
 }catch(e){if(last){data=JSON.parse(last);a=data.orgs.find(x=>x.id===a.id)||data.orgs[0];render()}alert(e.message)}
 finally{pending=false;document.body.inert=false}
}
const nav=[['Panel ejecutivo','layout-dashboard'],['Indicadores','chart-no-axes-combined'],['Huella de carbono','cloud'],['Registros','database'],['Diagnóstico','list-checks'],['Reportes','file-text'],['Configuración','settings'],['Norma ESG 4000','shield-check'],['Evaluación','target'],['Plan de mejora','clipboard-list']]
function go(i){page=i;scopeView=0;dim='';search='';document.body.classList.remove('open');render();scrollTo(0,0)}
const rows=()=>a.rows.filter(r=>r.date.startsWith(period)&&(!site||r.site===site)),sum=(r,fn)=>r.reduce((v,x)=>v+fn(x),0),co2=r=>r.value*r.factor/1000,carbon=()=>rows().filter(r=>r.scope),metric=id=>a.metrics.find(x=>x.id===id)
function value(m){let v=rows().filter(r=>r.metric===m.id);if(!v.length)return null;return sum(v,x=>x.value)/(m.agg==='Promedio'?v.length:1)}
const meets=(m,x)=>m.dir==='≥'?x>=m.goal:x<=m.goal
function render(){
 $('side').innerHTML=`<div class="brand"><svg width="36" height="37" viewBox="0 0 36 37"><path fill="#69dcab" d="M2 29V17L17 2v12zM2 35l32-32v12L14 35z"/><path fill="#baf496" d="M20 35l14-14v14z"/></svg><span>ESG <b>4000</b></span>${btn('','go(page)','x','mob')}</div><button class="quick" onclick="findPage()"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="10" cy="10" r="7"/><path d="M15 15L22 22"/></svg>Buscar <kbd>Ctrl K</kbd></button><nav>${[0,7,1,2,3,4,8,9,5,6].map(i=>{let [t,k]=nav[i];return (['GENERAL','GESTIÓN','','','EVALUACIÓN','','SISTEMA'][i]?'<small>'+['GENERAL','GESTIÓN','','','EVALUACIÓN','','SISTEMA'][i]+'</small>':'')+btn(t,'go('+i+')',k,page===i?'active':'')}).join('')}</nav><footer><div>${icon('database',15)} &nbsp; ${remote?'Base de datos conectada':'Guardado en este navegador'}</div></footer>`
 let years=[...new Set([year,year-1,...a.rows.map(x=>+x.date.slice(0,4)),+period.slice(0,4)])].sort((x,y)=>y-x)
 $('bar').innerHTML=`<div class="row">${btn('',"document.body.classList.toggle('open')",'menu','mob')}${icon('factory')}<select aria-label="Empresa" class="org" onchange="a=data.orgs[this.value];site='';go(0)">${opts(data.orgs.map((x,i)=>[i,x.name]),data.orgs.indexOf(a))}</select>${a.demo?pill('Demo','warn'):''}</div><div class="row"><select aria-label="Contrato" onchange="site=this.value;render()">${opts([['','Todos los contratos'],...a.sites],site)}</select><select aria-label="Período" onchange="period=this.value;render()">${opts(years.flatMap(y=>[[y,'Año '+y],...months.map((x,i)=>[y+'-'+String(i+1).padStart(2,'0'),x+' '+y])]),period)}</select></div>`
 if([4,6,7,8,9].includes(page))$('bar').lastElementChild.hidden=true;
 let titles=['Panel ejecutivo','Indicadores ESG 4000','Huella de carbono','Registros','Diagnóstico ESG 4000','Reportes ESG 4000','Configuración','Norma ESG 4000','Evaluación ESG 4000','Plan de mejora']
 let sub=['Norma ESG 4000 · Desempeño ambiental, social y de gobernanza.','Metas y resultados del período seleccionado.','ESG 4000 · C41 y C46 · Medición y reporte de emisiones brutas.','Mediciones y actividades de la empresa.','Autoevaluación por empresa, independiente del filtro de fechas y contratos.','Consolidado del período y contrato seleccionados.','Empresas, contratos y copias de seguridad.','Catálogo de componentes y criterios de evaluación de la empresa.','Resultados, revisión de evidencia e historial.','Identifica brechas, asigna responsables y verifica el cierre.']
 $('screen').innerHTML=`<div class="printonly">ESG 4000 · ${esc(a.name)} ${a.demo?'(simulación)':''} · ${esc(site||'Todos los contratos')} · ${period}</div><div class="line title"><div><h1>${titles[page]}</h1><p>${sub[page]}</p></div><div class="row">${[btn('Informe','go(5)','file-text')+btn('Nuevo registro','record()','plus','primary'),btn('Crear indicador','indicator()','plus','primary'),btn('Registrar emisión','record(null,true)','plus','primary'),btn('Nuevo registro','record()','plus','primary'),btn('Exportar','diagnosticCSV()','download'),btn('Guardar PDF','print()','printer','primary'),btn('Nueva empresa','company()','plus','primary'),btn('Iniciar diagnóstico','go(4);resetFilters()','list-checks','primary'),btn('Exportar evaluación','exportEvaluation()','download','primary'),btn('Exportar plan','exportEvaluation()','download','primary')][page]}</div></div>`+[executive,indicators,footprint,records,diagnosis,report,settings,normPage,results,actionPage][page]()
 if(page===6&&remote)team()
}
function table(head,body){return `<div class="scroll"><table><thead><tr>${head.split('|').map(x=>'<th>'+x+'</th>').join('')}</tr></thead><tbody>${body.join('')||'<tr><td colspan="12" class="empty">Sin registros para esta selección</td></tr>'}</tbody></table></div>`}
function stat(t,v,u,k,c,desc){return `<div class="stat"><div class="line"><h3>${t}</h3><span class="badge" style="--c:${c}">${icon(k,19)}</span></div><strong>${num(v)}</strong> <small>${u}</small><div class="tiny">${desc}</div></div>`}
function dashboard(){
 let ms=a.metrics.filter(m=>value(m)!=null),ok=ms.filter(m=>meets(m,value(m))).length,r=carbon()
 return `<div class="grid">${stat('Emisiones totales',r.length?+sum(r,co2).toFixed(2):null,'tCO₂e','cloud','#00866e',r.length+' actividades registradas')}${stat('Metas cumplidas',ms.length?Math.round(ok/ms.length*100):null,'%','target','#6d5fc4',ok+' de '+ms.length+' indicadores medidos')}${stat('Indicadores',a.metrics.length,'','activity','#3979c6',ms.length+' con mediciones')}${stat('Registros',rows().length,'','database','#cf8223',(site?1:a.sites.length)+' contratos en selección')}</div>${normBanner()}${charts()}<section class="panel"><div class="line"><h2>Desempeño de indicadores</h2>${page===0?btn('Ver todos','go(1)','arrow-up-right','ghost'):''}</div>${metricsTable(page===0?a.metrics.slice(0,5):a.metrics)}</section>`
}
function charts(){
 let r=carbon(),v=[1,2,3].map(i=>sum(r.filter(x=>x.scope===i),co2)),all=sum(v,x=>x),annual=period.length===4
 let labels=annual?months:Array.from({length:Math.ceil(new Date(+period.slice(0,4),+period.slice(5),0).getDate()/7)},(_,i)=>'Sem '+(i+1))
 let series=labels.map((_,i)=>v.map((x,j)=>sum(r.filter(t=>t.scope===j+1&&(annual?+t.date.slice(5,7)-1:Math.floor((+t.date.slice(-2)-1)/7))===i),co2)))
 let max=Math.max(.001,...series.map(s=>sum(s,x=>x))),step=10**Math.floor(Math.log10(max/4)),top=4*step*Math.ceil(max/4/step),w=510/labels.length,pos=0
 let legend=v.map((x,i)=>`<span><i class="dot" style="background:${colors[i]}"></i>Alcance ${i+1}</span>`)
 return `<div class="split"><section class="panel"><div class="line"><h2>Evolución de emisiones</h2>${pill('tCO₂e','gray')}</div><svg class="chart" viewBox="0 0 570 225">${Array.from({length:5},(_,i)=>`<path stroke="#dee8e7" stroke-dasharray="4 4" d="M50 ${190-i*44}h510"/><text x="42" y="${194-i*44}" text-anchor="end" font-size="11" fill="#617779">${num(i*top/4)}</text>`).join('')}${series.map((s,i)=>{let y=190;return s.map((n,j)=>{let h=n/top*176;y-=h;return `<rect x="${50+w*(i+.23)}" y="${y}" width="${w*.54}" height="${h}" fill="${colors[j]}" rx="2"><title>${labels[i]} · Alcance ${j+1} · ${num(n)} tCO₂e</title></rect>`}).join('')+`<text x="${50+w*(i+.5)}" y="214" text-anchor="middle" font-size="12" fill="#567174">${labels[i]}</text>`}).join('')}</svg><div class="row tiny" style="justify-content:center;gap:18px">${legend.join('')}</div></section><section class="panel"><h2>Distribución por alcance</h2><div class="ring" style="background:${all?'conic-gradient('+v.map((x,i)=>colors[i]+' '+pos+'% '+(pos+=100*x/all)+'%').join(',')+')':'#eee'}"><div><b>${all?'100%':'—'}</b><small>Emisiones</small></div></div>${v.map((x,i)=>`<div class="line legend">${legend[i]}<b>${all?num(+(x*100/all).toFixed(1))+'%':'—'}</b></div>`).join('')}</section></div>`
}

function metricsTable(ms){
 return table('Indicador|Dimensión|Resultado|Meta|Estado'+(page===1?'|Responsable|Acciones':''),ms.map(m=>{
 let x=value(m)
 return `<tr><td><button class="link" onclick="detail(${a.metrics.indexOf(m)})">${esc(m.name)}</button><small title="${esc(componentName(componentOf(m)))}">ESG 4000 · ${esc(componentOf(m)||"Por vincular")}</small></td><td>${esc(m.dim)}</td><td>${num(x)} ${esc(m.unit)}</td><td>${esc(m.dir)} ${num(m.goal)}</td><td>${x==null?pill('Sin datos','gray'):meets(m,x)?pill('En meta'):pill('Fuera de meta','warn')}</td>${page===1?'<td>'+esc(m.owner)+'</td><td>'+btn('','indicator('+a.metrics.indexOf(m)+')','pencil','ghost')+btn('','dropMetric('+a.metrics.indexOf(m)+')','trash','ghost danger')+'</td>':''}</tr>`
 }))
}
function indicators(){return `<section class="panel"><div class="line"><select aria-label="Dimensión" onchange="dim=this.value;render()">${opts([['','Todas las dimensiones'],...dims],dim)}</select>${btn('Medir indicador','record()','plus')}</div><p>La meta se compara con la suma o promedio del período filtrado.</p>${metricsTable(a.metrics.filter(m=>!dim||m.dim===dim))}</section>`}
function footprint(){return `<div class="grid">${[0,1,2,3].map(i=>{let r=carbon().filter(x=>!i||x.scope===i);return stat(i?'Alcance '+i:'Total registrado',r.length?+sum(r,co2).toFixed(3):null,'tCO₂e','cloud',colors[i-1]||'#34597b',['Emisiones brutas','Directas','Energía adquirida','Cadena de valor'][i])}).join('')}</div>${charts()}<section class="panel"><h2>Actividades y factores de emisión</h2><p>Cantidad × factor en kgCO₂e por unidad ÷ 1.000. ${a.demo?'Los factores de la demo son ilustrativos.':'Verifica la vigencia, los límites y las unidades de cada factor.'}</p>${recordsTable(carbon(),true)}</section>`}
function recordsTable(rr,c=false){
 return table('Fecha|Contrato|Concepto|Cantidad|'+(c?'Alcance|Factor|tCO₂e|Fuente del factor|':'')+'Referencia|Acciones',rr.slice().reverse().sort((a,b)=>b.date.localeCompare(a.date)).map(r=>{
 let i=a.rows.indexOf(r)
 return `<tr><td>${r.date}</td><td>${esc(r.site)}</td><td>${esc(r.name||metric(r.metric)?.name)}</td><td>${num(r.value)} ${esc(r.unit||metric(r.metric)?.unit)}</td>${c?'<td>'+r.scope+'</td><td>'+num(r.factor)+'</td><td>'+num(co2(r))+'</td><td>'+esc(r.source)+'</td>':''}<td class="wrap">${esc(r.ref)}</td><td>${btn('','record('+i+')','pencil','ghost')}${btn('','dropRow('+i+')','trash','ghost danger')}</td></tr>`
 }))
}
function records(){return `<section class="panel"><div class="line">${btn('Importar CSV','importStart()','upload')}<input placeholder="Buscar por concepto o referencia" value="${esc(search)}" oninput="search=this.value;filterRecords()" style="width:300px">${btn('Registrar emisión','record(null,true)','cloud')}</div><div id="records">${filtered()}</div></section>`}
function filtered(){return recordsTable(rows().filter(x=>(x.site+' '+x.ref+' '+(x.name||metric(x.metric)?.name)).toLowerCase().includes(search.toLowerCase())))}
function filterRecords(){$('records').innerHTML=filtered()}
function dropRow(i){if(confirm('¿Eliminar este registro y recalcular los totales?')){a.rows.splice(i,1);save('Registro eliminado')}}
function dropMetric(i){if(a.rows.some(r=>r.metric===a.metrics[i].id))return notify('El indicador tiene mediciones asociadas.');if(confirm('¿Eliminar el indicador?')){a.metrics.splice(i,1);save('Indicador eliminado')}}
function field(t,k,x='',type='text',wide=false,extra=''){
 return `<label class="${wide?'wide':''}">${t}${Array.isArray(type)?`<select name="${k}" required ${extra}>${opts(type,x)}</select>`:`<input type="${type}" name="${k}" value="${esc(x)}" ${type==='number'?'step="any"':'maxlength="180"'} ${extra} required>`}</label>`
}
function form(t,body,submit){
 let modal=$('modal')
 modal.innerHTML=`<div class="line"><h2>${t}</h2>${btn('','document.querySelector(\'dialog\').close()','x','ghost')}</div><form><div class="formgrid">${body}<p id="error" class="wide danger"></p></div><div class="actions"><button type="button" onclick="this.closest('dialog').close()">Cancelar</button><button class="primary">Guardar</button></div></form>`
 modal.querySelector('form').onsubmit=e=>{e.preventDefault();if(pending)return;let d=Object.fromEntries(new FormData(e.target));for(let k in d){d[k]=d[k].trim();if(!d[k])return $('error').textContent='Completa los campos.'}let err=submit(d);if(typeof err==='string')$('error').textContent=err}
 modal.showModal()
}
function indicator(i){
 let m=a.metrics[i]||{},locked=a.rows.some(r=>r.metric&&r.metric===m.id)
 form(m.id?'Editar indicador':'Nuevo indicador',field('Nombre','name',m.name,'text',true)+componentField(m)+field('Unidad','unit',m.unit,'text',false,locked?'readonly':'placeholder="m³, %, horas…"')+field('Meta','goal',m.goal,'number')+field('Dirección','dir',m.dir,[['≤','Máximo (≤)'],['≥','Mínimo (≥)']])+field('Agregación','agg',m.agg,['Suma','Promedio'])+field('Responsable','owner',m.owner||'Administración'),d=>{
 if(a.metrics.some(x=>x!==m&&x.name.toLowerCase()===d.name.toLowerCase()))return 'Este indicador ya existe.'
 if(d.component)d.dim=axis(d.component);d.goal=+d.goal;d.id=m.id||uid();if(m.id)a.metrics[i]=d;else a.metrics.push(d);dim='';save('Indicador guardado')
 })
}
function record(i=null,c=false){
 let r=a.rows[i]||{}
 if(r.scope)c=true
 if(!c&&!a.metrics.length)return indicator()
 const date=new Date().toLocaleDateString('sv-SE',{timeZone:'America/Santiago'})
 let def=date.startsWith(period)?date:period+(period.length===4?'-01':'')+'-01'
 form(c?'Actividad de carbono':'Medición de indicador',(!r.id?`<div class="row wide">${btn('Indicador','record()','activity',c?'':'primary')}${btn('Carbono','record(null,true)','cloud',c?'primary':'')}</div>`:'')+field('Fecha','date',r.date||def,'date',false,'min="1900-01-01" max="2200-12-31"')+field('Contrato','site',r.site||site,a.sites)+(c?field('Actividad','name',r.name,'text',false,'placeholder="Ej. Diésel"')+field('Alcance','scope',r.scope,[[1,'1 · Directas'],[2,'2 · Energía'],[3,'3 · Otras indirectas']])+field('Unidad','unit',r.unit,'text',false,'placeholder="L, kWh, km…"')+field('Cantidad','value',r.value,'number',false,'min="0"')+field('Factor (kgCO₂e/unidad)','factor',r.factor,'number',false,'min="0"')+field('Fuente y año del factor','source',r.source)+`<strong class="wide" id="calc"></strong>`:field('Indicador','metric',r.metric,a.metrics.map(m=>[m.id,m.name+' ('+m.unit+')']),true)+field('Valor','value',r.value,'number',true))+field('Documento de referencia o folio','ref',r.ref,'text',true),d=>{
 d.id=r.id||uid();d.value=+d.value;if(c){d.scope=+d.scope;d.factor=+d.factor;if(!Number.isFinite(co2(d)))return 'Revisa el factor y la cantidad.'}
 if(a.rows.some(x=>x!==r&&x.date===d.date&&x.ref===d.ref&&x.site===d.site&&x.metric===d.metric&&x.name===d.name))return 'Ya existe un registro con este concepto, fecha, contrato y folio.'
 if(r.id)a.rows[i]=d;else a.rows.push(d);if(!d.date.startsWith(period))period=d.date.slice(0,4);if(site)site=d.site;search='';save('Registro guardado')
 })
 if(c){let f=$('modal').querySelector('form');f.oninput=()=>$('calc').textContent=num(+f.elements.value.value*+f.factor.value/1000)+' tCO₂e';f.oninput()}
}
function company(){form('Nueva empresa',field('Razón social','name','','text',true)+field('Primer contrato o instalación','site','General','text',true),d=>{
 if(data.orgs.some(x=>x.name.toLowerCase()===d.name.toLowerCase()))return 'Esta empresa ya existe.'
 a=base(d.name);a.sites=[d.site];data.orgs.push(a);site='';period=String(year);page=0;save('Empresa creada sin datos simulados')
})}
function contract(){form('Agregar contrato',field('Nombre del contrato o faena','name','','text',true),d=>{if(a.sites.includes(d.name))return 'Ya existe este contrato.';a.sites.push(d.name);save('Contrato creado')})}



const normName='ESG 4000'
const axis=c=>{let n=Number(c.slice(1));return n<=6||n>=41?dims[0]:n<=12||n>=34||n>=19&&n<=26?dims[1]:dims[2]}
const components=Array.from(new Map(bank.filter(q=>q[5]&&/^C\d+$/.test(q[1])).map(q=>[q[1],q[5]]))).sort((a,b)=>+a[0].slice(1)- +b[0].slice(1))
const componentName=c=>components.find(x=>x[0]===c)?.[1]||''
const componentOf=m=>components.some(([c])=>c===m.component)?m.component:({ 'Consumo de agua':'C5','Energía eléctrica':'C5','Residuos valorizados':'C3','Horas de capacitación':'C10','Participación femenina':'C39','Controles vigentes':'C15'})[m.name]||''
const code=q=>'ESG 4000 · '+q[1]+' · '+q[0]
const doneCount=q=>q.filter(x=>a.answers[x[0]]).length
function questions(){return bank.filter(q=>(sector==='Todos'||q[4]===sector||sector==='Perfil'&&(q[4]==='General'||q[4]===profile(a)))&&(!component||q[1]===component)&&(!area||axis(q[1])===area)&&(!onlyOpen||!a.answers[q[0]]))}
function jumpComponent(i){component=components[i][0];area=axis(component);sector='Todos';onlyOpen=false;go(4)}
function normBanner(){
 if(!bank.length)return ''
 let e=evaluate(a),active=e.items.map(x=>x.q),done=doneCount(active)
 return `<section class="norm"><div class="line"><div><h2>Norma ESG 4000</h2><p>${components.length} componentes · ${done} de ${active.length} respuestas · Perfil ${profile(a)} · Índice ${fixed(e.index)} / 5 · ${e.status}</p></div>${page===7?'':btn('Explorar norma','go(7)','arrow-right')}</div><div class="normgrid">${dims.map((d,i)=>{let q=active.filter(x=>axis(x[1])===d);return `<div><div class="line"><b>${'ESG'[i]} · ${d}</b><span>${doneCount(q)} / ${q.length}</span></div><progress value="${doneCount(q)}" max="${q.length||1}"></progress></div>`}).join('')}</div></section>`
}
function normPage(){
 return normBanner()+methodNote()+`<section class="panel"><h2>Cómo se aplica</h2><p>Selecciona un componente para revisar sus criterios. En el diagnóstico puedes responder el bloque general y el de tu sector. Los indicadores miden el desempeño del período. El perfil define qué preguntas se incluyen en la evaluación de la empresa.</p><p>Los códigos se leen de izquierda a derecha. Por ejemplo, ESG 4000 · C6 · P001 identifica la norma, el componente y la pregunta. La cobertura incluye las respuestas «No aplica» y se presenta por separado del cumplimiento de metas.</p><div class="row filters"><select aria-label="Dimensión de la norma" onchange="dim=this.value;render()">${opts([['','Todas las dimensiones'],...dims],dim)}</select>${btn('Exportar matriz','matrixCSV()','download')}</div>${table('Código|Componente|Dimensión|Respondidas|Indicadores|Acción',components.map(([c,t],i)=>{
  let qs=evaluate(a).items.filter(x=>x.c===c).map(x=>x.q)
  return dim&&dim!==axis(c)?'':`<tr><td>${pill(c)}</td><td class="wrap"><b>${esc(t)}</b></td><td>${axis(c)}</td><td>${doneCount(qs)} / ${qs.length}</td><td>${a.metrics.filter(m=>componentOf(m)===c).length}</td><td>${btn('Evaluar','jumpComponent('+i+')','arrow-right','ghost')}</td></tr>`
 }))}</section>`
}
function diagnosis(){
 let q=questions(),done=doneCount(q)
 return profileBar()+`<section class="panel"><div class="line"><h2>Evaluación de la norma ESG 4000</h2>${pill(done+' de '+q.length+' respondidas')}</div><p>1 = inicial · 2 = básica · 3 = implementada · 4 = gestionada · 5 = optimizada. Solo puntúan el bloque general y el sector del perfil activo. Los filtros de vista no cambian el puntaje.</p><div class="row filters">
 <select aria-label="Bloque" onchange="sector=this.value;render()">${opts([['Perfil','Perfil activo'],['Todos','Todos los bloques'],'General','Minería','Construcción'],sector)}</select>
 <select aria-label="Dimensión" onchange="area=this.value;component='';render()">${opts([['','Todas las dimensiones'],...dims],area)}</select>
 <select aria-label="Componente" onchange="component=this.value;render()">${opts([['','Todos los componentes'],...components.filter(([c])=>!area||axis(c)===area).map(([c,t])=>[c,c+' · '+t])],component)}</select>
 <select aria-label="Estado" onchange="onlyOpen=this.value==='1';render()">${opts([['0','Todas las respuestas'],['1','Solo pendientes']],+onlyOpen)}</select>
 ${btn('Restablecer filtros','resetFilters()','refresh-cw','ghost')}</div>
 <progress max="${q.length||1}" value="${done}"></progress>
 ${q.map((x,i)=>`<div class="question"><div><small>${esc(code(x))} · ${esc(x[4])}</small><h3>${esc(x[5])}</h3><div>${esc(x[2])}</div>${reviewFields(x)}</div><select aria-label="${esc(x[0])}" onchange="answer(${i},this.value)">${opts([['','Pendiente'],...(x[3].includes('Likert')?[1,2,3,4,5]:['Sí','No']),...(critical.has(x[0])&&a.answers[x[0]]!=='No aplica'?[]:['No aplica'])],a.answers[x[0]])}</select></div>`).join('')||'<p class="empty">No hay preguntas con estos filtros.</p>'}</section>`
}
function resetFilters(){area=component='';sector='Perfil';onlyOpen=false;render()}
function matrixCSV(q=bank){
 csv('ESG4000-Matriz',[['Empresa','Norma','Dimensión','Componente','Nombre','Bloque','Pregunta ID','Pregunta','Escala','Respuesta'],...q.map(x=>[a.name,normName,axis(x[1]),x[1],x[5],x[4],x[0],x[2],x[3],a.answers[x[0]]||'Pendiente'])])
}
function diagnosticCSV(){matrixCSV(questions())}
function componentField(m){
 let current=componentOf(m)
 return components.length?field('Componente de la norma ESG 4000','component',current||components.find(x=>axis(x[0])===(m.dim||dims[0]))[0],components.map(([c,t])=>[c,axis(c)+' · '+c+' · '+t]),true):field('Dimensión','dim',m.dim,dims)
}

function answer(i,x){if(pending)return;let id=questions()[i][0];if(a.answers[id]!==x&&a.proofs?.[id]){a.proofs[id].state='Pendiente'}a.answers[id]=x;save('Respuesta guardada')}
function download(name,text,type='text/csv;charset=utf-8'){
 let link=document.createElement('a');link.href=URL.createObjectURL(new Blob([text],{type}));link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(link.href),2000)
}
function csv(name,rows){download(name+'.csv','\uFEFF'+rows.map(r=>r.map(v=>'"'+(typeof v==='number'?String(v).replace('.',','):String(v??'').replace(/^[\s]*[=+\-@]/,"'$&").replaceAll('"','""'))+'"').join(';')).join('\r\n'))}
function exportRows(){csv('Registros-'+period,[['Empresa','Norma','Componente','Contrato','Fecha','Concepto','Cantidad','Unidad','Alcance','Factor kgCO2e/unidad','Fuente','tCO2e','Referencia'],...rows().map(r=>[a.name,normName,r.scope?'C41':componentOf(metric(r.metric)),r.site,r.date,r.name||metric(r.metric).name,r.value,r.unit||metric(r.metric).unit,r.scope,r.factor,r.source,r.scope?co2(r):'',r.ref])])}
function exportMetrics(){csv('Resultados-'+period,[['Empresa','Norma','Código','Componente','Contrato','Período','Indicador','Dimensión','Agregación','Resultado','Unidad','Criterio','Meta','Responsable'],...a.metrics.map(m=>[a.name,normName,componentOf(m),componentName(componentOf(m)),site||'Todos',period,m.name,m.dim,m.agg,value(m),m.unit,m.dir,m.goal,m.owner])])}
function report(){return `<section class="panel"><h2>${esc(a.name)} · ${esc(site||'Todos los contratos')} · ${period}</h2><p>${a.demo?'Datos simulados. ':''}Informe interno sin verificación externa. El PDF contiene el resumen y los indicadores. Los archivos CSV incluyen el detalle para Excel.</p><div class="row">${btn('Indicadores CSV','exportMetrics()','download')}${btn('Registros CSV','exportRows()','download')}${btn('Evaluación y plan','exportEvaluation()','download')}</div></section>`+dashboard()+scorePanel(evaluate(a))+table('Alcance|Actividades|Emisiones (tCO₂e)',[1,2,3].map(i=>{let x=carbon().filter(r=>r.scope===i);return `<tr><td>${i}</td><td>${x.length}</td><td>${x.length?num(sum(x,co2)):'Sin datos'}</td></tr>`}))}
function backup(){download('ESG4000-'+new Date().toISOString().slice(0,10)+'.json',JSON.stringify(data),'application/json')}
function settings(){return `${remote?'<section class="panel" id="team">Cargando accesos…</section>':''}<section class="panel"><div class="line"><h2>${esc(a.name)}</h2>${btn('Agregar contrato','contract()','plus')}</div><p>${a.demo?'Esta empresa contiene datos simulados. Crea una empresa para comenzar con registros vacíos.':'Cambia de empresa desde la barra superior.'}</p>${table('Contrato o instalación|Registros',a.sites.map(s=>'<tr><td>'+esc(s)+'</td><td>'+a.rows.filter(x=>x.site===s).length+'</td></tr>'))}</section><section class="panel"><h2>Administración de datos</h2><p>La copia JSON incluye todas las empresas, indicadores, respuestas y mediciones. Al restaurar se agregan copias de las empresas, sin borrar las existentes.</p><div class="row">${btn('Crear respaldo','backup()','download')}<label>Importar respaldo JSON<input type="file" accept=".json" onchange="restore(this)"></label></div></section>${remote?'<section class="panel"><div class="line"><h2>Acceso privado</h2>'+btn('Cambiar contraseña','changePass()')+btn('Cerrar sesión','logout()')+'</div></section>':''}`}
async function restore(el){
 try{
 let obj=JSON.parse(await el.files[0].text())
 if(!obj.orgs.length)throw Error()
 for(let b of obj.orgs){
 if(!b.sites.length||!b.sites.every(x=>typeof x==='string')||!b.answers||typeof b.name!=='string'||!b.metrics.every(m=>['≥','≤'].includes(m.dir)&&Number.isFinite(m.goal)&&typeof m.name==='string')||!b.rows.every(r=>/^\d{4}-\d\d-\d\d$/.test(r.date)&&b.sites.includes(r.site)&&Number.isFinite(r.value)&&(r.scope?[1,2,3].includes(r.scope)&&Number.isFinite(r.factor)&&r.name&&r.unit:b.metrics.some(m=>m.id===r.metric))))throw Error()
 b.id=uid();b.name+=' (copia)'
 }
 if(confirm('¿Agregar '+obj.orgs.length+' empresas del respaldo?')){data.orgs.push(...obj.orgs);a=obj.orgs[0];site='';save('Respaldo importado')}
 }catch{notify('El archivo no es un respaldo válido de ESG 4000.')}
}
async function logout(){await fetch('/logout',{method:'POST',headers:{'Content-Type':'application/json'}});location.reload()}
function changePass(){form('Cambiar contraseña',field('Contraseña actual','old','','password',true)+field('Nueva contraseña (mínimo 12 caracteres)','next','','password',true,'minlength="12"'),async d=>{
 let r=await fetch('/password',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(d)})
 if(r.ok)location.reload();else $('error').textContent='Revisa la contraseña actual y la nueva.'
})}
start().catch(()=>{$('screen').innerHTML='<h2>No se pudo abrir la base de datos</h2><p>Vuelve a cargar la página e inicia sesión.</p>'})

