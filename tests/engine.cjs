const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const s=fs.readFileSync('dist/app.js','utf8')
const bankSource=fs.existsSync('dist/banco.js')?fs.readFileSync('dist/banco.js','utf8'):`const bank=[['A','C1','','Sí / No','General','A'],['B','C7','','Escala Likert','General','B'],['P084','C32','','Sí / No','General','C']]`
vm.runInNewContext(bankSource+'\n'+fs.readFileSync('dist/method.js','utf8')+'\nconst dims=["Ambiental","Social","Gobernanza"];\n'+s.slice(s.indexOf('const axis='),s.indexOf('const componentName='))+`
const a={answers:{},proofs:{}}
assert.equal(evaluate(a).index,null)
assert.equal(evaluate(a).ready,false)
assert.equal(grade(2.999),'Bronce')
assert.equal(grade(3),'Plata')
assert.equal(grade(4.499),'Plata')
assert.equal(grade(4.5),'Oro')
function vote(id,v){a.answers[id]=v;a.proofs[id]={state:'Aceptada',answer:v,ref:'Folio 1',date:'2026-12-22',who:'QA'}}
bank.forEach(([id,,,s])=>vote(id,s.includes('Likert')?'5':'Sí'))
for(const p of profiles){
 a.profile=p
 assert.equal(evaluate(a).index,5)
 assert.equal(evaluate(a).status,'Oro')
}
if(bank.length>3){
 assert.equal(bank.length,306)
 assert.equal(components.length,46)
 assert.equal(evaluate(a).items.length,207)
 a.profile='Minería';assert.equal(evaluate(a).items.length,205)
 a.profile='General';assert.equal(evaluate(a).items.length,106)
 vote('P001','No aplica');assert.equal(evaluate(a).excluded,1)
 a.proofs.P001.state='Pendiente';assert.equal(evaluate(a).ready,false)
 vote('P001','Sí')
 vote('P067','2');assert.equal(evaluate(a).blocked,1)
 vote('P067','3');assert.equal(evaluate(a).ready,true)
}
vote('P084','No');assert.equal(evaluate(a).ready,false)
vote('P084','No aplica');assert.equal(evaluate(a).blocked,1)
vote('P084','Sí');a.answers.P084='';assert.equal(evaluate(a).index===5&&evaluate(a).ready,false)
console.log('OK',bank.length)
`,{assert,console})
