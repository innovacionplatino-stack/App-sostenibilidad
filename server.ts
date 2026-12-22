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
const login=`<!doctype html><html lang=es><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>ESG 4000 · Acceso</title><style>*{box-sizing:border-box}body{margin:0;background:radial-gradient(ellipse at 20% 20%,#13514a,#072725 80%);font:15px system-ui;color:#163736;display:grid;place-items:center;min-height:100dvh}form{background:#fff;width:min(410px,92vw);padding:36px;border-radius:22px;box-shadow:0 24px 80px #001f1d77}span{color:#008765}h1{letter-spacing:-1px;margin:0 0 24px}p{color:#5b7473}input,button{display:block;padding:14px;font:inherit;border:1px solid #b9cccc;border-radius:9px;width:100%;margin:10px 0 18px}button{background:#00785f;color:white;font-weight:600;cursor:pointer;border:none;margin-bottom:0}</style><form><h1>ESG <span>4000</span></h1><p>Gestión de sostenibilidad</p><label>Contraseña de administrador<input type=password autocomplete=current-password required maxlength=180></label><div role=alert></div><button>Ingresar →</button></form><script>document.querySelector('form').onsubmit=async e=>{e.preventDefault();let r=await fetch('/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({pass:document.querySelector('input').value})});if(r.ok)location.reload();else document.querySelector('[role=alert]').textContent=r.status===429?'Espera un minuto y vuelve a intentar.':'Contraseña incorrecta.'}</script></html>`
Bun.serve({port:Number(Bun.env.PORT||3000),maxRequestBodySize:8*1024*1024,async fetch(req){
 const path=new URL(req.url).pathname,post=req.method==='POST'
 const reply=(body='',status=200,type='text/plain',headers={})=>new Response(body,{status,headers:{'Content-Type':type+'; charset=utf-8','Cache-Control':'no-store','X-Frame-Options':'DENY','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; object-src 'none'",...headers}})
 if(path==='/health')return reply('ok')
 if(post&&req.headers.get('content-type')!=='application/json')return reply('',415)
 let sid=req.headers.get('cookie')?.match(/(?:^|; )esg=([a-f0-9-]+)/)?.[1]
 let authed=sessions.get(sid)>Date.now()
 if(path==='/'&&!post)return reply(authed?html:login,200,'text/html')
 let body
 try{if(post)body=await req.json()}catch{return reply('',400)}
 if(post&&(path==='/login'||(path==='/password'&&authed))){
 if(until<Date.now()){until=Date.now()+60000;attempts=0}
 if(++attempts>12)return reply('',429)
 let hash=db.query('select pass from esg where id=1').get().pass||initial
 let pw=path==='/login'?body?.pass:body?.old
 if(typeof pw!=='string'||pw.length>180||!await Bun.password.verify(pw,hash))return reply('',403)
 if(path==='/password'){
 if(typeof body.next!=='string'||body.next.length<12||body.next.length>180)return reply('',400)
 db.query('update esg set pass=? where id=1').run(await Bun.password.hash(body.next));sessions.clear();return reply('ok')}
 for(let [k,v] of sessions)if(v<Date.now())sessions.delete(k)
 let key=crypto.randomUUID()
 sessions.set(key,Date.now()+28800000)
 return reply('ok',200,'text/plain',{'Set-Cookie':'esg='+key+'; Path=/; HttpOnly; SameSite=Strict; Max-Age=28800'+(prod?'; Secure':'')})
 }
 if(!authed)return reply('',401)
 if(post&&path==='/logout'){sessions.delete(sid);return reply('ok')}
 if(path==='/api'){
 if(!post)return reply(db.query('select doc from esg where id=1').get().doc,200,'application/json')
 if(!Array.isArray(body?.orgs)||!body.orgs.length||!Number.isInteger(body.rev))return reply('',400)
 let result=db.query('update esg set doc=?,rev=rev+1 where id=1 and rev=?').run(JSON.stringify({...body,rev:body.rev+1}),body.rev)
 return reply('',result.changes?200:409)
 }
 return reply('',404)
}})

