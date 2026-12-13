import {mechanics} from './mechanics.mjs'
import {processes,parts} from './processes.mjs'
import {machine} from './machine.mjs'

export const courses=[
 {title:'Вычислительная механика',short:'Вычмех',units:['Напряжения и деформации','Теория упругости','Закон Гука и растяжение','Стержни и прочность','Метод сил, перемещения и МКЭ','Расчётные программы']},
 {title:'Теория вероятностей',short:'Тервер',units:parts},
 {title:'Машинное обучение и интеллектуальные системы',short:'МОИИС',units:['Модели и ряды','Рекомендации','Математика','Python','Данные и разметка','Оптимизация','Регрессия и классификация','Глубокое обучение','Текст и NLP','Компьютерное зрение','Генеративные модели','AutoML','Фабрика данных','Языковые модели']}
]
export const items=[]
export const topics=[]
function topic(c,u,no,title,body,ref=''){
 const t={c,u,no,title,body,ref,ids:[],idx:topics.length}
 topics.push(t)
 return (id,mode,task)=>{
  items[id]={id,t,mode,task}
  t.ids.push(id)
 }
}
for(const m of mechanics){
 const add=topic(0,m.block,m.n,m.title,m.answer,(m.lectures.length===1?'Лекция ':'Лекции ')+m.lectures.join(', '))
 m.quiz.forEach((q,i)=>add(10*m.n+i,'test',()=>({question:q[0],answers:q.slice(1,-1),why:q.at(-1)})))
 add(10*m.n+9,'oral',()=>({question:m.title,why:m.answer}))
}
const variants=Array.from({length:6},(_,seed)=>processes(seed))
variants[0].forEach((p,i)=>{
 const add=topic(1,p.part,i+1,p.title,p.rule,'Учебный аналог')
 add(400+i,'test',(seed=0)=>variants[seed][i])
 add(500+i,'oral',()=>({question:p.title+'. Сформулируй правило и условия его применения.',why:p.rule}))
})
machine.forEach(([question,a,b,c,why,check],i)=>{
 const u=[8,15,28,50,60,70,80,90,100,110,120,130,140,149].findIndex(x=>i<x)
 const add=topic(2,u,i+1,question,a+'. '+why,'Список '+(i<50?'1':'2')+' · № '+(i<50?i+1:i-49))
 add(600+i,'recall',(_seed,applied=false)=>applied
   ?{question:check[0],answers:check.slice(1,4),why:check[4]||why}
   :{question,answers:[a,b,c],why})
})
export const bank=items.filter(Boolean)
export function shuffle(a){
 const b=a.slice()
 for(let i=b.length-1;i>0;--i){
  const j=Math.floor(Math.random()*(i+1))
  ;[b[i],b[j]]=[b[j],b[i]]
 }
 return b
}
export function gradeAnswer(q,task,score){
 const methodWrong=task.methods&&q.first!==0
 const grade=methodWrong?0:score===2&&(q.assisted||q.guess)?1:score
 const err=methodWrong?1:!grade?task.methods?2:3:grade===1?4:0
 return {grade,err}
}
export function retryLater(run,id){
 if(run.mode==='exam'||run.retries?.includes(id))return
 run.retries??=[]
 run.retries.push(id)
 run.queue.splice(run.pos+4,0,id)
}
export const day=86400000
export function history(events){
 const map={}
 for(const [time,id,grade,err,seed] of events){
  const prev=map[id]
  // Repeating an already answered question immediately cannot advance its interval.
  const level=grade<2?0:!prev?.level?1:time<prev.due?prev.level:Math.min(6,prev.level+1)
  const due=level?(prev?.level&&time<prev.due?prev.due:time+[0,1,3,7,14,30,60][level]*day):time+(grade?30:5)*60000
  map[id]={time,grade,level,due,err,seed}
 }
 return map
}
export function select(pool,h,count,now=Date.now()){
 const rank=i=>!h[i.id]?2:h[i.id].due<=now?(h[i.id].grade<2?0:1):3
 const candidates=shuffle(pool).sort((a,b)=>rank(a)-rank(b)||(h[a.id]?.due||0)-(h[b.id]?.due||0))
 const chosen=[]
 while(chosen.length<count && candidates.length){
  const firstRank=rank(candidates[0])
  const samePriority=x=>rank(x)===firstRank
  const last=chosen.at(-1)
  let j=candidates.findIndex(x=>samePriority(x)&&x.t.u!==last?.t.u&&!chosen.some(i=>i.t===x.t))
  if(j<0)j=candidates.findIndex(x=>samePriority(x)&&!chosen.some(i=>i.t===x.t))
  if(j<0)j=candidates.findIndex(x=>samePriority(x)&&x.t!==last?.t)
  chosen.push(candidates.splice(Math.max(0,j),1)[0])
 }
 return chosen
}
export function numeric(input){
 const s=String(input).trim().replaceAll('−','-').replaceAll(',','.').replace(/\s*\/\s*/g,'/')
 if(!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:\/[+-]?(?:\d+\.?\d*|\.\d+))?$/.test(s)) return NaN
 const [a,b=1]=s.split('/').map(Number)
 return b && Number.isFinite(a)&&Number.isFinite(b)?a/b:NaN
}
export function correct(x,y){
 return Number.isFinite(x)&&Math.abs(x-y)<=0.00050000001
}
// Immutable attempts are merged by value. Reject unknown ids and malformed imports.
export function merge(...sets){
 const m=new Map()
 for(const set of sets){
  if(!Array.isArray(set)||set.length>100000)throw Error('size')
  for(const row of set){
   if(!Array.isArray(row)||row.length!==5||!row.every(Number.isSafeInteger))throw Error('row')
   const [t,id,g,e,v]=row
   if(t<1e12||t>Date.now()+day||!items[id]||g<0||g>2||e<0||e>4||v<0||v>5)throw Error('value')
   const key = [t,id,v].join(',')
   if(!m.has(key)||m.get(key)[2]>g)m.set(key,row)
  }
 }
 return Array.from(m.values()).sort((a,b)=>a[0]-b[0]||a[1]-b[1]||b[2]-a[2]||a[3]-b[3]||a[4]-b[4])
}
export function encode(events){
 let last=0
 const bytes=[1]
 function push(n){while(n>=128){bytes.push(n%128+128);n=Math.floor(n/128)}bytes.push(n)}
 for(const [t,id,g,e,v] of events){
  push(t-last);last=t;push(id);push(g+3*e+15*v)
 }
 let s=''
 for(const b of bytes)s+=String.fromCharCode(b)
 return btoa(s).replaceAll('+','-').replaceAll('/','_').replaceAll('=','')
}
export function decode(s){
 if(s.length>2000000)throw Error()
 const data=atob(s.replaceAll('-','+').replaceAll('_','/'))
 let i=0,t=0
 function pop(){
  let x=0,p=1
  for(;;){
   if(i>=data.length||p>2**49)throw Error()
   const b=data.charCodeAt(i++)
   x+=p*(b%128)
   if(b<128)return x
   p*=128
  }
 }
 if(pop()!==1)throw Error()
 const rows=[]
 while(i<data.length){
  t+=pop()
  const id=pop(),a=pop()
  rows.push([t,id,a%3,Math.floor(a/3)%5,Math.floor(a/15)])
 }
 return merge(rows)
}
