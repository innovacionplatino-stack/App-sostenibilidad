'use strict'
// A4 vector report. Fonts use PDF WinAnsiEncoding. All data stays in the browser.
function fullPDF(brief=false,view=null){
 const pages=[],ink='0.07 0.19 0.21',green='0 0.42 0.34',light='0.91 0.95 0.94',grey='0.29 0.39 0.41',amber='0.65 0.31 0.08'

 let y=0,pageTitle=''
 const cmd=s=>pages[pages.length-1]+=s+'\n'
 const ansi=s=>String(s??'').replaceAll('•','·').replaceAll('≤','<=').replaceAll('≥','>=').replaceAll('₂','2').replaceAll('→','->').replace(/[–—]/g,'-').replace(/[^\x20-\x7e\xa0-\xff]/g,'?')
 function textAt(x,top,s,size=10,bold=false,c=ink){
 const hex=Array.from(ansi(s),ch=>ch.charCodeAt(0).toString(16).padStart(2,'0')).join('')
 cmd(`BT /${bold?'B':'R'} ${size} Tf ${c} rg ${x} ${842-top} Td <${hex}> Tj ET`)
 }
 function rect(x,y,w,h,c){cmd(`${c} rg ${x} ${842-y-h} ${w} ${h} re f`)}
 const widths=[[278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,278,333,556,556,556,556,260,556,333,737,370,556,584,333,737,333,400,584,333,333,333,556,537,278,333,333,365,556,834,834,834,611,667,667,667,667,667,667,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,556,556,556,556,556,556,889,500,556,556,556,556,278,278,278,278,556,556,556,556,556,556,556,584,611,556,556,556,556,500,556,500],[278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,278,333,556,556,556,556,280,556,333,737,370,556,584,333,737,333,400,584,333,333,333,611,556,278,333,333,365,556,834,834,834,611,722,722,722,722,722,722,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,556,556,556,556,556,556,889,556,556,556,556,556,278,278,278,278,611,611,611,611,611,611,611,584,611,611,611,611,611,556,611,556]]

 const white='1 1 1',mint='0.51 0.91 0.76',soft='0.965 0.978 0.977',rule='0.84 0.89 0.89',navy='0.045 0.20 0.21'

 const content=[],sections=[],links=[],pageLabel=()=>String(pages.length).padStart(2,'0')
 const width=(s,z,b)=>Array.from(ansi(s)).reduce((sum,c)=>sum+(widths[+!!b][c.charCodeAt(0)-32]||560),0)*z/1000
 function wrap(s,w,z=10,b=false){
 const out=[];let v=''
 for(const word of ansi(s).trim().split(/\s+/)){
 if(v&&width(v+' '+word,z,b)>w){out.push(v);v=''}
 if(v)v+=' '
 for(const ch of word){if(width(v+ch,z,b)>w){out.push(v);v=''}v+=ch}
 }
 return out.concat(v)
 }
 function fit(x,top,s,w,z,b,c){textAt(x,top,s,Math.min(z,z*w/Math.max(1,width(s,z,b))),b,c)}
 function right(x,y,s,z=9,b=false,c=grey){textAt(x-width(s,z,b),y,s,z,b,c)}
 function logo(x,t,scale,c){
 cmd(`q ${scale} 0 0 ${scale} ${x} ${842-t} cm ${c} rg 0 0 m 0 10 l 13 23 l 13 13 l h f 0 -5 m 28 23 l 28 13 l 10 -5 l h f 16 -5 m 28 7 l 28 -5 l h f Q`)
 }
 function head(title,k,again=false){
 pages.push('');pageTitle=title;sections.push(k)
 if(!again)content.push([title,pageLabel()])
 logo(40,39,.62,green);textAt(65,41,'ESG 4000',12,true,navy)
 right(555,40,brief?'RESUMEN EJECUTIVO':'INFORME DE SOSTENIBILIDAD',8,true,green)
 rect(40,56,515,1,rule)
 textAt(40,93,k,20,true,green);fit(84,93,title+(again?'  /  continuación':''),470,21,true,ink)
 y=121
 }
 function next(){head(pageTitle,sections.at(-1),true)}
 function room(n){if(y+n>777)next()}
 function para(s,z=10,c=grey,b=false){
 const lines=wrap(s,509,z,b);room(Math.min(644,lines.length*(z+4)+8))
 for(const l of lines){room(z+4);textAt(40,y,l,z,b,c);y+=z+4}
 y+=6
 }
 function title(s){room(85);y+=10;textAt(40,y,s,13,true,navy);y+=22}
 function tablePDF(names,ws,rows,z=9){
 if(!rows.length)return
 function header(){
 rect(40,y-11,515,23,navy);let x=40
 names.forEach((n,i)=>{fit(x+7,y+4,n,ws[i]-12,8,true,white);x+=ws[i]})
 y+=23
 }
 let first=true
 rows.forEach((data,j)=>{
 const cells=data.map((s,i)=>wrap(s,ws[i]-15,z,!i)),h=(names[0]==='Código'&&names[1]==='Componente'&&names.length===6?8:12)+Math.max(...cells.map(a=>a.length))*(z+3)
 if(y+h+(first?23:0)>778){next();first=true}
 if(first){header();first=false}
 rect(40,y-11,515,h,j%2?white:soft)
 let x=40
 cells.forEach((lines,i)=>{
 lines.forEach((l,n)=>textAt(x+7,y+3+n*(z+3),l,z,!i,i?ink:green));x+=ws[i]
 })
 y+=h;rect(40,y-11,515,.55,rule)
 })
 y+=14
 }
 function tiles(groups){
 room(85);const w=515/groups.length
 groups.forEach(([h,v,desc],i)=>{
 const x=40+w*i
 rect(x,y-10,w-4,74,i?soft:navy)
 textAt(x+11,y+6,h,8,true,i?green:mint)
 fit(x+11,y+32,v,w-24,19,true,i?navy:white)
 fit(x+11,y+51,desc,w-24,8,false,i?grey:white)
 });y+=91
 }
 if(view){
 const {data:d,year:v,ref,stamp}=view
 const fmt=n=>n==null?'Sin datos':n.toLocaleString('es-CL',{maximumSignificantDigits:6})
 const total=v.emissions.some(n=>n!=null)?v.emissions.reduce((s,n)=>s+(n||0),0):null
 const measured=v.metrics.filter(m=>m.value!=null)
 const meets=m=>m.dir==='≥'?m.value>=m.goal:m.value<=m.goal
 head('Resultados de sostenibilidad','01')
 para(d.company+(d.demo?' · Datos de demostración':''),16,green,true)
 para('Mediciones · '+(v.year||'Sin registros anuales')+'     /     '+(d.limited?'Contratos asignados · '+(d.contracts.join(', ')||'Ninguno activo'):'Todos los contratos'))
 para('Generado por '+[d.login,...d.person,d.role].join(' · ')+'     /     '+stamp+' (Chile)',9)
 y+=7
 tiles([['INDICADORES',measured.length+' de '+v.metrics.length,'Con medición'],['EN META',measured.length?measured.filter(meets).length+' de '+measured.length:'Sin datos','De los medidos'],['EMISIONES',fmt(total),'Toneladas de CO2 equivalente']])
 title('Evaluación ESG 4000 y plan de mejora')
 para('El avance corresponde a las preguntas respondidas en la evaluación actual. El año seleccionado solo se aplica a las mediciones.',9)
 if(!d.reviews.length)para('Sin evaluaciones activas en los contratos asignados.')
 tablePDF(['Ámbito','Sector','Respondidas','Acciones cerradas'],[185,100,105,125],d.reviews.map(x=>[x.label,x.sector,x.answered+' de '+x.total,x.actions?x.finished+' de '+x.actions:'Sin acciones']))
 title('Indicadores y metas')
 if(!v.metrics.length)para('Aún no hay indicadores configurados.')
 tablePDF(['Indicador','Dimensión','Resultado','Meta','Estado'],[146,88,94,94,93],v.metrics.map(m=>[m.name,m.dim,m.value==null?'Sin datos':fmt(m.value)+' '+m.unit,m.dir+' '+fmt(m.goal)+' '+m.unit,m.value==null?'Sin medición':meets(m)?'En meta':'Fuera de meta']),8.5)
 title('Huella de carbono')
 if(total==null)para('No hay actividades de emisión registradas para este período.')
 else tablePDF(['Origen','Emisiones (tCO2e)'],[340,175],['Fuentes propias','Energía comprada','Otras emisiones indirectas'].map((s,i)=>[s,fmt(v.emissions[i])]))
 para('Resultados del ámbito autorizado. Las cargas del equipo se incluyen después de su aprobación. Uso informativo, sin certificación externa.',9)
 for(let i=0;i<pages.length;i++){
 const rest=pages.splice(i+1)
 rect(40,796,515,.7,rule);textAt(40,815,'ESG 4000   /   '+ref,8.5,false,grey)
 right(555,815,pageLabel()+' de '+(pages.length+rest.length),8.5,true,green)
 pages.push(...rest)
 }
 }else{

 const e=evaluate(assessment()),list=jobs(e),prop=suggest(),r=carbon(),total=sum(r,co2),date=d=>d?d.split('-').reverse().join('/'):'-',label=profile(assessment())
 // Cover and section directory
 pages.push('');sections.push('')
 rect(0,0,595,842,navy);logo(44,66,1,mint);textAt(85,68,'ESG 4000',21,true,white)
 right(550,65,brief?'RESUMEN EJECUTIVO':'PERÍODO  /  '+period,9,true,mint)
 rect(44,107,507,.55,'0.26 0.47 0.47')
 textAt(42,207,brief?'Resumen de':'Informe de',43,true,white)
 textAt(42,259,'sostenibilidad',46,true,white)
 fit(44,308,a.name,500,23,false,mint)
 fit(44,342,scopeName()+'    /    Perfil '+label+'    /    '+period,505,12,false,white)
 for(let j=0;j<44;j++){
 const y0=204+j*4
 cmd(`${j%7===0?'0.36 0.79 0.67':'0.15 0.47 0.44'} RG ${j%7===0?1.15:0.52} w -5 ${y0} m 180 ${y0+130-j*4} 305 ${y0-146+j*2} 470 ${y0+20+j*1.5} c 530 ${y0+80+j} 555 ${y0+72+j} 605 ${y0+58+j} c S`)
 }
 textAt(44,719,'FECHA DE EMISIÓN',8,true,mint);textAt(44,742,date(today()),14,true,white)
 textAt(255,719,'METODOLOGÍA',8,true,mint);textAt(255,742,edition,14,true,white)
 rect(44,772,507,.55,'0.26 0.47 0.47')
 textAt(44,800,a.demo?'EMPRESA DE DEMOSTRACIÓN   /   DATOS SIMULADOS':'USO INTERNO   /   DOCUMENTO DE GESTIÓN',9,true,white)
 head('Síntesis ejecutiva','01')
 const measured=a.metrics.filter(m=>value(m)!=null),ok=measured.filter(m=>meets(m,value(m))).length
 tiles([['MADUREZ',e.index==null?'Sin índice':fixed(e.index)+' / 5',e.ready?'Categoría '+e.status:'Evaluación incompleta'],['CRITERIOS RESUELTOS',(e.items.length-e.pending)+' de '+e.items.length,e.blocked+' controles críticos pendientes'],['EMISIONES',r.length?num(total):'Sin datos','Toneladas de CO2 equivalente']])
 title('Lectura de los resultados')
 para(e.items.every(x=>!x.raw)?'El cuestionario aún no tiene respuestas. No es posible calificar la madurez de la empresa ni comparar sus dimensiones. El primer paso es documentar los controles críticos.':conclusion(e).join(' '),11,ink)
 para(measured.length?ok+' de '+measured.length+' indicadores medidos cumplen su meta. Hay '+(a.metrics.length-measured.length)+' indicadores sin medición.':'Los '+a.metrics.length+' indicadores tienen metas definidas y aún no registran mediciones en el período. No se puede determinar su cumplimiento.',10)
 title('Prioridades de gestión')
 const late=list.filter(j=>j.status==='Vencida').length,closed=list.filter(j=>j.status==='Cerrada').length
 para(list.length?list.length+' acciones registradas, '+closed+' cerradas y '+late+' vencidas. '+(late?'Revisa los plazos vencidos con los responsables.':'Confirma las fechas y registra cada avance con su evidencia.'):'Todavía no hay acciones registradas. Revisa las propuestas antes de asignar responsables.')
 if(prop.length)para('Hay '+prop.length+' acciones sugeridas que requieren aprobación. Se presentan por separado del plan vigente.')

 title('Índice de secciones')
 para('Las mediciones corresponden a '+period+'. El diagnóstico refleja la evaluación vigente al '+date(today())+'. El índice es de uso interno y no constituye una certificación externa.',9)
 const indexY=y
 head('Indicadores y emisiones','02')
 para('Los resultados operativos se comparan con las metas del período. Un valor sin medición queda fuera del cálculo de cumplimiento.')
 tablePDF(['Indicador','Resultado','Meta','Estado'],[185,86,108,136],a.metrics.map(m=>[m.name+' · '+m.dim,value(m)==null?'Sin datos':num(value(m))+' '+m.unit,(m.dir==='≤'?'Máx. ':'Mín. ')+num(m.goal)+' '+m.unit,value(m)==null?'Sin medición':targetText(m)]))
 title('Huella de carbono')
 const insight=carbonDiagnostic(r)
 para('Diagnóstico · '+insight.reading,10,ink,true)
 para('Acción recomendada · '+insight.action)
 para(carbonStatus(total,r.length).label+' · '+(carbonGoalText()||carbonStatus(total,r.length).note))
 para((r.length?'Emisiones registradas: '+num(total)+' tCO2e. ':'')+carbonRead())
 tablePDF(['Fuente','Alcance','Toneladas CO2e','Del total'],[246,62,113,94],[
 ...insight.parts.slice().sort((a,b)=>b.amount-a.amount).map(p=>[p.items.length===1?p.items[0].name:scopeTitles[p.n],String(p.n),p.items.length?num(p.amount):'Sin registros',p.items.length?p.label:'-']),
 ['Total registrado','',r.length?num(total):'-',total?'100 %':'-']])
 para('Los porcentajes muestran la participación de cada fuente en el total registrado. Un alcance sin registros no equivale a cero emisiones.',9)
 const series=carbonMonths(),peak=Math.max(...series.map(x=>x.value||0))
 if(peak){
 room(205);title('Evolución mensual · '+period.slice(0,4))
 para('Emisiones en tCO2e. Un guion indica un mes sin registros.',9)
 series.forEach(({name,value},i)=>{
 const x=40+i*43,h=85*value/peak
 rect(x+6,y+5,27,85,soft)
 if(value)rect(x+6,y+90-h,27,h,green)
 fit(x,y+105,name,39,9,true,ink)
 fit(x,y+119,value==null?'-':num(value),39,8,false,grey)
 })
 y+=143
 }
 if(!brief&&r.length){
 title('Actividades y factores de emisión')
 tablePDF(['Fecha','Contrato y actividad','Consumo','Factor (kg/unidad)','tCO2e'],[73,145,95,130,72],r.map(x=>[date(x.date),x.site+' · '+(x.subcategory?x.category+' / ':'')+x.name+' · '+x.ref,num(x.value)+' '+x.unit,num(x.factor)+' · '+x.source,num(co2(x))]),8.5)
 para('Cálculo en toneladas de CO2 equivalente: consumo por factor de emisión en kg de CO2 equivalente por unidad, dividido por 1.000.',9)
 }


 head('Diagnóstico de madurez','03')
 para('Cada dimensión tiene el mismo peso. La cobertura cuenta componentes con al menos una respuesta puntuable. El puntaje describe solo la parte evaluada.')
 tablePDF(['Dimensión','Cobertura','Puntaje','Interpretación'],[101,75,68,271],e.axes.map(d=>[d.d,d.rated+' de '+d.n,d.score==null?'Sin datos':fixed(d.score)+' / 5',interpretation(d)]))
 if(e.axes.some(d=>d.score!=null)){
 room(115)
 for(const d of e.axes){
 textAt(40,y,d.d,9,true);rect(139,y-7,354,8,light)
 if(d.score!=null)rect(139,y-7,354*d.score/5,8,d.score<3?amber:green)
 rect(351,y-9,1,12,ink);right(555,y,fixed(d.score)+' / 5',9,true);y+=22
 }
 para('La marca indica el nivel 3 de 5. Un puntaje inferior requiere atención.',9)
 }
 title('Controles críticos')
 para('Cada control necesita una respuesta de al menos 3 sobre 5 y evidencia aceptada. Si queda uno pendiente, la evaluación permanece sin categoría.')
 tablePDF(['Código','Requisito','Estado'],[62,324,129],e.items.filter(x=>x.key).map(x=>[x.id,x.q[2],x.blocked?x.issue:'Conforme']))
 title('Evolución')
 const hist=timeline()
 if(hist.length<2)para('Se necesitan al menos dos resultados del mismo perfil y versión para establecer una tendencia.')
 else tablePDF(['Fecha','Corte comparable','Índice'],[100,320,95],hist.map(([d,v,n])=>[date(d),n,fixed(v)+' / 5']))
 if(e.index!=null)para('El índice de '+fixed(e.index)+' sobre 5 equivale a '+fixed((e.index-1)*25)+' sobre 100. Esta conversión no mide el porcentaje de metas cumplidas.')
 function schedule(tasks,proposed){
 head(proposed?'Propuesta de mejora':'Plan de mejora vigente',proposed?'05':'04')
 if(!tasks.length){para(proposed?'No hay propuestas adicionales para este perfil.':'No hay acciones guardadas.');return}
 tasks=tasks.slice().sort((a,b)=>a.start.localeCompare(b.start))
 para(proposed?'Pendiente de aprobación. Las fechas y los responsables son sugeridos. Estas acciones no forman parte de los compromisos registrados.':'El calendario recoge las acciones registradas. Cada columna representa una semana completa, de lunes a domingo. El avance corresponde al último registro.')
 const {start,end,count}=weeksOf(tasks)
 const codeOf=(t,i)=>t.id?.startsWith('P')?t.id:'A'+String(i+1).padStart(2,'0')
 if(count<=104)for(let off=0;off<count;off+=8){
 const n=Math.min(8,count-off),w=292/n,mon=addDays(start,off*7),sun=addDays(mon,n*7-1)
 let header=true
 for(const [i,t] of tasks.entries()){
 if(t.due<mon||t.start>sun)continue
 const lines=wrap(t.task.replace('Levantar antecedentes y evaluar ',''),168,9,true)
 const h=Math.max(39,lines.length*12+16)
 if(y+h+(header?77:0)>770){next();header=true}
 if(header){
 title('Carta Gantt    /    '+date(mon)+' al '+date(sun))
 rect(40,y-10,515,36,navy);textAt(48,y+11,'Acción',9,true,white);right(256,y+11,'Avance',8,true,white)
 for(let k=0;k<n;k++){
 const x=263+k*w
 fit(x+4,y+4,'Sem. '+(k+1+off),w-7,8.5,true,white)
 fit(x+4,y+17,shortDay(addDays(mon,7*k)),w-7,8,false,mint)
 }
 y+=36;header=false
 }
 rect(40,y-10,515,h,i%2?white:soft)
 textAt(47,y+h/2-7,codeOf(t,i),8,true,green)
 lines.forEach((l,j)=>textAt(80,y+5+j*12,l,9,true))
 right(256,y+h/2-7,t.progress+'%',8.5,true,ink)
 for(let k=0;k<n;k++)rect(263+w*k,y-10,.6,h,rule)
 const x=263+w*Math.max(0,days(mon,t.start)/7),rightEdge=263+w*Math.min(n,(days(mon,t.due)+1)/7)
 rect(x+1,y+h/2-17,Math.max(1,rightEdge-x-2),14,proposed?'0.89 0.70 0.37':'0.51 0.81 0.76')
 rect(x+1,y+h/2-17,Math.max(0,rightEdge-x-2)*t.progress/100,14,green)
 y+=h;rect(40,y-10,515,.6,rule)
 }
 y+=15
 }
 title('Fechas y responsables')
 tablePDF(['Código','Inicio','Término','Responsable','Prioridad','Estado'],[54,73,73,137,70,108],tasks.map((t,i)=>[codeOf(t,i),date(t.start),date(t.due),t.owner,t.priority,proposed?'Propuesta':t.status]),8.5)
 if(!proposed)para('El avance previsto supone una distribución uniforme del trabajo en días corridos. El avance real es el porcentaje informado por el responsable.',9)
 if(brief)return
 if(y>430)next()
 title(proposed?'Fundamento de las propuestas':'Objetivos y seguimiento')
 if(proposed&&tasks.every(v=>v.group===tasks[0].group))para(tasks[0].group,9)
 for(const [i,t] of tasks.entries()){
 const notes=[['Plan',t.group],['Motivo',t.reason],['Requisito',t.objective],['Objetivo',t.target],['Recursos',t.resources],['Siguiente paso',t.next],['Evidencia',t.close]].filter(z=>z[1])
 if(proposed&&tasks.every(v=>v.group===tasks[0].group))notes.shift()
 if(!proposed)notes.push(['Avance','Real '+t.progress+' %   /   Previsto '+t.expected+' %   /   Diferencia '+(t.progress-t.expected)+' puntos porcentuales'])
 procedureSteps(t).forEach((line,i)=>notes.push(['Paso '+(i+1),line]))
 const body=notes.map(([k,v])=>[k,wrap(v,403,9)])
 const name=wrap(t.task,454,10,true)
 const height=38+name.length*12+body.reduce((s,z)=>s+z[1].length*12+4,0)
 room(height)
 rect(40,y-10,515,name.length*12+13,light)
 textAt(48,y+5,codeOf(t,i),9,true,green)
 name.forEach((l,j)=>textAt(91,y+5+j*12,l,10,true))
 y+=name.length*12+19
 for(const [k,lines] of body){room(16+12*lines.length);textAt(48,y,k,8.5,true,grey);for(const l of lines){textAt(143,y,l,9);y+=12}y+=4}
 y+=8
 }
 const logs=tasks.flatMap((t,i)=>(t.logs||[]).map(l=>[codeOf(t,i),date(l.date),l.state+' · '+l.progress+' %',l.owner+' · '+date(l.start)+' al '+date(l.due),[l.note,l.next,l.close].filter(Boolean).join(' · ')]))
 if(logs.length){title('Historial de avances');tablePDF(['Código','Registro','Estado','Responsable y plazo','Observaciones'],[50,70,92,142,161],logs,8.5)}
 }
 schedule(list,false)
 if(prop.length)schedule(prop,true)
 head('Guía de la norma ESG 4000','06')
 para('ESG 4000 es un marco propio de evaluación. Define las prácticas que se revisan, cómo se acredita su cumplimiento y qué condiciones permiten asignar una categoría interna.')
 const dom=document.createElement('div');dom.innerHTML=methodNote()
 for(const el of dom.querySelectorAll('h3,p'))el.tagName==='H3'?title(el.textContent):para(el.textContent)
 if(!brief){
 head('Indicadores y componentes','A')
 tablePDF(['Indicador','Definición','Cálculo','Responsable'],[118,225,74,98],a.metrics.map(m=>[m.name,meaning(m),m.agg,m.owner||'Sin asignar']),8.5)
 title('Componentes del perfil')
 tablePDF(['Código','Componente','Dimensión','Con puntaje','Pendientes','Nota'],[47,215,78,66,62,47],e.groups.map(g=>[g.c,g.t,g.d,g.valid+' de '+g.n,g.pending,fixed(g.score)]),8.5)
 head('Matriz de evaluación','B')
 para('Perfil '+label+' · '+e.items.length+' criterios. Las referencias identifican las evidencias revisadas. Los archivos de evidencia se conservan por separado.')
 tablePDF(['Código','Requisito','Respuesta','Revisión'],[58,265,79,113],e.items.map(x=>[x.id+' / '+x.c,x.q[2],(x.raw||'Pendiente')+(x.score!=null?' · '+fixed(x.score)+'/5':''),[x.excluded?'Excluido':x.issue||'Conforme',x.proof?.state,x.proof?.ref,x.proof?.who,x.proof?.date].filter(Boolean).join(' · ')]),8.5)
 const other=bank.filter(q=>q[4]!=='General'&&q[4]!==label)
 if(other.length){
 head('Criterios de otros sectores','C')
 para('Material de consulta. Estos '+other.length+' criterios quedan fuera del cálculo del perfil '+label+'.')
 for(const sector of new Set(other.map(q=>q[4]))){
 title(sector)
 tablePDF(['Código','Componente','Pregunta','Escala'],[50,131,261,73],other.filter(q=>q[4]===sector).map(q=>[q[0],q[1]+' · '+q[5],q[2],q[3]]),8.5)
 }
 }
 }
 const all=pages.splice(2)
 y=indexY
 content.forEach(([s,p],i)=>{
 let x=40+263*Math.floor(i/5),top=y+27*(i%5)
 links.push('<< /Type /Annot /Subtype /Link /Rect ['+x+' '+(832-top)+' '+(x+247)+' '+(853-top)+'] /Border [0 0 0] /Dest ['+(5+2*(Number(p)-1))+' 0 R /Fit] >>')
 rect(x,top-11,247,.6,rule);textAt(x,top+5,s,9.5,true,navy);right(x+244,top+5,p,9,true,green)
 })
 pages.push(...all)
 for(let i=1;i<pages.length;i++){
 const rest=pages.splice(i+1)
 rect(40,796,515,.7,rule);fit(40,815,a.name+'   /   '+scopeName(),268,8.5,false,grey)
 right(555,815,(a.demo?'Datos simulados   /   ':'')+date(today())+'      '+pageLabel()+' de '+(pages.length+rest.length),8.5,true,grey)
 pages.push(...rest)
 }

 }
 const objects=['','<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Count '+pages.length+' /Kids ['+pages.map((_,i)=>(5+i*2)+' 0 R').join(' ')+'] >>',...['Helvetica','Helvetica-Bold'].map(f=>'<< /Type /Font /Subtype /Type1 /BaseFont /'+f+' /Encoding /WinAnsiEncoding >>')]
 pages.forEach((s,i)=>objects.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /R 3 0 R /B 4 0 R >> >> '+(i===1?'/Annots ['+links.join(' ')+'] ':'')+'/Contents '+(6+2*i)+' 0 R >>','<< /Length '+s.length+' >>\nstream\n'+s+'endstream'))
 let pdf='%PDF-1.4\n',xref='0000000000 65535 f \n'
 for(let i=1;i<objects.length;i++){xref+=String(pdf.length).padStart(10,'0')+' 00000 n \n';pdf+=i+' 0 obj\n'+objects[i]+'\nendobj\n'}
 const offset=pdf.length
 pdf+='xref\n0 '+objects.length+'\n'+xref+'trailer\n<< /Size '+objects.length+' /Root 1 0 R >>\nstartxref\n'+offset+'\n%%EOF\n'
 if(view)return pdf
 download((brief?'Resumen-ESG4000-':'ESG4000-')+(a.name+'-'+scopeName()).replace(/[^\w-]+/g,'-')+'-'+period+'.pdf',pdf,'application/pdf')
}

