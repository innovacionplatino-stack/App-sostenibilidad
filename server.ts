import {Database} from 'bun:sqlite'
let html=await Bun.file('app.html').text()
if(Bun.env.ESG_BANK_GZIP) html=html.replace('const bank=[]',()=>Buffer.from(Bun.gunzipSync(Buffer.from(Bun.env.ESG_BANK_GZIP,'base64'))).toString())
const prod=!!Bun.env.RAILWAY_PROJECT_ID
const db=new Database(prod?'/data/esg.sqlite':'esg.sqlite',{create:true})
db.exec("PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS esg(id INTEGER PRIMARY KEY, rev INTEGER, doc TEXT, pass TEXT); INSERT OR IGNORE INTO esg VALUES(1,0,'null',NULL)")
const initial=Bun.env.ESG_HASH
if(!initial)throw Error('Falta la variable privada ESG_HASH')
const sessions=new Map()
let attempts=0,until=0
const login=await Bun.file('login.html').text()
db.exec("CREATE TABLE IF NOT EXISTS readers(uid TEXT PRIMARY KEY, login TEXT UNIQUE, org TEXT NOT NULL, hash TEXT NOT NULL, expiry TEXT NOT NULL);CREATE TABLE IF NOT EXISTS events(id INTEGER PRIMARY KEY, stamp TEXT, login TEXT, org TEXT, action TEXT)")
const nowDay=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'America/Santiago'})
const log=(name,org,action)=>db.query('INSERT INTO events(stamp,login,org,action) VALUES(?,?,?,?)').run(new Date().toISOString(),name,org,action)
const doc=()=>JSON.parse(db.query('select doc from esg where id=1').get().doc)
// Solo exponer totales. Las respuestas, evidencias y datos personales quedan en administración.
const criteria=JSON.parse(html.match(/const bank=([\s\S]*?)<\/script>/)?.[1]?.trim().replace(/;$/,'')||'[]')
function coverage(area,label){
 const sector=area.profile||'General'
 const qs=criteria.filter(q=>q[4]==='General'||q[4]===sector)
 const actions=Object.entries(area.actions||{}).filter(([id])=>id.startsWith('manual-')||qs.some(q=>q[0]===id))
 return {label,sector,total:qs.length,answered:qs.filter(q=>area.answers?.[q[0]]).length,
  actions:actions.length,finished:actions.filter(([,t])=>t.state==='Cerrada').length}
}
function clientView(org){
 const years=[...new Set(org.rows.map(r=>r.date.slice(0,4)))].sort().reverse()
 const reviews=[coverage(org,'Empresa completa'),...(org.bySite||[]).filter(x=>org.sites.includes(x.site)).map(x=>coverage(x,'Contrato · '+x.site)).filter(x=>x.answered||x.actions)]
 return {company:org.name,demo:!!org.demo,reviews,years:(years.length?years:['']).map(year=>{
  const rows=org.rows.filter(r=>r.date.startsWith(year))
  return {year,emissions:[1,2,3].map(scope=>{
   const r=rows.filter(x=>x.scope===scope)
   return r.length?r.reduce((s,x)=>s+x.value*x.factor/1000,0):null
  }),metrics:org.metrics.map(m=>{
   const rs=rows.filter(r=>r.metric===m.id)
   return {name:m.name,dim:m.dim,unit:m.unit,goal:m.goal,dir:m.dir,value:rs.length?rs.reduce((s,r)=>s+r.value,0)/(m.agg==='Promedio'?rs.length:1):null}
  })}
 })}
}
const portal=await Bun.file('portal.html').text()

Bun.serve({port:Number(Bun.env.PORT||3000),maxRequestBodySize:8*1024*1024,async fetch(req){
 const path=new URL(req.url).pathname,post=req.method==='POST'
 const reply=(body='',status=200,type='text/plain',headers={})=>new Response(body,{status,headers:{'Content-Type':type+'; charset=utf-8','Cache-Control':'no-store','X-Frame-Options':'DENY','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; object-src 'none'",...headers}})
 if(path==='/health')return reply('ok')
 if(post&&req.headers.get('content-type')!=='application/json')return reply('',415)
 let sid=req.headers.get('cookie')?.match(/(?:^|; )esg=([a-f0-9-]+)/)?.[1]
 let session=sessions.get(sid),authed=session?.until>Date.now()
 if(path==='/'&&!post)return reply(authed?(session.uid?portal:html):login,200,'text/html')
 if(path==='/logout'&&post){
  sessions.delete(sid)
  return reply('ok',200,'text/plain',{'Set-Cookie':'esg=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0'+(prod?'; Secure':'')})
 }
 let body
 try{if(post)body=await req.json()}catch{return reply('',400)}
 if(post&&(path==='/login'||(path==='/password'&&authed&&!session.uid))){
 if(until<Date.now()){until=Date.now()+60000;attempts=0}
 if(++attempts>12)return reply('',429)
 let user=path==='/login'&&typeof body?.user==='string'?body.user:''
 let reader=user?db.query('select * from readers where login=?').get(user):null
 let hash=reader?.hash||db.query('select pass from esg where id=1').get().pass||initial
 let pw=path==='/login'?body?.pass:body?.old
 if(typeof pw!=='string'||pw.length>180||!await Bun.password.verify(pw,hash))return reply('',403)
 if(user&&(!reader||!doc()?.orgs.some(x=>x.id===reader.org)||reader.expiry<nowDay()||!db.query('select uid from readers where uid=? and hash=?').get(reader.uid,hash)))return reply('',403)
 if(path==='/password'){
 if(typeof body.next!=='string'||body.next.length<12||body.next.length>180)return reply('',400)
 db.query('update esg set pass=? where id=1').run(await Bun.password.hash(body.next));sessions.clear();return reply('ok')}
 for(let [k,v] of sessions)if(v.until<Date.now())sessions.delete(k)
 let key=crypto.randomUUID()
 sessions.set(key,{until:Date.now()+28800000,uid:reader?.uid});log(user||'Administrador',reader?.org||'','Inicio de sesión')
 return reply('ok',200,'text/plain',{'Set-Cookie':'esg='+key+'; Path=/; HttpOnly; SameSite=Strict; Max-Age=28800'+(prod?'; Secure':'')})
 }
 if(!authed)return reply('',401)

 if(session.uid){
  const account=db.query('select login,org,expiry from readers where uid=?').get(session.uid)
  if(!account||account.expiry<nowDay()){sessions.delete(sid);return reply('',401)}
  if(path!=='/summary'||req.method!=='GET')return reply('',403)
  const org=doc()?.orgs.find(x=>x.id===account.org)
  if(!org)return reply('',403)
  return reply(JSON.stringify(clientView(org)),200,'application/json')
 }
 if(path==='/access'){
  if(post){
   if(body?.revoke){
    const old=db.query('select * from readers where uid=?').get(body.revoke)
    if(!old)return reply('',404)
    db.query('delete from readers where uid=?').run(body.revoke)
    for(let [key,v] of sessions)if(v.uid===body.revoke)sessions.delete(key)
    log(old.login,old.org,'Acceso revocado')
    return reply('ok')
   }
   const {name,org,expiry}=body||{}
   if(!/^[a-z0-9._@-]{3,60}$/.test(name||'')||typeof expiry!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(expiry)||expiry<nowDay()||!doc()?.orgs.some(x=>x.id===org))return reply('',400)
   const pass=body.pass
   if(typeof pass!=='string'||pass.length<12||pass.length>180)return reply('',400)
   const hash=await Bun.password.hash(pass)
   if(body.reset){
    const result=db.query('UPDATE readers SET hash=?,expiry=? WHERE uid=? AND org=? AND login=?').run(hash,expiry,body.reset,org,name)
    if(!result.changes)return reply('',404)
    for(let [key,v] of sessions)if(v.uid===body.reset)sessions.delete(key)
    log(name,org,'Clave renovada')
    return reply('ok')
   }
   const created=db.query('insert or ignore into readers values(?,?,?,?,?)').run(crypto.randomUUID(),name,org,hash,expiry)
   if(!created.changes)return reply('',409)
   log(name,org,'Cuenta creada')
   return reply('ok')
  }
  return reply(JSON.stringify({accounts:db.query('SELECT uid,login,org,expiry FROM readers ORDER BY login').all(),history:db.query('SELECT * FROM events ORDER BY id DESC LIMIT 80').all()}),200,'application/json')
 }


 if(path==='/api'){
 if(!post)return reply(db.query('select doc from esg where id=1').get().doc,200,'application/json')
 if(!Array.isArray(body?.orgs)||(!body.orgs.length&&!body.bin?.some(x=>x.org))||!Number.isInteger(body.rev))return reply('',400)
 let result=db.query('update esg set doc=?,rev=rev+1 where id=1 and rev=?').run(JSON.stringify({...body,rev:body.rev+1}),body.rev)
 if(result.changes){
  const active=new Set(body.orgs.map(o=>o.id))
  for(let [k,v] of sessions)if(v.uid&&!active.has(db.query('SELECT org FROM readers WHERE uid=?').get(v.uid)?.org))sessions.delete(k)
 }
 return reply('',result.changes?200:409)
 }
 return reply('',404)
}})

