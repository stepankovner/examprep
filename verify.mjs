import {dbGrade,dbDeck,dbNorm,dbBank,contrasts} from './db.mjs'
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,copyFileSync,mkdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {courses,gradeAnswer,retryLater,bank,topics,merge,encode,decode,history,day,select,correct,numeric} from './engine.mjs'
import {qr} from './qr.mjs'
import {processes} from './processes.mjs'
assert.deepEqual([0,1,2].map(c=>topics.filter(t=>t.c===c).length),[30,39,30])
assert.deepEqual([0,1,2].map(c=>bank.filter(i=>i.t.c===c).length),[133,78,30])
for(const t of topics){
 assert.ok(t.ids.length&&t.title.length&&t.body.length)
 for(const id of t.ids)assert.equal(bank.find(i=>i.id===id).t,t)
}
for(const i of bank)for(let seed=0;seed<6;seed++){
 const d=i.task(seed)
 assert.ok(d.question&&d.why)
 if(i.mode==='oral'||i.t.c===3) continue
 if(d.methods)assert.ok(d.rule&&d.cue&&d.ask)
 for(const arr of d.methods?[d.methods,d.result]:[d.answers]){
  if(typeof arr==='number'){assert.ok(Number.isFinite(arr));continue}
  assert.ok([3,4].includes(arr.length)&&arr.every(s=>s.trim()))
  assert.equal(arr.length,new Set(arr).size)
 }
}
for(let seed=0;seed<6;seed++){
 const n=seed+2,k=n+1,p=processes(seed)
 const expected={1:4*k-2*n,2:9*(2*n)**2/12,3:n*k,4:n*k*k+1,5:-n/Math.sqrt(n*n*k*k),6:1/(1+n*n),7:3*n*(2*n),8:4+9*n*n-2*n,9:n+8,10:n*n,11:2*n,12:2*n*n,13:4*n,14:n,15:12**2*n+4**2,16:2*n*4-1,17:2*n,18:(n**3/3)**2,19:1/(n*n),20:n*27/3,23:2*(seed%2),25:seed%2?n:0,26:1,27:-n,28:(n/(1+n*n))**2,29:2*n*(k-k**3/(3*k*k)),31:0,32:n*2,33:n,34:4*n,35:seed%2?-1:1,37:4*n,38:k+n*n}
 for(const [i,x] of Object.entries(expected))assert.ok(Math.abs(p[i].result-x)<1e-8,'Problem '+i)
 assert.equal(Object.keys(expected).length,p.filter(r=>typeof r.result==='number').length)
}
assert.ok(correct(numeric('−1 / 3'),-1/3)&&correct(numeric('0,333'),1/3))
for(const s of ['','1/0','1 2','2/3/1','+','NaN','1e20'])assert.ok(!Number.isFinite(numeric(s)))
const t=Date.now()-10*day
const a=[t,400,2,0,0],b=[t+day,400,2,0,1],wrong=[t+day+1,401,0,1,2]
assert.equal(history([a,b])[400].due,t+4*day)
assert.equal(history([a,[t+50,400,2,0,3]])[400].level,1)
assert.equal(history([a,[t+day,400,1,4,1]])[400].level,0)
assert.equal(select(bank,history([wrong]),1)[0].id,401)
assert.deepEqual(merge([a],[a,b],[wrong]),[a,b,wrong])
assert.equal(merge([a],[[t,400,1,4,0]])[0][2],1)
const events=bank.map(({id},i)=>[t+123456*i,id,i%3,i%5,i%6])
assert.deepEqual(decode(encode(events)),events)
assert.throws(()=>decode('X'))
assert.throws(()=>merge([[t,999,0,1,1]]))
assert.ok(qr('https://stepankovner.github.io/examprep/#p='+encode(events.slice(0,100))).length>20)
const mc=bank.filter(i=>i.t.c===2).map(i=>i.task(0,true))
assert.equal(new Set(mc.map(d=>d.question)).size,30)
for(const d of mc){
 assert.ok(d.why.trim()&&d.question.trim())
 assert.equal(d.answers.length,4)
 assert.equal(new Set(d.answers).size,4)
}
assert.deepEqual(merge([a,[t,600,2,0,1],[t,748,1,4,0]]),[a])
assert.equal(mc[10].answers[0],'Он всегда работает хуже, чем одиночное дерево.')
assert.deepEqual(mc,bank.filter(i=>i.t.c===2).map(i=>i.task()))
for(const i of bank){
 assert.ok(courses[i.t.c].units[i.t.u])
 assert.ok(!/undefined|NaN/.test(JSON.stringify(i.task(0))))
}
const app=readFileSync('app.mjs','utf8')
assert.doesNotMatch(app,/День |6 дней|m\.day/)
const mech=bank.filter(i=>i.t.c===0&&i.mode==='test')
for(let j=0;j<50;j++){
 const mix=select(mech,{},30)
 assert.equal(new Set(mix.map(x=>x.t.no)).size,30)
 assert.notEqual(mix[0].t.u,mix[1].t.u)
}
const run={mode:'test',queue:[10,11,12,13,14],pos:0}
retryLater(run,10);retryLater(run,10)
assert.deepEqual(run.queue,[10,11,12,13,10,14])
const exam={mode:'exam',queue:[10],pos:0}
retryLater(exam,10)
assert.equal(exam.queue.length,1)
for(const q of [{assisted:true},{guess:true}])assert.equal(gradeAnswer(q,{},2).grade,1)
assert.deepEqual(gradeAnswer({first:1},processes()[0],2),{grade:0,err:1})
assert.deepEqual(gradeAnswer({first:0},processes()[0],0),{grade:0,err:2})
assert.equal(history([wrong])[401].due,wrong[0]+300000)
assert.equal(history([[t,401,1,4,1]])[401].due,t+1800000)
assert.deepEqual(merge(merge([a],[b]),[a]),merge([b],[a]))
for(const seed of [0,1,2,3,4,5]){
 const ps=processes(seed)
 assert.equal(ps[36].result[0],'Не определена')
 assert.equal(ps[21].result[0].startsWith('Да'),seed%2===0)
 assert.equal(ps[24].result[0].startsWith('Нет'),true)
}
const db=bank.filter(i=>i.t.c===3)
assert.equal(db.length,274)
assert.equal(new Set(dbBank.map(d=>d.id)).size,274)
for(const [key,n] of Object.entries({all:274,exam:116,l12:99,l35:43,l68:38,ddb:31})){
 const deck=dbDeck(db,key)
 assert.equal(new Set(deck).size,n)
 assert.deepEqual(deck,dbDeck(db,key))
}
for(const [, ,ids] of contrasts)for(const id of ids)assert.ok(dbBank.some(d=>d.id===id))
for(const d of dbBank){
 assert.ok(d.solution.length)
 assert.ok(!dbGrade(d,[]))
 assert.ok(!dbGrade(d,['?']))
 if(d.kind!=='text')for(const x of d.solution)assert.ok(d.options.includes(x))
 if(d.kind==='match')assert.equal(d.left.length,d.solution.length)
 if(d.confidence==='review')continue
 if(d.kind==='text')for(const s of d.solution)assert.ok(dbGrade(d,[s]))
 else {
  assert.ok(dbGrade(d,d.solution))
  assert.ok(!dbGrade(d,d.solution.slice(1)))
  if(d.kind==='multi')assert.ok(dbGrade(d,[...d.solution].reverse()))
 }
}
assert.equal(dbNorm('db.users.find({ "age": { "$gt": 25 } });'),dbNorm('db.users.find({age:{$gt:25}})'))
assert.notEqual(dbNorm('db.users.find({a:"A"})'),dbNorm('db.users.find({a:"a"})'))
console.log('Verified 515 items, 30 exam questions, 6 parameter sets, scoring, retries, scheduler, merges and QR.')
if(process.argv.includes('--build')){
 const dest='dist/'
 mkdirSync(dest,{recursive:true})
 const sw=readFileSync('sw.js','utf8')
 const hash=createHash('sha256').update(sw)
 for(const f of ['index.html','terver.html','app.mjs','engine.mjs','oral-bank.mjs','oral.mjs','db.mjs','db-bank.mjs','machine.mjs','mechanics.mjs','processes.mjs','qr.mjs','drawing.mjs','style.css','icon.svg','touch.png','app.webmanifest']){
  assert.ok(sw.includes("'./"+f+"'"))
  copyFileSync(f,dest+f)
  hash.update(readFileSync(f))
 }
 writeFileSync(dest+'sw.js',sw.replace('RELEASE',hash.digest('hex').slice(0,16)))
}
// Oral mechanics shares the main event log, including per-part ratings and ticket switches.
import {B,keys,ids,forms} from './oral-bank.mjs'
import {mount} from './oral.mjs'
assert.equal(B.filter(b=>b.day<=3).length,15)
assert.equal(B.flatMap(b=>b.quiz).length,109)
assert.equal(ids.size,keys.size)
assert.equal(forms.length,23)
assert.ok(B.every(b=>b.parts.every(p=>p.length===2&&p.every(Boolean))))
const transfer=merge([...ids].map((id,i)=>[Date.now()-10000+i,id,2,0,0]))
assert.deepEqual(decode(encode(transfer)),transfer)
const els={}, handlers={}
const root={addEventListener:(name,fn)=>handlers[name]=fn,querySelector:q=>els[q]??={}}
globalThis.scrollTo=()=>{}
let log=[]
mount({attachShadow:()=>root},()=>history(log),data=>{log=merge(log,data)},false)
const click=cmd=>{
 assert.ok(els['#main'].innerHTML.includes('data-cmd="'+cmd+'"')||els['#rows']?.innerHTML.includes('data-cmd="'+cmd+'"'),cmd)
 const button={dataset:{cmd},parentNode:{children:[]}}
 handlers.click({target:{closest:()=>button}})
}
click('list()')
handlers.change({target:{type:'checkbox',dataset:{number:'15'},checked:true}})
assert.equal(log[0][1],keys.get('15t0'))
click('ticket(14)')
click("start('o',14)")
click('reveal(1)')
B[13].parts.forEach((_,i)=>click('mark('+i+',2,this)'))
click('finish()')
assert.equal(history(log)[149].grade,2)
click('home()')
assert.match(els['#main'].innerHTML,/16 \/ 30/)
for(const m of ['p','c','q','m','f']){
 click("start('"+m+"')")
 if(m==='f'){click('revealF()');click('next()')}
 if(m==='c'||m==='q'){click('choose(1)');click('next()')}
 click('home()')
}
click("start('w')")
assert.match(els['#main'].innerHTML,/Билет №/)
console.log('Verified mechanics modes, ticket selection, oral grading and progress transfer.')
