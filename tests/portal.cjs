const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm')
const bundle=process.argv[2]
let code=fs.readFileSync(bundle||'server.ts','utf8').replace(/^import .*$/gm,'')
const org={id:'a',name:'Prueba',profile:'Minería',answers:{P001:'Sí'},actions:{P001:{state:'Cerrada',task:'privado'}},sites:['Norte'],bySite:[{site:'Norte',answers:{P001:'No'}}],rows:[],metrics:[{id:'m',name:'Agua',dim:'Ambiental',dir:'≤',goal:20,unit:'m³',audit:{person:'privado'}}]}
const reader={uid:'1',org:'a',expiry:'2099-01-01',hash:'dummy'}
class Database{
 exec(){}
 query(sql){return {run(){},get:()=>sql.includes('readers')?reader:{doc:JSON.stringify({orgs:[{id:'b',name:'privado'},org]})}}}
}
let handle
const Bun={env:{ESG_HASH:'dummy'},file:name=>({text:async()=>name==='app.html'?'<script>const bank=[["P001","C6","Test","Test","General"]]</script>':fs.readFileSync(name,'utf8')}),serve:o=>handle=o.fetch,password:{verify:async()=>true}}
async function run(){
 await new (async()=>{}).constructor('Bun','Database','brotliDecompressSync','Buffer',code)(Bun,Database,require('zlib').brotliDecompressSync,Buffer)
 const login=await handle(new Request('http://localhost/login',{method:'POST',body:JSON.stringify({user:'lectura',pass:'test'}),headers:{'Content-Type':'application/json'}}))
 const cookie=login.headers.get('set-cookie').split(';')[0]
 const get=path=>handle(new Request('http://localhost'+path,{headers:{cookie}}))
 assert.equal((await get('/api')).status,403)
 const script=(await (await get('/')).text()).split('<script>')[1].split('</script>')[0]
 for(let empty of [true,false]){
 const data=await (await get('/summary')).json()
 assert(!JSON.stringify(data).includes('privado'))
 assert.equal(data.reviews[0].total,bundle?205:1)
 assert.equal(data.reviews[0].answered,1)
 assert.equal(data.reviews[1].answered,1)
 assert.equal(data.reviews[0].finished,1)
 const env={document:{getElementById:()=>({})},window:{addEventListener(){}},Option:class{},year:{replaceChildren(){}},result:{},reviews:{},nameOrg:{},fetch:()=>get('/summary')}
 await vm.runInNewContext(script,env)
 assert.equal(env.year.hidden,empty)
 assert.match(env.result.innerHTML,/Agua/)
 assert.match(env.reviews.innerHTML,/Norte/)
 assert.match(env.result.innerHTML,empty?/Sin medición/:/En meta/)
 if(!empty){assert.equal(data.years[0].emissions[1],0.2);assert.equal(data.years.length,2)}
 org.rows=[{date:'2026-04-01',metric:'m',value:10},{date:'2026-05-01',scope:2,factor:2,value:100},{date:'2025-01-01',metric:'m',value:50}]
 }
 console.log('OK · acceso de consulta, privacidad, evaluación, planes, metas y períodos')
}
run().catch(e=>{console.error(e);process.exitCode=1})
