'use strict'
const scopeTitles=['Todas las actividades','Combustibles y fuentes propias','Energía comprada','Proveedores y otras emisiones']
const scopeHelp=['','Equipos o vehículos que controla la empresa.','Electricidad, calor, vapor o frío que compras.','Servicios contratados y otras actividades de la cadena de valor.']
const scopeOn=n=>!a.hiddenCarbon?.includes(n)
const scopes=()=>[1,2,3].filter(scopeOn)
const scopeOptions=()=>[1,2,3].map(n=>[n,n+' · '+scopeTitles[n]])
function carbonCatalog(){
 return a.carbonCatalog||[
 [1,'Vehículos y maquinaria',''],[1,'Diésel','L',0],[1,'Gasolina','L',0],
 [1,'Generadores propios','L'],[2,'Electricidad comprada','kWh'],
 [3,'Transporte contratado','km'],[3,'Viajes de trabajo','km'],[3,'Gestión de residuos','kg']
 ].map(([scope,name,unit,parent],i)=>({id:'preset'+i,scope,name,unit,parent:parent==null?'':'preset'+parent}))
}
function catLabel(c,all=carbonCatalog()){
 const parent=all.find(x=>x.id===c.parent)
 return parent?parent.name+' / '+c.name:c.name
}
function carbonConfig(){
 const all=carbonCatalog()
 function row(c){
 const i=all.indexOf(c)
 return `<div class="ccItem ${c.parent?'ccChild':''}"><div><b>${esc(c.name)}</b><small>${c.factor!=null?num(c.factor)+' kg CO₂e/'+esc(c.unit)+' · '+esc(c.source):c.unit?esc(c.unit)+' · Sin factor guardado':'Sin factor guardado'}</small></div><div class="row">${!c.parent?btn('Subcategoría','categoryForm(-1,'+i+')','plus','ghost'):''}${btn('Editar','categoryForm('+i+')','pencil','ghost')}${btn('Eliminar','removeCategory('+i+')','trash','ghost danger')}</div></div>`
 }
 showPanel('Configurar huella de carbono',`<p>${esc(a.name)} · Los cambios se aplican a todos sus contratos. Las mediciones guardadas conservan su clasificación, factor y fuente originales.</p>
 <div class="row">${btn('Nueva categoría','categoryForm()','plus','primary')}${btn('Meta e intensidad','carbonGoal()','target')}</div>
 <h3>Alcances disponibles al registrar</h3>
 <p>Desactiva los que no uses. Los registros anteriores seguirán contando en los totales.</p>
 ${[1,2,3].map(n=>`<label class="ccToggle"><input type="checkbox" class="scopeToggle" value="${n}" ${scopeOn(n)?'checked':''} onchange="toggleScope(this)"><span>${n} · ${scopeTitles[n]}<small>${scopeHelp[n]}</small></span></label>`).join('')}
 <h3>Categorías y factores</h3><p>Usa Editar para guardar un factor y su fuente. Puedes hacerlo también al registrar el primer consumo.</p>
 ${[1,2,3].map(n=>`<details class="ccDetails" open><summary>Alcance ${n} · ${scopeTitles[n]}</summary>${all.filter(c=>!c.parent&&c.scope===n).map(c=>row(c)+all.filter(k=>k.parent===c.id).map(row).join('')).join('')||'<p>Sin categorías.</p>'}</details>`).join('')}`)
}
async function toggleScope(input){
 const enabled=Array.from(document.querySelectorAll('.scopeToggle:checked'),x=>+x.value)
 if(!enabled.length){input.checked=true;return alert('Mantén al menos un alcance activo para registrar consumos.')}
 a.hiddenCarbon=[1,2,3].filter(n=>!enabled.includes(n));scopeView=0
 await save('Alcances actualizados');carbonConfig()
}
function removeCategory(i){
 const all=carbonCatalog(),c=all[i]
 if(all.some(x=>x.parent===c.id))return alert('Elimina primero sus subcategorías.')
 if(confirm('¿Eliminar «'+c.name+'» y su factor de la lista? Los registros históricos se conservan.')){
 a.carbonCatalog=all.filter(x=>x!==c);save('Categoría eliminada')
 }
}
function categoryForm(i=-1,parentIndex=-1){
 const all=carbonCatalog(),c=all[i]||{},parent=all[parentIndex]||all.find(x=>x.id===c.parent)
 form((i<0?'Nueva ':'Editar ')+(parent?'subcategoría':'categoría'),
 (parent?'<p class="wide">Dentro de '+esc(parent.name)+' · Alcance '+parent.scope+'</p>':field('¿De dónde proviene?','scope',c.scope||scopes()[0],scopeOptions(),true))+
 field('Nombre','name',c.name,'text',true)+optionalJobField('Unidad de consumo (L, kWh, km, kg…)','unit',c.unit)+
 field('Factor en kg CO₂e por unidad (opcional)','factor',c.factor,'number',true,'min="0"').replace(' required','')+optionalJobField('Fuente y año del factor','source',c.source),d=>{
 if(all.some(x=>x!==c&&x.parent===(parent?.id||'')&&x.name.toLowerCase()===d.name.toLowerCase()))return 'Ese nombre ya existe en este grupo.'
 if(d.factor!==''&&(!d.unit||!d.source))return 'Indica la unidad y la fuente del factor.'
 if(d.source&&d.factor==='')return 'Falta el valor del factor.'
 const item={id:c.id||uid(),parent:parent?.id||'',scope:parent?.scope||+d.scope,name:d.name,unit:d.unit,source:d.source,factor:d.factor===''?null:+d.factor}
 if(i<0)all.push(item);else all[i]=item
 for(const x of all)if(x.parent===item.id)x.scope=item.scope
 a.carbonCatalog=all;save(scopeOn(item.scope)?'Categoría guardada':'Guardada. Activa su alcance en Configurar para utilizarla.')
 })
}
function carbonEntry(i){
 const r=a.rows[i]||{},all=carbonCatalog(),allowed=all.filter(x=>scopeOn(x.scope))
 const start=today().startsWith(period)?today():period+(period.length===4?'-01':'')+'-01'
 const old=!!r.id
 creditedForm(old?r:null,old?'Editar actividad':'Registrar actividad',
 field('¿Qué consumiste o contrataste?','pick',old?'keep':'',[...(old?[['keep',r.name+' · registro original']]:[['','Selecciona una actividad']]),...allowed.map(x=>[x.id,catLabel(x,all)]),['other','Otra actividad…']],true,'onchange="carbonPick()"')+
 '<div id="carbonInputs" class="wide"></div>'+
 field('Fecha','date',r.date||start,'date',false,'min="1900-01-01" max="2200-12-31"')+field('Contrato','site',r.site||site,a.sites)+
 field('Cantidad','value',r.value,'number',false,'min="0" oninput="carbonCalc()"')+field('Folio o referencia','ref',r.ref,'text',false,'placeholder="Ej. Factura 125"')+
 '<strong class="wide ccCalc" aria-live="polite" id="calc"></strong>',d=>{
 const cat=all.find(c=>c.id===d.pick),parent=all.find(c=>c.id===cat?.parent)
 const scope=cat?.scope||(d.pick==='keep'?r.scope:+d.scope)
 const name=cat?.name||(d.pick==='keep'?r.name:d.activity)
 const row={audit:d.audit,id:r.id||uid(),date:d.date,site:d.site,name,scope,value:+d.value,unit:d.unit,factor:+d.factor,source:d.source,ref:d.ref,
 category:d.pick==='keep'?r.category:parent?.name||name,subcategory:d.pick==='keep'?r.subcategory:parent?name:''}
 if(!name||!scope||!Number.isFinite(co2(row))||row.value<0||row.factor<0)return 'Revisa los datos de consumo.'
 if(a.rows.some(x=>x!==r&&x.date===row.date&&x.site===row.site&&x.ref===row.ref&&x.name===name))return 'Ya existe una actividad con ese folio en la misma fecha y contrato.'
 if(d.remember){
 const saved={unit:row.unit,factor:row.factor,source:row.source}
 if(cat)Object.assign(cat,saved)
 else if(d.pick==='other'){
 if(all.some(x=>!x.parent&&x.name.toLowerCase()===name.toLowerCase()))return 'Esta categoría ya existe. Selecciónala arriba.'
 all.push({...saved,scope,name,id:uid(),parent:''})
 }
 a.carbonCatalog=all
 }
 if(old)a.rows[i]=row;else a.rows.push(row)
 if(site)site=row.site
 if(!row.date.startsWith(period))period=row.date.slice(0,4)
 scopeView=0;search='';save('Actividad guardada · '+num(co2(row))+' tCO₂e')
 })
 $('carbonInputs').original=r
 carbonPick()
}
function carbonPick(){
 const box=$('carbonInputs'),f=box.closest('form'),pick=f.elements.pick.value
 if(!pick){box.innerHTML='<small>El alcance se asigna automáticamente al elegir una categoría.</small>';$('calc').textContent='';return}
 const c=pick==='keep'?box.original:carbonCatalog().find(x=>x.id===pick)||{}
 const known=c.factor!=null
 const fields=field('Unidad de consumo','unit',c.unit,'text',false,'placeholder="Ej. kWh"')+field('Factor en kg CO₂e por unidad','factor',c.factor,'number',false,'min="0"')+field('Fuente y año del factor','source',c.source,'text',true)
 box.innerHTML=(pick==='other'?field('Actividad','activity','','text',true)+field('Origen','scope',scopes()[0],scopeOptions().filter(x=>scopeOn(x[0])),true):`<p>${pill('Alcance '+c.scope)} ${scopeTitles[c.scope]} · ${esc(c.unit||'Indica la unidad')}</p>`)+
 `<details class="ccDetails" ${known?'':'open'}><summary>${known?'Factor aplicado · '+num(c.factor)+' kg CO₂e/'+esc(c.unit)+' · Revisar':'Configura el factor para calcular la huella'}</summary><p>Usa el factor que corresponde al lugar, la actividad y el año. La fuente debe indicar de dónde sale el valor.</p><div class="formgrid">${fields}</div>${pick==='keep'?'':`<label class="ccToggle"><input type="checkbox" name="remember" ${known?'':'checked'}>Usar estos datos en próximos registros</label>`}</details>`
 box.oninput=carbonCalc
 box.querySelectorAll('input').forEach(x=>x.addEventListener('invalid',()=>box.querySelector('details').open=true))
 carbonCalc()
}
function carbonCalc(){
 const f=$('modal').querySelector('form').elements
 const v=f.namedItem('value').value,k=f.factor?.value
 $('calc').textContent=v&&k?v+' '+f.unit.value+' × '+k+' ÷ 1.000 = '+num(v*k/1000)+' tCO₂e':'Ingresa el consumo y el factor para ver las emisiones.'
}


function carbonGoal(){
 const goals=assessment().carbonGoals||{},g=goals[period]||{}
 const prev=atPeriod(prior(period)).filter(x=>x.scope),priorValue=sum(prev,co2)
 const optional=(t,k,v)=>field(t,k,v,'number',false,'min="0"').replace(' required','')
 creditedForm(goals[period],'Meta e intensidad',`<p class="wide">${esc(a.name)} · ${esc(scopeName())} · ${period}. Completa solo lo que necesites.${prev.length?' Como referencia, en '+prior(period)+' se registraron '+num(priorValue)+' tCO₂e.':''}</p>`+
 optional('Emisiones base (tCO₂e)','base',g.base)+optional('Reducción deseada (%)','reduction',g.reduction)+optionalJobField('Período de referencia','baseline',g.baseline)+
 '<p class="wide">Para comparar por unidad, ingresa la producción o el número de trabajadores de este período.</p>'+
 optional('Cantidad de unidades','amount',g.amount)+field('Unidad','kind',g.kind||'tonelada producida',['tonelada producida','trabajador','unidad producida','otra'])+optionalJobField('Nombre de la unidad si elegiste otra','custom',g.custom)+
 '<small class="wide">Para quitar una meta, deja la base y la reducción vacías.</small>',d=>{
 if(d.base!==''||d.reduction!==''){
 if(!(d.base>0)||d.reduction===''||+d.reduction>100||!d.baseline)return 'Indica una base positiva, el período de referencia y una reducción entre 0 y 100 %.'
 }
 if(d.amount!==''&&(!(d.amount>0)||(d.kind==='otra'&&!d.custom)))return 'Ingresa una cantidad positiva y su unidad.'
 if(d.base===''&&d.amount==='')delete goals[period];else goals[period]=d
 assessment().carbonGoals=goals;save('Configuración actualizada')
 })
}
function carbonGoalText(){
 const g=assessment().carbonGoals?.[period],r=carbon(),v=sum(r,co2)
 if(!g)return ''
 const lines=[]
 if(g.base>0){
 const target=g.base*(1-g.reduction/100)
 lines.push('Meta de '+period+' · reducir '+num(+g.reduction)+' % frente a '+g.baseline+' ('+num(+g.base)+' tCO₂e). Máximo '+num(target)+' tCO₂e. '+(!r.length?'Sin mediciones para comparar.':v>target?'Exceso de '+num(v-target)+' tCO₂e.':'Dentro del límite con lo registrado.'))
 }
 if(g.amount>0)lines.push(r.length?'Intensidad · '+num(v/g.amount)+' tCO₂e por '+(g.kind==='otra'?g.custom:g.kind)+' ('+num(+g.amount)+' unidades).':'Sin emisiones para calcular la intensidad.')
 return lines.join(' ')
}
function carbonBars(dataPoints){
 const max=Math.max(0,...dataPoints.map(x=>x[1]||0))
 return dataPoints.map(([label,v])=>`<div class="ccBar"><b>${esc(label)}</b>${track(max?100*v/max:0,'#00856a')}<span>${v==null?'Sin datos':num(v)+' tCO₂e'}</span></div>`).join('')
}
function carbonAnalysis(){
 const rr=carbon(),yr=period.slice(0,4)
 const amount=rs=>rs.length?sum(rs,co2):null
 const perspective=(org,s,p)=>amount(org.rows.filter(x=>x.scope&&(!s||x.site===s)&&x.date.startsWith(p)))
 const years=[...new Set([yr,...a.rows.filter(r=>r.scope).map(r=>r.date.slice(0,4))])].sort()
 const cats=[...new Set(rr.map(r=>r.category||r.name))]
 showPanel('Comparar emisiones',`<p>${esc(a.name)} · ${esc(scopeName())} · ${period}. En cada gráfico, la barra más larga representa el mayor valor registrado, no un límite. Compara períodos con la misma cobertura de actividades.</p>
 <h3>Por categoría</h3>${carbonBars(cats.map(c=>[c,amount(rr.filter(r=>(r.category||r.name)===c))]))||'<p>Sin registros.</p>'}
 <details class="ccDetails" open><summary>Por mes · ${yr}</summary>${carbonBars(months.map((m,i)=>[m,perspective(a,site,yr+'-'+String(i+1).padStart(2,'0'))]))}</details>
 <details class="ccDetails"><summary>Por año</summary>${carbonBars(years.map(y=>[y,perspective(a,site,y)]))}</details>
 <details class="ccDetails"><summary>Todos los contratos de ${esc(a.name)} · ${period}</summary>${carbonBars(a.sites.map(s=>[s,perspective(a,s,period)]))}</details>
 <details class="ccDetails"><summary>Empresas completas · ${period}</summary>${carbonBars(data.orgs.map(o=>[o.name,perspective(o,'',period)]))}</details>`)
}
function carbonDetail(i){
 const r=a.rows[i]
 showPanel(r.name,`<p>${esc(r.site)} · ${esc(r.date)} · Alcance ${r.scope}</p><h3>${num(r.value)} ${esc(r.unit)} × ${num(r.factor)} kg CO₂e/${esc(r.unit)} ÷ 1.000 = ${num(co2(r))} tCO₂e</h3><p>Fuente del factor · ${esc(r.source)}</p><p>Referencia · ${esc(r.ref)}</p>`)
}
function shareLabel(v,total){
 if(!total)return '—'
 const p=100*v/total
 return p>0&&p<.005?'<0,01 %':p<100&&p>99.995?'>99,99 %':num(+p.toFixed(2))+' %'
}
function carbonDiagnostic(rr=carbon()){
 const total=sum(rr,co2)
 const parts=[1,2,3].map(n=>{
 const items=rr.filter(r=>r.scope===n),amount=sum(items,co2)
 return {n,items,amount,label:shareLabel(amount,total)}
 })
 if(!total)return {parts,total,reading:rr.length?'El total registrado es cero. No se puede calcular una distribución porcentual.':'No hay actividades registradas para esta selección.',action:rr.length?'Revisa las cantidades, las unidades y los factores antes de concluir que no hubo emisiones.':'Reúne las facturas de energía, los consumos de combustible y los registros de proveedores.'}
 const max=Math.max(...parts.map(p=>p.amount)),leaders=parts.filter(p=>Math.abs(p.amount-max)<=Number.EPSILON*max*4)
 const p=leaders[0]
 if(leaders.length>1)return {parts,total,reading:leaders.map(x=>scopeTitles[x.n]).join(' y ')+' tienen la misma participación máxima, con '+p.label+' cada una.',action:'Compara las actividades de esas fuentes y prioriza las que puedas reducir sin afectar la operación.'}
 const top=p.items.reduce((best,x)=>co2(x)>co2(best)?x:best)
 let action=['','Revisa el uso de combustible por equipo y los tiempos de funcionamiento en vacío.','Revisa los consumos de energía por equipo y detecta los que siguen funcionando fuera de horario.','Solicita el desglose de emisiones a los proveedores y compara alternativas para el servicio con mayor aporte.'][p.n]
 if(p.n===1&&!/gasolina|di[eé]sel|combustible|generador|bencina/i.test(top.name))action='Revisa qué equipos o procesos originan las emisiones directas y verifica su mantenimiento.'
 if(p.n===3&&/transporte|viaje|flete/i.test(top.name))action='Compara los kilómetros y la carga por viaje. Revisa si puedes consolidar traslados o evitar viajes vacíos.'
 return {parts,total,reading:'La mayor fuente es '+(p.items.length===1?top.name:scopeTitles[p.n])+', con el '+p.label+' del total.',action:'Empieza por «'+top.name+'» en '+top.site+'. '+action}
}
function carbonMonths(){
 const yr=period.slice(0,4)
 return months.map((name,i)=>{
 const key=yr+'-'+String(i+1).padStart(2,'0'),rr=atPeriod(key).filter(x=>x.scope)
 return {key,name,value:rr.length?sum(rr,co2):null}
 })
}
function monthChart(){
 const list=carbonMonths(),max=Math.max(...list.map(x=>x.value||0)),n=list.filter(x=>x.value!==null).length
 return `<section class="panel"><div class="line"><h2>Evolución mensual · ${period.slice(0,4)}</h2>${period.length>4?btn('Ver año completo','carbonPeriod(-1)','','ghost'):''}</div>
 <p>${!n?'No hay datos este año.':n===1?'Hay un solo mes con datos. Aún no se puede establecer una tendencia.':'Selecciona un mes con registros para ver su detalle.'} ${max?'La columna más alta equivale a '+num(max)+' tCO₂e.':''} El guion indica que faltan registros.</p>
 <div class="monthPlot">${list.map(({key,name,value},i)=>`<button type="button" onclick="carbonPeriod(${i})" ${value==null?'disabled':''} aria-pressed="${period===key}" title="${name} · ${value==null?'Sin registros':num(value)+' tCO₂e'}"><span>${value==null?'—':num(value)}</span><span class="monthWell"><i style="height:${max?100*value/max:0}%"></i></span><b>${name}</b></button>`).join('')}</div></section>`
}
function carbonPeriod(i){
 period=i<0?period.slice(0,4):carbonMonths()[i].key
 scopeView=0;render();scrollTo(0,0)
}
function carbonStatus(total,has){
 const g=assessment().carbonGoals?.[period]
 if(!(g?.base>0))return {label:'Sin meta definida',note:'Define cuánto quieres reducir para evaluar el resultado.'}
 if(!has)return {label:'Sin mediciones',note:'Faltan consumos para comparar con la meta.'}
 const limit=g.base*(1-g.reduction/100),delta=limit-total,near=Math.abs(delta)<=1e-10
 return {label:near?'En el límite':delta<0?'Por encima del límite':'Dentro del límite hasta ahora',note:'Máximo para '+period+' · '+num(limit)+' tCO₂e. '+(near?'Se alcanzó el máximo previsto.':(delta<0?'Exceso de ':'Margen de ')+num(Math.abs(delta))+' tCO₂e.') }
}
function footprint(){
 const rr=carbon(),{parts,total,reading,action}=carbonDiagnostic(rr)
 const status=carbonStatus(total,rr.length),g=assessment().carbonGoals?.[period]
 const visible=parts.filter(p=>scopeOn(p.n)||p.items.length)
 if(!visible.some(p=>p.n===scopeView))scopeView=0
 const shown=rr.filter(r=>!scopeView||r.scope===scopeView)
 return `<div class="line ccTools"><div class="row">${btn('Comparar','carbonAnalysis()','chart-no-axes-combined')}${btn(assessment().carbonGoals?.[period]?'Editar meta':'Definir meta','carbonGoal()','target')}</div>${btn('Configurar','carbonConfig()','settings')}</div>
 <section class="panel ccSummary">
 <div class="ccTotal"><small>Emisiones registradas · ${period}</small><strong>${rr.length?num(total):'Sin datos'}</strong><span>Toneladas de CO₂ equivalente</span>
 <div class="carbonLimit"><b>${status.label}</b><p>${status.note}</p>${g?creditView(g):''}</div></div>
 <div class="ccLedger"><h2>¿Qué suma el total?</h2>
 <div class="ccSumRow ccSumTitle"><span>Fuente</span><span>Toneladas CO₂e</span><span>Del total</span></div>
 ${visible.sort((a,b)=>b.amount-a.amount).map(({n,items,amount,label})=>`<button class="ccSumRow" onclick="scopeView=${n};render();document.getElementById('activities').scrollIntoView({block:'center'})"><span>${esc(items.length===1?items[0].name:scopeTitles[n])}<small>Alcance ${n} · ${items.length===1?num(items[0].value)+' '+esc(items[0].unit):items.length+' actividades'} ${scopeOn(n)?'':'· Desactivado'}</small></span><b>${items.length?num(amount):'Sin datos'}</b><span>${items.length?esc(label):'—'}</span></button>`).join('')}
 <div class="ccSumRow ccSumTotal"><b>Total registrado</b><b>${rr.length?num(total):'—'}</b><b>${total?'100 %':'—'}</b></div>
 <p>${rr.length?btn('Ver cálculo del total','showCarbonSum()','list-checks','ghost'):'Agrega una actividad para calcular el total.'}</p>
 </div></section>
 <section class="panel carbonAdvice"><div><h3>Diagnóstico automático</h3><p>${esc(reading)} ${carbonRead()}</p></div><div><h3>Acción recomendada</h3><p>${esc(action)}</p></div>
 ${g?.amount>0&&rr.length?`<p>Intensidad · ${num(total/g.amount)} tCO₂e por ${esc(g.kind==='otra'?g.custom:g.kind)}</p>`:''}</section>
 <section class="panel" id="activities"><div class="line"><h2>Actividades · ${shown.length}</h2><div class="row"><select aria-label="Filtrar actividades" onchange="scopeView=+this.value;render()">${opts([[0,scopeTitles[0]],...scopeOptions().filter(([n])=>scopeOn(n)||rr.some(x=>x.scope===n))],scopeView)}</select>${btn('Registrar actividad','record(null,true)','plus','primary')}</div></div>
 ${shown.length?table('Fecha|Actividad|Contrato|Consumo|Emisiones|Autoría|Acciones',shown.slice().sort((a,b)=>b.date.localeCompare(a.date)).map(r=>{
 const i=a.rows.indexOf(r)
 return `<tr><td>${esc(r.date)}</td><td class="wrap"><b>${esc(r.name)}</b><small>Alcance ${r.scope}${r.subcategory?' · '+esc(r.category):''}</small></td><td>${esc(r.site)}</td><td>${num(r.value)} ${esc(r.unit)}</td><td>${num(co2(r))} tCO₂e</td><td class="wrap">${creditView(r)}</td><td>${btn('Detalle','carbonDetail('+i+')','','ghost')}${btn('','record('+i+')','pencil','ghost')}${btn('','dropRow('+i+')','trash','ghost danger')}</td></tr>`
 })):'<p>Sin actividades para esta selección. Usa Registrar actividad para comenzar.</p>'}
 <details class="ccDetails"><summary>¿Cómo se calcula?</summary><p>Multiplicamos el consumo por el factor en kilogramos de CO₂ equivalente por unidad y dividimos por 1.000 para obtener toneladas. Los tres alcances siguen la clasificación del GHG Protocol. ${a.demo?'Los factores de ejemplo son simulados.':''}</p></details></section>${monthChart()}`
}
function showCarbonSum(){
 const rr=carbon().slice().sort((a,b)=>co2(b)-co2(a)),v=sum(rr,co2)
 const precise=n=>n.toLocaleString('es-CL',{maximumFractionDigits:9})
 showPanel('Cómo se calculó el total',`<p>${esc(a.name)} · ${esc(scopeName())} · ${esc(period)}</p>
 <p>Cada consumo se multiplica por su factor para obtener kilos de CO₂ equivalente. Al dividir los kilos por 1.000 se obtienen toneladas.</p>
 ${table('Actividad|Consumo|Factor (kg por unidad)|Kilos CO₂e|Toneladas CO₂e',rr.map(r=>`<tr><td class="wrap">${esc(r.name)}<small> · ${esc(r.date)}</small></td><td>${precise(r.value)} ${esc(r.unit)}</td><td>${precise(r.factor)}</td><td>${precise(r.value*r.factor)}</td><td>${precise(co2(r))}</td></tr>`))}
 <p class="ccCalc">${rr.length<=6?rr.map(r=>precise(co2(r))).join(' + ')+' = ':'Suma de '+rr.length+' actividades · '}${precise(v)} tCO₂e</p>
 <p>El panel muestra ${num(v)} tCO₂e. Se suman los valores antes de redondearlos a cuatro decimales.${a.demo?' Esta empresa contiene datos de demostración.':''}</p>`)
}
