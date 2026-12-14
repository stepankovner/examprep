import {dbUnits,dbGrade,dbDeck,dbAnswer,dbLabel,dbRef,sources as dbSources,contrasts,archive} from './db.mjs'
import {courses,topics,items,bank,shuffle,history,select,merge,numeric,correct,encode,decode,gradeAnswer,retryLater} from './engine.mjs'
import {drawing} from './drawing.mjs'
import {qr} from './qr.mjs'
import {mount as mountOral} from './oral.mjs'
let refreshOral
const $=s=>document.querySelector(s), main=$('main'), modal=$('dialog')
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const math=s=>esc(s).replace(/([Rr])([ₓᵧ]+)|(D|m|σ|S)([ₓᵧᵤ])/g,(_,r,rr,d,dd)=>(r||d)+'<sub>'+(rr||dd).replaceAll('ₓ','X').replaceAll('ᵧ','Y').replaceAll('ᵤ','U')+'</sub>')
const btn=(a,s,cl='',arg='')=>`<button data-a="${a}" data-v="${arg}" class="${cl}"${['course','choose','dbPick'].includes(a)?' aria-pressed="'+(cl==='on'||cl.includes('chosen'))+'"':''}>${s}</button>`
const icon=(d)=>`<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`
const next=icon('M5 12h14m-6-6 6 6-6 6'), arrow=icon('M9 6l6 6-6 6')
const nav=[['home','Тренировка','M3 4h6q3 0 3 3 0-3 3-3h6v15h-6q-3 0-3 2 0-2-3-2H3zM12 7v14'],['stats','Прогресс','M4 20V12M12 20V4M20 20V8'],['sync','Перенос','M21 9a9 9 0 0 0-15-4L3 8m0-5v5h5M3 15a9 9 0 0 0 15 4l3-3m0 5v-5h-5']]
const modes={test:'Тест',recall:'Карточки',oral:'Устный ответ',exam:'Пробный экзамен',review:'Повторение',errors:'Работа над ошибками'}
const steps=['Самостоятельно','Ошибка в выборе способа','Способ верный, проверь результат','Ошибка в ответе','С подсказкой или неуверенно']
const actual=['Не получилось','С подсказкой или угадал','Самостоятельно']
const key='ep-v1-'
const warn=()=>$('#warning').textContent='Браузер не сохраняет данные. Скачай копию прогресса перед выходом.'
const storageKey=k=>key+(/^(run|block|mode)2$/.test(k)?'ml25-26-'+k:k)
function read(k,def){try{return JSON.parse(localStorage.getItem(storageKey(k))??'null')??def}catch{warn();return def}}
function save(k,v){try{localStorage.setItem(storageKey(k),JSON.stringify(v))}catch{warn()}}
let events=merge(read('log',[])), h=history(events), c=location.hash==='#db'?3:read('course',0), size=c===3?read('dbSize',20):read('size',10)
let page='home', unit=read('block'+c,-1), mode=read('mode'+c,defaultMode()), run, pending, toast, lastURL='',incoming
if(location.hash==='#db'){save('course',3);window.history.replaceState(null,'',location.pathname)}
if(c===2&&mode==='exam')size=1000
function defaultMode(){return 'test'}
function store(data){
 events=merge(events,read('log',[]),data)
 save('log',events)
 h=history(events)
}
window.addEventListener('storage',e=>{
 if(e.key===key+'log'){
  events=merge(events,read('log',[]));h=history(events)
  if(c===0&&page!=='sync'){refreshOral?.();return}
  if(!modal.open&&(page==='stats'||page==='sync')) render(page);else if(page==='home')updateFields()
 }
})
const seen=i=>h[i.id], weak=i=>seen(i)?.grade<2, due=i=>seen(i)?.due<=Date.now()
const all=()=>bank.filter(i=>i.t.c===c)
const current=()=>all().filter(i=>c===3?dbFilter(i):unit===-1||i.t.u===unit)
const same=(m,i)=>m==='errors'?weak(i):m==='review'?due(i):m==='oral'?i.mode==='oral':i.mode!=='oral'
const pool=()=>current().filter(i=>same(mode,i))
const count=(n,a='вопрос',b='вопроса',d='вопросов')=>n+' '+(n%100>=11&&n%100<=14?d:n%10===1?a:n%10>1&&n%10<5?b:d)
const meter=(n,total)=>`<div class="meter"><i style="width:${100*n/(total||1)}%"></i></div>`
const status=i=>!seen(i)?'Новое':weak(i)?'Повторить':due(i)?'Пора повторить':seen(i).level>=2?'Закреплено':'Пройдено'
function top(){
 document.title=page==='sync'?'Перенос прогресса · examprep':courses[c].short+' · examprep'
 $('nav').innerHTML=nav.map(([p,t,d])=>btn(p,icon(d)+t,page===p?'on':'')).join('')
 document.body.classList.toggle('focus',page==='run')
 $('nav .on')?.setAttribute('aria-current','page')
}
function switcher(){
 return `<div class="tabs">${courses.map((x,j)=>btn('course',x.short,j===c?'on':'',j)).join('')}</div>`
}
function pop(title,body){
 modal.innerHTML=`<div class="row"><h2 id="dialogTitle">${math(title)}</h2>${btn('close','Закрыть','text')}</div>${body}`
 if(!modal.open)modal.showModal()
 modal.scrollTop=0
}
function msg(s){
 clearTimeout(toast);$('#notice').textContent=s
 toast=setTimeout(()=>$('#notice').textContent='',3000)
}
function render(where){
 modal.close()
 page=where;top()
 if(c===0&&(where==='home'||where==='stats')){
  main.innerHTML=switcher()+'<div id="mechanics"></div>'
  refreshOral=mountOral($('#mechanics'),()=>h,store,where==='stats')
 }else main.innerHTML=where==='run'?session():where==='stats'?stats():where==='sync'?sync():home()
 window.scrollTo(0,0)
 main.focus({preventScroll:true})
 if(where==='sync')showQR()
}
function field(id,title,options,value){
 const list=options.map(([v,name])=>`<option value="${v}" ${v===value?'selected':''}>${esc(name)}</option>`).join('')
 return `<label><span>${esc(title)}</span><span class="picker"><select id="${id}" aria-label="${esc(title)}">${list}</select><span aria-hidden="true" class="picked">${esc(options.find(o=>o[0]===value)?.[1])}</span>${icon('M6 9l6 6 6-6')}</span></label>`
}
const dbKeys=['all','exam','l12','l35','l68','ddb']
function dbFilter(i){
 if(unit===-1)return true
 if(unit===-7)return i.task().confidence==='review'
 return unit>=0?i.t.u===unit:i.task().refs.some(([k])=>k===dbKeys[-unit-1])
}
function dbGroups(){
 const list=all()
 return [[-1,'Все вопросы · 274'],...dbKeys.slice(1).map((k,n)=>[-2-n,dbSources[k]+' ('+dbDeck(list,k).length+')']),[-7,'Спорные вопросы (15)'],...dbUnits.map((u,j)=>[j,u])]
}
function dbTickets(k){
 const deck=dbDeck(all(),k)
 return Array.from({length:Math.ceil(deck.length/20)},(_,j)=>{
  const set=deck.slice(j*20,j*20+20)
  const done=set.filter(seen).length
  return btn('ticket','Билет '+(j+1)+'<small>'+done+' / '+set.length+'</small>',done===set.length?'ticket full':'ticket',j)
 }).join('')
}
function diagnostic(){
 const exam=dbDeck(all(),'exam').filter(i=>i.task().confidence!=='review')
 const fresh=exam.filter(i=>!seen(i))
 const group=fresh.length>=20?fresh:exam
 // Include each represented subject before filling the remaining seats.
 const varied=shuffle(dbUnits.map((_,u)=>shuffle(group.filter(i=>i.t.u===u))[0]).filter(Boolean))
 const more=shuffle(group.filter(i=>!varied.includes(i))).sort((a,b)=>Number(!!seen(a))-Number(!!seen(b)))
 start(shuffle([...varied,...more].slice(0,20)).map(i=>i.id),'exam')
}
function dbHome(){
 const source=unit<=-2&&unit>=-6?dbKeys[-unit-1]:read('dbSource','all')
 return `<div class="dbQuick">${btn('diagnose','Проверить себя · 20 вопросов '+next,'text')}<span>Экзамен 2025 · разбор в конце</span></div>
 <details class="unit"><summary><strong>Билеты по 20 вопросов</strong>${arrow}</summary>
 <div class="inset dbSets">${field('dbSource','Источник',dbKeys.map(k=>[k,dbSources[k]||'Все пять источников']),source)}
 <div class="tickets">${dbTickets(source)}</div><p class="muted">В каждом билете показано, сколько вопросов ты уже встречал. Номера билетов совпадают с отдельным тренажёром.</p></div></details>
 <details class="unit"><summary><strong>Что легко перепутать</strong><span class="score">8 серий</span>${arrow}</summary>
 ${contrasts.map(([title,,ids],j)=>btn('contrast','<b>'+esc(title)+'</b><span>'+ids.length+'</span>'+arrow,'line',j)).join('')}</details>`
}
const dbFmt=s=>esc(s).replace(/\n/g,'<br>')
const dbMeta=d=>`<p class="muted dbMeta">${dbLabel(d)} · ${dbRef(d)}</p>`
function dbRecap(d,picks=[]){
 const uncertain=d.confidence==='review'
 const lines=arr=>arr.map(s=>'<li>'+dbFmt(s)+'</li>').join('')
 let html=uncertain?'<p><b>Спорный ключ.</b> '+esc(d.note)+'</p>':''
 if(d.kind==='match'){
  html+='<ol class="pairs">'+d.left.map((s,j)=>`<li>${dbFmt(s)}<br>${picks[j]&&picks[j]!==d.solution[j]?'<span class="miss">Твой ответ — '+dbFmt(picks[j])+'</span><br>':''}<b>→ ${dbFmt(d.solution[j])}</b></li>`).join('')+'</ol>'
 }else{
  if(picks.length&&!dbGrade(d,picks)){
   if(d.kind==='multi'&&!uncertain){
    const extra=picks.filter(x=>!d.solution.includes(x)),missing=d.solution.filter(x=>!picks.includes(x))
    if(extra.length)html+='<b>Лишнее</b><ul>'+lines(extra)+'</ul>'
    if(missing.length)html+='<b>Не отметил</b><ul>'+lines(missing)+'</ul>'
   }else html+='<p>Твой ответ — '+picks.map(dbFmt).join(' · ')+'</p>'
  }
  html+='<b>'+(uncertain?'Версия из подборки':d.confidence==='votes'?'Ответ по голосам':'Ответ')+'</b><ul>'+lines(dbAnswer(d))+'</ul>'
 }
 const contrast=contrasts.find(x=>x[2].includes(d.id))
 return html+'<p>'+dbFmt(d.why)+'</p>'+(contrast?'<details><summary>Как различить</summary><p>'+esc(contrast[1])+'</p></details>':'')+dbMeta(d)
}
function dbScreen(q,d,exam){
 const uncertain=d.confidence==='review'
 const type={single:'Один ответ',multi:'Один или несколько ответов',match:'Подбери пару для каждой строки',text:'Введи ответ'}[d.kind]
 const title=exam?dbFmt(d.question):dbFmt(d.question).replace(/(^|[\s>])(не)(?=\s)/gi,'$1<em class="neg">$2</em>')
 const body=`<section class="question dbQ"><div class="dbType">${type}</div><h1 class="${d.question.length>145?'long':''}">${title}</h1>`
 if(q.phase==='done'||q.phase==='manual'){
  const r=run.records[run.pos]
  const manual=q.phase==='manual'
  const head=manual?'Сверь свою версию':uncertain?(r.grade===2?'Засчитано вручную':'Отложено на повторение'):r.grade===2?'Верно':r.grade===1?'Стоит повторить':r.skipped?'Разбор':'Ошибка в ответе'
  return body+`<div class="feedback ${manual?'':('g'+r.grade)}"><h3>${head}</h3>${dbRecap(d,q.picks)}</div>
  <div class="actions">${manual?btn('self','Засчитать','primary',2)+btn('self','Повторить','outline',0):btn('advance',run.pos+1<run.queue.length?'Дальше '+next:'Итоги','primary')+(r.grade===2?btn('guess','Я угадал','text'):'')}</div></section>`
 }
 if(q.phase==='memory'){
  return body+`<p class="muted">Сначала назови ответ по памяти. Затем выбери его из списка.</p>
  <div class="actions">${btn('remember','Вспомнил, проверить','primary')+btn('prompted','Нужны варианты','outline')+btn('pass','Не знаю','text')}</div></section>`
 }
 let form=''
 if(d.kind==='text'){
  form=`<label>${d.solution[0].startsWith('db.')?'Команда MongoDB':'Твой ответ'}<input id="dbText" type="text" maxlength="600" spellcheck="false" autocomplete="off" autocorrect="off" autocapitalize="off" value="${esc(q.draft)}"></label>`
 }else if(d.kind==='match'){
  form='<p class="muted">Один вариант может подходить к нескольким строкам.</p>'+d.left.map((left,j)=>field('pair'+j,left,[[-1,'Выбери ответ'],...q.order.map(i=>[i,d.options[i]])],d.options.indexOf(q.picks[j]))).join('')
 }else{
  form='<div class="options">'+q.order.map((i,j)=>btn('dbPick','<span>'+(j+1)+'</span><span class="optionText">'+dbFmt(d.options[i])+'</span>',q.picks.includes(d.options[i])?'choice chosen':'choice',i)).join('')+'</div>'
 }
 return body+form+(!exam&&!q.assisted&&!uncertain?'<label class="guess"><input type="checkbox" id="guess" '+(q.guess?'checked':'')+'>Не уверен в ответе</label>':'')+
 `<div class="actions controls">${btn('check',exam?'Сохранить ответ':'Проверить','primary')}${btn('pass',exam?'Пропустить':'Не знаю','text quiet')}</div></section>`
}
function dbCheck(skip=false){
 const q=run.q,d=taskFor(q)
 if(q.phase!=='answer'&&q.phase!=='memory')return
 if(skip)q.picks=[]
 else{
  if(d.kind==='text')q.picks=[q.draft.trim()]
  if(d.kind==='match'&&d.left.some((_,j)=>!q.picks[j])){
   msg('Остались строки без ответа');$('#pair'+d.left.findIndex((_,j)=>!q.picks[j])).focus();return
  }
  if(!q.picks[0]){msg(d.kind==='text'?'Введи ответ':'Выбери ответ');return}
 }
 if(d.confidence==='review'&&run.mode!=='exam'&&!skip){
  q.phase='manual';persist();render('run');return
 }
 finish(dbGrade(d,q.picks)?2:0,q.picks.join(' · '))
}
function dbSummary(first){
 const rows=dbUnits.map((name,u)=>{
  const part=first.filter(r=>!r.manual&&items[r.id].t.u===u)
  return {name,u,n:part.length,bad:part.filter(r=>r.grade!==2).length}
 }).filter(x=>x.bad).sort((a,b)=>b.bad-a.bad)
 const manual=first.filter(r=>r.manual)
 const votes=first.filter(r=>taskFor(r).confidence==='votes')
 return (manual.length?'<p>Спорные задания ('+manual.length+') вынесены из балла. '+(run.mode==='exam'?btn('manualRetry','Проверить отдельно','text'):'Оценку для повторения ты ставишь сам.')+'</p>':'')+
 (votes.length?'<p class="muted">По голосам пользователей проверено '+votes.length+'.</p>':'')+
 (rows.length?'<h2 class="program">Что повторить</h2>'+rows.map(x=>btn('dbWeak','<b>'+x.name+'</b><span>'+x.bad+' из '+x.n+'</span>'+arrow,'line',x.u)).join(''):'')
}
function dbIds(ids){return shuffle(all().filter(i=>ids.includes(i.task().id)).map(i=>i.id))}


const modeName=m=>c===3&&m==='recall'?'Сначала по памяти':c===3&&m==='test'?'Тренировка':m==='test'&&c===1?'Решение задач':modes[m]
function home(){
 const x=courses[c],list=all(),worked=list.filter(seen).length
 const paused=read('run'+c,null)
 const program=x.units.map((name,u)=>{
  const members=list.filter(i=>i.t.u===u), done=members.filter(seen).length
  const tt=topics.filter(t=>t.c===c&&t.u===u)
  return `<details class="unit"><summary><strong>${name}</strong><span class="score" aria-label="Пройдено ${done} из ${members.length}">${done} / ${members.length}</span>${arrow}</summary>
    <div class="inset">${btn('unit',c===2?'Учить блок':'Тренировать блок','outline',u)}
    ${tt.map(t=>btn('topic','<span>№ '+t.no+'</span><b>'+math(t.title)+'</b>'+arrow,'line',t.idx)).join('')}</div></details>`
 }).join('')
 const available=(c>=2?['test','recall','exam']:['test','oral','exam']).concat(['errors','review'])
 const dueCount=current().filter(due).length
 const choices=available.map(m=>[m,modeName(m)])
 const unitNames=c===3?dbGroups():[[-1,'Все блоки'],...x.units.map((u,i)=>[i,u])]
 return switcher()+`<section class="cover course${c}"><div><h1>${x.title}</h1><div class="track">${meter(worked,list.length)}<span>Пройдено ${worked} из ${list.length}</span></div></div><div class="art">${drawing(c)}</div></section>
 ${c===1?'<div class="resume row" style="flex-wrap:wrap"><span><strong>Как решать задачу?</strong><br>Методы, формулы и 25 вариантов</span><a href="./terver.html" style="display:inline-block;text-decoration:none;padding:12px 18px;border-radius:7px;background:#b83621;color:white;font-weight:600">К тренажёру</a></div>':''}
 ${paused?`<div class="resume row"><span>${modeName(paused.mode)} · ${position(paused)}</span>${btn('resume','Продолжить','primary')}</div>`:''}
 <section class="setup">
 <div class="fields">
 ${field('mode','Режим',choices,mode)}
 ${field('unit',c===3?'Источник или тема':'Блок',unitNames,unit)}
 <fieldset><legend>Количество вопросов</legend><div class="sizes">${sizes()}</div></fieldset>
 <button class="primary" data-a="start" ${!pool().length?'disabled':''}>${startLabel()}</button></div>
 <div class="context"><p class="detail" id="info" aria-live="polite">${description()}</p><button id="repeat" data-a="repeat" class="text" ${dueCount?'':'hidden'}>Повторить (${dueCount})</button></div></section>
 ${c===3?dbHome():''}
 <div class="row program"><h2>${c>=2?'Вопросы':'Темы'}</h2>${btn('search',icon('M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0M15 15l6 6')+'Поиск','text')}</div>${program}
 <footer>${btn('sources','Источники и правила повторения','text')}</footer>`
}
function sizes(){
 const n=pool().length
 if(!n)return '<span class="empty">Нет вопросов</span>'
 const opts=[5,10,20].filter(v=>v<n).concat(1000)
 const selected=size>=n?1000:size
 return opts.map(v=>`<label><input type="radio" name="size" value="${v}" ${selected===v?'checked':''}><span>${v===1000?(opts.length===1?count(n):'Все ('+n+')'):v}</span></label>`).join('')
}
function startLabel(){
 return read('run'+c,null)?'Новая серия':mode==='exam'?'Начать экзамен':'Начать тренировку'
}
function updateFields(refresh=true){
 if(refresh)$('.sizes').innerHTML=sizes()
 const b=$('.fields .primary'), n=current().filter(due).length
 b.disabled=!pool().length
 b.textContent=startLabel()
 $('#info').textContent=description()
 $('#repeat').hidden=!n
 $('#repeat').textContent='Повторить ('+n+')'
}
function description(){
 if(!pool().length)return (mode==='errors'?'Ошибок для разбора нет.':'Пока нечего повторять.')+' Выбери другой режим или блок.'
 if(c===3)return ({test:'Сначала реши сам. Ошибки и догадки вернутся через три вопроса или в конце серии.',recall:'Где можно, сначала вспомни ответ без вариантов. Задания на сопоставление и выбор утверждений сразу открываются целиком.',exam:'Разбор в конце серии. Спорные вопросы не влияют на балл.',errors:'Повтори ошибки и ответы, в которых сомневался.',review:'Сначала идут ошибки, затем вопросы, которые пора повторить.'})[mode]
 return ({recall:'Вспомни ответ и сверься с карточкой.',test:c===1?'Выбери способ решения и найди ответ.':c===2?'Экзамен ИДБ-23 · 5 семестр 2025/26. Выбери один из четырёх ответов.':'',exam:'Разбор откроется в конце. Подсказки отключены.',oral:'Ответь вслух и сверься с конспектом.',errors:'Здесь собраны ошибки, догадки и ответы с подсказкой.',review:'Вопросы, которые пора повторить.'}[mode])
}


function topicView(t){
 if(t.c===3){
  pop(t.title,'<div class="dbQ">'+dbRecap(items[t.ids[0]].task())+'</div>'+btn('practice','Проверить себя','primary',t.idx));return
 }
 pop(t.title,`<p class="muted">№ ${t.no} · ${t.ref}</p><p>${math(t.body)}</p>
 ${c===1?`<details><summary>Пример решения</summary><p>${math(items[t.ids[0]].task(0).question)}</p><p>${math(items[t.ids[0]].task(0).why)}</p></details>`:''}
 <div class="actions">${btn('practice','Проверить себя','primary',t.idx)}${c!==2?btn('speak','Ответить устно','outline',t.idx):''}</div>`)
}
function start(ids,m){
 if(!ids.length){msg(description());return}
 pending={total:ids.length,mode:m,queue:ids,pos:0,records:[],q:null}
 if(read('run'+c,null))pop('Заменить текущую серию?','<p>Ответы сохранятся в прогрессе. Вернуться к незавершённой серии уже не получится.</p>'+btn('replace','Начать новую серию','primary'))
 else launch()
}
function launch(){
 run=pending;pending=null;openQ()
}
const persist=()=>save('run'+c,run)
function position(series){
 const total=series.total??(series.queue.length-(series.retries?.length||0))
 const done=new Set(series.records.slice(0,series.pos).map(r=>r.id))
 const retry=done.has(series.queue[series.pos])
 return (retry?'Повтор · ':'')+Math.min(total,done.size+Number(!retry))+' из '+total
}
function openQ(){
 if(run.pos===run.queue.length){persist();render('run');return}
 const id=run.queue[run.pos], old=h[id]
 const seed=old? (old.seed+1+2*Math.floor(Math.random()*3))%6:Math.floor(Math.random()*6)
 const data=items[id].task(seed)
 const oral=items[id].mode==='oral'||(c===2&&run.mode==='recall')
 run.q={id,seed,oral,applied:c===2&&!oral,phase:oral?'recall':data.methods?'method':'answer',hint:0,assisted:false,order:shuffle([0,1,2,3].slice(0,(data.methods||data.answers||[]).length)),choices:shuffle([0,1,2]),draft:''}
 if(c===3){
  run.q.order=shuffle(data.options.map((_,i)=>i))
  run.q.picks=[]
  if((run.mode==='recall'||run.mode!=='exam'&&old?.grade<2)&&['single','multi'].includes(data.kind)&&!/(выберите (все|верн|правильн|неверн)|какие из|отметьте|перечислены|следующи[ех] (утверждения|выражения))/i.test(data.question))run.q.phase='memory'
 }
 persist();render('run')
}
function taskFor(q){return items[q.id].task(q.seed,q.applied)}
function answerOf(d){
 if(d.answers)return d.answers[0]
 if(Array.isArray(d.result))return d.result[0]
 if(Number.isInteger(d.result))return d.result
 for(let den=2;den<=3000;den++){
  const num=Math.round(den*d.result)
  if(Math.abs(num/den-d.result)<1e-10)return num+'/'+den+' ≈ '+d.result.toFixed(3).replace('.',',')
 }
 return d.result.toFixed(3).replace('.',',')
}
function checkPanel(q,d){
 const r=run.records[run.pos]
 return `<section class="feedback g${r.grade}"><h3>${r.grade===2?'Верно':r.grade===1?'Верно, но стоит повторить':r.skipped?'Разбор':steps[r.err]}</h3>
 ${r.err===1&&r.resultOK?'<p>Вычисления верные.</p>':''}
 ${r.err===1&&r.first!=null?'<p>Твой способ — '+math(d.methods[r.first])+'</p>':''}
 ${!r.grade&&!r.resultOK&&r.answer?'<p>Твой ответ — '+math(r.answer)+'</p>':''}
 ${d.methods?'<p>Первый шаг — '+math(d.methods[0])+'.</p>':''}
 ${!q.oral?'<p>Ответ — <b>'+math(answerOf(d))+'</b></p>':''}<p>${math(d.why)}</p>
 ${c===1&&d.rule?'<details><summary>Правило</summary><p>'+math(d.rule)+'</p></details>':''}</section>
 <div class="actions">${btn('advance',run.pos+1<run.queue.length?'Дальше '+next:'Итоги','primary')}${r.grade===2&&!q.oral?btn('guess','Я угадал','text'):''}${c!==1&&!q.oral?btn('topic',c===2?'Карточка':'Конспект','text',items[q.id].t.idx):''}</div>`
}
function notation(d){
 const text=d.question+' '+d.ask
 const notes=[
  [/траектори|график показаний|участников/i,'Исход — то, что получилось в одном опыте. Ансамбль — набор возможных графиков процесса.'],
  [/пуассоновский|ординарност/,'Интенсивность потока — среднее число событий за единицу времени. Буквой h обозначают длительность интервала.'],
  [/t₁|t₂|R[ₓᵧ]+\(/,'t₁ и t₂ — два момента времени. Например, в Rₓ(1, 2) первое время равно 1, второе равно 2.'],
  [/Rₓᵧ|Rᵧₓ|взаимную КФ/,'Взаимная КФ Rₓᵧ связывает X в первый момент с Y во второй. В Rᵧₓ первым идёт Y.'],
  [/КФ|R[ₓᵧ(]/,'КФ — корреляционная функция. В этих задачах R измеряет связь отклонений от среднего. Маленькая r обозначает нормированную КФ.'],
  [/Cov|ковариац/,'Cov(X,Y) — ковариация. Из каждого значения вычитают его среднее, затем перемножают отклонения и усредняют.'],
  [/M\[|m[ₓᵧ]/,'M[ ] означает математическое ожидание того, что стоит в скобках. Буква m с индексом процесса обозначает его среднее в указанный момент.'],
  [/D[ₓᵧ\[]|СКО|дисперси/,'D — дисперсия, мера разброса вокруг среднего. СКО (σ) — среднее квадратическое отклонение.'],
  [/X′|∂/,'X′ — производная процесса X по времени. Знак ∂ означает частную производную. Пока меняешь одно время, второе считаешь постоянным.'],
  [/W\(/,'W(t) — значение винеровского процесса к моменту t. Разность значений за два момента называют приращением.'],
  [/∫/,'∫ — интеграл. Пределы снизу и сверху показывают, откуда и до какого значения интегрировать. После d стоит переменная интегрирования.'],
  [/τ|лаг[аеу]/,'τ (тау) — разность времён t₂ − t₁. Её также называют лагом.'],
  [/exp\(/,'exp(x) означает e в степени x. Вертикальные черты вокруг числа обозначают модуль.'],
  [/ω|спектр/,'ω (омега) — частота. S(ω) — спектральная плотность на этой частоте.'],
  [/\bU\b|U[·t ]/,'U — случайное число. В одном опыте оно остаётся тем же при изменении времени.']
 ].filter(([pattern])=>pattern.test(text))
 if(!notes.length)return ''
 return '<details><summary>Обозначения '+arrow+'</summary>'+notes.map(([,note])=>'<p>'+math(note)+'</p>').join('')+'</details>'
}
function session(){
 if(run.pos===run.queue.length)return result()
 const q=run.q,d=taskFor(q),exam=run.mode==='exam'
 let html=`<div class="paper"><div class="row">${btn('home','Выйти','text')}<span>${courses[c].short} · ${position(run)}</span></div>${meter(new Set(run.records.map(r=>r.id)).size,run.total??(run.queue.length-(run.retries?.length||0)))}
 `
 if(c===3)return html+dbScreen(q,d,exam)+'</div>'
 html+=`<section class="question"><h1>${math(d.question)}</h1>${c===1&&d.methods&&!exam?notation(d):""}`
 if(q.phase==='done')return html+(d.ask?'<p class="prompt">'+math(d.ask)+'</p>':'')+checkPanel(q,d)+'</section></div>'
 if(q.phase==='reveal'){
  return html+`${q.draft?'<p class="muted">Твой ответ</p><p>'+esc(q.draft)+'</p>':''}
  <div class="feedback"><h3>${c===2?esc(d.answers[0]):'Сверь ответ'}</h3><p>${math(d.why)}</p></div>
  <div class="actions rating">${btn('rate','Вспомнил','outline',2)}${btn('rate','Частично','outline',1)}${btn('rate','Не вспомнил','outline',0)}</div></section></div>`
 }
 if(q.phase==='recall'){
  return html+`<p class="muted">Ответь вслух или запиши главное.</p><textarea maxlength="2000" id="draft" placeholder="Мой ответ" aria-label="Мой ответ">${esc(q.draft)}</textarea><div class="actions">${btn('reveal','Сверить ответ','primary')}${c===2?btn('options','Показать варианты','outline'):''}</div></section></div>`
 }
 const method=q.phase==='method',answers=method?d.methods:d.answers||d.result
 if(d.methods&&!exam&&!method){
  const right=q.first===0
  html+='<div class="method '+(right?'g2':'g0')+'"><b>'+(right?'Первый шаг верный':'Как выбрать способ')+'</b><div>'+math(d.methods[0])+'</div>'+(right?'':'<p>'+math(d.cue)+'</p>')+'</div>'
 }
 if(d.methods)html+='<p class="prompt">'+(method?'1. С чего начнёшь?':'2. '+math(d.ask))+'</p>'
 if(q.hint){
  const hint=[method||q.first===0?math(d.cue):'',q.hint>1?math(d.rule):''].filter(Boolean)
  if(hint.length)html+='<aside>'+hint.join('<br>')+'</aside>'
 }
 if(Array.isArray(answers)){
  html+='<div class="options">'+(method||d.answers?q.order:q.choices).map((j,k)=>btn('choose','<span>'+(k+1)+'</span><span class="optionText">'+math(answers[j])+'</span>',q.pick===j?'choice chosen':'choice',j)).join('')+'</div>'
 }else{
  html+=`<label class="number">Дробь или число с точностью до тысячных<input id="number" autocomplete="off" type="text" inputmode="text" maxlength="45" value="${esc(q.draft)}" placeholder="Например, −1/3"></label><div id="error" role="alert"></div>`
 }
 if(!exam&&!q.assisted&&(!d.methods||method||q.first===0))html+='<label class="guess"><input type="checkbox" id="guess" '+(q.guess?'checked':'')+'>Не уверен в ответе</label>'
 html+=`<div class="actions controls">${btn('check',method?'Дальше':exam?'Сохранить ответ':'Проверить','primary')}
 ${!exam&&d.cue&&q.hint<2?btn('hint',q.hint||(!method&&q.first!==0)?'Правило':'Подсказка','outline'):''}
 ${btn('pass',exam?'Пропустить':'Не знаю','text quiet')}</div>`
 return html+'</section></div>'
}
function check(){
 if(c===3)return dbCheck()
 const q=run.q,d=taskFor(q)
 if(q.phase==='method'){
  if(q.pick==null){msg('Выбери первый шаг');return}
  q.first=q.pick;q.pick=null;q.phase='answer';if(q.guess)q.assisted=true
  persist();render('run');return
 }
 if(q.phase!=='answer')return
 if(typeof d.result==='number'){
  const val=numeric(q.draft)
  if(!Number.isFinite(val)){$('#error').textContent='Нужно одно число или дробь с ненулевым знаменателем.';return}
  finish(correct(val,d.result)?2:0,q.draft)
 }else{
  if(q.pick==null){msg('Выбери ответ');return}
  finish(q.pick===0?2:0,(d.answers||d.result)[q.pick])
 }
}
function finish(score,answer=''){
 const q=run.q
 if(q.phase==='done')return
 const d=taskFor(q)
 const {grade,err}=gradeAnswer(q,d,score)
 const t=Date.now()
 const r={id:q.id,grade,seed:q.seed,time:t,err,answer,skipped:!q.oral&&!answer,applied:q.applied,resultOK:score===2,first:q.first,oral:q.oral}
 if(c===3){r.picks=q.picks.slice();r.manual=d.confidence==='review'}
 run.records.push(r)
 if(!(r.manual&&run.mode==='exam'))store([[t,r.id,grade,err,q.seed]])
 if(run.mode==='exam'){advance();return}
 q.phase='done'
 if(grade<2)retryLater(run,q.id)
 persist()
 if(q.oral){advance();return}
 render('run')
}
function advance(){run.pos++;openQ()}
function result(){
 const rs=run.records
 const originals=rs.filter((r,i)=>rs.findIndex(x=>x.id===r.id)===i)
 const first=originals.filter(r=>!r.manual)
 const passed=first.filter(r=>r.grade===2).length
 const problems=[...new Set(rs.filter(r=>!(r.manual&&run.mode==='exam')&&weak(items[r.id])).map(r=>r.id))]
 save('run'+c,null)
 return `<div class="paper"><p class="muted">${courses[c].short} · ${modeName(run.mode)}</p><h1>${first.length?passed+" из "+first.length+" с первой попытки":"Самопроверка завершена"}</h1>
 <p>${[first.some(r=>r.grade===1)?'С подсказкой или неуверенно — '+first.filter(r=>r.grade===1).length:'',first.some(r=>!r.grade&&!r.skipped)?'Ошибки — '+first.filter(r=>!r.grade&&!r.skipped).length:'',first.some(r=>r.skipped)?'Пропуски — '+first.filter(r=>r.skipped).length:'',rs.length>originals.length?'Исправлено при повторе — '+rs.slice().filter(r=>!originals.includes(r)&&r.grade===2&&!r.manual).length:''].filter(Boolean).join('. ')}</p>
 ${c===1&&first.some(r=>!r.oral)?`<p>Ошибки на первом шаге — ${first.filter(r=>!r.skipped&&r.err===1).length}. При вычислении или выводе — ${first.filter(r=>!r.skipped&&r.err===2).length}.</p>`:''}
 <div class="actions">${problems.length?btn('retry','Повторить ошибки','primary'):''}${btn('home','К занятиям','outline')}</div>
 ${c===3?dbSummary(originals):''}
 <h2 class="program">Разбор</h2>${rs.map((r,i)=>{
  const d=taskFor(r)
  if(c===3)return `<details class="review"><summary><span class="mark g${r.manual?1:r.grade}">${r.manual?'?':['×','~','✓'][r.grade]}</span><b>${i+1}. ${esc(d.question)}</b>${arrow}</summary><div class="inset dbQ">${r.skipped?'<p>Пропуск</p>':r.manual&&dbGrade(d,r.picks)?'<p>Твой ответ совпал с версией из подборки.</p>':''}${dbRecap(d,r.picks)}</div></details>`
  return `<details class="review"><summary><span class="mark g${r.grade}">${['×','~','✓'][r.grade]}</span><b>${i+1}. ${math(d.question)}</b>${arrow}</summary><div class="inset"><b>${r.skipped?'Пропуск':r.grade===2?actual[2]:r.grade===1&&r.oral?'Частично':steps[r.err]}</b>
  ${d.methods?'<p>Твой способ — '+math(d.methods[r.first]||'пропуск')+'<br>Верный способ — '+math(d.methods[0])+'</p><p>'+math(d.ask)+'</p>':''}
  ${r.oral?'':'<p>Твой ответ — '+math(r.answer||'пропуск')+'</p>'}
  ${d.answers||d.methods?'<p>Ответ — <b>'+math(answerOf(d))+'</b></p>':''}
  <p>${math(d.why)}</p>${d.rule?'<p>'+math(d.rule)+'</p>':''}</div></details>`
 }).join('')}</div>`
}
function stats(){
 const list=all(), done=list.filter(seen), errors=list.filter(weak)
 const nextDue=done.map(i=>seen(i).due).sort((a,b)=>a-b)[0]
 return switcher()+`<div class="sheet"><h1>Прогресс</h1><div class="metrics">${[[done.length+' / '+list.length,'Пройдено'],[done.filter(i=>seen(i).level>=2).length,'Закреплено'],[list.filter(due).length,'К повторению']].map(([v,l])=>'<div><b>'+v+'</b>'+l+'</div>').join('')}</div>
 <p class="muted">Чтобы закрепить вопрос, ответь без подсказки и повтори успех, когда придёт время повторения.</p>
 ${nextDue&&nextDue>Date.now()?'<p>Следующий повтор — '+new Date(nextDue).toLocaleString('ru',{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'})+'</p>':''}
 <div class="actions">${list.some(due)?btn('repeat','Повторить ('+list.filter(due).length+')','primary'):''}${errors.length?btn('errors','Разобрать ошибки ('+errors.length+')','outline'):''}${!done.length?btn('home','К тренировке','primary'):''}</div>
 <h2 class="program">Ответы без подсказок</h2>
 ${courses[c].units.map((s,u)=>{
  const a=list.filter(i=>i.t.u===u),b=a.filter(i=>seen(i)?.grade===2)
  return `<details class="unit"><summary><strong>${s}</strong>${meter(b.length,a.length)}<span class="score">${b.length} / ${a.length}</span>${arrow}</summary><div class="inset">${a.map(i=>btn('single','<b>'+(i.mode==='oral'?'Устно · ':c===1?'Задача · ':'')+math(i.mode==='test'&&c===0?i.task().question:i.t.title)+'</b><span>'+status(i)+'</span>','line',i.id)).join('')}</div></details>`
 }).join('')}<p class="muted">В каждом блоке учитывается последняя попытка по каждому вопросу.</p></div>`
}
function sync(){
 lastURL=(location.protocol==='file:'?'https://stepankovner.github.io/examprep/':location.origin+location.pathname)+'#p='+encode(events)
 return `<div class="sheet"><h1>Перенос прогресса</h1><div class="transfer"><div><h2>Ссылка и QR-код</h2><p>Всего попыток — ${events.length}. Открой ссылку на другом устройстве или отсканируй код и нажми «Объединить».</p>
 <p>После занятия создай новую ссылку на том устройстве, где занимался. Каждая попытка учитывается один раз.</p>
 <div class="actions">${btn('copy','Скопировать ссылку','primary')}${navigator.share?btn('share','Поделиться','outline'):''}</div>
 <p class="muted">Результаты доступны каждому, у кого есть ссылка. Черновики и незавершённые серии остаются на этом устройстве.</p></div><div id="code"></div></div>
 <h2 class="program">Резервная копия</h2><p>Прогресс хранится в этом браузере. Перед очисткой данных скачай файл. Для большой истории файл надёжнее длинной ссылки.</p>
 <div class="actions">${btn('download','Скачать файл','outline')}<label class="upload">Загрузить файл<input type="file" id="file" accept="application/json,.json"></label></div>
 <details><summary>Как заниматься без интернета</summary><p>Открой приложение с интернетом и дождись первой загрузки. В Safari на iPhone выбери «Поделиться» → «На экран Домой». В Chrome на Android открой меню и выбери установку приложения. Если в установленной версии отдельное хранилище, перенеси туда файл.</p></details></div>`
}
function showQR(){
 const node=$('#code')
 try{
  if(lastURL.length>1750)throw Error()
  const grid=qr(lastURL),n=grid.length+8
  let path=''
  grid.forEach((row,y)=>row.forEach((v,x)=>{if(v)path+='M'+(x+4)+' '+(y+4)+'h1v1h-1z'}))
  node.innerHTML=`<svg viewBox="0 0 ${n} ${n}" role="img" aria-label="QR-код для переноса" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="white"/><path d="${path}"/></svg>`
 }catch{node.textContent='История не помещается в один QR-код. Используй файл или ссылку.'}
}
function importData(data){
 incoming=merge(events,data)
 if(incoming.length===events.length){
  if(incoming.every((row,i)=>row.every((v,k)=>v===events[i][k]))){
   pop('Нет новых ответов','<p>Все эти ответы уже есть на устройстве.</p>'+btn('close','Готово','primary'))
   return
  }
  pop('Обновить результаты?','<p>Новых попыток нет. Для некоторых ответов изменилась отметка об уверенности. Сохраним их для повторения.</p>'+btn('merge','Обновить','primary'))
  return
 }
 pop('Объединить результаты?',`<p>На устройстве — ${count(events.length,'попытка','попытки','попыток')}. Новых записей — ${incoming.length-events.length}.</p><p>Для каждого вопроса учтём последний ответ. Начатая тренировка сохранится.</p>${btn('merge','Объединить','primary')}`)
}
function linkImport(){
 if(location.hash.startsWith('#p=')){
  const s=location.hash.slice(3)
  window.history.replaceState(null,'',location.pathname)
  try{importData(decode(s))}catch{msg('Ссылка повреждена. Попробуй передать файл.')}
 }
}
function sources(){
 pop('Материалы и методика',`<p>Вычмех охватывает 30 теоретических вопросов пятого семестра. Номера лекций и имена файлов расчётной системы относятся к программе курса.</p>
 <p>Тервер — учебные аналоги задач из 25 вариантов по случайным процессам. Здесь КФ означает ковариацию. Взаимная КФ Rₓᵧ(t,s) = Cov(X(t),Y(s)). Задания на один принцип меняют параметры, а в части вопросов меняется и вывод.</p>
 <p>МОИИС — 30 вопросов из выгрузки SyncShare по экзамену ИДБ-23 за 5 семестр 2025/26. В каждом вопросе один верный ответ. Варианты перемешиваются. Пояснения добавлены для самопроверки.</p>
 <h3>Базы данных</h3><p>Пять подборок SyncShare, 274 задания. В 182 есть ключ, в 77 ответ выбран по голосам. Ещё 15 требуют самопроверки. В пробном экзамене они вынесены из балла, после него их можно пройти отдельно. За выбор лишнего варианта или пропуск верного ответ целиком считается ошибкой.</p>
 <details><summary>Четыре задания без рисунков</summary>${archive.map(d=>'<p>'+dbRef(d)+'<br>'+dbFmt(d.prompt)+'</p>').join('')}</details>
 <h3>Как строится повторение</h3><p>Среди вопросов, которые пора повторить, первыми идут те, где ты ошибся. Затем идут новые задания и уже знакомые. Если ошибёшься или заглянешь в подсказку, вопрос вернётся через три задания или в конце серии. Повтор не увеличивает число вопросов в серии. Если без подсказки снова не получилось, следующая попытка назначается через 5 минут, при частичном ответе — через 30 минут.</p>
 <p>Чем чаще ты отвечаешь верно в назначенное время, тем реже появляется вопрос. Досрочная тренировка не сдвигает следующее повторение. Отдельно учитываются устные ответы и тесты по механике и терверу.</p>
 <h3>Дальше по теме</h3>${[
 ['IES · Практика, примеры и повторение','https://ies.ed.gov/ncee/wwc/Docs/PracticeGuide/20072004.pdf'],
 ['AERO · Воспроизведение по памяти','https://www.edresearch.edu.au/guides-resources/practice-guides/spacing-and-retrieval-practice-guide-full-publication'],
 ['MIT · Случайные процессы и шум','https://ocw.mit.edu/courses/6-450-principles-of-digital-communications-i-fall-2006/49163236e20779bae41639ff9dec1ac4_book_7.pdf'],
 ['LibreTexts · Механика конструкций','https://eng.libretexts.org/Bookshelves/Mechanical_Engineering/Structural_Mechanics_(Wierzbicki)'],
 ['Google · Словарь машинного обучения','https://developers.google.com/machine-learning/glossary'],
 ['Google · Рекомендательные системы','https://developers.google.com/machine-learning/recommendation/'],
 ['Кинопоиск · Подборки','https://www.kinopoisk.ru/lists/movies/recommendation/'],
 ['YouTube · Рекомендации','https://support.google.com/youtube/answer/16533387'],
 ['Python · Документация','https://docs.python.org/3/'],
 ['Scikit-learn · Методы и метрики','https://scikit-learn.org/stable/user_guide.html'],
 ['Dive into Deep Learning · Нейросети','https://d2l.ai/'],
 ['IBM · Архитектура Data Fabric','https://www.ibm.com/think/architectures/patterns/data-fabric'],
 ['Google Cloud · AutoML','https://docs.cloud.google.com/gemini-enterprise-agent-platform/machine-learning/tabular-data/tabular-workflows/e2e-automl']
 ].map(([title,url])=>'<p><a href="'+url+'" target="_blank" rel="noopener noreferrer">'+title+'</a></p>').join('')}`)
}
function search(s=''){
 const normalize=x=>x.toLowerCase().replaceAll('ё','е').replaceAll('ₓ','x').replaceAll('ᵧ','y')
 const query=normalize(s.trim().replace(/^№\s*/,''))
 const found=topics.filter(t=>t.c===c&&(/^\d+$/.test(query)?t.no===+query:normalize([t.title,t.body,t.ref,...t.ids.map(id=>items[id].task(0,true).question)].join(' ')).includes(query)))
 $('#matches').innerHTML=found.map(t=>btn('topic','<span>№ '+t.no+'</span><b>'+math(t.title)+'</b>'+arrow,'line',t.idx)).join('')||'<p>Совпадений нет</p>'
}
document.addEventListener('input',e=>{
 const {id,value,checked}=e.target
 if(id==='dbText'){run.q.draft=value;persist()}
 if(id==='find')search(value)
 if(id==='draft'||id==='number'){run.q.draft=value;persist()}
 if(id==='guess'){run.q.guess=checked;persist()}
})
document.addEventListener('change',async e=>{
 const {id,value}=e.target
 if(id==='dbSource'){save('dbSource',value);e.target.nextElementSibling.textContent=e.target.selectedOptions[0].textContent;$('.tickets').innerHTML=dbTickets(value);return}
 if(/^pair[0-9]+$/.test(id)){
  run.q.picks[+id.slice(4)]=taskFor(run.q).options[+value]||''
  e.target.nextElementSibling.textContent=e.target.selectedOptions[0].textContent
  persist();return
 }
 if(id==='mode'){mode=value;if(c===2)size=mode==='exam'?1000:read('size',10)}
 if(id==='unit'){
  unit=+value
  if(c===3&&unit>=-6&&unit<0){
   $('#dbSource').value=dbKeys[-unit-1]
   $('#dbSource').dispatchEvent(new Event('change',{bubbles:true}))
  }
 }
 if(e.target.name==='size'){size=+value;save(c===3?'dbSize':'size',size);updateFields(false)}
 if(id==='mode'||id==='unit'){
  save('mode'+c,mode);save('block'+c,unit)
  e.target.nextElementSibling.textContent=e.target.selectedOptions[0].textContent
  updateFields()
 }
 if(id==='file'&&e.target.files[0]){
  try{
   const file=e.target.files[0]
   if(file.size>6000000)throw Error()
   const data=JSON.parse(await file.text())
   if(data.examprep!==1)throw Error()
   importData(data.events)
  }catch{msg('Не удалось прочитать копию examprep.')}
  e.target.value=''
 }
})
document.addEventListener('click',async e=>{
 const el=e.target.closest('[data-a]')
 if(!el)return
 const action=el.dataset.a,v=+el.dataset.v,q=run?.q
 switch(action){
 case 'close':modal.close();break
 case 'home':case 'stats':case 'sync':render(action);break
 case 'course':c=v;save('course',v);unit=read('block'+c,-1);mode=read('mode'+c,defaultMode());size=c===2&&mode==='exam'?1000:c===3?read('dbSize',20):read('size',10);render(page);break
 case 'diagnose':diagnostic();break
 case 'ticket':start(dbDeck(all(),$('#dbSource').value).slice(v*20,v*20+20).map(i=>i.id),mode==='exam'?'exam':mode==='recall'?'recall':'test');break
 case 'contrast':start(dbIds(contrasts[v][2]),'test');break
 case 'manualRetry':start([...new Set(run.records.filter(r=>r.manual).map(r=>r.id))],'test');break
 case 'dbWeak':start([...new Set(run.records.filter(r=>!r.manual&&r.grade<2&&items[r.id].t.u===v).map(r=>r.id))],'errors');break
 case 'dbPick':{
  const d=taskFor(q),x=d.options[v]
  if(d.kind==='single')q.picks=[x]
  else if(q.picks.includes(x))q.picks=q.picks.filter(y=>y!==x)
  else q.picks.push(x)
  document.querySelectorAll('.choice').forEach(b=>{
   const on=q.picks.includes(d.options[+b.dataset.v])
   b.classList.toggle('chosen',on);b.setAttribute('aria-pressed',on)
  })
  persist();break
 }
 case 'remember':case 'prompted':q.phase='answer';q.assisted=action==='prompted';persist();render('run');break
 case 'self':finish(v,q.picks.join(' · '));break
 case 'sources':sources();break
 case 'search':pop('Поиск по предмету','<input id="find" type="search" aria-label="Поиск" placeholder="Номер, тема или формула"><div id="matches"></div>');search();$('#find').focus();break
 case 'topic':topicView(topics[v]);break
 case 'unit':unit=v;mode=defaultMode()
  save('block'+c,unit);save('mode'+c,mode)
  render('home');$('.fields .primary').click();break
 case 'practice':case 'speak':{
  const m=action==='speak'?'oral':c===2?'test':defaultMode()
  start(shuffle(topics[v].ids.filter(id=>same(m,items[id]))),m);break
 }
 case 'single':start([v],c===2?'test':items[v].mode);break
 case 'start':{
  if(!pool().length){msg(description());break}
  const list=mode==='exam'?shuffle(pool()).slice(0,size):select(pool(),h,size)
  start(list.map(i=>i.id),mode);break
 }
 case 'errors':case 'repeat':{
  const a=(page==='stats'?all():current()).filter(action==='errors'?weak:due)
  if(!a.length){msg(action==='errors'?'Нет неразобранных ошибок':'Срок повторения пока не наступил');break}
  start(select(a,h,size).map(i=>i.id),action==='errors'?'errors':'review');break
 }
 case 'replace':launch();break
 case 'resume':run=read('run'+c,null);if(run)render('run');else render('home');break
 case 'hint':q.hint=q.phase==='answer'&&q.first!==0?2:q.hint+1;q.assisted=true;persist();render('run');break
 case 'choose':q.pick=v;persist();document.querySelectorAll('.choice').forEach(b=>{b.classList.toggle('chosen',b===el);b.setAttribute('aria-pressed',b===el)});break
 case 'options':q.oral=false;q.applied=true;q.assisted=true;q.phase='answer';persist();render('run');break
 case 'reveal':q.phase='reveal';persist();render('run');break
 case 'rate':finish(v);break
 case 'check':check();break
 case 'pass':c===3?dbCheck(true):finish(0);break
 case 'advance':advance();break
 case 'guess':{
  const r=run.records[run.pos]
  r.grade=1;r.err=4
  store([[r.time,r.id,1,4,r.seed]])
  retryLater(run,q.id)
  persist();render('run');break
 }
 case 'retry':start([...new Set(run.records.filter(r=>!(r.manual&&run.mode==='exam')).map(r=>r.id).filter(id=>weak(items[id])))],'errors');break
 case 'copy':try{await navigator.clipboard.writeText(lastURL);msg('Ссылка скопирована')}catch{pop('Скопируй ссылку','<textarea readonly>'+esc(lastURL)+'</textarea>');$('dialog textarea').select()}break
 case 'share':try{await navigator.share({title:'examprep',url:lastURL})}catch(err){if(err.name!=='AbortError')msg('Используй копирование ссылки или файл')}break
 case 'download':{
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([JSON.stringify({examprep:1,events})],{type:'application/json'}))
  a.download='examprep-'+new Date().toISOString().slice(0,10)+'.json';a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),30000);break
 }
 case 'merge':store(incoming);render('stats');msg('Результаты объединены');break
 }
})
document.addEventListener('keydown',e=>{
 if(page!=='run'||modal.open||e.repeat||e.ctrlKey||e.metaKey||e.altKey||e.target.matches('textarea,select'))return
 if(!e.target.matches('input')&&/^[1-9]$/.test(e.key)){document.querySelectorAll('.choice')[+e.key-1]?.click();main.focus({preventScroll:true})}
 if(e.key==='Enter'&&(!e.target.matches('button')||e.target.matches('.choice'))){e.preventDefault();$('.question .primary')?.click()}
})
if(location.hash==='#vychmeh'){c=0;save('course',0);window.history.replaceState(null,'',location.pathname)}
render('home')
linkImport()
window.addEventListener('hashchange',()=>{
 const target=location.hash==='#db'?3:location.hash==='#vychmeh'?0:null
 if(target===null){linkImport();return}
 window.history.replaceState(null,'',location.pathname)
 c=target;save('course',c);unit=read('block'+c,-1);mode=read('mode'+c,defaultMode());size=c===3?read('dbSize',20):read('size',10)
 render('home')
})
if('serviceWorker' in navigator){
 const controlled=!!navigator.serviceWorker.controller
 navigator.serviceWorker.addEventListener('controllerchange',()=>{
  if(controlled&&page!=='run')location.reload()
 })
 navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).catch(()=>msg('Офлайн-режим пока недоступен'))
}
