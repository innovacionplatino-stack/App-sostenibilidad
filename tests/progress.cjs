const fs=require('fs'),vm=require('vm'),assert=require('assert/strict')
let dom={},pdf=''
const document={addEventListener(){},getElementById:k=>dom[k]??={},createElement:()=>({
 getContext:()=>({measureText:s=>({width:s.length*6.4})}),
 querySelectorAll(){return Array.from(this.innerHTML.matchAll(/<(h3|p)>(.*?)<\//g),m=>({tagName:m[1].toUpperCase(),textContent:m[2]}))}
})}
const src=['icons','banco','method','console','workspace','guidance','carbon','progress','report','app'].map(f=>f==='banco'&&!fs.existsSync('dist/banco.js')?"const bank=[['P013','C1','Ejemplo','Sí / No','General','Agua']]":fs.readFileSync('dist/'+f+'.js','utf8')).join('\n').split('start().catch')[0]
vm.runInNewContext(src+`
data=seed();a=data.orgs[0]
save=()=>{}
const screens=()=>{for(page of [0,1,2,3,4,5,7,8,9,10,11]){draw();assert($('screen').innerHTML.length>180)}}
screens()
assert.equal(guides.length,46)
let panel
const originalPanel=showPanel
showPanel=(title,body)=>{panel=body}
bank.forEach((q,i)=>{explainESG(i,false);assert(panel.includes(q[0])&&panel.includes('Cómo responder'))})
components.forEach((q,i)=>{explainESG(i,true);assert(panel.includes('Qué revisa'))})
showPanel=originalPanel
if(bank[0][0]==='P001'){
 assert(diagnosis().includes('answer yes'))
 assert(procedureSteps({id:'P001'}).join(' ').includes('aprobación'))
}
site=a.sites[0]
const test=assessment();test.profile='Minería'
for(const q of bank.slice(0,55))test.answers[q[0]]=q[3].includes('Likert')?'3':'Sí'
test.answers.P013='No'
draft=suggest();assert(draft.length>0);assert(gantt(draft).includes('lane'))
assert.equal(nextMonday('2026-12-25'),'2026-12-28')
assert.equal(nextMonday('2026-12-28'),'2026-12-28')
assert.equal(nextMonday('2027-01-03'),'2027-01-04')
assert.equal(weeklyTasks([{},{}],'2026-12-28')[1].due,'2027-01-10')
for(const [i,t] of draft.entries()){
 assert.equal(new Date(t.start).getUTCDay(),1)
 assert.equal(new Date(t.due).getUTCDay(),0)
 assert.equal(days(t.start,t.due),6)
 assert.equal(days(draft[0].start,t.start),7*i)
}
document.querySelectorAll=()=>draft.map((t,i)=>({checked:i!==0}))
if(draft.length>1)assert.equal(chosenTasks()[0].start,draft[0].start)
document.querySelectorAll=()=>draft.map(()=>({checked:true}))
acceptPlan()
assert(jobs().every(t=>procedureSteps(t).length>=3))
assert.equal(jobs().length,draft.length)
let submit
form=(title,body,fn)=>{submit=fn}
editJob(-1,true)
const d={group:'Plan mensual',task:'Evaluación técnica',owner:'Equipo ESG',start:nextMonday(today()),due:addDays(nextMonday(today()),6),note:'Inicio',state:'Abierta',progress:0,target:'Acta emitida'}
assert(submit({...d,due:addDays(today(),-1)}))
assert(submit({...d,state:'Cerrada'}))
assert(submit({...d,group:draft[0].group}))
assert(!submit({...d}))
editJob(jobs().length-1)
submit({...d,progress:40,note:'Visita realizada'})
assert.equal(jobs().at(-1).logs.length,2)
assert.equal(jobs().at(-1).progress,40)
logProgress(jobs().length-1)
assert(submit({state:'Cerrada',progress:90,close:'A'}))
assert(!submit({state:'En curso',progress:59,note:'Control semanal',next:'Revisar',close:''}))
assert.equal(jobs().at(-1).progress,59)
assert.equal(jobs().at(-1).logs.length,3)
assert.equal(assessment(a.sites[1]).actions,undefined)
assert(lineChart([['2026-01-01',3,'Inicio'],['2026-02-01',4,'Actual']]).includes('polyline'))
screens()
download=(name,s)=>capture(s)
fullPDF(!!brief)
`,{brief:process.argv[3],assert,document,window:{addEventListener(){}},crypto,console,capture:s=>pdf=s})
assert(pdf.startsWith('%PDF-1.4'))
if(process.argv[2])fs.writeFileSync(process.argv[2],pdf)
console.log('OK · vistas, acciones, fechas, historial, contratos y PDF',pdf.length)

