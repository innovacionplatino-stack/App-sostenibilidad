const fs=require('node:fs'),assert=require('node:assert/strict'),{DatabaseSync}=require('node:sqlite')
const src=fs.readFileSync(process.argv[2]||'server.ts','utf8').replace(/^import .*$/gm,'')
class Database extends DatabaseSync{
 constructor(){super(':memory:')}
 query(sql){return this.prepare(sql)}
 transaction(fn){return ()=>{this.exec('BEGIN');try{let x=fn();this.exec('COMMIT');return x}catch(e){this.exec('ROLLBACK');throw e}}}
}
let handle
const Bun={env:{ESG_HASH:'test-only-root'},file:name=>({text:async()=>name==='app.html'?'<script>const bank=[["P001","C6","Test","Test","General"]]</script>':fs.readFileSync(name,'utf8')}),serve:o=>handle=o.fetch,password:{verify:async(p,h)=>p===h,hash:async p=>p}}
async function run(){
 if(process.argv[3])Object.assign(Bun.env,JSON.parse(fs.readFileSync(process.argv[3],'utf8')))
 await new (async()=>{}).constructor('Bun','Database','brotliDecompressSync','Buffer',src)(Bun,Database,require('zlib').brotliDecompressSync,Buffer)
 const req=async(path,cookie='',body,status=200)=>{
 const r=await handle(new Request('https://localhost'+path,{method:body?'POST':'GET',body:body?JSON.stringify(body):undefined,headers:{cookie,'content-type':'application/json'}}))
 if(r.status!==status)throw Error(path+' '+r.status+' expected '+status+' '+(await r.text()).slice(0,100))
 return r}
 const pass='password-only-for-test'
 const login=async(user)=>(await req('/login','',{user,pass:user==='admin'?'test-only-root':pass})).headers.get('set-cookie').split(';')[0]
 const root=await login('admin')
 const org={id:'o',name:'Empresa',sites:['Norte','Sur'],metrics:[{id:'m',name:'Agua',unit:'m³',goal:3,dir:'≤'}],rows:[{site:'Sur',metric:'m',date:'2024-01-01',value:99}],answers:{},bySite:[{site:'Norte',answers:{},actions:{}}]}
 const doc={rev:0,orgs:[org]}
 await req('/api',root,doc)
 const user=(name,role,sites=[])=>({name,pass,role,sites,person:[name,'Cargo','Unidad','Área'],org:'o',expiry:'2099-12-31'})
 for(const d of [user('worker','Colaborador',['Norte']),user('review','Supervisor'),user('viewer','Consulta')])await req('/access',root,d)
 const worker=await login('worker'),boss=await login('review'),viewer=await login('viewer')
 const get=async(path,c)=>(await req(path,c)).json(),api=()=>get('/api',root),team=c=>get('/team',c)
 const vm=require('node:vm')
 assert.match(await (await req('/',viewer)).text(),/Portal de resultados/)
 for(const c of [worker,boss]){
  assert.match(await (await req('/resultados',c)).text(),/Portal de resultados/)
  const page=await (await req('/',c)).text()
  assert.match(page,/id="launch"/)
  const controls={},nodes={}
  const element=id=>nodes[id]??={
   set innerHTML(html){
    this.html=html
    for(const m of html.matchAll(/<select required name="(.*?)".*?>(.*?)<\/select>/gs)){
     const options=[...m[2].matchAll(/<option value="([^"]*)"(.*?)>/g)]
     controls[m[1]]={value:(options.find(x=>x[2].includes('selected'))||options[0])?.[1]}
    }
   },get innerHTML(){return this.html},
   elements:{namedItem:k=>controls[k]},showModal(){this.open=true},querySelectorAll(){return []}
  }
  const ctx=vm.createContext({document:{getElementById:element},location:{search:''},URLSearchParams,window:{addEventListener(){}},fetch:path=>req(path,c)})
  await vm.runInContext(page.split('<script>')[1].split('</script>')[0],ctx)
  const links=[...nodes.launch.innerHTML.matchAll(/onclick="([^"]+)"/g)]
  assert.equal(links.length,c===worker?4:6)
  assert.equal(nodes.tabs.innerHTML.includes('Revisar'),c===boss)
  for(const [i,link] of links.entries()){
   vm.runInContext(link[1],ctx)
   assert.equal(nodes.box.open,true)
   assert.equal(controls.kind.value,['Medición','Emisión','Cuestionario','Avance','Indicador','Meta'][i])
   assert.match(nodes.detail.innerHTML,/<(select|input)/)
   assert.match(nodes.save.innerHTML,/Enviar a revisión/)
  }
 }
 const me=(await team(worker)).me
 assert.equal((await team(worker)).areas.length,1)
 assert.equal((await get('/summary',worker)).years[0].metrics[0].value,null)
 for(const c of [worker,boss,viewer]){await req('/api',c,null,403);await req('/access',c,null,403)}
 await req('/team',viewer,null,403)
 const item={kind:'Medición',site:'Norte',ref:'F1',date:'2026-12-23',value:12,metric:'m'}
 const send=(c,item,status='Pendiente',code=200,extra={})=>req('/team',c,{item,status,...extra},code)
 const decide=(c,row,status='Aprobado',code=200,comment='')=>req(c===root?'/team?org=o':'/team',c,{status,id:row.id,version:row.version,comment},code)
 await send(worker,{...item,site:'Sur'},'Pendiente',400)
 await send(worker,{kind:'Meta',metric:'m',site:'',ref:'a',dir:'≤',goal:11},'Pendiente',400)
 await send(worker,{kind:'Medición',site:'Norte'},'Borrador',200,{file:'JVBERi0xLjQ=',fileName:'a.pdf'})
 assert.equal((await team(boss)).items.length,0)
 const draft=(await team(worker)).items[0]
 await send(worker,item,'Pendiente',200,{id:draft.id,version:draft.version})
 const pending=(await team(boss)).items[0]
 assert.equal((await req('/team?file='+pending.id,boss)).headers.get('content-disposition').includes('a.pdf'),true)
 await req('/team?file='+pending.id,viewer,null,403)
 await decide(worker,pending,'Aprobado',400)
 await decide(boss,pending,'Rechazado',400)
 await decide(boss,pending,'Rechazado',200,'Corregir folio')
 assert.equal((await api()).orgs[0].rows.length,1)
 await send(worker,{...item,ref:'F2'})
 const corrected=(await team(boss)).items[0]
 await decide(boss,corrected)
 await decide(boss,corrected,'Aprobado',400)
 const row=(await api()).orgs[0].rows.at(-1)
 assert.equal(row.audit.login,'worker');assert.equal(row.audit.reviewer.login,'review')
 assert.equal((await get('/summary',viewer)).years[0].metrics[0].value,12)
 const updated=await api()
 updated.orgs[0].bySite[0].actions['manual-a']={task:'Revisión',assignee:me.uid,state:'Abierta'}
 await req('/api',root,updated)
 for(const i of [{kind:'Emisión',date:item.date,scope:2,source:'S',name:'Red',unit:'kWh',value:100,factor:1},{kind:'Cuestionario',question:'P001',answer:'Sí'},{kind:'Avance',task:'manual-a',progress:60}]){
 await send(worker,{site:'Norte',ref:'OK',...i})
 await decide(boss,(await team(boss)).items[0])
 }
 const area=(await api()).orgs[0].bySite[0]
 assert.equal(area.answers.P001,'Sí');assert.equal(area.actions['manual-a'].progress,60)
 for(const i of [{kind:'Indicador',name:'Nuevo',unit:'kg',description:'test',agg:'Suma',dim:'Ambiental'},{kind:'Meta',metric:'m'}]){
 await send(boss,{dir:'≤',goal:22,ref:'Base',site:'',...i})
 const entry=(await team(boss)).items[0]
 await decide(boss,entry,'Aprobado',400);await decide(root,entry)
 }
 assert.equal((await api()).orgs[0].metrics[0].goal,22)
 for(const c of [worker,boss,viewer]){
  const screen=await (await req('/resultados',c)).text()
  assert.match(screen,/Descargar informe PDF/)
  const scripts=[...screen.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1])
  const summary=await get('/summary',c)
  const pdf=vm.runInNewContext(scripts.at(-1)+'\nfullPDF(false,{data:summary,year:summary.years[0],ref:"TEST",stamp:"hoy"})',{summary})
  assert(pdf.startsWith('%PDF-1.4'))
  const readable=Buffer.from([...pdf.matchAll(/<([0-9a-f]+)> Tj/g)].map(m=>m[1]).join(''),'hex').toString('latin1')
  assert(readable.includes(summary.login))
  if(c===worker){assert(readable.includes('Norte'));assert(!readable.includes('Sur'))}
  if(process.env.CHECK_PDF)fs.writeFileSync('/tmp/check-'+summary.role+'.pdf',pdf)
  assert.match(await (await req('/',c)).text(),/Localidad del pronóstico/)
 }
 await req('/access',root,{...user('worker','Consulta'),modify:me.uid})
 await req('/team',worker,null,401)
 await req('/team',await login('worker'),null,403)
 console.log('OK · cuatro perfiles, permisos, contratos, adjuntos, aprobación, rechazo, indicadores, avances y revocación')
}
run().catch(e=>{console.error(e);process.exitCode=1})
