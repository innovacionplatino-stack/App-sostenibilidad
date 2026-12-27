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
 form(old?'Editar actividad':'Registrar actividad',
 field('¿Qué consumiste o contrataste?','pick',old?'keep':'',[...(old?[['keep',r.name+' · registro original']]:[['','Selecciona una actividad']]),...allowed.map(x=>[x.id,catLabel(x,all)]),['other','Otra actividad…']],true,'onchange="carbonPick()"')+
 '<div id="carbonInputs" class="wide"></div>'+
 field('Fecha','date',r.date||start,'date',false,'min="1900-01-01" max="2200-12-31"')+field('Contrato','site',r.site||site,a.sites)+
 field('Cantidad','value',r.value,'number',false,'min="0" oninput="carbonCalc()"')+field('Folio o referencia','ref',r.ref,'text',false,'placeholder="Ej. Factura 125"')+
 '<strong class="wide ccCalc" aria-live="polite" id="calc"></strong>',d=>{
 const cat=all.find(c=>c.id===d.pick),parent=all.find(c=>c.id===cat?.parent)
 const scope=cat?.scope||(d.pick==='keep'?r.scope:+d.scope)
 const name=cat?.name||(d.pick==='keep'?r.name:d.activity)
 const row={id:r.id||uid(),date:d.date,site:d.site,name,scope,value:+d.value,unit:d.unit,factor:+d.factor,source:d.source,ref:d.ref,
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
 form('Meta e intensidad',`<p class="wide">${esc(a.name)} · ${esc(scopeName())} · ${period}. Completa solo lo que necesites.${prev.length?' Como referencia, en '+prior(period)+' se registraron '+num(priorValue)+' tCO₂e.':''}</p>`+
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
 showPanel('Comparar emisiones',`<p>${esc(a.name)} · ${esc(scopeName())} · ${period}. Compara períodos con la misma cobertura de actividades.</p>
 <h3>Por categoría</h3>${carbonBars(cats.map(c=>[c,amount(rr.filter(r=>(r.category||r.name)===c))]))||'<p>Sin registros.</p>'}
 <details class="ccDetails" open><summary>Por mes · ${yr}</summary>${carbonBars(months.map((m,i)=>[m,perspective(a,site,yr+'-'+String(i+1).padStart(2,'0'))]))}</details>
 <details class="ccDetails"><summary>Por año</summary>${carbonBars(years.map(y=>[y,perspective(a,site,y)]))}</details>
 <details class="ccDetails"><summary>Todos los contratos de ${esc(a.name)} · ${period}</summary>${carbonBars(a.sites.map(s=>[s,perspective(a,s,period)]))}</details>
 <details class="ccDetails"><summary>Empresas completas · ${period}</summary>${carbonBars(data.orgs.map(o=>[o.name,perspective(o,'',period)]))}</details>`)
}
function footprint(){
 const rr=carbon(),v=sum(rr,co2),goal=carbonGoalText()
 const shown=rr.filter(r=>!scopeView||r.scope===scopeView)
 return `<div class="line ccTools"><div class="row">${btn('Comparar','carbonAnalysis()','chart-no-axes-combined')}${btn(goal?'Editar meta':'Definir meta','carbonGoal()','target')}</div>${btn('Configurar','carbonConfig()','settings')}</div>
 <section class="panel ccSummary">
 <div class="ccTotal"><small>Emisiones registradas · ${period}</small><strong>${rr.length?num(v):'Sin datos'}</strong><span>Toneladas de CO₂ equivalente</span><p>${carbonRead()}</p></div>
 <div><h2>¿De dónde vienen las emisiones?</h2>
 ${[1,2,3].filter(n=>scopeOn(n)||rr.some(x=>x.scope===n)).map(n=>{
 const part=rr.filter(x=>x.scope===n),amount=sum(part,co2)
 return `<button class="ccOrigin" onclick="scopeView=${n};render();document.getElementById('activities').scrollIntoView({block:'center'})"><span class="line"><b>${scopeTitles[n]}</b><b>${part.length?num(amount)+' tCO₂e':'Sin registros'}</b></span>${track(v?100*amount/v:0,colors[n-1])}<small>Alcance ${n} · ${scopeHelp[n]} ${scopeOn(n)?'':'Desactivado para nuevas actividades.'}</small></button>`
 }).join('')}</div></section>
 ${goal?`<section class="panel"><h2>Meta e intensidad</h2><p>${esc(goal)}</p></section>`:''}
 <section class="panel" id="activities"><div class="line"><h2>Actividades · ${shown.length}</h2><select aria-label="Filtrar actividades" onchange="scopeView=+this.value;render()">${opts([[0,scopeTitles[0]],...scopeOptions().filter(([n])=>scopeOn(n)||rr.some(x=>x.scope===n))],scopeView)}</select></div>
 ${shown.length?table('Fecha|Actividad|Contrato|Consumo|Emisiones|Acciones',shown.slice().sort((a,b)=>b.date.localeCompare(a.date)).map(r=>{
 const i=a.rows.indexOf(r)
 return `<tr><td>${esc(r.date)}</td><td class="wrap"><b>${esc(r.name)}</b><small>Alcance ${r.scope}${r.subcategory?' · '+esc(r.category):''}</small></td><td>${esc(r.site)}</td><td>${num(r.value)} ${esc(r.unit)}</td><td>${num(co2(r))} tCO₂e</td><td>${btn('Detalle','carbonDetail('+i+')','','ghost')}${btn('','record('+i+')','pencil','ghost')}${btn('','dropRow('+i+')','trash','ghost danger')}</td></tr>`
 })):'<p>Sin actividades para esta selección. Usa Registrar actividad para comenzar.</p>'}
 <details class="ccDetails"><summary>¿Cómo se calcula?</summary><p>Multiplicamos el consumo por el factor en kilogramos de CO₂ equivalente por unidad y dividimos por 1.000 para obtener toneladas. Los tres alcances siguen la clasificación del GHG Protocol. ${a.demo?'Los factores de ejemplo son simulados.':''}</p></details></section>`
}
function carbonDetail(i){
 const r=a.rows[i]
 showPanel(r.name,`<p>${esc(r.site)} · ${esc(r.date)} · Alcance ${r.scope}</p><h3>${num(r.value)} ${esc(r.unit)} × ${num(r.factor)} kg CO₂e/${esc(r.unit)} ÷ 1.000 = ${num(co2(r))} tCO₂e</h3><p>Fuente del factor · ${esc(r.source)}</p><p>Referencia · ${esc(r.ref)}</p>`)
}
