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

// Perfiles y entregas separados del documento empresarial y sus respaldos.
db.exec(`CREATE TABLE IF NOT EXISTS members(uid TEXT PRIMARY KEY, settings TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS submissions(id TEXT PRIMARY KEY, org TEXT NOT NULL, author TEXT NOT NULL, status TEXT NOT NULL, payload TEXT NOT NULL, attachment TEXT);
CREATE INDEX IF NOT EXISTS submissions_org ON submissions(org,author,status)`)
const member=uid=>JSON.parse(db.query('SELECT settings FROM members WHERE uid=?').get(uid)?.settings||'{"role":"Consulta","sites":[]}')
const revokeSession=uid=>{for(const [k,s] of sessions)if(s.uid===uid)sessions.delete(k)}
function settings(body,o){
 const {role='Consulta',person=[],sites=[]}=body
 if(!['Consulta','Colaborador','Supervisor'].includes(role)||!Array.isArray(sites)||!sites.every(s=>typeof s==='string'&&s&&o.sites.includes(s)))return
 if(role!=='Consulta'&&(!Array.isArray(person)||person.length!==4||!person.every(s=>typeof s==='string'&&s.trim()&&s.length<=120)))return
 if(role==='Supervisor'&&sites.length)return
 return {role,person:role==='Consulta'?[]:person.map(s=>s.trim()),sites:[...new Set(sites)]}
}
const storeMember=(id,p)=>db.query('INSERT OR REPLACE INTO members VALUES(?,?)').run(id,JSON.stringify(p))
const areaAt=(o,s)=>s?o.bySite?.find(t=>t.site===s):o
const allowed=(p,o,s)=>p.sites.length?!!s&&p.sites.includes(s)&&o.sites.includes(s):s===''||o.sites.includes(s)
const questionsFor=t=>criteria.filter(q=>q[4]==='General'||q[4]===t?.profile)
const activeTask=(t,k)=>t?.actions&&Object.hasOwn(t.actions,k)&&(k.startsWith('manual-')||questionsFor(t).some(q=>q[0]===k))?t.actions[k]:null
const answersFor=q=>[...(q[3].includes('Likert')?['1','2','3','4','5']:['Sí','No']),...(['P013','P035','P041','P053','P067','P084'].includes(q[0])?[]:['No aplica'])]
function scopeView(o,p){
 if(!p.sites.length)return clientView(o)
 const view=clientView({...o,rows:o.rows.filter(r=>allowed(p,o,r.site)),bySite:o.bySite?.filter(t=>allowed(p,o,t.site))})
 view.reviews.shift()
 return view
}
const workPage=await Bun.file('work.html').text()
const admin={uid:'admin',login:'admin',role:'Administrador',person:['Administrador','Administración','—','—'],sites:[]}
const canReview=p=>p.role==='Supervisor'||p.role==='Administrador'
function inbox(o,p){
 let records=db.query('SELECT payload FROM submissions WHERE org=? AND (author=? OR (?=1 AND status<>?)) ORDER BY rowid DESC').all(o.id,p.uid,+canReview(p),'Borrador')
 return records.map(r=>JSON.parse(r.payload)).filter(r=>allowed(p,o,r.site))
}
function taskAllowed(t,p){return t&&t.state!=='Cerrada'&&(canReview(p)||t.assignee===p.uid)}
function workspace(o,p){
 const areas=[...(!p.sites.length?['']:[]),...o.sites].filter(s=>allowed(p,o,s)).map(site=>{
 const t=areaAt(o,site)
 const tasks=Object.keys(t?.actions||{}).filter(k=>taskAllowed(activeTask(t,k),p)).map(id=>{
 const {task,owner,due,progress,procedure,target}=t.actions[id]
 return {id,task,owner,due,progress,procedure,target}
 })
 return {site,tasks,questions:questionsFor(t).map(q=>[q[0],q[2],answersFor(q),t?.answers?.[q[0]]||''])}
 })
 return {me:p,org:o.id,name:o.name,areas,scopes:[1,2,3].filter(n=>!o.hiddenCarbon?.includes(n)),metrics:o.metrics.map(({id,name,unit,goal,dir})=>({id,name,unit,goal,dir})),items:inbox(o,p)}
}
function check(v,msg='Revisa los datos y los permisos de la cuenta.'){if(!v)throw new Error(msg)}
function clean(s,n=180){check(typeof s==='string'&&s.trim()&&s.length<=n);return s.trim()}
function amount(x){check((typeof x==='number'||typeof x==='string'&&x.trim())&&Number.isFinite(+x)&&+x>=0&&+x<=1e15,'Revisa el valor numérico.');return +x}
function draftItem(o,p,d){
 check(typeof d.site==='string'&&allowed(p,o,d.site))
 check(['Medición','Emisión','Cuestionario','Avance'].includes(d.kind)||p.role==='Supervisor'&&['Meta','Indicador'].includes(d.kind))
 const item={}
 for(const k of ['kind','site','ref','date','value','factor','source','scope','name','unit','question','answer','task','progress','metric','agg','dir','goal','description','dim']){
 if(d[k]!=null){check(['string','number'].includes(typeof d[k])&&String(d[k]).length<=500);item[k]=d[k]}
 }
 return item
}
function validate(o,p,d){
 const {kind,site}=d
 check(typeof site==='string'&&allowed(p,o,site))
 let x={kind,site,ref:clean(d.ref,500)}
 const t=areaAt(o,site),m=o.metrics.find(m=>m.id===d.metric)
 if(kind==='Medición'||kind==='Emisión'){
 check(site&&typeof d.date==='string'&&/^(19|20|21|22)\d\d-\d\d-\d\d$/.test(d.date)&&Number.isFinite(Date.parse(d.date))&&new Date(d.date).toISOString().startsWith(d.date))
 x.date=d.date;x.value=amount(d.value)
 if(kind==='Medición'){check(m);x.metric=m.id;x.label=m.name;x.unit=m.unit}
 else{
 check([1,2,3].includes(+d.scope)&&!o.hiddenCarbon?.includes(+d.scope),'Revisa los alcances activos de la empresa.')
 Object.assign(x,{scope:+d.scope,name:clean(d.name),source:clean(d.source),unit:clean(d.unit),factor:amount(d.factor)})
 }
 check(!o.rows.some(r=>r.site===site&&r.date===x.date&&r.ref===x.ref&&(x.metric?r.metric===x.metric:r.name===x.name)),'Ya hay un registro con esa referencia, contrato y fecha.')
 }else if(kind==='Cuestionario'){
 const q=questionsFor(t).find(q=>q[0]===d.question)
 check(q&&answersFor(q).includes(d.answer))
 Object.assign(x,{question:q[0],label:q[2],answer:d.answer,previous:t?.answers?.[q[0]]||''})
 }else if(kind==='Avance'){
 const task=activeTask(t,d.task)
 check(taskAllowed(task,p)&&amount(d.progress)<=100)
 Object.assign(x,{task:d.task,label:task.task,progress:+d.progress,previous:task.progress||0})
 }else{
 check(p.role==='Supervisor'&&!site)
 x.goal=amount(d.goal);check(['≤','≥'].includes(d.dir));x.dir=d.dir
 if(kind==='Meta'){check(m);Object.assign(x,{metric:m.id,label:m.name,unit:m.unit,previous:m.goal,priorDir:m.dir})}
 else{
 check(kind==='Indicador'&&['Ambiental','Social','Gobernanza'].includes(d.dim)&&['Promedio','Suma'].includes(d.agg))
 Object.assign(x,{name:clean(d.name),unit:clean(d.unit),dim:d.dim,agg:d.agg,description:clean(d.description)})
 check(!o.metrics.some(m=>m.name.toLowerCase()===x.name.toLowerCase()),'Ya existe este indicador.')
 }
 }
 return x
}
function publish(o,r){
 const {kind,site,ref}=r.item,x=r.item
 const audit={creator:r.person,person:r.person,date:r.sent,origin:'Equipo',login:r.login,reviewer:r.by,approved:r.decided,submission:r.id}
 if(kind==='Medición'||kind==='Emisión'){
 const row={site,date:x.date,value:x.value,ref,id:r.id,audit}
 if(x.metric)row.metric=x.metric
 else Object.assign(row,{name:x.name,unit:x.unit,factor:x.factor,scope:x.scope,source:x.source})
 o.rows.push(row)
 }else if(kind==='Indicador'){
 const {name,description,unit,dim,agg,dir,goal}=x
 o.metrics.push({id:r.id,name,description,unit,dim,agg,dir,goal,owner:r.person[0],audit})
 }else if(kind==='Meta'){
 const m=o.metrics.find(m=>m.id===x.metric)
 m.goal=x.goal;m.dir=x.dir;m.audit??={}
 ;(m.audit.edits??=[]).push({...audit,kind:'Meta'})
 }else{
 let t=areaAt(o,site)
 if(!t){t={site,answers:{}};(o.bySite??=[]).push(t)}
 if(kind==='Cuestionario'){
 ;(t.answers??={})[x.question]=x.answer
 ;(t.proofs??={})[x.question]={audit,answer:x.answer,ref,who:r.by.login,state:'Aceptada',date:nowDay()}
 }else{
 const job=t.actions[x.task]
 job.progress=x.progress;job.state=x.progress===100?'En revisión':'En curso';job.date=nowDay()
 ;(job.logs??=[]).push({audit,progress:x.progress,note:r.login+' · '+ref,date:job.date,owner:job.owner,due:job.due,start:job.start,state:job.state})
 }
 }
}
function mutateTeam(document,o,p,b){
 const old=b.id&&db.query('SELECT payload,attachment FROM submissions WHERE id=? AND org=?').get(clean(b.id),o.id)
 const prior=old&&JSON.parse(old.payload)
 if(b.id)check(prior&&prior.version===b.version&&allowed(p,o,prior.site),'La entrega cambió. Actualiza la bandeja.')
 const now=new Date().toISOString(),version=crypto.randomUUID()
 if(['Aprobado','Rechazado'].includes(b.status)){
 check(canReview(p)&&prior?.status==='Pendiente'&&prior.author!==p.uid)
 const next={...prior,version,status:b.status,by:{login:p.login,uid:p.uid,person:p.person},decided:now,comment:b.status==='Rechazado'?clean(b.comment,500):''}
 if(b.status==='Aprobado'){
 const account=db.query('select * from readers where uid=?').get(prior.author)
 check(account&&account.org===o.id&&account.expiry>=nowDay(),'El autor ya no tiene acceso activo.')
 const author={...member(prior.author),uid:prior.author}
 check(['Supervisor','Colaborador'].includes(author.role)&&JSON.stringify(validate(o,author,prior.item))===JSON.stringify(prior.item),'El dato de origen cambió. Rechaza la entrega y solicita su actualización.')
 publish(o,next)
 const raw=JSON.stringify({...document,rev:document.rev+1})
 check(Buffer.byteLength(raw)<8*1024*1024,'Se alcanzó el límite del documento.')
 check(db.query('UPDATE esg SET doc=?,rev=rev+1 WHERE id=1 AND rev=?').run(raw,document.rev).changes,'Actualiza la bandeja.')
 }
 db.query('UPDATE submissions SET status=?,payload=? WHERE id=?').run(next.status,JSON.stringify(next),next.id)
 }else{
 check(p.uid!=='admin'&&['Pendiente','Borrador'].includes(b.status))
 if(prior)check(prior.author===p.uid&&prior.status==='Borrador')
 const item=b.status==='Borrador'?draftItem(o,p,b.item):validate(o,p,b.item)
 let file=old?.attachment||null,fileName=prior?.fileName||''
 if(b.removeFile){file=null;fileName=''}
 if(b.file){
 file=clean(b.file,2800000);fileName=clean(b.fileName)
 check(Buffer.from(file,'base64').length<=2097152&&/^[A-Za-z0-9+/]+=*$/.test(file)&&/^(JVBERi0|iVBORw0KGgo|\/9j\/)/.test(file),'Adjunta un PDF, PNG o JPG de hasta 2 MB.')
 }
 const row={id:prior?.id||crypto.randomUUID(),version,site:item.site,item,status:b.status,login:p.login,person:p.person,author:p.uid,sent:now,fileName}
 if(prior)db.query('UPDATE submissions SET status=?,payload=?,attachment=? WHERE id=?').run(row.status,JSON.stringify(row),file,row.id)
 else db.query('INSERT INTO submissions VALUES(?,?,?,?,?,?)').run(row.id,o.id,p.uid,row.status,JSON.stringify(row),file)
 }
 log(p.login,o.id,b.status+' · '+(prior?.item.kind||b.item.kind))
}
function handleTeam(req,url,p,body,reply){
 const document=doc(),o=document?.orgs.find(x=>x.id===(p.uid==='admin'?url.searchParams.get('org'):p.org))
 if(!o||!['Administrador','Supervisor','Colaborador'].includes(p.role))return reply('',403)
 if(req.method==='GET'){
 const file=url.searchParams.get('file')
 if(file){
 const row=inbox(o,p).find(x=>x.id===file&&x.fileName)
 if(!row)return reply('',403)
 const data=db.query('SELECT attachment FROM submissions WHERE id=?').get(file).attachment
 return reply(Buffer.from(data,'base64'),200,'application/octet-stream',{'Content-Disposition':"attachment; filename*=UTF-8''"+encodeURIComponent(row.fileName).replaceAll("'","%27")})
 }
 return reply(JSON.stringify(workspace(o,p)),200,'application/json')
 }
 if(req.method!=='POST')return reply('',405)
 try{db.transaction(()=>mutateTeam(document,o,p,body))();return reply('ok')}
 catch(e){return reply(/^(Revisa|La entrega|Ya |El |Actualiza|Se alcanzó|Adjunta)/.test(e.message)?e.message:'No se pudo guardar la entrega.',400)}
}


const cities=JSON.parse(await Bun.file('comunas.json').text())
const feedCache=new Map()
async function feed(key,url,parse){
 const previous=feedCache.get(key)
 if(previous?.loading)return previous.loading
 if(previous?.until>Date.now())return previous.value
 const loading=(async()=>{
 try{
 const headers={'User-Agent':'ESG4000/1.0 https://esg-4000-production.up.railway.app/'}
 if(previous?.modified)headers['If-Modified-Since']=previous.modified
 const res=await fetch(url,{headers,signal:AbortSignal.timeout(6500)})
 if(!res.ok&&res.status!==304)throw Error()
 const value=res.status===304?previous.value:parse(await res.text())
 const until=Math.max(Date.now()+3600000,Date.parse(res.headers.get('expires'))||0)
 feedCache.set(key,{value,until,modified:res.headers.get('last-modified')||previous?.modified})
 return value
 }catch{
 const value=previous?.value||null
 feedCache.set(key,{value,until:Date.now()+180000})
 return value
 }
 })()
 feedCache.set(key,{loading})
 return loading
}
const channels=[
 ['Ministerio del Medio Ambiente','https://mma.gob.cl/feed/','mma.gob.cl','Chile'],
 ['Mongabay Latam','https://es.mongabay.com/feed/','es.mongabay.com','Mundo'],
 ['EFEverde','https://efeverde.com/feed/','efeverde.com','Mundo'],
 ['Noticias ONU','https://news.un.org/feed/subscribe/es/news/topic/climate-change/feed/rss.xml','news.un.org','Mundo']
]
function parseNews(xml,[source,,domain,section]){
 const clean=s=>s.replace(/<!\[CDATA\[|\]\]>/g,'').replace(/<[^>]+>/g,'').replace(/&#(\d+);/g,(_,n)=>String.fromCharCode(+n)).replaceAll('&amp;','&').replaceAll('&quot;','"').replaceAll('&nbsp;',' ').replace(/\s+/g,' ').trim()
 const articles=Array.from(xml.matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/gi),([_,s])=>{
 const part=tag=>clean(s.split('<'+tag+'>')[1]?.split('</'+tag+'>')[0]||'')
 const title=part('title').slice(0,210),time=Date.parse(part('pubDate')||part('dc:date'))
 try{
 const url=new URL(part('link'))
 if(!title||url.protocol!=='https:'||url.hostname.replace(/^www\./,'')!==domain||url.pathname==='/'||!(time>0&&time<=Date.now()+3600000))return
 url.search='';url.hash=''
 return {title,url:url.href,time,source,section:/\bchile(?:n[oa]s?)?\b/i.test(title)?'Chile':section}
 }catch{}
 }).filter(Boolean)
 if(!articles.length)throw Error()
 return articles.sort((a,b)=>b.time-a.time).slice(0,12)
}
function headlines(articles){
 const unique=new Map()
 for(const x of articles)if(!unique.has(x.url))unique.set(x.url,x)
 const byRegion=region=>{
 const input=[...unique.values()].filter(x=>x.section===region)
 const rank=x=>x.time+(/ozono|clim[áa]|calor|temperatura|sequía|emisiones|carbono|energía|biodiversidad|residuos|recicla|incendio/i.test(x.title)?2*86400000:0)
 input.sort((a,b)=>rank(b)-rank(a))
 const selected=[]
 while(input.length&&selected.length<6){
 const i=input.findIndex(x=>!selected.slice(-2).some(r=>r.source===x.source)&&selected.length<3&&Date.now()-x.time<14*86400000)
 selected.push(...input.splice(Math.max(0,i),1))
 }
 return selected
 }
 const cl=byRegion('Chile'),world=byRegion('Mundo')
 return Array.from({length:6},(_,i)=>[cl[i],world[i]]).flat().filter(Boolean)
}

async function localFeed(req,reply){
 const id=new URL(req.url).searchParams.get('city')
 if(id===null){
 const feeds=await Promise.all(channels.map(c=>feed(c[0],c[1],xml=>parseNews(xml,c))))
 const news=headlines(feeds.filter(Boolean).flat())
 return reply(JSON.stringify({cities:cities.map(c=>c[0]),news:news||[]}),200,'application/json')
 }
 const c=cities[Number(id)]
 if(!c)return reply('',400)
 const [,lat,lon]=c
 const rows=await feed(c[0],'https://api.met.no/weatherapi/locationforecast/2.0/compact?lat='+lat+'&lon='+lon,s=>{
 const list=JSON.parse(s).properties.timeseries.slice(0,30).map(x=>({time:Date.parse(x.time),temp:x.data.instant.details.air_temperature,wind:x.data.instant.details.wind_speed,rain:x.data.next_1_hours?.details?.precipitation_amount,sky:x.data.next_1_hours?.summary?.symbol_code||''}))
 if(!list.length)throw Error()
 return list
 })
 const now=Date.now(),row=rows?.find(x=>x.time>now-3600000&&x.time<now+3600000&&Number.isFinite(x.temp))
 return reply(JSON.stringify(row?{...row,forecast:rows.filter(x=>[3,6,9].includes((x.time-row.time)/3600000)).map(x=>[x.time,x.temp])}:null),200,'application/json')
}
const welcome=(await Bun.file('welcome.html').text()).replace('/*PLACES*/[]',()=>JSON.stringify(cities.map(([n,,,region])=>[n,region])).replaceAll('<','\\u003c'))
const portalReport=await Bun.file('dist/report.js').text()
function homeView(template,home){
 return template.replace('</html>',()=> (home?welcome:'')+(template===portal?'<script>'+portalReport+'</script>':'')+'</html>')
}


Bun.serve({port:Number(Bun.env.PORT||3000),maxRequestBodySize:8*1024*1024,async fetch(req){
 const path=new URL(req.url).pathname,post=req.method==='POST'
 const reply=(body='',status=200,type='text/plain',headers={})=>new Response(body,{status,headers:{'Content-Type':type+'; charset=utf-8','Cache-Control':'no-store','X-Frame-Options':'DENY','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; object-src 'none'",...headers}})
 if(path==='/health')return reply('ok')
 if(post&&req.headers.get('content-type')!=='application/json')return reply('',415)
 let sid=req.headers.get('cookie')?.match(/(?:^|; )esg=([a-f0-9-]+)/)?.[1]
 let session=sessions.get(sid),authed=session?.until>Date.now()
 if(path==='/equipo'&&!authed)return reply('',303,'text/plain',{Location:'/'})
 if(!post&&(path==='/'||path==='/resultados')){
  if(!authed)return path==='/'?reply(login,200,'text/html'):reply('',303,'text/plain',{Location:'/'})
  if(!session.uid)return reply(html,200,'text/html')
  const role=member(session.uid).role
  return reply(homeView(path==='/'&&['Colaborador','Supervisor'].includes(role)?workPage:portal,path==='/'),200,'text/html')
 }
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
 if(user==='admin')user=''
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

 if(path==='/local'&&req.method==='GET')return localFeed(req,reply)
 if(path==='/equipo'&&req.method==='GET'){
  if(session.uid&&member(session.uid).role==='Consulta')return reply(homeView(portal,true),200,'text/html')
  return reply(workPage,200,'text/html')
 }
 if(!session.uid&&path==='/team')return handleTeam(req,new URL(req.url),admin,body,reply)
 if(session.uid){
  const account=db.query('select login,org,expiry from readers where uid=?').get(session.uid)
  if(!account||account.expiry<nowDay()){sessions.delete(sid);return reply('',401)}
  const p={...member(session.uid),uid:session.uid,org:account.org,login:account.login}
  if(path==='/team')return handleTeam(req,new URL(req.url),p,body,reply)
  if(path!=='/summary'||req.method!=='GET')return reply('',403)
  const org=doc()?.orgs.find(x=>x.id===account.org)
  if(!org)return reply('',403)
  const summary=scopeView(org,p)
  return reply(JSON.stringify({...summary,role:p.role,limited:!!p.sites.length,contracts:p.sites.filter(s=>s&&org.sites.includes(s)),login:p.login,person:p.person||[]}),200,'application/json')
 }
 if(path==='/access'){
  if(post){
   if(body?.revoke){
    const old=db.query('select * from readers where uid=?').get(body.revoke)
    if(!old)return reply('',404)
    db.query('delete from members where uid=?').run(body.revoke)
    db.query('delete from readers where uid=?').run(body.revoke)
    for(let [key,v] of sessions)if(v.uid===body.revoke)sessions.delete(key)
    log(old.login,old.org,'Acceso revocado')
    return reply('ok')
   }
   const {name,org,expiry}=body||{}
   const company=doc()?.orgs.find(o=>o.id===org)
   if(!company||name==='admin'||typeof name!=='string')return reply('',400)
   const prefs=settings(body,company)
   if(!prefs)return reply('',400)
   if(body.modify){
    const old=db.query('SELECT uid FROM readers WHERE uid=? AND org=? AND login=?').get(body.modify,org,name)
    if(!old)return reply('',404)
    storeMember(old.uid,prefs);revokeSession(old.uid);log(name,org,'Perfil actualizado · '+prefs.role)
    return reply('ok')
   }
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
   const uid=crypto.randomUUID()
   const created=db.transaction(()=>{
    const result=db.query('insert or ignore into readers values(?,?,?,?,?)').run(uid,name,org,hash,expiry)
    if(result.changes)storeMember(uid,prefs)
    return result.changes
   })()
   if(!created)return reply('',409)
   log(name,org,'Cuenta creada')
   return reply('ok')
  }
  return reply(JSON.stringify({accounts:db.query('SELECT uid,login,org,expiry FROM readers ORDER BY login').all().map(x=>({...x,...member(x.uid)})),history:db.query('SELECT * FROM events ORDER BY id DESC LIMIT 80').all()}),200,'application/json')
 }


 if(path==='/api'){
 if(!post)return reply(db.query('select doc from esg where id=1').get().doc,200,'application/json')
 if(!Array.isArray(body?.orgs)||(!body.orgs.length&&!body.bin?.some(x=>x.org))||!Number.isInteger(body.rev))return reply('',400)
 const before=doc()
 let result=db.query('update esg set doc=?,rev=rev+1 where id=1 and rev=?').run(JSON.stringify({...body,rev:body.rev+1}),body.rev)
 if(result.changes){
  // Nunca heredar permisos de un contrato eliminado al reutilizar su nombre.
  for(const old of before?.orgs||[]){
   const current=body.orgs.find(o=>o.id===old.id)
   if(!current||!old.sites.some(s=>!current.sites.includes(s)))continue
   for(const {uid} of db.query('SELECT uid FROM readers WHERE org=?').all(old.id)){
    const pref=member(uid)
    if(!pref.sites.some(s=>!current.sites.includes(s)))continue
    pref.sites=pref.sites.filter(s=>current.sites.includes(s))
    if(!pref.sites.length)pref.sites=[null]
    storeMember(uid,pref);revokeSession(uid)
   }
  }
  const active=new Set(body.orgs.map(o=>o.id))
  for(let [k,v] of sessions)if(v.uid&&!active.has(db.query('SELECT org FROM readers WHERE uid=?').get(v.uid)?.org))sessions.delete(k)
 }
 return reply('',result.changes?200:409)
 }
 return reply('',404)
}})

