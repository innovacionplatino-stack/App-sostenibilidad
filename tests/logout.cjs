const fs=require('node:fs'),assert=require('node:assert/strict')
const code=fs.readFileSync('server.ts','utf8').replace(/^import .*\n/,'')
const reader={uid:'1',org:'demo',expiry:'2099-01-01',hash:'dummy'}
class Database{
 exec(){}
 query(sql){return {run(){},get:()=>sql.includes('readers')?reader:{pass:'dummy',doc:JSON.stringify({orgs:[{id:'demo'}]})}}}
}
let handle
const Bun={env:{ESG_HASH:'dummy'},file:name=>({text:async()=>name==='comunas.json'?'[]':name}),serve:o=>handle=o.fetch,password:{verify:async()=>true}}
async function run(){
 await new (async()=>{}).constructor('Bun','Database',code)(Bun,Database)
 const request=(path,cookie='',body)=>handle(new Request('http://localhost'+path,{method:body===undefined?'GET':'POST',body,headers:{cookie,'Content-Type':'application/json'}}))
 for(const user of ['','lectura']){
  const login=await request('/login','',JSON.stringify({user,pass:'test'}))
  const cookie=login.headers.get('set-cookie').split(';')[0]
  assert.equal(await (await request('/',cookie)).text(),user?'portal.html':'app.html')
  const logout=await request('/logout',cookie,user?'{}':'')
  assert.equal(logout.status,200)
  assert.match(logout.headers.get('set-cookie'),/Max-Age=0/)
  assert.equal(await (await request('/',cookie)).text(),'login.html')
  assert.equal((await request('/api',cookie)).status,401)
 }
 console.log('OK · salida administrador y consulta con sesiones simuladas')
}
run().catch(e=>{console.error(e);process.exitCode=1})
