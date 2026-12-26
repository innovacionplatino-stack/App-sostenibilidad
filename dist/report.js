'use strict'
// A4 vector report. Fonts use PDF WinAnsiEncoding. All data stays in the browser.
function fullPDF(brief=false){
 const pages=[],ink='0.07 0.19 0.21',green='0 0.42 0.34',light='0.91 0.95 0.94',grey='0.29 0.39 0.41',amber='0.65 0.31 0.08'
 const ctx=document.createElement('canvas').getContext('2d')
 let y=0,pageTitle=''
 const cmd=s=>pages[pages.length-1]+=s+'\n'
 const ansi=s=>String(s??'').replaceAll('≤','<=').replaceAll('≥','>=').replaceAll('₂','2').replaceAll('→','->').replace(/[–—]/g,'-').replace(/[^\x20-\x7e\xa0-\xff]/g,'?')
 function textAt(x,top,s,size=10,bold=false,c=ink){
 const hex=Array.from(ansi(s),ch=>ch.charCodeAt(0).toString(16).padStart(2,'0')).join('')
 cmd(`BT /${bold?'B':'R'} ${size} Tf ${c} rg ${x} ${842-top} Td <${hex}> Tj ET`)
 }
 function rect(x,y,w,h,c){cmd(`${c} rg ${x} ${842-y-h} ${w} ${h} re f`)}
 function pageStart(title){
 pageTitle=title;pages.push('');rect(0,0,595,6,green)
 textAt(40,35,'ESG 4000   /   '+title,11,true,green);textAt(457,35,today()+'    /    '+pages.length,10,true)
 rect(40,799,515,1,light);textAt(40,818,a.name.slice(0,42)+'   /   '+scopeName().slice(0,44),9,false,grey)
 y=64
 }
 const room=n=>{if(y+n>786)pageStart(pageTitle)}
 function line(s,size=10,bold=false,c=ink){
 ctx.font=(bold?'bold ':'')+size+'px Arial'
 let chunk=''
 function emit(){room(size+5);textAt(40,y,chunk,size,bold,c);y+=size+5;chunk=''}
 for(const word of ansi(s).split(' ')){
 if(ctx.measureText(chunk+' '+word).width>503&&chunk)emit()
 if(chunk)chunk+=' '
 for(const char of word){if(ctx.measureText(chunk+char).width>508)emit();chunk+=char}
 }
 emit()
 }
 function heading(s){room(72);y+=9;line(s,15,true,green);y+=4}
 function bar(v,c=green,mark=null){
 room(22);rect(40,y-5,510,8,light);rect(40,y-5,510*Math.min(1,Math.max(0,v)),8,c)
 if(mark!=null)rect(40+510*mark,y-8,1.6,14,ink)
 y+=20
 }
 const e=evaluate(assessment()),list=jobs(e),prop=suggest()
 pageStart('01    Resumen ejecutivo')
 line('Informe de sostenibilidad',24,true);line(a.name,17,true,green)
 line(scopeName()+'   /   Perfil '+profile(assessment())+'   /   Mediciones '+period,11,true)
 line(edition+' · Evaluación vigente a la fecha de descarga. El período filtra solo las mediciones.',10,false,grey)
 if(a.demo)line('EMPRESA DE DEMOSTRACIÓN · Datos simulados',10,true,amber)
 heading('Madurez global   '+fixed(e.index)+' / 5   ·   '+(e.index==null?'Sin índice':fixed((e.index-1)*25)+' / 100'))
 for(const p of conclusion(e))line(p)
 heading('Desempeño y cobertura')
 for(const [i,d] of e.axes.entries()){
 room(100);line(d.d+'    '+fixed(d.score)+' / 5    ·    '+d.rated+' de '+d.n+' componentes con datos',12,true)
 line(subjects[i],10,false,grey);bar(d.score/5,d.score<3?amber:green,.6);line(interpretation(d));y+=6
 }
 line('La marca indica 3 sobre 5. Una cobertura parcial limita la interpretación.',9,false,grey)
 heading('Seguimiento')
 line((e.items.length-e.pending)+' de '+e.items.length+' criterios resueltos · '+e.excluded+' exclusiones justificadas.')
 line(list.length+' acciones registradas · '+list.filter(j=>j.status==='Vencida').length+' vencidas · '+list.filter(j=>j.status==='Cerrada').length+' cerradas.')
 line('Uso interno. El informe no acredita una certificación externa.',9,false,grey)
 pageStart('02    Indicadores y huella de carbono')
 heading('Metas operativas · '+period)
 line('La marca vertical indica la meta. Los porcentajes se comparan en puntos porcentuales.')
 for(const m of a.metrics){
 room(104);const v=value(m),max=Math.max(1,Math.abs(v||0),Math.abs(m.goal))*1.12
 line(m.name+'   /   '+m.dim+'   /   '+(m.owner||'Sin responsable'),12,true)
 line(meaning(m),10,false,grey)
 line(m.agg+'   '+num(v)+' '+m.unit+'     Meta '+m.dir+' '+num(m.goal)+' '+m.unit+'    ·    '+targetText(m))
 if(v!=null&&v>=0&&m.goal>=0)bar(v/max,meets(m,v)?green:amber,m.goal/max)
 y+=7
 }
 heading('Emisiones brutas · '+(carbon().length?num(sum(carbon(),co2)):'Sin datos')+' tCO₂e')
 line('Toneladas de CO₂ equivalente. Cada actividad se calcula como cantidad por factor en kg CO₂e dividido por 1.000.')
 line(carbonRead())
 ;['Directas de fuentes propias o controladas','Energía comprada','Otras indirectas de la cadena de valor'].forEach((s,i)=>{
 let r=carbon().filter(x=>x.scope===i+1);line('Alcance '+(i+1)+' · '+s+'   /   '+(r.length?num(sum(r,co2))+' tCO₂e':'Sin datos'))
 })
 if(!brief&&carbon().length){
 heading('Actividades y factores de emisión')
 for(const r of carbon()){
 room(48);line(r.date+' · '+r.site+' · '+r.name+' · Alcance '+r.scope+' · '+num(co2(r))+' tCO₂e',10,true)
 line(num(r.value)+' '+r.unit+' × '+num(r.factor)+' kgCO₂e por unidad · '+r.source+' · '+r.ref,9,false,grey)
 }
 }
 pageStart('03    Diagnóstico y evolución')
 heading('Cortes comparables · perfil y versión actuales')
 const trend=timeline()
 if(trend.length<2)line('Aún no hay dos resultados comparables para establecer una tendencia.')
 for(const [date,v,title] of trend){room(45);line(date+'   /   '+title+'   /   '+fixed(v)+' de 5');bar(v/5)}
 heading('Controles críticos')
 for(const x of e.items.filter(x=>x.key)){room(45);line(x.id+' · '+(x.blocked?x.issue:'Conforme')+' · '+x.q[2],10,false,x.blocked?amber:ink)}
 heading(brief?'Componentes con puntaje menor a 3':'Resultados por componente')
 for(const g of e.groups.filter(g=>!brief||g.score!=null&&g.score<3)){
 room(65);line(g.c+' · '+g.d+' · '+g.t,11,true)
 line(fixed(g.score)+' / 5   ·   '+level(g.score)+'   ·   '+g.valid+' puntuables de '+g.n+'   ·   '+g.pending+' por revisar')
 bar(g.score/5,g.score<3?amber:green,.6)
 }
 function schedule(tasks,title){
 heading(title)
 if(!tasks.length){line('Sin acciones en esta sección.');return}
 tasks=tasks.slice().sort((a,b)=>a.start.localeCompare(b.start))
 const {start:first,end:last,span,count}=weeksOf(tasks)
 line('Carta Gantt · Lunes a domingo · '+first+' al '+last+' · Azul indica el plazo y verde el avance registrado.',10,false,grey)
 for(const [i,t] of tasks.entries()){
 room(72);line(weekName(t,first)+' · '+t.task,10,true);line(t.start+' al '+t.due+'   /   '+t.progress+' %   /   '+t.owner)
 const left=40+510*days(first,t.start)/span,w=510*(days(t.start,t.due)+1)/span
 room(22);rect(40,y-6,510,10,light);rect(left,y-6,w,10,'0.59 0.76 0.87');rect(left,y-6,w*t.progress/100,10,green);for(let k=1;k<count&&count<=104;k++)rect(40+510*k/count,y-6,0.8,10,'1 1 1')
 y+=21
 }
 if(brief)return
 for(const [i,t] of tasks.entries()){
 room(120);line((i+1)+'. '+t.group+' · '+t.task,12,true,green)
 line([t.id?.startsWith('P')?t.id:'',t.status||'Propuesta pendiente de aprobación',t.priority,t.owner,t.reason].filter(Boolean).join(' · '))
 if(t.expected!=null)line('Avance real '+t.progress+' % · previsto '+t.expected+' % · desviación '+(t.progress-t.expected)+' puntos.')
 for(const [k,v] of [['Problema',t.objective],['Resultado esperado',t.target],['Recursos',t.resources],['Siguiente paso',t.next],['Evidencia',t.close]])if(v)line(k+' · '+v)
 for(const l of t.logs||[])line([l.date,l.state,l.progress+' %',l.owner,l.start+' a '+l.due,l.note,l.next,l.close].filter(Boolean).join(' · '),9,false,grey)
 y+=12
 }
 }
 pageStart('04    Plan de mejora y seguimiento')
 schedule(list,'Acciones registradas')
 schedule(prop,'Propuesta orientativa · sin incorporar')
 pageStart('05    Norma ESG 4000')
 heading('Marco propio de evaluación · '+edition)
 line('Esta norma interna organiza requisitos, evidencias y acciones. Las siguientes reglas explican el cálculo de madurez y las condiciones para clasificar.')
 const dom=document.createElement('div');dom.innerHTML=methodNote()
 for(const el of dom.querySelectorAll('h3,p'))el.tagName==='H3'?heading(el.textContent):line(el.textContent)
 heading('Lectura de las barras')
 line('Por debajo de 3 se recomienda mejorar. Desde 3 y por debajo de 4,5 la práctica está en desarrollo. Desde 4,5 se considera avanzada. Estas referencias descriptivas no reemplazan la clasificación interna.')
 if(!brief){
 pageStart('06    Matriz del perfil evaluado')
 line(e.items.length+' criterios · '+profile(assessment())+' · Las referencias identifican respaldos, no contienen los archivos.',10,false,grey)
 for(const x of e.items){
 room(94);line(x.id+'   /   '+x.axis+'   /   '+x.c+'   /   '+x.q[5],10,true,green)
 line(x.q[2]);line('Respuesta: '+(x.raw||'Pendiente')+'    ·    Puntaje: '+fixed(x.score)+'    ·    '+(x.excluded?'Exclusión aceptada':x.issue||'Conforme'),10,true)
 if(x.proof)line([x.proof.state,x.proof.ref,x.proof.who,x.proof.date].join(' · '),9,false,grey)
 y+=11
 }
 const other=bank.filter(q=>q[4]!=='General'&&q[4]!==profile(assessment()))
 if(other.length){
 pageStart('07    Anexo normativo')
 heading('Criterios de otros sectores')
 line('Solo para consulta. Estos criterios no intervienen en el resultado del perfil elegido.')
 for(const q of other){
 room(55);line(q[0]+' · '+q[4]+' · '+q[1]+' · '+q[5],10,true,green)
 line(q[2]+' ('+q[3]+')');y+=6
 }
 }
 }
 const objects=['','<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Count '+pages.length+' /Kids ['+pages.map((_,i)=>(5+i*2)+' 0 R').join(' ')+'] >>',...['Helvetica','Helvetica-Bold'].map(f=>'<< /Type /Font /Subtype /Type1 /BaseFont /'+f+' /Encoding /WinAnsiEncoding >>')]
 pages.forEach((s,i)=>objects.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /R 3 0 R /B 4 0 R >> >> /Contents '+(6+2*i)+' 0 R >>','<< /Length '+s.length+' >>\nstream\n'+s+'endstream'))
 let pdf='%PDF-1.4\n',xref='0000000000 65535 f \n'
 for(let i=1;i<objects.length;i++){xref+=String(pdf.length).padStart(10,'0')+' 00000 n \n';pdf+=i+' 0 obj\n'+objects[i]+'\nendobj\n'}
 const offset=pdf.length
 pdf+='xref\n0 '+objects.length+'\n'+xref+'trailer\n<< /Size '+objects.length+' /Root 1 0 R >>\nstartxref\n'+offset+'\n%%EOF\n'
 download((brief?'Resumen-ESG4000-':'ESG4000-')+(a.name+'-'+scopeName()).replace(/[^\w-]+/g,'-')+'-'+period+'.pdf',pdf,'application/pdf')
}

