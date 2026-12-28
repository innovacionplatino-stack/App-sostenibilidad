const fs=require('fs'),vm=require('vm'),assert=require('assert/strict')
const dom={},document={addEventListener(){},getElementById:id=>dom[id]??={}}
const code=['icons','method','console','workspace','guidance','carbon','progress','report','app'].map(f=>fs.readFileSync('dist/'+f+'.js','utf8')).join('\n').split('start().catch')[0]
vm.runInNewContext('const bank=[];\n'+code+`
data=seed();a=data.orgs[0];page=2;site=a.sites[0]
let submit,body
form=(title,html,fn)=>{submit=d=>fn({op0:'Tester',op1:'Jefe',op2:'Unidad',op3:'Equipo',...d});body=html}
save=()=>{}
showPanel=(title,html)=>body=html
const original=JSON.stringify(a.rows)
categoryForm()
submit({scope:'2',name:'Red eléctrica',unit:'kWh',factor:'0.2',source:'Prueba 2026'})
const parent=a.carbonCatalog.length-1
categoryForm(-1,parent)
submit({name:'Oficina',unit:'kWh',factor:'0.2',source:'Prueba 2026'})
const index=parent+1,pick=a.carbonCatalog[index].id
assert.equal(a.carbonCatalog[index].scope,2)
assert.equal(catLabel(a.carbonCatalog[index]),'Red eléctrica / Oficina')
const f={elements:{pick:{value:pick},factor:{value:'0.2'},unit:{value:'kWh'},namedItem:()=>({value:'100'})}}
dom.modal={querySelector:()=>f};dom.carbonInputs={closest:()=>f,querySelectorAll:()=>[]}
record(null,true)
assert(dom.calc.textContent.includes('0,02'))
assert(!submit({pick,unit:'kWh',factor:'0.2',source:'Prueba 2026',date:period+'-12-15',ref:'Factura',site,value:'100'}))
const r=a.rows.at(-1)
assert.equal(co2(r),0.02)
assert.equal(r.audit.person[0],'Tester')
let example
creditedForm(null,'CSV','',d=>{example=d})
submit({creator0:'Ana',creator1:'Analista',creator2:'Red',creator3:'Operaciones'})
assert.equal(example.audit.origin,'CSV')
creditedForm(example,'Editar','',d=>{example=d})
submit({op0:'Otra persona'})
assert.equal(example.audit.creator[0],'Ana')
assert.equal(example.audit.person[0],'Tester')
assert.equal(example.audit.edits[0].person[0],'Otra persona')
assert.equal(creditExport(example).length,creditHeaders.length)
assert.equal(r.category,'Red eléctrica')
assert.equal(r.subcategory,'Oficina')
categoryForm(index)
submit({name:'Oficina nueva',unit:'kWh',factor:'0.8',source:'Prueba 2027'})
assert.equal(r.factor,0.2)
assert.equal(r.name,'Oficina')
a.hiddenCarbon=[2]
assert(footprint().includes('Desactivado'))
assert.equal(carbon().includes(r),true)
f.elements.pick.value=''
record(null,true)
assert(!body.includes('Oficina nueva'))
removeCategory(index);removeCategory(parent)
assert.equal(r.factor,0.2)
assert.equal(JSON.stringify(a.rows.slice(0,-1)),original)
carbonGoal()
assert(submit({base:'100',reduction:'110',baseline:'2024',amount:''}))
submit({base:'100',reduction:'10',baseline:'2024',amount:'20',kind:'trabajador'})
assert(carbonGoalText().includes('90 tCO₂e'))
assert(carbonGoalText().includes('trabajador'))
site=''
assert.equal(carbonGoalText(),'')
carbonConfig();assert(body.includes('Nueva categoría'))
carbonAnalysis();assert(body.includes('Por año'))
const demo=[.002,7.3289,2.6309].map((v,i)=>({scope:i+1,value:v*1000,factor:1,name:'Ejemplo',site:'Planta'}))
const insight=carbonDiagnostic(demo)
assert.deepEqual(insight.parts.map(x=>x.label),['0,02 %','73,57 %','26,41 %'])
assert(insight.action.includes('energía'))
assert(!carbonDiagnostic([]).reading.includes('NaN'))
assert.equal(carbonDiagnostic(demo.map(x=>({...x,value:0}))).total,0)
assert.equal(shareLabel(0,0),'—')
assert.equal(carbonStatus(10,1).label,'Sin meta definida')
a.carbonGoals={[period]:{base:15,reduction:20,baseline:'2025'}}
assert(carbonStatus(9.9618,1).note.includes('2,0382'))
assert.equal(carbonStatus(12,1).label,'En el límite')
assert.equal(carbonStatus(13,1).label,'Por encima del límite')
assert.equal(carbonStatus(12,0).label,'Sin mediciones')
a.rows=demo.map(x=>({...x,date:period+'-11-15'}))
assert.equal(carbonMonths().filter(x=>x.value!==null).length,1)
draw()
const pageHtml=dom.screen.innerHTML
assert(pageHtml.indexOf('Registrar actividad')>pageHtml.indexOf('id="activities"'))
assert(pageHtml.includes('73,57 %')&&pageHtml.includes('Diagnóstico automático'))
assert(!pageHtml.includes('mixStrip'))
assert(pageHtml.includes('Ver cálculo del total'))
assert(pageHtml.includes('Evolución mensual'))
a.rows=[['Generadores propios',1,2],['Electricidad',30537,0.24],['Transporte externo',16443,0.16]].map(([name,value,factor],i)=>({...a.rows[i],name,value,factor}))
showCarbonSum()
assert(body.includes('9,96176')&&body.includes('9,9618'))
console.log('OK · catálogo, cálculo, historial, metas y comparaciones')
`,{dom,assert,console,crypto,window:{addEventListener(){}},document,confirm:()=>true})
